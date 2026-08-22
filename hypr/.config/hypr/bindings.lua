-- Personal keybindings, loaded after Omarchy's defaults.

local function rebind(keys, description, dispatcher, options)
  hl.unbind(keys)
  o.bind(keys, description, dispatcher, options)
end

-- Applications.
o.bind("SUPER + B", "Browser", { omarchy = "browser" })
rebind("SUPER + SHIFT + B", "Browser (private)", { omarchy = "browser --private" })
o.bind("SUPER + M", "Music", { omarchy = "spotify" })
o.bind("SUPER + N", "Editor", { omarchy = "editor" })
o.bind("SUPER + D", "Docker", { tui = "lazydocker" })
o.bind("SUPER + A", "Gemini", { webapp = "https://gemini.google.com/app" })
rebind("SUPER + SHIFT + A", "Grok", { webapp = "https://grok.com" })
o.bind("SUPER + Y", "YouTube", { webapp = "https://youtube.com/" })
rebind("SUPER + SHIFT + G", "Google Messages", {
  webapp = "https://messages.google.com/web/conversations",
  focus = true,
})

-- Vim-style focus and movement.
for key, direction in pairs({ H = "l", J = "d", K = "u", L = "r" }) do
  rebind("ALT + SHIFT + " .. key, "Focus window " .. direction, hl.dsp.focus({ direction = direction }))
  o.bind("SUPER + SHIFT + " .. key, "Swap window " .. direction, hl.dsp.window.swap({ direction = direction }))
end

-- Workspace navigation.
rebind("SUPER + RIGHT", "Next workspace", hl.dsp.focus({ workspace = "e+1" }))
rebind("SUPER + LEFT", "Previous workspace", hl.dsp.focus({ workspace = "e-1" }))

for key, workspace in pairs({ U = "1", I = "2", O = "3", Y = "4", ["5"] = "5" }) do
  rebind("ALT + SHIFT + " .. key, "Switch to workspace " .. workspace, hl.dsp.focus({ workspace = workspace }))
end

for key, workspace in pairs({ U = "1", I = "2", O = "3", Y = "4" }) do
  rebind("SUPER + SHIFT + " .. key, "Move window to workspace " .. workspace, hl.dsp.window.move({ workspace = workspace }))
end

-- SUPER+SHIFT+5 is already an Omarchy default. Keep the alternate shortcut
-- from the old config as well.
rebind("SUPER + SHIFT + P", "Move window to workspace 5", hl.dsp.window.move({ workspace = "5" }))

-- Window controls.
rebind("SUPER + SHIFT + F", "Full screen", hl.dsp.window.fullscreen({ mode = "fullscreen" }))
o.bind("SUPER + SHIFT + T", "Toggle window floating/tiling", hl.dsp.window.float({ action = "toggle" }))
rebind("SUPER + S", "Toggle window split", hl.dsp.layout("togglesplit"))

-- Personal utilities.
o.bind("ALT + SHIFT + T", "Toggle Handy transcription", "pkill -USR2 handy")
rebind("SUPER + CTRL + K", "Toggle Kanata", "/home/jakey/.local/bin/toggle-kanata")
