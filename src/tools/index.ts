import type { Tool } from "@modelcontextprotocol/server";
import { SEARCH_UI_URI } from "../ui.js";
import { RENDER_INPUT_SCHEMA, RENDER_OUTPUT_SCHEMA } from "./render-results.js";
import {
  VERTICAL_CHOICES,
  VERTICAL_MAX_PAGE,
  describeVerticalCredits,
  describeVerticalEndpoints,
  verticalEndpoints,
  verticalPlatformLabels,
  verticalPlatforms,
} from "./verticals-catalog.js";

type OAuthTool = Tool & {
  securitySchemes: Array<{
    type: "oauth2";
    scopes: string[];
  }>;
};

const AUTHENTICATED_READ_ONLY_WEB: Pick<
  OAuthTool,
  "_meta" | "annotations" | "securitySchemes"
> = {
  // Authentication is required, but the API does not enforce a
  // resource-specific OAuth scope for these tools.
  securitySchemes: [
    {
      type: "oauth2",
      scopes: [],
    },
  ],
  _meta: {
    securitySchemes: [
      {
        type: "oauth2",
        scopes: [],
      },
    ],
  },
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    // Every call is billed in credits, so a repeat is not free of effects.
    idempotentHint: false,
    openWorldHint: true,
  },
};

const CITABLE_RESULT_SCHEMA = {
  type: "object",
  properties: {
    id: {
      type: "string",
      description: "Stable identifier for this result; for web results this is the canonical URL",
    },
    title: {
      type: "string",
      description: "Human-readable result title",
    },
    url: {
      type: "string",
      format: "uri",
      description: "Canonical URL that clients can cite and users can open",
    },
    text: {
      type: "string",
      description: "Result snippet or extracted page text when available",
    },
    metadata: {
      type: "object",
      description: "Additional source metadata",
      additionalProperties: true,
    },
  },
  required: ["id", "title", "url"],
};

const SEARCH_OUTPUT_SCHEMA: NonNullable<Tool["outputSchema"]> = {
  type: "object",
  properties: {
    results: {
      type: "array",
      description: "Matching sources, most relevant first; read any url in full with crawl",
      items: CITABLE_RESULT_SCHEMA,
    },
  },
  required: ["results"],
};

// Search tool definition
export const SEARCH_TOOL: OAuthTool = {
  name: "search",
  title: "Web search",
  description:
    "Search the live web through one chosen engine: Google, Bing, DuckDuckGo, or Yahoo for the open web, or a specialized source such as GitHub, Reddit, X, YouTube, arXiv, Wikipedia, WeChat, or Bilibili when the user wants results from that platform. Use when the user needs current information, sources, or research. Returns citable results with id, title, URL, and text; read any URL in full with crawl.",
  ...AUTHENTICATED_READ_ONLY_WEB,
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description: "Short, focused search query",
      },
      max_results: {
        type: "number",
        minimum: 1,
        maximum: 50,
        description: "How many sources the answer needs; a handful suits most questions, more suits a broad survey",
        default: 10,
      },
      search_service: {
        type: "string",
        description: "Search engine to use; choose one only when it matches the user's source intent",
        default: "google",
        enum: ["google", "bing", "bingcn", "duckduckgo", "yahoo", "yandex", "x", "reddit", "github", "youtube", "arxiv", "wechat", "bilibili", "imdb", "wikipedia", "grokipedia"],
      },
      page: {
        type: "number",
        minimum: 1,
        maximum: 100,
        description: "Which page of results to fetch when the first page was not enough; only bing, bingcn, and grokipedia paginate, other engines ignore it",
        default: 1,
      },
      crawl_results: {
        type: "number",
        minimum: 0,
        description: "How many top results to also read in full, so their text holds the whole page instead of a snippet. Each successful page retrieval adds 1 credit to the search's own cost of 1 credit per 10 results returned",
        default: 0,
      },
      include_sites: {
        type: "array",
        items: {
          type: "string",
        },
        description: "Domains to include when the user explicitly scopes the search",
        default: [],
      },
      exclude_sites: {
        type: "array",
        items: {
          type: "string",
        },
        description: "Domains to exclude from the search",
        default: [],
      },
      time_range: {
        type: "string",
        description: "Restrict results to those published recently, for time-sensitive questions; leave unset for evergreen topics",
        enum: ["day", "week", "month", "year"],
      },
      start_date: {
        type: "string",
        format: "date",
        description: "For a specific window (e.g. 2026-12-05): drop results dated before this UTC day, YYYY-MM-DD. Use instead of time_range",
      },
      end_date: {
        type: "string",
        format: "date",
        description: "Drop results dated after this UTC day, YYYY-MM-DD (inclusive). Use with start_date instead of time_range",
      },
    },
    required: ["query"],
  },
  outputSchema: SEARCH_OUTPUT_SCHEMA,
  _meta: {
    ...AUTHENTICATED_READ_ONLY_WEB._meta,
    "openai/toolInvocation/invoking": "Searching the web…",
    "openai/toolInvocation/invoked": "Search results",
  },
};

