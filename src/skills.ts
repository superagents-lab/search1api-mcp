import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadSkills } from "@modelcontextprotocol/server/ext/skills/node";

/**
 * The Search1API skill served over the MCP Skills extension
 * (`io.modelcontextprotocol/skills`) as `skill://search1api/SKILL.md`, so
 * clients that load skills from servers (Claude, Claude Code) learn how to use
 * the tools without installing a plugin. The same file is the source of the
 * plugin copies (`npm run sync:skills`). One catalog serves every server
 * instance; it is loaded once at startup. A build without the skills folder
 * beside it (a partial copy) serves no skills rather than failing to start.
 */
export const SKILLS_ROOT = fileURLToPath(new URL("../skills", import.meta.url));

export const SKILLS = existsSync(SKILLS_ROOT)
  ? await loadSkills(SKILLS_ROOT, {
      strict: true,
      // The skill changes only with a release, and every user gets the same one.
      cacheHint: { ttlMs: 3_600_000, cacheScope: "public" },
    })
  : undefined;
