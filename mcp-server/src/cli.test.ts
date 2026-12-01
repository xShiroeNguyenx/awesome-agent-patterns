import { describe, expect, it } from "vitest";
import { parseCli } from "./cli.js";

describe("parseCli", () => {
  it("defaults to stdio", () => {
    expect(parseCli([], {})).toEqual({ mode: "stdio" });
  });

  it("binds HTTP to loopback on port 3000 by default", () => {
    expect(parseCli(["--http"], {})).toEqual({ mode: "http", port: 3000, host: "127.0.0.1", allowedHosts: [] });
  });

  it("takes the port from --port before $PORT", () => {
    expect(parseCli(["--http"], { PORT: "8080" })).toMatchObject({ mode: "http", port: 8080 });
    expect(parseCli(["--http", "--port", "9000"], { PORT: "8080" })).toMatchObject({ port: 9000 });
  });

  it("accepts port 0 for an ephemeral port", () => {
    expect(parseCli(["--http", "--port", "0"], {})).toMatchObject({ mode: "http", port: 0 });
  });

  it("collects host, CORS origin and repeated allowed hosts", () => {
    expect(
      parseCli(
        ["--http", "--host", "0.0.0.0", "--cors-origin", "https://app.example.com", "--allowed-host", "mcp.example.com", "--allowed-host", "gate.example.com"],
        {}
      )
    ).toEqual({
      mode: "http",
      port: 3000,
      host: "0.0.0.0",
      corsOrigin: "https://app.example.com",
      allowedHosts: ["mcp.example.com", "gate.example.com"],
    });
  });

  it.each([["abc"], ["70000"], ["-1"], ["3000x"], ["1.5"]])("rejects port %s", (port) => {
    const result = parseCli(["--http", "--port", port], {});
    expect(result.mode).toBe("error");
  });

  it("rejects an invalid $PORT rather than falling back silently", () => {
    expect(parseCli(["--http"], { PORT: "eighty" }).mode).toBe("error");
  });

  it("rejects an option that is missing its value", () => {
    expect(parseCli(["--http", "--port"], {})).toEqual({ mode: "error", message: "--port needs a value." });
    expect(parseCli(["--http", "--host", "--port", "1"], {}).mode).toBe("error");
  });

  it("rejects HTTP-only options without --http", () => {
    expect(parseCli(["--port", "3000"], {}).mode).toBe("error");
  });

  it("rejects unknown options", () => {
    expect(parseCli(["--htpp"], {}).mode).toBe("error");
  });

  it("recognises --help and --version", () => {
    expect(parseCli(["--help"], {})).toEqual({ mode: "help" });
    expect(parseCli(["--version"], {})).toEqual({ mode: "version" });
  });
});
