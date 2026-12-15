#!/usr/bin/env node
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import type { Server as HttpServer } from "node:http";
import {
  hostHeaderValidation,
  originValidation,
  toNodeHandler,
} from "@modelcontextprotocol/node";
import {
  createMcpHandler,
  INTERNAL_ERROR,
  PARSE_ERROR,
  type AuthInfo,
  type McpHttpHandler,
} from "@modelcontextprotocol/server";
import express from "express";
import {
  createMcpServer,
  unauthenticatedCredential,
  UNAUTHENTICATED,
} from "./server.js";
import { ALL_TOOLS } from "./tools/index.js";
import { renderSetupPage } from "./setup-page.js";
import { PACKAGE_VERSION } from "./version.js";
import { SERVER_ICON_FILE, SERVER_ICON_PATH, SERVER_ICONS } from "./branding.js";
import { formatError, log } from "./utils.js";

const API_BASE_URL =
  process.env.SEARCH1API_API_URL || "https://api.search1api.com";
// Better Auth on the dashboard origin (replaced Clerk on 2026-12-02). Tokens
// Clerk issued earlier are still accepted by the API until Clerk is retired.
const DEFAULT_AUTHORIZATION_SERVER = "https://app.s1.dev/api/auth";
const OAUTH_DISCOVERY_CACHE_CONTROL = "public, max-age=60, s-maxage=60";
const OAUTH_SCOPES = ["offline_access"];
// Public URL of this server's MCP endpoint (RFC 9728 resource). Override
// only for a preview host; clients bind their tokens to it.
const MCP_RESOURCE = (
  process.env.MCP_RESOURCE_URL || "https://mcp.search1api.com/mcp"
).replace(/\/$/, "");
// Public by design: the OpenAI Platform reads it to verify that we own this
// host before listing the plugin.
const OPENAI_APPS_CHALLENGE_TOKEN = "edGbvSAg00ELU99x45v2SjrDPJNLa1gPwjuvlflUJnM";
const MCP_RESOURCE_METADATA = (() => {
  const url = new URL(MCP_RESOURCE);
  return `${url.origin}/.well-known/oauth-protected-resource${url.pathname}`;
})();

export type AuthenticatedCredential = {
  credential: string;
  principal: string;
};

type UsageIdentity = {
  credential_type?: "api_key" | "oauth";
  user_id?: string | null;
  client_id?: string | null;
};

export type CredentialValidator = (
  credential: string
) => Promise<AuthenticatedCredential | null>;

export type HttpAppOptions = {
  validateCredential?: CredentialValidator;
  authorizationServer?: string;
  allowedHostnames?: string[];
  allowedOriginHostnames?: string[];
};

export type Search1ApiHttpApp = {
  app: express.Express;
  mcpHandler: McpHttpHandler;
  close(): Promise<void>;
};

/**
 * Validate both Clerk OAuth tokens and legacy Search1API API keys at the API.
 */
export async function validateCredential(
  credential: string
): Promise<AuthenticatedCredential | null> {
  const response = await fetch(`${API_BASE_URL}/usage`, {
    headers: {
      Authorization: `Bearer ${credential}`,
      // Our own credential check, not a user call: `internal` keeps these
      // (one per MCP request) out of the mcp-remote channel in analytics.
      "X-Search1API-Client": `internal/${PACKAGE_VERSION}`,
    },
  });

  if (response.status === 401 || response.status === 403) {
    return null;
  }
  if (!response.ok) {
    throw new Error(
      `Search1API credential validation returned ${response.status}`
    );
  }

  const identity = (await response.json()) as UsageIdentity;
  let principal: string;
  if (
    identity.credential_type === "oauth" &&
    identity.user_id &&
    identity.client_id
  ) {
    principal = `oauth:${identity.user_id}:${identity.client_id}`;
  } else {
    principal = `api-key:${createHash("sha256")
      .update(credential)
      .digest("hex")}`;
  }

  return { credential, principal };
}

