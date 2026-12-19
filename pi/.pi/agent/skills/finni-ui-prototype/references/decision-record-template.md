# Prototype decision record template

Use only the sections relevant to the decision. Match the surrounding document's heading levels and style.

````md
## Frontend decision: <decision name>

**Status:** Decided  
**Date:** YYYY-MM-DD  
**Requirement:** <requirement, issue, or PRD section when known>

- Location: <app → page → region>
- <Decision group>: <selected option>
- <Decision group>: <selected option>
- Permissions or states: <selected behavior when relevant>

### Selected markup and copy

- Section heading: **<exact text>**
- Control label: **<exact text>**
- Explanatory text: **<exact text>**
- Conditional states: <what appears or intentionally does not appear>

### Selected component structure

```tsx
<Component meaningfulProp="value">
  <Component>
    Exact visible copy
  </Component>
</Component>
```

Keep this skeleton limited to the selected UI's component hierarchy, meaningful layout props, and exact visible copy. Do not include data fetching, mutations, hooks, form wiring, types, or speculative production architecture.

### Rationale

<Why this direction was selected.>

### Alternatives considered

- **<Option>** — <why it was rejected>.

### Unresolved details

- <Only include decisions that remain open.>
````

## Recording rules

- Preserve exact approved UI copy, capitalization, and punctuation.
- Describe selections by their prototype option names.
- Distinguish decided behavior from assumptions and unresolved details.
- Prefer one canonical feature note over duplicate handoff documents.
- Do not rely on a local prototype URL as durable documentation.
- Do not add implementation pseudocode unless the user requests it.
