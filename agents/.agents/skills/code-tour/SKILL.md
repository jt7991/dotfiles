---
name: code-tour
description: Generate a standalone HTML code tour for a PR, branch, or current branch, with a table of contents, explanatory snippets, and curated Monaco side-by-side diffs for the important changed lines. Use when the user asks for a code tour, code walkthrough, PR walkthrough, or high-level explanation of changed code.
---

Create a **tour**: a high-level, readable walkthrough of the changed code, saved as one standalone HTML file.

## Plain-language writing rules

Write for an engineer who is unfamiliar with the feature.

- Explain what happens before explaining implementation details.
- Use short sentences, usually under 20 words.
- Make one claim per paragraph.
- Prefer concrete subject-verb-object phrasing.
- Avoid jargon unless it is an actual code identifier.
- Define unavoidable terms on first use. For example, define `fanout` as sending realtime events and notifications.
- Avoid vague words such as “boundary,” “canonical,” “orchestration,” “semantics,” and “hydrate.” State the concrete behavior instead.
- Do not repeat the same explanation in Overview, Before/After, and walkthrough sections.
- Keep each walkthrough introduction under 100 words.
- Keep each diff caption to two short sentences.
- Use bullets for multiple conditions or steps.
- Prefer examples over abstract descriptions.
- Include a small glossary when three or more specialized terms are unavoidable.

Describe each section in this order:

1. What changed?
2. Why is it needed?
3. What happens at runtime?
4. What should the reviewer verify?

Before finishing, perform a clarity edit:

- Remove unnecessary adjectives and adverbs.
- Replace abstract nouns with actions.
- Split long sentences.
- Remove details already visible in the code.
- Verify the tour makes sense without opening the source files.

## Process

### 1. Pin the subject

Identify what the user wants toured:

- **PR**: use the supplied PR URL/number with `gh pr view` and `gh pr diff`.
- **Named branch/ref**: compare it against its merge base with the default branch.
- **Current branch**: compare `HEAD` against the merge base with the upstream/default branch.

Before reading deeply, capture:

- title, branch/ref, PR URL if any
- base ref and exact diff command
- changed files and diffstat
- the PR description/body
- review comments and general conversation comments, including their authors and file/line references when available

If touring a PR requires changing branches, first check `git status --short`. If the checkout is dirty, ask before switching; otherwise inspect the PR diff and note that local file context may be limited.

**Completion criterion:** the subject, base ref, diff command, commits, and changed-file list are known, or the user has answered the one missing piece.

### 2. Build the tour map

For a PR, preserve the PR description as source context in the tour's Overview. Collect review and conversation comments with `gh` or the available GitHub API. Map comments with file/line references to the nearest relevant diff or static context block. Keep each mapped comment beside that code block. Place comments without a precise code location in the nearest related walkthrough section or in a clearly labeled comments callout; do not omit them.

Read the diff first, then read the changed source files and nearby callers/tests/routes/types needed to explain the flow. Skip generated files, lockfiles, vendored files, and pure formatting churn unless they matter to the story.

Group the change into 3-7 tour sections around the points a reviewer needs to understand, not file order. Prefer vertical slices: each section should state one concrete claim about what changed, then follow that claim across the files and layers that implement it. Good section shapes:

- a new route now accepts a field: API contract, validation, service logic, and tests
- a user flow now behaves differently: entry point, state transition, UI rendering, and side effect
- persistence now changes in a specific way: model/schema, write path, read path, and migration or tests
- a safety rule moved or tightened: caller, business logic guard, error behavior, and verification
- a refactor preserves behavior: old shape, new shape, call sites, and tests proving equivalence

Use layer-only sections, such as data model or UI rendering, only when that layer is the main point of the change.

**Completion criterion:** the tour map has 3-7 vertical slices where possible, each slice has a clear point, and every changed source file is either assigned to a slice or explicitly skipped with a reason.

### 3. Select explanatory snippets and important diff hunks

Choose only the code needed to explain the change. Prefer complete small functions, type definitions, route handlers, state transitions, or test cases.

Use two presentation types:

1. **Curated Monaco diff hunks** for important changed code. Extract the exact before and after text from the pinned base and head—not reconstructed versions. Include enough unchanged context to understand the change, usually 3-8 surrounding lines. A hunk should usually contain 5-30 lines per side and should not exceed 50 lines unless the entire block is essential.
2. **Static Highlight.js snippets** for nearby context that did not itself change but is needed to understand a caller, type, route, or data flow.

Do not embed a full PR diff or full source files. For a newly added file, show only the important added block with an empty original side. For deleted code, show only the important deleted block with an empty modified side. Omit repetitive call-site, fixture, generated, and formatting-only hunks unless they materially explain behavior.

For every selected Monaco hunk, record:

- file path
- original and modified line ranges
- syntax language (`typescript`, `tsx`, `javascript`, `sql`, `python`, `go`, `bash`, etc.)
- exact original and modified text
- why the change matters

