import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import { syncSkills } from "../scripts/sync-skills.mjs";

const { createMcpServer, unauthenticatedCredential } = await import("../build/server.js");

const SOURCE = readFileSync(new URL("../skills/search1api/SKILL.md", import.meta.url), "utf8");

async function connect(context) {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const serverHandle = serveStdio(
    () => createMcpServer(unauthenticatedCredential("SEARCH1API_KEY is not set.")),
    { transport: serverTransport }
  );
  const client = new Client(
    { name: "search1api-skills-test", version: "1.0.0" },
    {
      versionNegotiation: { mode: { pin: "2026-07-28" } },
      capabilities: { extensions: { "io.modelcontextprotocol/skills": {} } },
    }
  );
  context.after(async () => {
    await client.close();
    await serverHandle.close();
  });
  await client.connect(clientTransport);
  return client;
}

test("serves the Search1API skill over the Skills extension", async (context) => {
  const client = await connect(context);

  assert.ok(
    client.getServerCapabilities()?.extensions?.["io.modelcontextprotocol/skills"],
    JSON.stringify(client.getServerCapabilities())
  );
  const list = await client.request(
    { method: "skills/list", params: {} },
    z.object({ skills: z.array(z.any()) }).loose()
  );
  assert.equal(list.skills.length, 1);
  const [skill] = list.skills;
  assert.equal(skill.uri, "skill://search1api/SKILL.md");
  assert.equal(skill.frontmatter.name, "search1api");
  assert.match(skill.frontmatter.description, /Search1API/);

  const read = await client.readResource({ uri: skill.uri });
  assert.equal(read.contents[0].text, SOURCE);
});

test("the served skill names no single client", () => {
  assert.doesNotMatch(SOURCE, /this plugin|Connectors\*\* tab|Antigravity|Codex/);
  assert.doesNotMatch(SOURCE, /\bs1 (login|balance|search)\b/);
});

test("plugin skills are generated from the served skill", () => {
  assert.deepEqual(syncSkills({ check: true }), []);
});
