import {
  VERTICAL_CHOICES,
  VERTICAL_MAX_PAGE,
  VERTICAL_PARAMS,
  verticalPlatforms,
  type VerticalCategory,
  type VerticalParam,
} from './tools/verticals-catalog.js';

export interface SearchResultMetadata {
  /** GitHub: result type, repository stars/language, or thread comments. */
  kind?: "repo" | "issue" | "pr" | "discussion";
  stars?: number;
  language?: string;
  /** GitHub threads and Hacker News news results. */
  num_comments?: number;
  /** Hacker News: votes and submitted article URL; link is the discussion. */
  points?: number;
  story_url?: string;
  [key: string]: unknown;
}

export interface SearchResult {
  title: string;
  link: string;
  snippet: string;
  content?: string;
  published_date?: string;
  metadata?: SearchResultMetadata;
}

export interface SearchResponse {
  searchParameters: {
    query: string;
    search_service: string;
    max_results: number;
    [key: string]: any;  
  };
  results: SearchResult[];
}

export enum SearchService {
  GOOGLE = "google",
  BING = "bing",
  BINGCN = "bingcn",
  DUCKDUCKGO = "duckduckgo",
  YAHOO = "yahoo",
  YANDEX = "yandex",
  GITHUB = "github",
  YOUTUBE = "youtube",
  X = "x",
  REDDIT = "reddit",
  ARXIV = "arxiv",
  WECHAT = "wechat",
  BILIBILI = "bilibili",
  IMDB = "imdb",
  WIKIPEDIA = "wikipedia",
  GROKIPEDIA = "grokipedia",
}

export enum NewsService {
  GOOGLE = "google",
  BING = "bing",
  DUCKDUCKGO = "duckduckgo",
  YAHOO = "yahoo",
  HACKERNEWS = "hackernews"
}

export enum TimeRange {
  DAY = "day",
  WEEK = "week",
  MONTH = "month",
  YEAR = "year"
}

export interface SearchArgs {
  query: string;
  max_results?: number;
  page?: number;
  search_service?: SearchService;
  crawl_results?: number;
  include_sites?: string[];
  exclude_sites?: string[];
  time_range?: TimeRange;
  start_date?: string;
  end_date?: string;
}

export function isValidSearchArgs(args: unknown): args is SearchArgs {
  if (typeof args !== 'object' || args === null) {
    return false;
  }

  const { 
    query, 
    max_results, 
    page,
    search_service, 
    crawl_results, 
    include_sites, 
    exclude_sites, 
    time_range 
  } = args as SearchArgs;

  if (typeof query !== 'string' || query.trim().length === 0) {
    return false;
  }

  if (max_results !== undefined && (typeof max_results !== 'number' || max_results < 1 || max_results > 50)) {
    return false;
  }

  if (page !== undefined && (!Number.isInteger(page) || page < 1 || page > 100)) {
    return false;
  }

  if (search_service !== undefined) {
    const validServices = Object.values(SearchService);
    if (!validServices.includes(search_service)) {
      return false;
    }
  }
  
  if (crawl_results !== undefined && (typeof crawl_results !== 'number' || crawl_results < 0)) {
    return false;
  }
  
  if (include_sites !== undefined && (!Array.isArray(include_sites) || !include_sites.every(site => typeof site === 'string'))) {
    return false;
  }
  
  if (exclude_sites !== undefined && (!Array.isArray(exclude_sites) || !exclude_sites.every(site => typeof site === 'string'))) {
    return false;
  }
  
  if (time_range !== undefined) {
    const validTimeRanges = Object.values(TimeRange);
    if (!validTimeRanges.includes(time_range)) {
      return false;
    }
  }

  // Format and range are checked by the API, which explains a bad value.
  const { start_date, end_date } = args as { start_date?: unknown; end_date?: unknown };
  if (start_date !== undefined && typeof start_date !== 'string') return false;
  if (end_date !== undefined && typeof end_date !== 'string') return false;

  return true;
}