For every static snippet, record its file path, line range, language, and explanatory purpose.

**Completion criterion:** every materially changed tour section has at least one curated Monaco hunk, any static snippet adds context not already visible in a diff, and every visual has a path/range and explanation.

### 4. Write the HTML file

Save the file as `code-tour-<slug>.html` under `~/.pi/agent/code-tours/` unless the user gave a path. This is the default directory served by the Tailscale publisher. The slug should come from the PR number, branch name, or current branch.

The HTML must include:

- `<title>` and visible `<h1>` naming the tour
- a table of contents linking to every major section
- an Overview with the change's purpose, the PR description/body, and review strategy
- a Before/After Behavior section describing the user-visible or system-level change
- a Change Map listing changed files by role
- concept-oriented walkthrough sections with curated diff hunks and only necessary static context snippets
- inline review-hotspot callouts beside the related diff or context snippet, naming high-leverage files/lines to inspect without turning them into findings
- PR comment callouts beside the related diff or context snippet, preserving the comment author, text, and file/line reference when available
- a short “How to read/test this” section
- Highlight.js CSS/JS and `hljs.highlightAll()` when static snippets are present
- Monaco Diff Editor loaded from a pinned CDN version, with its worker URL configured for a standalone HTML file

#### Highlight.js static snippet requirements

When static snippets are present, include a pinned Highlight.js stylesheet in the document head and load the script before calling `hljs.highlightAll()`:

```html
<link
  rel="stylesheet"
  href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/styles/github-dark.min.css"
>
<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js"></script>
<script>hljs.highlightAll();</script>
```

Use `language-*` classes on escaped static snippets so Highlight.js can pick the grammar:

```html
<pre><code class="language-typescript">escaped code here</code></pre>
```

#### Monaco diff requirements

- Use `monaco.editor.createDiffEditor` with `renderSideBySide: true`, `readOnly: true`, `originalEditable: false`, synchronized scrolling, minimaps disabled, and a syntax-aware language model for each side.
- Render only the selected before/after hunk strings. Never initialize Monaco with an entire file merely to display one change.
- Label each editor with the file path, original/modified line ranges, and why the hunk matters.
- Preserve meaningful source line numbers by offsetting the original and modified editors independently from their recorded starting lines.
- Give each model a unique in-memory URI and initialize editors lazily when their section is opened or enters the viewport.
- Size each editor from the selected hunk's line count, with a reasonable maximum height; do not create page-sized editors.
- Serialize hunk data safely into JavaScript (for example, JSON serialization with `<` escaped) rather than interpolating source directly into a `<script>` block.
- For added code, use an empty original model; for deleted code, use an empty modified model.

#### Monaco reference implementation

Use this data shape for each curated hunk. `original` and `modified` must be exact source text extracted from the pinned refs:

```javascript
{
  id: "matching-rules",
  path: "packages/backend/src/services/ExampleService.ts",
  language: "typescript",
  oldStart: 120,
  oldEnd: 142,
  newStart: 128,
  newEnd: 156,
  original: "exact reviewed source...",
  modified: "exact current source...",
  why: "Why this hunk matters to the tour."
}
```

When generating HTML with Python, serialize the array instead of interpolating source into JavaScript. Escaping `<` prevents source containing `</script>` from terminating the script block:

```python
hunks_json = (
    json.dumps(hunks)
    .replace("<", "\\u003c")
    .replace("\u2028", "\\u2028")
    .replace("\u2029", "\\u2029")
)

html_page = f'''<script>
window.__TOUR_HUNKS__ = {hunks_json};
</script>'''
```

Use a pinned Monaco version and configure its worker before loading `vs/loader.js`:

```html
<script>
  const workerSource = `
    self.MonacoEnvironment = {
      baseUrl: "https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/"
    };
    importScripts(
      "https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/base/worker/workerMain.js"
    );
  `;
  const workerUrl = URL.createObjectURL(
    new Blob([workerSource], { type: "text/javascript" })
  );
  window.MonacoEnvironment = { getWorkerUrl: () => workerUrl };
</script>
<script src="https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/loader.js"></script>
```

A diff card can be initially collapsed. Initialize its editor only after it is opened and approaches the viewport:

```html
<details class="diff-card" data-hunk="matching-rules">
  <summary>
    <code>packages/backend/src/services/ExampleService.ts</code>
    <span>reviewed 120–142 → current 128–156</span>
  </summary>
  <p>Why this hunk matters.</p>
  <div id="editor-matching-rules" class="diff-editor"></div>
</details>
```

