# Web Governance Revalidation

Date: 2026-08-05

Decision: **REJECT**

Criteria 14, 15, and 21 are proven in the current worktree. The project-context
and setup corrections close the defects they selected, but criterion 17 is
still contradicted by two undefined semantic variables in the invitation-entry
stylesheet, including an undefined focus-ring value after the native outline is
removed. Criterion 20 is not yet proven because the current completion-audit
Run has not settled both final revalidators or materialized its coordinator
fan-in, implementation log, and validation report.

## Execution Provenance

```text
execution_mode: orca_orchestration
executor: Web governance revalidator
task_or_agent_ref: task_9a9182e2ecb5 / ctx_7131f8d878ef
run_ref: run_f01776ca46f6
started_at: 2026-08-05 12:12:05 (Orca dispatch ledger)
completed_at: pending this worker's later worker_done lifecycle result
files_written:
  - docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/82-web-governance-revalidation.md
provenance_check: dispatch-show matched this task, dispatch, assignee terminal, Run, and live dispatched state before review
```

This report does not claim its own lifecycle completion from file existence.
The later `worker_done` result is authoritative.

## Evidence Inspected

- the active plan in full, including the execution contract, Phase 5 and Phase
  9 requirements, validation ladder, and criteria 14, 15, 17, 20, and 21;
- retained completion audits `20-web-completion-audit.md` and
  `30-governance-completion-audit.md`;
- correction reports `50-web-source-correction.md`,
  `60-documentation-provenance-correction.md`, and
  `70-setup-visual-contract-correction.md`;
- the completion-audit shared packet and the current files in that directory;
- current `App.tsx`, project-context CSS, `StartupGate.tsx`, setup CSS,
  invitation-entry source/CSS, team-administration source/CSS, and storage
  source/CSS;
- the Admin, Team, Workspace, Board, Chat Gateway, and Reporting module
  responsibility documentation relevant to current changes;
- the Chat Gateway fan-in, implementation log, and validation report;
- current package scripts and the Display System/shared Web token definitions;
- authoritative Orca Run, Task, and Dispatch state for the completion audit and
  the retained Phase 9 lifecycle discrepancy.

Earlier reports were leads. Current source, executable gates, token
definitions, and the Orca ledger determined the decisions below.

## Criterion Decisions

| Criterion | Decision         | Current authoritative result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 14        | **PROVEN**       | The exact `npm --prefix apps/web/react run typecheck` command now executes both Web TypeScript configurations with `--noEmit` and passes. Web lint, build, four focused test files/eight tests, root typecheck, root fitness, strict module documentation, and targeted Prettier all pass. Lint retains three unrelated warnings and the build retains its informational 627.36 kB chunk advisory.                                                                                                                                                                                                                                                                                                                                                                                                     |
| 15        | **PROVEN**       | Current module prose records Team invitation/directory ownership, Admin bootstrap/session/handoff ownership versus Team/Workspace provider mutations, Board authorization and internal provisioning, Chat exact-origin/OBO behavior, and Reporting Team-owned authority. Admin no longer disclaims its implemented completion or recovery delivery. Strict module-documentation fitness passes, and direct semantic inspection agrees with the current responsibility split.                                                                                                                                                                                                                                                                                                                           |
| 17        | **CONTRADICTED** | Project context and the extended setup flow now use scoped semantic styling, stable component/state/slot selectors, 44px controls, deliberate focus, live status, responsive rules, and reduced-motion overrides. However, `invitation-code-entry.module.css` removes the native outline from the focused heading/error/success nodes and replaces it with `box-shadow: var(--focus-ring)`, while no `--focus-ring` definition exists in Display System, shared Web, app CSS, or runtime property assignment. The same stylesheet uses undefined `--tracking-wide`. The focus declaration is therefore invalid at computed-value time and the invitation surface does not satisfy the required visible-focus or valid semantic-token contract.                                                         |
| 20        | **INSUFFICIENT** | Chat closure artifacts now exist and truthfully preserve the valid original writer/auditor, coordinator-only correction, and rejected later validator lifecycle. The current completion-audit correction tasks and backend revalidator have valid completed worker reports. But the initial three audit Tasks are failed with retained reports and their Dispatches remain `dispatched`; they cannot be represented as completed workers. At this snapshot the browser revalidator and this revalidator remain dispatched, and this run has no `80-fan-in-report.md`, `90-implementation-log.md`, or `99-validation-report.md`. Fresh provenance can supersede the disputed Phase 9 completion claim only after the remaining valid lifecycle results and coordinator-owned closure files materialize. |
| 21        | **PROVEN**       | The live Task specs assign disjoint writer files. Backend restart, Web project-context/typecheck, and documentation/Chat closure writers do not overlap. Setup UI is dependency-ordered after the Web correction before it writes `StartupGate.tsx`; the fixture writer owns only 75–77. Revalidators own only 78, 79, and 82 respectively, while final fan-in files remain coordinator-owned. No same-wave shared contract, global token, E2E fixture, or external repository writer overlap was found.                                                                                                                                                                                                                                                                                               |

