import {
  INVALID_PARAMS,
  ProtocolError,
  type CallToolResult,
} from "@modelcontextprotocol/server";
import { log } from "../utils.js";
import { handleSearch } from "./search.js";
import { handleCrawl } from "./crawl.js";
import { handleSitemap } from "./sitemap.js";
import { handleNews } from "./news.js";
import { handleTrending } from "./trending.js";
import { handleRenderResults } from "./render-results.js";
import { handleAsk } from "./ask.js";
import { handleMaps } from "./maps.js";
import { handleQueryDataset } from "./dataset.js";
import { handleDeepcrawl } from "./deepcrawl.js";
import { handleScreenshot } from "./screenshot.js";
import { handleEcommerce, handleSocial } from "./verticals.js";
import {
  SEARCH_TOOL,
  CRAWL_TOOL,
  SITEMAP_TOOL,
  NEWS_TOOL,
  TRENDING_TOOL,
  ASK_TOOL,
  MAPS_TOOL,
  QUERY_DATASET_TOOL,
  DEEPCRAWL_TOOL,
  SCREENSHOT_TOOL,
  SOCIAL_TOOL,
  ECOMMERCE_TOOL,
  RENDER_RESULTS_TOOL,
} from "./index.js";

/**
 * Dispatch request based on tool name
 * @param toolName Name of the tool
 * @param args Tool parameters
 * @param apiKey Optional request credential
 * @returns Tool processing result
 */
export async function handleToolCall(
  toolName: string,
  args: unknown,
  apiKey?: string
): Promise<CallToolResult> {
  log(`Handling tool call: ${toolName}`);

  switch (toolName) {
    case SEARCH_TOOL.name:
      return await handleSearch(args, apiKey);

    case CRAWL_TOOL.name:
      return await handleCrawl(args, apiKey);

    case SITEMAP_TOOL.name:
      return await handleSitemap(args, apiKey);

    case NEWS_TOOL.name:
      return await handleNews(args, apiKey);

    case TRENDING_TOOL.name:
      return await handleTrending(args, apiKey);

    case ASK_TOOL.name:
      return await handleAsk(args, apiKey);

    case MAPS_TOOL.name:
      return await handleMaps(args, apiKey);
    case QUERY_DATASET_TOOL.name:
      return await handleQueryDataset(args, apiKey);

    case DEEPCRAWL_TOOL.name:
      return await handleDeepcrawl(args, apiKey);

    case SCREENSHOT_TOOL.name:
      return await handleScreenshot(args, apiKey);

    case SOCIAL_TOOL.name:
      return await handleSocial(args, apiKey);

    case ECOMMERCE_TOOL.name:
      return await handleEcommerce(args, apiKey);

    case RENDER_RESULTS_TOOL.name:
      return await handleRenderResults(args);

    default:
      log(`Unknown tool: ${toolName}`);
      throw new ProtocolError(INVALID_PARAMS, `Unknown tool: ${toolName}`);
  }
}
