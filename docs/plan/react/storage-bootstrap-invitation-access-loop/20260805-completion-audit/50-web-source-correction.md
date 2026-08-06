# Web Source Correction

Date: 2026-08-05

Decision: **W-01 CORRECTED; EXACT WEB TYPECHECK GATE RESTORED**

## Scope And Provenance

- `execution_mode`: `orca_orchestration`
- `task_or_agent_ref`: `task_347f3d2507dc` / `ctx_9b9d5d8f2429`
- `completed_at`: `2026-08-05T20:41:37+09:00`
- source ownership stayed within the Web files selected by the correction task;
  root workspace and TypeScript references were not edited.

This correction addresses W-01 from `20-web-completion-audit.md` and G-14-01
from `30-governance-completion-audit.md`. It does not claim to close the
separate W-02 browser-evidence gap or the other backend/governance findings in
the completion audit.

## W-01 Correction

`ProjectSetupScreen` no longer consumes `gateShell`, `gateCard`, `gateButton`,
or literal inline styles. Its navigation loading, navigation error, project
loading, project error, no-team, no-project, and authorized selection states
now render through a scoped project-context component and adjacent CSS module.

The corrected surface provides:

- `data-component="project-context"` and the closed states `loading`,
  `retryable-error`, `empty`, and `success`;
- the accepted `project-list`, `empty-state`, `primary-action`, and `status`
  slots without placing runtime identity or error text in selector values;
- Display System semantic surface, foreground, intent, spacing, radius,
  typography, elevation, focus, duration, and easing tokens;
- controls with a 44px minimum target expressed by the Display System spacing
  scale;
- heading focus on state entry, focused alert summaries for retryable errors,
  polite loading/save/logout status announcements, native labelled selects,
  disabled-state feedback, narrow-layout actions, and reduced-motion rules;
- retry actions for navigation and project reads, plus explicit empty states
  for missing authorized teams and missing active projects.

The existing authorized navigation and team-dashboard queries, personal
settings mutation payload, session-derived user identity, logout flow,
workspace loader boundary, and `AppFrame` composition were preserved.

## Exact Web Typecheck Gate

The package script now runs both Web configurations directly and without emit:

```text
tsc -p tsconfig.app.json --noEmit && tsc -p tsconfig.node.json --noEmit
```

This makes the required `npm --prefix apps/web/react run typecheck` gate
reproducible without changing the root `tsconfig.json`, the Web reference
graph, or any referenced package configuration. The direct app compilation
and the exact package command both pass.

## Formatting Closure

The three files identified by the Web completion audit are now Prettier-clean:

- `apps/web/react/src/application/workflows/redeem-invitation.ts`;
- `apps/web/react/src/pages/preset/panels/storage/adapter-meta.ts`;
- `apps/web/react/src/pages/preset/panels/storage/types.ts`.

The touched `App.tsx`, scoped CSS module, and Web `package.json` are also
Prettier-clean.

## Validation

| Command or check                                                                                                                                       | Result                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run --config apps/web/react/vite.config.ts` over the four focused Web HTTP, session-transition, member-resource, and member-workflow tests | **Passed:** 4 files, 8 tests.                                                                                                                                             |
| `npx tsc -p apps/web/react/tsconfig.app.json --noEmit`                                                                                                 | **Passed.**                                                                                                                                                               |
| `npm --prefix apps/web/react run typecheck`                                                                                                            | **Passed;** both app and Node configurations ran with `--noEmit`.                                                                                                         |
| `npm --prefix apps/web/react run lint`                                                                                                                 | **Passed with 0 errors and 3 unrelated existing warnings:** two in `ToolsPanel.tsx` and one in `PresetToolRuntimeProvider.tsx`. The prior `App.tsx` hook warning is gone. |
| `npm --prefix apps/web/react run build`                                                                                                                | **Passed.** Vite retained its informational large-chunk warning.                                                                                                          |
| Targeted `prettier --check` over all six selected/touched Web artifacts                                                                                | **Passed.**                                                                                                                                                               |
| Static ProjectSetupScreen scan for inline `style`, legacy gate objects, literal colors, RGB, numeric font sizes, and numeric radii                     | **Passed:** no matches.                                                                                                                                                   |
| Static scoped-CSS scan for hex/RGB colors, numeric font/radius/shadow scales, `--fs-*`, `stm-*`, and `cs-spinner`                                      | **Passed:** no matches.                                                                                                                                                   |
| Static selector and control scan                                                                                                                       | **Passed:** component, state, all four accepted slots, and both 44px token-derived control rules are present.                                                             |
| `git diff --check` over the selected Web source scope                                                                                                  | **Passed.**                                                                                                                                                               |

No live provider, external service, browser mutation fixture, root reference
edit, or authorization broadening was used.

## Residual Scope

W-01 and the exact Web package typecheck contradiction are corrected in current
source. W-02 still requires the separately owned browser/capture matrix before
criterion 19 can be claimed as proven, and this source correction does not
supersede the backend or non-Web governance findings recorded by the other
completion-audit lanes.

## Coordinator Provenance Amendment — 2026-08-06

This block transcribes valid worker report `msg_974c27c67ac5` without changing
the report's bounded source-correction decision.

```text
execution_mode: orca_orchestration
executor: Codex Web completion correction worker
task_or_agent_ref: task_347f3d2507dc / ctx_9b9d5d8f2429
started_at: 2026-08-05T11:34:02Z
completed_at: 2026-08-05T11:42:44.007Z
files_written: App.tsx; project-context.module.css; Web package.json; redeem-invitation.ts; storage adapter-meta.ts and types.ts; this report
provenance_check: valid successful worker report msg_974c27c67ac5 matches the task, dispatch, terminal, and file set
evidence_inspected: reports 20 and 30, current project-context UI, package scripts, and the source files named above
accepted_findings: semantic Display System project context and exact no-emit Web typecheck correction were implemented
rejected_or_non_applicable_findings: browser-matrix acceptance and non-Web audit findings were not claimed
unresolved_or_stop_findings: browser evidence remained a separate role at this report's freeze
validation_refs: focused tests; direct and package typechecks; lint; build; targeted Prettier; static selector checks
residual_risk: three unrelated lint warnings and the informational Vite chunk advisory remained
```
