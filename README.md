# Dotfiles
This is a repo of my personal dotfiles. Uses stow to manage symlinks: https://www.gnu.org/software/stow/manual/stow.html

## Restore a Mac

`Brewfile` records installed Homebrew packages, applications, and global npm
tools. Review it before running `brew bundle install --file=~/dotfiles/Brewfile`;
it is a machine snapshot, not a minimal dependency list. Some third-party taps
may require Homebrew trust approval. Oh My Zsh, NVM (Node 22), Rust, Bun, Deno,
Pi, Herdr, Ghostty, Hammerspoon, Voxtype, Bitwarden Secrets Manager (`bws`),
and the studio launchers' backing checkouts still need their own installations. Install Xcode command line tools
for the SketchyBar calendar helper.

Packages mirror paths under `$HOME`. Preview the packages you want first:

```sh
cd ~/dotfiles
stow --target="$HOME" --no-folding --simulate \
  zsh git ghostty kitty tmux lazygit jj cmux zellij colima herdr \
  hammerspoon sketchybar scripts codex claude opencode agents pi \
  kanata nvim skhd yabai
```

Back up conflicting existing files, then repeat without `--simulate`.
Do not use `--adopt` for routine restoration. The `hypr` package and Kanata's
systemd service are for Linux; select platform-specific packages as needed.
Kitty and tmux configuration is included directly rather than requiring their
older separate repositories.

Shell credentials belong in `~/.zshrc.local` (`chmod 600 ~/.zshrc.local`), which
the tracked `.zshrc` sources last. Restore those credentials privately; they are
not in this repository. Authenticate agent tools separately. Codex's tracked
configuration omits app-generated MCP paths, project trust, and hook trust
hashes; the app can regenerate those. Personal agent guidance is preserved
under `scripts/.local/share/finni-agent-setup`, with relative links for the
global instruction files. Runtime state and one-off data scripts are excluded.

Some scripts, launch agents, Colima mounts, and configs contain Jacob's home
path, local checkout paths, or machine-specific IDs. Review those on another
machine, especially the T3 server's Tailscale bind address and Node path.

### macOS services

`launchagents` is separate so restoring other configs does not enable background
jobs. Review the plists and install their dependencies before stowing it. Then
enable only the desired jobs, for example:

```sh
stow --target="$HOME" --no-folding --simulate launchagents
# After resolving conflicts, repeat without --simulate, then:
launchctl bootstrap "gui/$(id -u)" \
  "$HOME/Library/LaunchAgents/com.jacobtraunero.codex-auto-reset.plist"
```

Start Homebrew-managed services individually as needed (`colima`, `sketchybar`,
`yabai`, and `skhd`). Grant Hammerspoon Accessibility permission and the calendar
helper calendar access in System Settings. Build the calendar helper before
using the SketchyBar calendar item:

```sh
cd ~/.config/sketchybar/helpers
mkdir -p CalendarWidget.app/Contents/MacOS
swiftc calendar.swift -o CalendarWidget.app/Contents/MacOS/calendar-widget \
  -framework AppKit -framework EventKit
codesign --force --deep --sign - CalendarWidget.app
```

The calendar source ID in `plugins/calendar.sh` is machine-specific. Run the
helper with `--list` to write available source IDs to
`~/.cache/sketchybar/calendar-sources.json`, then update it locally.

### Check before committing

```sh
gitleaks dir . --redact
git diff --cached --check
```

Keep authentication files, environment secrets, sessions, caches, logs, and
generated binaries outside version control.

## Pi and agent skills

Packages mirror paths under `$HOME`: `pi/.pi/` and `agents/.agents/`.
Use actual dot-prefixed directories, not Stow's `--dotfiles` option.

```sh
stow --dir="$HOME/dotfiles" --target="$HOME" --no-folding --simulate pi agents
stow --dir="$HOME/dotfiles" --target="$HOME" --no-folding pi agents
```

`--no-folding` keeps runtime directories in home rather than symlinking whole
folders into this repository. Back up existing configurations before resolving
conflicts; `--adopt` moves existing files into the package and overwrites its
copies, so it is only for deliberate imports, not routine setup.

Included: settings, MCP server configuration (not OAuth credentials), custom
extensions, skills, and the skills lockfile. Credentials, sessions, trust state,
logs, caches, installed packages, binaries, and sounds remain local and untracked.
Do not put credentials directly in tracked configuration.

### Local dependencies

Install Pi separately. The settings reference a local checkout of
`https://github.com/gotgenes/pi-packages.git` at
`~/.pi/agent/local/pi-packages`; restore that checkout and follow its setup
instructions on a new machine. Other Pi packages are listed in `settings.json`.

Custom MCP extensions require their npm dependencies. Install these beside the
tracked source so imports also resolve through Stow symlinks:

```sh
(cd ~/dotfiles/pi/.pi/agent/extensions/mcp-bridge && npm ci)
(cd ~/dotfiles/pi/.pi/extensions/sentry-mcp && npm ci)
```

On the original machine, ignored `node_modules` symlinks reuse the existing
installations in `~/.pi`. Git and Stow both ignore those dependency directories.
The Impeccable platform binary is also local; its launcher handles downloading
it when needed. Skills referring to `fin` and `kms` use the `scripts` package; Herdr still
requires a separate installation.

Some extensions contain machine-specific paths; review them on another machine.
After changing configuration, use `/reload` in running Pi sessions.
