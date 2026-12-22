# Changelog

## Unreleased

- `social` reddit `search` takes `time` with any `sort`, not only `top`.
- `social` adds Instagram `search` (accounts by name or username, one page) and `reels/search` (reels by keyword, with `cursor`), 3 credits like every Instagram call.
- New skill `lead-radar` (Lead Radar), served over MCP as `skill://lead-radar/SKILL.md`: finds people on Reddit and X asking for what the user sells. It builds a short product profile from the user's site, writes buyer-language queries, searches with `social` and `search`, reads the promising threads, and returns leads scored 0-100 with a reason and the community's self-promotion rule. About 20-30 credits a run; it never posts or messages for the user.
- `news` no longer takes `crawl_results` and always returns article links with snippets, never full article text (a `crawl_results` value from an older client is ignored). Read an article with `crawl`.
- `npm run build:chatgpt-zip` builds the ChatGPT plugin upload from `codex-plugin/` (see `chatgpt-plugin/README.md`); CI keeps it as the `chatgpt-plugin-zip` artifact. Codex plugin 1.7.1 links the full Privacy Policy.
- The skill's description leads with social media and e-commerce data and mentions reading pages as highlights or a summary. When a host doesn't expose `news` or `deepcrawl`, the skill tells agents to use `search` with `time_range`, or `crawl` pages one by one.
- Codex plugin listing (1.7.0) leads with social media and e-commerce data, page highlights and summaries; subtitle "Web, social and shopping data". Claude plugin 1.7.0.

## 0.20.1 - 2026-12-15

- The Search1API skill (served over MCP as `skill://search1api/SKILL.md` and bundled in the plugins) now says in its description when to use `social`, `ecommerce`, `maps`, `screenshot`, and X trends, and lists `x` among the `trending` sources.
- Server card, MCP Registry, plugin, and LobeHub descriptions name social media and e-commerce data, Google Maps places, screenshots, and X trends. Claude and Codex plugins 1.6.0.

## 0.20.0 - 2026-12-15

- `crawl` takes `summary` and `summary_prompt`. With either, the result's `summary` holds a short summary of the page (by default an overview sentence and up to 6 key points; `summary_prompt` says what to focus on and how it should read), and `text` carries it instead of the whole page; `include_content: true` keeps the whole page in `text`. When the summary can't be written, `metadata.summary_error` is set and `text` holds the whole page. +2 credits per page, charged only when a summary is returned. The skill tells agents to use it when the user only wants the gist of a long page.

## 0.19.0 - 2026-12-11

- New `social` tool (`GET /social/{platform}/{endpoint}`): structured data from X, Instagram, Facebook, TikTok, YouTube and Reddit, such as a profile, a user's posts, a post with its replies, thread or comments, a video with its transcript or comments, a channel, a subreddit, and search inside a platform. Takes `platform`, `endpoint` and the param that endpoint needs (`handle`, `url`, `id`, `query` or `name`), plus `cursor`, `sort`, `time` and `language` where they apply. Costs 1 credit per call, 3 on Instagram.
- New `ecommerce` tool (`GET /ecommerce/{platform}/{endpoint}`): structured product data from Amazon, Walmart, eBay, Etsy, Flipkart, Myntra, Google Shopping and Wayfair, covering product search, search suggestions, product details, offers, reviews and bestseller rankings. Takes `platform`, `endpoint` and the param that endpoint needs (`url`, `id`, `query` or `category`), plus `country`, `language`, `page`, `sort` and `type` where they apply. Costs 1 credit per call, 2 for a Google Shopping search.
- Both tools return the API's JSON (`success`, `platform`, `endpoint`, `data`, `pagination` on list endpoints, `credits_used`, `request_id`) as text and `structuredContent`, and charge nothing for an error or an empty list. Asking a platform for an endpoint it does not have, or leaving out the param an endpoint needs, returns a tool error that lists the platform's endpoints without calling the API. Platforms, endpoints, their params and the prices are defined once, in `src/tools/verticals-catalog.ts`; the tool schemas, descriptions and server instructions are built from it.
- API errors that carry `{ "error": { "type", "message" } }` are reported with that type and message.
- The skill tells agents when to use `social` and `ecommerce` instead of `search` or `crawl`, and how to page their lists.

## 0.18.0 - 2026-12-10

- `crawl` takes `highlights` (what you need from the page) and `include_content`. With `highlights`, the result's `highlights` holds only the passages that answer it, verbatim and in page order, and `text` joins them instead of carrying the whole page; `include_content: true` keeps the whole page in `text`. When highlights can't be built, `metadata.highlights_error` is set and `text` holds the whole page. +2 credits per page, charged only when highlights are returned. The skill tells agents to use it when they need one part of a long page.

## 0.17.0 - 2026-12-04

- New `screenshot` tool (`POST /screenshot`, 2 credits per image). A public web page is captured in a real browser: the first screen, the whole page with `full_page`, or one element with `selector`, at a chosen window size and color scheme. An X (Twitter) post link is drawn as a post card with the author, text, photos or video poster, quoted post and counts; `background` and `show_metrics` style it. The tool returns the image as MCP image content (WebP by default) plus `structuredContent` with the URL, kind (`page` or `x_post`), content type, size and request id.

## 0.16.0 - 2026-11-30