export interface CrawlResult {
  title: string;
  link: string;
  /** Left out when highlights or a summary were requested, unless include_content is true. */
  content?: string;
  highlights?: string[];
  highlights_error?: string;
  summary?: string;
  summary_error?: string;
}

export interface CrawlResponse {
  crawlParameters: {
    url: string;
  };
  results: CrawlResult;
}

export interface CrawlArgs {
  url: string;
  /** Query: return only the passages of the page that answer it. */
  highlights?: string;
  /** Return a short summary of the page instead of the whole page. */
  summary?: boolean;
  /** What the summary should focus on and how it should read; implies summary. */
  summary_prompt?: string;
  /** With highlights or a summary, also return the whole page. */
  include_content?: boolean;
}

export function isValidCrawlArgs(args: unknown): args is CrawlArgs {
  if (typeof args !== 'object' || args === null) {
    return false;
  }

  const { url, highlights, include_content, summary, summary_prompt } = args as CrawlArgs;

  if (typeof url !== 'string' || url.trim().length === 0) {
    return false;
  }

  if (
    highlights !== undefined &&
    (typeof highlights !== 'string' || highlights.trim().length === 0 || highlights.length > 1000)
  ) {
    return false;
  }

  if (summary !== undefined && typeof summary !== 'boolean') {
    return false;
  }

  if (
    summary_prompt !== undefined &&
    (typeof summary_prompt !== 'string' || summary_prompt.length > 4000)
  ) {
    return false;
  }

  if (include_content !== undefined && typeof include_content !== 'boolean') {
    return false;
  }

  return true;
}

export interface SitemapResponse {
  links: string[];
}

export interface SitemapArgs {
  url: string;
}

export function isValidSitemapArgs(args: unknown): args is SitemapArgs {
  if (typeof args !== 'object' || args === null) {
    return false;
  }

  const { url } = args as SitemapArgs;

  if (typeof url !== 'string' || url.trim().length === 0) {
    return false;
  }

  return true;
}

export type NewsResult = SearchResult;

export interface NewsResponse {
  searchParameters: {
    query: string;
    search_service: string;
    max_results: number;
    [key: string]: any; 
  };
  results: NewsResult[];
}

export interface NewsArgs {
  query: string;
  max_results?: number;
  search_service?: NewsService;
  crawl_results?: number;
  include_sites?: string[];
  exclude_sites?: string[];
  time_range?: TimeRange;
  start_date?: string;
  end_date?: string;
}

export function isValidNewsArgs(args: unknown): args is NewsArgs {
  if (typeof args !== 'object' || args === null) {
    return false;
  }

  const { 
    query, 
    max_results, 
    search_service, 
    crawl_results,
    include_sites,
    exclude_sites,
    time_range
  } = args as NewsArgs;

  if (typeof query !== 'string' || query.trim().length === 0) {
    return false;
  }

  if (max_results !== undefined && (typeof max_results !== 'number' || max_results < 1 || max_results > 50)) {
    return false;
  }

  if (search_service !== undefined) {
    const validServices = Object.values(NewsService);
    if (!validServices.includes(search_service)) {
      return false;
    }
  }

  if (crawl_results !== undefined && (typeof crawl_results !== 'number' || crawl_results < 0)) {
    return false;
  }

  if (include_sites !== undefined && (!Array.isArray(include_sites) || !include_sites.every(site => typeof site === 'string'))) {
    return false;
  }

  if (exclude_sites !== undefined && (!Array.isArray(exclude_sites) || !exclude_sites.every(site => typeof site === 'string'))) {
    return false;
  }

  if (time_range !== undefined) {
    const validTimeRanges = Object.values(TimeRange);
    if (!validTimeRanges.includes(time_range)) {
      return false;
    }
  }

  // Format and range are checked by the API, which explains a bad value.
  const { start_date, end_date } = args as { start_date?: unknown; end_date?: unknown };
  if (start_date !== undefined && typeof start_date !== 'string') return false;
  if (end_date !== undefined && typeof end_date !== 'string') return false;

  return true;
}

export enum TrendingService {
  GITHUB = "github",
  HACKERNEWS = "hackernews",
  X = "x"
}

