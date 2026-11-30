// The Search1API skill has one source, skills/search1api/SKILL.md, which the
// MCP server also serves over the Skills extension (skill://search1api/SKILL.md).
// Each plugin ships a copy whose only differences are the lines that name the
// client: how it connects, how it prefixes tool names, where to sign in again.
// This writes those copies; `--check` only reports drift and exits non-zero.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const root = new URL("../", import.meta.url);
export const SKILL_SOURCE = "skills/search1api/SKILL.md";

const INTRO = "Multi-engine web research through the Search1API MCP server.";
const PREFIX =
  "(for example `search1api:search` or `mcp__search1api__search`); the final names are:";
const CONNECT = `If none of these tools are available, Search1API is not connected yet. Ask
the user to connect the Search1API MCP server in their client (remote URL
\`https://mcp.search1api.com/mcp\`) and sign in with their Search1API account.
New accounts can register at https://s1.dev.`;
const RECONNECT = `- **Authentication required or expired** → ask the user to reconnect
  Search1API in their client's MCP or connector settings and sign in again.`;

export const PLUGIN_SKILLS = [
  {
    path: "claude-plugin/skills/search1api/SKILL.md",
    replace: [
      [INTRO, "Multi-engine web research through the Search1API connector bundled with this plugin."],
      [PREFIX, "(for example `search1api:search`); the final names are:"],
      [CONNECT, `If none of these tools are available, Search1API is not connected yet. Ask
the user to open this plugin's **Connectors** tab (in Claude Code, \`/mcp\`),
connect Search1API, and sign in with their Search1API account. New accounts
can register at https://s1.dev.`],
      [RECONNECT, `- **Authentication required or expired** → ask the user to reconnect
  Search1API from the plugin's **Connectors** tab (in Claude Code, \`/mcp\`).`],
    ],
  },
  {
    path: "codex-plugin/skills/search1api/SKILL.md",
    replace: [
      [INTRO, "Multi-engine web research through the Search1API MCP server bundled with this plugin."],
      [PREFIX, "(for example `mcp__search1api__search`); the final names are:"],
      [CONNECT, `If none of these tools are available, Search1API is not connected yet. Ask
the user to sign in to Search1API from this plugin (in Codex, \`/mcp\` shows
whether the server is connected) with their Search1API account. New accounts
can register at https://s1.dev.`],
      [RECONNECT, `- **Authentication required or expired** → ask the user to sign in to
  Search1API again from this plugin.`],
    ],
  },
  {
    path: "antigravity-plugin/skills/search1api/SKILL.md",
    replace: [
      [INTRO, "Multi-engine web research through the Search1API MCP server bundled with this plugin."],
      [PREFIX, "(Antigravity namespaces them under the plugin's MCP server); the final names are:"],
      [CONNECT, `If none of these tools are available, Search1API is not connected yet. Ask
the user to enable the Search1API plugin in Antigravity (**Customizations** >
**Installed**, or \`/plugin\` in the CLI) and sign in with their Search1API
account when the browser opens. New accounts
can register at https://s1.dev.`],
      [RECONNECT, `- **Authentication required or expired** → ask the user to sign in to
  Search1API again from the plugin's MCP tab in Antigravity.`],
    ],
  },
];

export function renderPluginSkill(source, plugin) {
  let text = source;
  for (const [from, to] of plugin.replace) {
    if (!text.includes(from)) {
      throw new Error(`${SKILL_SOURCE} no longer contains: ${from.split("\n")[0]}`);
    }
    text = text.replace(from, to);
  }
  return text;
}

export function syncSkills({ check = false } = {}) {
  const source = readFileSync(new URL(SKILL_SOURCE, root), "utf8");
  const drift = [];
  for (const plugin of PLUGIN_SKILLS) {
    const url = new URL(plugin.path, root);
    const want = renderPluginSkill(source, plugin);
    if (readFileSync(url, "utf8") === want) continue;
    drift.push(plugin.path);
    if (!check) writeFileSync(url, want);
  }
  return drift;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes("--check");
  const drift = syncSkills({ check });
  if (check && drift.length) {
    console.error(`Out of date with ${SKILL_SOURCE}: ${drift.join(", ")}. Run npm run sync:skills.`);
    process.exit(1);
  }
  for (const path of drift) console.log(`updated ${path}`);
}