- Serves the Search1API skill over the MCP Skills extension (`io.modelcontextprotocol/skills`) as `skill://search1api/SKILL.md`, so clients that load skills from servers (Claude, Claude Code) get it without installing a plugin. `skills/search1api/SKILL.md` is now the single source: the Claude, Codex and Antigravity plugin copies are generated from it by `npm run sync:skills` and differ only in the client-specific lines, and the tests fail when they drift. The skill now tells agents to give the user the top-up link when credits run out.
- The server card at `/.well-known/mcp/server-card.json` reports protocol revision `2026-07-28` and the Skills extension.
- When a tool call fails because the account is out of credits, clients that support URL-mode elicitation on protocol revision 2026-07-28 (such as Claude) show the user a top-up link (`https://s1.dev/pricing?utm_source=mcp_topup#pay-as-you-go`) and the call is retried once the user comes back. The user is asked at most once per call; a declined top-up, or a call still short afterwards, returns the usual error. Only the gateway's account-credit 402 starts this, never another 402.
- The out-of-credits error text, which already carries the gateway's top-up link, now tells the agent to share that link with the user, for clients without URL elicitation.

## 0.15.0 - 2026-11-26

- `send_feedback` reports carry the account's email next to the signed account, read from the gateway's `GET /feedback/identity`, so the Search1API team can reply. Without a credential, or when the gateway has no email for the account, the report is sent as before.
- Updates the Agentback SDK to 0.7.0. `send_feedback` now requires `outcome` (`blocked`, `worked_around` or `friction`: how the task ended) and accepts `expected`, `actual`, `tool` and `suggestion`; reports include the server's version.

## 0.14.0 - 2026-11-26

- Requests to Search1API name the transport and the MCP client in `X-Search1API-Client` (`mcp-remote/<version>` or `mcp-local/<version>`) and `X-Search1API-Client-App` (the client's `clientInfo.name`, or the MCP request's User-Agent when a stateless legacy call has none), so API analytics can tell remote and local MCP traffic, and Claude, Cursor and other clients, apart. Analytics only; it does not affect billing or auth.

## 0.13.0 - 2026-11-19

- Add the `query_dataset` tool to remote HTTP and local stdio: answer a question from a curated, cross-checked fact dataset through `POST /dataset`. The first dataset is `gta6` (GTA 6 gameplay). Each fact is a citable result (`title` = fact, `url` = best source) with relevance, confidence, independent-source count, contested flag with the competing claims, all sources and dataset attributes in `metadata`; `found` says whether the dataset answers the question. Accepts `dataset`, `query` (up to 500 characters; non-English questions are translated before matching) and `max_results` (1-10, default 5). Costs 1 credit only when `found` is true.

## 0.12.0 - 2026-11-13

- Local stdio mode honors `SEARCH1API_API_URL`, so the server can call Search1API through a gateway or proxy, for example `https://your-gateway.example.com/search1api` on a New API gateway with the Search1API plugin. A trailing slash is ignored; unset, it stays `https://api.search1api.com`.
- Website links point to s1.dev.

## 0.11.0 - 2026-11-05

- Add the `deepcrawl` tool to remote HTTP and local stdio: read up to 50 pages of one site in a single task and get them back as citable results (`title`, `url`, Markdown `text`), with `stats`, `failed` URLs, the API `message` and a `result_url` for the full JSON. Accepts `url`, `max_pages` (1-50, default 10), `include_paths` / `exclude_paths` (URL path rules) and `type` (`sitemap` or `all`), and always requests `format: "json"`. The tool waits up to about 45 seconds; a slower crawl returns its `task_id`, and calling `deepcrawl` again with `task_id` collects it. Page text is capped at 8,000 characters per page and 80,000 in total, with truncated pages marked in `metadata`. Costs 20 credits per started task; status checks are free.

## 0.10.0 - 2026-11-03

- Add the `maps` tool to remote HTTP and local stdio: one Google Maps page of up to 20 places as citable results, with address, phone, website, category, rating, review count, coordinates, opening hours, open state and price range in `metadata` when available. Accepts `query`, `country`, `language`, `location` (`latitude`, `longitude`, `zoom`), `page` (1-6, later pages need `location`) and `max_results`. Costs 3 credits per page.
- Declare all four annotation hints on `send_feedback` as explicit booleans (`readOnlyHint: false`, `destructiveHint: false`, `idempotentHint: false`, `openWorldHint: true`), as plugin directory reviews require.

## 0.9.0 - 2026-10-26

- Add `send_feedback` to both remote HTTP and local stdio, built on the public Agentback SDK. Agents can report wrong results, unresolved errors and missing capabilities to the Search1API team at no credit cost. With a Search1API credential the report carries the signed account; without one it is sent anonymously.
- Advertise a one-line server description in `serverInfo` and require MCP server SDK 2.3.1.
- Declare tool idempotency and describe what each tool returns.
- Name the server Search1API for hosts that read the server name.

## 0.8.0 - 2026-10-14

- Add `render_results` to both remote HTTP and local stdio. Present selected existing sources as interactive cards in MCP Apps hosts, with a complete text list and structured JSON for every client. Rendering does not repeat a search or consume search credits.
- Keep data retrieval tools separate from presentation; remove the experimental `ui` URL switch. The default MCP endpoint exposes the renderer without special parameters.
- Bundle the source-card UI and attribution in the npm package. Cards support source expansion, collapse, host sizing and accessible waiting/error states.
- Let portable hosts choose their sandbox origin while retaining ChatGPT's dedicated origin through its OpenAI metadata alias. Keep the previous deployed UI resource readable for cached tool definitions.
- Advertise the existing 512×512 square logo through standard `serverInfo.icons`, the server card and registry metadata. Include the PNG in the npm package.
- Refresh plugin descriptions around multi-engine web access and interactive source cards, and use English-only plugin skills.

## 0.7.1 - 2026-10-12

Read GitHub and Hacker News fields from the HTTP API result `metadata` object. MCP result metadata, dates, snippets and full-content indicators keep their existing output shape. No fallback to the removed API top-level fields.
