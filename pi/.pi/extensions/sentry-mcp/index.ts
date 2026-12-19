import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
import { Type } from "typebox";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

type McpTool = {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
};

type McpState = {
  client: Client;
  transport: StdioClientTransport;
  tools: McpTool[];
};

const SENTRY_TOKEN_ENV_VARS = ["SENTRY_MCP_ACCESS_TOKEN", "SENTRY_AUTH_TOKEN", "SENTRY_ACCESS_TOKEN"] as const;

function getSentryAccessToken() {
  for (const envVar of SENTRY_TOKEN_ENV_VARS) {
    const value = process.env[envVar];
    if (value) {
      return value;
    }
  }

  return undefined;
}

function getSentryCliPath() {
  return require.resolve("@sentry/mcp-server");
}

function buildServerArgs() {
  const args = [getSentryCliPath()];
  const accessToken = getSentryAccessToken();
  const host = process.env.SENTRY_MCP_HOST;

  if (accessToken) {
    args.push(`--access-token=${accessToken}`);
  }

  if (host) {
    args.push(`--host=${host}`);
  }

  return args;
}

function formatToolList(tools: McpTool[]) {
  if (tools.length === 0) {
    return "Available Sentry MCP tools are discovered at runtime when credentials are configured.";
  }

  return tools
    .map((tool) => {
      const description = tool.description?.replace(/\s+/g, " ").trim() ?? "No description provided.";
      return `- ${tool.name}: ${description}`;
    })
    .join("\n");
}

function stringifyValue(value: unknown) {
  if (typeof value === "string") {
    return value;
  }

  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function resultToTextContent(result: { content?: unknown }) {
  const content = Array.isArray(result.content) ? result.content : [];
  const textBlocks = content
    .map((item) => {
      if (!item || typeof item !== "object") {
        return stringifyValue(item);
      }

      if ("type" in item && item.type === "text" && "text" in item && typeof item.text === "string") {
        return item.text;
      }

      return stringifyValue(item);
    })
    .filter((item) => item.trim().length > 0)
    .map((text) => ({ type: "text" as const, text }));

  if (textBlocks.length > 0) {
    return textBlocks;
  }

  return [{ type: "text" as const, text: stringifyValue(result) }];
}

export default async function sentryMcpExtension(pi: ExtensionAPI) {
	pi.registerCommand("sentry-mcp-login", {
		description: "Run Sentry MCP auth login",
		handler: async (_args, ctx) => {
			await ctx.waitForIdle();
			ctx.ui.notify("Starting Sentry MCP login...", "info");
			const result = await pi.exec(
				process.execPath,
				[getSentryCliPath(), "auth", "login"],
				{ cwd: ctx.cwd }
			);

			if (result.code !== 0) {
				throw new Error(result.stderr || result.stdout || "Sentry MCP login failed.");
			}

			ctx.ui.notify("Sentry MCP login completed. Run /reload if needed.", "success");
		},
	});

  let statePromise: Promise<McpState> | undefined;

  async function connect(): Promise<McpState> {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: buildServerArgs(),
      env: process.env,
    });
    const client = new Client({
      name: "pi-sentry-mcp",
      version: "0.1.0",
    });

    await client.connect(transport);
    const toolsResponse = await client.listTools();

    return {
      client,
      transport,
      tools: Array.isArray(toolsResponse.tools) ? (toolsResponse.tools as McpTool[]) : [],
    };
  }

  async function getState() {
    if (!statePromise) {
      statePromise = connect();
    }

    try {
      return await statePromise;
    } catch (error) {
      statePromise = undefined;
      throw error;
    }
  }

  let startupTools: McpTool[] = [];
  const hasStartupToken = SENTRY_TOKEN_ENV_VARS.some((envVar) => Boolean(process.env[envVar]));

  if (hasStartupToken) {
    try {
      startupTools = (await getState()).tools;
    } catch (error) {
      console.warn("Failed to initialize Sentry MCP during pi startup:", error);
    }
  }

  pi.on("session_shutdown", async () => {
    if (!statePromise) {
      return;
    }

    try {
      const state = await statePromise;
      await state.transport.close();
    } catch {
      // Ignore shutdown errors.
    } finally {
      statePromise = undefined;
    }
  });

  pi.registerTool({
    name: "sentry_mcp",
    label: "Sentry MCP",
    description: [
      "Call a tool exposed by the official Sentry MCP server.",
      "",
      formatToolList(startupTools),
    ].join("\n"),
    promptSnippet: "Access Sentry debugging and issue-management workflows through the official Sentry MCP server.",
    promptGuidelines: [
      "Use sentry_mcp when the user asks for Sentry issues, events, projects, debugging context, or other Sentry data exposed by the configured MCP server.",
      "Use sentry_mcp by selecting an available Sentry MCP tool name and passing that tool's arguments object unchanged in sentry_mcp.arguments.",
    ],
    parameters: Type.Object({
      tool: Type.String({ description: "Exact Sentry MCP tool name to invoke." }),
      arguments: Type.Optional(
        Type.Any({ description: "Arguments object for the selected Sentry MCP tool." })
      ),
    }),
    execute: async (_toolCallId, params) => {
      const state = await getState();
      const availableToolNames = new Set(state.tools.map((tool) => tool.name));

      if (!availableToolNames.has(params.tool)) {
        throw new Error(
          `Unknown Sentry MCP tool: ${params.tool}. Available tools:\n${formatToolList(state.tools)}`
        );
      }

      const result: any = await state.client.callTool({
        name: params.tool,
        arguments:
          params.arguments && typeof params.arguments === "object" && !Array.isArray(params.arguments)
            ? (params.arguments as Record<string, unknown>)
            : {},
      });

      if (result?.isError) {
        throw new Error(resultToTextContent(result).map((item) => item.text).join("\n\n"));
      }

      return {
        content: resultToTextContent(result),
        details: result,
      };
    },
  });
}
