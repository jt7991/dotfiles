---
name: finni-ui-prototype
description: Build temporary frontend prototypes in Finni apps with multiple named UI options and a development-only in-browser switcher, then record selected directions for later implementation. Use when comparing layouts, workflows, information hierarchy, fixture scenarios, or component alternatives, or when documenting the chosen prototype. Excludes backend work and Git commits by default.
---

# Finni UI Prototype

Build throwaway frontend code that answers a specific design question by letting the user compare multiple options in the running Finni application.

This skill creates prototype code only when invoked for a concrete prototype request. Do not add prototype infrastructure merely because this skill has been installed.

## Non-negotiable defaults

- **Frontend only.** Do not add or change backend endpoints, services, database schemas, migrations, or production data unless the user explicitly requests backend work.
- **No Git operations.** Do not create branches, commit, push, or open a pull request. Leave Git decisions to the user.
- **No persistence.** Use static fixtures and in-memory interaction state by default.
- **Temporary code.** Clearly name and colocate prototype files so they are easy to identify and delete.
- **No production mutations.** Prototype actions must update local state or stubs, not invoke real create, update, or delete APIs.
- **No new dependencies by default.** Use the target package's existing React, router, AntD, and shared UI tools.
- **Do not promote prototype code directly.** Once a direction is selected, remove the prototype scaffolding and implement the selected behavior under normal production standards only if the user asks.

## Intake

Before editing, determine:

1. **Target:** Which Finni app, route, page, or component is being explored?
2. **Question:** What design decision should the prototype answer?
3. **Options:** How many primary directions should be compared? Default to 3; allow 2–5.
4. **Scenario:** What realistic fixture data should appear?
5. **Interaction depth:** Is static rendering enough, or which interactions must work locally?

Ask only for information that cannot be inferred from the request and nearby code. State inferred assumptions before implementing.

## Choose the host

Prefer mounting the prototype inside the closest existing page so every option is evaluated with the real application shell, sidebar, width, density, and surrounding context.

Create a dedicated prototype route only when the concept has no natural existing host. Follow that app's routing conventions and include `prototype` in the route or filename.

Keep existing authentication and page context when practical, but do not introduce backend work merely to populate the prototype.

## Model prototype decisions

The switcher may contain **multiple decision groups**, and each group may contain multiple named options.

Use these group types:

1. **Primary direction** — selects a structurally different page or component implementation.
2. **Fixture scenario** — selects static data such as Typical, Empty, or High volume.
3. **Independent detail** — selects a small interchangeable region or behavior that works across every primary direction.

Example:

```text
Layout:   Guided workflow / Overview dashboard / Dense table
Scenario: Typical patient / Empty state / High volume
Actions:  Inline / Menu / Side panel
```

Avoid combinatorial explosion. Do not create every possible combination as a separate component. A primary direction selects a full implementation; scenarios select fixture objects; independent details should only exist when they compose cleanly with every primary direction.

## Generate meaningful options

Primary options must differ in structure, information hierarchy, or primary affordance—not merely color, spacing, or copy.

Use descriptive names that explain the hypothesis:

- `Guided workflow` — emphasizes the next required action.
- `Overview dashboard` — emphasizes status and scanability.
- `Dense table` — emphasizes comparison and batch work.

Keep the same public props across alternative implementations. Pass the same selected fixture into every primary option so comparisons are fair.

Use the target package's existing AntD version, shared components, tokens, routing conventions, and coding style. Do not create React components inside other components or add speculative abstractions.

## Fixture data

Create the smallest realistic fixture set that exercises the design question. Prefer plain typed objects near the prototype:

```tsx
const prototypeScenarios = {
  typical: typicalPatientFixture,
  empty: emptyPatientFixture,
  highVolume: highVolumePatientFixture,
};
```

Fixtures must not contain real patient or customer data. If an existing page already has safe read-only data available, ask or state whether it will be reused; fixtures remain the default.

Interactive prototype actions should modify local component or reducer state. Do not add an API-shaped abstraction unless the design question specifically concerns an API interaction.

## Build the switcher

Add one development-only floating toolbar fixed at the bottom center of the viewport. Render it through a portal to `document.body` so transformed, clipped, scrolling, or portaled host components cannot constrain its positioning. Mount the toolbar independently from prototype loading, empty, eligibility, and content states so it remains visible whenever the prototype host page is active. It should be visually distinct from the design under evaluation.

The switcher must provide:

