import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

type ServerId = "notion" | "pylon" | "playwright";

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

type ToolAlias = {
	piName: string;
	mcpName: string;
	fallbackMcpNames?: string[];
	label: string;
	description: string;
	parameters: Record<string, unknown>;
};

type ServerConfig = {
	id: ServerId;
	label: string;
	promptSnippet: string;
	command: string;
	args: string[];
	aliases: ToolAlias[];
};

const anyObjectSchema = {
	type: "object",
	properties: {},
	additionalProperties: true,
};

const emptyObjectSchema = {
	type: "object",
	properties: {},
	additionalProperties: false,
};

const stringSchema = (description: string) => ({ type: "string", description });

function npxCommand() {
	return process.platform === "win32" ? "npx.cmd" : "npx";
}

const serverConfigs: Record<ServerId, ServerConfig> = {
	notion: {
		id: "notion",
		label: "Notion MCP",
		promptSnippet: "Access Notion pages, databases, and workspace content through Notion's official hosted MCP server.",
		command: npxCommand(),
		args: ["-y", "mcp-remote@latest", "https://mcp.notion.com/mcp", "--transport", "http-only"],
		aliases: [],
	},
	pylon: {
		id: "pylon",
		label: "Pylon MCP",
		promptSnippet: "Access Pylon support issues, messages, contacts, users, and accounts through the Pylon MCP server.",
		command: npxCommand(),
		args: ["-y", "mcp-remote@latest", "https://mcp.usepylon.com/", "--transport", "http-only", "--resource", "https://mcp.usepylon.com"],
		aliases: [
			{
				piName: "mcp__pylon__get_me",
				mcpName: "get_me",
				label: "Pylon get_me",
				description: "Return the authenticated Pylon user. First use may open a browser for Pylon OAuth.",
				parameters: emptyObjectSchema,
			},
			{
				piName: "mcp__pylon__get_issue",
				mcpName: "get_issue",
				label: "Pylon get_issue",
				description: "Fetch a Pylon issue by ID or issue number. Pass { id: \"44176\" } for an issue number.",
				parameters: {
					type: "object",
					properties: { id: stringSchema("Pylon issue ID or issue number.") },
					required: ["id"],
					additionalProperties: false,
				},
			},
			{
				piName: "mcp__pylon__get_issue_messages",
				mcpName: "get_issue_messages",
				label: "Pylon get_issue_messages",
				description: "Fetch message history for a Pylon issue. Pass { id: \"<issue id or number>\" }; if a number fails, call get_issue first and retry with the returned issue ID.",
				parameters: {
					type: "object",
					properties: { id: stringSchema("Pylon issue ID. Issue number may work for some Pylon endpoints.") },
					required: ["id"],
					additionalProperties: false,
				},
			},
		],
	},
	playwright: {
		id: "playwright",
		label: "Playwright MCP",
		promptSnippet: "Use Playwright MCP browser automation for navigation, console messages, network requests, screenshots, and page scripts.",
		command: npxCommand(),
		args: ["-y", "@playwright/mcp@latest"],
		aliases: [
			{
				piName: "mcp__playwright__browser_close",
				mcpName: "browser_close",
				label: "Playwright browser_close",
				description: "Close the current Playwright MCP browser page.",
				parameters: emptyObjectSchema,
			},
			{
				piName: "mcp__playwright__browser_navigate",
				mcpName: "browser_navigate",
				label: "Playwright browser_navigate",
				description: "Navigate the Playwright MCP browser to a URL.",
				parameters: {
					type: "object",
					properties: { url: stringSchema("URL to navigate to.") },
					required: ["url"],
					additionalProperties: false,
				},
			},
			{
				piName: "mcp__playwright__browser_wait_for",
				mcpName: "browser_wait_for",
				label: "Playwright browser_wait_for",
				description: "Wait for a number of seconds, text to appear, or text to disappear.",
				parameters: {
					type: "object",
					properties: {
						time: { type: "number", description: "Seconds to wait." },
						text: stringSchema("Text to wait for."),
						textGone: stringSchema("Text to wait for to disappear."),
					},
					additionalProperties: false,
				},
			},
			{
				piName: "mcp__playwright__browser_console_messages",
				mcpName: "browser_console_messages",
				label: "Playwright browser_console_messages",
				description: "Return browser console messages. Optional { level: \"error\" | \"warning\" | \"info\" | \"debug\", all: true }.",
				parameters: {
					type: "object",
					properties: {
						level: { type: "string", enum: ["error", "warning", "info", "debug"], description: "Minimum console level to return." },
						all: { type: "boolean", description: "Return all messages since the beginning of the session." },
						filename: stringSchema("Optional file path for saving console messages."),
					},
					additionalProperties: false,
				},
			},
			{
				piName: "mcp__playwright__browser_network_requests",
				mcpName: "browser_network_requests",
				label: "Playwright browser_network_requests",
				description: "List browser network requests since page load. Optional { static, filter, filename }.",
				parameters: {
					type: "object",
					properties: {
						static: { type: "boolean", description: "Include successful static resources like images, fonts, and scripts." },
						filter: stringSchema("Optional regexp filter for request URLs."),
						filename: stringSchema("Optional file path for saving network requests."),
					},
					additionalProperties: false,
				},
			},
			{
				piName: "mcp__playwright__browser_run_code",
				mcpName: "browser_run_code",
				fallbackMcpNames: ["browser_run_code_unsafe"],
				label: "Playwright browser_run_code",
				description: "Run a Playwright JavaScript function against the current page. Unsafe/RCE-equivalent; only use with trusted code.",
				parameters: {
					type: "object",
					properties: {
						code: stringSchema("JavaScript function invoked with page, e.g. async (page) => await page.title()."),
						filename: stringSchema("Optional file path to load code from, if supported by the MCP server."),
					},
					additionalProperties: false,
				},
			},
			{
				piName: "mcp__playwright__browser_snapshot",
				mcpName: "browser_snapshot",
				label: "Playwright browser_snapshot",
				description: "Capture an accessibility snapshot of the current page.",
				parameters: emptyObjectSchema,
			},
			{
				piName: "mcp__playwright__browser_take_screenshot",
				mcpName: "browser_take_screenshot",
				label: "Playwright browser_take_screenshot",
				description: "Take a screenshot of the current page or an element.",
				parameters: anyObjectSchema,
			},
		],
	},
};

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

