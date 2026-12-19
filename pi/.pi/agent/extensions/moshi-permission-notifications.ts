import type {
  ExtensionAPI,
  ExtensionContext,
} from "@earendil-works/pi-coding-agent"
import { spawn } from "node:child_process"

const helperBinary = "/opt/homebrew/bin/moshi-hook"
const permissionPromptChannel = "permissions:ui_prompt"

type PermissionPrompt = {
  requestId?: unknown
  surface?: unknown
  value?: unknown
  message?: unknown
  agentName?: unknown
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : ""
}

export default function moshiPermissionNotifications(pi: ExtensionAPI): void {
  let sessionContext: ExtensionContext | undefined

  pi.on("session_start", (_event, ctx) => {
    sessionContext = ctx
  })

  const unsubscribe = pi.events.on(permissionPromptChannel, (data) => {
    if (!sessionContext || !data || typeof data !== "object") return

    const prompt = data as PermissionPrompt
    const surface = stringValue(prompt.surface) || "permission"
    const value = stringValue(prompt.value)
    const message = stringValue(prompt.message) || value || `Approve ${surface}`
    const sessionManager = sessionContext.sessionManager

    const payload = {
      hook_event_name: "PermissionRequest",
      session_id: sessionManager.getSessionId(),
      transcript_path: sessionManager.getSessionFile() ?? "",
      cwd: sessionContext.cwd,
      model: sessionContext.model?.id ?? "",
      event: {
        message,
        tool_name: surface,
        tool_input: value,
        agent_name: stringValue(prompt.agentName),
      },
      tool_name: surface,
      tool_use_id: stringValue(prompt.requestId),
    }

    try {
      const child = spawn(helperBinary, ["pi-hook"], {
        stdio: ["pipe", "ignore", "ignore"],
        detached: true,
      })
      child.stdin.end(JSON.stringify(payload))
      child.unref()
    } catch {
      // Permission checks must continue even when Moshi is unavailable.
    }
  })

  pi.on("session_shutdown", () => {
    sessionContext = undefined
    unsubscribe()
  })
}