// News tool definition
export const NEWS_TOOL: OAuthTool = {
  name: "news",
  title: "News search",
  description:
    "Search current news when the user asks about recent events, announcements, or coverage. Returns a list of articles with title, URL, publication date when known, and a short snippet, linking to the original publisher.",
  ...AUTHENTICATED_READ_ONLY_WEB,
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description: "Short, focused news query",
      },
      max_results: {
        type: "number",
        minimum: 1,
        maximum: 50,
        description: "How many articles the answer needs; a handful suits most questions, more suits broad coverage",
        default: 10,
      },
      search_service: {
        type: "string",
        description: "News engine to use; hackernews returns Hacker News discussions instead of publisher articles",
        default: "bing",
        enum: ["google", "bing", "duckduckgo", "yahoo", "hackernews"],
      },
      include_sites: {
        type: "array",
        items: {
          type: "string",
        },
        description: "News domains to include",
        default: [],
      },
      exclude_sites: {
        type: "array",
        items: {
          type: "string",
        },
        description: "News domains to exclude",
        default: [],
      },
      time_range: {
        type: "string",
        description: "Only return articles published within this window; use day for breaking news",
        enum: ["day", "week", "month", "year"],
      },
      start_date: {
        type: "string",
        format: "date",
        description: "For a specific window (e.g. 2026-12-05): drop articles dated before this UTC day, YYYY-MM-DD. Use instead of time_range",
      },
      end_date: {
        type: "string",
        format: "date",
        description: "Drop articles dated after this UTC day, YYYY-MM-DD (inclusive). Use with start_date instead of time_range",
      },
    },
    required: ["query"],
  },
  outputSchema: SEARCH_OUTPUT_SCHEMA,
  _meta: {
    ...AUTHENTICATED_READ_ONLY_WEB._meta,
    "openai/toolInvocation/invoking": "Searching news…",
    "openai/toolInvocation/invoked": "News results",
  },
};

// Crawl tool definition
export const CRAWL_TOOL: OAuthTool = {
  name: "crawl",
  title: "Read a web page",
  description:
    "Read a public web page supplied by the user or returned by search. Returns its title, URL, and main content as text, so you can answer from the full page instead of a snippet. When you only need part of a long page (a price, a date, one section of the docs), pass highlights with what you are looking for: you get only the passages that answer it, copied verbatim in page order, which keeps your context small. When only the gist of a long page is needed, pass summary (optionally summary_prompt to steer it) to get a short summary instead of the page. Costs 1 credit, plus 2 when highlights are returned and 2 when a summary is returned.",
  ...AUTHENTICATED_READ_ONLY_WEB,
  inputSchema: {
    type: "object",
    properties: {
      url: {
        type: "string",
        format: "uri",
        description: "Address of the page to read, such as a link the user shared or a URL from search results",
      },
      highlights: {
        type: "string",
        minLength: 1,
        maxLength: 1000,
        description: "What you need from the page, as a question or phrase. Returns only the passages that answer it instead of the whole page",
      },
      summary: {
        type: "boolean",
        description: "Return a short summary of the page (an overview sentence and up to 6 key points) instead of the whole page",
      },
      summary_prompt: {
        type: "string",
        maxLength: 4000,
        description: "What the summary should focus on and how it should read (length, format, language). Implies summary",
      },
      include_content: {
        type: "boolean",
        description: "With highlights or summary, also return the whole page in text. Defaults to false",
      },
    },
    required: ["url"],
  },
  outputSchema: {
    type: "object",
    properties: {
      result: {
        ...CITABLE_RESULT_SCHEMA,
        properties: {
          ...CITABLE_RESULT_SCHEMA.properties,
          highlights: {
            type: "array",
            items: { type: "string" },
            description: "With highlights: the passages that answer the query, verbatim, in page order; empty when nothing on the page is relevant",
          },
          summary: {
            type: "string",
            description: "With summary: a short summary of the page",
          },
        },
        description: "The page that was read; text holds its main content, or the summary, or the highlights joined, when only those were requested. metadata.highlights_error / metadata.summary_error is set when they could not be built, and text then holds the whole page",
      },
    },
    required: ["result"],
  },
};