export interface TrendingResult {
  title: string;
  url: string;
  description?: string;
}

export interface TrendingResponse {
  trendingParameters: {
    search_service: string;
    max_results: number;
    [key: string]: any;
  };
  results: TrendingResult[];
}

export interface TrendingArgs {
  search_service: TrendingService;
  max_results?: number;
  /** x only: ISO 3166-1 alpha-2 country code. */
  country?: string;
  /** x only: Yahoo WOEID; wins over country. */
  woeid?: number;
}

export function isValidTrendingArgs(args: unknown): args is TrendingArgs {
  if (typeof args !== 'object' || args === null) {
    return false;
  }

  const { search_service, max_results, country, woeid } = args as TrendingArgs;

  if (search_service === undefined) {
    return false;
  }

  const validServices = Object.values(TrendingService);
  if (!validServices.includes(search_service)) {
    return false;
  }

  if (max_results !== undefined && (typeof max_results !== 'number' || max_results < 1 || max_results > 50)) {
    return false;
  }

  if (country !== undefined && typeof country !== 'string') {
    return false;
  }

  if (woeid !== undefined && (!Number.isInteger(woeid) || woeid < 1)) {
    return false;
  }

  return true;
}

export interface AskResult {
  title: string;
  link: string;
  snippet: string;
  published_date?: string;
  source: string;
  relevance: number;
}

export interface AskResponse {
  query: string;
  intent: {
    search_query: string;
    sources: string[];
    time_range: "day" | "week" | "month" | "year" | null;
  };
  results: AskResult[];
  errors: Array<{ source: string; message: string }>;
}

export interface AskArgs {
  query: string;
}

export function isValidAskArgs(args: unknown): args is AskArgs {
  if (typeof args !== 'object' || args === null) {
    return false;
  }

  const { query } = args as AskArgs;

  return typeof query === 'string' && query.trim().length > 0 && query.length <= 500;
}

export interface MapsPlace {
  position: number;
  name: string;
  place_id: string;
  maps_url: string;
  address?: string;
  phone?: string;
  website?: string;
  thumbnail?: string;
  category?: string;
  categories?: string[];
  rating?: number;
  review_count?: number;
  coordinates?: { latitude: number; longitude: number };
  opening_hours?: Partial<Record<string, string>>;
  open_state?: string;
  price?: string;
  description?: string;
}

export interface MapsResponse {
  searchParameters: Record<string, unknown>;
  results: MapsPlace[];
}

export interface MapsArgs {
  query: string;
  country?: string;
  language?: string;
  location?: { latitude: number; longitude: number; zoom?: number };
  page?: number;
  max_results?: number;
}

function isNumberInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

export function isValidMapsArgs(args: unknown): args is MapsArgs {
  if (typeof args !== 'object' || args === null) {
    return false;
  }

  const { query, country, language, location, page, max_results } = args as MapsArgs;

  if (typeof query !== 'string' || query.trim().length === 0 || query.length > 1000) {
    return false;
  }
  if (country !== undefined && (typeof country !== 'string' || !/^[a-zA-Z]{2}$/.test(country))) {
    return false;
  }
  if (language !== undefined && (typeof language !== 'string' || !/^[a-z]{2,3}(-[a-zA-Z]{2,4})?$/.test(language))) {
    return false;
  }
  if (location !== undefined) {
    if (typeof location !== 'object' || location === null) {
      return false;
    }
    if (!isNumberInRange(location.latitude, -90, 90) || !isNumberInRange(location.longitude, -180, 180)) {
      return false;
    }
    if (location.zoom !== undefined && !isNumberInRange(location.zoom, 3, 30)) {
      return false;
    }
  }
  if (page !== undefined && (!Number.isInteger(page) || page < 1 || page > 6)) {
    return false;
  }
  if (page !== undefined && page > 1 && location === undefined) {
    return false;
  }
  if (max_results !== undefined && (!Number.isInteger(max_results) || max_results < 1 || max_results > 20)) {
    return false;
  }

  return true;
}

