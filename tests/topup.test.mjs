import assert from "node:assert/strict";
import test from "node:test";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { serveStdio } from "@modelcontextprotocol/server/stdio";

process.env.SEARCH1API_KEY = "test-key";

const { createMcpServer } = await import("../build/server.js");
const { MCP_TOPUP_URL, TOPUP_INPUT_KEY } = await import("../build/topup.js");

const SHORTFALL = {
  error: "Payment Required",
  message:
    "Insufficient credits. Required: 1, Available: 0. Top up from $5 at https://s1.dev/pricing?utm_source=api_402#pay-as-you-go",
  ok: false,
  top_up_url: "https://s1.dev/pricing?utm_source=api_402#pay-as-you-go",
};

const RESULTS = {
  results: [{ title: "Example", link: "https://example.com/", snippet: "hit" }],
};

/**
 * Calls search through a stdio pair. `responses` are the gateway answers in
 * order; `elicit` answers the client side of an elicitation (or is absent when
 * the client does not declare URL elicitation).
 */
async function callSearch(context, { responses, elicit, legacy = false }) {
  const apiCalls = [];
  context.mock.method(globalThis, "fetch", async (url) => {
    apiCalls.push(String(url));
    const next = responses[Math.min(apiCalls.length - 1, responses.length - 1)];
    return Response.json(next.body, { status: next.status });
  });
  const elicitations = [];
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const serverHandle = serveStdio(() => createMcpServer("test-key"), {
    transport: serverTransport,
  });
  const client = new Client(
    { name: "search1api-topup-test", version: "1.0.0" },
    {
      versionNegotiation: { mode: legacy ? "legacy" : { pin: "2026-07-28" } },
      capabilities: elicit ? { elicitation: { url: {} } } : {},
    }
  );
  if (elicit) {
    client.setRequestHandler("elicitation/create", async (request) => {
      elicitations.push(request.params);
      return elicit();
    });
  }
  context.after(async () => {
    await client.close();
    await serverHandle.close();
  });
  await client.connect(clientTransport);
  const result = await client.callTool({
    name: "search",
    arguments: { query: "hello" },
  });
  return { result, apiCalls, elicitations };
}

test("asks a URL-elicitation client to top up, then retries the call", async (context) => {
  const { result, apiCalls, elicitations } = await callSearch(context, {
    responses: [
      { status: 402, body: SHORTFALL },
      { status: 200, body: RESULTS },
    ],
    elicit: () => ({ action: "accept" }),
  });

  assert.equal(elicitations.length, 1);
  assert.equal(elicitations[0].mode, "url");
  assert.equal(elicitations[0].url, MCP_TOPUP_URL);
  assert.match(elicitations[0].message, /out of credits/);
  assert.equal(apiCalls.length, 2);
  assert.equal(result.isError, undefined, JSON.stringify(result));
  assert.equal(result.structuredContent.results[0].url, "https://example.com/");
});

test("asks once: a call still short after the top-up returns the error", async (context) => {
  const { result, apiCalls, elicitations } = await callSearch(context, {
    responses: [{ status: 402, body: SHORTFALL }],
    elicit: () => ({ action: "accept" }),
  });

  assert.equal(elicitations.length, 1);
  assert.equal(apiCalls.length, 2);
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /Top up from \$5/);
  assert.match(result.content[0].text, /Share the top-up link with the user/);
});

test("a declined top-up returns the shortfall error", async (context) => {
  const { result, elicitations } = await callSearch(context, {
    responses: [{ status: 402, body: SHORTFALL }],
    elicit: () => ({ action: "decline" }),
  });

  assert.equal(elicitations.length, 1);
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /Insufficient credits/);
});

test("clients without URL elicitation get the shortfall text and link", async (context) => {
  const { result, apiCalls } = await callSearch(context, {
    responses: [{ status: 402, body: SHORTFALL }],
  });

  assert.equal(apiCalls.length, 1);
  assert.equal(result.isError, true);
  assert.match(
    result.content[0].text,
    /Insufficient credits\. Required: 1, Available: 0\. Top up from \$5 at https:\/\/s1\.dev\/pricing/
  );
  assert.match(result.content[0].text, /this needs their action/);
});

test("a 402 that is not a credit shortfall does not start a top-up", async (context) => {
  const { result, elicitations } = await callSearch(context, {
    responses: [{ status: 402, body: { error: "Payment Required" } }],
    elicit: () => ({ action: "accept" }),
  });

  assert.equal(elicitations.length, 0);
  assert.equal(result.isError, true);
  assert.doesNotMatch(result.content[0].text, /Share the top-up link/);
});

test("the top-up input key is stable", () => {
  assert.equal(TOPUP_INPUT_KEY, "search1api_topup");
});

test("2025-era connections get the shortfall text instead of a top-up request", async (context) => {
  const { result, elicitations } = await callSearch(context, {
    responses: [{ status: 402, body: SHORTFALL }],
    elicit: () => ({ action: "accept" }),
    legacy: true,
  });

  assert.equal(elicitations.length, 0);
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /Top up from \$5/);
});
