# Codex auto-reset

An independent macOS LaunchAgent checks Codex once per minute. It redeems the earliest-expiring available full-reset credit only when:

- Its expiration is in the next five minutes, not already past.
- Codex reports used allowance in the five-hour or weekly window.

It never purchases resets. Redeeming a full reset refreshes both windows and changes the weekly reset date. Your Mac must be awake, logged in, and online during the five-minute window; this job does not wake it.

The client uses the installed Codex app-server and its existing login. It does not read or copy credentials. Retry keys are saved before redemption requests so a timed-out request can be retried safely. A definitive `nothingToReset` result permits a new attempt on a later poll. macOS notifications report successful redemptions and errors; allow notifications from Script Editor/osascript if macOS prompts. Errors also appear in the logs.

SketchyBar only reads usage through `codex_client.py`; it never runs the redemption script.

## Files

- Job: `~/Library/LaunchAgents/com.jacobtraunero.codex-auto-reset.plist`
- Retry state: `~/.local/state/codex-auto-reset/state.json` (do not delete while a redemption may be in flight)
- Logs: `~/Library/Logs/codex-auto-reset{,.error}.log`

## Safe validation (no redemptions)

```sh
/usr/bin/python3 ~/.local/share/codex-auto-reset/codex_auto_reset.py --dry-run
/usr/bin/python3 -m unittest discover -s ~/.local/share/codex-auto-reset/tests -v
```

All test API calls are mocked. Dry-run makes only a usage-read request and does not save retry state or redeem credits.

## Disable / re-enable

```sh
launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/com.jacobtraunero.codex-auto-reset.plist
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.jacobtraunero.codex-auto-reset.plist
```

Remove the plist after disabling to prevent loading again at login.
