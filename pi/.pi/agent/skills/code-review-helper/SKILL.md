---
name: code-review-helper
description: Start a code review by loading GitHub PR context and producing neutral bullet-point summaries of what changed in each file. Use when the user asks to start a code review, begin reviewing a PR, or wants PR context for follow-up questions. This skill does not perform the review or provide findings unless the user asks later.
---

# Code Review Context

Use this skill to prepare context for a code review. The goal is to understand what changed, file by file, so the user can ask follow-up questions. Do **not** perform the review yet.

## Assumptions

- `gh` CLI is installed and authenticated.
- If the user provides only a PR number, use the current git repository.
- If the user provides a PR URL, parse the owner, repo, and PR number from the URL.
- Prefer local source files when the repository is checked out locally; use the PR diff as the source of truth for what changed.

## Workflow

1. Identify the PR URL or number. If none was provided, ask the user for it.
2. Fetch PR metadata:
   ```bash
   gh pr view <number-or-url> --json title,author,state,url,body,baseRefName,headRefName,additions,deletions,changedFiles
   ```
3. Fetch the changed file list:
   ```bash
   gh pr diff <number-or-url> --name-only
   ```
4. Fetch the diff:
   ```bash
   gh pr diff <number-or-url>
   ```
   For large PRs, save the diff to a temporary file and inspect it in chunks instead of pasting it all into the response.
5. For each changed file:
   - Inspect the relevant diff hunks.
   - Read the current local file when helpful and available.
   - Summarize only what changed in that file.
6. Present the result as a code-review context brief.

## Output Format

Start with a short PR header:

- PR: `<title>`
- Link: `<url>`
- Author: `<author>`
- Base → Head: `<baseRefName>` → `<headRefName>`
- Size: `<changedFiles>` files, `+<additions>` / `-<deletions>`

Then provide file-by-file bullets:

```markdown
## File changes

### path/to/file.ts
- Changed ...
- Added ...
- Removed ...

### path/to/another-file.tsx
- Updated ...
- Introduced ...
```

End with:

```markdown
## Ready for review questions
Ask me about any file, behavior, risk area, or implementation detail in this PR.
```

## Rules

- Do not produce review findings, approval/rejection guidance, or suggested code changes unless the user explicitly asks.
- Do not label issues as bugs, risks, blockers, nits, or recommendations during the initial context pass.
- Do not post GitHub comments unless explicitly asked.
- Do not push commits unless explicitly asked.
- Keep summaries factual and grounded in the diff.
- If a file was renamed or deleted, say so clearly.
- If the diff is too large to confidently summarize in one pass, summarize the changed file list first, then process files in batches.