## Blocking Finding WGR-17-01 — Invitation Focus Uses An Undefined Token

Current invitation CSS contains:

```css
.header h1:focus,
.error:focus,
.success:focus {
  outline: none;
}

.header h1:focus-visible,
.error:focus-visible,
.success:focus-visible {
  box-shadow: var(--focus-ring);
}
```

The token inventory over project context, setup, invitation entry, team
administration, and storage found 66 used custom properties and exactly two
without a definition: `--focus-ring` and `--tracking-wide`. A repository search
also found no JavaScript assignment for either variable. Because the
`box-shadow` value contains an unresolved custom property and has no fallback,
the declaration is invalid; the preceding `outline: none` leaves these
programmatically focused status nodes without the promised visible focus.

This is a source defect, not missing browser evidence. The smallest correction
is to use existing defined Display System roles for the focus outline and
letter spacing, then rerun the token-definition scan and the invitation focus
case. Adding new global tokens instead would require explicit Display System
ownership and its wider validation ladder.

## Criterion 20 Lifecycle Ledger

### Failed startup-race audits retained only as findings

| Role             | Task / Dispatch                          | Authoritative state                                                                                   | Treatment                                                                                   |
| ---------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Backend audit    | `task_74115aa6da63` / `ctx_dfefe69c176f` | Task `failed`; Dispatch still `dispatched`; worker report rejected with `dispatch_capability_invalid` | retain report 10 as technical input, not completed lifecycle provenance                     |
| Web audit        | `task_4776271340aa` / `ctx_8d8505d7c2cc` | Task `failed`; Dispatch still `dispatched`; worker report rejected with `dispatch_capability_invalid` | retain report 20 as technical input, not completed lifecycle provenance                     |
| Governance audit | `task_7bef6e8bdffd` / `ctx_f131914db644` | Task `failed`; Dispatch still `dispatched`; worker report rejected with `dispatch_capability_invalid` | retain report 30 with report 60's provenance correction, not completed lifecycle provenance |

### Valid replacement correction and revalidation chain

| Scope                                    | Task / Dispatch                          | Authoritative state at review                                                              |
| ---------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------ |
| Backend restart correction               | `task_90de092a7f91` / `ctx_5b1815b2ceb6` | completed from valid successful worker report                                              |
| Web source/typecheck correction          | `task_347f3d2507dc` / `ctx_9b9d5d8f2429` | completed from valid successful worker report                                              |
| Documentation/Chat provenance correction | `task_415ae45c9625` / `ctx_b0cf1cd9fede` | completed from valid successful worker report                                              |
| Setup visual-contract correction         | `task_066ef18afa70` / `ctx_912af66f1e45` | completed from valid successful worker report after the Web correction dependency          |
| Browser fixture/manifest                 | `task_b49b9c666d41` / `ctx_8fccd70f9808` | completed from valid successful worker report                                              |
| Backend revalidation                     | `task_5ad85857fe9e` / `ctx_97d273fdf89e` | completed from valid successful worker report; report 78 `ACCEPT`                          |
| Browser-matrix revalidation              | `task_c82c9e1427fd` / `ctx_78aee386345c` | still dispatched; report 79 absent at snapshot                                             |
| Web-governance revalidation              | `task_9a9182e2ecb5` / `ctx_7131f8d878ef` | dispatched while this report was written; must be settled by the later valid `worker_done` |

The retained Phase 9 discrepancy also remains historical truth:
`task_cfbce54242ce` and `task_25759eb68709` are still `blocked` while their
Dispatches are `completed` after coordinator recovery from rejected worker
signals. The current Run may provide replacement plan-wide provenance, but it
must not relabel those old signals as valid worker completions.

## Writer-Scope Verification

| Wave                              | Writer scopes                                                                              | Result                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| Parallel correction wave          | restart test/report 40; Web files/report 50; Admin README plus Chat closure/report 60      | disjoint                                                    |
| Follow-up correction/fixture wave | `StartupGate.tsx`, setup CSS, report 70 after Web dependency; fixture/manifest/notes 75–77 | disjoint; shared Web source ordering enforced by dependency |
| Revalidation wave                 | reports 78, 79, and 82 only                                                                | disjoint                                                    |
| Final fan-in                      | 80/90/99 reserved to Root Coordinator                                                      | no worker assignment                                        |

