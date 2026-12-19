import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
import { Type } from "typebox";

const NOTION_API_BASE_URL = "https://api.notion.com/v1";
const NOTION_VERSION = "2022-06-28";
const DEFAULT_PAGE_SIZE = 100;

type NotionRichText = {
  plain_text?: string;
  text?: {
    content?: string;
  };
};

type NotionBlock = {
  id: string;
  type: string;
  has_children?: boolean;
  paragraph?: { rich_text?: NotionRichText[]; color?: string };
  heading_1?: { rich_text?: NotionRichText[] };
  heading_2?: { rich_text?: NotionRichText[] };
  heading_3?: { rich_text?: NotionRichText[] };
  bulleted_list_item?: { rich_text?: NotionRichText[] };
  numbered_list_item?: { rich_text?: NotionRichText[] };
  to_do?: { rich_text?: NotionRichText[]; checked?: boolean };
  toggle?: { rich_text?: NotionRichText[] };
  quote?: { rich_text?: NotionRichText[] };
  code?: { rich_text?: NotionRichText[]; language?: string };
  callout?: { rich_text?: NotionRichText[] };
  child_page?: { title?: string };
};

type NotionPage = {
  id: string;
  url?: string;
  properties?: Record<string, unknown>;
};

function getNotionHeaders() {
  const apiKey = process.env.NOTION_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Missing NOTION_API_KEY. Create a Notion integration, copy its internal integration token, and export NOTION_API_KEY before starting pi."
    );
  }

  return {
    Authorization: `Bearer ${apiKey}`,
    "Notion-Version": NOTION_VERSION,
    "Content-Type": "application/json",
  };
}

async function notionRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${NOTION_API_BASE_URL}${path}`, {
    ...init,
    headers: {
      ...getNotionHeaders(),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Notion API error (${response.status}): ${errorText}`);
  }

  return (await response.json()) as T;
}

function richTextToPlainText(richText?: NotionRichText[]) {
  if (!richText?.length) {
    return "";
  }

  return richText.map((textItem) => textItem.plain_text ?? textItem.text?.content ?? "").join("");
}

async function listBlockChildren(blockId: string) {
  const blocks: NotionBlock[] = [];
  let startCursor: string | undefined;

  for (;;) {
    const query = new URLSearchParams({ page_size: String(DEFAULT_PAGE_SIZE) });
    if (startCursor) {
      query.set("start_cursor", startCursor);
    }

    const response = await notionRequest<{
      results: NotionBlock[];
      next_cursor: string | null;
      has_more: boolean;
    }>(`/blocks/${blockId}/children?${query.toString()}`);

    blocks.push(...response.results);

    if (!response.has_more || !response.next_cursor) {
      break;
    }

    startCursor = response.next_cursor;
  }

  return blocks;
}

async function blocksToMarkdown(blocks: NotionBlock[], depth = 0): Promise<string[]> {
  const lines: string[] = [];

  for (const block of blocks) {
    const indent = "  ".repeat(depth);
    let line = "";

    switch (block.type) {
      case "paragraph":
        line = richTextToPlainText(block.paragraph?.rich_text);
        break;
      case "heading_1":
        line = `# ${richTextToPlainText(block.heading_1?.rich_text)}`;
        break;
      case "heading_2":
        line = `## ${richTextToPlainText(block.heading_2?.rich_text)}`;
        break;
      case "heading_3":
        line = `### ${richTextToPlainText(block.heading_3?.rich_text)}`;
        break;
      case "bulleted_list_item":
        line = `${indent}- ${richTextToPlainText(block.bulleted_list_item?.rich_text)}`;
        break;
      case "numbered_list_item":
        line = `${indent}1. ${richTextToPlainText(block.numbered_list_item?.rich_text)}`;
        break;
      case "to_do":
        line = `${indent}- [${block.to_do?.checked ? "x" : " "}] ${richTextToPlainText(block.to_do?.rich_text)}`;
        break;
      case "toggle":
        line = `${indent}> ${richTextToPlainText(block.toggle?.rich_text)}`;
        break;
      case "quote":
        line = `${indent}> ${richTextToPlainText(block.quote?.rich_text)}`;
        break;
      case "code": {
        const language = block.code?.language ?? "text";
        const codeText = richTextToPlainText(block.code?.rich_text);
        lines.push(`${indent}\`\`\`${language}`);
        lines.push(codeText);
        lines.push(`${indent}\`\`\``);
        line = "";
        break;
      }
      case "callout":
        line = `${indent}> ${richTextToPlainText(block.callout?.rich_text)}`;
        break;
      case "child_page":
        line = `${indent}[Child Page] ${block.child_page?.title ?? "Untitled"}`;
        break;
      default:
        line = `${indent}[Unsupported block: ${block.type}]`;
    }

    if (line) {
      lines.push(line);
    }

    if (block.has_children) {
      const childBlocks = await listBlockChildren(block.id);
      const childLines = await blocksToMarkdown(childBlocks, depth + 1);
      if (childLines.length > 0) {
        lines.push(...childLines);
      }
    }
  }

  return lines;
}

