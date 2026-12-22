# Search1API MCP 服务

[![Smithery](https://img.shields.io/badge/Smithery-listed-6C5CE7)](https://smithery.ai/servers/superagents-lab/search1api-mcp)
[![Glama](https://img.shields.io/badge/Glama-listed-6C5CE7)](https://glama.ai/mcp/servers/superagents-lab/search1api-mcp)

[English](./README.md) | [Deutsch](./README_de.md)

[Search1API](https://s1.dev/?utm_source=mcp) 官方 MCP 服务 — 一个 API 搞定搜索、新闻、爬虫等能力。

## 认证

- 支持 OAuth 的客户端可以直接连接 Remote MCP URL，然后在浏览器中登录并授权。
- 现有集成可以继续使用从 [Search1API 仪表板](https://app.s1.dev)获取的 API 密钥。
- 所有 MCP 请求（包括工具发现 `initialize`、`tools/list`）都需要凭证。未认证请求会返回 OAuth 挑战，客户端借此触发登录；登录前的能力查看由静态 [server card](https://mcp.search1api.com/.well-known/mcp/server-card.json) 承担。

## 快速开始（Remote MCP）

无需本地安装，直接在 MCP 客户端中配置远程 URL 即可使用。客户端支持时优先使用 OAuth，否则提供 API 密钥。

### 认证方式

支持三种方式，根据客户端能力选择：

| 方式 | 格式 |
|------|------|
| OAuth 2.1 | 不带密钥连接 `https://mcp.search1api.com/mcp`，按客户端提示完成登录授权 |
| Authorization Header | `Authorization: Bearer YOUR_SEARCH1API_KEY` |
| URL Query 参数（兼容方式） | `https://mcp.search1api.com/mcp?apiKey=YOUR_SEARCH1API_KEY` |

优先使用 OAuth 或 Authorization Header。URL Query 中的凭据可能暴露在 URL、日志和 shell 历史记录中。

### 展示已选来源

Remote MCP 和 `search1api-mcp` 0.8.0 及以上版本的本地 stdio 都提供 `render_results`。`search`、`news` 和 `ask` 负责获取数据；需要浏览来源时，再把已有结果传给 `render_results`。

支持 MCP Apps 的客户端可以展示来源卡片。所有客户端都收到完整文本列表和结构化 JSON；渲染和展开来源不会再次搜索，也不消耗搜索积分。不需要 `ui` URL 参数，继续使用标准端点 `https://mcp.search1api.com/mcp`。

本地安装请升级并重启 MCP 连接：`npm install -g search1api-mcp@latest`，或使用 `npx -y search1api-mcp@latest`。如果看不到新工具，请刷新连接器的工具定义。参数和返回结构见 [render_results](docs/render-results.md)。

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

### Claude.ai（网页版）

从 [Claude 连接器目录](https://claude.ai/directory/search1api) 安装 Search1API，点 **Connect**，用 Search1API 账号登录即可。

不要通过 **Add custom connector** 手动添加 `https://mcp.search1api.com/mcp`：那样会另建一个自定义连接器，不填名称时 Claude 会用主机名 `mcp.search1api.com` 作为它的名字。

### Cursor

推荐以 Cursor 插件方式安装：本仓库已包含 Agent Plugins 的 `plugin.json` + `mcp.json`（可移植），以及 `.cursor-plugin/plugin.json`（Cursor Marketplace 元数据 / logo），用于 Remote MCP + OAuth。可通过 [cursor.directory](https://cursor.directory) 或 Cursor Marketplace 安装，首次连接时按提示登录。

本地测试时，请将插件文件复制到 `~/.cursor/plugins/local/search1api`（`plugin.json`、`.cursor-plugin/`、`mcp.json`、`assets/`）。不要从该目录外做 symlink——Cursor 会拒绝指向外部的符号链接。

也可手动配置：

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

作为 Antigravity 插件安装：`antigravity-plugin/` 里是插件清单、`mcp_config.json`（远程 MCP，OAuth 登录）、Search1API skill 和市场展示用的 README。可以直接从 GitHub 安装，然后在浏览器里登录即可：

```bash
agy plugin install https://github.com/superagents-lab/search1api-mcp/tree/main/antigravity-plugin
```

本地测试：在仓库目录里运行 `agy plugin validate --strict ./antigravity-plugin` 和 `agy plugin install ./antigravity-plugin`。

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

Agent Skill 已迁移至 [search1api-cli](https://github.com/superagents-lab/search1api-cli)。安装方式：

```bash
npm install -g search1api-cli
npx skills add superagents-lab/search1api-cli
```

## 本地模式（stdio）

如果你更倾向于在本地运行，请使用 Node.js 20 或更高版本；通过 npx 即可使用，无需克隆仓库：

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

如果要通过其他兼容 Search1API 的地址发送请求，例如安装了 Search1API 插件的 New API 网关，把 `SEARCH1API_API_URL` 设为该地址（例如 `https://your-gateway.example.com/search1api`），`SEARCH1API_KEY` 填该地址接受的密钥。

自行部署 HTTP 服务并使用反向代理时，请通过逗号分隔的
`MCP_ALLOWED_HOSTS` 环境变量添加会到达 Node.js 进程的内部主机名。
默认允许 `mcp.search1api.com` 和 localhost 地址。会发送 `Origin` 请求头的
浏览器客户端还需要通过逗号分隔的 `MCP_ALLOWED_ORIGINS` 添加可信来源的
主机名。服务端 MCP 客户端通常不会发送 `Origin`，因此不需要额外配置。

## 工具

### search
搜索网页。结果包含可引用的 `id`/`title`/`url` 结构。需要完整网页时，将结果 URL 传给 `crawl`。

| 参数 | 必需 | 默认值 | 说明 |
|------|------|--------|------|
| `query` | 是 | - | 搜索关键词 |
| `max_results` | 否 | 10 | 返回结果数量 |
| `search_service` | 否 | google | google、bing、bingcn、duckduckgo、yahoo、yandex、x、reddit、github、youtube、arxiv、wechat、bilibili、imdb、wikipedia、grokipedia |
| `page` | 否 | 1 | 结果页码（1-100）；仅 bing、bingcn、baidu、grokipedia 支持翻页 |
| `crawl_results` | 否 | 0 | 抓取完整内容的顶部结果数量；每个成功抓取的页面会在搜索请求基础 1 积分之外增加 1 积分 |
| `include_sites` | 否 | [] | 限定搜索的网站 |
| `exclude_sites` | 否 | [] | 排除的网站 |
| `time_range` | 否 | - | day、week、month、year |

引擎提供发布时间时，结果的 `metadata` 包含 `published_date`；`github` 结果另含 `kind`、`stars`、`language`、`num_comments`。

### news
搜索新闻。`hackernews` 结果链接到讨论帖，并在 `metadata` 中附带 `story_url`、`points`、`num_comments`。

| 参数 | 必需 | 默认值 | 说明 |
|------|------|--------|------|
| `query` | 是 | - | 搜索关键词 |
| `max_results` | 否 | 10 | 返回结果数量 |
| `search_service` | 否 | bing | google、bing、duckduckgo、yahoo、hackernews |
| `crawl_results` | 否 | 0 | 抓取完整内容的顶部结果数量；每个成功抓取的页面会在新闻请求基础 1 积分之外增加 1 积分 |
| `include_sites` | 否 | [] | 限定搜索的网站 |
| `exclude_sites` | 否 | [] | 排除的网站 |
| `time_range` | 否 | - | day、week、month、year |

### crawl
提取网页内容。

| 参数 | 必需 | 说明 |
|------|------|------|
| `url` | 是 | 目标 URL |
| `highlights` | 否 | 想从页面里找的内容。只返回回答它的原文段落（按页面顺序，放在 `highlights`，`text` 为拼接结果），不返回整页。返回时每页加 2 积分 |
| `summary` | 否 | 返回页面的简短总结（一句概述加最多 6 条要点），放在 `summary`（以及 `text`），不返回整页。返回时每页加 2 积分 |
| `summary_prompt` | 否 | 总结要关注什么、写成什么样；传了即视为开启 `summary` |
| `include_content` | 否 | 配合 `highlights` 或 `summary`，同时在 `text` 里返回整页内容 |

### sitemap
获取网站所有相关链接。

| 参数 | 必需 | 说明 |
|------|------|------|
| `url` | 是 | 目标 URL |

### trending
获取平台热门话题。

| 参数 | 必需 | 默认值 | 说明 |
|------|------|--------|------|
| `search_service` | 是 | - | github、hackernews、x |
| `max_results` | 否 | 10 | 返回数量 |
| `country` | 否 | - | 仅 x：两位国家代码，例如 US、JP、GB；不传为全球 |
| `woeid` | 否 | - | 仅 x：国家或城市的 Yahoo WOEID，优先于 `country` |

### ask
智能搜索：用自然语言描述需求，Search1API 会选择最多五个引擎和时间范围，过滤不相关的结果，按相关度返回最多 10 条可引用结果。结果还包含 `intent`（实际使用的关键词、引擎和时间范围）和 `errors`（其他引擎完成时失败的引擎）。每次成功请求消耗 5 积分；已知要用哪个引擎时请用 `search`。

| 参数 | 必需 | 说明 |
|------|------|------|
| `query` | 是 | 自然语言描述的需求，最多 500 字符 |

### maps
在 Google Maps 上查找本地商家和地点。每次返回一页最多 20 个地点，作为可引用结果：`title` 是地点名称，`url` 是 Google Maps 链接，`metadata` 中有数据时包含地址、电话、网站、类别、评分、评论数、坐标、营业时间、营业状态和价格区间。每页消耗 3 积分，不论包含多少地点。

| 参数 | 必需 | 默认值 | 说明 |
|------|------|--------|------|
| `query` | 是 | - | 要找什么，例如 "coffee shops" 或 "dentists in Austin" |
| `country` | 否 | us | 两位国家代码 |
| `language` | 否 | en | 结果语言，例如 en、de、zh-CN |
| `location` | 否 | - | `{ latitude, longitude, zoom? }`，围绕该点搜索；第 2 页起必填 |
| `page` | 否 | 1 | Google Maps 页码 1-6，每页单独调用 |
| `max_results` | 否 | 20 | 从该页返回的地点数（1-20）；返回更少不会降低价格 |

### query_dataset
从整理并交叉核实过的事实数据集里回答问题，而不是搜索公开网页。第一个数据集是 `gta6`，覆盖 GTA 6 玩法。每条事实都是可引用的结果：`title` 是事实本身，`url` 是最好的来源，`metadata` 里有相关度、可信度、几个独立来源印证、来源之间是否有分歧（附对立说法）和全部来源链接。`found` 为 false 表示数据集里没有答案。只有 `found` 为 true 时扣 1 积分。

| 参数 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `dataset` | 是 | - | 要查询的数据集：`gta6` |
| `query` | 是 | - | 自然语言问题，最多 500 字符；非英文问题会先翻译再匹配 |
| `max_results` | 否 | 5 | 返回的事实条数（1-10） |

### deepcrawl
一次任务读取同一网站的多个页面，例如整个文档栏目。通过站点地图找到网站的 URL，保留符合路径规则的部分，最多返回 `max_pages` 个页面，作为可引用结果：`title`、`url`，`text` 为页面的 Markdown 内容。结果还包含 `stats`（发现、匹配、因上限略过、成功抓取、失败的数量）、`failed`（无法读取的 URL 及原因）、API 返回的 `message`，以及 `result_url`（包含全部页面完整内容的 JSON 文件）。每个启动的任务消耗 20 积分，不论读取多少页面。

工具最多等待约 45 秒。如果抓取仍在进行，会返回 `status: "running"` 和 `task_id`；用该 `task_id` 再次调用 `deepcrawl` 即可取回页面，这次调用免费，也不会启动新的抓取。每页文本最多返回 8,000 字符、总计最多 80,000 字符；被截断的页面带有 `metadata.truncated: true`，完整文本见 `result_url`。

| 参数 | 必需 | 默认值 | 说明 |
|------|------|--------|------|
| `url` | 是（提供 `task_id` 时不需要） | - | 要抓取的网站或栏目，例如 `https://example.com/docs/` |
| `max_pages` | 否 | 10 | 最多读取的页面数（1-50），按发现顺序在路径规则之后计算；页数多少不影响价格 |
| `include_paths` | 否 | - | 最多 20 条 URL 路径规则，只读取匹配的页面。不含 `*` 时按路径段前缀匹配（`/docs` 匹配 `/docs/api`，不匹配 `/docsearch`）；含 `*` 时须匹配整个路径，`*` 也匹配 `/` |
| `exclude_paths` | 否 | - | 最多 20 条要跳过的路径规则，语法相同；排除优先 |
| `type` | 否 | sitemap | `sitemap` 使用网站的站点地图，没有站点地图时使用起始页上的链接；`all` 使用从起始 URL 发现的所有链接 |
| `task_id` | 否 | - | 仍在运行的抓取任务的 `task_id`；只查询状态，其他参数会被忽略 |

### screenshot
给公开网页截图，或把 X（Twitter）帖子链接生成干净的推文图片。网页在真实浏览器中截取：默认截首屏，`full_page` 截整页，`selector` 截单个元素。`x.com` 或 `twitter.com` 的 `/status/` 链接会生成推文卡片，包含作者、正文、图片或视频封面、引用帖子和互动数，可选背景。工具直接返回图片，`structuredContent` 中带 `url`、`kind`（`page` 或 `x_post`）、`content_type`、`bytes` 和 `request_id`。每张图片 2 积分。

| 参数 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `url` | 是 | - | 要截图的网页，或 X 帖子链接 |
| `full_page` | 否 | false | 截取整个可滚动页面（仅网页） |
| `selector` | 否 | - | 只截取该 CSS 选择器对应的元素（仅网页，不能与 `full_page` 同用） |
| `width` / `height` | 否 | 1440 / 900 | 浏览器窗口尺寸（仅网页） |
| `color_scheme` | 否 | light | `light` 或 `dark`：网页的配色，或推文卡片的主题 |
| `format` | 否 | webp | `webp`、`jpeg` 或 `png` |
| `background` | 否 | none | 推文卡片背景：`none`、`light`、`dark`、`sunset`、`ocean`、`forest`、`candy`（仅 X 帖子） |
| `show_metrics` | 否 | true | 推文卡片是否显示回复、转发、点赞和浏览数（仅 X 帖子） |

### social
从社交媒体平台获取结构化数据：X、Instagram、Facebook、TikTok、YouTube 和 Reddit。选择 `platform` 和该平台的一个端点，并传入该端点需要的参数。工具返回 API 的 JSON：`success`、`platform`、`endpoint`、`data`（单个对象放在对应的键下，例如 `profile`、`post`、`video`；列表放在 `items`）、列表端点的 `pagination`（`next_cursor`、`has_more`）、`credits_used` 和 `request_id`。字段为 snake_case，数量为整数，`created_at` 为 ISO 8601 UTC 时间，未知字段不返回。每次调用 1 积分，`instagram` 的任何调用 3 积分；出错或列表为空时不扣积分。

| 参数 | 必需 | 说明 |
|------|------|------|
| `platform` | 是 | x、instagram、facebook、tiktok、youtube、reddit |
| `endpoint` | 是 | 下表中该平台的一个端点 |
| `handle` | 否 | 账号或用户名，带不带 @ 都可以；facebook 为主页用户名。用于 tiktok `video` 时是作者用户名，只和 `id` 一起使用 |
| `url` | 否 | 主页、帖子、视频、频道、subreddit 或讨论串的公开链接；需要完整链接，不支持短链接 |
| `id` | 否 | 对象在平台上的 id：X 帖子 id、Instagram 短代码、Facebook 主页的数字 id、TikTok 视频 id、YouTube 视频或频道 id |
| `query` | 否 | 搜索关键词，用于搜索端点 |
| `cursor` | 否 | 上一页的 `pagination.next_cursor`，用于取下一页。在 youtube `video/comments` 中传入某条评论的 `replies_cursor` 可列出它的回复 |
| `sort` | 否 | 排序方式。x `search`：`latest`（默认）、`top`。reddit `search`：`relevance`（默认）、`hot`、`top`、`new`、`comments`。reddit `subreddit`：`hot`（默认）、`new`、`top`、`rising`。reddit `post/comments`：`best`（默认）、`top`、`new`、`controversial`、`old`、`qa` |
| `time` | 否 | 时间范围。youtube `search`：`day`、`week`、`month`、`year`。reddit `search` 和 `subreddit`：`hour`、`day`、`week`、`month`、`year`、`all`，配合 `sort` 为 `top` 使用 |
| `language` | 否 | 字幕语言代码，例如 en（默认），用于 youtube `video/transcript` |
| `name` | 否 | subreddit 名称，带不带 `r/` 都可以，用于 reddit `subreddit` |

每个端点需要“必需参数”一列中的任意一个参数。请求某个平台没有的端点时，工具会直接返回错误并列出该平台的端点，不会调用 API。

| 平台 | 端点 | 必需参数 | 可选参数 |
|------|------|----------|----------|
| `x` | `search` | `query` | `sort`、`cursor` |
| `x` | `profile` | `handle` 或 `url` | - |
| `x` | `user/posts` | `handle` 或 `url` | `cursor` |
| `x` | `post` | `url` 或 `id` | - |
| `x` | `post/replies` | `url` 或 `id` | `cursor` |
| `x` | `post/thread` | `url` 或 `id` | - |
| `x` | `trends` | - | `country`、`woeid` |
| `instagram` | `search` | `query` | - |
| `instagram` | `reels/search` | `query` | `cursor` |
| `instagram` | `profile` | `handle` 或 `url` | - |
| `instagram` | `user/posts` | `handle` 或 `url` | `cursor` |
| `instagram` | `post` | `url` 或 `id` | - |
| `instagram` | `post/comments` | `url` 或 `id` | - |
| `facebook` | `profile` | `url` 或 `id` 或 `handle` | - |
| `facebook` | `profile/posts` | `url` 或 `id` 或 `handle` | `cursor` |
| `tiktok` | `profile` | `handle` 或 `url` | - |
| `tiktok` | `video` | `url` 或 `id` | `handle` |
| `youtube` | `search` | `query` | `time` |
| `youtube` | `channel` | `handle` 或 `url` 或 `id` | - |
| `youtube` | `video` | `url` 或 `id` | - |
| `youtube` | `video/transcript` | `url` 或 `id` | `language` |
| `youtube` | `video/comments` | `url` 或 `id` | `cursor` |
| `reddit` | `search` | `query` | `sort`、`time`、`cursor` |
| `reddit` | `subreddit` | `name` 或 `url` | `sort`、`time`、`cursor` |
| `reddit` | `post` | `url` | - |
| `reddit` | `post/comments` | `url` | `sort`、`cursor` |

### ecommerce
从电商网站获取结构化商品数据：Amazon、Walmart、eBay、Etsy、Flipkart、Myntra、Google Shopping 和 Wayfair。选择 `platform` 和该平台的一个端点，并传入该端点需要的参数。工具返回 API 的 JSON：`success`、`platform`、`endpoint`、`data`（单个商品放在 `product`；搜索结果、报价、评论等列表放在 `items`）、列表端点的 `pagination`（`next_cursor`、`has_more`）、`credits_used` 和 `request_id`。商品在网站提供时包含标题、品牌、价格（`amount`、`currency`、`raw`）、评分、评论数、图片、库存状态、卖家、卖点和规格选项。每次调用 1 积分，`google_shopping` 搜索 2 积分；出错或列表为空时不扣积分。

| 参数 | 必需 | 默认值 | 说明 |
|------|------|--------|------|
| `platform` | 是 | - | amazon、walmart、ebay、etsy、flipkart、myntra、google_shopping、wayfair |
| `endpoint` | 是 | - | 下表中该平台的一个端点 |
| `url` | 否 | - | 商品页面的公开链接；对列出 `url` 的搜索端点，是该网站的搜索结果页链接；对 `bestsellers`，是 Amazon 榜单页链接。需要完整链接，不支持短链接 |
| `id` | 否 | - | 商品在网站上的 id：Amazon ASIN、Walmart 或 eBay 商品编号、Etsy listing id |
| `query` | 否 | - | 搜索关键词；用于 `search/suggestions` 时是要补全的文本 |
| `country` | 否 | us，或 `url` 所在的站点 | 两位国家代码。amazon 站点：us、gb、ca、de、fr、it、es、nl、be、se、pl、tr、jp、in、au、mx、br、ae、sa、eg。ebay 站点：us、uk、de、fr、it、es、au、ca、ie、at、ch、nl、be、pl、hk、sg、my、ph。google_shopping：购物者所在国家 |
| `language` | 否 | - | 结果的语言代码，例如 en 或 de，用于 google_shopping `search` |
| `page` | 否 | 1 | 结果页码，每页单独调用。结果中的 `pagination.next_cursor` 就是下一页的页码 |
| `sort` | 否 | relevance | 排序方式。amazon `search`：`relevance`、`price_asc`、`price_desc`、`rating`、`newest`、`best_sellers`。walmart `product/reviews`：`relevance`、`newest` |
| `category` | 否 | - | 要查看榜单的类目，用于 amazon `bestsellers`：部门 id（如 `electronics`）、类目节点 id，或 `部门/节点`（如 `electronics/172541`） |
| `type` | 否 | bestsellers | 榜单类型，用于 amazon `bestsellers`：`bestsellers`、`new_releases`、`movers_and_shakers`、`most_wished_for`、`most_gifted` |

| 平台 | 端点 | 必需参数 | 可选参数 |
|------|------|----------|----------|
| `amazon` | `search` | `query` | `country`、`page`、`sort` |
| `amazon` | `search/suggestions` | `query` | - |
| `amazon` | `product` | `url` 或 `id` | `country` |
| `amazon` | `product/offers` | `url` 或 `id` | `country` |
| `amazon` | `bestsellers` | `category` 或 `url` | `country`、`type`、`page` |
| `walmart` | `search` | `query` 或 `url` | `page` |
| `walmart` | `product` | `url` 或 `id` | - |
| `walmart` | `product/reviews` | `url` 或 `id` | `page`、`sort` |
| `ebay` | `search` | `query` 或 `url` | `page`、`country` |
| `ebay` | `product` | `url` 或 `id` | `country` |
| `etsy` | `search` | `query` | `page` |
| `etsy` | `product` | `url` 或 `id` | - |
| `flipkart` | `search` | `query` 或 `url` | `page` |
| `flipkart` | `product` | `url` | - |
| `myntra` | `search` | `query` 或 `url` | - |
| `myntra` | `product` | `url` | - |
| `google_shopping` | `search` | `query` | `country`、`language`、`page` |
| `wayfair` | `product` | `url` | - |

### send_feedback
向 Search1API 团队反馈问题：结果错误、为空或不完整，无法解决的报错，文档与实际行为不符，或缺少的能力。免费，不消耗积分。服务端有 Search1API 凭证时，反馈会关联到对应账号并附上账号邮箱，方便团队跟进。请勿包含凭证或隐私数据。

| 参数 | 必需 | 说明 |
|------|------|------|
| `message` | 是 | 出了什么问题或缺少什么，最多 4000 字符 |
| `outcome` | 是 | 任务结果：`blocked`（没能完成）、`worked_around`（换了办法完成）、`friction`（重试或猜测后才完成） |
| `intent` | 否 | 当时想完成的任务 |
| `expected` | 否 | 预期的结果 |
| `actual` | 否 | 实际发生了什么：按顺序列出调用和报错文本 |
| `tool` | 否 | 出问题的工具名 |
| `category` | 否 | bug、feature_request、docs、other |
| `suggestion` | 否 | 怎样会更有帮助 |
| `request_id` | 否 | 出问题那次调用的请求 ID |
| `model` | 否 | 你的模型名称 |

## 版本历史

- v0.11.0: 新增 `deepcrawl` 工具，一次任务读取同一网站最多 50 个页面（每个任务 20 积分，查询运行中的任务免费）
- v0.17.0: 新增 `screenshot` 工具，给网页截图，或把 X 帖子链接生成推文卡片图片（每张 2 积分）
- v0.13.0: 新增 `query_dataset` 工具，从核实过的事实数据集回答问题，首个数据集为 GTA 6 玩法（有答案时每次 1 积分）
- v0.10.0: 新增 `maps` 工具，搜索 Google Maps 地点（每页最多 20 个地点，3 积分）
- v0.7.0: 新增智能搜索工具 `ask`。`search` 新增 `bingcn`、`yandex`、`grokipedia` 引擎和 `page` 参数；`search` 与 `news` 支持 `time_range: "week"`，并在结果 `metadata` 中透传 `published_date` 以及 GitHub、Hacker News 字段

- v0.6.1: Bug fix — MCP 发现类方法（`initialize`、`tools/list`、`resources/*`、`prompts/list`、`server/discover`）重新要求凭证。匿名开放会让"能列出工具即视为已登录"的客户端显示已连接却无法触发 OAuth；现在所有未认证请求一律返回 401 挑战，恢复连接时的 OAuth 登录流程。目录侧可见性不受影响，仍由静态 server card 与 registry 元数据提供
- v0.6.0: MCP 发现类方法（`initialize`、`tools/list`、`resources/*`、`prompts/list`、`server/discover`）无需凭证即可访问，客户端与目录站点可在登录前枚举工具；工具调用仍需 OAuth 或 API 密钥。stdio 模式在未设置 `SEARCH1API_KEY` 时也能启动并返回工具元数据，仅在调用工具时拒绝。畸形请求改为返回 JSON-RPC 而非 HTML 错误页
- v0.5.4: OAuth 签发方切换到 `clerk.s1.dev`，可通过 `OAUTH_AUTHORIZATION_SERVER` 配置；在 `/.well-known/mcp/server-card.json` 发布 MCP server card；OAuth 发现文档增加缓存头
- v0.5.3: OAuth 资源与工具 metadata 不再要求 OIDC 会话 scope；添加 Smithery 与 Glama 平台 badge
- v0.5.2: MCP `Origin` 校验提前到请求解析和认证之前执行；自行托管的 HTTP 部署可通过 `MCP_ALLOWED_ORIGINS` 配置信任的浏览器来源
- v0.5.1: 同步文档、LobeHub manifest 与 MCP Registry 元数据；传输域名提供 `robots.txt`
- v0.5.0: 支持 MCP 2026-07-28 与自动协议协商；通过无状态回退兼容 2025 版本 HTTP 客户端；改为请求级认证
- v0.4.0: 结构化输出 schema、OAuth 安全声明、只读安全注解和官方 MCP Registry 元数据
- v0.3.1: Remote MCP 支持 OAuth 2.1；移除已下线的 reasoning 工具
- v0.3.0: 新增 Remote MCP 支持（Streamable HTTP），per-session API 密钥认证
- v0.2.0: LibreChat 集成的 `.env` 回退支持
- v0.1.8: X (Twitter)、Reddit 搜索服务
- v0.1.7: GitHub、Hacker News 热榜工具
- v0.1.6: Wikipedia 搜索服务
- v0.1.5: 新增搜索参数及搜索服务（arxiv、wechat、bilibili、imdb）
- v0.1.3: 新闻搜索
- v0.1.2: 站点地图
- v0.1.1: 网页爬取
- v0.1.0: 首次发布

## 许可证

MIT

## UI 与第三方署名

`render_results` 的 MCP Apps 视图把已有来源展示为带标题和域名的卡片。所有客户端同时收到完整文本和结构化结果列表。视图改编自 Swami Malode 的 [Rare UI](https://rareui.com) 组件，其 MIT + Commons Clause + Attribution 许可完整保留在 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

UI 配置、沙箱来源与发布检查：[MCP Apps UI](docs/mcp-ui.md)。
