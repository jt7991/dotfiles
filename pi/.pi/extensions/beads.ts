import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";

export default function beadsExtension(pi: ExtensionAPI) {
	let primeContext = "";

	pi.on("session_start", async (_event, ctx) => {
		const { stdout, code } = await pi.exec("bd", ["prime", "--full"]);

		if (code !== 0) {
			primeContext = "";
			return;
		}

		primeContext = stdout.trim();

		if (primeContext && ctx.hasUI) {
			ctx.ui.notify("Loaded Beads workflow context via bd prime", "info");
		}
	});

	pi.on("before_agent_start", async (event) => {
		if (!primeContext) {
			return;
		}

		return {
			systemPrompt:
				event.systemPrompt +
				`\n\n## Beads Workflow Context\n\n${primeContext}\n`,
		};
	});

	pi.registerCommand("beads:ready", {
		description: "Load ready Beads work and ask Pi to summarize the next claimable task",
		handler: async (args, ctx) => {
			const parentId = args.trim();
			const command = ["ready", "--json"];

			if (parentId) {
				command.push("--parent", parentId);
			}

			const { stdout, stderr, code } = await pi.exec("bd", command);

			if (code !== 0) {
				ctx.ui.notify(stderr || "bd ready failed", "error");
				return;
			}

			const scopeText = parentId ? ` under ${parentId}` : "";
			const prompt = `Use this Beads ready-work output${scopeText}:\n\n${stdout}\n\nSummarize the first actually claimable task, explain why it is ready, and suggest the next concrete action. Use the Beads CLI directly if you need more detail.`;

			if (ctx.isIdle()) {
				pi.sendUserMessage(prompt);
			} else {
				pi.sendUserMessage(prompt, { deliverAs: "followUp" });
				ctx.ui.notify("Queued Beads ready-work summary", "info");
			}
		},
	});

	pi.registerCommand("beads:show", {
		description: "Load a Beads issue and ask Pi to summarize it",
		handler: async (args, ctx) => {
			const issueId = args.trim();

			if (!issueId) {
				ctx.ui.notify("Usage: /beads:show <issue-id>", "warning");
				return;
			}

			const { stdout, stderr, code } = await pi.exec("bd", ["show", issueId, "--json"]);

			if (code !== 0) {
				ctx.ui.notify(stderr || "bd show failed", "error");
				return;
			}

			const prompt = `Use this Beads issue detail for ${issueId}:\n\n${stdout}\n\nSummarize the issue, note any dependencies or blockers, and explain what work remains. Use the Beads CLI directly if you need more detail.`;

			if (ctx.isIdle()) {
				pi.sendUserMessage(prompt);
			} else {
				pi.sendUserMessage(prompt, { deliverAs: "followUp" });
				ctx.ui.notify("Queued Beads issue summary", "info");
			}
		},
	});
}