function getPageTitle(page: NotionPage) {
  const properties = page.properties ?? {};
  for (const propertyValue of Object.values(properties)) {
    if (
      typeof propertyValue === "object" &&
      propertyValue !== null &&
      "type" in propertyValue &&
      (propertyValue as { type?: string }).type === "title" &&
      "title" in propertyValue
    ) {
      return richTextToPlainText((propertyValue as { title?: NotionRichText[] }).title);
    }
  }

  return "Untitled";
}

function splitIntoChunks<T>(items: T[], size: number) {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

function textBlock(content: string) {
  return {
    type: "text" as const,
    text: {
      content: content.slice(0, 2000),
    },
  };
}

function paragraphBlock(content: string) {
  return {
    object: "block",
    type: "paragraph",
    paragraph: {
      rich_text: content ? [textBlock(content)] : [],
    },
  };
}

function headingBlock(level: 1 | 2 | 3, content: string) {
  const type = `heading_${level}` as const;
  return {
    object: "block",
    type,
    [type]: {
      rich_text: content ? [textBlock(content)] : [],
    },
  };
}

function bulletedListItemBlock(content: string) {
  return {
    object: "block",
    type: "bulleted_list_item",
    bulleted_list_item: {
      rich_text: content ? [textBlock(content)] : [],
    },
  };
}

function numberedListItemBlock(content: string) {
  return {
    object: "block",
    type: "numbered_list_item",
    numbered_list_item: {
      rich_text: content ? [textBlock(content)] : [],
    },
  };
}

function toDoBlock(content: string, checked: boolean) {
  return {
    object: "block",
    type: "to_do",
    to_do: {
      checked,
      rich_text: content ? [textBlock(content)] : [],
    },
  };
}

function quoteBlock(content: string) {
  return {
    object: "block",
    type: "quote",
    quote: {
      rich_text: content ? [textBlock(content)] : [],
    },
  };
}

function codeBlock(content: string, language = "plain text") {
  return {
    object: "block",
    type: "code",
    code: {
      language,
      rich_text: content ? [textBlock(content)] : [],
    },
  };
}

function dividerBlock() {
  return {
    object: "block",
    type: "divider",
    divider: {},
  };
}

function markdownToBlocks(markdown: string) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: Array<Record<string, unknown>> = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? "";
    const trimmedLine = line.trim();

    if (!trimmedLine) {
      index += 1;
      continue;
    }

    if (trimmedLine.startsWith("```")) {
      const language = trimmedLine.slice(3).trim() || "plain text";
      index += 1;
      const codeLines: string[] = [];
      while (index < lines.length && !(lines[index] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[index] ?? "");
        index += 1;
      }
      blocks.push(codeBlock(codeLines.join("\n"), language));
      index += 1;
      continue;
    }

    if (trimmedLine.startsWith("# ")) {
      blocks.push(headingBlock(1, trimmedLine.slice(2).trim()));
      index += 1;
      continue;
    }

    if (trimmedLine.startsWith("## ")) {
      blocks.push(headingBlock(2, trimmedLine.slice(3).trim()));
      index += 1;
      continue;
    }

    if (trimmedLine.startsWith("### ")) {
      blocks.push(headingBlock(3, trimmedLine.slice(4).trim()));
      index += 1;
      continue;
    }

    if (/^[-*] \[[ xX]\] /.test(trimmedLine)) {
      const checked = trimmedLine[3]?.toLowerCase() === "x";
      blocks.push(toDoBlock(trimmedLine.slice(6).trim(), checked));
      index += 1;
      continue;
    }

    if (/^[-*] /.test(trimmedLine)) {
      blocks.push(bulletedListItemBlock(trimmedLine.slice(2).trim()));
      index += 1;
      continue;
    }

    if (/^\d+\. /.test(trimmedLine)) {
      blocks.push(numberedListItemBlock(trimmedLine.replace(/^\d+\. /, "").trim()));
      index += 1;
      continue;
    }

    if (trimmedLine === "---") {
      blocks.push(dividerBlock());
      index += 1;
      continue;
    }

    if (trimmedLine.startsWith("> ")) {
      blocks.push(quoteBlock(trimmedLine.slice(2).trim()));
      index += 1;
      continue;
    }

    const paragraphLines = [trimmedLine];
    index += 1;
    while (index < lines.length) {
      const candidateLine = (lines[index] ?? "").trim();
      if (!candidateLine) {
        index += 1;
        break;
      }
      if (
        candidateLine.startsWith("#") ||
        candidateLine.startsWith("```") ||
        candidateLine.startsWith("> ") ||
        candidateLine === "---" ||
        /^[-*] /.test(candidateLine) ||
        /^\d+\. /.test(candidateLine)
      ) {
        break;
      }
      paragraphLines.push(candidateLine);
      index += 1;
    }
    blocks.push(paragraphBlock(paragraphLines.join(" ")));
  }

  return blocks;
}

