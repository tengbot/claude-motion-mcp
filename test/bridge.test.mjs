import assert from "node:assert/strict";
import http from "node:http";
import { PassThrough } from "node:stream";
import test from "node:test";
import {
  forwardJsonRpc,
  normalizeEndpoint,
  parseSseEvents,
  runHealthCheck,
  startStdioBridge,
} from "../src/bridge.mjs";

test("normalizeEndpoint validates http/https URLs", () => {
  assert.equal(normalizeEndpoint("https://mcp.nene.video/mcp"), "https://mcp.nene.video/mcp");
  assert.throws(() => normalizeEndpoint("ftp://mcp.nene.video/mcp"));
  assert.throws(() => normalizeEndpoint("not-a-url"));
});

test("parseSseEvents extracts JSON-RPC messages from SSE stream", () => {
  const sse = [
    ": keepalive",
    "event: message",
    'data: {"jsonrpc":"2.0","id":1,"result":{"ok":true}}',
    "",
    "data: [DONE]",
    "",
    'data: {"jsonrpc":"2.0","id":2,"result":{"count":5}}',
    "",
  ].join("\n");
  const parsed = parseSseEvents(sse);
  assert.equal(parsed.length, 2);
  assert.deepEqual(parsed[0].result, { ok: true });
  assert.deepEqual(parsed[1].result, { count: 5 });
});

test("stdio bridge forwards JSON, SSE, 202 notifications, and preserves Mcp-Session-Id", async () => {
  const seenSessions = [];
  let deleteCalled = false;

  const server = http.createServer((req, res) => {
    if (req.method === "DELETE") {
      deleteCalled = req.headers["mcp-session-id"] === "sess-123";
      res.writeHead(204).end();
      return;
    }

    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      seenSessions.push(req.headers["mcp-session-id"] || null);
      const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));

      if (body.method === "initialize") {
        res.writeHead(200, {
          "Content-Type": "application/json",
          "Mcp-Session-Id": "sess-123",
        });
        res.end(
          JSON.stringify({
            jsonrpc: "2.0",
            id: body.id,
            result: {
              protocolVersion: "2025-03-26",
              capabilities: { tools: {} },
              serverInfo: { name: "mock-nene-mcp", version: "1.3.0" },
            },
          })
        );
        return;
      }

      if (body.method === "notifications/initialized") {
        res.writeHead(202).end();
        return;
      }

      if (body.method === "tools/list") {
        res.writeHead(200, { "Content-Type": "text/event-stream" });
        res.end(
          'data: {"jsonrpc":"2.0","id":2,"result":{"tools":[{"name":"generate_motion_snippet"}]}}\n\n'
        );
        return;
      }

      res.writeHead(500, { "Content-Type": "text/plain" }).end("boom");
    });
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const endpoint = `http://127.0.0.1:${port}/mcp`;

  try {
    const input = new PassThrough();
    const output = new PassThrough();
    const errOut = new PassThrough();
    const outChunks = [];
    output.on("data", (c) => outChunks.push(c.toString("utf8")));

    const bridge = startStdioBridge({ endpoint, input, output, errorOutput: errOut });
    input.write('{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}\n');
    await new Promise((r) => setTimeout(r, 60));
    input.write('{"jsonrpc":"2.0","method":"notifications/initialized","params":{}}\n');
    await new Promise((r) => setTimeout(r, 40));
    input.write('{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}\n');
    await new Promise((r) => setTimeout(r, 40));
    input.write('{"jsonrpc":"2.0","id":3,"method":"unknown/fail","params":{}}\n');
    input.end();

    await bridge.done;

    const lines = outChunks
      .join("")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));

    assert.equal(lines.length, 3);
    assert.equal(lines[0].result.serverInfo.name, "mock-nene-mcp");
    assert.equal(lines[1].result.tools[0].name, "generate_motion_snippet");
    assert.equal(lines[2].error.code, -32000);
    assert.deepEqual(seenSessions.slice(0, 3), [null, "sess-123", "sess-123"]);
    assert.equal(deleteCalled, true);

    const check = await runHealthCheck({ endpoint });
    assert.equal(check.ok, true);
    assert.equal(check.toolCount, 1);
    assert.deepEqual(check.tools, ["generate_motion_snippet"]);
  } finally {
    server.close();
  }
});

test("forwardJsonRpc handles network failure cleanly with JSON-RPC error", async () => {
  const res = await forwardJsonRpc(
    { jsonrpc: "2.0", id: 9, method: "ping" },
    {
      endpoint: "https://mcp.nene.video/mcp",
      fetchImpl: async () => {
        throw new Error("socket hang up");
      },
    }
  );
  assert.equal(res.length, 1);
  assert.equal(res[0].id, 9);
  assert.equal(res[0].error.code, -32603);
  assert.match(res[0].error.message, /socket hang up/);
});
