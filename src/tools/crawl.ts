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

  const { url, highlights, include_content, summary, summary_prompt } = args;
  const body: Record<string, unknown> = { url };
  if (highlights !== undefined) {
    body.highlights = include_content
      ? { query: highlights, include_content: true }
      : { query: highlights };
  }
  const prompt = summary_prompt?.trim();
  if (summary || prompt) {
    body.summary = {
      ...(prompt && { prompt }),
      ...(include_content && { include_content: true }),
    };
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
    // final_url is where the request ended up, e.g. the full video URL of a
    // TikTok or Google Maps share short link; fall back to the link sent.
    const pageUrl = page.final_url || page.link || url;
    const result = {
      id: pageUrl,
      title: page.title,
      url: pageUrl,
      text: page.content ?? page.summary ?? passages?.join("\n\n") ?? "",
      ...(passages !== undefined && { highlights: passages }),
      ...(page.summary !== undefined && { summary: page.summary }),
      metadata: {
        source: "search1api",
        ...(page.highlights_error !== undefined && { highlights_error: page.highlights_error }),
        ...(page.summary_error !== undefined && { summary_error: page.summary_error }),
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
