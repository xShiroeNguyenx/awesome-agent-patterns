// Streamable HTTP transport, stateless: every POST /mcp gets a fresh server + transport, so the
// process holds no session state and can sit behind any load balancer or serverless runtime.
import { createServer as createHttpServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "./server.js";

export interface HttpOptions {
  port: number;
  host: string;
  /** Value for Access-Control-Allow-Origin. Omit to send no CORS headers (browser clients are then blocked). */
  corsOrigin?: string;
  /** Extra Host header values to accept when bound to loopback, e.g. a reverse-proxy name. */
  allowedHosts?: string[];
}

export interface RunningHttpServer {
  server: Server;
  port: number;
  url: string;
  close(): Promise<void>;
}

const MAX_BODY_BYTES = 1024 * 1024;
const LOOPBACK = new Set(["127.0.0.1", "localhost", "::1"]);

function sendJson(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}): void {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(JSON.stringify(body));
}

function rpcError(res: ServerResponse, status: number, message: string, headers: Record<string, string> = {}): void {
  sendJson(res, status, { jsonrpc: "2.0", error: { code: -32000, message }, id: null }, headers);
}

class BodyTooLarge extends Error {}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = typeof chunk === "string" ? Buffer.from(chunk) : (chunk as Buffer);
    size += buf.length;
    if (size > MAX_BODY_BYTES) throw new BodyTooLarge();
    chunks.push(buf);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export async function startHttpServer(options: HttpOptions): Promise<RunningHttpServer> {
  const cors: Record<string, string> = options.corsOrigin
    ? {
        "access-control-allow-origin": options.corsOrigin,
        "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "content-type, accept, mcp-protocol-version, mcp-session-id",
        "access-control-expose-headers": "mcp-session-id",
      }
    : {};

  // Filled in once the listening port is known (it may be ephemeral).
  let allowedHosts: string[] | undefined;

  const server = createHttpServer(async (req, res) => {
    const path = (req.url ?? "/").split("?")[0];

    if (path === "/healthz" && req.method === "GET") {
      sendJson(res, 200, { status: "ok" }, cors);
      return;
    }
    if (path !== "/mcp") {
      sendJson(res, 404, { error: "not found" }, cors);
      return;
    }
    if (req.method === "OPTIONS") {
      res.writeHead(204, cors);
      res.end();
      return;
    }
    if (req.method !== "POST") {
      // Stateless mode has no server-initiated stream (GET) and no session to end (DELETE).
      rpcError(res, 405, "Method not allowed. This server is stateless: use POST /mcp.", { allow: "POST, OPTIONS", ...cors });
      return;
    }

    let body: unknown;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      if (err instanceof BodyTooLarge) rpcError(res, 413, "Request body too large.", cors);
      else rpcError(res, 400, "Request body is not valid JSON.", cors);
      return;
    }

    for (const [name, value] of Object.entries(cors)) res.setHeader(name, value);

    const mcp = createServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
      ...(allowedHosts ? { enableDnsRebindingProtection: true, allowedHosts } : {}),
    });
    res.on("close", () => {
      void transport.close();
      void mcp.close();
    });
    try {
      await mcp.connect(transport);
      await transport.handleRequest(req, res, body);
    } catch (err) {
      console.error("[awesome-agent-patterns] request failed:", err instanceof Error ? err.message : err);
      if (!res.headersSent) rpcError(res, 500, "Internal server error.");
    }
  });

  await new Promise<void>((resolveListen, rejectListen) => {
    server.once("error", rejectListen);
    server.listen(options.port, options.host, () => {
      server.off("error", rejectListen);
      resolveListen();
    });
  });

  const port = (server.address() as AddressInfo).port;

  // Bound to loopback: only accept Host headers that name loopback, so a web page cannot reach
  // the server by pointing a DNS name it controls at 127.0.0.1. Bound publicly, the deployment's
  // own proxy decides which hosts reach it.
  if (LOOPBACK.has(options.host)) {
    allowedHosts = [
      `127.0.0.1:${port}`,
      `localhost:${port}`,
      `[::1]:${port}`,
      ...(options.allowedHosts ?? []),
    ];
  }

  const displayHost = options.host.includes(":") ? `[${options.host}]` : options.host;
  return {
    server,
    port,
    url: `http://${displayHost}:${port}/mcp`,
    close: () =>
      new Promise<void>((resolveClose, rejectClose) => {
        server.close((err) => (err ? rejectClose(err) : resolveClose()));
        server.closeAllConnections?.();
      }),
  };
}
