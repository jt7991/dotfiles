import path from "node:path";
import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";

type TextPart = {
	type?: string;
	text?: string;
};

const getAssistantText = (content: unknown): string => {
	if (!Array.isArray(content)) {
		return "";
	}

	return content
		.filter(
			(part): part is TextPart => typeof part === "object" && part !== null,
		)
		.filter((part) => part.type === "text" && typeof part.text === "string")
		.map((part) => part.text?.trim() ?? "")
		.filter(Boolean)
		.join("\n")
		.trim();
};

export default function (pi: ExtensionAPI) {
	pi.on("agent_end", async (event) => {
		const message = event.messages.findLast(
			(entry) => entry.role === "assistant",
		);
		const assistantText = getAssistantText(message?.content);
		const body = assistantText
			? assistantText.split("\n")[0].slice(0, 160)
			: "Pi is ready for your next prompt.";

		try {
			await pi.exec("cmux", [
				"notify",
				"--title",
				"Pi finished",
				"--subtitle",
				path.basename(process.cwd()),
				"--body",
				body,
			]);
		} catch {
			// Ignore notification failures so the agent turn itself is unaffected.
		}
	});
}
