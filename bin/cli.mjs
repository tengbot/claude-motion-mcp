#!/usr/bin/env node
import {
  DEFAULT_ENDPOINT,
  PACKAGE_NAME,
  PACKAGE_VERSION,
  normalizeEndpoint,
  runHealthCheck,
  startStdioBridge,
} from "../src/bridge.mjs";

function printHelp() {
  process.stdout.write(
    [
      `${PACKAGE_NAME} v${PACKAGE_VERSION}`,
      "",
      "Zero-dependency stdio/CLI bridge for the NENE Video Remote MCP Server.",
      "Studio: https://nene.video/claude-motion",
      `Default Endpoint: ${DEFAULT_ENDPOINT}`,
      "",
      "Usage:",
      "  npx -y @nene-video/claude-motion-mcp                 Start stdio MCP bridge",
      "  npx -y @nene-video/claude-motion-mcp --check         Verify remote MCP connectivity & tools",
      "  npx -y @nene-video/claude-motion-mcp --endpoint URL  Use a custom MCP endpoint",
      "  npx -y @nene-video/claude-motion-mcp --version       Print version",
      "  npx -y @nene-video/claude-motion-mcp --help          Show this help message",
      "",
      "Environment Variables:",
      "  NENE_MCP_URL         Override default remote MCP endpoint",
      "  NENE_MCP_TIMEOUT_MS  Request timeout in milliseconds (default: 30000)",
      "",
    ].join("\n")
  );
}

function parseArgs(argv) {
  const opts = {
    check: false,
    help: false,
    version: false,
    endpoint: process.env.NENE_MCP_URL || DEFAULT_ENDPOINT,
    timeoutMs: Number(process.env.NENE_MCP_TIMEOUT_MS || 30_000),
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--check" || arg === "-c") {
      opts.check = true;
    } else if (arg === "--help" || arg === "-h") {
      opts.help = true;
    } else if (arg === "--version" || arg === "-v") {
      opts.version = true;
    } else if (arg === "--endpoint" || arg === "-e") {
      opts.endpoint = argv[i + 1] || "";
      i += 1;
    } else if (arg.startsWith("--endpoint=")) {
      opts.endpoint = arg.slice("--endpoint=".length);
    } else if (arg === "--timeout") {
      opts.timeoutMs = Number(argv[i + 1] || 30_000);
      i += 1;
    } else if (arg.startsWith("--timeout=")) {
      opts.timeoutMs = Number(arg.slice("--timeout=".length));
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  opts.endpoint = normalizeEndpoint(opts.endpoint);
  if (!Number.isFinite(opts.timeoutMs) || opts.timeoutMs < 1000) {
    throw new Error(`Invalid timeout: ${opts.timeoutMs}`);
  }
  return opts;
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`[claude-motion-mcp] ${err.message}\n`);
    process.exitCode = 2;
    return;
  }

  if (opts.help) {
    printHelp();
    return;
  }
  if (opts.version) {
    process.stdout.write(`${PACKAGE_VERSION}\n`);
    return;
  }
  if (opts.check) {
    const report = await runHealthCheck({
      endpoint: opts.endpoint,
      timeoutMs: opts.timeoutMs,
    });
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    if (!report.ok) process.exitCode = 1;
    return;
  }

  const bridge = startStdioBridge({
    endpoint: opts.endpoint,
    timeoutMs: opts.timeoutMs,
  });

  const shutdown = () => bridge.close();
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  await bridge.done;
}

main().catch((err) => {
  process.stderr.write(`[claude-motion-mcp] fatal: ${err?.message || err}\n`);
  process.exitCode = 1;
});