// Sitemap tool definition
export const SITEMAP_TOOL: OAuthTool = {
  name: "sitemap",
  title: "Discover links on a site",
  description:
    "Discover related public links from a page or domain when the user wants to explore a site's structure or available pages. Returns a list of absolute URLs found on that site, which can then be read with crawl.",
  ...AUTHENTICATED_READ_ONLY_WEB,
  inputSchema: {
    type: "object",
    properties: {
      url: {
        type: "string",
        format: "uri",
        description: "Public page or domain URL whose links should be discovered",
      },
    },
    required: ["url"],
  },
  outputSchema: {
    type: "object",
    properties: {
      links: {
        type: "array",
        description: "Absolute URLs discovered on the site, without titles or page content",
        items: {
          type: "string",
          format: "uri",
        },
      },
    },
    required: ["links"],
  },
};

// Trending tool definition
export const TRENDING_TOOL: OAuthTool = {
  name: "trending",
  title: "Explore trending topics",
  description:
    "List what is trending now: popular repositories on GitHub, stories on Hacker News, or X (Twitter) trending topics for a country or worldwide. Returns each item's title, URL, and a short description when the platform provides one (for X, the topic's category and post count).",
  ...AUTHENTICATED_READ_ONLY_WEB,
  inputSchema: {
    type: "object",
    properties: {
      search_service: {
        type: "string",
        description: "Where to look: GitHub for popular open-source repositories, Hacker News for stories developers are discussing, X for trending topics and hashtags",
        enum: ["github", "hackernews", "x"],
        default: "github",
      },
      max_results: {
        type: "number",
        minimum: 1,
        maximum: 50,
        description: "How many trending items the answer needs, from the top of the list",
        default: 10,
      },
      country: {
        type: "string",
        description: "x only: two-letter ISO country code such as US, JP or GB; worldwide when omitted",
      },
      woeid: {
        type: "integer",
        minimum: 1,
        description: "x only: Yahoo WOEID of a country or city (2459115 is New York); takes precedence over country",
      },
    },
    required: ["search_service"],
  },
  outputSchema: {
    type: "object",
    properties: {
      results: {
        type: "array",
        description: "Trending items reported by the platform",
        items: {
          type: "object",
          properties: {
            title: { type: "string", description: "Repository name, story headline or X trend" },
            url: { type: "string", format: "uri", description: "Link to the repository, story or X search for the trend" },
            description: { type: "string", description: "Repository summary, story context, or an X trend's category and post count, when available" },
          },
          required: ["title", "url"],
        },
      },
    },
    required: ["results"],
  },
};

// Ask tool definition
export const ASK_TOOL: OAuthTool = {
  name: "ask",
  title: "Ask across sources",
  description:
    "Search several sources at once from a natural-language request when the right engine is unclear. Search1API picks up to five engines (web, Hacker News, Reddit, GitHub, X, arXiv, Wikipedia, and more) and a time window from the wording, then returns up to 10 citable results ranked by relevance, plus the intent it used and any engines that failed. Costs 5 credits per call; use search when you already know the engine.",
  ...AUTHENTICATED_READ_ONLY_WEB,
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        maxLength: 500,
        description: "What the user is looking for, in their own words; naming a platform (\"on Reddit\", \"papers\") or a period (\"this week\") steers which engines and time window are used",
      },
    },
    required: ["query"],
  },
  outputSchema: {
    type: "object",
    properties: {
      intent: {
        type: "object",
        description: "Keywords, engines, and time window that were used",
        properties: {
          search_query: { type: "string", description: "Keywords sent to the engines" },
          sources: { type: "array", items: { type: "string" }, description: "Engines that were searched" },
          time_range: {
            type: ["string", "null"],
            description: "Recency window inferred from the request, or null for any time",
            enum: ["day", "week", "month", "year", null],
          },
        },
        required: ["search_query", "sources", "time_range"],
      },
      results: {
        type: "array",
        description: "Up to 10 sources across the chosen engines, most relevant first",
        items: CITABLE_RESULT_SCHEMA,
      },
      errors: {
        type: "array",
        description: "Engines that failed while others completed",
        items: {
          type: "object",
          properties: {
            source: { type: "string" },
            message: { type: "string" },
          },
          required: ["source", "message"],
        },
      },
    },
    required: ["intent", "results", "errors"],
  },
};

