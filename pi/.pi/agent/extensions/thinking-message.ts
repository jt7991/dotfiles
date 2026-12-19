import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const levels = ["off", "minimal", "low", "medium", "high", "xhigh", "max"] as const;

export default function (pi: ExtensionAPI) {
  let previousLevel: ReturnType<ExtensionAPI["getThinkingLevel"]> | undefined;

  function restore() {
    if (previousLevel === undefined) return;
    const level = previousLevel;
    previousLevel = undefined;
    pi.setThinkingLevel(level);
  }

  // Keep the override through tool calls, automatic retries and compaction.
  pi.on("agent_settled", restore);
  pi.on("session_shutdown", restore);

  for (const level of levels) {
    pi.registerCommand(level, {
      description: `Use ${level} thinking for one request, then restore the previous level`,
      handler: async (args, ctx) => {
        const message = args.trim();
        if (!message) {
          ctx.ui.notify(`Usage: /${level} <message>`, "warning");
          return;
        }
        if (!ctx.isIdle() || previousLevel !== undefined) {
          ctx.ui.notify("Wait for the current request to finish before changing thinking.", "warning");
          return;
        }

        previousLevel = pi.getThinkingLevel();
        try {
          pi.setThinkingLevel(level);
          if (pi.getThinkingLevel() !== level) {
            restore();
            ctx.ui.notify(`The current model does not support ${level} thinking.`, "warning");
            return;
          }
          ctx.ui.notify(`Thinking: ${level} for this request only`, "info");
          pi.sendUserMessage(message);
        } catch (error) {
          restore();
          throw error;
        }
      },
    });
  }
}