```javascript
const hunksById = new Map(window.__TOUR_HUNKS__.map((hunk) => [hunk.id, hunk]));
const initializedHunks = new Set();
let monacoReady;

function loadMonaco() {
  if (!monacoReady) {
    monacoReady = new Promise((resolve) => {
      require.config({
        paths: {
          vs: "https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs",
        },
      });
      require(["vs/editor/editor.main"], resolve);
    });
  }
  return monacoReady;
}

async function initializeDiff(details) {
  const hunkId = details.dataset.hunk;
  if (!details.open || initializedHunks.has(hunkId)) {
    return;
  }
  initializedHunks.add(hunkId);

  await loadMonaco();
  const hunk = hunksById.get(hunkId);
  const container = document.getElementById(`editor-${hunkId}`);
  const originalLineCount = hunk.original ? hunk.original.split("\n").length : 1;
  const modifiedLineCount = hunk.modified ? hunk.modified.split("\n").length : 1;
  const lineCount = Math.max(originalLineCount, modifiedLineCount);
  container.style.height = `${Math.min(620, Math.max(250, lineCount * 20 + 75))}px`;

  const originalModel = monaco.editor.createModel(
    hunk.original,
    hunk.language,
    monaco.Uri.parse(`inmemory://tour/${hunkId}/reviewed`)
  );
  const modifiedModel = monaco.editor.createModel(
    hunk.modified,
    hunk.language,
    monaco.Uri.parse(`inmemory://tour/${hunkId}/current`)
  );
  const diffEditor = monaco.editor.createDiffEditor(container, {
    renderSideBySide: true,
    readOnly: true,
    originalEditable: false,
    automaticLayout: true,
    minimap: { enabled: false },
    renderOverviewRuler: false,
    scrollBeyondLastLine: false,
    diffWordWrap: "on",
    wordWrap: "on",
  });

  diffEditor.setModel({ original: originalModel, modified: modifiedModel });
  diffEditor.getOriginalEditor().updateOptions({
    lineNumbers: (line) => String(line + hunk.oldStart - 1),
  });
  diffEditor.getModifiedEditor().updateOptions({
    lineNumbers: (line) => String(line + hunk.newStart - 1),
  });
}

for (const details of document.querySelectorAll("details.diff-card")) {
  details.addEventListener("toggle", () => initializeDiff(details));
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        initializeDiff(details);
      }
    },
    { rootMargin: "300px" }
  );
  observer.observe(details);

  if (details.open) {
    initializeDiff(details);
  }
}
```

Important generator pitfall: the generated JavaScript must contain `split("\\n")`, not a literal newline between the quotes. If the HTML itself is assembled inside a Python string, write `split("\\\\n")` in the Python template so the emitted JavaScript remains syntactically valid. Inspect the generated HTML around this line before opening it.

Static context blocks must escape source as HTML and use semantic captions:

```html
<figure>
  <figcaption><code>packages/app/file.ts:12-31</code> — why this context matters</figcaption>
  <pre><code class="language-typescript">escaped code here</code></pre>
</figure>
```

Keep Monaco hunks near the prose that explains them; do not collect all files into a full-diff appendix. Place each review-hotspot callout directly beside the diff or context snippet it describes, so the reader does not need to navigate to a separate section. Place each PR comment callout directly beside the code block it discusses, using a distinct visual style and labeling the author and source. Do not add detached Review Hotspots or PR Comments sections at the bottom.

**Completion criterion:** the HTML file exists, contains the required sections, uses Monaco for each important changed hunk, and does not embed full files or an uncurated full diff.

### 5. Verify and publish the tour

Check the generated file before reporting back:

- required sections are present, including Before/After Behavior, and each review hotspot appears beside the relevant diff or context snippet
- the PR description is included in the Overview and every PR comment is either placed beside its referenced code or included in the nearest related walkthrough comments callout
- TOC anchors match headings
- every Monaco editor contains only its selected important hunk, not a full file
- Monaco editors render side by side with syntax-highlighted tokens and correct before/after line offsets
- added/deleted hunks render correctly with one empty side
- static code snippets are escaped, not interpreted as markup
- Highlight.js assets are present only when static snippets require them
- skipped changed files and omitted repetitive hunks are accounted for

Do not open a browser or use Playwright while generating or verifying the tour. Verify the generated HTML statically by inspecting its markup and scripts. Check that the lazy-initialization code, Monaco options, serialized hunk data, and asset URLs are present and syntactically valid.

After static verification, publish the final HTML through Tailscale:

```bash
bash ~/.agents/skills/code-tour/scripts/publish-code-tour.sh /absolute/path/to/code-tour.html
```

The helper copies only the tour into `~/.pi/agent/code-tours`. It reuses a healthy HTTP server or starts one bound only to the machine's Tailscale IP. It checks the exact URL and prints it. Do not serve the source directory, home directory, repository, or notes directory. If the tour changes after publishing, run the helper again. Since the default output directory is already `~/.pi/agent/code-tours`, this step primarily ensures the server is running and verifies the exact URL. A tour is not complete until its Tailscale URL responds successfully.

After publishing, open the finished local HTML file once in the user's default browser. Do not use that browser session for testing or make further changes based on browser inspection unless the user explicitly asks.

**Completion criterion:** static verification has passed, the Tailscale URL responds successfully, the finished tour has been opened once in the user's default browser, and the final response includes the local HTML path, Tailscale URL, toured subject/base, omitted diff categories, and any known limitations.