async function searchPages(query: string) {
  const response = await notionRequest<{
    results: NotionPage[];
  }>("/search", {
    method: "POST",
    body: JSON.stringify({
      query,
      filter: {
        property: "object",
        value: "page",
      },
      sort: {
        direction: "descending",
        timestamp: "last_edited_time",
      },
    }),
  });

  return response.results.map((page) => ({
    id: page.id,
    title: getPageTitle(page),
    url: page.url ?? "",
  }));
}

async function readPage(pageId: string) {
  const page = await notionRequest<NotionPage>(`/pages/${pageId}`);
  const blocks = await listBlockChildren(pageId);
  const lines = await blocksToMarkdown(blocks);

  return {
    id: page.id,
    title: getPageTitle(page),
    url: page.url ?? "",
    markdown: lines.join("\n").trim(),
  };
}

async function createPrdPage(title: string, markdown: string, parentPageId?: string) {
  const resolvedParentPageId = parentPageId ?? process.env.NOTION_PRD_PARENT_PAGE_ID;
  if (!resolvedParentPageId) {
    throw new Error(
      "Missing parentPageId and NOTION_PRD_PARENT_PAGE_ID. Set NOTION_PRD_PARENT_PAGE_ID to the parent Notion page where PRDs should be created, or pass parentPageId explicitly."
    );
  }

  const children = markdownToBlocks(markdown);
  const initialChildren = children.slice(0, 100);
  const remainingChildren = children.slice(100);

  const page = await notionRequest<NotionPage>("/pages", {
    method: "POST",
    body: JSON.stringify({
      parent: {
        type: "page_id",
        page_id: resolvedParentPageId,
      },
      properties: {
        title: {
          title: [textBlock(title)],
        },
      },
      children: initialChildren,
    }),
  });

  for (const childChunk of splitIntoChunks(remainingChildren, 100)) {
    await notionRequest(`/blocks/${page.id}/children`, {
      method: "PATCH",
      body: JSON.stringify({ children: childChunk }),
    });
  }

  return {
    id: page.id,
    title,
    url: page.url ?? "",
  };
}

async function appendToPage(pageId: string, markdown: string) {
  const children = markdownToBlocks(markdown);
  for (const childChunk of splitIntoChunks(children, 100)) {
    await notionRequest(`/blocks/${pageId}/children`, {
      method: "PATCH",
      body: JSON.stringify({ children: childChunk }),
    });
  }

  return readPage(pageId);
}

export default function notionPrdExtension(pi: ExtensionAPI) {
  pi.registerTool({
    name: "notion_prd",
    label: "Notion PRD",
    description: "Read and write PRDs stored as Notion pages.",
    promptSnippet: "Read, search, create, and append PRD pages in Notion.",
    promptGuidelines: [
      "Use notion_prd when the user wants to search for, read, create, or update a PRD in Notion.",
      "Use notion_prd search before reading if the user refers to a PRD by name but does not provide a page ID.",
    ],
    parameters: Type.Object({
      action: Type.Union([
        Type.Literal("search"),
        Type.Literal("read"),
        Type.Literal("create"),
        Type.Literal("append"),
      ]),
      query: Type.Optional(Type.String({ description: "Search text for locating PRD pages." })),
      pageId: Type.Optional(
        Type.String({ description: "Notion page ID for reading or appending." })
      ),
      title: Type.Optional(Type.String({ description: "PRD title when creating a new page." })),
      markdown: Type.Optional(
        Type.String({ description: "Markdown-ish PRD content to create or append." })
      ),
      parentPageId: Type.Optional(
        Type.String({
          description: "Optional parent Notion page ID. Falls back to NOTION_PRD_PARENT_PAGE_ID.",
        })
      ),
    }),
    execute: async (_toolCallId, params) => {
      switch (params.action) {
        case "search": {
          if (!params.query) {
            throw new Error("query is required for action=search");
          }
          const matches = await searchPages(params.query);
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(matches, null, 2),
              },
            ],
            details: { matches },
          };
        }
        case "read": {
          if (!params.pageId) {
            throw new Error("pageId is required for action=read");
          }
          const page = await readPage(params.pageId);
          return {
            content: [
              {
                type: "text",
                text: `# ${page.title}\n\n${page.markdown}`.trim(),
              },
            ],
            details: page,
          };
        }
        case "create": {
          if (!params.title) {
            throw new Error("title is required for action=create");
          }
          if (!params.markdown) {
            throw new Error("markdown is required for action=create");
          }
          const page = await createPrdPage(params.title, params.markdown, params.parentPageId);
          return {
            content: [
              {
                type: "text",
                text: `Created PRD \"${page.title}\" (${page.id})\n${page.url}`,
              },
            ],
            details: page,
          };
        }
        case "append": {
          if (!params.pageId) {
            throw new Error("pageId is required for action=append");
          }
          if (!params.markdown) {
            throw new Error("markdown is required for action=append");
          }
          const page = await appendToPage(params.pageId, params.markdown);
          return {
            content: [
              {
                type: "text",
                text: `Updated PRD \"${page.title}\" (${page.id})\n${page.url}`,
              },
            ],
            details: page,
          };
        }
      }
    },
  });
}
