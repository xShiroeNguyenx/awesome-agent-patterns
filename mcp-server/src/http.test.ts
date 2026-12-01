import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { request } from "node:http";
import { startHttpServer, type RunningHttpServer } from "./http.js";

let running: RunningHttpServer;

beforeAll(async () => {
  // Port 0: the OS picks a free port, so the test never collides with something already listening.
  running = await startHttpServer({ port: 0, host: "127.0.0.1" });
});

afterAll(async () => {
  await running.close();
});

function rawRequest(options: {
  method: string;
  path: string;
  headers?: Record<string, string>;
  body?: string;
}): Promise<{ status: number; body: string; headers: Record<string, string | string[] | undefined> }> {
  return new Promise((resolve, reject) => {
    const req = request(
      { host: "127.0.0.1", port: running.port, method: options.method, path: options.path, headers: options.headers },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () =>
          resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString("utf8"), headers: res.headers })
        );
      }
    );
    req.on("error", reject);
    if (options.body !== undefined) req.write(options.body);
    req.end();
  });
}

describe("Streamable HTTP server", () => {
  it("listens on the ephemeral port it reports", () => {
    expect(running.port).toBeGreaterThan(0);
    expect(running.url).toBe(`http://127.0.0.1:${running.port}/mcp`);
  });

  it("serves the MCP tools to a real client", async () => {
    const client = new Client({ name: "http-test", version: "1.0.0" });
    await client.connect(new StreamableHTTPClientTransport(new URL(running.url)));
    try {
      const { tools } = await client.listTools();
      expect(tools.map((t) => t.name).sort()).toEqual(
        ["get_pattern", "get_recipe", "get_style", "list_patterns", "list_recipes", "plan_ui", "search"].sort()
      );
      const result = await client.callTool({ name: "list_patterns", arguments: {} });
      const structured = result.structuredContent as { count: number; patterns: Array<{ id: string }> };
      expect(structured.count).toBeGreaterThan(0);
      expect(structured.patterns.map((p) => p.id)).toContain("table");
    } finally {
      await client.close();
    }
  });

  it("answers the health check", async () => {
    const res = await rawRequest({ method: "GET", path: "/healthz" });
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body)).toEqual({ status: "ok" });
  });

  it("returns 404 for other paths and 405 for GET /mcp", async () => {
    expect((await rawRequest({ method: "GET", path: "/" })).status).toBe(404);
    const get = await rawRequest({ method: "GET", path: "/mcp" });
    expect(get.status).toBe(405);
    expect(get.headers.allow).toContain("POST");
  });

  it("rejects a body that is not JSON with 400", async () => {
    const res = await rawRequest({
      method: "POST",
      path: "/mcp",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: "{not json",
    });
    expect(res.status).toBe(400);
  });

  it("rejects a Host header that does not name loopback (DNS-rebinding guard)", async () => {
    const res = await rawRequest({
      method: "POST",
      path: "/mcp",
      headers: {
        host: "attacker.example.com",
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    expect(res.status).toBe(403);
  });

  it("sends no CORS headers unless an origin was configured", async () => {
    const res = await rawRequest({ method: "GET", path: "/healthz" });
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

describe("Streamable HTTP server with CORS", () => {
  it("sends the configured origin and answers preflight", async () => {
    const withCors = await startHttpServer({ port: 0, host: "127.0.0.1", corsOrigin: "https://app.example.com" });
    try {
      const res = await new Promise<{ status: number; origin: string | undefined }>((resolve, reject) => {
        const req = request(
          { host: "127.0.0.1", port: withCors.port, method: "OPTIONS", path: "/mcp" },
          (r) => {
            r.resume();
            r.on("end", () =>
              resolve({ status: r.statusCode ?? 0, origin: r.headers["access-control-allow-origin"] as string | undefined })
            );
          }
        );
        req.on("error", reject);
        req.end();
      });
      expect(res.status).toBe(204);
      expect(res.origin).toBe("https://app.example.com");
    } finally {
      await withCors.close();
    }
  });
});
