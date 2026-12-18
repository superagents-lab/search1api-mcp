---
name: find-customers
description: >
  Find people on Reddit and X who are asking, right now, for what the user sells: recommendation requests, complaints about a competitor, "alternative to" posts. Builds a short product profile from the user's site, searches Reddit and X through Search1API, reads the promising threads, and returns a ranked list of leads, each with a 0-100 score, the reason it fits, and whether the community allows self-promotion. Use when the user wants to find customers, leads, or buyer-intent conversations for a product, or asks where people are asking for a tool like theirs.
---

# Find customers on Reddit and X

Find public posts where real people ask for what the user sells, score them,
and hand back a short list the user can act on. You find and explain; the user
decides whether and how to reply. Never post, comment, vote, or send messages
for the user.

This uses the Search1API MCP tools `crawl`, `search`, and `social` (the host
may prefix their names). If they are not available, Search1API is not
connected yet: ask the user to connect the Search1API MCP server (remote URL
`https://mcp.search1api.com/mcp`) and sign in. New accounts can register at
https://s1.dev.

## Budget

A full run costs about 20-30 Search1API credits: 1-3 to read the product site,
1 per search (10-15), and 1 per thread whose comments you read (5-10). Tell
the user this estimate before you start. Don't go past 40 credits without
asking. On an "Insufficient credits" error, give the user the top-up link from
the error and stop.

## 1. Build the product profile

Ask for the product's URL if you don't have it. `crawl` the homepage with
`summary_prompt` asking for: what the product does, the problem it solves,
who buys it, its price point, and the competitors or tools it replaces. If the
page names no competitors, run one `search` for "<product category>
alternatives" and take the 3-5 names that come up most.

Write the profile in 5 lines (product, problem, buyer, price, competitors) and
show it to the user. If they correct it, use their version. If the user has a
`find-customers/profile.md` from an earlier run, read it instead and skip this
step.

## 2. Write the queries

Buyers rarely name your product. They describe the problem, ask for a
recommendation, or complain about a competitor. Write 10-15 short queries
across these patterns, using the buyer's words rather than the product's
marketing words:

- `<competitor> alternative`, `cheaper than <competitor>`, `<competitor> too expensive`
- `best <category> for <use case>`, `recommend a <category>`, `what <category> do you use`
- the problem in plain words (`how do I <job the product does>`)
- `looking for a <category>`, `switched from <competitor>`

Keep each query to 2-6 words. Long queries return almost nothing on Reddit.

## 3. Search

- **Reddit**: `social` with `platform: "reddit"`, `endpoint: "search"`, and the
  query. Leave `sort` and `time` unset (relevance order) and filter by date
  yourself from `created_at`. If you do sort by `new` or set `time`, join
  the words with AND (`search AND API AND tavily`): Reddit otherwise matches
  posts that contain any one word. A second useful pass is `search` with
  `search_service: "reddit"` and `time_range: "month"`, which surfaces threads
  Google ranks.
- **X**: `social` with `platform: "x"`, `endpoint: "search"`, and 2-4 of the
  queries with the key phrase in double quotes (`"tavily alternative"`);
  unquoted X searches match loosely and return mostly unrelated posts. Skip
  posts whose text is only a link. X is a supplement: if it fails or returns
  nothing useful, carry on with Reddit and say so in the results.
- Keep posts from the last 60 days by default (the user can widen it). Drop
  duplicates, the user's own posts, job ads, and posts by people selling a
  competing product.

## 4. Read the promising threads

From the titles and text, pick the 5-10 posts that look most like a real
person asking for help. For Reddit, `social` with `endpoint: "post/comments"`
and the post `url`: comments show whether the question is still open, which
tools others already recommended, and often a second person asking the same
thing (a lead of its own). Note the subreddit's rule on self-promotion when the
post or its comments mention it; otherwise mark the rule as unknown.

## 5. Score each lead (0-100)

| Signal | Points |
|---|---|
| Asks for a tool or recommendation in the product's category | up to 35 |
| Describes the problem the product solves | up to 20 |
| Complains about or wants to leave a named competitor | up to 15 |
| Mentions budget, volume, deadline, or urgency | up to 10 |
| Recent: full points under 3 days, none after 30 | up to 10 |
| Still open: no accepted answer, few replies, or the asker is still replying | up to 10 |
| Community bans self-promotion | minus 30 |

Score from what the post actually says, not from keyword matches. A post that
mentions a competitor in passing, a news story, or a seller promoting their own
tool is not a lead: leave it out rather than give it a low score.

## 6. Report

Show the leads with a score of 50 or more, best first, at most 15:

- the post's title as a link to its URL, the platform, community or author,
  and the date
- the score and one sentence on why it fits, quoting the phrase that matched
- the self-promotion rule: allowed, link-free replies only, banned, or unknown
- what is already recommended in the replies, if anything

Then one line with the totals: queries run, posts read, leads found, and
credits used. If fewer than 3 leads came back, say so and suggest which
queries to change rather than padding the list.

If the user can save files, write `find-customers/profile.md` and append the
leads to `find-customers/leads.csv` (url, platform, date, score, reason,
status) so the next run skips posts already seen.

## If the user wants to reply

Offer a draft only when asked. A good reply answers the question first, names
the product as one option among others, says plainly that the user built it,
and follows the community's rules (no link where links are not allowed). The
user posts it from their own account.