export interface DeepcrawlStats {
  discovered: number;
  matched: number;
  skipped: number;
  crawled: number;
  failed: number;
}

export interface DeepcrawlPage {
  url: string;
  title: string | null;
  content: string;
}

export interface DeepcrawlStartResponse {
  taskId: string;
  status: string;
}

export interface DeepcrawlStatusResponse {
  taskId: string;
  status?: string;
  message?: string;
  error?: string | null;
  format?: string;
  stats?: DeepcrawlStats;
  failed?: Array<{ url: string; error: string }>;
  resultUrl?: string | null;
  pages?: DeepcrawlPage[];
}

export interface DeepcrawlArgs {
  url?: string;
  task_id?: string;
  type?: 'sitemap' | 'all';
  max_pages?: number;
  include_paths?: string[];
  exclude_paths?: string[];
}

export const DEEPCRAWL_MAX_PAGES = 50;

function isValidPathRules(rules: unknown): boolean {
  return (
    Array.isArray(rules) &&
    rules.length <= 20 &&
    rules.every((rule) => typeof rule === 'string' && rule.length >= 1 && rule.length <= 200)
  );
}

/**
 * Either `task_id` (check an earlier crawl) or `url` (start a new one) is
 * required. With `task_id`, the crawl options are ignored.
 */
export function isValidDeepcrawlArgs(args: unknown): args is DeepcrawlArgs {
  if (typeof args !== 'object' || args === null) {
    return false;
  }

  const { url, task_id, type, max_pages, include_paths, exclude_paths } = args as DeepcrawlArgs;

  if (task_id !== undefined) {
    return typeof task_id === 'string' && task_id.trim().length > 0 && task_id.length <= 200;
  }

  if (typeof url !== 'string' || url.trim().length === 0) {
    return false;
  }
  if (type !== undefined && type !== 'sitemap' && type !== 'all') {
    return false;
  }
  if (max_pages !== undefined && (!Number.isInteger(max_pages) || max_pages < 1 || max_pages > DEEPCRAWL_MAX_PAGES)) {
    return false;
  }
  if (include_paths !== undefined && !isValidPathRules(include_paths)) {
    return false;
  }
  if (exclude_paths !== undefined && !isValidPathRules(exclude_paths)) {
    return false;
  }

  return true;
}

export interface DatasetFactSource {
  source: string;
  site: string | null;
  url: string;
}

export interface DatasetFact {
  id: string;
  fact: string;
  question: string;
  relevance: number;
  confidence: number;
  corroborated_by: number;
  contested: boolean;
  conflicting_claims: string[];
  sources: DatasetFactSource[];
  attributes: Record<string, unknown>;
  updated_at: string;
}

export interface DatasetQueryResponse {
  dataset: string;
  query: string;
  query_en?: string;
  found: boolean;
  results: DatasetFact[];
}

/** Datasets POST /dataset serves; extend together with the tool's enum. */
export const DATASETS = ['gta6'] as const;

export interface DatasetQueryArgs {
  dataset: (typeof DATASETS)[number];
  query: string;
  max_results?: number;
}

export function isValidDatasetQueryArgs(args: unknown): args is DatasetQueryArgs {
  if (typeof args !== 'object' || args === null) {
    return false;
  }
  const { dataset, query, max_results } = args as DatasetQueryArgs;
  if (typeof dataset !== 'string' || !(DATASETS as readonly string[]).includes(dataset)) {
    return false;
  }
  if (typeof query !== 'string' || query.trim().length === 0 || query.length > 500) {
    return false;
  }
  if (max_results !== undefined && (!Number.isInteger(max_results) || max_results < 1 || max_results > 10)) {
    return false;
  }
  return true;
}

export const SCREENSHOT_BACKGROUNDS = [
  'none',
  'light',
  'dark',
  'sunset',
  'ocean',
  'forest',
  'candy',
] as const;

export interface ScreenshotArgs {
  url: string;
  full_page?: boolean;
  selector?: string;
  width?: number;
  height?: number;
  color_scheme?: 'light' | 'dark';
  format?: 'png' | 'jpeg' | 'webp';
  background?: (typeof SCREENSHOT_BACKGROUNDS)[number];
  show_metrics?: boolean;
}