function resultToContent(result: { content?: unknown }) {
	const content = Array.isArray(result.content) ? result.content : [];
	const blocks = content.flatMap((item) => {
		if (!item || typeof item !== "object") {
			return [{ type: "text" as const, text: stringifyValue(item) }];
		}

		if ("type" in item && item.type === "text" && "text" in item && typeof item.text === "string") {
			return item.text.trim().length > 0 ? [{ type: "text" as const, text: item.text }] : [];
		}

		if (
			"type" in item &&
			item.type === "image" &&
			"data" in item &&
			typeof item.data === "string" &&
			"mimeType" in item &&
			typeof item.mimeType === "string"
		) {
			return [{ type: "image" as const, data: item.data, mimeType: item.mimeType }];
		}

		return [{ type: "text" as const, text: stringifyValue(item) }];
	});

	return blocks.length > 0 ? blocks : [{ type: "text" as const, text: stringifyValue(result) }];
}

function formatToolList(tools: McpTool[]) {
	if (tools.length === 0) {
		return "No tools discovered yet. Run the server tools command or invoke a tool to connect.";
	}

	return tools
		.map((tool) => `- ${tool.name}: ${(tool.description ?? "No description provided.").replace(/\s+/g, " ").trim()}`)
		.join("\n");
}

export default function mcpBridgeExtension(pi: ExtensionAPI) {
	const statePromises = new Map<ServerId, Promise<McpState>>();

	async function connect(config: ServerConfig): Promise<McpState> {
		const transport = new StdioClientTransport({
			command: config.command,
			args: config.args,
			env: process.env,
		});
		const client = new Client({ name: `pi-${config.id}-mcp`, version: "0.1.0" });

		await client.connect(transport);
		const toolsResponse = await client.listTools();
		const tools = Array.isArray(toolsResponse.tools) ? (toolsResponse.tools as McpTool[]) : [];

		return { client, transport, tools };
	}

	async function getState(serverId: ServerId) {
		const config = serverConfigs[serverId];
		let statePromise = statePromises.get(serverId);
		if (!statePromise) {
			statePromise = connect(config);
			statePromises.set(serverId, statePromise);
		}

		try {
			return await statePromise;
		} catch (error) {
			statePromises.delete(serverId);
			throw error;
		}
	}

	async function callMcpTool(serverId: ServerId, requestedToolName: string, params: Record<string, unknown>) {
		const state = await getState(serverId);
		const config = serverConfigs[serverId];
		const alias = config.aliases.find((candidate) => candidate.mcpName === requestedToolName || candidate.piName === requestedToolName);
		const candidates = [requestedToolName, ...(alias?.fallbackMcpNames ?? [])];
		const availableToolNames = new Set(state.tools.map((tool) => tool.name));
		const toolName = candidates.find((candidate) => availableToolNames.has(candidate)) ?? requestedToolName;

		if (!availableToolNames.has(toolName)) {
			throw new Error(`Unknown ${config.label} tool: ${requestedToolName}. Available tools:\n${formatToolList(state.tools)}`);
		}

		const result: any = await state.client.callTool({
			name: toolName,
			arguments: params && typeof params === "object" && !Array.isArray(params) ? params : {},
		});

		if (result?.isError) {
			throw new Error(resultToContent(result).map((item) => (item.type === "text" ? item.text : `[${item.mimeType} image]`)).join("\n\n"));
		}

		return {
			content: resultToContent(result),
			details: { server: serverId, tool: toolName, result },
		};
	}

	for (const config of Object.values(serverConfigs)) {
		pi.registerTool({
			name: `${config.id}_mcp`,
			label: config.label,
			description: [
				`Call a tool exposed by ${config.label}.`,
				"Use this wrapper for tools that do not have a dedicated mcp__<server>__<tool> alias.",
				"First use of an OAuth-protected server may open a browser for authentication.",
			].join("\n"),
			promptSnippet: config.promptSnippet,
			promptGuidelines: [
				`Use ${config.id}_mcp for ${config.label} tools not exposed as dedicated aliases.`,
				`Pass the exact MCP tool name in ${config.id}_mcp.tool and its arguments object in ${config.id}_mcp.arguments.`,
			],
			parameters: {
				type: "object",
				properties: {
					tool: { type: "string", description: "Exact MCP tool name to invoke." },
					arguments: { type: "object", description: "Arguments object for the selected MCP tool.", additionalProperties: true },
				},
				required: ["tool"],
				additionalProperties: false,
			} as any,
			execute: async (_toolCallId, params) => callMcpTool(config.id, params.tool, params.arguments ?? {}),
		});

		for (const alias of config.aliases) {
			pi.registerTool({
				name: alias.piName,
				label: alias.label,
				description: alias.description,
				promptSnippet: alias.description,
				promptGuidelines: [
					`This is a Pi bridge to the ${config.label} MCP tool ${alias.mcpName}.`,
					"If the MCP server reports the tool is unavailable, use the wrapper tool to list available tools and adapt to the current server version.",
				],
				parameters: alias.parameters as any,
				executionMode: "sequential",
				execute: async (_toolCallId, params) => callMcpTool(config.id, alias.mcpName, params ?? {}),
			});
		}

		pi.registerCommand(`${config.id}-mcp-tools`, {
			description: `Connect to ${config.label} and show available MCP tools`,
			handler: async (_args, ctx) => {
				try {
					ctx.ui.notify(`Connecting to ${config.label}...`, "info");
					const state = await getState(config.id);
					ctx.ui.notify(`${config.label} tools:\n${formatToolList(state.tools)}`, "success");
				} catch (error) {
					ctx.ui.notify(`${config.label} failed: ${error instanceof Error ? error.message : String(error)}`, "error");
				}
			},
		});
	}

	pi.on("session_shutdown", async () => {
		const statePromisesToClose = Array.from(statePromises.values());
		statePromises.clear();

		await Promise.allSettled(
			statePromisesToClose.map(async (statePromise) => {
				const state = await statePromise;
				await state.transport.close();
			}),
		);
	});
}
