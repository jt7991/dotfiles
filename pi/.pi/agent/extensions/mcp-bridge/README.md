# Pi MCP bridge

Global Pi extension that exposes Notion, Pylon, and Playwright MCP servers as Pi tools.

## Tools

- `notion_mcp` / `pylon_mcp` / `playwright_mcp`: generic wrappers. Pass `{ "tool": "<mcp tool>", "arguments": { ... } }`.
- Claude-style aliases used by the Finni oncall skill:
  - `mcp__pylon__get_me`
  - `mcp__pylon__get_issue`
  - `mcp__pylon__get_issue_messages`
  - `mcp__playwright__browser_close`
  - `mcp__playwright__browser_navigate`
  - `mcp__playwright__browser_wait_for`
  - `mcp__playwright__browser_console_messages`
  - `mcp__playwright__browser_network_requests`
  - `mcp__playwright__browser_run_code`
  - `mcp__playwright__browser_snapshot`
  - `mcp__playwright__browser_take_screenshot`

## Commands

- `/notion-mcp-tools` connects to Notion and lists available tools. First run may open Notion OAuth in a browser.
- `/pylon-mcp-tools` connects to Pylon and lists available tools. First run may open Pylon OAuth in a browser.
- `/playwright-mcp-tools` connects to Playwright and lists available tools.

Reload Pi with `/reload` after changes.