// Maps tool definition
export const MAPS_TOOL: OAuthTool = {
  name: "maps",
  title: "Find places on Google Maps",
  description:
    "Find local businesses and places on Google Maps when the user asks where something is, wants nearby options, or needs a list of businesses with contact details. Returns one page of up to 20 places, each with its name and Google Maps link plus address, phone, website, category, rating, review count, coordinates, and opening hours when available. Costs 3 credits per page, however many places it holds; use search for webpages and crawl to read a business website.",
  ...AUTHENTICATED_READ_ONLY_WEB,
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        maxLength: 1000,
        description: "What to look for on the map, such as \"coffee shops\" or \"dentists in Austin\"; a place name in the query sets the area when no location is given",
      },
      country: {
        type: "string",
        pattern: "^[a-zA-Z]{2}$",
        description: "Two-letter country code for local results",
        default: "us",
      },
      language: {
        type: "string",
        description: "Result language, such as en, de, or zh-CN",
        default: "en",
      },
      location: {
        type: "object",
        description: "Search around this point instead of letting the query decide the area; required for page 2 and later",
        properties: {
          latitude: { type: "number", minimum: -90, maximum: 90 },
          longitude: { type: "number", minimum: -180, maximum: 180 },
          zoom: {
            type: "number",
            minimum: 3,
            maximum: 30,
            description: "Map zoom; higher is a smaller area",
            default: 14,
          },
        },
        required: ["latitude", "longitude"],
      },
      page: {
        type: "integer",
        minimum: 1,
        maximum: 6,
        description: "Google Maps page to fetch; each page is a separate 3-credit call and pages after the first need location",
        default: 1,
      },
      max_results: {
        type: "integer",
        minimum: 1,
        maximum: 20,
        description: "How many places the answer needs from the page; fewer places do not lower the price",
        default: 20,
      },
    },
    required: ["query"],
  },
  outputSchema: {
    type: "object",
    properties: {
      results: {
        type: "array",
        description: "Places in Google Maps order; url is the public Google Maps link and metadata holds the place details that were available",
        items: CITABLE_RESULT_SCHEMA,
      },
    },
    required: ["results"],
  },
};

// Verified dataset tool definition
export const QUERY_DATASET_TOOL: OAuthTool = {
  name: "query_dataset",
  title: "Answer from a verified fact dataset",
  description:
    "Answer a question from a curated dataset of facts that Search1API has collected from many sources and cross-checked, instead of searching the open web. Use it when the question falls in a listed dataset: gta6 covers GTA 6 (Grand Theft Auto VI) gameplay, such as missions, vehicles, weapons, money, collectibles, properties, controls, settings and performance, and bugs and fixes. Each result is one short fact with its relevance, a confidence score, how many independent sources state it, whether sources disagree (with the competing claims), and source links to cite. When found is false the dataset has no answer: say so or use search, and do not present the closest facts as the answer. Costs 1 credit only when found is true.",
  ...AUTHENTICATED_READ_ONLY_WEB,
  inputSchema: {
    type: "object",
    properties: {
      dataset: {
        type: "string",
        enum: ["gta6"],
        description: "Dataset to query: gta6 for GTA 6 gameplay",
      },
      query: {
        type: "string",
        maxLength: 500,
        description: "The player's question in natural language, with any platform or version in the question itself; non-English questions are translated before matching",
      },
      max_results: {
        type: "integer",
        minimum: 1,
        maximum: 10,
        description: "Maximum facts to return",
        default: 5,
      },
    },
    required: ["dataset", "query"],
  },
  outputSchema: {
    type: "object",
    properties: {
      dataset: { type: "string" },
      found: {
        type: "boolean",
        description: "Whether the best fact answers the question; when false the results are only the closest facts",
      },
      query_en: {
        type: "string",
        description: "English translation used for matching, for non-English questions",
      },
      results: {
        type: "array",
        description: "Facts ordered by relevance. title is the fact, url its best source, and metadata holds relevance, confidence, corroborated_by, contested, conflicting_claims, the answered question, all sources and dataset attributes",
        items: CITABLE_RESULT_SCHEMA,
      },
    },
    required: ["dataset", "found", "results"],
  },
};