/** X (Twitter) post links, which /screenshot draws as a post card. */
export const X_POST_URL =
  /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:[A-Za-z0-9_]{1,15}|i(?:\/web)?)\/status(?:es)?\/\d{1,25}(?:[/?#]|$)/i;

export function isValidScreenshotArgs(args: unknown): args is ScreenshotArgs {
  if (typeof args !== 'object' || args === null) {
    return false;
  }
  const {
    url, full_page, selector, width, height, color_scheme, format, background, show_metrics,
  } = args as ScreenshotArgs;

  if (typeof url !== 'string' || url.length > 4096) {
    return false;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
  } catch {
    return false;
  }
  if (full_page !== undefined && typeof full_page !== 'boolean') {
    return false;
  }
  if (selector !== undefined && (typeof selector !== 'string' || selector.trim().length === 0 || selector.length > 500)) {
    return false;
  }
  if (full_page && selector !== undefined) {
    return false;
  }
  if (width !== undefined && !(Number.isInteger(width) && isNumberInRange(width, 320, 2560))) {
    return false;
  }
  if (height !== undefined && !(Number.isInteger(height) && isNumberInRange(height, 200, 1440))) {
    return false;
  }
  if (color_scheme !== undefined && color_scheme !== 'light' && color_scheme !== 'dark') {
    return false;
  }
  if (format !== undefined && !['png', 'jpeg', 'webp'].includes(format)) {
    return false;
  }
  if (background !== undefined && !(SCREENSHOT_BACKGROUNDS as readonly string[]).includes(background)) {
    return false;
  }
  if (show_metrics !== undefined && typeof show_metrics !== 'boolean') {
    return false;
  }
  return true;
}

/** Arguments of the `social` and `ecommerce` tools. */
export type VerticalArgs = {
  platform: string;
  endpoint: string;
  page?: number;
} & Partial<Record<Exclude<VerticalParam, 'page'>, string>>;

/** The public envelope of GET /social/... and /ecommerce/.... */
export interface VerticalResponse {
  success?: boolean;
  platform?: string;
  endpoint?: string;
  data?: unknown;
  pagination?: { next_cursor?: string | null; has_more?: boolean };
  credits_used?: number;
  request_id?: string;
  error?: { type?: string; message?: string };
}

const VERTICAL_TEXT_MAX_LENGTH = 2048;

/**
 * Checks the argument types only. Whether the platform has the endpoint, and
 * whether the call carries a param that endpoint needs, is answered by the
 * tool as a readable tool error (see tools/verticals.ts).
 */
export function isValidVerticalArgs(
  category: VerticalCategory,
  args: unknown
): args is VerticalArgs {
  if (typeof args !== 'object' || args === null) {
    return false;
  }
  const values = args as Record<string, unknown>;

  if (typeof values.platform !== 'string' || !verticalPlatforms(category).includes(values.platform)) {
    return false;
  }
  if (typeof values.endpoint !== 'string' || values.endpoint.trim().length === 0 || values.endpoint.length > 100) {
    return false;
  }
  for (const name of VERTICAL_PARAMS[category]) {
    const value = values[name];
    if (value === undefined) {
      continue;
    }
    if (name === 'page') {
      if (!Number.isInteger(value) || !isNumberInRange(value, 1, VERTICAL_MAX_PAGE)) {
        return false;
      }
    } else if (name === 'woeid') {
      if (!Number.isInteger(value) || (value as number) < 1) {
        return false;
      }
    } else if (typeof value !== 'string' || value.length > VERTICAL_TEXT_MAX_LENGTH) {
      return false;
    } else if (name === 'country' && value.trim() !== '' && !/^[a-zA-Z]{2}$/.test(value.trim())) {
      return false;
    } else if (
      (name === 'time' || name === 'type') &&
      value.trim() !== '' &&
      !(VERTICAL_CHOICES[name] as readonly string[]).includes(value.trim())
    ) {
      return false;
    }
  }
  return true;
}
