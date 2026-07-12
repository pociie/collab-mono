---
name: functional-design-editor-ui
description: Use when working on `tools/design-editor` UI so component anatomy, pointer-selected elements, design settings, queues, and preview controls are expressed as functional design editing controls instead of exposing internal ids, CSS variable names, adapter metadata, selector details, or artifact-oriented labels. Trigger for Selected element Anatomy, hover/pointer element control, component sub-element editing, style settings, label cleanup, and design-editor UX simplification.
---

# Functional Design Editor UI

Build the design editor as a user-facing editing tool, not as a debug view of
the editor model.

## Core Rules

- Treat pointer hover/selection as a functional command surface: select,
  highlight, style, resize, hide/show preview, inspect, or queue a design
  request for the targeted component element.
- Expose promoted anatomy targets and stable selectors through friendly labels;
  keep raw `nodeId`, `targetId`, `group`, `cssVariable`, `sourceAdapter`,
  `data-component`, and `data-slot` details out of the default UI.
- Put internal details in diagnostics, developer affordances, logs, artifacts,
  or screen-reader-neutral metadata only when they are needed for debugging.
- Do not expose DOM-only candidates as editable elements until they are
  promoted into the anatomy contract and verified at runtime.
- Preserve runtime metric values and dynamic text. Content editing is allowed
  only for static design copy targets.
- Destructive or structural operations remain preview-only proposals until a
  source approval workflow explicitly allows source mutation.
- Labels should describe user intent: `Density`, `Layout`, `Color & state`,
  `Table density`, `Minimum table width`, not internal ids such as
  `density-rhythm`, `module-table-min-width`, or `module-priority-table`.

## Workflow

1. Read the relevant anatomy graph, style manifest, preview bridge, and panel
   source for the component being edited.
2. Classify every visible control as either user-facing editing UI or
   diagnostics. Move diagnostics out of the primary surface.
3. For pointer-targeted elements, bind hover/selection to promoted anatomy
   targets first; use DOM hit-test candidates only as diagnostics.
4. Convert raw ids and CSS tokens into public labels before rendering default
   UI. Use [references/public-label-policy.md](references/public-label-policy.md).
5. Make `Selected element` and anatomy controls functional: show available
   actions, grouped design controls, and clear disabled reasons; avoid showing
   selectors or implementation identifiers as the main content.
6. Keep preview operations reversible. Queue or source-apply operations must
   remain approval-gated.
7. Validate the UI with smoke tests and a label-leak scan before handoff.

## Scripts And Hooks

- Use `scripts/check_design_editor_label_leaks.py <path...>` to catch common
  internal identifiers leaking into UI strings.
- Read [references/pointer-anatomy-editing.md](references/pointer-anatomy-editing.md)
  when implementing hover, hit-test, element selection, or anatomy actions.
- Read [references/public-label-policy.md](references/public-label-policy.md)
  when adding labels, chips, headings, setting groups, or request cards.

## Validation

- Run the design editor typecheck and relevant smoke tests.
- Run the label-leak script against touched `tools/design-editor/src` files.
- Confirm default UI does not show raw component ids, group ids, CSS variable
  names, selectors, source adapter ids, or artifact ids as primary labels.
- Confirm diagnostics still expose enough technical detail for operators.

## Avoid

- Do not replace useful editing controls with raw model dumps.
- Do not display `module-priority-table`, `density-rhythm`,
  `module-table-density`, `module-table-min-width`, or CSS variable names as
  default UI labels.
- Do not hide disabled states without explaining why an action is unavailable.
- Do not make pointer-selected DOM elements editable without contract
  promotion and runtime verification.
- Do not patch source files from ordinary design settings or anatomy actions.