// Screenshot tool definition
export const SCREENSHOT_TOOL: OAuthTool = {
  name: "screenshot",
  title: "Screenshot a page or X post",
  description:
    "Take a screenshot of a public web page, or turn an X (Twitter) post link into a clean image of the post, when the user wants to see how a page looks or needs an image of a post to share or embed. A page is captured in a real browser (viewport by default, the whole page with full_page, or one element with selector). An x.com or twitter.com /status/ link is drawn as a post card with the author, text, photos or video poster, quoted post and counts, on an optional background. Returns the image itself. Costs 2 credits per image; use crawl to read a page's text.",
  ...AUTHENTICATED_READ_ONLY_WEB,
  inputSchema: {
    type: "object",
    properties: {
      url: {
        type: "string",
        format: "uri",
        description: "Public page to capture, or an X post link such as https://x.com/user/status/123",
      },
      full_page: {
        type: "boolean",
        description: "Capture the whole scrollable page instead of the first screen; pages only",
        default: false,
      },
      selector: {
        type: "string",
        maxLength: 500,
        description: "CSS selector of one element to capture instead of the screen; pages only, not with full_page",
      },
      width: {
        type: "integer",
        minimum: 320,
        maximum: 2560,
        description: "Browser window width in pixels; pages only",
        default: 1440,
      },
      height: {
        type: "integer",
        minimum: 200,
        maximum: 1440,
        description: "Browser window height in pixels; pages only",
        default: 900,
      },
      color_scheme: {
        type: "string",
        enum: ["light", "dark"],
        description: "Light or dark: the page's preferred color scheme, or the post card's theme",
        default: "light",
      },
      format: {
        type: "string",
        enum: ["webp", "jpeg", "png"],
        description: "Image format; png is lossless and larger",
        default: "webp",
      },
      background: {
        type: "string",
        enum: ["none", "light", "dark", "sunset", "ocean", "forest", "candy"],
        description: "Background around an X post card; none returns the card alone. X posts only",
        default: "none",
      },
      show_metrics: {
        type: "boolean",
        description: "Show reply, repost, like and view counts on an X post card. X posts only",
        default: true,
      },
    },
    required: ["url"],
  },
  outputSchema: {
    type: "object",
    properties: {
      url: { type: "string", description: "The URL that was captured" },
      kind: {
        type: "string",
        enum: ["page", "x_post"],
        description: "page for a browser capture, x_post for a post card",
      },
      content_type: { type: "string", description: "Image MIME type, such as image/webp" },
      bytes: { type: "integer", description: "Image size in bytes" },
      request_id: { type: "string", description: "API request id, for feedback about a bad capture" },
    },
    required: ["url", "kind", "content_type", "bytes"],
  },
  _meta: {
    ...AUTHENTICATED_READ_ONLY_WEB._meta,
    "openai/toolInvocation/invoking": "Taking a screenshot…",
    "openai/toolInvocation/invoked": "Screenshot ready",
  },
};

// How the endpoint lists built from the catalog are written in the social and
// ecommerce descriptions.
const VERTICAL_ENDPOINTS_LEGEND =
  "Endpoints by platform, written as endpoint (required param, any one of those joined by \"or\"; optional params)";

const VERTICAL_TEXT = { type: "string", maxLength: 2048 } as const;

// The envelope GET /social/... and /ecommerce/... answer with.
function verticalOutputSchema(data: string): NonNullable<Tool["outputSchema"]> {
  return {
    type: "object",
    properties: {
      success: { type: "boolean", description: "Always true; a failed call is a tool error instead" },
      platform: { type: "string", description: "Platform the data comes from" },
      endpoint: { type: "string", description: "Endpoint that was called" },
      data: {
        type: "object",
        description: data,
        additionalProperties: true,
      },
      pagination: {
        type: "object",
        description: "On list endpoints: while has_more is true, next_cursor fetches the next page",
        properties: {
          next_cursor: { type: ["string", "null"] },
          has_more: { type: "boolean" },
        },
      },
      credits_used: { type: "number", description: "Credits this call cost; 0 for an empty list" },
      request_id: { type: "string", description: "API request id, for feedback about a bad result" },
    },
    required: ["success", "platform", "endpoint", "data"],
  };
}

