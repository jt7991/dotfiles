import { homedir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI, ExtensionCommandContext } from "@earendil-works/pi-coding-agent";

const BTW_COMMAND = join(homedir(), "bin", "btw");

type LaunchOptions = {
  context: boolean;
  here: boolean;
  session: boolean;
  thinking?: string;
};

function parseLeadingOptions(args: string, defaults: LaunchOptions): { options: LaunchOptions; prompt: string } {
  const options = { ...defaults };
  let prompt = args.trim();

  while (true) {
    const shortMatch = prompt.match(/^-([hcs]+)(?:\s+|$)/);
    if (shortMatch) {
      options.here ||= shortMatch[1].includes("h");
      options.context ||= shortMatch[1].includes("c");
      options.session ||= shortMatch[1].includes("s");
      prompt = prompt.slice(shortMatch[0].length).trim();
      continue;
    }

    const optionMatch = prompt.match(/^--(context|here|session|off|minimal|low|medium|high|xhigh|max|better)(?:\s+|$)/);
    if (!optionMatch) {
      break;
    }

    if (optionMatch[1] === "context") {
      options.context = true;
    } else if (optionMatch[1] === "here") {
      options.here = true;
    } else if (optionMatch[1] === "session") {
      options.session = true;
    } else {
      options.thinking = optionMatch[1] === "better" ? "high" : optionMatch[1];
    }
    prompt = prompt.slice(optionMatch[0].length).trim();
  }

  if (options.here) {
    options.session = true;
  }

  return { options, prompt };
}

export default function (pi: ExtensionAPI) {
  async function launch(args: string, ctx: ExtensionCommandContext, defaults: LaunchOptions): Promise<void> {
    const { options, prompt } = parseLeadingOptions(args, defaults);
    if (!prompt) {
      ctx.ui.notify("Usage: /btw[:high][:session] [-hcs|--here|--context|--session] [--medium|--xhigh|...] <prompt>", "warning");
      return;
    }

    const contextSession = options.context ? ctx.sessionManager.getSessionFile() : undefined;
    if (options.context && !contextSession) {
      ctx.ui.notify("Cannot inject context from an ephemeral Pi session.", "error");
      return;
    }

    const commandArgs = [
      ...(options.thinking ? [`--${options.thinking}`] : []),
      ...(options.session ? ["--session"] : []),
      ...(options.here ? ["--here"] : []),
      ...(contextSession ? ["--context-session", contextSession] : []),
      "--",
      prompt,
    ];
    const result = await pi.exec(BTW_COMMAND, commandArgs, { cwd: ctx.cwd });
    const output = [result.stdout.trim(), result.stderr.trim()].filter(Boolean).join("\n");

    if (result.code !== 0) {
      ctx.ui.notify(output || `btw exited with status ${result.code}`, "error");
      return;
    }

    ctx.ui.notify(output || "Started BTW.", "info");
  }

  pi.registerCommand("btw", {
    description: "Run a Sol task. Use --here for a current-tab session or --context to fork this Pi context.",
    handler: async (args, ctx) => launch(args, ctx, { context: false, here: false, session: false }),
  });

  pi.registerCommand("btw:high", {
    description: "Run a Sol task with high thinking. Supports --here and --context.",
    handler: async (args, ctx) => launch(args, ctx, { context: false, here: false, session: false, thinking: "high" }),
  });

  pi.registerCommand("btw:session", {
    description: "Open an interactive Sol session. Use --here for the current tab or --context to fork this context.",
    handler: async (args, ctx) => launch(args, ctx, { context: false, here: false, session: true }),
  });

  pi.registerCommand("btw:high:session", {
    description: "Open an interactive Sol session with high thinking. Supports --here and --context.",
    handler: async (args, ctx) => launch(args, ctx, { context: false, here: false, session: true, thinking: "high" }),
  });
}
