#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { HELP, parseCli } from "./cli.js";
import { startHttpServer } from "./http.js";
import { packageVersion } from "./loader.js";
import { createServer, preloadContent } from "./server.js";

// stderr is safe for logs; stdout is reserved for the JSON-RPC stream in stdio mode.
const log = (message: string) => console.error(`[awesome-agent-patterns] ${message}`);

const command = parseCli(process.argv.slice(2), process.env);

if (command.mode === "help") {
  console.log(HELP);
  process.exit(0);
}
if (command.mode === "version") {
  console.log(packageVersion());
  process.exit(0);
}
if (command.mode === "error") {
  console.error(command.message);
  process.exit(2);
}

let problems: string[];
try {
  problems = preloadContent();
} catch (err) {
  log(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
if (problems.length) {
  log(`${problems.length} content problem(s) — the affected files are not served:`);
  for (const p of problems) log(`  - ${p}`);
}

if (command.mode === "http") {
  const running = await startHttpServer({
    port: command.port,
    host: command.host,
    corsOrigin: command.corsOrigin,
    allowedHosts: command.allowedHosts,
  });
  log(`v${packageVersion()} listening on ${running.url} (Streamable HTTP, stateless)`);
  const shutdown = () => {
    running.close().finally(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
} else {
  const server = createServer();
  await server.connect(new StdioServerTransport());
  log(`v${packageVersion()} running on stdio.`);
}
