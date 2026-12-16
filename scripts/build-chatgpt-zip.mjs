// Builds the ZIP uploaded to the OpenAI plugin portal from codex-plugin/.
// See chatgpt-plugin/README.md.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const CHATGPT_APP_NAME = "app-6a71bcb8fcd4819189b81bf08f14b2a5";
const root = fileURLToPath(new URL("../", import.meta.url));

export function chatgptManifest(manifest, releaseNotes) {
  return {
    ...manifest,
    name: CHATGPT_APP_NAME,
    extensions: {
      ...manifest.extensions,
      "com.openai": { publication: { release_notes: releaseNotes } },
    },
  };
}

export function buildChatgptZip() {
  const manifestPath = ".codex-plugin/plugin.json";
  const manifest = JSON.parse(readFileSync(join(root, "codex-plugin", manifestPath), "utf8"));
  const notes = readFileSync(join(root, "chatgpt-plugin/release-notes.txt"), "utf8").trim();
  if (!notes) throw new Error("chatgpt-plugin/release-notes.txt is empty");

  const stage = mkdtempSync(join(tmpdir(), "chatgpt-plugin-"));
  try {
    cpSync(join(root, "codex-plugin"), stage, { recursive: true });
    writeFileSync(join(stage, manifestPath), JSON.stringify(chatgptManifest(manifest, notes), null, 2) + "\n");
    mkdirSync(join(root, "dist"), { recursive: true });
    const out = join(root, "dist", `search1api-chatgpt-plugin-${manifest.version}.zip`);
    rmSync(out, { force: true });
    execFileSync("zip", ["-qrX", out, "."], { cwd: stage });
    return out;
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

if (import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  console.log(buildChatgptZip());
}