// How long a validation result is reused before the credential is checked
// again. Every MCP exchange carries the credential, and connected clients keep
// exchanging even when idle (re-discovery, reconnects, SSE attempts), so
// checking each one turned the API's /usage into its busiest endpoint: about
// 33k checks a day against about 1k tool calls. A minute collapses a client's
// bursts and most of its idle polling.
//
// Rejections: clients holding a dead token keep retrying (one ping every few
// seconds, indefinitely); matches the gateway's own cache of failed tokens.
// Acceptances: a revoked key, a disabled account or an expired OAuth token
// can still open a connection for up to this long. Tool calls are unaffected:
// the API authenticates and bills every one of them itself.
const ACCEPTED_CREDENTIAL_TTL_MS = 60_000;
const REJECTED_CREDENTIAL_TTL_MS = 60_000;
const CREDENTIAL_CACHE_MAX_ENTRIES = 10_000;

type CachedValidation = {
  expiresAt: number;
  principal: string | null;
};

/**
 * Reuse validation results for a short time, keyed by the credential's hash.
 *
 * Both outcomes are cached, each for its own TTL. Validation outages (thrown
 * errors) are never cached. Concurrent checks of the same credential share a
 * single upstream call, since a client's exchanges often arrive together.
 */
export function cacheCredentialValidation(
  validator: CredentialValidator,
  {
    acceptedTtlMs = ACCEPTED_CREDENTIAL_TTL_MS,
    rejectedTtlMs = REJECTED_CREDENTIAL_TTL_MS,
    maxEntries = CREDENTIAL_CACHE_MAX_ENTRIES,
    now = Date.now,
  }: {
    acceptedTtlMs?: number;
    rejectedTtlMs?: number;
    maxEntries?: number;
    now?: () => number;
  } = {}
): CredentialValidator {
  const cache = new Map<string, CachedValidation>();
  const inFlight = new Map<string, Promise<AuthenticatedCredential | null>>();

  const remember = (key: string, principal: string | null) => {
    const ttlMs = principal === null ? rejectedTtlMs : acceptedTtlMs;
    if (ttlMs <= 0) {
      return;
    }
    cache.delete(key);
    // Map keeps insertion order, so the first key is the oldest entry.
    if (cache.size >= maxEntries) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) {
        cache.delete(oldest);
      }
    }
    cache.set(key, { expiresAt: now() + ttlMs, principal });
  };

  return async (credential) => {
    const key = createHash("sha256").update(credential).digest("hex");
    const cached = cache.get(key);
    if (cached !== undefined) {
      if (cached.expiresAt > now()) {
        return cached.principal === null
          ? null
          : { credential, principal: cached.principal };
      }
      cache.delete(key);
    }

    const pending = inFlight.get(key);
    if (pending) {
      return pending;
    }

    const check = validator(credential)
      .then((authenticated) => {
        remember(key, authenticated?.principal ?? null);
        return authenticated;
      })
      .finally(() => {
        inFlight.delete(key);
      });
    inFlight.set(key, check);
    return check;
  };
}

/**
 * Build the HTTP application without starting a listener.
 *
 * A single v2 handler serves the 2026-07-28 protocol and the SDK's default
 * stateless 2025 fallback. Every presented credential is validated per
 * exchange (through a one-minute result cache), so no credential or principal
 * is retained in a server-side MCP session. Every exchange requires a credential: the 401 + WWW-Authenticate
 * challenge on the first unauthenticated request is what spec-compliant
 * clients treat as the trigger to start the OAuth flow, and serving
 * discovery anonymously would leave clients that equate "tools listed" with
 * "signed in" stuck connected but unable to authorize.
 */
