import readline from "node:readline";

export const DEFAULT_ENDPOINT = "https://mcp.nene.video/mcp";
export const PACKAGE_NAME = "@nene-video/claude-motion-mcp";
export const PACKAGE_VERSION = "1.0.0";
export const DEFAULT_PROTOCOL_VERSION = "2025-03-26";
export const DEFAULT_TIMEOUT_MS = 30_000;

export function normalizeEndpoint(raw = DEFAULT_ENDPOINT) {
  const value = String(raw || DEFAULT_ENDPOINT).trim();
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`Invalid MCP endpoint URL: ${value}`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`MCP endpoint must use http or https protocol: ${value}`);
  }
  return url.toString();
}

export function parseSseEvents(text) {
  const payloads = [];
  const normalized = String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const blocks = normalized.split("\n\n");
  for (const block of blocks) {
    if (!block.trim()) continue;
    const dataLines = [];
    for (const line of block.split("\n")) {
      if (line.startsWith(":")) continue;
      if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
    if (dataLines.length === 0) continue;
    const data = dataLines.join("\n").trim();
    if (!data || data === "[DONE]") continue;
    try {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) payloads.push(...parsed);
      else payloads.push(parsed);
    } catch {
      // Ignore non-JSON SSE keepalive or comment frames
    }
  }
  return payloads;
}

export function makeJsonRpcError(id, code, message, data) {
  const err = { code, message };
  if (data !== undefined) err.data = data;
  return { jsonrpc: "2.0", id: id ?? null, error: err };
}

export async function forwardJsonRpc(message, options = {}) {
  const endpoint = normalizeEndpoint(options.endpoint ?? process.env.NENE_MCP_URL ?? DEFAULT_ENDPOINT);
  const timeoutMs = Number(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const session = options.session ?? {};

  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "User-Agent": `${PACKAGE_NAME}/${PACKAGE_VERSION}`,
  };
  if (session.sessionId) headers["Mcp-Session-Id"] = session.sessionId;
  if (session.protocolVersion) headers["Mcp-Protocol-Version"] = session.protocolVersion;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetchImpl(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(message),
      signal: controller.signal,
    });

    const nextSessionId = res.headers?.get?.("mcp-session-id") || res.headers?.get?.("Mcp-Session-Id");
    if (nextSessionId) session.sessionId = nextSessionId;
    const nextProto = res.headers?.get?.("mcp-protocol-version") || res.headers?.get?.("Mcp-Protocol-Version");
    if (nextProto) session.protocolVersion = nextProto;

    if (res.status === 202 || res.status === 204) {
      return [];
    }

    const contentType = (res.headers?.get?.("content-type") || "").toLowerCase();
    const rawBody = await res.text();

    if (!res.ok) {
      let detail = rawBody.slice(0, 300);
      try {
        const parsedErr = JSON.parse(rawBody);
        if (parsedErr && parsedErr.jsonrpc === "2.0" && parsedErr.error) {
          return [parsedErr];
        }
        if (parsedErr?.error?.message) detail = parsedErr.error.message;
      } catch {
        // Keep text snippet
      }
      if (message && Object.prototype.hasOwnProperty.call(message, "id")) {
        return [makeJsonRpcError(message.id, -32000, `Remote MCP HTTP ${res.status}`, detail)];
      }
      return [];
    }

    if (!rawBody.trim()) return [];

    if (contentType.includes("text/event-stream")) {
      return parseSseEvents(rawBody);
    }

    const parsed = JSON.parse(rawBody);
    const items = Array.isArray(parsed) ? parsed : [parsed];
    for (const item of items) {
      if (item?.result?.protocolVersion && !session.protocolVersion) {
        session.protocolVersion = item.result.protocolVersion;
      }
    }
    return items;
  } catch (err) {
    const reason = err?.name === "AbortError"
      ? `Remote MCP request timed out after ${timeoutMs}ms`
      : (err?.message || String(err));
    if (message && Object.prototype.hasOwnProperty.call(message, "id")) {
      return [makeJsonRpcError(message.id, -32603, reason)];
    }
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function runHealthCheck(options = {}) {
  const endpoint = normalizeEndpoint(options.endpoint ?? process.env.NENE_MCP_URL ?? DEFAULT_ENDPOINT);
  const timeoutMs = Number(options.timeoutMs ?? 15_000);
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const session = {};
  const started = Date.now();

  const initResponses = await forwardJsonRpc(
    {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: DEFAULT_PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: { name: PACKAGE_NAME, version: PACKAGE_VERSION },
      },
    },
    { endpoint, timeoutMs, fetchImpl, session }
  );

  const initRes = initResponses.find((r) => r && r.id === 1) || initResponses[0];
  if (!initRes || initRes.error) {
    return {
      ok: false,
      endpoint,
      latencyMs: Date.now() - started,
      error: initRes?.error?.message || "No valid initialize response from remote MCP",
    };
  }

  const toolsResponses = await forwardJsonRpc(
    {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
      params: {},
    },
    { endpoint, timeoutMs, fetchImpl, session }
  );

  const toolsRes = toolsResponses.find((r) => r && r.id === 2) || toolsResponses[0];
  const tools = Array.isArray(toolsRes?.result?.tools)
    ? toolsRes.result.tools.map((t) => t.name)
    : [];

  return {
    ok: true,
    endpoint,
    latencyMs: Date.now() - started,
    protocolVersion: initRes.result?.protocolVersion || DEFAULT_PROTOCOL_VERSION,
    serverInfo: initRes.result?.serverInfo || null,
    toolCount: tools.length,
    tools,
  };
}

export function startStdioBridge(options = {}) {
  const endpoint = normalizeEndpoint(options.endpoint ?? process.env.NENE_MCP_URL ?? DEFAULT_ENDPOINT);
  const timeoutMs = Number(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const input = options.input ?? process.stdin;
  const output = options.output ?? process.stdout;
  const errorOutput = options.errorOutput ?? process.stderr;
  const session = {};

  const rl = readline.createInterface({
    input,
    crlfDelay: Infinity,
    terminal: false,
  });

  const pending = new Set();

  function writeMessage(msg) {
    if (!msg || output.writableEnded) return;
    output.write(`${JSON.stringify(msg)}\n`);
  }

  rl.on("line", (rawLine) => {
    const line = rawLine.trim();
    if (!line) return;

    let message;
    try {
      message = JSON.parse(line);
    } catch (err) {
      writeMessage(makeJsonRpcError(null, -32700, "Parse error", err?.message));
      return;
    }

    const job = (async () => {
      const responses = await forwardJsonRpc(message, {
        endpoint,
        timeoutMs,
        fetchImpl,
        session,
      });
      for (const res of responses) {
        writeMessage(res);
      }
    })();

    pending.add(job);
    job.finally(() => pending.delete(job));
  });

  const done = new Promise((resolve) => {
    rl.on("close", async () => {
      await Promise.allSettled([...pending]);
      if (session.sessionId) {
        try {
          await fetchImpl(endpoint, {
            method: "DELETE",
            headers: { "Mcp-Session-Id": session.sessionId },
          });
        } catch {
          // Best-effort session cleanup
        }
      }
      resolve();
    });
  });

  rl.on("error", (err) => {
    errorOutput.write(`[claude-motion-mcp] stdio error: ${err?.message || err}\n`);
  });

  return {
    endpoint,
    session,
    done,
    close: () => rl.close(),
  };
}
