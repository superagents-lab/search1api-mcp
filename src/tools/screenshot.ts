import { X_POST_URL, isValidScreenshotArgs } from '../types.js';
import { makeBinaryRequest } from '../api.js';
import { formatError } from '../utils.js';
import { API_CONFIG } from '../config.js';
import {
  INVALID_PARAMS,
  ProtocolError,
  type CallToolResult,
} from "@modelcontextprotocol/server";

/** Lossy formats keep the image small enough for a model to look at. */
const DEFAULT_FORMAT = 'webp';
const LOSSY_QUALITY = 80;

/**
 * Implementation of the screenshot tool: POST /screenshot. A web page comes
 * back as a browser capture; an X post link comes back as a post card.
 */
export async function handleScreenshot(
  args: unknown,
  apiKey?: string
): Promise<CallToolResult> {
  if (!isValidScreenshotArgs(args)) {
    throw new ProtocolError(INVALID_PARAMS, "Invalid screenshot arguments");
  }

  const isPost = X_POST_URL.test(args.url.trim());
  const format = args.format ?? DEFAULT_FORMAT;
  const body: Record<string, unknown> = {
    url: args.url,
    format,
    ...(format !== 'png' && { quality: LOSSY_QUALITY }),
    ...(args.color_scheme !== undefined && { color_scheme: args.color_scheme }),
  };
  if (isPost) {
    body.tweet = {
      ...(args.background !== undefined && { background: args.background }),
      ...(args.show_metrics !== undefined && { show_metrics: args.show_metrics }),
    };
  } else {
    if (args.full_page !== undefined) body.full_page = args.full_page;
    if (args.selector !== undefined) body.selector = args.selector;
    if (args.width !== undefined || args.height !== undefined) {
      body.viewport = {
        ...(args.width !== undefined && { width: args.width }),
        ...(args.height !== undefined && { height: args.height }),
      };
    }
  }

  try {
    const image = await makeBinaryRequest(API_CONFIG.ENDPOINTS.SCREENSHOT, body, apiKey);
    if (!image.contentType.startsWith('image/')) {
      throw new Error(`Unexpected response type ${image.contentType}`);
    }
    const structuredContent = {
      url: args.url,
      kind: isPost ? 'x_post' : 'page',
      content_type: image.contentType,
      bytes: image.bytes.byteLength,
      ...(image.requestId && { request_id: image.requestId }),
    };
    return {
      structuredContent,
      content: [
        {
          type: "image",
          data: Buffer.from(image.bytes).toString('base64'),
          mimeType: image.contentType,
        },
        {
          type: "text",
          text: JSON.stringify(structuredContent),
        },
      ],
    };
  } catch (error) {
    return {
      content: [{
        type: "text",
        text: `Screenshot API error: ${formatError(error)}`
      }],
      isError: true
    };
  }
}
