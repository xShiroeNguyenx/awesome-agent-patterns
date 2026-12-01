// Command-line parsing for the server binary. Pure: argv + env in, a decision out.

export type CliCommand =
  | { mode: "stdio" }
  | { mode: "http"; port: number; host: string; corsOrigin?: string; allowedHosts: string[] }
  | { mode: "help" }
  | { mode: "version" }
  | { mode: "error"; message: string };

export const HELP = `awesome-agent-patterns-mcp — UI/UX pattern knowledge base for AI agents (MCP)

Usage:
  awesome-agent-patterns-mcp                 Serve over stdio (default; what MCP clients spawn)
  awesome-agent-patterns-mcp --http          Serve over Streamable HTTP at /mcp

HTTP options:
  --port <n>            Port to listen on (default: $PORT, else 3000; 0 = any free port)
  --host <addr>         Address to bind (default: 127.0.0.1; use 0.0.0.0 to expose)
  --cors-origin <o>     Send CORS headers allowing this origin (default: none)
  --allowed-host <h>    Extra Host header to accept when bound to loopback (repeatable)

Other:
  --version             Print the version
  --help                Print this help

Environment:
  AAP_PATTERNS_DIR, AAP_RECIPES_DIR   Read content from these directories instead of the bundled copy
`;

export function parseCli(argv: string[], env: Record<string, string | undefined>): CliCommand {
  let http = false;
  let portText: string | undefined;
  let host: string | undefined;
  let corsOrigin: string | undefined;
  const allowedHosts: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const takeValue = (): string | undefined => {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith("--")) return undefined;
      i++;
      return value;
    };
    switch (arg) {
      case "--help":
      case "-h":
        return { mode: "help" };
      case "--version":
      case "-v":
        return { mode: "version" };
      case "--http":
        http = true;
        break;
      case "--stdio":
        http = false;
        break;
      case "--port":
      case "--host":
      case "--cors-origin":
      case "--allowed-host": {
        const value = takeValue();
        if (value === undefined) return { mode: "error", message: `${arg} needs a value.` };
        if (arg === "--port") portText = value;
        else if (arg === "--host") host = value;
        else if (arg === "--cors-origin") corsOrigin = value;
        else allowedHosts.push(value);
        break;
      }
      default:
        return { mode: "error", message: `Unknown option "${arg}". Run with --help for usage.` };
    }
  }

  if (!http) {
    if (portText !== undefined || host !== undefined || corsOrigin !== undefined || allowedHosts.length) {
      return { mode: "error", message: "--port, --host, --cors-origin and --allowed-host only apply with --http." };
    }
    return { mode: "stdio" };
  }

  const rawPort = portText ?? env.PORT ?? "3000";
  const port = Number(rawPort);
  if (!/^\d+$/.test(rawPort) || !Number.isInteger(port) || port > 65535) {
    return { mode: "error", message: `Invalid port "${rawPort}": expected an integer from 0 to 65535.` };
  }
  return {
    mode: "http",
    port,
    host: host ?? "127.0.0.1",
    ...(corsOrigin !== undefined ? { corsOrigin } : {}),
    allowedHosts,
  };
}
