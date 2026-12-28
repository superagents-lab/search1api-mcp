# Search1API MCP Server

[![Smithery](https://img.shields.io/badge/Smithery-listed-6C5CE7)](https://smithery.ai/servers/superagents-lab/search1api-mcp)
[![Glama](https://img.shields.io/badge/Glama-listed-6C5CE7)](https://glama.ai/mcp/servers/superagents-lab/search1api-mcp)

[中文文档](./README_zh.md) | [Deutsch](./README_de.md)

The official MCP server for [Search1API](https://s1.dev/?utm_source=mcp) — web search, news, page retrieval, sitemap discovery, and trending topics in one API.

## Authentication

- OAuth-aware clients can connect to the Remote MCP URL directly, then sign in and approve access in the browser.
- Existing integrations can continue to use an API key from the [Search1API dashboard](https://app.s1.dev).
- Every MCP request — including tool discovery (`initialize`, `tools/list`) — requires a credential. Unauthenticated requests draw the OAuth challenge, which is how clients trigger sign-in; pre-connect inspection is served by the static [server card](https://mcp.search1api.com/.well-known/mcp/server-card.json) instead.

## Quick Start (Remote MCP)

No installation required. Configure your MCP client with the remote URL. Use OAuth when the client supports it, or provide an API key.

### Authentication

Three methods are supported — use whichever your client supports:

| Method | Format |
|--------|--------|
| OAuth 2.1 | Connect to `https://mcp.search1api.com/mcp` without a key and follow the client sign-in flow |
| Authorization Header | `Authorization: Bearer YOUR_SEARCH1API_KEY` |
| URL Query Parameter (legacy) | `https://mcp.search1api.com/mcp?apiKey=YOUR_SEARCH1API_KEY` |

Prefer OAuth or the Authorization header. Query-parameter credentials can be exposed in URLs, logs, and shell history.

### Optional search and news UI

Remote MCP exposes `render_results` at the standard endpoint above. Data tools such as `search`, `news` and `ask` return results without automatically showing cards. When a source list helps, the model can select or combine existing results and pass them to `render_results`. It returns source cards in MCP Apps clients and a complete readable text list elsewhere. Rendering does not repeat a search or consume search credits; no UI URL parameter is required.

Both HTTP and stdio advertise the square Search1API logo through standard `serverInfo.icons` metadata. The 512×512 PNG is served publicly at `https://mcp.search1api.com/assets/icon-square.png`, without authentication or redirects. The server card and registry manifest use the same icon. Clients choose whether to display it; this does not replace an icon stored separately by a plugin directory.

See [the rendering contract](docs/render-results.md) for arguments, limits and fallback behavior. The npm package includes this renderer from version 0.8.0. Update existing installations and restart the MCP connection; `npx -y search1api-mcp@latest` starts the latest published package.

After changing the URL, reconnect or refresh the connector's tool definitions; clients may cache them. This URL setting applies to Remote MCP only; local stdio behavior is unchanged. See [MCP Apps UI](docs/mcp-ui.md) for details and release status.

### Claude Desktop

```json
{
  "mcpServers": {
    "search1api": {
      "url": "https://mcp.search1api.com/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_SEARCH1API_KEY"
      }
    }
  }
}
```

### Claude.ai (Web)

Install Search1API from the [Claude directory](https://claude.ai/directory/search1api), click **Connect**, and sign in with your Search1API account.

Avoid adding `https://mcp.search1api.com/mcp` through **Add custom connector**: that creates a separate custom connector, which Claude names after the URL's host (`mcp.search1api.com`) unless you type a name.

### Cursor

Install as a Cursor plugin (recommended): this repo includes Agent Plugins `plugin.json` + `mcp.json` (portable) and `.cursor-plugin/plugin.json` (Cursor Marketplace metadata / logo) for Remote MCP with OAuth. Submit or install from [cursor.directory](https://cursor.directory) / the Cursor Marketplace, then sign in when prompted.

For local testing, copy the plugin files into `~/.cursor/plugins/local/search1api` (`plugin.json`, `.cursor-plugin/`, `mcp.json`, `assets/`). Do not symlink from outside that directory — Cursor rejects external symlink targets.

Or configure manually:

```json
{
  "mcpServers": {
    "search1api": {
      "url": "https://mcp.search1api.com/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_SEARCH1API_KEY"
      }
    }
  }
}
```

### Antigravity

Install as an Antigravity plugin: `antigravity-plugin/` holds the manifest, `mcp_config.json` (Remote MCP with OAuth), the Search1API skill, and a Marketplace README. Install it straight from GitHub, then sign in when the browser opens:

```bash
agy plugin install https://github.com/superagents-lab/search1api-mcp/tree/main/antigravity-plugin
```

For local testing, run `agy plugin validate --strict ./antigravity-plugin` and `agy plugin install ./antigravity-plugin` from a checkout.

### VS Code

```json
{
  "servers": {
    "search1api": {
      "type": "http",
      "url": "https://mcp.search1api.com/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_SEARCH1API_KEY"
      }
    }
  }
}
```

### Claude Code

```bash
claude mcp add --transport http search1api https://mcp.search1api.com/mcp \
  --header "Authorization: Bearer YOUR_SEARCH1API_KEY"
```

### Windsurf

```json
{
  "mcpServers": {
    "search1api": {
      "serverUrl": "https://mcp.search1api.com/mcp?apiKey=YOUR_SEARCH1API_KEY"
    }
  }
}
```

## Agent Skill

The Agent Skill has moved to [search1api-cli](https://github.com/superagents-lab/search1api-cli). Install it with:

```bash
npm install -g search1api-cli
npx skills add superagents-lab/search1api-cli
```

## Local Mode (stdio)

If you prefer to run the server locally, use Node.js 20 or newer with npx — no cloning required:

```json
{
  "mcpServers": {
    "search1api": {
      "command": "npx",
      "args": ["-y", "search1api-mcp"],
      "env": {
        "SEARCH1API_KEY": "YOUR_SEARCH1API_KEY"
      }
    }
  }
}
```

To send requests through another Search1API-compatible address, such as a New API gateway with the Search1API plugin, set `SEARCH1API_API_URL` to that base URL (for example `https://your-gateway.example.com/search1api`) and `SEARCH1API_KEY` to the key that address accepts.

For self-hosted HTTP deployments behind a proxy, add any internal hostnames
that reach the Node.js process to the comma-separated `MCP_ALLOWED_HOSTS`
environment variable. `mcp.search1api.com` and localhost addresses are allowed
by default. Browser-based clients that send an `Origin` header must also have
their trusted origin hostnames added to the comma-separated
`MCP_ALLOWED_ORIGINS` variable. Requests from server-side MCP clients normally
omit `Origin` and do not require an entry. A deployment at another public
address sets `MCP_RESOURCE_URL` to its MCP endpoint (for example
`https://mcp.example.com/mcp`), which OAuth clients bind their tokens to, and
`OAUTH_AUTHORIZATION_SERVER` to its authorization server's issuer.

## Tools

### search
Search the web using Search1API. Results include a citable `id`/`title`/`url` structure. Pass a result URL to `crawl` when you need the full page.

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `query` | Yes | - | Search query |
| `max_results` | No | 10 | Number of results |
| `search_service` | No | google | google, bing, bingcn, duckduckgo, yahoo, yandex, x, reddit, github, youtube, arxiv, wechat, bilibili, imdb, wikipedia, grokipedia |
| `page` | No | 1 | Results page (1-100); only bing, bingcn, baidu, and grokipedia paginate |
| `crawl_results` | No | 0 | Number of top results to crawl for full content; each successful crawl adds 1 credit to the search's own cost of 1 credit per 10 results returned |
| `include_sites` | No | [] | Sites to include |
| `exclude_sites` | No | [] | Sites to exclude |
| `time_range` | No | - | day, week, month, year |

Results carry `published_date` in `metadata` when the engine exposes one; `github` results add `kind`, `stars`, `language`, and `num_comments`.

### news
Search for news articles. Results carry the title, URL, date and snippet; read an article with `crawl`. `hackernews` results link to the discussion thread and add `story_url`, `points`, and `num_comments` to `metadata`.

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `query` | Yes | - | Search query |
| `max_results` | No | 10 | Number of results |
| `search_service` | No | bing | google, bing, duckduckgo, yahoo, hackernews |
| `include_sites` | No | [] | Sites to include |
| `exclude_sites` | No | [] | Sites to exclude |
| `time_range` | No | - | day, week, month, year |

### crawl
Extract content from a URL.

| Parameter | Required | Description |
|-----------|----------|-------------|
| `url` | Yes | URL to crawl |
| `highlights` | No | What you need from the page. Returns only the passages that answer it, verbatim and in page order, in `highlights` (joined in `text`) instead of the whole page. +2 credits per page, only when returned |
| `summary` | No | Return a short summary of the page (overview + up to 6 key points) in `summary` (and `text`) instead of the whole page. +2 credits per page, only when returned |
| `summary_prompt` | No | What the summary should focus on and how it should read; implies `summary` |
| `include_content` | No | With `highlights` or `summary`, also return the whole page in `text` |

### sitemap
Get all related links from a URL.

| Parameter | Required | Description |
|-----------|----------|-------------|
| `url` | Yes | URL to get sitemap |

### trending
Get trending topics from popular platforms.

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `search_service` | Yes | - | github, hackernews, x |
| `max_results` | No | 10 | Number of items |
| `country` | No | - | x only: two-letter country code such as US, JP or GB; worldwide when omitted |
| `woeid` | No | - | x only: Yahoo WOEID of a country or city; takes precedence over `country` |

### ask
Agentic search: describe the need in natural language and Search1API picks up to five engines and a time window, drops off-topic results, and returns at most 10 citable results ranked by relevance. The result also carries `intent` (keywords, engines, and window used) and `errors` (engines that failed while others completed). Costs 5 credits per completed request; use `search` when you already know the engine.

| Parameter | Required | Description |
|-----------|----------|-------------|
| `query` | Yes | The request in natural language, up to 500 characters |

### maps
Find local businesses and places on Google Maps. Returns one page of up to 20 places as citable results: `title` is the place name, `url` its Google Maps link, and `metadata` holds the address, phone, website, category, rating, review count, coordinates, opening hours, open state, and price range when available. Costs 3 credits per page, however many places it holds.

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `query` | Yes | - | What to look for, such as "coffee shops" or "dentists in Austin" |
| `country` | No | us | Two-letter country code |
| `language` | No | en | Result language, such as en, de, or zh-CN |
| `location` | No | - | `{ latitude, longitude, zoom? }` to search around a point; required for page 2 and later |
| `page` | No | 1 | Google Maps page, 1-6; each page is a separate call |
| `max_results` | No | 20 | Places to return from the page (1-20); fewer places do not lower the price |

### query_dataset
Answer a question from a curated dataset of facts collected from many sources and cross-checked, instead of searching the open web. The first dataset is `gta6`, covering GTA 6 (Grand Theft Auto VI) gameplay. Each fact is a citable result: `title` is the fact, `url` its best source, and `metadata` holds its relevance, confidence, how many independent sources state it, whether sources disagree (with the competing claims) and all source links. When `found` is false the dataset has no answer. Costs 1 credit only when `found` is true.

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `dataset` | Yes | - | Dataset to query: `gta6` |
| `query` | Yes | - | The question in natural language, up to 500 characters; other languages are translated before matching |
| `max_results` | No | 5 | Facts to return (1-10) |

### deepcrawl
Read many pages of one site in a single task, such as a documentation section. Finds the site's URLs through its sitemap, keeps those that match the path rules, and returns up to `max_pages` pages as citable results: `title`, `url`, and the page's Markdown in `text`. The result also carries `stats` (discovered, matched, skipped, crawled, failed), `failed` (URLs that could not be read, with the reason), the API `message`, and `result_url`, a JSON file with every page in full. Costs 20 credits per started task, however many pages it reads.

The tool waits up to about 45 seconds. If the crawl is still running, it returns `status: "running"` with a `task_id`; call `deepcrawl` again with that `task_id` to collect the pages, which is free and starts no new crawl. Page text is capped at 8,000 characters per page and 80,000 in total; shortened pages have `metadata.truncated: true`, and `result_url` holds the full text.

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `url` | Yes, unless `task_id` is given | - | Site or section to crawl, such as `https://example.com/docs/` |
| `max_pages` | No | 10 | Most pages to read (1-50), in discovery order after the path rules; the price is the same for any number |
| `include_paths` | No | - | Up to 20 URL path rules to keep. Without `*` a rule is a path prefix on segment boundaries (`/docs` matches `/docs/api`, not `/docsearch`); with `*` it must match the whole path and `*` also matches `/` |
| `exclude_paths` | No | - | Up to 20 path rules to skip, same syntax; exclusion wins |
| `type` | No | sitemap | `sitemap` uses the site's sitemap, or the links on the start page when it has none; `all` uses every link discovered from the start URL |
| `task_id` | No | - | `task_id` of a crawl that was still running; only checks its status, and the other parameters are ignored |

### screenshot
Take a screenshot of a public web page, or turn an X (Twitter) post link into a clean image of the post. A page is captured in a real browser: the first screen by default, the whole page with `full_page`, or one element with `selector`. An `x.com` or `twitter.com` `/status/` link is drawn as a post card with the author, text, photos or video poster, quoted post and counts, on an optional background. The tool returns the image itself plus `structuredContent` with `url`, `kind` (`page` or `x_post`), `content_type`, `bytes` and `request_id`. Costs 2 credits per image.

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `url` | Yes | - | Page to capture, or an X post link |
| `full_page` | No | false | Capture the whole scrollable page (pages only) |
| `selector` | No | - | CSS selector of one element to capture (pages only, not with `full_page`) |
| `width` / `height` | No | 1440 / 900 | Browser window size (pages only) |
| `color_scheme` | No | light | `light` or `dark`: the page's color scheme, or the post card's theme |
| `format` | No | webp | `webp`, `jpeg` or `png` |
| `background` | No | none | Background around a post card: `none`, `light`, `dark`, `sunset`, `ocean`, `forest`, `candy` (X posts only) |
| `show_metrics` | No | true | Show reply, repost, like and view counts on a post card (X posts only) |

### social
Get structured data from social media platforms: X, Instagram, Facebook, TikTok, YouTube and Reddit. Pick a `platform` and one of its endpoints, and pass the parameter that endpoint needs. The tool returns the API's JSON: `success`, `platform`, `endpoint`, `data` (the object under its own key, such as `profile`, `post` or `video`, or `items` for a list), `pagination` (`next_cursor`, `has_more`) on list endpoints, `credits_used` and `request_id`. Fields are snake_case, counts are integers, `created_at` is ISO 8601 UTC, and unknown fields are left out. Costs 1 credit per call and 3 for any `instagram` call; nothing is charged for an error or an empty list.

| Parameter | Required | Description |
|-----------|----------|-------------|
| `platform` | Yes | x, instagram, facebook, tiktok, youtube, reddit |
| `endpoint` | Yes | One of the platform's endpoints from the table below |
| `handle` | No | Account handle or username, with or without a leading @; the page username for facebook. On tiktok `video` it is the author's username and only goes with `id` |
| `url` | No | Public URL of the profile, page, post, video, channel, subreddit or thread; full URLs, not short links, except TikTok share links (vm.tiktok.com, vt.tiktok.com, tiktok.com/t/) |
| `id` | No | The platform's id of the object: an X post id, an Instagram shortcode, a numeric Facebook page id, a TikTok video id, or a YouTube video or channel id |
| `query` | No | Keywords, for a search endpoint |
| `cursor` | No | `pagination.next_cursor` of the previous page, to get the next one. On youtube `video/comments`, a comment's `replies_cursor` lists its replies |
| `sort` | No | Result order. x `search`: `latest` (default), `top`. reddit `search`: `relevance` (default), `hot`, `top`, `new`, `comments`. reddit `subreddit`: `hot` (default), `new`, `top`, `rising`. reddit `post/comments`: `best` (default), `top`, `new`, `controversial`, `old`, `qa` |
| `time` | No | Time window. youtube `search`: `day`, `week`, `month`, `year`. reddit `search` and `subreddit`: `hour`, `day`, `week`, `month`, `year`, `all`, applied to `sort` `top` |
| `language` | No | Transcript language code, such as en (the default), for youtube `video/transcript` |
| `name` | No | Subreddit name, with or without `r/`, for reddit `subreddit` |

An endpoint needs one of the parameters in its "Needs" column. Asking a platform for an endpoint it does not have returns an error that lists its endpoints, without calling the API.

| Platform | Endpoint | Needs | Optional |
|----------|----------|-------|----------|
| `x` | `search` | `query` | `sort`, `cursor` |
| `x` | `profile` | `handle` or `url` | - |
| `x` | `user/posts` | `handle` or `url` | `cursor` |
| `x` | `post` | `url` or `id` | - |
| `x` | `post/replies` | `url` or `id` | `cursor` |
| `x` | `post/thread` | `url` or `id` | - |
| `x` | `trends` | - | `country`, `woeid` |
| `instagram` | `search` | `query` | - |
| `instagram` | `reels/search` | `query` | `cursor` |
| `instagram` | `profile` | `handle` or `url` | - |
| `instagram` | `user/posts` | `handle` or `url` | `cursor` |
| `instagram` | `post` | `url` or `id` | - |
| `instagram` | `post/comments` | `url` or `id` | - |
| `facebook` | `profile` | `url` or `id` or `handle` | - |
| `facebook` | `profile/posts` | `url` or `id` or `handle` | `cursor` |
| `tiktok` | `profile` | `handle` or `url` | - |
| `tiktok` | `video` | `url` or `id` | `handle` |
| `youtube` | `search` | `query` | `time` |
| `youtube` | `channel` | `handle` or `url` or `id` | - |
| `youtube` | `video` | `url` or `id` | - |
| `youtube` | `video/transcript` | `url` or `id` | `language` |
| `youtube` | `video/comments` | `url` or `id` | `cursor` |
| `reddit` | `search` | `query` | `sort`, `time`, `cursor` |
| `reddit` | `subreddit` | `name` or `url` | `sort`, `time`, `cursor` |
| `reddit` | `post` | `url` | - |
| `reddit` | `post/comments` | `url` | `sort`, `cursor` |

### ecommerce
Get structured product data from e-commerce sites: Amazon, Walmart, eBay, Etsy, Flipkart, Myntra, Google Shopping and Wayfair. Pick a `platform` and one of its endpoints, and pass the parameter that endpoint needs. The tool returns the API's JSON: `success`, `platform`, `endpoint`, `data` (`product` for a product, or `items` for search results, offers, reviews and other lists), `pagination` (`next_cursor`, `has_more`) on list endpoints, `credits_used` and `request_id`. A product carries its title, brand, price (`amount`, `currency`, `raw`), rating, review count, images, availability, seller, features and variants when the site shows them. Costs 1 credit per call and 2 for `google_shopping` search; nothing is charged for an error or an empty list.

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `platform` | Yes | - | amazon, walmart, ebay, etsy, flipkart, myntra, google_shopping, wayfair |
| `endpoint` | Yes | - | One of the platform's endpoints from the table below |
| `url` | No | - | Public URL of the product page; of a search result page of the site, for a search endpoint that lists `url`; or of an Amazon ranking page, for `bestsellers`. Full URLs, not short links |
| `id` | No | - | The site's product id: an Amazon ASIN, a Walmart or eBay item number, or an Etsy listing id |
| `query` | No | - | Keywords to search for, or the text to complete for `search/suggestions` |
| `country` | No | us, or the site a `url` names | Two-letter country code. amazon marketplace: us, gb, ca, de, fr, it, es, nl, be, se, pl, tr, jp, in, au, mx, br, ae, sa, eg. ebay site: us, uk, de, fr, it, es, au, ca, ie, at, ch, nl, be, pl, hk, sg, my, ph. google_shopping: the shopper's country |
| `language` | No | - | Language code of the results, such as en or de, for google_shopping `search` |
| `page` | No | 1 | Results page; each page is a separate call. `pagination.next_cursor` of a result is the next page number |
| `sort` | No | relevance | Result order. amazon `search`: `relevance`, `price_asc`, `price_desc`, `rating`, `newest`, `best_sellers`. walmart `product/reviews`: `relevance`, `newest` |
| `category` | No | - | Category to rank, for amazon `bestsellers`: a department id such as `electronics`, a category node id, or `department/node` such as `electronics/172541` |
| `type` | No | bestsellers | Ranking to list, for amazon `bestsellers`: `bestsellers`, `new_releases`, `movers_and_shakers`, `most_wished_for`, `most_gifted` |

| Platform | Endpoint | Needs | Optional |
|----------|----------|-------|----------|
| `amazon` | `search` | `query` | `country`, `page`, `sort` |
| `amazon` | `search/suggestions` | `query` | - |
| `amazon` | `product` | `url` or `id` | `country` |
| `amazon` | `product/offers` | `url` or `id` | `country` |
| `amazon` | `bestsellers` | `category` or `url` | `country`, `type`, `page` |
| `walmart` | `search` | `query` or `url` | `page` |
| `walmart` | `product` | `url` or `id` | - |
| `walmart` | `product/reviews` | `url` or `id` | `page`, `sort` |
| `ebay` | `search` | `query` or `url` | `page`, `country` |
| `ebay` | `product` | `url` or `id` | `country` |
| `etsy` | `search` | `query` | `page` |
| `etsy` | `product` | `url` or `id` | - |
| `flipkart` | `search` | `query` or `url` | `page` |
| `flipkart` | `product` | `url` | - |
| `myntra` | `search` | `query` or `url` | - |
| `myntra` | `product` | `url` | - |
| `google_shopping` | `search` | `query` | `country`, `language`, `page` |
| `wayfair` | `product` | `url` | - |

### send_feedback
Report a wrong, empty or incomplete result, an error you could not resolve, documentation that did not match behavior, or a missing capability to the Search1API team. Free; it spends no credits. When the server has a Search1API credential, the report is linked to that account, with the account's email, so the team can follow up. Do not include credentials or private data.

| Parameter | Required | Description |
|-----------|----------|-------------|
| `message` | Yes | What went wrong or what was missing, up to 4000 characters |
| `outcome` | Yes | How the task ended: `blocked` (could not finish), `worked_around` (finished another way), `friction` (finished after retries or guessing) |
| `intent` | No | What you were trying to accomplish |
| `expected` | No | What you expected to happen |
| `actual` | No | What happened instead: the calls made, in order, and the error text |
| `tool` | No | Name of the tool that had the problem |
| `category` | No | bug, feature_request, docs, other |
| `suggestion` | No | What would have helped |
| `request_id` | No | Request id of the call that had the problem |
| `model` | No | Your model name |

## Version History

- v0.11.0: New `deepcrawl` tool to read up to 50 pages of one site in a single task (20 credits per task; checking a running task is free)
- v0.17.0: New `screenshot` tool: capture a web page, or turn an X post link into a post card image (2 credits per image)
- v0.13.0: New `query_dataset` tool that answers from verified fact datasets, starting with GTA 6 gameplay (1 credit per answered question)
- v0.10.0: New `maps` tool for Google Maps place search (3 credits per page of up to 20 places)
- v0.7.0: New `ask` tool for agentic search. `search` adds the `bingcn`, `yandex`, and `grokipedia` engines and a `page` parameter; `search` and `news` accept `time_range: "week"` and pass `published_date`, GitHub, and Hacker News fields through in result `metadata`

- v0.6.1: Bug fix — MCP discovery (`initialize`, `tools/list`, `resources/*`, `prompts/list`, `server/discover`) requires a credential again. Serving it anonymously made clients that equate "tools listed" with "signed in" show a connected state with no way to trigger the OAuth flow; the 401 challenge now answers every unauthenticated request, restoring OAuth sign-in at connect time. Directory visibility is unchanged via the static server card and registry metadata
- v0.6.0: MCP discovery (`initialize`, `tools/list`, `resources/*`, `prompts/list`, `server/discover`) is served without a credential so clients and directories can enumerate tools before signing in; tool calls still require OAuth or an API key. Stdio mode starts without `SEARCH1API_KEY` and serves tool metadata, refusing only at call time. Malformed requests answer as JSON-RPC instead of an HTML error page
- v0.5.4: OAuth issuer moved to `clerk.s1.dev` and is configurable with `OAUTH_AUTHORIZATION_SERVER`; MCP server card published at `/.well-known/mcp/server-card.json`; OAuth discovery documents now send cache headers
- v0.5.3: OAuth resource and tool metadata no longer require OIDC session scopes; Smithery and Glama registry badges added
- v0.5.2: MCP `Origin` validation now runs before request parsing and authentication; self-hosted HTTP deployments can configure trusted browser origins with `MCP_ALLOWED_ORIGINS`
- v0.5.1: Documentation, LobeHub manifest, and MCP Registry metadata synchronized; `robots.txt` served on the transport host
- v0.5.0: MCP 2026-07-28 support with automatic protocol negotiation; stateless compatibility for 2025-era HTTP clients; request-level authentication
- v0.4.0: Structured output schemas, OAuth security schemes, safety annotations, and Official MCP Registry metadata
- v0.3.1: OAuth 2.1 support for Remote MCP; retired reasoning tool removed
- v0.3.0: Remote MCP support via Streamable HTTP; per-session API key authentication
- v0.2.0: Fallback `.env` support for LibreChat integration
- v0.1.8: X (Twitter) and Reddit search services
- v0.1.7: Trending tool for GitHub and Hacker News
- v0.1.6: Wikipedia search service
- v0.1.5: New search parameters and services (arxiv, wechat, bilibili, imdb)
- v0.1.3: News search
- v0.1.2: Sitemap
- v0.1.1: Web crawling
- v0.1.0: Initial release

## License

MIT

## UI and third-party credits

The `render_results` MCP Apps view shows existing sources as cards with titles and domains. Every client also receives the full text and structured result list. The component is adapted from [Rare UI](https://rareui.com), by Swami Malode. Its MIT + Commons Clause + Attribution terms are reproduced in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

UI setup, sandbox origin, and release checks: [MCP Apps UI](docs/mcp-ui.md).
