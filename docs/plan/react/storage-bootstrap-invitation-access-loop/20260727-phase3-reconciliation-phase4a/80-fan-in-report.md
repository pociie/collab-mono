# Phase 3 Reconciliation And Phase 4A Fan-In Report

## Decision

Accept the Team existing-file reconciliation slice, the Admin durable bootstrap
journal slice, and the Phase 5 design-readiness contract.

Do not claim full Obsidian provisioning, complete server-coordinated bootstrap,
or React onboarding implementation. First-time Obsidian canonical-file creation
remains stopped at an explicit model-change gate.

## Execution Matrix

| Role                         | Expected artifact                                           | Execution mode                          | Task or agent ref                        | Worktree or files                                                     | Status               |
| ---------------------------- | ----------------------------------------------------------- | --------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------- | -------------------- |
| Root Coordinator             | Shared contract, fan-in, model decision, validation         | `orca_orchestration` plus serial fan-in | coordinator                              | shared evidence and plan reports                                      | completed            |
| Team adapter writer          | Seven-file schema validation and conditional reconciliation | tracked Orca writer                     | `task_f33bf17f0daf` / `ctx_c3e681f1d77f` | Team adapter, port, contract, and focused test                        | completed            |
| Admin runtime writer         | Durable operation journal and locally atomic commit         | tracked Orca writer                     | `task_bd5b1d5ee559` / `ctx_8ad543b242bf` | Admin security-control domain, application, SQLite adapter, and tests | completed            |
| Web and design reviewer      | Phase 5 Display System and UI readiness contract            | tracked read/report lane                | `task_6834b377be46` / `ctx_5304d0a75455` | `30-phase5-design-readiness.md`                                       | completed            |
| Independent final validation | Package, architecture, root, and formatting checks          | coordinator-executed                    | coordinator                              | repository checks                                                     | coordinator_executed |

The original Team, Admin, and design tasks (`task_761253abeadf`,
`task_9d9da74af01f`, and `task_6405a7059bd7`) were explicitly failed after an
Orca runtime restart invalidated their worker processes. Their parent-linked
retries are the provenance-bearing tasks above; no orphaned worker is counted
as completed.

## Accepted Findings

### Team Existing-File Reconciliation

- Exactly seven canonical YAML envelopes are recognized. An eighth invitation
  envelope was rejected because the plan does not define one.
- Every envelope is strictly checked for kind, schema version, required fields,
  stable IDs, duplicates, and unknown versions.
- Existing files are read with a document-map revision and updated through
  conditional root PATCH.
- Exact stable-ID identity converges; divergent immutable identity returns a
  structured conflict.
- Results preserve bounded per-file and per-entity success, failure, conflict,
  retryability, and resume evidence without provider response bodies.
- Physical `404` stops with `not_found` and
  `atomic_create_if_absent_unproven`; neither PUT nor PATCH is attempted.

This is accepted as reconciliation only. It is not accepted as first-time
Obsidian provisioning.

### Admin Durable Bootstrap Journal

- The operation vocabulary is closed to `prepared`, `committed`, and `failed`,
  with bounded mandatory steps and safe failure codes.
- Idempotency keys are persisted only as digests and are bound to a canonical
  request fingerprint, setup session, singleton operation, and stable IDs.
- Step changes use revision CAS, preserve partial receipts, and allow restart
  or resume only for retryable failure.
- A successful final commit performs operation commit, bootstrap `ready`,
  setup-session revocation, `storage:manage` grant, and safe audits in one local
  SQLite transaction.
- Generic bootstrap transition cannot bypass the journal by setting `ready`.
- Schema version 3 includes strict migration and integrity checks.

This is accepted as Phase 4A local coordination state. It does not claim a
distributed transaction or compose Team, Workspace, secrets, HTTP, normal
sessions, or recovery material.

### Phase 5 Design Readiness

- The startup route/state matrix, setup-storage substates, authority projection,
  component reuse, Display System token map, async/error/forbidden states,
  accessibility, responsive behavior, stable selectors, and visual parity
  matrix are accepted as the UI implementation contract.
- Team ownership and `storage:manage` remain separate authorities.
- Protected storage UI must not mount or fetch without `storage:manage`.
- Raw verified Notion tokens and Obsidian keys must not survive in persisted
  Zustand state.

React implementation is deferred until Web-facing bootstrap/status/setup/
capability DTOs, authorized query gates, and a browser capture harness are
selected and frozen.

## Rejected Or Deferred Findings

| Finding                                            | Classification | Reason or owner                                                                                                           |
| -------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Add `invitations.collab.yaml`                      | rejected       | The active plan defines exactly seven canonical files; durable invitation persistence requires a separate reviewed slice. |
| Use unconditional PUT after `GET 404`              | rejected       | The race can overwrite a concurrent creator and violates non-destructive provisioning.                                    |
| Treat Admin journal as a provider lock             | rejected       | A local transaction cannot exclude manual or external Vault writers.                                                      |
| Compose existing reconciliation into bootstrap now | deferred       | Requires the create-if-absent decision and Workspace/HTTP contract fan-in.                                                |
| Implement React screens from current adapters      | deferred       | Missing stable Web DTOs, capability projections, authorized query behavior, and capture harness.                          |

## Blocking Model Decision

The accepted provider characterization proves conditional PATCH for an existing
Obsidian document but no atomic creation of a missing document. The separate
[`20-obsidian-create-if-absent-model-change-proposal.md`](./20-obsidian-create-if-absent-model-change-proposal.md)
defines the three admissible choices:

1. require or add a provider atomic create operation;
2. introduce a real provider-visible exclusive namespace lease;
3. require an operator-prepared seven-file scaffold.

Until one choice is explicitly selected and verified, the Obsidian branch must
remain reconciliation-required and bootstrap must not become ready.

## Residual Risk And Next Slice

- Notion and Workspace provisioning have not yet been reconciled with the
  operation journal.
- Invitation persistence, issue/redeem HTTP, session issuance, recovery
  delivery, and full capability guards remain future phases.
- Existing legacy unconditional Obsidian initialization must remain outside the
  secure bootstrap composition.
- UI implementation must preserve the accepted stop state rather than loop on
  an unsafe retry.

The next slice is the serial Obsidian model decision, followed by a bounded
Workspace provisioning/read-model contract fan-in. Only after those contracts
are accepted may HTTP and non-overlapping React lanes run in parallel.