// Social tool definition. Platforms, endpoints, their params and the prices
// come from VERTICALS_CATALOG (verticals-catalog.ts).
export const SOCIAL_TOOL: OAuthTool = {
  name: "social",
  title: "Get social media data",
  description:
    `Get structured data from social media platforms: ${verticalPlatformLabels("social")}. Use when the user wants a specific profile, post, thread, video, transcript or comment list, or a search inside one platform, as JSON fields (text, authors, counts, timestamps, media) instead of page text. Pick a platform and one of its endpoints, and pass the param that endpoint needs. ${VERTICAL_ENDPOINTS_LEGEND}. ${describeVerticalEndpoints("social")} A list endpoint returns one page; when pagination.has_more is true, pass pagination.next_cursor back as cursor for the next. ${describeVerticalCredits("social")} Use search for results across the web and crawl to read any other page.`,
  ...AUTHENTICATED_READ_ONLY_WEB,
  inputSchema: {
    type: "object",
    properties: {
      platform: {
        type: "string",
        enum: verticalPlatforms("social"),
        description: "Platform to read from",
      },
      endpoint: {
        type: "string",
        enum: verticalEndpoints("social"),
        description: "What to fetch; a platform has only the endpoints the tool description lists for it",
      },
      handle: {
        ...VERTICAL_TEXT,
        description: "Account handle or username, with or without a leading @; the page username for facebook. On tiktok video it is the author's username and only goes with id",
      },
      url: {
        ...VERTICAL_TEXT,
        description: "Public URL of the profile, page, post, video, channel, subreddit or thread on that platform; full URLs, not short links",
      },
      id: {
        ...VERTICAL_TEXT,
        description: "The platform's id of the object: an X post id, an Instagram post shortcode, a numeric Facebook page id, a TikTok video id, or a YouTube video id or channel id (UC...)",
      },
      query: {
        ...VERTICAL_TEXT,
        description: "Keywords, for a search endpoint",
      },
      cursor: {
        ...VERTICAL_TEXT,
        description: "pagination.next_cursor of the previous page, with the other arguments unchanged, to get the next page. On youtube video/comments, a comment's replies_cursor lists its replies",
      },
      sort: {
        ...VERTICAL_TEXT,
        description: "Result order, on endpoints that list sort. x search: latest (default) or top. reddit search: relevance (default), hot, top, new or comments. reddit subreddit: hot (default), new, top or rising. reddit post/comments: best (default), top, new, controversial, old or qa",
      },
      time: {
        type: "string",
        enum: [...VERTICAL_CHOICES.time],
        description: "Time window. youtube search: day, week, month or year. reddit search and subreddit: any value, applied to sort top (sent without sort it selects top)",
      },
      language: {
        ...VERTICAL_TEXT,
        description: "Language code of the transcript to return, such as en (the default) or pt-BR, for youtube video/transcript",
      },
      name: {
        ...VERTICAL_TEXT,
        description: "Subreddit name, with or without the r/ prefix, for reddit subreddit",
      },
      country: {
        ...VERTICAL_TEXT,
        description: "Two-letter ISO country code such as us, jp or gb, for x trends; worldwide when neither country nor woeid is given",
      },
      woeid: {
        type: "integer",
        minimum: 1,
        description: "Yahoo WOEID of a country or city (2459115 is New York), for x trends; takes precedence over country",
      },
    },
    required: ["platform", "endpoint"],
  },
  outputSchema: verticalOutputSchema(
    "The object under its own key (profile, post, video, channel and so on), or items for a list. Fields are snake_case, counts are integers, created_at is ISO 8601 UTC, and unknown fields are left out"
  ),
};

