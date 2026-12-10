import { CrawlArgs, CrawlResponse, isValidCrawlArgs } from '../types.js';
import { makeRequest } from '../api.js';
import { formatError, log } from '../utils.js';
import { API_CONFIG } from '../config.js';
import {
  INVALID_PARAMS,
  ProtocolError,
  type CallToolResult,
} from "@modelcontextprotocol/server";

/**
 * Implementation of the crawl tool
 */
export async function handleCrawl(
  args: unknown,
  apiKey?: string
): Promise<CallToolResult> {
  if (!isValidCrawlArgs(args)) {
    throw new ProtocolError(INVALID_PARAMS, "Invalid crawl arguments");
  }

  const { url, highlights, include_content } = args;
  const body: Record<string, unknown> = { url };
  if (highlights !== undefined) {
    body.highlights = include_content
      ? { query: highlights, include_content: true }
      : { query: highlights };
  }

  log("Starting crawl for:", url);

  try {
    const startTime = Date.now();
    const response = await makeRequest<CrawlResponse>(
      API_CONFIG.ENDPOINTS.CRAWL,
      body,
      apiKey
    );
    const endTime = Date.now();
    log(`Crawl completed successfully in ${endTime - startTime}ms`);

    const page = response.results;
    const passages = page.highlights;
    const result = {
      id: page.link || url,
      title: page.title,
      url: page.link || url,
      text: page.content ?? passages?.join("\n\n") ?? "",
      ...(passages !== undefined && { highlights: passages }),
      metadata: {
        source: "search1api",
        ...(page.highlights_error !== undefined && { highlights_error: page.highlights_error }),
      },
    };
    const structuredContent = { result };

    return {
      structuredContent,
      content: [{
        type: "text",
        text: JSON.stringify(structuredContent)
      }]
    };
  } catch (error) {
    log("Crawl error:", error);
    return {
      content: [{
        type: "text",
        text: `Crawl API error: ${formatError(error)}`
      }],
      isError: true
    };
  }
}
