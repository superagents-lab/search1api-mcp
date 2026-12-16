# Search1API for Claude

Give Claude live access to the public web. Search1API lets Claude search the
web, read or summarize full pages, follow the news, explore a site's links,
find places on Google Maps, get structured data from social platforms and
online stores, take screenshots of pages or X posts, and see what is trending
on GitHub, Hacker News, and X, then answer with citable sources.

## What's inside

- **Search1API connector**: the remote MCP server at
  `https://mcp.search1api.com/mcp`. Its tools `search`, `ask`, `news`,
  `maps`, `query_dataset`, `crawl`, `deepcrawl`, `sitemap`, `trending`,
  `screenshot`, `social`, `ecommerce`, and `render_results` retrieve public
  web content. One tool sends data: `send_feedback` submits a feedback report
  about Search1API (what was tried, what went wrong) to the Search1API team.
- **`search1api` skill**: tells Claude when to search versus read a link, how
  to tune the number of results, recency, source, and site filters to the
  request, and how to cite sources in the answer.

## Use it

1. Install the plugin, then connect **Search1API** from the plugin's
   **Connectors** tab (in Claude Code, run `/mcp`).
2. Sign in with your Search1API account. New accounts at https://s1.dev
   include 100 free credits, no credit card required.
3. Ask things like:
   - "Research the latest changes to the MCP spec and cite your sources."
   - "Read https://modelcontextprotocol.io and summarize it."
   - "What AI news came out this week?"
   - "What's trending on GitHub right now?"

## Data

When Claude calls a tool, the plugin sends the tool's arguments (your search
query, filters, or the URL to read) to Search1API at `mcp.search1api.com` over
HTTPS, authenticated with your Search1API account through OAuth. Search1API
fetches public web content to answer and charges the request to your account's
credits. The retrieval tools fetch public web content and never post, change,
or delete anything on the sites they read. `send_feedback` is the only tool
that submits data: it sends the report Claude writes, with your Search1API
account and its email so the team can reply, to the Search1API team.
The plugin itself runs no local code and stores nothing.

When you ask `crawl` for a summary or highlights, a third-party language
model writes them: currently DeepSeek V4.1 Flash, called by Search1API through
Cloudflare AI Gateway. The other tools return search results, page text, and
structured data without a model writing them.

Privacy policy: https://s1.dev/privacy · Docs:
https://s1.dev/docs/integrations/mcp · Support: sys@search1api.com

## License

MIT