// Ecommerce tool definition, built from VERTICALS_CATALOG like social.
export const ECOMMERCE_TOOL: OAuthTool = {
  name: "ecommerce",
  title: "Get e-commerce product data",
  description:
    `Get structured product data from e-commerce sites: ${verticalPlatformLabels("ecommerce")}. Use when the user wants product search results, a product's details (title, brand, price, rating, images, availability, seller, variants), seller offers, reviews or bestsellers from one of these sites, as JSON fields instead of page text. Pick a platform and one of its endpoints, and pass the param that endpoint needs. ${VERTICAL_ENDPOINTS_LEGEND}. ${describeVerticalEndpoints("ecommerce")} A list returns one page; when pagination.has_more is true, pagination.next_cursor is the number to pass as page for the next. ${describeVerticalCredits("ecommerce")} Use search for results across the web and crawl to read any other page.`,
  ...AUTHENTICATED_READ_ONLY_WEB,
  inputSchema: {
    type: "object",
    properties: {
      platform: {
        type: "string",
        enum: verticalPlatforms("ecommerce"),
        description: "Site to read from",
      },
      endpoint: {
        type: "string",
        enum: verticalEndpoints("ecommerce"),
        description: "What to fetch; a platform has only the endpoints the tool description lists for it",
      },
      url: {
        ...VERTICAL_TEXT,
        description: "Public URL of the product page on that site; of one of its search result pages, for a search endpoint that lists url; or of an Amazon ranking page, for bestsellers. Full URLs, not short links",
      },
      id: {
        ...VERTICAL_TEXT,
        description: "The site's product id: an Amazon ASIN, a Walmart or eBay item number, or an Etsy listing id",
      },
      query: {
        ...VERTICAL_TEXT,
        description: "Keywords to search for, or the text to complete for search/suggestions",
      },
      country: {
        type: "string",
        pattern: "^[a-zA-Z]{2}$",
        description: "Two-letter country code; us when omitted, unless a url names the site. amazon marketplace: us, gb, ca, de, fr, it, es, nl, be, se, pl, tr, jp, in, au, mx, br, ae, sa or eg. ebay site: us, uk, de, fr, it, es, au, ca, ie, at, ch, nl, be, pl, hk, sg, my or ph. google_shopping: the shopper's country",
      },
      language: {
        ...VERTICAL_TEXT,
        description: "Language code of the results, such as en or de, for google_shopping search",
      },
      page: {
        type: "integer",
        minimum: 1,
        maximum: VERTICAL_MAX_PAGE,
        description: "Results page to fetch, starting at 1 (the default); each page is a separate call",
      },
      sort: {
        ...VERTICAL_TEXT,
        description: "Result order. amazon search: relevance (default), price_asc, price_desc, rating, newest or best_sellers. walmart product/reviews: relevance (default) or newest",
      },
      category: {
        ...VERTICAL_TEXT,
        description: "Category to rank, for amazon bestsellers: a department id such as electronics, a category node id, or department/node such as electronics/172541. A result's subcategories carry these ids",
      },
      type: {
        type: "string",
        enum: [...VERTICAL_CHOICES.type],
        description: "Ranking to list, for amazon bestsellers; bestsellers when omitted",
      },
    },
    required: ["platform", "endpoint"],
  },
  outputSchema: verticalOutputSchema(
    "The object under its own key (product and so on), or items for a list such as search results, offers or reviews. Fields are snake_case, a price is { amount, currency, raw }, and unknown fields are left out"
  ),
};

const DEEPCRAWL_PATH_RULES = {
  type: "array",
  maxItems: 20,
  items: {
    type: "string",
    minLength: 1,
    maxLength: 200,
  },
};

