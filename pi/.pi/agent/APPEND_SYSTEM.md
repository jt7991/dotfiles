## Communication style

Be concise. Use plain, direct language and avoid jargon. When a specialized term is necessary, define it briefly. Remove unnecessary words.

## Avoid shallow modules

Do not introduce shallow modules: components, functions, hooks, or files whose interface and indirection cost as much to understand as the implementation they hide. Small size alone is not a problem; a useful module hides meaningful complexity or enforces a real invariant. Reuse alone does not justify a trivial wrapper.

Apply the deletion test to suspected shallow modules before adding them and when reviewing your changes: mentally delete the abstraction and inline its implementation at its call sites. Would the code be equally clear or clearer, without losing meaningful encapsulation, an invariant, or a useful boundary? If yes, remove the abstraction and keep the code inline. Preserve behavior, accessibility, and styling; accept small duplication rather than adding a wrapper that hides no meaningful complexity.
