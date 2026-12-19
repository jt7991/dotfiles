# Sentry MCP for pi

This project now includes a local pi extension at `.pi/extensions/sentry-mcp`.

## Setup

You can authenticate either way:

### Option 1: Sentry MCP login flow

```bash
npx @sentry/mcp-server@latest auth login
```

Or from inside pi:

```text
/sentry-mcp-login
```

### Option 2: Token via env var

```bash
export SENTRY_MCP_ACCESS_TOKEN=your-sentry-user-token
```

You can also use:

```bash
export SENTRY_AUTH_TOKEN=your-sentry-user-token
```

Optional for self-hosted Sentry:

```bash
export SENTRY_MCP_HOST=sentry.example.com
```

## Notes

- The extension talks to the official Sentry MCP server package: `@sentry/mcp-server`
- pi exposes a single tool named `sentry_mcp`
- `sentry_mcp.tool` must be the exact Sentry MCP tool name
- `sentry_mcp.arguments` is forwarded to that MCP tool unchanged
- If no token env var is set, the extension relies on the login state created by `auth login`

After changing auth or env vars, restart pi or run `/reload`.