No worker owned the active plan, root configuration, global Display System
tokens, or a live external repository during these waves.

## Validation

| Command or check                                                                              | Result                                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm --prefix apps/web/react run typecheck`                                                   | **Passed**; exact script is `tsc -p tsconfig.app.json --noEmit && tsc -p tsconfig.node.json --noEmit`.                                                                                  |
| `npm --prefix apps/web/react run lint`                                                        | **Passed with 0 errors and 3 unrelated warnings**: two `ToolsPanel.tsx` hook dependency warnings and one `PresetToolRuntimeProvider.tsx` Fast Refresh warning.                          |
| `npm --prefix apps/web/react run build`                                                       | **Passed** all five Vite stages; retained informational 627.36 kB client chunk advisory.                                                                                                |
| Focused Web Vitest over HTTP client, session transition, member resource, and member workflow | **Passed:** 4 files, 8 tests.                                                                                                                                                           |
| `npm run typecheck`                                                                           | **Passed.**                                                                                                                                                                             |
| `npm run fitness`                                                                             | **Passed:** central governance, strict module docs, plugin runtime contract, and Turbo fitness entrypoint; Turbo reported no package-local fitness tasks.                               |
| `node governance/documentation/module-documentation-fitness.mjs --strict`                     | **Passed** independently as well as inside root fitness.                                                                                                                                |
| Targeted Prettier over correction source, Admin/Chat documentation, and reports 50/60/70      | **Passed.**                                                                                                                                                                             |
| Static literal scan over project-context, setup, invitation, team-admin, and storage CSS      | **Passed:** no feature-local hex/RGB/HSL color or numeric font/radius/shadow foundation was found.                                                                                      |
| Static selector scan over corrected/relevant React surfaces                                   | **Passed:** project context, schema review, invitation members, review/completion, invitation entry, forbidden, and storage-error components expose the required state/slot vocabulary. |
| Custom-property definition comparison against Display System/shared Web definitions           | **Failed:** 66 used tokens, 2 undefined (`--focus-ring`, `--tracking-wide`), both in invitation-entry CSS.                                                                              |

Root gates were run here because process inspection and a fresh bounded read of
the coordinator terminal found no other validator running them and no fresh
coordinator result to cite.

## Exact Residuals And Final Disposition

1. Replace or properly define the invitation-entry `--focus-ring` and
   `--tracking-wide` uses. Revalidate computed visible focus after the native
   outline reset. This blocks criterion 17.
2. Wait for valid lifecycle settlement of reports 79 and 82, then materialize
   the completion-audit `80-fan-in-report.md`, `90-implementation-log.md`, and
   `99-validation-report.md`. The fan-in must list the three failed initial
   audits as failed retained evidence, the valid correction/revalidation chain
   as replacement provenance, and the old Phase 9 blocked/completed mismatch as
   historical recovery rather than valid worker completion. This blocks a
   current criterion-20 claim.
3. The three lint warnings and Vite chunk advisory are non-blocking existing
   residuals. No live Notion/Obsidian mutation, external identity, Dapr,
   Provenance, or browser visual-matrix result is claimed by this report.

**REJECT.** Criteria 14, 15, and 21 are proven. Criterion 17 has the concrete
undefined-token/focus defect above, and criterion 20 remains incomplete until
the valid revalidation lifecycle and coordinator closure artifacts exist.

## Coordinator Provenance Amendment — 2026-08-06

This addendum supersedes only the earlier `completed_at: pending` snapshot.
The report's **REJECT** decision remains unchanged.

```text
execution_mode: orca_orchestration
executor: Codex Web governance revalidation worker
task_or_agent_ref: task_9a9182e2ecb5 / ctx_7131f8d878ef
started_at: 2026-08-05T11:52:27Z
completed_at: 2026-08-05T12:23:17.293Z
files_written: this report
provenance_check: valid successful worker report msg_da9706d5d9fd matches the task, dispatch, terminal, and report while preserving its REJECT finding
evidence_inspected: criteria 14, 15, 17, 20, and 21; current Web source; module docs; Orca lifecycle; package and root gates
accepted_findings: criteria 14, 15, and 21 were proven at the report freeze
rejected_or_non_applicable_findings: criterion 17 was rejected for undefined focus/tracking tokens; criterion 20 remained incomplete
unresolved_or_stop_findings: token correction/revalidation and coordinator lifecycle closure were required
validation_refs: Web typecheck, lint, build, focused tests, root typecheck, fitness, strict module docs, targeted Prettier
residual_risk: three lint warnings and the Vite chunk advisory were non-blocking; broader live systems remained out of scope
```
