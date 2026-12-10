import {
  type ClientCapabilities,
  INTERNAL_ERROR,
  McpServer,
  ProtocolError,
  type RegisteredTool,
  fromJsonSchema,
  type JsonSchemaType,
} from "@modelcontextprotocol/server";
import { Agentback } from "agentback";
import { attachToMcp } from "agentback/mcp";
import { AGENTBACK_PROJECT_KEY } from "./config.js";
import { feedbackIdentity } from "./feedback.js";
import { handleReadResource, RESOURCES } from "./resources.js";
import { handleToolCall } from "./tools/handlers.js";
import { ALL_TOOLS } from "./tools/index.js";
import { verticalPlatformLabels } from "./tools/verticals-catalog.js";
import {
  MCP_APP_MIME_TYPE,
  SEARCH_UI_META,
  SEARCH_UI_URI,
  SEARCH_UI_COMPAT_URIS,
  readSearchUi,
} from "./ui.js";
import { formatError, log } from "./utils.js";
import { type McpTransport, withClientChannel } from "./client-channel.js";
import { PACKAGE_VERSION } from "./version.js";
import { topUpRequest, trackCreditShortfall } from "./topup.js";
import { SKILLS } from "./skills.js";
import { SERVER_DESCRIPTION, SERVER_ICONS } from "./branding.js";

export type CredentialProvider = string | (() => string | undefined);

/** JSON-RPC error code this server uses for a missing or rejected credential. */
export const UNAUTHENTICATED = -32001;

/**
 * Build a credential provider that refuses instead of resolving.
 *
 * Both entry points serve tool metadata without a credential, so a tool handler
 * can be reached with nothing to spend. Refusing here keeps makeRequest from
 * falling back to the operator's own SEARCH1API_KEY and billing an
 * unauthenticated caller's search to us.
 */
export function unauthenticatedCredential(message: string): CredentialProvider {
  return () => {
    throw new ProtocolError(UNAUTHENTICATED, message);
  };
}

/**
 * Create one transport-neutral MCP server instance.
 *
 * The v2 serving entries call this factory once per modern HTTP exchange,
 * once per stateless legacy HTTP request, or once per stdio connection.
 * All transports expose the same data tools and optional rendering tool.
 */
