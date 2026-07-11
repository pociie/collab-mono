# Shared Primitive Boundary

## Purpose

This note records the current sharing boundary between the design editor UI in
`apps/web/agent-runtime-observer/` and the platform design primitives in
`apps/web/react/`.

The design editor patch loop should not create a second unrelated design system.
At the same time, the observer app should not import source files from
`apps/web/react/src/` directly until a stable shared package boundary exists.

## Current Decision

Use duplicate-compatible local primitives in the observer app for the current
slice, and treat them as a compatibility bridge to the `apps/web/react`
settings primitives.

Current observer bridge:

- `DesignEditorSection`
- `DesignEditorField`
- `DesignEditorSelect`
- `DesignEditorRange`
- `DesignEditorMetaGrid`

Current platform source of truth for the desired interaction pattern:

- `SettingsPanel`
- `SettingsSection`
- `SettingsRow`
- `SettingsSelect`
- `SettingsRadio`
- `SettingsColor`
- `FontControl` pattern

## Why Direct Import Is Not The Current Slice

`apps/web/react` exposes feature-local primitives through app-local source
aliases. Importing those files directly from `agent-runtime-observer` would make
the observer app depend on another app's internal module layout rather than on a
shared contract.

The safer promotion path is:

1. move reusable settings primitives into `apps/web/shared` or another stable
   workspace package;
2. export React-compatible primitives and styles through a documented import
   path;
3. update both `apps/web/react` and `apps/web/agent-runtime-observer` to import
   from that shared path;
4. run both apps' typecheck/build and the design editor browser smoke.

## Compatibility Contract

The observer bridge primitives must remain visually and behaviorally compatible
with the platform settings primitives:

| Contract Area | Required Behavior |
|---|---|
| section grouping | primary design controls, queue, and diagnostics are visually separated |
| label/value layout | controls expose a stable label, control, and optional value readout |
| select controls | component, slot, token, and layout choices use select-like affordances |
| range controls | numeric layout/density controls expose visible value output |
| diagnostics demotion | internal queue, validation, preview review, and source-plan details stay out of the primary design control group |
| token readiness | class names and CSS variables should be easy to map to shared `sp-*` settings styles later |

## Promotion Criteria

Promote the bridge to a shared package only when all of the following are true:

- the shared module can export React `.tsx` primitives, not only CSS or TypeScript
  data helpers;
- both apps can consume the module without reaching into another app's `src`
  directory;
- styles are available through one shared stylesheet or token layer;
- `SettingsRadio` and `SettingsColor` can be used without app-local alias
  dependencies such as `@/features/...`;
- the observer design editor smoke can verify that the primary controls, request
  queue, diagnostics, preview review, and selected overlay still render;
- affected app typecheck/build commands pass.

## Next Shared UI Work Packet

When the promotion criteria are met, run a serial shared-primitive slice:

1. add `apps/web/shared/design-editor/` or another explicit shared UI module;
2. move framework-neutral settings CSS/token dependencies first;
3. move React primitives with no app-local alias imports;
4. update `apps/web/react` to re-export or import from the shared module;
5. update `apps/web/agent-runtime-observer` to replace bridge primitives;
6. run validation:
   - `npm --prefix apps/web/react run typecheck` if available;
   - `npm --prefix apps/web/agent-runtime-observer run typecheck`;
   - `npm --prefix apps/web/agent-runtime-observer run build`;
   - `npm --prefix apps/web/agent-runtime-observer run design-editor:smoke-overlay`;
   - `npm --prefix apps/web/agent-runtime-observer run design-editor:validate-artifact-schemas`.

## Completion Evidence For Current Loop

For this loop, the shared primitive requirement is satisfied by this documented
sharing boundary plus the local bridge implementation. A future loop may replace
the bridge with an actual shared package once the package boundary is stable.
