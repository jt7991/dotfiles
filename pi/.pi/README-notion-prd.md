# Notion PRD Pi tool

Project-local Pi extension: `.pi/extensions/notion-prd.ts`

## What it does

Adds a `notion_prd` tool with these actions:

- `search` — find Notion pages by name
- `read` — read a PRD page into markdown-like text
- `create` — create a new PRD page under a parent page
- `append` — append more content to an existing PRD

## Required environment variables

```bash
export NOTION_API_KEY="secret_..."
export NOTION_PRD_PARENT_PAGE_ID="your-parent-page-id"
```

`NOTION_PRD_PARENT_PAGE_ID` is optional if you always pass `parentPageId` to `create`.

## Load it in pi

Because it lives in `.pi/extensions/`, pi should auto-discover it in this repo.

If pi is already open, run:

```text
/reload
```

## Example prompts inside pi

- `Search Notion PRDs for onboarding flow`
- `Read the Notion PRD with page id <page-id>`
- `Create a Notion PRD titled 'Parent Portal Messaging' with this content: ...`
- `Append this decision log to Notion PRD page <page-id>: ...`

## How to get a Notion API key

1. Go to: https://www.notion.so/profile/integrations
2. Click **New integration**.
3. Choose the workspace that contains your PRDs.
4. Give it a name like `pi-prd-tool`.
5. Create the integration.
6. Copy the **Internal Integration Token**.
7. Export it before launching pi:

```bash
export NOTION_API_KEY="secret_..."
```

## Important: give the integration access to your PRD pages

Creating the integration is not enough.

You must also share the parent PRD page (or relevant PRD pages) with the integration:

1. Open the Notion page that stores your PRDs.
2. Click **Share**.
3. Invite your integration (`pi-prd-tool` or whatever you named it).
4. Grant access.

Without that, Notion will return permission errors or empty search results.

## Finding the parent page ID

Open the parent page in Notion. The URL contains the page ID near the end. Use that as `NOTION_PRD_PARENT_PAGE_ID`.

Example:

```text
https://www.notion.so/Workspace/My-PRDs-1234567890abcdef1234567890abcdef
```

Page ID:

```text
1234567890abcdef1234567890abcdef
```
