---
name: github-pr
description: Fetch and reference GitHub pull requests using the gh CLI. Use when the user provides a GitHub PR URL, PR number, or asks to inspect, summarize, review, or reference a PR.
---

# GitHub PR

Use this skill to inspect GitHub pull requests.

## Assumptions

- `gh` CLI is installed and authenticated.
- If the user provides only a PR number, use the current git repository.
- If the user provides a URL, parse owner, repo, and number from the URL.

## Workflow

1. Identify the PR number and repository.
2. Fetch PR metadata:
   ```bash
   gh pr view <number> --json title,author,state,url,body,baseRefName,headRefName,commits,reviews,comments
   ```
3. Fetch changed files:
   ```bash
   gh pr diff <number> --name-only
   ```
4. Fetch the diff when needed:
   ```bash
   gh pr diff <number>
   ```
5. If reviewing, inspect relevant source files locally when available.
6. Summarize with:
   - PR title and link
   - Purpose
   - Key changes
   - Risks
   - Open questions
   - Relevant files

## Rules

- Do not post GitHub comments unless explicitly asked.
- Do not push commits unless explicitly asked.
- Prefer source-aware review over diff-only review when the repo is checked out locally.