export function createHttpApp(options: HttpAppOptions = {}): Search1ApiHttpApp {
  const app = express();
  const credentialValidator = cacheCredentialValidation(
    options.validateCredential ?? validateCredential
  );
  const authorizationServer = normalizeAuthorizationServer(
    options.authorizationServer ??
      process.env.OAUTH_AUTHORIZATION_SERVER ??
      DEFAULT_AUTHORIZATION_SERVER
  );
  const allowedHostnames =
    options.allowedHostnames ?? configuredAllowedHostnames();
  const allowedOriginHostnames =
    options.allowedOriginHostnames ?? configuredAllowedOriginHostnames();
  const validateHost = hostHeaderValidation(allowedHostnames);
  const validateOrigin = originValidation(allowedOriginHostnames);

  const mcpHandler = createMcpHandler(
    ({ authInfo, requestInfo }) =>
      createMcpServer(toolCredential(authInfo), {
        transport: "mcp-remote",
        userAgent: requestInfo?.headers.get("user-agent") ?? undefined,
      }),
    {
      legacy: "stateless",
      onerror: (error) => log("MCP handler error:", error),
    }
  );
  const nodeHandler = toNodeHandler(mcpHandler, {
    onerror: (error) => log("MCP Node adapter error:", error),
  });

  // Refusals (Host/Origin checks, rejected credentials, protocol errors) are
  // otherwise silent, which leaves a failing directory scanner undiagnosable.
  // The bare 401 challenge that starts OAuth discovery is routine and only
  // logged when it opens a connection (initialize or server/discover), so each
  // client's connect attempt shows up once with its outcome.
  app.use("/mcp", (req, res, next) => {
    res.on("finish", () => {
      const hasCredential = extractCredential(req) !== undefined;
      const body: Record<string, any> | undefined =
        req.body && typeof req.body === "object" ? req.body : undefined;
      const rpcMethod =
        body && "method" in body ? String(body.method) : undefined;
      const opensConnection =
        rpcMethod === "initialize" || rpcMethod === "server/discover";
      const refused =
        res.statusCode >= 400 && !(res.statusCode === 401 && !hasCredential);
      if (!refused && !opensConnection) {
        return;
      }
      const clientInfo =
        body?.params?.clientInfo ??
        body?.params?._meta?.["io.modelcontextprotocol/clientInfo"];
      log(
        `${refused ? "MCP request refused" : "MCP connection"}: ${req.method} ${res.statusCode}`,
        JSON.stringify({
          rpcMethod,
          client:
            typeof clientInfo?.name === "string" ? clientInfo.name : undefined,
          credential: hasCredential,
          origin: req.headers.origin,
          host: req.headers.host,
          protocolVersion: req.headers["mcp-protocol-version"],
          accept: req.headers.accept,
          contentType: req.headers["content-type"],
          userAgent: req.headers["user-agent"],
        })
      );
    });
    next();
  });

  app.use((req, res, next) => {
    if (!validateHost(req, res)) {
      return;
    }
    next();
  });

  // The service root points to the MCP product page. Keep
  // query parameters so bookmarked campaign/support links remain attributable.
  // Answer 200 rather than redirecting: this origin is the declared widget
  // domain, and directory checks treat a redirect as an unreachable domain.
  app.get("/", (req, res) => {
    const target = new URL("https://s1.dev/mcp-server");
    for (const [key, value] of Object.entries(req.query)) {
      if (typeof value === "string") {
        target.searchParams.append(key, value);
      }
    }
    // URLSearchParams percent-encodes quotes and angle brackets; only & needs escaping.
    const href = target.toString().replaceAll("&", "&amp;");
    res
      .status(200)
      .set("Link", '<https://s1.dev/mcp-server>; rel="canonical"')
      .type("html")
      .send(
        `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
          `<title>Search1API MCP Server</title>` +
          `<link rel="canonical" href="https://s1.dev/mcp-server">` +
          `<meta http-equiv="refresh" content="0; url=${href}">` +
          `</head><body><p>Search1API MCP Server. Continue to <a href="${href}">s1.dev/mcp-server</a>.</p></body></html>`
      );
  });

  // /mcp is a transport endpoint that answers nothing without a credential,
  // so search engines gain nothing from walking this host. Keep the OAuth
  // discovery documents reachable for agents.
  app.get("/robots.txt", (_req, res) => {
    res
      .type("text/plain")
      .send(
        ["User-agent: *", "Disallow: /", "Allow: /.well-known/", ""].join("\n")
      );
  });

  app.get("/.well-known/openai-apps-challenge", (_req, res) => {
    res.type("text/plain").send(OPENAI_APPS_CHALLENGE_TOKEN);
  });

  // MCP clients fetch implementation icons without cookies or credentials.
  app.get(SERVER_ICON_PATH, (_req, res) => {
    res
      .set("Cache-Control", "public, max-age=3600")
      .type("image/png")
      .sendFile(SERVER_ICON_FILE);
  });

  // The resource needs no scope of its own, but clients that find no scope
  // here fall back to every scope the authorization server lists, including
  // Clerk's public_metadata and private_metadata, which dynamically registered
  // clients may not request. Search1API checks no scope on the token, and
  // offline_access alone is in every dynamic client's grant, including clients
  // registered before openid joined Clerk's defaults.
  const protectedResourceMetadata = {
    resource: MCP_RESOURCE,
    authorization_servers: [authorizationServer],
    scopes_supported: OAUTH_SCOPES,
    bearer_methods_supported: ["header"],
    resource_documentation: "https://s1.dev/auth.md",
  };

  app.get(
    [
      "/.well-known/oauth-protected-resource",
      "/.well-known/oauth-protected-resource/mcp",
    ],
    (_req, res) => {
      res
        .set("Cache-Control", OAUTH_DISCOVERY_CACHE_CONTROL)
        .type("application/json")
        .json(protectedResourceMetadata);
    }
  );

  // A single static document for directories that read one URL rather than
  // speak MCP. The transport endpoint challenges every unauthenticated
  // request so clients trigger OAuth at connect time, which makes this card
  // the only pre-connection description of the tool set. It is built from
  // ALL_TOOLS, so it cannot drift from the real tool set.
  app.get("/.well-known/mcp/server-card.json", (_req, res) => {
    res
      .set("Cache-Control", OAUTH_DISCOVERY_CACHE_CONTROL)
      .type("application/json")
      .json({
        name: "Search1API",
        version: PACKAGE_VERSION,
        icons: SERVER_ICONS,
        description:
          "Remote MCP server for Search1API. Gives AI agents live search across Google, Bing, and platforms such as GitHub, Reddit, X, arXiv, WeChat, and Bilibili, plus news, full-page reading and summaries, site link discovery, Google Maps places, structured social media and e-commerce data, page and X post screenshots, and GitHub, Hacker News, and X trends.",
        serverUrl: MCP_RESOURCE,
        tools: ALL_TOOLS.map((tool) => ({
          name: tool.name,
          title: tool.title,
          description: tool.description,
          inputSchema: tool.inputSchema,
          annotations: { ...tool.annotations, title: tool.title },
        })),
        serverInfo: {
          name: "Search1API",
          title: "Search1API MCP",
          version: PACKAGE_VERSION,
          icons: SERVER_ICONS,
        },
        protocolVersion: "2026-07-28",
        transport: { type: "streamable-http", endpoint: MCP_RESOURCE },
        capabilities: {
          tools: {},
          resources: {},
          extensions: { "io.modelcontextprotocol/skills": {} },
        },
        authentication: {
          type: "oauth2",
          protectedResourceMetadata: MCP_RESOURCE_METADATA,
          authorizationServerMetadata:
            authorizationServerMetadataUrl(authorizationServer),
          legacyApiKey: {
            supported: true,
            method: "Authorization: Bearer SEARCH1API_KEY",
          },
        },
        homepage: "https://s1.dev",
        documentation: "https://s1.dev/docs",
      });
  });

  app.get("/.well-known/oauth-authorization-server", (_req, res) => {
    res
      .set("Cache-Control", OAUTH_DISCOVERY_CACHE_CONTROL)
      .redirect(302, authorizationServerMetadataUrl(authorizationServer));
  });

  app.use("/mcp", (req, res, next) => {
    if (!validateOrigin(req, res)) {
      return;
    }
    next();
  });

  // A person opening the MCP URL in a browser gets setup instructions instead
  // of a bare 401. MCP clients POST, or GET with text/event-stream, and still
  // draw the challenge that starts OAuth; a presented credential always goes
  // through to the transport.
  app.get("/mcp", (req, res, next) => {
    const accept = req.headers.accept ?? "";
    if (
      extractCredential(req) !== undefined ||
      accept.includes("text/event-stream") ||
      !accept.includes("text/html")
    ) {
      next();
      return;
    }
    res
      .status(200)
      .set("Cache-Control", "public, max-age=300")
      .set("Vary", "Accept, Authorization")
      .type("html")
      .send(renderSetupPage());
  });

  app.use(express.json());

  app.all("/mcp", async (req, res) => {
    const outcome = await authenticateMcpRequest(
      req,
      res,
      credentialValidator
    );
    if (outcome.status === "handled") {
      return;
    }

    if (outcome.status === "authenticated") {
      const authInfo: AuthInfo = {
        token: outcome.credential.credential,
        clientId: outcome.credential.principal,
        scopes: [],
      };
      (req as express.Request & { auth?: AuthInfo }).auth = authInfo;
    }

    await nodeHandler(req, res, req.body);
  });

  // Express renders an HTML page for anything that fails before a route runs --
  // most often body-parser rejecting a malformed or oversized payload. MCP
  // clients and directory validators only parse JSON-RPC, so shape it here.
  app.use(
    "/mcp",
    (
      error: Error & { status?: number; statusCode?: number },
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (res.headersSent) {
        next(error);
        return;
      }
      log("MCP request rejected before dispatch:", error);

      const status = error.status ?? error.statusCode ?? 500;
      const clientError = status >= 400 && status < 500;
      res.status(clientError ? status : 500).json({
        jsonrpc: "2.0",
        error: {
          code: clientError ? PARSE_ERROR : INTERNAL_ERROR,
          message: clientError
            ? "The request body is not a valid JSON-RPC message."
            : "The MCP request could not be processed.",
        },
        id: null,
      });
    }
  );

  return {
    app,
    mcpHandler,
    close: () => mcpHandler.close(),
  };
}

// An issuer is an HTTPS origin, optionally with a path: Clerk's is a bare
// origin, Better Auth's is `https://app.s1.dev/api/auth` (RFC 8414 section 3.1).
function normalizeAuthorizationServer(value: string): string {
  const url = new URL(value.trim());
  const isHttpsIssuer =
    url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    !url.search &&
    !url.hash &&
    !value.includes("?") &&
    !value.includes("#");

  if (!isHttpsIssuer) {
    throw new Error(
      "OAUTH_AUTHORIZATION_SERVER must be a valid HTTPS issuer"
    );
  }

  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

/** RFC 8414 metadata URL: the well-known segment goes before the issuer path. */
function authorizationServerMetadataUrl(issuer: string): string {
  const url = new URL(issuer);
  const path = url.pathname === "/" ? "" : url.pathname;
  return `${url.origin}/.well-known/oauth-authorization-server${path}`;
}

function configuredAllowedHostnames(): string[] {
  const configured = (process.env.MCP_ALLOWED_HOSTS ?? "")
    .split(",")
    .map((hostname) => hostname.trim())
    .filter(Boolean);

  return [
    ...new Set([
      "mcp.search1api.com",
      "localhost",
      "127.0.0.1",
      "[::1]",
      ...configured,
    ]),
  ];
}

function configuredAllowedOriginHostnames(): string[] {
  const configured = (process.env.MCP_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((hostname) => hostname.trim())
    .filter(Boolean);

  return [
    ...new Set([
      "mcp.search1api.com",
      "localhost",
      "127.0.0.1",
      "[::1]",
      ...configured,
    ]),
  ];
}

/** Start the production HTTP listener. */
export function startHttpServer(
  port = Number.parseInt(process.env.PORT || "3000", 10)
): Search1ApiHttpApp & { httpServer: HttpServer } {
  const httpApp = createHttpApp();
  const httpServer = httpApp.app.listen(port, () => {
    log(
      `Search1API MCP HTTP server listening on http://localhost:${port}/mcp`
    );
  });

  let closing = false;
  const shutdown = async () => {
    if (closing) {
      return;
    }
    closing = true;
    log("Shutting down HTTP server...");
    await httpApp.close();
    if (httpServer.listening) {
      await new Promise<void>((resolve, reject) => {
        httpServer.close((error) => (error ? reject(error) : resolve()));
      });
    }
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  return { ...httpApp, httpServer, close: shutdown };
}

/** Extract a Bearer credential, retaining the legacy query-key fallback. */
function extractCredential(req: express.Request): string | undefined {
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) {
    return auth.slice(7).trim() || undefined;
  }
  const queryKey = req.query.apiKey;
  if (typeof queryKey === "string" && queryKey.trim()) {
    return queryKey.trim();
  }
  return undefined;
}

function challenge(
  res: express.Response,
  message: string,
  error?: "invalid_token"
) {
  const errorParameter = error ? `, error="${error}"` : "";
  res.set(
    "WWW-Authenticate",
    `Bearer resource_metadata="${MCP_RESOURCE_METADATA}", scope="${OAUTH_SCOPES.join(" ")}"${errorParameter}`
  );
  res.status(401).json({
    jsonrpc: "2.0",
    error: { code: UNAUTHENTICATED, message },
    id: null,
  });
}

/**
 * Resolve the credential a tool handler is allowed to spend.
 *
 * Unauthenticated exchanges are answered 401 by authenticateMcpRequest and
 * never reach the MCP handler, so no tool handler should observe one. Should a
 * future routing change let a call through, fail loudly here rather than let
 * makeRequest fall back to the operator's own SEARCH1API_KEY and bill an
 * unauthenticated caller to us.
 */
function toolCredential(authInfo?: AuthInfo) {
  if (authInfo?.token) {
    return authInfo.token;
  }
  return unauthenticatedCredential(
    "Authentication is required to call Search1API tools."
  );
}

type McpAuthOutcome =
  | { status: "authenticated"; credential: AuthenticatedCredential }
  | { status: "handled" };

async function authenticateMcpRequest(
  req: express.Request,
  res: express.Response,
  credentialValidator: CredentialValidator
): Promise<McpAuthOutcome> {
  const credential = extractCredential(req);
  if (!credential) {
    // The 401 + WWW-Authenticate challenge is the standardized trigger for
    // the client-side OAuth flow; serving any method without a credential
    // would leave clients that treat a successful connect as "signed in"
    // with no way to start authorizing.
    challenge(
      res,
      "Authentication is required. Use OAuth 2.1 discovery or provide a Search1API API key as a Bearer token."
    );
    return { status: "handled" };
  }

  // A presented credential is validated even on a discovery method, so an
  // expired token still draws the OAuth challenge when a client reconnects
  // rather than surfacing as a failed tool call later in the session.
  let authenticated: AuthenticatedCredential | null;
  try {
    authenticated = await credentialValidator(credential);
  } catch (error) {
    log("Credential validation failed:", error);
    res.status(503).json({
      jsonrpc: "2.0",
      error: {
        code: -32002,
        message: "Search1API authentication is temporarily unavailable.",
      },
      id: null,
    });
    return { status: "handled" };
  }

  if (!authenticated) {
    challenge(
      res,
      "The Bearer credential is invalid or expired.",
      "invalid_token"
    );
    return { status: "handled" };
  }
  return { status: "authenticated", credential: authenticated };
}

function installGlobalErrorLogging() {
  process.on("uncaughtException", (error) => {
    log("Uncaught exception:", error);
  });

  process.on("unhandledRejection", (reason) => {
    log("Unhandled rejection:", reason);
  });
}

const isMain =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  installGlobalErrorLogging();
  startHttpServer();
}