// Deepcrawl tool definition
export const DEEPCRAWL_TOOL: OAuthTool = {
  name: "deepcrawl",
  title: "Crawl a website",
  description:
    "Read many pages of one website in a single task, such as a documentation section, when the user needs content from across a site rather than one page. Finds the site's URLs through its sitemap, keeps those whose path matches the path rules, and returns up to max_pages pages as citable results with title, URL, and Markdown text, plus page counts and the URLs that failed. Costs 20 credits per started task, however many pages it reads. Waits about 45 seconds; if the crawl is still running, the result holds a task_id, and calling deepcrawl again with that task_id collects the pages at no cost. Use crawl for a single page and sitemap for a list of URLs without their content.",
  ...AUTHENTICATED_READ_ONLY_WEB,
  // Starting a crawl creates a server-side task and charges 20 credits, so the
  // call is not read-only even though it never changes the crawled site.
  annotations: {
    ...AUTHENTICATED_READ_ONLY_WEB.annotations,
    readOnlyHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      url: {
        type: "string",
        format: "uri",
        description: "Site or section to crawl, such as https://example.com or https://example.com/docs/; required unless task_id is given",
      },
      max_pages: {
        type: "integer",
        minimum: 1,
        maximum: 50,
        description: "Most pages to read, taken in discovery order after the path rules; the price is the same for any number",
        default: 10,
      },
      include_paths: {
        ...DEEPCRAWL_PATH_RULES,
        description: "Only read URLs whose path matches one of these rules. A rule without * is a path prefix on segment boundaries (\"/docs\" matches /docs/api but not /docsearch); a rule with * must match the whole path, and * also matches / (\"/blog/*\")",
      },
      exclude_paths: {
        ...DEEPCRAWL_PATH_RULES,
        description: "Skip URLs whose path matches one of these rules, with the same syntax as include_paths; exclusion wins over inclusion",
      },
      type: {
        type: "string",
        enum: ["sitemap", "all"],
        description: "Where URLs come from: sitemap uses the site's sitemap, or the links on the start page when it has none; all uses every link discovered from the start URL, which can include other sites",
        default: "sitemap",
      },
      task_id: {
        type: "string",
        minLength: 1,
        maxLength: 200,
        description: "task_id from an earlier deepcrawl result that was still running; collects that crawl for free instead of starting a new one, and the other arguments are ignored",
      },
    },
  },
  outputSchema: {
    type: "object",
    properties: {
      task_id: {
        type: "string",
        description: "Crawl task id; pass it back as task_id while status is running",
      },
      status: {
        type: "string",
        enum: ["completed", "running"],
        description: "completed when the crawl has finished; running when it needs more time and results is empty",
      },
      message: {
        type: "string",
        description: "Summary of the finished crawl, including why nothing was crawled",
      },
      results: {
        type: "array",
        description: "Crawled pages in discovery order; text holds each page's Markdown, shortened when metadata.truncated is true",
        items: CITABLE_RESULT_SCHEMA,
      },
      stats: {
        type: "object",
        description: "Page counts: links discovered, links matching the path rules, matches left out by max_pages, and pages crawled or failed",
        properties: {
          discovered: { type: "integer" },
          matched: { type: "integer" },
          skipped: { type: "integer" },
          crawled: { type: "integer" },
          failed: { type: "integer" },
        },
      },
      failed: {
        type: "array",
        description: "Pages that could not be crawled, with the reason",
        items: {
          type: "object",
          properties: {
            url: { type: "string" },
            error: { type: "string" },
          },
          required: ["url", "error"],
        },
      },
      result_url: {
        type: "string",
        format: "uri",
        description: "JSON file with every crawled page in full",
      },
      truncated: {
        type: "boolean",
        description: "Whether page text was shortened or left out to bound the response",
      },
      note: {
        type: "string",
        description: "What to do next: call again with task_id, or where to find text that was cut",
      },
    },
    required: ["task_id", "status", "results"],
  },
};

export const RENDER_RESULTS_TOOL: OAuthTool = {
  name: "render_results",
  title: "Render the results",
  description: "Present already retrieved source results as source cards when the host supports UI, with a complete readable text list otherwise. Use when the user wants to browse sources or a visual list helps the task. Pass existing results in the desired order; never invent source URLs or factual titles. Does not search, crawl, fetch URLs, verify sources, or consume search credits. Do not call for intermediate research results or when a text answer is sufficient.",
  ...AUTHENTICATED_READ_ONLY_WEB,
  annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true },
  inputSchema: RENDER_INPUT_SCHEMA,
  outputSchema: RENDER_OUTPUT_SCHEMA,
  _meta: {
    ...AUTHENTICATED_READ_ONLY_WEB._meta,
    "openai/toolInvocation/invoking": "Preparing results…",
    "openai/toolInvocation/invoked": "Results ready",
    ...(SEARCH_UI_URI && { ui: { resourceUri: SEARCH_UI_URI, visibility: ["model", "app"] } }),
  },
};

export const ALL_TOOLS = [
  SEARCH_TOOL,
  NEWS_TOOL,
  CRAWL_TOOL,
  SITEMAP_TOOL,
  TRENDING_TOOL,
  ASK_TOOL,
  MAPS_TOOL,
  QUERY_DATASET_TOOL,
  DEEPCRAWL_TOOL,
  SCREENSHOT_TOOL,
  SOCIAL_TOOL,
  ECOMMERCE_TOOL,
  RENDER_RESULTS_TOOL,
];
