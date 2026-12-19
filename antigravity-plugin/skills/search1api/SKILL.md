---
name: search1api
description: >
  Live data from social media, online stores, and the web through Search1API. Get structured data from social platforms such as X, Instagram, Facebook, TikTok, YouTube, and Reddit (profiles, posts, comments, videos, transcripts) and from online stores such as Amazon, Walmart, and eBay (product search, prices, offers, reviews). Search general web engines and specialized sources such as GitHub, Reddit, X, arXiv, Wikipedia, YouTube, WeChat, and Bilibili; read pages in full, as only the passages that answer a question, or as a short summary; find news, explore site links, and answer with cited sources. Find places on Google Maps and take screenshots of pages or X posts. Use when the user requests social media or product data, web research, a source-specific search, comparison across sources, fact-checking, current news, a URL summary, local places, a page or X post image, or GitHub, Hacker News, and X trends.
---

# Search1API

Multi-engine web research through the Search1API MCP server bundled with this plugin.

## Tools

The current Search1API MCP server provides the tools below. Use the tools and
parameter values actually exposed by the connected host; a host may still list
an earlier server version. The host may prefix their names
(Antigravity namespaces them under the plugin's MCP server); the final names are:

| User intent | Tool |
|---|---|
| Search the web | `search` |
| Find the best sources when you don't know where to look | `ask` |
| Find recent news or coverage | `news` |
| Find businesses or places on a map, with addresses, ratings, and hours | `maps` |
| Answer a GTA 6 gameplay question from verified, source-linked facts | `query_dataset` |
| Read a page the user shared, or the full page behind a result | `crawl` |
| Read many pages of one site, such as a documentation section | `deepcrawl` |
| Explore the links on a site or page | `sitemap` |
| See how a page looks, or get an image of an X post | `screenshot` |
| Get a profile, post, thread, video, transcript, or comments from a social platform as structured data | `social` |
| Get product search results, details, offers, or reviews from an online store as structured data | `ecommerce` |
| See what is popular right now on GitHub, Hacker News, or X | `trending` |
| Display selected existing sources | `render_results` |

If none of these tools are available, Search1API is not connected yet. Ask
the user to enable the Search1API plugin in Antigravity (**Customizations** >
**Installed**, or `/plugin` in the CLI) and sign in with their Search1API
account when the browser opens. New accounts
can register at https://s1.dev.

## Read a link, or search?

- The user shares a URL, or asks what a page says → `crawl` that URL and
  answer from its text. Don't search first. When you only need one fact or
  section from a long page, pass `highlights` with what you're looking for:
  you get only the passages that answer it, verbatim, which costs far less
  of your context than the whole page. When the user only wants the gist of
  a long page, pass `summary: true` (or `summary_prompt` to steer it) for a
  short summary instead of the page (+2 credits).
- The user asks a question without a URL → `search` (or `news` for current
  events), then `crawl` the most relevant results when snippets aren't enough.
- The user asks how a site is organized or what pages it has → `sitemap`.
- The user needs the content of many pages on one site ("read the Hono
  docs", "summarize this blog's posts") → `deepcrawl`, narrowed with
  `include_paths` and `max_pages`. If it returns `status: "running"`, call
  `deepcrawl` again with only its `task_id`; that check is free. For one or
  two pages, `crawl` them instead. If `deepcrawl` is not available in this
  host, `crawl` the most relevant pages one by one, using `sitemap` to find
  them.
- The user asks where something is, wants nearby options, or needs a list of
  local businesses → `maps`; `crawl` a place's website for more detail.
- The question falls in a verified dataset (`gta6`: GTA 6 gameplay, such as
  missions, vehicles, money, collectibles, settings, bugs and fixes) →
  `query_dataset` first. Cite the facts' sources and mention when a fact is
  contested. If `found` is false, say the dataset has no answer and use
  `search` instead.
- The user wants to see how a page looks, or an image of an X (Twitter) post
  to share or embed → `screenshot` with that URL. X post links come back as
  a post card; `background` and `show_metrics` style it. Use `crawl`, not
  `screenshot`, to read what a page says.
- The user wants a specific account, post, thread, video, transcript, or
  comment list from X, Instagram, Facebook, TikTok, YouTube, or Reddit, with
  counts, authors, and dates as fields → `social`. Choose the `platform` and
  one of its endpoints, and pass what that endpoint needs (a `handle`, the
  `url` the user shared, an `id`, or a `query`); the tool description lists
  every platform's endpoints. Use `search` with a `search_service` instead
  when a list of links is enough.
- The user asks about a product or a store's listings (price, rating,
  reviews, offers, bestsellers, or a product search) on Amazon, Walmart, eBay,
  Etsy, Flipkart, Myntra, Google Shopping, or Wayfair → `ecommerce` with the
  product `url` or `id`, or a `query` for a search. Set `country` for another
  Amazon marketplace or eBay site. Quote prices with their currency and say
  which site and country they come from.
- Both return one page of a list. Fetch the next page only when the user
  needs more: on `social`, `cursor` set to the result's
  `pagination.next_cursor`; on `ecommerce`, `page` set to that number. If the
  tool says a platform has no such endpoint, pick one from the list in the
  error; no credits were spent.

## Choose engines and compare sources

Use `search_service` to choose an engine or specialized source for each `search`
call. General web engines and community or content sources serve different
needs: use web engines for broad coverage, GitHub for repositories, Reddit or
X for discussions, arXiv for papers, and YouTube or Bilibili for videos.

For comparisons across sources, run a few targeted searches with different
`search_service` values, then compare and deduplicate the findings while
preserving their original URLs. A single `search` call uses one selected engine;
it does not automatically search every supported source. Only request engine
values present in the connected tool's schema.

## Search or ask?

- You know the engine and keywords (a plain web lookup, "on Reddit", "GitHub
  repos") → `search`. It costs 1 credit per 10 results returned and returns that engine's ranking.
- A question that spans communities or sources and would require several
  searches ("what are developers saying about X this month", "recent papers and
  discussion on Y") → use `ask`, if available, with the user's request in natural
  language. It
  picks up to five engines and a time window, drops off-topic results, and
  returns at most 10. It costs 5 credits, so don't use it for a quick lookup.
  `intent` in the result shows which engines and window were used. If `ask` is
  unavailable, use targeted `search` calls across suitable engines instead.

## Tune the parameters to the request

Don't call every tool with defaults. Match the request:

- **Quick lookup** ("what is X", "search for X") → `max_results: 5`, no crawling.
- **Research** ("research X", "compare", "comprehensive") → `max_results: 10–15`,
  then `crawl` the 3–5 most relevant results before answering.
- **User asks for a number** ("find 10 articles") → set `max_results` to it.
- **Recency** ("latest", "this week", "today") → `time_range: "day"`,
  `"week"`, or `"month"`. For breaking news use `news` with `time_range: "day"`.
  If `news` is not available in this host, use `search` with the same
  `time_range` instead.
- **Source intent** ("on Reddit", "GitHub repos", "papers", "videos") → set
  `search_service` to `reddit`, `github`, `arxiv`, `youtube`, and so on. Leave
  it unset otherwise.
- **Site scope** ("only from arxiv.org", "not from Medium") → `include_sites` /
  `exclude_sites` with bare domains.
- **Chinese queries** → `google` or `bing` for general results, `bingcn` for
  mainland-China web results, `wechat` for WeChat articles, `bilibili` for
  Bilibili videos.
- **Russian-language queries** → `yandex`.
- **Encyclopedia lookups** → `wikipedia`, or `grokipedia` with an English
  query. When the answer uses Grokipedia results, note "Powered by xAI".
- **More results from the same engine** → `page: 2` and up, on `bing`, `bingcn`,
  and `grokipedia` only.

`search_service` values for `search`: google, bing, bingcn, duckduckgo, yahoo,
yandex, x, reddit, github, youtube, arxiv, wechat, bilibili, imdb, wikipedia,
grokipedia.
For `news`: google, bing, duckduckgo, yahoo, hackernews.
For `trending`: github, hackernews, x (X trends take a `country` code, or
worldwide when omitted).

### Credits

Each `search` and `news` call costs 1 credit per 10 results returned (1 for up to
10, 5 at most), plus 1 per page when `crawl_results` is above 0. Each `crawl` costs 1 credit. Each `ask` costs 5
credits. Each `maps` call costs 3 credits per page of up to 20 places. Each
`query_dataset` call costs 1 credit when `found` is true and nothing otherwise. Each
`deepcrawl` task costs 20 credits however many pages it reads; checking a
running task with `task_id` is free. Each `screenshot` costs 2 credits. Each
`social` call costs 1 credit, or 3 on Instagram, and each `ecommerce` call
costs 1 credit, or 2 for a Google Shopping search; neither charges for an
error or an empty list. Prefer a few targeted
`crawl` calls on the best results over a large `crawl_results` value.

## Answer with sources

1. Synthesize what the pages say; don't paste raw tool output.
2. Cite every factual claim with the result's URL, using its title as the link
   text.
3. Say when sources disagree, and prefer primary sources (official docs,
   papers, the project's own site) over aggregators.
4. For time-sensitive topics, state how recent the sources are; results carry
   `published_date` in their metadata when the source exposes one.
5. If the results don't answer the question, say so and suggest a narrower or
   differently worded search instead of guessing.

## Errors

- **Authentication required or expired** → ask the user to sign in to
  Search1API again from the plugin's MCP tab in Antigravity.
- **Insufficient credits** → tell the user their Search1API credits have run
  out, give them the top-up link from the error message, and stop. Retrying
  returns the same error until they top up.
- **A page can't be read** (blocked, paywalled, or empty) → say which page
  failed and continue with the other sources.

## Present selected sources

If `render_results` is available, use it when the user wants to browse sources
or a source-card list helps their task. First retrieve and select results, then pass those existing
results in the desired order; combine multiple searches when useful. Copy source
titles and URLs, and use short original snippets rather than full crawled pages.
Rendering and expanding cards do not perform searches or consume search credits.

Skip rendering for intermediate research and when a normal cited answer is
sufficient. If the host does not expose `render_results`, present the selected
sources as a normal cited list. Clients without UI support receive a complete
readable source list from the renderer.
The remote endpoint needs no UI URL parameter. Rendering confirms that results
are prepared, not that the host displayed the UI.
