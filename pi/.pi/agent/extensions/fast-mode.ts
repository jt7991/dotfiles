import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Model, Usage } from "@earendil-works/pi-ai";
import { getAgentDir, type ExtensionAPI, type ExtensionContext } from "@earendil-works/pi-coding-agent";
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";

const CONFIG_PATH = join(getAgentDir(), "fast-mode.json");
const SERVICE_TIER = "priority";

type FastModeConfig = {
	enabled?: boolean;
};

function readFastModeEnabled(): boolean {
	try {
		const parsed = JSON.parse(readFileSync(CONFIG_PATH, "utf8")) as FastModeConfig;
		return parsed.enabled === true;
	} catch {
		return false;
	}
}

function writeFastModeEnabled(enabled: boolean): void {
	mkdirSync(dirname(CONFIG_PATH), { recursive: true });
	writeFileSync(CONFIG_PATH, `${JSON.stringify({ enabled }, null, 2)}\n`, "utf8");
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCodexModel(model: Model<any> | undefined): boolean {
	return model?.api === "openai-codex-responses" || model?.provider === "openai-codex";
}

function formatTokens(count: number): string {
	if (count < 1000) {
		return count.toString();
	}

	if (count < 10000) {
		return `${(count / 1000).toFixed(1)}k`;
	}

	if (count < 1000000) {
		return `${Math.round(count / 1000)}k`;
	}

	if (count < 10000000) {
		return `${(count / 1000000).toFixed(1)}M`;
	}

	return `${Math.round(count / 1000000)}M`;
}

function sanitizeStatusText(text: string): string {
	return text
		.replace(/[\r\n\t]/g, " ")
		.replace(/ +/g, " ")
		.trim();
}

function isNumber(value: unknown): value is number {
	return typeof value === "number" && Number.isFinite(value);
}

function isUsageCost(value: unknown): value is Usage["cost"] {
	return (
		isRecord(value) &&
		isNumber(value.input) &&
		isNumber(value.output) &&
		isNumber(value.cacheRead) &&
		isNumber(value.cacheWrite) &&
		isNumber(value.total)
	);
}

function isUsage(value: unknown): value is Usage {
	return (
		isRecord(value) &&
		isNumber(value.input) &&
		isNumber(value.output) &&
		isNumber(value.cacheRead) &&
		isNumber(value.cacheWrite) &&
		isNumber(value.totalTokens) &&
		isUsageCost(value.cost)
	);
}

function getAssistantUsage(message: unknown): Usage | undefined {
	if (!isRecord(message) || message.role !== "assistant" || !isUsage(message.usage)) {
		return undefined;
	}

	return message.usage;
}

function getDisplayCwd(cwd: string): string {
	const home = process.env.HOME || process.env.USERPROFILE;
	if (home && cwd.startsWith(home)) {
		return `~${cwd.slice(home.length)}`;
	}

	return cwd;
}

export default function fastModeExtension(pi: ExtensionAPI) {
	let fastModeEnabled = readFastModeEnabled();
	let footerInstalled = false;
	let currentModel: Model<any> | undefined;

	function setFooterForCurrentState(ctx: ExtensionContext): void {
		if (!ctx.hasUI) {
			return;
		}

		if (!fastModeEnabled || !isCodexModel(currentModel)) {
			if (footerInstalled) {
				ctx.ui.setFooter(undefined);
				footerInstalled = false;
			}
			return;
		}

		ctx.ui.setFooter((tui, theme, footerData) => {
			const unsubscribe = footerData.onBranchChange(() => tui.requestRender());

			return {
				dispose: unsubscribe,
				invalidate() {},
				render(width: number): string[] {
					let totalInput = 0;
					let totalOutput = 0;
					let totalCacheRead = 0;
					let totalCacheWrite = 0;
					let totalCost = 0;

					for (const entry of ctx.sessionManager.getEntries()) {
						if (entry.type !== "message") {
							continue;
						}

						const usage = getAssistantUsage(entry.message);
						if (!usage) {
							continue;
						}

						totalInput += usage.input;
						totalOutput += usage.output;
						totalCacheRead += usage.cacheRead;
						totalCacheWrite += usage.cacheWrite;
						totalCost += usage.cost.total;
					}

					let cwd = getDisplayCwd(ctx.sessionManager.getCwd());
					const branch = footerData.getGitBranch();
					if (branch) {
						cwd = `${cwd} (${branch})`;
					}

					const sessionName = ctx.sessionManager.getSessionName();
					if (sessionName) {
						cwd = `${cwd} • ${sessionName}`;
					}

					const statsParts: string[] = [];
					if (totalInput) {
						statsParts.push(`↑${formatTokens(totalInput)}`);
					}
					if (totalOutput) {
						statsParts.push(`↓${formatTokens(totalOutput)}`);
					}
					if (totalCacheRead) {
						statsParts.push(`R${formatTokens(totalCacheRead)}`);
					}
					if (totalCacheWrite) {
						statsParts.push(`W${formatTokens(totalCacheWrite)}`);
					}

					const usingSubscription = currentModel ? ctx.modelRegistry.isUsingOAuth(currentModel) : false;
					if (totalCost || usingSubscription) {
						statsParts.push(`$${totalCost.toFixed(3)}${usingSubscription ? " (sub)" : ""}`);
					}

					const contextUsage = ctx.getContextUsage();
					const contextWindow = contextUsage?.contextWindow ?? currentModel?.contextWindow ?? 0;
					const contextPercentValue = contextUsage?.percent ?? 0;
					const contextPercent = contextUsage?.percent !== null ? contextPercentValue.toFixed(1) : "?";
					const contextDisplay =
						contextPercent === "?" ? `?/${formatTokens(contextWindow)}` : `${contextPercent}%/${formatTokens(contextWindow)}`;

					if (contextPercentValue > 90) {
						statsParts.push(theme.fg("error", contextDisplay));
					} else if (contextPercentValue > 70) {
						statsParts.push(theme.fg("warning", contextDisplay));
					} else {
						statsParts.push(contextDisplay);
					}

					let statsLeft = statsParts.join(" ");
					let statsLeftWidth = visibleWidth(statsLeft);
					if (statsLeftWidth > width) {
						statsLeft = truncateToWidth(statsLeft, width, "...");
						statsLeftWidth = visibleWidth(statsLeft);
					}

					const modelName = currentModel?.id || "no-model";
					const thinkingLevel = pi.getThinkingLevel();
					const fastSuffix = isCodexModel(currentModel) ? " • fast" : "";
					const thinkingSuffix = currentModel?.reasoning
						? thinkingLevel === "off"
							? " • thinking off"
							: ` • ${thinkingLevel}`
						: "";
					const rightSideWithoutProvider = `${modelName}${fastSuffix}${thinkingSuffix}`;

					let rightSide = rightSideWithoutProvider;
					if (footerData.getAvailableProviderCount() > 1 && currentModel) {
						rightSide = `(${currentModel.provider}) ${rightSideWithoutProvider}`;
						if (statsLeftWidth + 2 + visibleWidth(rightSide) > width) {
							rightSide = rightSideWithoutProvider;
						}
					}

					const rightSideWidth = visibleWidth(rightSide);
					const totalNeeded = statsLeftWidth + 2 + rightSideWidth;
					let statsLine: string;

					if (totalNeeded <= width) {
						statsLine = statsLeft + " ".repeat(width - statsLeftWidth - rightSideWidth) + rightSide;
					} else {
						const availableForRight = width - statsLeftWidth - 2;
						if (availableForRight > 0) {
							const truncatedRight = truncateToWidth(rightSide, availableForRight, "");
							statsLine = statsLeft + " ".repeat(Math.max(0, width - statsLeftWidth - visibleWidth(truncatedRight))) + truncatedRight;
						} else {
							statsLine = statsLeft;
						}
					}

					const dimStatsLeft = theme.fg("dim", statsLeft);
					const dimRemainder = theme.fg("dim", statsLine.slice(statsLeft.length));
					const pwdLine = truncateToWidth(theme.fg("dim", cwd), width, theme.fg("dim", "..."));
					const lines = [pwdLine, dimStatsLeft + dimRemainder];

					const extensionStatuses = footerData.getExtensionStatuses();
					if (extensionStatuses.size > 0) {
						const statusLine = Array.from(extensionStatuses.entries())
							.sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
							.map(([, text]) => sanitizeStatusText(text))
							.join(" ");

						lines.push(truncateToWidth(statusLine, width, theme.fg("dim", "...")));
					}

					return lines;
				},
			};
		});
		footerInstalled = true;
	}

	pi.on("session_start", (_event, ctx) => {
		fastModeEnabled = readFastModeEnabled();
		currentModel = ctx.model;
		setFooterForCurrentState(ctx);
	});

	pi.on("model_select", (event, ctx) => {
		currentModel = event.model;
		setFooterForCurrentState(ctx);
	});

	pi.on("thinking_level_select", (_event, ctx) => {
		setFooterForCurrentState(ctx);
	});

	pi.on("before_provider_request", (event, ctx) => {
		if (!fastModeEnabled || !isCodexModel(ctx.model) || !isRecord(event.payload)) {
			return;
		}

		return {
			...event.payload,
			service_tier: SERVICE_TIER,
		};
	});

	pi.registerCommand("fast", {
		description: "Toggle Codex Fast mode (service_tier=priority)",
		getArgumentCompletions: (prefix) => {
			const options = ["on", "off", "status"];
			const matches = options.filter((option) => option.startsWith(prefix.trim().toLowerCase()));
			return matches.length > 0 ? matches.map((option) => ({ value: option, label: option })) : null;
		},
		handler: async (args, ctx) => {
			const arg = args.trim().toLowerCase();

			if (arg === "status") {
				const appliesToCurrentModel = isCodexModel(currentModel ?? ctx.model);
				ctx.ui.notify(
					`Codex Fast mode is ${fastModeEnabled ? "on" : "off"}${fastModeEnabled && !appliesToCurrentModel ? " (will apply when using an openai-codex model)" : ""}.`,
					"info",
				);
				return;
			}

			if (arg && !["on", "enable", "enabled", "true", "1", "off", "disable", "disabled", "false", "0"].includes(arg)) {
				ctx.ui.notify("Usage: /fast [on|off|status]", "warning");
				return;
			}

			const nextEnabled = arg ? ["on", "enable", "enabled", "true", "1"].includes(arg) : !fastModeEnabled;
			fastModeEnabled = nextEnabled;
			writeFastModeEnabled(fastModeEnabled);
			currentModel = ctx.model ?? currentModel;
			setFooterForCurrentState(ctx);

			const appliesToCurrentModel = isCodexModel(currentModel);
			ctx.ui.notify(
				`Codex Fast mode ${fastModeEnabled ? "enabled" : "disabled"}${fastModeEnabled && !appliesToCurrentModel ? " (applies to openai-codex models)" : ""}.`,
				"info",
			);
		},
	});
}