export function createMcpServer(
  credential?: CredentialProvider,
  channel: { transport: McpTransport; userAgent?: string } = {
    transport: "mcp-local",
  }
): McpServer {
  log("Creating Search1API MCP server");

  const server = new McpServer(
    {
      name: "search1api",
      title: "Search1API",
      version: PACKAGE_VERSION,
      icons: SERVER_ICONS,
      websiteUrl: "https://s1.dev",
      description: SERVER_DESCRIPTION,
    },
    { instructions: `Use search, news, ask, maps, query_dataset, crawl, deepcrawl, sitemap and trending to retrieve data; query_dataset answers questions covered by a verified dataset (GTA 6 gameplay). Use social for structured data (profiles, posts, comments, videos, transcripts) from ${verticalPlatformLabels("social")}, and ecommerce for structured product data (search, details, offers, reviews) from ${verticalPlatformLabels("ecommerce")}. Use screenshot for an image of a page or of an X post. Call render_results with selected existing results only when the user wants to browse sources or a visual list helps. Rendering never repeats a search or consumes search credits; unsupported UI clients receive a readable text list.` }
  );

  for (const tool of ALL_TOOLS) {
    const inputSchema = fromJsonSchema<Record<string, unknown>>(
      tool.inputSchema as JsonSchemaType
    );
    const outputSchema = tool.outputSchema
      ? fromJsonSchema<Record<string, unknown>>(
          tool.outputSchema as JsonSchemaType
        )
      : undefined;

    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema,
        ...(outputSchema ? { outputSchema } : {}),
        annotations: { ...tool.annotations, title: tool.title },
        _meta: tool._meta,
      },
      async (args, ctx) => {
        try {
          const bearerCredential =
            typeof credential === "function" ? credential() : credential;
          log(`Tool call received: ${tool.name}`);
          // clientInfo is per request on the 2026 era and per connection on
          // stdio; a stateless legacy HTTP call has neither, so the MCP
          // request's User-Agent stands in.
          const app =
            server.server.getClientVersion()?.name ?? channel.userAgent;
          const { value: result, shortfall } = await trackCreditShortfall(() =>
            withClientChannel({ transport: channel.transport, app }, () =>
              handleToolCall(tool.name, args, bearerCredential)
            )
          );
          const envelope = (ctx.mcpReq.envelope ?? {}) as Record<string, unknown>;
          const protocolVersion = envelope["io.modelcontextprotocol/protocolVersion"];
          return (
            topUpRequest(shortfall, {
              protocolVersion:
                typeof protocolVersion === "string" ? protocolVersion : undefined,
              urlElicitation: Boolean(
                (
                  (envelope["io.modelcontextprotocol/clientCapabilities"] ??
                    server.server.getClientCapabilities()) as
                    | ClientCapabilities
                    | undefined
                )?.elicitation?.url
              ),
              inputResponses: ctx.mcpReq.inputResponses,
            }) ?? result
          );
        } catch (error) {
          throw normalizeProtocolError(`handling tool call ${tool.name}`, error);
        }
      }
    );
  }

  // Lets agents report wrong results, unresolved errors or missing
  // capabilities. Reporting is free and spends no Search1API credit.
  const feedbackTool = attachToMcp(
    server,
    new Agentback({ projectKey: AGENTBACK_PROJECT_KEY }),
    {
      product: "Search1API",
      identify: () => feedbackIdentity(resolveCredential(credential)),
    }
  ) as RegisteredTool;
  // Directory reviews (ChatGPT, Claude) expect all three hints as explicit
  // booleans; the SDK leaves destructiveHint unset. A report only adds a
  // record, so it is a non-destructive, non-idempotent write.
  feedbackTool.update({
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
  });

  for (const resource of RESOURCES) {
    server.registerResource(
      resource.name,
      resource.uri,
      {
        description: resource.description,
        mimeType: resource.mimeType,
      },
      async (uri) => {
        try {
          const result = handleReadResource(uri.href);
          return {
            contents: [
              {
                uri: uri.href,
                mimeType: result.mimeType || "application/json",
                text: JSON.stringify(result),
              },
            ],
          };
        } catch (error) {
          throw normalizeProtocolError("reading resource", error);
        }
      }
    );
  }

  if (SEARCH_UI_URI) {
    for (const resourceUri of [SEARCH_UI_URI, ...SEARCH_UI_COMPAT_URIS]) {
      server.registerResource(
        resourceUri === SEARCH_UI_URI ? "search-ui" : "search-ui-compat",
        resourceUri,
        {
          title: "Source results view",
          description: "Interactive view of already retrieved source results",
          mimeType: MCP_APP_MIME_TYPE,
          _meta: SEARCH_UI_META,
        },
        async (uri) => {
          try {
            return {
              contents: [
                {
                  uri: uri.href,
                  mimeType: MCP_APP_MIME_TYPE,
                  text: readSearchUi(),
                  _meta: SEARCH_UI_META,
                },
              ],
            };
          } catch (error) {
            throw normalizeProtocolError("reading search UI", error);
          }
        }
      );
    }
  }

  // Serves skill://search1api/SKILL.md and declares the Skills extension.
  SKILLS?.attach(server);

  return server;
}

// Unlike tool calls, feedback goes out without a credential when none resolves.
function resolveCredential(credential?: CredentialProvider): string | undefined {
  try {
    return typeof credential === "function" ? credential() : credential;
  } catch {
    return undefined;
  }
}

function normalizeProtocolError(context: string, error: unknown): ProtocolError {
  log(`Error ${context}:`, error);

  if (error instanceof ProtocolError) {
    return error;
  }

  return new ProtocolError(
    INTERNAL_ERROR,
    `${context}: ${formatError(error)}`
  );
}
