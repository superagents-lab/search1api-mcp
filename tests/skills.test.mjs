import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import { syncSkills } from "../scripts/sync-skills.mjs";

const { createMcpServer, unauthenticatedCredential } = await import("../build/server.js");

const SOURCE = readFileSync(new URL("../skills/search1api/SKILL.md", import.meta.url), "utf8");
const FIND_CUSTOMERS = readFileSync(new URL("../skills/find-customers/SKILL.md", import.meta.url), "utf8");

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
  assert.deepEqual(
    list.skills.map((skill) => skill.uri).sort(),
    ["skill://find-customers/SKILL.md", "skill://search1api/SKILL.md"]
  );
  const skill = list.skills.find((entry) => entry.frontmatter.name === "search1api");
  assert.equal(skill.uri, "skill://search1api/SKILL.md");
  assert.match(skill.frontmatter.description, /Search1API/);

  const read = await client.readResource({ uri: skill.uri });
  assert.equal(read.contents[0].text, SOURCE);
});

test("serves the find-customers skill over the Skills extension", async (context) => {
  const client = await connect(context);
  const list = await client.request(
    { method: "skills/list", params: {} },
    z.object({ skills: z.array(z.any()) }).loose()
  );
  const skill = list.skills.find((entry) => entry.frontmatter.name === "find-customers");
  assert.ok(skill, JSON.stringify(list.skills));
  assert.equal(skill.uri, "skill://find-customers/SKILL.md");
  assert.match(skill.frontmatter.description, /Reddit and X/);

  const read = await client.readResource({ uri: skill.uri });
  assert.equal(read.contents[0].text, FIND_CUSTOMERS);
});

test("the served skills name no single client", () => {
  for (const text of [SOURCE, FIND_CUSTOMERS]) {
    assert.doesNotMatch(text, /this plugin|Connectors\*\* tab|Antigravity|Codex/);
    assert.doesNotMatch(text, /\bs1 (login|balance|search)\b/);
  }
});

test("plugin skills are generated from the served skill", () => {
  assert.deepEqual(syncSkills({ check: true }), []);
});
