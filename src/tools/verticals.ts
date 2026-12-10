import { VerticalResponse, isValidVerticalArgs } from '../types.js';
import { makeGetRequest } from '../api.js';
import { formatError } from '../utils.js';
import { API_CONFIG } from '../config.js';
import {
  VERTICAL_PARAMS,
  describePlatformEndpoints,
  findVerticalEndpoint,
  platformsWithEndpoint,
  type VerticalCategory,
} from './verticals-catalog.js';
import {
  INVALID_PARAMS,
  ProtocolError,
  type CallToolResult,
} from "@modelcontextprotocol/server";

const VERTICALS: Record<VerticalCategory, { path: string; label: string }> = {
  social: { path: API_CONFIG.ENDPOINTS.SOCIAL, label: "Social" },
  ecommerce: { path: API_CONFIG.ENDPOINTS.ECOMMERCE, label: "Ecommerce" },
};

function toolError(text: string): CallToolResult {
  return { content: [{ type: "text", text }], isError: true };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Implementation of the social and ecommerce tools:
 * GET /{category}/{platform}/{endpoint} with the params as the query string.
 * The fields of the API's envelope are returned unchanged. A platform/endpoint
 * pair the catalog does not have, or a call without a param the endpoint
 * needs, is answered here without an API request.
 */
async function handleVertical(
  category: VerticalCategory,
  args: unknown,
  apiKey?: string
): Promise<CallToolResult> {
  if (!isValidVerticalArgs(category, args)) {
    throw new ProtocolError(INVALID_PARAMS, `Invalid ${category} arguments`);
  }

  const { platform } = args;
  const endpoint = args.endpoint.trim().replace(/^\/+|\/+$/g, "").toLowerCase();
  const spec = findVerticalEndpoint(category, platform, endpoint);
  if (!spec) {
    const elsewhere = platformsWithEndpoint(category, endpoint);
    return toolError(
      `${platform} has no "${endpoint}" endpoint. Endpoints for ${platform}, with the params each takes: ${describePlatformEndpoints(category, platform)}.` +
        (elsewhere.length > 0 ? ` "${endpoint}" exists for: ${elsewhere.join(", ")}.` : "") +
        " No request was made and nothing was charged."
    );
  }

  const query = new URLSearchParams();
  for (const name of VERTICAL_PARAMS[category]) {
    const value = args[name];
    // A blank string is a param the caller left empty, not a value.
    if (value === undefined || String(value).trim() === "") continue;
    query.set(name, String(value).trim());
  }
  if (spec.needs.length > 0 && !spec.needs.some((name) => query.has(name))) {
    return toolError(
      `${platform} ${endpoint} needs ${spec.needs.join(" or ")}. No request was made and nothing was charged.`
    );
  }

  const { path, label } = VERTICALS[category];
  const search = query.toString();
  try {
    const response = await makeGetRequest<VerticalResponse>(
      `${path}/${platform}/${endpoint}${search ? `?${search}` : ""}`,
      apiKey
    );
    if (!isRecord(response) || response.success !== true || !isRecord(response.data)) {
      const message = isRecord(response) && isRecord(response.error) && response.error.message;
      throw new Error(typeof message === "string" && message ? message : "Unexpected response");
    }

    const structuredContent = {
      success: true,
      platform: typeof response.platform === "string" ? response.platform : platform,
      endpoint: typeof response.endpoint === "string" ? response.endpoint : endpoint,
      data: response.data,
      ...(isRecord(response.pagination) && { pagination: response.pagination }),
      ...(typeof response.credits_used === "number" && { credits_used: response.credits_used }),
      ...(typeof response.request_id === "string" && { request_id: response.request_id }),
    };

    return {
      structuredContent,
      content: [{
        type: "text",
        text: JSON.stringify(structuredContent)
      }]
    };
  } catch (error) {
    return toolError(`${label} API error: ${formatError(error)}`);
  }
}

export function handleSocial(args: unknown, apiKey?: string): Promise<CallToolResult> {
  return handleVertical("social", args, apiKey);
}

export function handleEcommerce(args: unknown, apiKey?: string): Promise<CallToolResult> {
  return handleVertical("ecommerce", args, apiKey);
}
