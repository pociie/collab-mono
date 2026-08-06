# Phase 4B Contract Readiness Shared Evidence

## Run Identity

- Run ID: `20260727-phase4b-contract-readiness`
- Active plan:
  `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md`
- Accepted predecessors:
  - `../20260727-phase3-reconciliation-phase4a/80-fan-in-report.md`
  - `../20260727-phase3-reconciliation-phase4a/99-validation-report.md`
- Execution mode: three tracked, read-only Orca review lanes in the current
  shared worktree, followed by serial coordinator fan-in
- Date: `2026-07-27`

## Selected Slice

Prepare the smallest safe Phase 4B implementation contract without assuming a
resolution for missing-file Obsidian creation:

1. characterize Workspace/Board test, provision, persistence, retry, and
   receipt boundaries;
2. characterize Admin HTTP, setup-session, normal-session, capability,
   recovery, and composition boundaries;
3. characterize Notion first-time Team/Workspace provisioning and conflict
   behavior from current source plus official provider documentation;
4. fan in one serial contract that can be implemented without weakening the
   accepted Admin operation journal or Team reconciliation stop.

The three worker lanes are readiness work and write reports only. Source
implementation begins only after coordinator fan-in, except for one
coordinator-owned, predecessor-approved Web secret-lifetime hardening slice
that has no dependency on these findings:

- remove verified Notion and Obsidian credentials from shared Zustand state;
- retain entered credentials only in the mounted provider form;
- avoid resending an empty credential when activating an already configured
  adapter.

## Current Accepted Contracts

- Bootstrap mutations require a claimed setup session while the singleton
  bootstrap remains pre-ready.
- The durable Admin operation owns `prepared`, `committed`, and `failed`
  transitions, idempotency digest/fingerprint, stable IDs, step CAS, safe
  receipts, retryability, and the locally atomic final commit.
- `team-storage`, `workspace-storage`, and `first-directory` are mandatory
  operation steps.
- Final local commit makes bootstrap `ready`, revokes setup mutation authority,
  grants the prepared principal `storage:manage`, and appends safe audits.
- Team existing-file Obsidian reconciliation uses conditional PATCH and stops
  without mutation on a physically missing canonical file.
- Missing-file Obsidian creation remains an unresolved model gate; no lane may
  silently use unconditional PUT or legacy initialization.
- Team ownership and `storage:manage` are distinct authorities.
- Web implementation waits for frozen bootstrap/status/setup/session/
  capability DTOs and authorized query behavior.

## Lane Ownership

| Lane                                | Sole write scope                                   | Review owner   |
| ----------------------------------- | -------------------------------------------------- | -------------- |
| Workspace/Board readiness           | `10-workspace-board-readiness.md`                  | tracked worker |
| Admin HTTP/session readiness        | `20-admin-http-session-readiness.md`               | tracked worker |
| Notion provisioning readiness       | `30-notion-provisioning-readiness.md`              | tracked worker |
| Web secret-lifetime hardening       | five selected storage form/store/workflow files    | coordinator    |
| Fan-in and implementation selection | `80-fan-in-report.md` and later execution contract | coordinator    |

Reviewers may inspect any relevant source, tests, package README, active-plan
section, or official provider documentation. They must not edit production
source, tests, package manifests, existing plan documents, or another lane's
report.

## Required Finding Packet Fields

Each lane report must include:

- `execution_mode`, executor, task/dispatch references, start/end time, and
  files written;
- exact current source evidence;
- current behavior and authority owner;
- contradictions against the active plan;
- proposed smallest contracts, DTOs, ports, and safe error/receipt vocabulary;
- exact likely implementation files and validation commands;
- compatibility impact and migration needs;
- stop conditions and residual risks;
- accepted, rejected/non-applicable, and unresolved findings.

## Forbidden Assumptions

- Do not claim a distributed transaction across Admin, Team, Board, Notion, or
  Obsidian.
- Do not put credentials, setup/session tokens, recovery material,
  idempotency keys, provider response bodies, or raw exception messages in
  operation receipts, audits, logs, reports, or tests.
- Do not make the browser the authority for setup progress or capabilities.
- Do not authorize by URL prefix, team ownership alone, or a client-provided
  role.
- Do not persist verified secrets in Zustand, local storage, query caches, or
  server read models.
- Do not reuse authenticated project refresh workflows before a project/session
  exists.
- Do not expose concrete provider SDK types through domain/application ports.
- Do not introduce a second operation journal in Team, Workspace, or Board.
- Do not interpret successful connectivity as successful schema provisioning.

## Stop Conditions

Stop and return an unresolved finding if:

- Workspace provisioning cannot produce bounded retry-safe receipts;
- an existing mutation endpoint cannot be gated consistently by setup session
  or `storage:manage`;
- normal-session or recovery issuance cannot be kept out of persisted
  bootstrap receipts;
- provider creation/reconciliation semantics can overwrite unknown existing
  state;
- a proposed public contract requires a package-root export, dependency cycle,
  or root configuration change not selected by this run;
- a source/document contradiction would require guessing which owner wins.

## Expected Fan-In

The coordinator will classify every finding, freeze one Phase 4B source scope,
and either:

- dispatch non-overlapping implementation writers for already-proven
  boundaries; or
- record a model-change proposal and continue with another independent,
  plan-aligned slice.

No implementation completion claim is allowed from readiness reports alone.
