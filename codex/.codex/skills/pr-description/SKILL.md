---
name: pr-description
description: Write or shorten pull request titles and descriptions using the current repository’s template and contribution guidelines. Apply when opening a PR or editing its description.
---

# Concise PR descriptions

Use the repository’s actual PR template and keep the authored description as short as reviewers need.

Read applicable `AGENTS.md`, contribution/coding guidelines, and the current PR template before drafting. Locate templates in `.github/`, the repository root, or `docs/`; use the applicable template when multiple exist. Do not reuse a template remembered from another repository or copy one into this skill.

Inspect the final diff and available validation results. Describe the resulting change, rather than the conversation or earlier versions of the implementation. Update the title when the scope changes.

- Preserve template headings and required fields. Leave inapplicable optional sections empty unless repository instructions say otherwise. Remove drafting prompts and placeholder comments.
- For a small change, aim for one sentence describing the behavior and one short validation line. Add implementation detail only when it helps review.
- Include only checks actually run and their outcomes. State meaningful blockers briefly; do not paste logs or long test inventories.
- Omit conversational history, abandoned approaches, repeated explanations, speculative benefits, and generic filler. Include required issue links and relevant screenshots only when applicable.

Before publishing, compare the body against the template, final diff, and validation results. Preserve unrelated existing content and automation-managed footers when editing a PR. Use a structured API argument or an external temporary body file with `gh pr create/edit --body-file` to preserve real newlines. Keep temporary artifacts outside the checkout.

Creating this skill does not itself authorize opening or changing a PR; publish within the current task’s authorization.