- A prototype title.
- One labeled selector per decision group.
- Every option available by direct selection—not only previous/next arrows.
- The current option name for each group.
- A reset action that restores defaults.
- A collapse action when the toolbar would obstruct the page.
- A usable compact/mobile presentation.

Previous/next cycling and keyboard shortcuts are optional. If keyboard shortcuts are added, do not intercept input while an `input`, `textarea`, `select`, or content-editable element is focused.

Use the package's AntD controls where available. Do not load a remote picker script or copy a third-party runtime into the application.

## Keep selection in the URL

Use URL search parameters as the source of truth so a prototype configuration is reload-stable and shareable:

```text
?prototypeLayout=guided&prototypeScenario=high-volume
```

Use the target app's established URL-state mechanism:

- `nuqs` where already available.
- TanStack Router search parameters in apps using TanStack Router.
- The existing Next.js or React Router APIs otherwise.

Do not add `localStorage` when URL state is sufficient. Preserve unrelated search parameters when changing a prototype option.

Validate parameter values against the declared options and fall back to each group's default for unknown values.

## Suggested local structure

Keep prototype artifacts next to the host feature unless the app has an established prototype location:

```text
feature/
  prototype/
    PrototypeView.tsx
    PrototypeSwitcher.tsx
    prototypeFixtures.ts
    GuidedWorkflowOption.tsx
    OverviewDashboardOption.tsx
    DenseTableOption.tsx
```

This is a suggestion, not a required abstraction. For a small component comparison, sibling option files and a small local switcher may be simpler.

## Implement and verify

Before coding, state a brief plan with verification criteria.

After implementation:

1. Run the narrowest relevant package typecheck.
2. Start or reuse the target app's local development server.
3. Open the prototype in the browser when browser tooling is available.
4. Verify direct selection for every group and option.
5. Verify URL reload and sharing preserve the selected configuration.
6. Verify reset behavior.
7. Check desktop and mobile widths.
8. Check browser console errors and failed network requests.
9. Report the URL, option groups, option names, fixture assumptions, files changed, and any intentionally nonfunctional interactions.

Do not add tests solely for throwaway prototype scaffolding. If the user asks to turn the selected direction into production code, follow the repository's normal testing requirements for that separate implementation.

## Selection and decision recording

When presenting the prototype, ask the user to choose per decision group and explicitly allow:

- One named option.
- A combination, such as "header from Guided, body from Dense."
- None of these, followed by another comparison round.

Do not automatically clean up while the user is still comparing options.

When the user selects a direction:

1. Restate the selected value for every decision group and confirm any combination of options.
2. Ask whether to record the decision if the user has not already requested it.
3. Use an existing feature PRD or technical decision note as the canonical record when one was provided or used during the session. Otherwise ask where the durable record should live; do not silently create a new documentation location.
4. Add a concise decision record using [references/decision-record-template.md](references/decision-record-template.md).
5. Copy visible text exactly from the selected prototype. Do not paraphrase approved UI copy.
6. Include a minimal component-only JSX skeleton when it will help reproduce the visual structure. Keep only component hierarchy, meaningful layout props, and visible copy; omit hooks, API calls, form controllers, event handlers, types, and implementation pseudocode unless requested.
7. Record rejected prototype options and the reason for rejecting them when that context was discussed.
8. Do not claim undecided details are approved. Label unresolved details explicitly.

The durable record should remain useful after temporary prototype code and URLs are removed. Do not treat the conversation, local URL, screenshots, branch, or prototype source as the sole record of the decision.

## Cleanup

Do not automatically clean up while the user is still comparing options or before the decision has been recorded when recording was requested.

When the user asks to finalize:

1. Confirm the selected options have been recorded in the conversation and, when requested, the canonical feature note.
2. Remove unselected option components and all switcher-only code.
3. Remove prototype URL parameters and temporary fixtures that are no longer needed.
4. Remove temporary route or host-page wiring.
5. Confirm no prototype artifacts remain.
6. Do not commit the result.

If the user only wants the prototype removed, restore the original page without implementing a winner.

## Anti-patterns

- Three card grids that differ only in styling.
- Adding backend work to make a visual prototype feel realistic.
- Calling real mutation endpoints from prototype controls.
- Creating every cross-product of layout, scenario, and detail selections.
- Introducing a global registry for a single prototype.
- Adding a remote toolbar script or a new picker dependency.
- Hiding choices behind previous/next controls without direct selection.
- Replacing unrelated URL parameters when changing a selection.
- Leaving the switcher reachable in production.
- Refactoring adjacent production code while prototyping.
- Creating a branch or commit without an explicit user request.
