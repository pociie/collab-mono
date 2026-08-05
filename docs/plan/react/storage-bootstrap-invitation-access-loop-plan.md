# Storage Bootstrap And Invitation Access Loop Plan

## Document Status

- Role: execution roadmap
- Lifecycle: complete
- Created: 2026-07-27
- Area: React onboarding, team collaboration, admin control plane, and workspace storage
- Canonical next slice: this loop is closed by `20260805-completion-audit`;
  any deferred follow-up below requires a separate selected plan
- Predecessor:
  [React Session Onboarding Bootstrap Removal Plan](./session-onboarding-bootstrap-removal-plan.md)

This document is the active implementation roadmap for the predecessor plan's
deferred user-creation and invitation work. The predecessor remains historical
evidence for removing environment-driven user selection; it is not the active
plan for the new bootstrap and invitation model.

## Current Execution Checkpoint

The parallel architecture in this plan has been exercised through the following
accepted waves:

| Wave                              | Result                                                                                                                                                                                                                                                                                                                                           | Evidence                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Phase 0 baseline                  | Auth, persistence, React, Display System, and design-loop evidence fanned in                                                                                                                                                                                                                                                                     | [`20260727-phase0-baseline`](./storage-bootstrap-invitation-access-loop/20260727-phase0-baseline/)                                                                                                                                                                                                                                                                                         |
| Phase 1 + Phase 2                 | Admin security control plane and Team invitation domain implemented in parallel package scopes                                                                                                                                                                                                                                                   | [`20260727-phase1-phase2`](./storage-bootstrap-invitation-access-loop/20260727-phase1-phase2/)                                                                                                                                                                                                                                                                                             |
| Phase 3 transport                 | Obsidian Local REST API transport characterized and implemented                                                                                                                                                                                                                                                                                  | [`20260727-phase3-transport`](./storage-bootstrap-invitation-access-loop/20260727-phase3-transport/)                                                                                                                                                                                                                                                                                       |
| Phase 3 reconciliation + Phase 4A | Team existing-file reconciliation and Admin durable bootstrap journal implemented in parallel; Phase 5 readiness reviewed concurrently                                                                                                                                                                                                           | [`20260727-phase3-reconciliation-phase4a`](./storage-bootstrap-invitation-access-loop/20260727-phase3-reconciliation-phase4a/)                                                                                                                                                                                                                                                             |
| Phase 4B contract foundation      | Workspace/Board provider-neutral receipt contract, Admin protected bootstrap/session HTTP foundation, and Web secret-lifetime hardening accepted after source fan-in                                                                                                                                                                             | [`20260727-phase4b-contract-readiness`](./storage-bootstrap-invitation-access-loop/20260727-phase4b-contract-readiness/)                                                                                                                                                                                                                                                                   |
| Phase 4C + bounded Phase 5        | Team/Workspace Notion v5 providers, Board internal transport, concrete Admin three-step orchestration, recovery issuance, and responsive startup UI accepted after coordinator correction and browser review                                                                                                                                     | [`20260727-phase4c-provider-orchestration`](./storage-bootstrap-invitation-access-loop/20260727-phase4c-provider-orchestration/)                                                                                                                                                                                                                                                           |
| Phase 6 contract and UI wave      | Team invitation security, Web invitation/API review, and Phase 7 readiness audit ran in disjoint scopes; the released Team membership lane and the non-overlapping 6B/6C UI lanes were fanned into the server-selected startup and cache boundary                                                                                                | [`20260728-phase6-invitations`](./storage-bootstrap-invitation-access-loop/20260728-phase6-invitations/) and [`20260728-phase7-authorization-readiness`](./storage-bootstrap-invitation-access-loop/20260728-phase7-authorization-readiness/)                                                                                                                                              |
| Phase 7 authorization wave        | Admin, Board, Web, Chat Gateway, Reporting, and React caller boundaries accepted after a bounded reject/correction loop; 20 direct transport cases augment the decision matrix and Dapr/Provenance remain fail-closed                                                                                                                            | [`20260805-phase7-authorization`](./storage-bootstrap-invitation-access-loop/20260805-phase7-authorization/), [`20260805-phase7-chat-gateway-authorization`](./storage-bootstrap-invitation-access-loop/20260805-phase7-chat-gateway-authorization/), and [`20260805-phase7-reporting-authorization`](./storage-bootstrap-invitation-access-loop/20260805-phase7-reporting-authorization/) |
| Phase 8 Notion parity             | Existing adapter contracts preserved; guarded live profile and scenario map accepted after canonical-parent reject/correction; live mutation remains unexecuted and unclaimed                                                                                                                                                                    | [`20260805-phase8-notion-parity`](./storage-bootstrap-invitation-access-loop/20260805-phase8-notion-parity/)                                                                                                                                                                                                                                                                               |
| Phase 9 hardening and delivery    | Three disjoint audits, bounded correction/revalidation loops, coordinator-owned E2E/browser integration, and final fan-in completed; all source rejections are closed and retained live-provider/visual/operational gaps are explicit residuals                                                                                                  | [`20260805-phase9-hardening`](./storage-bootstrap-invitation-access-loop/20260805-phase9-hardening/)                                                                                                                                                                                                                                                                                       |
| Completion audit                  | Complete on the isolated worktree development profile: the exact Web format gate passes, report 94 independently passes VP-01 through VP-18 and all variants with 44px narrow targets, zero CI-port traffic, and clean runtime shutdown, and the final 20-Task provenance matrix preserves every failed or coordinator-recovered lifecycle truth | [`20260805-completion-audit`](./storage-bootstrap-invitation-access-loop/20260805-completion-audit/)                                                                                                                                                                                                                                                                                       |

The current checkpoint accepts the Notion bootstrap path and the matching
Welcome/setup UI, while preserving these explicit residuals:

- Team can safely reconcile all seven canonical Obsidian files when they
  already exist, but first-time file creation is stopped because the selected
  provider contract does not prove atomic create-if-absent.
- Admin now owns the concrete restart-safe Team → Workspace → first-directory
  orchestration, normal-session completion, and one-time recovery issuance, but
  recovery-code redemption/reissue is not implemented.
- Phase 5 startup, unlock, Notion storage, team/project, review, retry, and
  completion states are implemented. Phase 6 invitation entry and owner
  invitation administration are implemented and browser-contract reviewed;
  live external-storage mutation remains intentionally unclaimed.
- Phase 6A now has a Team-owned 256-bit/HMAC invitation contract, immutable
  prospective-member intent, one-winner revision CAS, protected owner read
  model, exact Notion membership reconciliation, and Admin control-DB/API
  fan-in. Restart, non-enumeration, owner capability, rate-limit, recovery, and
  session-ordering source tests pass.
- Phase 7's serial actor/session/capability/error/origin/service-identity lock
  and its Admin, Board, Web, Chat Gateway, Reporting, React caller, and direct
  transport matrix are accepted. Board Dapr callbacks and Provenance report
  reads remain unavailable until they receive their own exact identity/OBO
  contracts; no bypass is used.
- Live Notion mutation parity is not claimed without a disposable, explicitly
  confirmed parent.

The completion audit has closed plan-wide verification. Its parallel execution
used disjoint audit, correction, browser, and packet roles followed by serial
coordinator fan-in. Rejected browser results remained immutable, received
bounded corrections, and were followed by fresh independent validation. The
Root Coordinator remained the sole owner of cross-lane E2E/browser evidence,
shared provenance amendments, this plan, and final integration.

The materialized execution matrix, correction provenance, final decisions, and
residual register are recorded in:

- [`80-fan-in-report.md`](./storage-bootstrap-invitation-access-loop/20260805-phase9-hardening/80-fan-in-report.md);
- [`90-implementation-log.md`](./storage-bootstrap-invitation-access-loop/20260805-phase9-hardening/90-implementation-log.md); and
- [`99-validation-report.md`](./storage-bootstrap-invitation-access-loop/20260805-phase9-hardening/99-validation-report.md).

The final plan-wide completion decision is recorded separately in the active
completion-audit artifacts:

- [`80-fan-in-report.md`](./storage-bootstrap-invitation-access-loop/20260805-completion-audit/80-fan-in-report.md);
- [`90-implementation-log.md`](./storage-bootstrap-invitation-access-loop/20260805-completion-audit/90-implementation-log.md); and
- [`99-validation-report.md`](./storage-bootstrap-invitation-access-loop/20260805-completion-audit/99-validation-report.md).

## Purpose

This plan governs the repeatable implementation loop that changes the first
Collab.AI experience from a development user picker into:

```text
Welcome
  -> protected initial setup
  -> project storage provisioning
  -> first administrator, team, and project creation
  -> team invitation issuance
  -> invitation redemption
  -> authenticated team/project context
  -> workspace loading
```

The loop must deliver these product capabilities:

1. A first visitor starts from a clear `시작하기` action.
2. An authorized bootstrap operator selects and provisions Notion or Obsidian.
3. The bootstrap operator becomes the first team owner and the only initial
   storage administrator.
4. The administrator preregisters prospective team members and issues
   single-use invitation codes.
5. An invited person redeems a code, receives a server session, selects an
   allowed project when needed, and enters the real workspace.
6. Non-storage administrators cannot read, test, replace, or reconfigure
   storage credentials, even by calling HTTP endpoints directly.

This is a security and persistence model change, not only a React screen
change. Compatibility is required for the returning-session and personal
settings behavior, but unauthenticated storage mutation and production user
picker behavior are intentionally removed.

## Source Documents And Evidence

### Repository Guidance

- [Root agent protocol](../../../AGENTS.md)
- [Project structure](../../architecture/project-structure.md)
- [Module operating model](../../architecture/module-operating-model.md)
- [Agent workflow](../../operations/agent-workflow.md)
- [Module boundary map](../../../config/project-structure/module-boundary-map.mjs)

### Loop Architecture

- [Loop Architecture](../../../artifacts/loop-architecture/README.md)
- [Loop Governance](../../../artifacts/loop-architecture/core/loop-governance.md)
- [Loop Execution Guardrails](../../../artifacts/loop-architecture/core/loop-execution-guardrails.md)
- [Loop Plan Generation](../../../artifacts/loop-architecture/skill/loop-plan-generation/SKILL.md)
- [Loop Plan Template](../../../artifacts/loop-architecture/skill/loop-plan-generation/references/plan-document-template.md)
- [Loop Start Hook](../../../artifacts/loop-architecture/hooks/loop-start.md)
- [Slice Execution Hook](../../../artifacts/loop-architecture/hooks/slice-execution.md)
- [Validation Hook](../../../artifacts/loop-architecture/hooks/validation.md)
- [Branch Operation Governance](../../../artifacts/loop-architecture/core/branch-operation-governance.md)

### Display System And Design Loop Guidance

- [Display System boundary](../../../apps/components/supporting-domain/display-system/README.md)
- [Display System design tokens](../../../apps/components/supporting-domain/display-system/styles/design-system.css)
- [Display System themes](../../../apps/components/supporting-domain/display-system/styles/themes.css)
- [Display System component variables](../../../apps/components/supporting-domain/display-system/styles/component-vars.css)
- [Web design-system bundle](../../../apps/web/shared/design-system/README.md)
- [Shared web kit](../../../apps/web/shared/styles/kit.css)
- [Shared web application styles](../../../apps/web/shared/styles/app.css)
- [Design agent-loop packages](../../../artifacts/agent-loop/design/README.md)
- [Frontend Design Source Loop](../../../artifacts/agent-loop/design/frontend-design-source/frontend-design-source-governance-structure.md)
- [Frontend Design Source skill](../../../artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation/SKILL.md)
- [Visual Parity Remediation Loop](../../../artifacts/agent-loop/design/visual-parity-remediation/visual-parity-remediation-governance-structure.md)
- [Visual Parity skill](../../../artifacts/agent-loop/design/visual-parity-remediation/skill/visual-parity-loop-operation/SKILL.md)
- [Generated personal design agent instructions](../../../.collab.artifact/agents/personal/design/instructions.md)
- [Generated personal design skill manifest](../../../.collab.artifact/agents/personal/design/skills/manifest.json)

The generated personal design manifest is discovered runtime evidence, not a
canonical architecture source. It currently declares:

- `frontend-design`, as a remote repository skill for production UI
  composition, hierarchy, and design-system alignment;
- `design-review`, as a local artifact reference for review against the
  application design language.

The referenced local `artifacts/skills/design/design-review/SKILL.md` is not
present at plan-authoring time. No implementation slice may silently assume
that skill is callable. Until the reference is repaired, the guaranteed local
Frontend Design Source and Visual Parity loop packages own the equivalent
contract-authoring and review gates.

### Current Product Evidence

- [React session and onboarding gate](../../../apps/web/react/src/App.tsx)
- [React Display System composition](../../../apps/web/react/src/main.tsx)
- [React session queries](../../../apps/web/react/src/application/queries/use-session-query.ts)
- [Current auth HTTP adapter](../../../apps/components/generic-sub-domain/admin/adapters/inbound/http/auth.controller.ts)
- [Current storage HTTP adapter](../../../apps/components/generic-sub-domain/admin/adapters/inbound/http/admin.controller.ts)
- [Current team HTTP adapter](../../../apps/components/generic-sub-domain/admin/adapters/inbound/http/team.controller.ts)
- [Team storage session](../../../apps/components/generic-sub-domain/admin/adapters/outbound/storage/team-storage-session.ts)
- [Team storage runtime configuration](../../../apps/components/generic-sub-domain/admin/adapters/outbound/storage/runtime-config/storage-config.service.ts)
- [Workspace storage runtime configuration](../../../apps/components/generic-sub-domain/board/adapters/outbound/storage/runtime-config/workspace-storage-config.service.ts)
- [Storage settings workflow](../../../apps/web/react/src/application/workflows/save-storage-settings.ts)
- [Storage setup UI](../../../apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx)
- [Team aggregate](../../../apps/components/core-domain/team-collaboration/domain/team/team.ts)
- [Team policy](../../../apps/components/core-domain/team-collaboration/domain/team/team-policy.ts)
- [Team founding use case](../../../apps/components/core-domain/team-collaboration/application/use-cases/team-founding/found-team-use-case.ts)
- [Member enrollment use case](../../../apps/components/core-domain/team-collaboration/application/use-cases/team-membership/enroll-member-use-case.ts)
- [Current repository ports](../../../apps/components/core-domain/team-collaboration/application/ports/outbound/repositories.ts)
- [Obsidian team adapter](../../../apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/team-obsidian.adapter.ts)
- [Notion team adapter](../../../apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion.adapter.ts)
- [Notion workspace adapter](../../../apps/components/core-domain/workspace/adapters/outbound/notion/workspace-notion.adapter.ts)

## Loop Operating Contract

This plan follows the common loop architecture with the following local
specialization.

### Request Classification

- This document is an execution roadmap.
- Each implementation pass must select one bounded product or contract slice.
- Daily status and generated evidence must not be appended to this roadmap.
- A stopped slice produces a separate model-change proposal only when a stop
  condition below is reached.

### Lifecycle

1. `draft`: this document records the agreed target and validation ladder.
2. `operating`: Phase 0 evidence is recorded and the first implementation slice
   is selected.
3. `improving`: repeated onboarding, adapter, or authorization failures update
   the plan or a local reusable skill.
4. `hardening`: report-only security or governance checks become strict only
   after current violations and migration paths are understood.
5. `complete`: every completion criterion has materialized evidence.

This plan does not create a new loop package under `artifacts/`. It consumes the
common loop mechanics while keeping task state under `docs/plan/`.

### Per-Slice Evidence Packet

Before editing, the worker must record in the loop report or PR description:

- selected phase and one bounded slice;
- owning module and direct consumers;
- selected workflow pattern and execution mode;
- dispatch wave, worker role, and task or agent reference;
- current source references;
- public or HTTP compatibility impact;
- focused validation commands;
- stop or rollback condition;
- files expected to change;
- write scope, worktree, and required output artifact;
- residual security or persistence risk.

### Execution Mode

- Small, serial, or shared-contract slices use `local_coordinator_only`.
- Structured parallel waves use `orca_orchestration` so the run has task,
  dispatch, worker-completion, and fan-in provenance.
- If Orca orchestration is unavailable, do not substitute an untracked
  multi-agent mechanism. Continue serially as `local_coordinator_only` or stop
  the parallel slice and report the unavailable execution mode.
- A run may have one Root Coordinator and at most three active workers.
- The default implementation cap is two concurrent writers in separate
  worktrees with non-overlapping file and module ownership.
- Phase 7 may use all three writer slots only for the contract-locked Admin,
  Board, and Web lanes. Each lane must own one disjoint top-level module root,
  shared contracts and integration files must remain coordinator-owned, and
  the shared evidence packet must record the exact task, dispatch, file scope,
  and stop condition before writing begins.
- When the orchestration runtime places those Phase 7 terminals in one shared
  integration worktree, path isolation replaces worktree isolation only for
  that wave. The coordinator must inspect live changed-file ownership before
  fan-in, stop on the first overlap, and keep root configuration, public
  contracts, E2E fixtures, generated output, and the active plan serial.
- Workers may not create nested workers. The Root Coordinator owns every
  dispatch, interruption, reassignment, and final synthesis.
- Work proceeds through shared evidence, bounded production, independent
  validation, fan-in, and revision or stop.

### Design Loop Consumption

The onboarding UI consumes the reusable design loops in this order:

1. **Display System evidence intake**: inventory the current tokens, themes,
   component variables, shared kit, and representative authenticated screens.
2. **Frontend Design Source**: promote stable intent into an onboarding design
   brief, component contracts, information slots, responsive rules,
   interaction states, and selector coverage before visual implementation.
3. **Frontend implementation**: compose product-specific React UI in
   `@collab/app-web` using Display System public styles and existing web
   conventions.
4. **Visual Parity Remediation**: compare current onboarding renders with the
   accepted design contract and representative existing Collab.AI surfaces,
   then distinguish true design drift from allowed dynamic data differences.
5. **Promotion audit**: record what became stable design intent, remaining
   gaps, validation evidence, and any reusable Display System gap.

The two reusable loop packages remain `report_only`; referencing them does not
activate parallel agents or authorize generated task state inside
`artifacts/agent-loop/**`. Run-specific evidence belongs in the selected slice
report or PR evidence.

The personal design agent's `frontend-design` guidance may supplement step 2
and step 3 when its remote source is available and reviewed. It must defer to
the repository Display System and this plan when a generic aesthetic rule
conflicts with existing product language. The missing local `design-review`
skill is not a blocker because step 4 has a guaranteed local loop, but its
manifest drift must be reported during Phase 0.

## Agent Workflow Architecture

### Topology

The plan uses one supervised coordinator tree rather than unrestricted
hierarchical delegation:

```text
Root Coordinator
  -> shared evidence and contract locks
  -> bounded reviewer or implementation workers
  -> independent validators
  -> coordinator-owned fan-in and completion decision
```

The Root Coordinator owns:

- slice selection, dependency readiness, and the shared evidence packet;
- public contract, schema, authorization, and Display System decision locks;
- worker and worktree assignment;
- fan-in classification and disagreement resolution;
- final integration, validation selection, and completion claims.

Workers own one bounded output contract. Declaring a role or receiving a
worker-completion message does not prove the role executed. The named artifact
must exist, include execution provenance, and be synthesized by fan-in.

### Phase Dependency DAG

Phase numbers describe product intent, but dependency readiness controls
dispatch:

```text
Phase 0
  |-- Phase 1: session, permission, secret control plane
  `-- Phase 2: invitation domain and directory ports
        `-- Phase 3: Obsidian writer and provisioning

Phase 1 + Phase 2 + Phase 3
  `-- Phase 4: bootstrap coordinator and first administrator
        |-- Phase 5: design source and onboarding UI
        `-- Phase 6A: invitation security and redemption backend

Phase 5 + Phase 6A
  `-- Phase 6B: invitation entry and administration UI
        `-- Phase 7: authorization enforcement
              `-- Phase 8: Notion parity
                    `-- Phase 9: hardening and delivery
```

Allowed overlap:

- Phase 1 and Phase 2 may run in parallel after Phase 0 fan-in because they
  write different owning modules and Phase 2 remains independent from hashing
  and sessions.
- Phase 5 design-source work and Phase 6A backend work may run in parallel only
  after Phase 4 freezes the relevant HTTP, session, capability, and error-shape
  contracts.
- Phase 6B UI waits for both the accepted Phase 5 component contract and Phase
  6A inbound/read-model contract.
- Phase 8 implementation remains after Phase 7; only read-only Notion evidence
  collection or test-case inventory may start earlier.
- Phase 9 independent validation lanes may run in parallel after all accepted
  implementation changes are present in the fan-in worktree.

### Pattern Selection

| Phase | Primary pattern       | Nested pattern                             | Parallel use and reason                                                                                                                                           |
| ----- | --------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | `fan_out_fan_in`      | `expert_pool`                              | Auth callers, persistence/storage, and Web/Display evidence are independent read-only investigations.                                                             |
| 1     | `generator_validator` | `pipeline`                                 | One control-plane writer produces bounded contracts and adapters; a separate reviewer validates secrets, concurrency, and boundaries.                             |
| 2     | `generator_validator` | `pipeline`                                 | One team-domain writer owns semantic change; validation remains independent and Phase 1 may proceed concurrently.                                                 |
| 3     | `pipeline`            | `generator_validator`                      | Transport, reconciliation, writer, and contract tests have an ordered dependency, with bounded read-only validation.                                              |
| 4     | `pipeline`            | `fan_out_fan_in` and `generator_validator` | The Admin journal and final commit remain serial; Team, Workspace, and internal-runtime provider adapters may fan out only after their step contracts are locked. |
| 5     | `pipeline`            | `fan_out_fan_in` and `generator_validator` | Design brief precedes component contracts; contract and visual reviews can fan out before one React integration owner writes shared surfaces.                     |
| 6     | `supervisor`          | `pipeline`                                 | Security/redemption backend, invitation entry, and owner administration are capability lanes joined through frozen contracts.                                     |
| 7     | `expert_pool`         | `fan_out_fan_in`                           | Admin, Board, Web capability visibility, and E2E authorization can be reviewed or patched by non-overlapping owners after the central guard contract is locked.   |
| 8     | `pipeline`            | `generator_validator`                      | Notion discovery, reconciliation, writes, and parity checks remain ordered while the validator stays independent.                                                 |
| 9     | `fan_out_fan_in`      | `expert_pool`                              | Restart, concurrency, authorization, redaction, storage recovery, UI, and fitness evidence can be validated independently.                                        |

No phase uses `hierarchical_delegation`. The work has multiple module owners,
but one Root Coordinator can preserve contract and evidence boundaries with the
three-worker cap. Adding area coordinators would increase synthesis cost without
a distinct output contract.

### Minimal Role Set

Only select roles that produce distinct artifacts for the current slice.

| Role                             | Responsibility                                                                             | Write authority                                                      | Expected output                                           |
| -------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- | --------------------------------------------------------- |
| Root Coordinator                 | Select slice, lock contracts, dispatch, fan in, integrate, and decide completion           | Shared evidence, fan-in report, integration-owned files              | Shared evidence packet, fan-in report, implementation log |
| Auth And Security Reviewer       | Inspect sessions, permissions, secrets, invitation security, and HTTP exposure             | Read-only unless selected as the sole module writer                  | Security finding packet                                   |
| Storage And Persistence Reviewer | Inspect control storage, Obsidian/Notion behavior, reconciliation, restart, and conflicts  | Read-only unless selected as the sole adapter writer                 | Storage finding packet                                    |
| Domain Contract Worker           | Implement or review team invitation, membership, and repository-port semantics             | One bounded core-domain worktree                                     | Domain patch and finding packet                           |
| Runtime Integration Worker       | Implement or review Admin/Board adapters and composition                                   | One bounded runtime-module worktree                                  | Runtime patch and finding packet                          |
| Web And Design Worker            | Author design-source contracts or implement bounded React surfaces using Display System    | One bounded Web worktree; no global token edits without reassignment | Design/UI packet and bounded patch                        |
| Validation Worker                | Run focused tests, architecture checks, E2E, accessibility, or visual review independently | Read-only by default; test-fixture writes require explicit ownership | Validation finding packet                                 |

Do not activate all roles for every phase. A worker that has no distinct output
or non-overlapping evidence scope remains `declared_not_executed`.

### Run Artifact Contract

Before parallel dispatch, select a run ID and create or name this companion
evidence layout:

```text
docs/plan/react/storage-bootstrap-invitation-access-loop/<run-id>/
  00-shared-evidence.md
  10-<role>-finding-packet.md
  20-<role>-finding-packet.md
  30-<role>-finding-packet.md
  80-fan-in-report.md
  90-implementation-log.md
  99-validation-report.md
```

The plan roadmap must not receive daily run status. Run-specific evidence goes
into the selected companion directory or the PR evidence named by the shared
packet.

`00-shared-evidence.md` must include:

- run ID, selected phase and slice, dependency readiness, and execution mode;
- source refs, current contract snapshots, scope, and non-scope;
- owning modules, direct consumers, and file/worktree map;
- forbidden assumptions and plan stop conditions;
- expected worker outputs and validation refs;
- context budget: the smallest required files plus role-specific discovery
  permission.

Every role finding packet must include:

```text
execution_mode
executor
task_or_agent_ref
started_at
completed_at
files_written
provenance_check
evidence_inspected
accepted_findings
rejected_or_non_applicable_findings
unresolved_or_stop_findings
validation_refs
residual_risk
```

Chat summaries, terminal output, worker status, or an Orca
`worker_done`/completion signal support provenance but never replace the
required packet.

### Dispatch Waves

| Wave                      | Owner                   | Parallel                                                                                       | Required output and gate                                                                                             |
| ------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 0. Shared evidence        | Root Coordinator        | No                                                                                             | `00-shared-evidence.md`; dependencies, contracts, roles, worktrees, and output paths are locked.                     |
| 1. Independent review     | Selected reviewers      | Yes, up to three read-only workers                                                             | One finding packet per selected role. No implementation starts from unsynthesized findings.                          |
| 2. Review fan-in          | Root Coordinator        | No                                                                                             | `80-fan-in-report.md` classifies all findings and locks the accepted implementation scope.                           |
| 3. Bounded implementation | Selected module writers | Yes, normally two isolated writers; Phase 7 permits the explicitly locked three-lane exception | Bounded patches plus updated role packets; shared files stay coordinator-owned.                                      |
| 4. Independent validation | Validation workers      | Yes when commands and mutable fixtures do not contend                                          | Validation packets covering focused behavior, security, visual, or architecture criteria.                            |
| 5. Final fan-in           | Root Coordinator        | No                                                                                             | Integration, `90-implementation-log.md`, `99-validation-report.md`, execution matrix, residual risk, and next slice. |

Wave 1 can be omitted for a small, well-understood slice. In that case the Root
Coordinator records why the role was `coordinator_executed`. Wave 2, the
implementation scope lock, and final validation cannot be omitted when multiple
workers participate.

### Parallel Write Policy

Parallel-safe work:

- read-only caller, adapter, design-system, security, and test inventory;
- Phase 1 Admin control-plane work and Phase 2 team-domain work in separate
  worktrees after Phase 0 fan-in;
- component-contract authoring for components with separate selectors and
  information slots after the design brief is accepted;
- bounded Web component work in separate folders after route, query, and API
  contracts are frozen;
- Admin and Board guard application after the common authorization contract is
  accepted;
- independent Phase 9 validation commands that do not mutate the same fixtures,
  snapshots, generated outputs, ports, or external repositories.

Serial-only work:

- public HTTP, inbound/read-model, session, permission, or invitation contract
  decisions;
- bootstrap prepared/committed/failed transitions and first-administrator
  orchestration;
- shared package exports, composition roots, schema versions, and migrations;
- `App.tsx`, top-level routing, shared React query keys, and cross-feature cache
  invalidation integration;
- global Display System tokens, themes, shared kit styles, and design-system
  bundle generation;
- shared E2E fixtures, snapshot baselines, external Notion/Obsidian test state,
  root configuration, governance scripts, and final fan-in.

One file has one owner in a dispatch wave. If two lanes need the same file,
stop the parallel write, return the file to the Root Coordinator, and either
serialize the edits or redefine the slice.

### Fan-In And Disagreement Policy

The Root Coordinator owns `80-fan-in-report.md` and the final execution matrix.
The report must classify every selected role as:

- `completed`;
- `coordinator_executed`;
- `declared_not_executed`;
- `blocked`;
- `deferred`.

It must classify each finding as:

- accepted for the current implementation wave;
- rejected with evidence;
- deferred with owner and target phase;
- unresolved and blocking.

Disagreement is resolved by current source evidence, owning module contracts,
tests, and governance in that order. Majority voting does not override a
security invariant, public-contract conflict, unknown data migration, or plan
stop condition. Those findings stop implementation and require a model-change
proposal.

The fan-in execution matrix must record:

| Role | Expected artifact | Execution mode | Task or agent ref | Worktree or files | Status |
| ---- | ----------------- | -------------- | ----------------- | ----------------- | ------ |

No parallel phase is complete until every selected role is present in this
matrix and all completed role packets have materialized provenance.

### Phase-Specific Parallel Lanes

#### Phase 0

Run three read-only lanes:

1. auth, authorization, HTTP caller, and dev-picker evidence;
2. control-store, secret lifetime, Obsidian/Notion, restart, and reconciliation
   evidence;
3. React, Display System, design skill, current UI, theme, and viewport evidence.

Fan-in locks the control-store/secret-store decision, compatibility callers,
design evidence set, Phase 1/2 write scopes, and unresolved stop findings.

#### Phase 1 And Phase 2

After Phase 0 fan-in, Phase 1 and Phase 2 may use separate worktrees and proceed
concurrently:

- Phase 1 owns only Admin control-plane session, permission, secret, and audit
  capabilities;
- Phase 2 owns only team-domain invitation, membership, lifecycle, and
  storage-neutral directory ports.

Before Phase 3 or Phase 4, the coordinator runs a contract fan-in for shared
invitation identifiers, actor/session projection, error language, and
composition responsibilities.

#### Phase 3

Use one adapter writer. Transport/reconciliation implementation remains ordered.
A read-only validator may prepare contract scenarios or review idempotency and
conflict behavior concurrently, but it must not edit the writer's fixtures.

#### Phase 4

Split Phase 4 into one coordinator-owned serial control lane and bounded
provider lanes:

```text
4A Admin journal and security-control contract lock
  -> 4B provider-neutral Team/Workspace receipt and step contract lock
       |-- 4C-Team: Team schema provisioning and first-directory adapters
       |-- 4C-Workspace: Workspace provisioning adapter
       `-- 4C-Runtime: authenticated Admin-to-Board internal transport
            -> coordinator fan-in and concrete Admin provider composition
                 -> serial first-owner/session/recovery commit
```

`4C-Team`, `4C-Workspace`, and `4C-Runtime` may run concurrently only when:

- the journal step order, provider-neutral input, receipt, failure, and
  reconciliation contracts are already frozen;
- each lane owns a different module and report path;
- no lane edits Admin composition, the active plan, root manifests, the lock
  file, or another lane's public surface;
- dependency and shared-export changes remain coordinator-owned;
- live provider fixtures, parent resources, ports, and external mutation state
  are not shared between workers.

The Team lane must expose independently idempotent actions for:

1. `team-storage`: inspect/provision five Team resources and schemas and
   persist their bindings, without creating the first directory rows;
2. `first-directory`: create-or-exact-match the first user, team, owner
   membership, project, and work-area rows only after both storage steps have
   succeeded.

Combining these actions into one provider call is a stop finding because it
would violate the journal order or require an invented success receipt. The
Workspace lane owns only `workspace-storage`. The Runtime lane owns only the
authenticated internal transport and must not create a second journal.

After provider workers finish, the Root Coordinator must serially:

1. inspect every patch and required role packet;
2. reject first-result discovery, implicit parent selection, raw provider
   errors, credentials in receipts, or fake/no-op success;
3. resolve dependency, shared export, schema, configuration, and composition
   changes;
4. wire one concrete Admin `BootstrapProviderOperations` implementation;
5. run focused module checks followed by cross-module typecheck and fitness;
6. record worker completion, coordinator takeover, rejection, or reassignment
   in the fan-in execution matrix.

Do not parallelize the Admin bootstrap state machine, operation migrations,
first-owner permission/session/recovery commit, secret commit, or
setup-session completion across writers. Independent validators may review
those serial changes after integration, but they remain read-only unless the
coordinator explicitly assigns a bounded correction.

#### Phase 5

Use the Frontend Design Source sequence:

1. coordinator-owned design brief;
2. parallel component-contract and token/selector reviewers after brief
   acceptance;
3. design fan-in and contract lock;
4. at most two Web writers with non-overlapping routing/state and presentational
   component scopes;
5. parallel accessibility, theme/responsive, and visual-parity reviewers;
6. one coordinator-owned React and Display System fan-in.

Global tokens, shared kit styles, top-level routing, query-client integration,
and visual baselines remain serial.

#### Phase 6

Split the phase into:

- `6A`: invitation hashing, rate limiting, timing-safe verification,
  claim/redeem reconciliation, session issue, and protected audit;
- `6B`: invitation-code entry and session/cache refresh UI;
- `6C`: owner member/invitation administration UI.

`6A` may overlap Phase 5 after the Phase 4 contract lock. `6B` and `6C` may run
in separate Web component scopes only after the `6A` API/read-model fan-in and
Phase 5 design contract are accepted.

#### Phase 7

Lock the common actor, session, capability, error-shape, CSRF/origin, and
service-identity contracts serially. Then allow separate Admin, Board, and Web
capability lanes. This is the only implementation phase that may occupy all
three writer slots at once, because its accepted scope map is limited to:

- Admin: `apps/components/generic-sub-domain/admin/**`;
- Board: `apps/components/generic-sub-domain/board/**`;
- Web: `apps/web/react/src/**`.

The Root Coordinator exclusively owns the active plan, shared authorization
matrix, E2E fixtures, root configuration, and final cache/caller integration.
Any lane that needs another lane's file or a public-contract change must stop
and return the decision to the coordinator. Fan-in starts only after all three
finding packets and changed-file inventories materialize; it runs the full
authorization matrix and rejects broad URL-prefix bypasses or inconsistent
`401`/`403` behavior.

#### Phase 8

Use one Notion writer and separate read-only contract/parity validation.
External live-test state is serial and coordinator-owned. Do not run concurrent
workers against the same Notion parent or databases.

#### Phase 9

First fan out read-only validation lanes for:

- restart and durability;
- bootstrap and invitation concurrency;
- role/direct-API authorization;
- secret and audit redaction;
- storage outage and recovery;
- React accessibility, theme, responsive, and visual parity;
- architecture fitness and documentation responsibility drift.

If those packets reject source behavior, start a second fan-out only after all
findings have materialized. The correction wave uses these exclusive owners:

- Admin/Team writer: bootstrap and invitation terminal-handoff durability plus
  the plan-approved owner member facade;
- Board/Workspace/Chat writer: storage outage fail-closed behavior, projection
  invalidation, released-status redaction, and exact safe-error guards;
- React writer: owner member administration, sensitive capture boundaries,
  bounded copy, accessibility/selectors, reduced motion, and semantic Display
  System styling.

The Root Coordinator owns the contract bridge between member-facade and React
DTOs, all cross-lane E2E fixtures, browser captures, active-plan edits, and
final integration. Writers do not validate their own acceptance. After source
fan-in, independent read-only validators re-audit each corrected lane from the
immutable original findings before the Root Coordinator runs the final command
ladder and maps results to the completion criteria.

### Interruption And Resume

- Only the Root Coordinator may pause, cancel, or reassign a worker.
- A stopped worker must leave its finding packet with current evidence,
  files-written list, validation state, unresolved questions, and safe next
  action.
- Another worker may resume only from the materialized packet and current Git
  state, never hidden conversation memory.
- If a worker changes files outside its assigned scope, stop that lane, preserve
  the evidence, and require coordinator review before reuse.
- If the base branch changes during a parallel wave, finish or stop the current
  fan-in before merging the base update into published worktrees.
- Do not retry the same failing dispatch more than twice without changing the
  evidence packet, scope, or owner.

### Improvement Targets

| Dimension              | Baseline problem                                                                        | Workflow improvement                                                                               | Evidence                                                                               |
| ---------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Speed                  | Independent investigations, module work, and validation are serialized.                 | Parallelize read-only review, Phase 1/2, bounded UI lanes, module guard lanes, and Phase 9 checks. | Dispatch duration, blocked wait time, and serial versus parallel lane count in fan-in. |
| Quality and root cause | A single worker can conflate domain, runtime, UI, storage, and security findings.       | Use role-specific packets and generator-validator or expert review before implementation.          | Accepted, rejected, deferred, unresolved, and repeated finding categories.             |
| Governance safety      | Parallel edits can cross module, secret, public-contract, or Display System boundaries. | One owner per file, separate worktrees, serial contract locks, and coordinator fan-in.             | Execution matrix, files-written map, stop findings, and fitness evidence.              |

### Agent Architecture Stop Conditions

Stop parallel execution and return to coordinator-owned serial work when:

- ownership, public contract, worktree, file scope, or expected output remains
  ambiguous;
- a shared evidence packet or fan-in artifact path is missing;
- two writers need the same file, export map, composition root, schema,
  migration, global token, E2E fixture, or external storage state;
- a worker needs authority outside the selected slice or attempts to weaken a
  security, storage, or architecture stop condition;
- worker output is not materialized or provenance cannot be verified;
- fan-in cannot classify a finding as accepted, rejected, deferred, or
  unresolved;
- validation cannot map a change back to the selected finding and completion
  criterion;
- orchestration becomes unavailable after dispatch and worker state cannot be
  verified.

## Module And Workstream Roles

### `@collab/feature-team-collaboration`

Owns:

- team founding and lifecycle;
- team membership and roles;
- team invitation business language and invariants;
- invitation eligibility, expiry, redemption, revocation, and enrollment
  decisions;
- public inbound and read-model contracts for those capabilities;
- storage-neutral repository and writer ports for team directory data.

### `@collab/app-admin`

Owns:

- bootstrap control-plane orchestration;
- setup-session, normal-session, and authorization use cases;
- system-level `storage:manage` permission;
- HTTP and CQRS adapters for bootstrap, invitation redemption, sessions, and
  protected administration;
- secret, session, invitation-security, permission, and audit adapters;
- composition across team collaboration and storage runtime ports.

### `@collab/app-board`

Owns:

- workspace storage endpoint collaboration;
- workspace storage provisioning and schema verification;
- project workspace reads and writes after an authorized context is resolved;
- rejecting workspace access that is outside the authenticated membership and
  selected project.

It does not decide identity, invitation, or team membership.

### `@collab/app-web`

Owns:

- Welcome, setup wizard, invitation redemption, and first-project UI;
- rendering server-projected capabilities;
- query/mutation state, retry, recovery, and accessible form feedback;
- workspace loading only after an authenticated, authorized context exists.

It does not decide whether an actor is a storage administrator and must not
persist storage credentials, invitation secrets, or authority in browser
storage.

### Control And Security Persistence

The control persistence adapter owns operational security state that must not
live inside the selected project repository:

- bootstrap completion and bootstrap-token hash;
- storage administrator grants;
- invitation code hashes and redemption state;
- sessions and session rotation state;
- encrypted storage secret references;
- authorization and storage-change audit events.

The first implementation may use a local durable database behind explicit
ports. A production store can replace it without changing domain or inbound
contracts.

## Non-Responsibilities

- Notion and Obsidian must not become session or plaintext credential stores.
- A team `owner` role must not automatically grant global `storage:manage`.
- React route visibility must not be treated as authorization.
- The browser must not choose the effective `userId`; protected handlers derive
  the actor from the session.
- `domain/` must not import NestJS, React, Node crypto, Notion SDK, Obsidian
  transport, cookies, databases, or environment variables.
- `application/` must not construct concrete session, secret, storage, or SDK
  adapters.
- `@collab/app-board` must not own user authentication or team invitation
  policy.
- This loop does not add password authentication, email delivery, OIDC, or
  Passkeys. Those are later identity-access capabilities.
- This loop does not redesign mission, document, agent, or collaboration
  workflows beyond the authorization needed to load their workspace.

## Current Pressure

### Startup Deadlock

The current React app loads `/auth/users` after finding no session. That user
list depends on a working team storage adapter. Storage configuration UI is
mounted only inside the authenticated application, so a fresh installation can
be unable to create the condition required for login.

### Development Identity Picker Is Not Authentication

The current login endpoint accepts a selected `userId` and writes that value
directly to an HttpOnly cookie. The team endpoints still accept actor-like
`userId` values from query strings or request bodies. This is suitable only as
an explicitly enabled local development picker.

### Storage Errors Collapse Into Empty Users

The team storage session records adapter errors internally and can leave an
empty projection. The UI cannot reliably distinguish:

- unconfigured storage;
- unreachable or invalid storage;
- valid but empty storage;
- ready storage with no pending personal settings.

### Storage Configuration Is Process-Local

Team and workspace runtime configuration currently keep mutable adapter
credentials in memory with environment-variable fallback. A successful UI
configuration is not a durable bootstrap result across service restarts.

### Team Write Path Is Incomplete

The team feature has founding, member enrollment, role reassignment, departure,
and project enrollment language, but the runtime does not compose those use
cases against durable Notion or Obsidian directory writers.

The current team repository port is synchronous and only has an in-memory
adapter. External stores require an asynchronous, idempotent collaboration.

### Adapter Provisioning Is Uneven

- Obsidian can scaffold empty YAML files and write some settings, but it does
  not expose a complete team directory upsert contract.
- Notion team storage discovers and reads exact database names, but does not
  provision or write team, user, membership, project, and invitation-related
  records.
- Notion workspace storage may choose the first accessible page when creating a
  documents database; initial setup must select or confirm an explicit parent
  instead of making that decision implicitly.

### Authorization Is Not Enforced At The HTTP Boundary

Storage and team endpoints do not yet prove:

- a valid session;
- team membership;
- team role;
- global storage-administrator permission;
- CSRF/origin intent for credential-changing requests.

## Accepted Target Decisions

These decisions are selected by this plan. Reversing one requires a
model-change proposal.

1. `시작하기` is the stable entry action for both fresh and configured
   installations.
2. `GET /bootstrap/status` exposes a safe, credential-free startup state.
3. Initial setup requires a short-lived setup session created from a one-time
   bootstrap token.
4. The first administrator is both the first team `owner` and the initial
   holder of system permission `storage:manage`.
5. Team ownership and storage administration remain distinct authorities.
6. Invitation codes are high-entropy, expiring, revocable, and single-use.
7. Invitation redemption creates or activates the user membership and issues a
   server session; the code is not a reusable password.
8. Returning access in the first release relies on the durable session.
   Recovery-code reissue is permitted; Passkey or OIDC enrollment is deferred.
9. Project repository records and security control records are stored
   separately.
10. Storage credentials are stored only in a secret adapter or secret
    reference, never in Notion/Obsidian content or browser storage.
11. Storage test and provisioning are coordinated on the server across team
    and workspace endpoints.
12. Team and project writes to external storage are idempotent by stable IDs.
13. The existing development picker may remain temporarily only behind an
    explicit `COLLAB_AUTH_MODE=dev-picker` mode and must be unavailable in the
    production mode.
14. Protected APIs derive the actor from the session and reject mismatched or
    unauthorized resource scopes.

## Target User Scenarios

### Scenario A. First Administrator

```text
Welcome
  -> 시작하기
  -> uninitialized status
  -> enter bootstrap token
  -> choose Notion or Obsidian
  -> test connection and write permission
  -> provision/reconcile schema
  -> enter administrator, team, and first-project information
  -> create optional member invitations
  -> review
  -> complete bootstrap
  -> receive owner session and recovery material
  -> enter workspace
```

### Scenario B. Invited Team Member

```text
Welcome
  -> 시작하기
  -> ready status
  -> enter invitation code
  -> invitation validated and atomically claimed
  -> user and membership upserted
  -> server session issued
  -> choose an allowed project when no personal setting exists
  -> workspace snapshot loaded
```

### Scenario C. Returning User

```text
Welcome/bootstrap gate
  -> valid session found
  -> membership and personal context revalidated
  -> workspace loaded
```

### Scenario D. Non-Administrator Opens Settings

```text
authenticated member
  -> storage navigation is absent
  -> direct storage mutation request returns 403
  -> no credential detail is included in responses
```

### Scenario E. Storage Failure After Bootstrap

```text
returning user
  -> session remains valid
  -> bootstrap status reports storage-error
  -> member sees unavailable/retry guidance
  -> storage administrator sees protected recovery action
  -> successful recovery invalidates projections and reloads context
```

## Bootstrap State Model

The public status is intentionally coarse:

```ts
type BootstrapStatus =
  | { state: 'uninitialized' }
  | { state: 'configuring'; resumable: boolean }
  | { state: 'ready' }
  | { state: 'storage-error'; retryable: boolean };
```

Detailed diagnostics require either a setup session or an authenticated
`storage:manage` principal.

The React route state is:

```text
checking
  -> welcome
  -> setup-unlock
  -> setup-storage
  -> setup-team
  -> setup-members
  -> setup-review
  -> invitation-entry
  -> project-context
  -> ready
  -> recoverable-error
  -> terminal-error
```

The state machine, not ad hoc component booleans, decides which requests may
run. Workspace queries remain disabled until `ready`.

## Storage Provisioning Requirements

### Obsidian

Required operator inputs and prerequisites:

- running Obsidian instance and open target Vault;
- enabled Local REST API plugin;
- API URL from the plugin configuration;
- API key;
- read, write, directory-list, and delete capability;
- permission to create `collab/settings/`.

Provisioning must reconcile these canonical files:

```text
collab/settings/teams.collab.yaml
collab/settings/users.collab.yaml
collab/settings/memberships.collab.yaml
collab/settings/projects.collab.yaml
collab/settings/work-areas.collab.yaml
collab/settings/personal-settings.collab.yaml
collab/settings/agents.collab.yaml
```

The test sequence must verify:

1. authentication;
2. Vault reachability;
3. canonical path read;
4. sentinel write;
5. sentinel readback;
6. sentinel cleanup;
7. existing schema version compatibility.

The API URL default must not override the plugin's displayed configuration.
Existing `27123`/`27124` documentation drift must be resolved in the focused
adapter/UI slice.

### Notion

Required operator inputs and prerequisites:

- integration token;
- explicitly selected or confirmed parent page;
- integration access to that page;
- use-existing versus provision-new choice;
- optional existing database IDs.

Team directory provisioning must reconcile:

| Database             | Required properties                                                                  |
| -------------------- | ------------------------------------------------------------------------------------ |
| `Collab Teams`       | `TeamId`, `Name`, `Short`, `Accent`, `Language`, `Status`                            |
| `Collab Users`       | `UserId`, `DisplayName`                                                              |
| `Collab Memberships` | `TeamId`, `UserId`, `Role`                                                           |
| `Collab Projects`    | `ProjectId`, `TeamId`, `Name`, `Description`, `Color`, `Status`, `ActiveWorkAreaIds` |
| `Collab Work Areas`  | `WorkAreaId`, `Label`, `Description`, `Color`, `Order`                               |

Workspace provisioning must reconcile `Collab Documents` through the workspace
module's owned schema contract.

Provisioning rules:

- verify property types, not only names;
- add missing compatible properties;
- stop on destructive type mismatch;
- never select an arbitrary first accessible page without operator
  confirmation;
- record discovered IDs in durable non-secret configuration;
- keep the token in the secret store;
- make create/reconcile idempotent.

## Invitation And Session Model

### Invitation Domain Value

The team collaboration domain owns an invitation with at least:

```ts
type TeamInvitation = {
  inviteId: string;
  teamId: string;
  prospectiveUserId: string;
  displayName: string;
  role: 'member' | 'observer';
  title?: string;
  status: 'pending' | 'redeeming' | 'redeemed' | 'revoked' | 'expired';
  expiresAt: Date;
  createdBy: string;
  createdAt: Date;
  redeemedAt?: Date;
};
```

The domain does not contain the plaintext code or hashing implementation.

### Security Record

The control store owns:

```ts
type InvitationSecretRecord = {
  inviteId: string;
  codeHash: string;
  codePrefix: string;
  attemptCount: number;
  claimedAt?: string;
  sessionId?: string;
};
```

Security requirements:

- at least 128 bits of cryptographic randomness;
- plaintext shown only on creation or explicit rotation;
- high-entropy token hash stored with a server-side pepper policy;
- timing-safe comparison;
- default seven-day expiry;
- one successful redemption;
- compare-and-set claim before external writes;
- rate limits by network source and code prefix;
- generic invalid/expired/revoked response;
- audit events for issue, rotate, revoke, claim, redeem, and failure threshold.

### Redemption Consistency

Notion and Obsidian do not provide a shared transaction with the control store.
Redemption therefore uses a resumable idempotent workflow:

```text
validate code
  -> claim invitation as redeeming
  -> upsert user by userId
  -> upsert membership by teamId + userId
  -> create default personal context if policy allows
  -> create session
  -> mark invitation redeemed
```

A retry resumes from the durable claim and must not create duplicates. A
reconciliation task reports stuck `redeeming` records.

### Session

- Cookie contains an opaque session identifier, not `userId`.
- Cookie is `HttpOnly`, `SameSite=Lax` or stricter, and `Secure` outside local
  HTTP development.
- Session state records principal, issued time, expiry, rotation, and
  revocation.
- State-changing requests require same-origin/CSRF protection.
- Logout revokes the server session.
- Membership and permission changes invalidate or re-evaluate affected
  sessions.

## Authorization Model

### Team Roles

- `owner`: team settings and member administration; at least one remains.
- `member`: normal project participation.
- `observer`: read-only project participation.

### System Permission

- `storage:manage`: inspect protected storage diagnostics, test credentials,
  change secrets, provision schema, switch adapter, and recover storage.

The permission is not inferred from `owner`.

### Capability Matrix

| Capability                               | Public | Setup session | Observer | Member | Owner |  Storage admin |
| ---------------------------------------- | -----: | ------------: | -------: | -----: | ----: | -------------: |
| Read coarse bootstrap status             |    yes |           yes |      yes |    yes |   yes |            yes |
| Unlock initial setup                     |  token |           n/a |       no |     no |    no |             no |
| Test/provision storage before completion |     no |           yes |       no |     no |    no |             no |
| Redeem invitation                        |   code |            no |       no |     no |    no |             no |
| Read allowed projects                    |     no |            no |      yes |    yes |   yes |            yes |
| Issue/revoke team invitations            |     no |            no |       no |     no |   yes | yes when owner |
| Change team membership role              |     no |            no |       no |     no |   yes | yes when owner |
| Read redacted storage health             |     no |            no |      yes |    yes |   yes |            yes |
| Read protected storage diagnostics       |     no |            no |       no |     no |    no |            yes |
| Change storage credentials or adapter    |     no |            no |       no |     no |    no |            yes |

Every server handler enforces the matrix. React only projects it.

## Capability And Collaboration Classification

| Capability                      | Classification                             | Owner                                | Collaborators                       |
| ------------------------------- | ------------------------------------------ | ------------------------------------ | ----------------------------------- |
| Bootstrap status and claim      | admin control-plane application capability | `@collab/app-admin`                  | control store, secret store         |
| Storage test/provision/recovery | cross-runtime orchestration                | `@collab/app-admin` composition      | team storage, board storage         |
| Team invitation policy          | domain collaboration                       | `@collab/feature-team-collaboration` | invitation repository               |
| Invitation code verification    | security adapter collaboration             | `@collab/app-admin`                  | control store, crypto adapter       |
| User and membership upsert      | team directory capability                  | `@collab/feature-team-collaboration` | Notion/Obsidian writer adapters     |
| Session issue/revoke            | admin application capability               | `@collab/app-admin`                  | session store, cookie adapter       |
| Project authorization           | application policy enforcement             | team collaboration + board           | session principal, workspace reader |
| Welcome/setup/join UI           | web adapter capability                     | `@collab/app-web`                    | bootstrap/auth HTTP contracts       |
| Architecture enforcement        | governance concern                         | repository governance                | package typecheck, fitness, E2E     |

## Contract Placement And Ownership

### Domain

Place in `@collab/feature-team-collaboration/domain`:

- invitation status and lifecycle decisions;
- invitation expiry/revocation/redemption rules;
- membership eligibility and sole-owner invariants;
- team-role vocabulary.

### Inbound Application Ports

Place in explicit team-collaboration inbound surfaces:

- found first team;
- issue invitation;
- revoke or rotate invitation;
- redeem invitation;
- enroll or upsert member;
- reassign role;
- depart member.

Place in admin application inbound ports:

- read bootstrap status;
- unlock setup;
- provision storage;
- complete bootstrap;
- issue/revoke session;
- authorize permission.

### Outbound Application Ports

Use capability-named ports:

- `TeamDirectoryRepository` or equivalent async read/write collaboration;
- `InvitationRepository`;
- `InvitationSecretRepository`;
- `SessionRepository`;
- `BootstrapStateRepository`;
- `PermissionRepository`;
- `SecretStore`;
- `AuditPublisher`;
- team and workspace storage provisioning ports.

Do not create a neutral `contracts/`, `types/`, or `shared-auth/` warehouse.
Contracts remain near their owning capability.

### Public Surfaces

- Team capabilities are exported only through the existing `./inbound`,
  `./read-model`, and `./composition` surfaces.
- Concrete Notion, Obsidian, session, secret, or crypto adapters are not exposed
  from the feature root.
- Admin and board runtime clients may expose stable transport-neutral DTOs from
  their existing public entries.
- Web must not deep-import runtime adapter internals.

## HTTP Contract Draft

Names remain draft until Phase 1 contract tests select exact DTOs.

### Public And Session

```http
GET  /bootstrap/status
POST /bootstrap/unlock
GET  /auth/session
POST /auth/invitations/redeem
POST /auth/logout
```

### Setup Session Only

```http
POST /bootstrap/storage/test
POST /bootstrap/storage/provision
POST /bootstrap/team
POST /bootstrap/invitations
POST /bootstrap/complete
```

### Authenticated Team Owner

```http
GET    /admin/teams/:teamId/members
GET    /admin/teams/:teamId/invitations
POST   /admin/teams/:teamId/invitations
POST   /admin/teams/:teamId/invitations/:inviteId/rotate
DELETE /admin/teams/:teamId/invitations/:inviteId
PATCH  /admin/teams/:teamId/members/:userId
DELETE /admin/teams/:teamId/members/:userId
```

### Storage Administrator

```http
GET  /admin/storage/status
GET  /admin/storage/diagnostics
POST /admin/storage/test
POST /admin/storage/configure
POST /admin/storage/reload
POST /admin/storage/transfer
```

The existing team and workspace storage endpoints may remain internal
composition targets during migration. Browser clients should converge on one
coordinated admin facade.

### Compatibility Policy

- Preserve `GET /auth/session` and `POST /auth/logout` response intent.
- Replace the direct `userId` cookie with an opaque server session behind the
  same frontend capability.
- Keep `GET /auth/users` and `POST /auth/login` only in explicit dev-picker
  mode during migration.
- Return `404` or a mode-disabled response for dev-picker routes in production.
- Adding `401`/`403` to previously open admin and team routes is an intentional
  security contract change selected by this plan.
- Before enforcing guards, inventory internal service-to-service callers and
  provide service identity or an internal composition port. Do not exempt broad
  URL prefixes.

## React UI Contract

### Display System And Experience Consistency

The onboarding surface must feel like a first-party Collab.AI workflow, not a
standalone microsite or an unrelated authentication template.

Source-of-truth rules:

- Use `@collab/app-display-system/styles/design-system.css`, `themes.css`, and
  `component-vars.css` through their public style exports.
- Reuse shared web kit, form, modal, settings, feedback, and shell patterns
  where their interaction contract fits the onboarding workflow.
- Keep product-specific Welcome, setup, invitation, and recovery composition in
  `@collab/app-web`; do not move workflow state into Display System.
- Do not introduce a second palette, type scale, spacing scale, radius system,
  elevation grammar, or focus treatment inside onboarding styles.
- Prefer semantic Display System variables such as surface, text, border,
  intent, spacing, radius, and shadow roles over literal values.
- A missing semantic token or reusable primitive must be recorded as a bounded
  Display System gap. Do not work around a shared gap with repeated hardcoded
  values.
- Preserve all supported theme, color-theme, font-family, and type-scale
  combinations. Light mode alone is not sufficient evidence.
- Existing UI is evidence for interaction language and visual grammar, not a
  reason to copy authenticated workspace assumptions into bootstrap.

Required onboarding design-source outputs before Phase 5 visual implementation:

- one design brief covering audience, primary actions, emotional tone,
  information hierarchy, responsive intent, and non-goals;
- component contracts for `WelcomeShell`, `SetupStepper`,
  `StorageProviderChoice`, `CredentialConnectionForm`, `SchemaReviewPanel`,
  `TeamProjectForm`, `InvitationMemberList`, `InvitationCodeEntry`,
  `SetupReview`, and `SetupRecoveryState`;
- a token-use map connecting every component role to existing Display System
  semantic variables or a documented gap;
- an interaction-state matrix covering default, hover, focus, active, disabled,
  loading, success, empty, retryable error, terminal error, and forbidden
  states where applicable;
- responsive and overflow rules for narrow mobile, intermediate, and desktop
  widths without encoding one screenshot's dimensions as product truth;
- stable `data-component` and `data-slot` selectors for visual review while
  keeping credentials, invitation codes, and dynamic identity values outside
  captured artifacts.

Experience rules:

- Use the same control height, typography roles, surface hierarchy, action
  priority, focus ring, error severity, and transition rhythm as the existing
  Collab.AI interface.
- Keep one clear primary action per step; secondary and destructive actions use
  existing button hierarchy and intent colors.
- Progress, connection testing, provisioning, and invitation mutations provide
  immediate state feedback without shifting the primary layout unexpectedly.
- Error presentation combines visible text, field association, and a recovery
  action; color alone never communicates status.
- Keyboard order follows the visual workflow, focus moves deliberately after
  step transitions or error summaries, and asynchronous status changes are
  announced accessibly.
- Motion is purposeful, uses existing duration/easing tokens, and respects
  `prefers-reduced-motion`.
- Honest runtime content replaces decorative placeholder data. Visual
  comparison ignores allowed differences in names, paths, timestamps, counts,
  and external repository data.

Review gates:

1. Review the design brief and component contracts against the Display System
   before implementation.
2. Capture the accepted Welcome, setup, invitation, administration, forbidden,
   and recovery states at agreed viewports and theme combinations.
3. Apply the Visual Parity skill to component identity, slot order, typography,
   surfaces, density, states, and overflow before evaluating pixel similarity.
4. Treat global token, theme, or shared kit changes as serial decisions with a
   separate Display System owner review.
5. Record accepted dynamic-data differences separately from visual drift and
   do not replace real values merely to improve a screenshot.

### Welcome

- Stable `시작하기` primary action.
- No storage, team, or user information fetched before bootstrap status is
  known.
- Returning valid sessions may transition directly after a short status check.

### Setup Wizard

1. Administrator verification.
2. Storage choice.
3. Credential input and connection test.
4. Schema preview and provisioning confirmation.
5. Administrator, team, and project details.
6. Optional member invitation rows.
7. Review and complete.

Rules:

- Each step has explicit loading, success, retryable error, and terminal error
  states.
- Secrets are never repopulated from API responses.
- Refresh resumes from a safe server-projected step.
- Back navigation cannot bypass server state.
- Completion is disabled until server validation succeeds.

### Invitation Entry

- One code field with normalized formatting.
- Generic validation error.
- No user directory enumeration.
- Expired/revoked codes use the same public failure shape.
- Successful redemption immediately refreshes session and personal context.

### Administration

- Owners see team-member and invitation management.
- Only storage administrators see storage credential management.
- Non-admin direct navigation renders forbidden/not-found and never fetches
  credential details.
- Redacted health may remain visible separately from credential management.

### Query And Cache Rules

After bootstrap, invitation redemption, membership change, storage recovery, or
logout, invalidate the relevant keys:

```text
bootstrap-status
auth-session
auth-users (dev-picker migration only)
personal-settings
team-navigation
team-dashboard-summary
work-area-catalog
project-workspace
storage-status
workspace-revision
```

Do not rely on five-minute stale windows for identity or permission changes.

## Phase Plan

### Phase 0. Baseline And Contract Decision Record

Intent:

- Establish the current behavior, caller graph, and failing first-run evidence
  before changing authentication or storage.

Work:

1. Capture current Display System imports, semantic token use, shared web
   patterns, representative existing screens, supported theme/font states, and
   agreed visual-review viewports.
2. Resolve or explicitly record the generated personal design manifest's
   missing local `design-review` skill reference.
3. Capture current responses for session, users, team storage, workspace
   storage, team navigation, and project snapshot.
4. Inventory all callers of auth, team administration, workspace
   administration, personal settings, and project snapshot routes.
5. Record current storage credential lifetime and restart behavior.
6. Add focused characterization tests for current domain invariants and HTTP
   behavior that must remain.
7. Resolve the local control-store adapter choice and secret-store strategy.
8. Record the exact migration behavior for dev-picker routes.

Artifacts:

- focused baseline tests;
- caller inventory in the Phase 0 PR;
- Display System evidence inventory and representative UI references;
- personal design skill availability note;
- accepted control-store/secret-store decision in this plan or a linked
  model-change proposal.

Risk:

- Guarding routes before the caller inventory can break RSC or
  service-to-service access.

Stop if:

- no durable local control store can meet session and compare-and-set invitation
  requirements;
- production and local authentication modes cannot be distinguished;
- a new identity-access bounded context is required immediately.

Validation:

```sh
rg -n "/auth|/admin/storage|/team-admin|/workspace-admin|userId" \
  apps/web/react apps/components e2e
npm --prefix apps/components/core-domain/team-collaboration run test
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/board run typecheck
npm --prefix apps/web/react run typecheck
```

Rollback:

- Characterization tests and inventory can remain even if the model stops for
  review.

### Phase 1. Bootstrap, Session, Permission, And Secret Contracts

Intent:

- Create a durable security control plane without changing team storage
  records yet.

Work:

1. Define bootstrap state, setup-session, normal-session, permission, secret,
   and audit ports in their owning admin application capabilities.
2. Implement the selected durable local control-store adapter.
3. Generate or accept a one-time bootstrap token and store only its hash.
4. Implement atomic bootstrap claim and short-lived setup session.
5. Implement opaque normal session issue, lookup, rotation, expiry, and
   revocation.
6. Model `storage:manage` independently from team owner.
7. Persist secret references and redacted configuration metadata.
8. Add audit events for setup and storage authority changes.

Risk:

- A generic type warehouse or concrete database leakage would make later
  adapters difficult to replace.

Stop if:

- session or permission contracts need React, NestJS, or SDK types;
- plaintext secrets appear in persistence, logs, DTOs, or tests;
- bootstrap claim cannot be concurrency-safe.

Validation:

```sh
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/admin run lint
npx turbo run test --filter=@collab/app-admin...
rg -n "apiKey|notionToken|bootstrapToken|codeHash" \
  apps/components/generic-sub-domain/admin
```

Rollback:

- New control-plane contracts remain unused until HTTP composition is ready;
  no current login route is removed in this phase.

### Phase 2. Invitation Domain And Idempotent Team Directory Ports

Intent:

- Add storage-neutral team invitation behavior and async durable directory
  collaboration.

Work:

1. Add invitation value, lifecycle policy, errors, events, and tests to the team
   collaboration domain.
2. Add issue, revoke, rotate, claim, redeem, and stuck-claim reconciliation
   application capabilities.
3. Define asynchronous user, team, membership, project, and invitation read/write
   ports.
4. Adapt existing founding, project enrollment, and membership use cases
   without duplicating domain decisions in runtime handlers.
5. Preserve the sole-owner invariant and reject owner invitation unless an
   explicit policy later selects it.
6. Expose stable inbound/read-model contracts through explicit public
   subpaths.

Risk:

- Replacing the current synchronous repository broadly can mix structural and
  semantic change.

Stop if:

- the async repository migration requires an unplanned public root-facade
  break;
- invitation behavior cannot remain independent from hashing and sessions;
- membership activation semantics conflict with current workspace projections.

Validation:

```sh
npm --prefix apps/components/core-domain/team-collaboration run test
npm --prefix apps/components/core-domain/team-collaboration run typecheck
npm --prefix apps/components/core-domain/team-collaboration run lint
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs
```

Rollback:

- Keep synchronous repository compatibility inside composition until all
  selected use cases move to the async directory port.

### Phase 3. Obsidian Team Directory Writer And Provisioning

Intent:

- Deliver the first fully usable project-storage path with idempotent
  provisioning and team writes.

Work:

1. Add write/delete/sentinel support to the Obsidian transport adapter.
2. Add schema-version inspection and non-destructive reconciliation.
3. Implement idempotent user, team, membership, project, and work-area upserts.
4. Use read-modify-write protection appropriate for the adapter and expose
   conflict diagnostics.
5. Ensure partial writes are recoverable by stable IDs.
6. Add contract tests for empty, existing, malformed, conflicting, and
   retry-after-failure Vaults.
7. Standardize the API URL guidance against operator-provided plugin settings.

Risk:

- Concurrent YAML writes may overwrite unrelated changes.

Stop if:

- the adapter cannot detect conflicting revisions;
- provisioning would overwrite unknown schema versions;
- sentinel cleanup cannot be guaranteed.

Validation:

```sh
npm --prefix apps/components/core-domain/team-collaboration run test
npm --prefix apps/components/core-domain/team-collaboration run typecheck
npm --prefix apps/components/generic-sub-domain/admin run typecheck
```

Rollback:

- Preserve the existing read path and place the writer behind the new
  composition capability until contract tests pass.

### Phase 4. Server-Coordinated Bootstrap And First Administrator

Intent:

- Complete setup through protected server orchestration and produce the first
  authenticated administrator.

Work:

1. Add public coarse bootstrap status and protected setup-session endpoints.
2. Add a server coordinator for team and workspace storage test/provision.
3. Persist credential secrets only after both service capabilities validate.
4. Found the first team, enroll the first owner, enroll the first project, and
   grant `storage:manage`.
5. Optionally issue initial invitations.
6. Mark bootstrap complete exactly once.
7. Issue owner session and recovery material.
8. Disable setup mutation endpoints after completion.
9. Return resumable state for safe pre-completion failures.

Risk:

- Team and workspace services do not share one database transaction.

Stop if:

- the coordinator cannot distinguish prepared, committed, and failed state;
- retry can create a second first administrator or team;
- setup endpoints remain usable after completion;
- a failed workspace provision can leave an active team configuration without
  visible reconciliation state.

Validation:

```sh
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/board run typecheck
npx turbo run test --filter=@collab/app-admin... --filter=@collab/app-board...
npm --prefix e2e run typecheck
npm --prefix e2e run test:p0
```

Rollback:

- Keep bootstrap state pre-completion and support explicit retry; do not
  silently erase a partially provisioned external repository.

### Phase 5. Welcome And Setup Wizard UI

Intent:

- Replace the fresh-install deadlock with an accessible, resumable product
  flow.

Work:

1. Produce and review the onboarding design brief, component contract set,
   token-use map, state matrix, responsive rules, and selector coverage through
   the Frontend Design Source workflow.
2. Extract session/bootstrap routing from the current monolithic `App.tsx`.
3. Add Welcome and stable `시작하기` action using Display System and shared web
   patterns.
4. Add setup unlock, storage choice, test, schema review, team/project,
   invitation, review, and completion steps.
5. Extract reusable storage forms from the authenticated Preset panel without
   duplicating its token or interaction grammar.
6. Remove authenticated workspace-scope assumptions from bootstrap storage
   configuration.
7. Add explicit loading, success, retryable error, terminal error, empty,
   disabled, and forbidden presentations with accessible feedback.
8. Verify supported themes, font preferences, type scale, reduced motion,
   keyboard navigation, and mobile-to-desktop responsive behavior.
9. Refetch session and all affected query keys after completion.
10. Keep workspace loading disabled until an authorized context exists.
11. Capture accepted component states and run the Visual Parity workflow
    against the design contracts and representative existing UI.

Risk:

- Reusing current storage UI without separating its application workflow can
  trigger project-scoped refreshes before a project exists.
- Local onboarding CSS can silently create a second visual language or break
  non-default Display System themes.

Stop if:

- browser state becomes the source of truth for completed steps;
- secrets are restored into form values from server responses;
- refresh cannot resume safely from server state;
- the implementation duplicates shared tokens or uses unresolved repeated
  literal styles instead of a bounded Display System gap;
- required component contracts, state coverage, or visual-review selectors are
  absent;
- UI changes require unrelated AppFrame or page redesign.

Validation:

```sh
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run lint
npm --prefix apps/web/react run format:check
npm --prefix apps/web/react run build
```

Also record visual review evidence for the agreed viewport/theme matrix. When
shared Display System or design-system bundle sources change, additionally run:

```sh
npm --prefix apps/components/supporting-domain/display-system run typecheck
npm --prefix apps/components/supporting-domain/display-system run test
npm --prefix apps/components/supporting-domain/display-system run build
node apps/web/shared/design-system/build.mjs
```

Rollback:

- Route the dev-picker mode through the prior screen while bootstrap mode is
  feature-gated; do not restore open production user selection.

### Phase 6. Invitation Redemption And Team Administration UI

Intent:

- Allow preregistered team members to join securely and owners to manage the
  invitation lifecycle.

Work:

1. Implement high-entropy code generation, hashing, rate limits, and
   timing-safe verification adapters.
2. Compose claim, idempotent directory upsert, session issue, and redeemed
   transition.
3. Add generic public error responses and protected audit details.
4. Add invitation entry UI after `시작하기` for ready installations.
5. Add owner member/invitation management UI.
6. Show plaintext code only on issue or rotation.
7. Add revoke, rotate, expiry, and stuck-redemption recovery.
8. Refresh session, membership, navigation, personal settings, and workspace
   caches after redemption.

Risk:

- Non-transactional external storage can leave `redeeming` invitations.

Stop if:

- duplicate concurrent redemption can issue two sessions or memberships;
- code validity can be enumerated;
- invitation plaintext reaches logs, query caches, URLs, or persistent browser
  storage;
- a non-owner can issue or revoke an invitation.

Validation:

```sh
npm --prefix apps/components/core-domain/team-collaboration run test
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run lint
npm --prefix e2e run test:p0
```

Rollback:

- Revoke the affected invitation and resume idempotent reconciliation; never
  mark a failed external write as redeemed.

### Phase 7. Authorization Enforcement And Dev-Picker Isolation

Intent:

- Make server authorization the enforced source of truth across storage, team,
  project, and workspace access.

Work:

1. Add session, team-membership, team-owner, observer-read-only, and
   `storage:manage` guards.
2. Derive actor identity from the session.
3. Remove or reject actor-like `userId` request fields where not part of the
   target resource.
4. Filter team and project reads by authorized memberships.
5. Protect team and workspace storage configuration endpoints.
6. Separate redacted health from protected diagnostics.
7. Add service-to-service identity or internal ports for audited callers.
8. Restrict `/auth/users` and direct `/auth/login` to explicit dev-picker mode.
9. Add CSRF/origin controls to state-changing browser requests.
10. Invalidate sessions or re-evaluate permissions after role changes.

Risk:

- Hidden internal callers may fail when routes begin returning `401` or `403`.

Stop if:

- the Phase 0 caller inventory is incomplete;
- a broad bypass is proposed for an endpoint prefix;
- service identity cannot be distinguished from browser identity;
- another team's data can be inferred through status or error differences.

Validation:

```sh
rg -n "@Query\\('userId'\\)|userId.*body|collab_user_id" \
  apps/components/generic-sub-domain/admin \
  apps/components/generic-sub-domain/board
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/board run typecheck
npm --prefix apps/web/react run typecheck
npm --prefix e2e run test:p0
npm --prefix e2e run test:p1
```

Rollback:

- Roll back one guarded capability through an explicit compatibility adapter;
  do not reopen the entire admin surface.

### Phase 8. Notion Directory Provisioning And Writer

Intent:

- Reach adapter parity without weakening the proven Obsidian and authorization
  contracts.

Work:

1. Add explicit parent-page selection/confirmation contract.
2. Provision or reconcile all team directory databases.
3. Implement idempotent page upserts for users, teams, memberships, projects,
   and work areas.
4. Reuse the workspace-owned `Collab Documents` provisioning capability.
5. Detect type mismatches and stop before destructive schema changes.
6. Persist discovered database IDs outside secret content.
7. Add adapter contract tests against mocked Notion responses and an opt-in
   live test profile.
8. Run the same bootstrap, invitation, restart, and authorization scenarios as
   Obsidian.

Risk:

- Notion discovery can bind the wrong similarly named database or parent page.

Stop if:

- identity relies only on display titles rather than confirmed IDs;
- schema reconciliation would delete or change incompatible properties;
- the Notion SDK model requires an unplanned public contract change.

Validation:

```sh
npm --prefix apps/components/core-domain/team-collaboration run test
npm --prefix apps/components/core-domain/workspace run test
npm --prefix apps/components/core-domain/team-collaboration run typecheck
npm --prefix apps/components/core-domain/workspace run typecheck
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/board run typecheck
npm --prefix e2e run test:p0p1
```

Rollback:

- Keep Notion unavailable for new provisioning while preserving existing
  read-only configurations; do not claim adapter parity.

### Phase 9. Hardening, Recovery, And Delivery

Intent:

- Prove restart durability, recovery, auditability, and cross-module fitness
  before declaring the loop complete.

Work:

1. Add restart/recovery tests for configuration, sessions, invitations, and
   permissions.
2. Add concurrency tests for bootstrap claim and invitation redemption.
3. Add security tests for direct API access by member, observer, owner, and
   storage administrator.
4. Add audit redaction tests.
5. Add storage outage and recovery E2E scenarios.
6. Run full typecheck, fitness, and selected E2E gates.
7. Update durable module READMEs only if responsibilities or public
   collaborations changed.
8. Record deferred Passkey/OIDC and production secret-manager work.

Risk:

- Passing happy-path UI tests can hide restart or direct-API failures.

Stop if:

- a fresh process loses bootstrap completion or storage authority;
- a non-storage administrator can mutate storage;
- a revoked session or invitation remains usable;
- secret material appears in logs, snapshots, or error payloads;
- architecture fitness requires an unplanned boundary exception.

Validation:

```sh
npm --prefix apps/components/core-domain/team-collaboration run test
npm --prefix apps/components/core-domain/team-collaboration run typecheck
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/board run typecheck
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run lint
npm --prefix e2e run typecheck
npm --prefix e2e run test:p0p1
npm run typecheck
npm run fitness
```

Rollback:

- Leave the loop operating with the failing criterion visible. Do not mark the
  plan complete because the UI flow is demonstrable.

## Slice Rules

1. One branch owns one bounded slice.
2. Keep domain policy, adapter implementation, UI, and enforcement changes in
   separate reviewable commits or branches when they can be validated
   independently.
3. Do not combine Notion and Obsidian writer implementation in the first
   adapter slice.
4. Preserve the current returning-session and personal-settings behavior while
   session internals migrate.
5. Add compatibility adapters only for identified callers and remove them once
   migration evidence passes.
6. Do not move package paths, rename public packages, or edit root workspaces
   and TypeScript references in this plan.
7. Do not add a new public export without updating the package export map and
   boundary governance.
8. Any persisted record schema includes a version and an explicit migration or
   stop policy.
9. All external writes are idempotent and retry-safe before being composed into
   invitation redemption.
10. Report-only checks remain report-only until Phase 9 hardening and owner
    acceptance.

## Stop Conditions

Stop implementation and write a model-change proposal when:

- authentication expands to password, email, OIDC, Passkey, multi-organization,
  or external identity linking in this loop;
- system-wide storage authority cannot be represented without a new bounded
  context;
- storage credentials cannot be persisted without plaintext exposure;
- invitation redemption cannot be made single-use and concurrency-safe;
- Notion/Obsidian writes cannot be reconciled idempotently;
- protecting an HTTP route requires a broad unaudited bypass;
- a public feature contract must break without a bounded compatibility path;
- another module would need to deep-import an adapter or internal application
  file;
- a schema migration would overwrite unknown user data;
- existing behavior discovered by tests contradicts the accepted target
  decisions;
- root workspace, TypeScript reference, CI, deployment, or governance changes
  become necessary outside the selected slice;
- unrelated dirty worktree changes overlap the target files;
- package or full fitness failures cannot be attributed to the selected slice.

The proposal must state:

- failed assumption;
- evidence;
- affected owner and consumers;
- compatibility impact;
- smallest revised first slice;
- rollback or containment option.

## Validation Ladder

Run the smallest proof first.

### Documentation-Only Plan Changes

```sh
npx prettier --check docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/loop-architecture
```

Code tests are not expected when only this plan changes.

### Role-Based Or Parallel Slice

Before accepting implementation evidence, verify:

```sh
test -f "docs/plan/react/storage-bootstrap-invitation-access-loop/<run-id>/00-shared-evidence.md"
test -f "docs/plan/react/storage-bootstrap-invitation-access-loop/<run-id>/80-fan-in-report.md"
test -f "docs/plan/react/storage-bootstrap-invitation-access-loop/<run-id>/90-implementation-log.md"
test -f "docs/plan/react/storage-bootstrap-invitation-access-loop/<run-id>/99-validation-report.md"
```

Replace `<run-id>` with the selected run identifier before running the checks.

The validation report must confirm:

- every selected role has a finding packet or a fan-in status explaining why it
  was not executed;
- every `completed` role records execution mode, task or agent ref, files
  written, and provenance verification;
- the fan-in execution matrix references the same artifacts used to claim
  completion;
- accepted findings map to changed files and focused validation;
- rejected, blocked, deferred, and unresolved findings retain an owner and
  reason;
- no local coordinator work is represented as independent parallel execution.

### Domain Slice

```sh
npm --prefix apps/components/core-domain/team-collaboration run test
npm --prefix apps/components/core-domain/team-collaboration run typecheck
npm --prefix apps/components/core-domain/team-collaboration run lint
```

### Runtime Slice

```sh
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/admin run lint
npm --prefix apps/components/generic-sub-domain/board run typecheck
npm --prefix apps/components/generic-sub-domain/board run lint
```

### Web Slice

```sh
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run lint
npm --prefix apps/web/react run format:check
npm --prefix apps/web/react run build
```

### Isolated Development And Browser Runtime

Browser and visual-matrix evidence for a development worktree must not reuse or
stop ports owned by the Woodpecker `macbook-local` deployment. When
`.tmp/ci-local-smoke/services.json` identifies an active `local-ci` service,
its `runtime-full` ports are treated as externally owned even though they bind
only to the same MacBook.

The current development worktree and the completion-audit browser lane reserve
this loopback-only range:

| Surface                   | Port   |
| ------------------------- | ------ |
| Web Vite                  | `5174` |
| Team HTTP fixture         | `3399` |
| Workspace HTTP fixture    | `3400` |
| Chat RSC fixture          | `3401` |
| Workspace RSC fixture     | `3402` |
| Team RSC fixture          | `3403` |
| Report RSC fixture        | `3404` |
| Report HTTP fixture       | `3405` |
| Chat HTTP/socket boundary | `3406` |

Before starting, the coordinator or browser validator must prove every
selected port is free. An occupied isolated port stops the lane; it does not
authorize killing an unrelated process or falling back to CI/CD ports.

This is the selected **development profile for this worktree**, not only a
one-off audit profile. Start Vite on `5174` with `strictPort`; use `3399`
through `3406` for the bounded local services or fixture endpoints. Do not
change the application's canonical defaults or shared CI/CD environment to
adopt this profile. Apply the overrides only to the current shell, terminal,
or worktree-local launch configuration:

| Environment variable           | Development origin      |
| ------------------------------ | ----------------------- |
| `COLLAB_TEAM_HTTP_ORIGIN`      | `http://127.0.0.1:3399` |
| `COLLAB_WORKSPACE_HTTP_ORIGIN` | `http://127.0.0.1:3400` |
| `COLLAB_CHAT_RSC_ORIGIN`       | `http://127.0.0.1:3401` |
| `COLLAB_WORKSPACE_RSC_ORIGIN`  | `http://127.0.0.1:3402` |
| `COLLAB_TEAM_RSC_ORIGIN`       | `http://127.0.0.1:3403` |
| `COLLAB_REPORT_RSC_ORIGIN`     | `http://127.0.0.1:3404` |
| `COLLAB_REPORT_HTTP_ORIGIN`    | `http://127.0.0.1:3405` |
| `COLLAB_CHAT_HTTP_ORIGIN`      | `http://127.0.0.1:3406` |

```sh
COLLAB_TEAM_HTTP_ORIGIN=http://127.0.0.1:3399 \
COLLAB_WORKSPACE_HTTP_ORIGIN=http://127.0.0.1:3400 \
COLLAB_CHAT_RSC_ORIGIN=http://127.0.0.1:3401 \
COLLAB_WORKSPACE_RSC_ORIGIN=http://127.0.0.1:3402 \
COLLAB_TEAM_RSC_ORIGIN=http://127.0.0.1:3403 \
COLLAB_REPORT_RSC_ORIGIN=http://127.0.0.1:3404 \
COLLAB_REPORT_HTTP_ORIGIN=http://127.0.0.1:3405 \
COLLAB_CHAT_HTTP_ORIGIN=http://127.0.0.1:3406 \
  npm --prefix apps/web/react run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

Vite keeps its ordinary local defaults for compatibility but resolves every
Team, Workspace, Chat, Report, and RSC proxy target from the corresponding
`COLLAB_*_ORIGIN` override when this profile is active. The fixture manifest
owns the matching allowed browser origins and port map. Every browser report
records the actual origin and must prove that no request reached a CI/CD
runtime. The proof correlates the browser network log with the fixture's
privacy-safe JSON request lines: method, path without query parameters,
deterministic scenario, and receiving local port only. Request bodies,
headers, cookies, query values, and invitation plaintext are excluded from
this evidence stream.

The development process owns only the PIDs it starts. Normal shutdown may stop
those recorded PIDs, but it must leave every CI/CD-owned or unrelated listener
untouched. When an isolated port is occupied, choose another complete
worktree-local range and update all origins and the browser allowlist together;
never mix isolated and CI/CD targets in one run.

### Cross-Module Slice

```sh
npm --prefix e2e run typecheck
npm --prefix e2e run test:p0
npm --prefix e2e run test:p0p1
npm run typecheck
npm run fitness
```

Every loop report records commands, results, skipped checks, and residual risk.

## Required Test Scenarios

### Bootstrap

- fresh uninitialized state;
- invalid bootstrap token;
- concurrent bootstrap claims;
- storage test failure;
- team succeeds and workspace fails;
- retry resumes without duplicate team, owner, or project;
- completion disables setup endpoints;
- restart preserves ready state and storage authority.

### Invitation

- issue and display once;
- valid redemption;
- invalid, expired, revoked, rotated, and already-used code;
- concurrent redemption;
- failure after claim and safe retry;
- stuck `redeeming` reconciliation;
- code and hash absent from logs and public payloads.

### Authorization

- public cannot enumerate users or teams;
- observer reads but cannot mutate;
- member cannot administer team or storage;
- owner administers team but not storage;
- storage administrator manages storage;
- direct URL/API attempts return `401` or `403`;
- cross-team IDs cannot expose data;
- role change re-evaluates active sessions;
- last owner and last storage administrator cannot be removed accidentally.

### Storage

- Obsidian empty, existing, malformed, conflicting, unavailable, and
  read-only Vault;
- Notion missing access, missing DB, compatible schema drift, incompatible
  property type, ambiguous database, and explicit parent selection;
- service restart keeps selected adapter and secret reference;
- credentials remain redacted;
- successful recovery invalidates projections and reloads workspace.

### React

- Welcome `시작하기`;
- setup refresh/resume at each durable step;
- secret fields never repopulate;
- invitation formatting and generic errors;
- first project selection;
- returning session;
- storage menu capability visibility;
- recoverable versus terminal storage error;
- workspace requests remain disabled before authorized readiness.
- Welcome, setup, invitation, administration, forbidden, and recovery states
  retain the Display System token and component grammar;
- supported theme, font, type-scale, reduced-motion, keyboard, and responsive
  combinations;
- visible focus, announced asynchronous feedback, field-linked errors, and
  error-summary focus movement;
- stable visual-review selector coverage without secret or identity leakage;
- accepted dynamic-content differences are separated from true visual drift.

## Governance And Fitness Rules

- Preserve `domain -> application` prohibition and allowed dependency direction
  from the module operating model.
- Core domain remains framework and transport independent.
- Application capabilities depend on ports, never concrete adapters.
- Concrete cookie, crypto, control-store, Notion, and Obsidian code stays in
  adapters.
- Composition is the only place that wires team, admin, and board
  collaborations.
- Team feature consumers use `./inbound`, `./read-model`, or `./composition`.
- No new neutral shared-contract directory.
- No React imports below web adapters.
- Product-specific onboarding layout and workflow state stay in
  `@collab/app-web`; reusable display tokens and primitives stay within the
  Display System boundary.
- No onboarding-owned duplicate palette, typography scale, spacing scale,
  radius grammar, elevation grammar, or focus treatment.
- Global Display System token and shared kit changes require explicit owner
  review and cannot be hidden inside a feature-only visual fix.
- No raw secret or invitation code in DTO snapshots, logs, query keys, URLs,
  analytics, or generated artifacts.
- No client-provided actor identity for protected decisions.
- No global storage permission inferred solely from editable project-storage
  membership data.
- No root package, workspace, TypeScript reference, or package rename changes
  unless a stop-condition proposal explicitly selects them.
- Module README updates are required when provided/consumed collaborations or
  public surfaces change.

Planned search evidence:

```sh
rg -n "collab_user_id|/auth/users|POST.*auth/login" apps e2e
rg -n "@Query\\('userId'\\)|userId.*@Body|body.*userId" \
  apps/components/generic-sub-domain/admin \
  apps/components/generic-sub-domain/board
rg -n "notionToken|obsidianApiKey|bootstrapToken|invitationCode" \
  apps docs e2e
rg -n "from ['\\\"].*/(adapters|application)/" apps/web apps/components
```

Matches are reviewed by ownership and use; the searches do not decide
architecture automatically.

## Branch Operation Contract

- Base branch: `origin/main`
- Work branch: one short-lived branch per bounded slice, normally
  `agent/<slice-slug>`
- Documentation-only branch: `docs/storage-bootstrap-invitation-loop-plan`
- Source-control mode: use the current branch only when its changes belong to
  the selected slice; otherwise create a new worktree from the remote base
- Worktree policy: prefer one dedicated worktree per parallel writer lane;
  reviewers are read-only unless the shared packet assigns a separate
  worktree. The Phase 7 three-lane exception may use one integration worktree
  only with pre-recorded disjoint module roots, coordinator-owned shared files,
  live overlap inspection, and immediate serialization on overlap.
- Parallel coordination: `orca_orchestration` with task and dispatch
  provenance; otherwise use `local_coordinator_only` serially
- File ownership: one file has one writer per dispatch wave; shared files return
  to the Root Coordinator
- Integration worktree: coordinator-owned fan-in target; merge accepted writer
  lanes one at a time and validate after each integration boundary
- Branch scope: one phase slice, not the full roadmap
- PR target: `main`
- Update policy: merge `origin/main` into a published branch; do not rebase or
  force-push without explicit approval
- Commit policy: split by reviewable meaning
- Required checks: affected package checks, selected E2E, loop validation,
  fitness when boundaries cross, and Woodpecker PR status
- PR evidence: this plan ref, selected slice, changed artifacts, validation,
  compatibility status, secret-handling review, and residual risk
- Merge policy: PR only; no direct push to `main`
- Post-merge: verify main smoke/deploy behavior and remove temporary resources

## Delivery Evidence

Each implementation PR must include:

- selected phase and slice;
- owner module and direct consumers;
- before/after behavior;
- contracts added or changed;
- compatibility treatment for dev-picker and existing sessions;
- data migration or reconciliation behavior;
- authorization matrix rows affected;
- selected workflow pattern, execution mode, dispatch waves, worker cap, and
  worktree/file ownership map;
- shared evidence packet, selected role finding packets, fan-in report,
  execution matrix, implementation log, and validation report;
- task/dispatch or coordinator provenance for every selected role;
- onboarding design brief and component contract status;
- Display System token/primitive reuse and any bounded shared-system gaps;
- viewport, theme, font, type-scale, keyboard, reduced-motion, and visual parity
  evidence for UI slices;
- accepted dynamic-data differences and unresolved visual drift;
- commands and results;
- Woodpecker status;
- rollback/containment;
- deferred risks.

The plan lifecycle moves from `draft` to `operating` only when the Phase 0 PR
materializes this evidence.

## Completion Criteria

The loop is complete only when all of the following are proven:

1. A fresh installation reaches setup through `시작하기` without an existing
   user or workspace context.
2. Bootstrap claim is one-time, durable, concurrency-safe, and unavailable
   after completion.
3. Obsidian and Notion each pass the same provisioning contract or the
   unsupported adapter remains explicitly incomplete without a parity claim.
4. First administrator, team, project, storage permission, and session survive
   service restart.
5. An owner can preregister a member and issue, rotate, revoke, and inspect an
   invitation without retrieving its old plaintext code.
6. A valid invitation can be redeemed once and creates exactly one authorized
   membership and session.
7. Invalid, expired, revoked, reused, and concurrently redeemed codes are
   rejected without enumeration.
8. Returning sessions revalidate membership and load only allowed team/project
   data.
9. Owner and storage-administrator authority are separated and enforced at
   server boundaries.
10. An authenticated non-storage administrator receives `403` from every
    browser-facing `/admin/storage*` mutation even when bypassing the UI;
    protected setup and internal-service storage routes separately reject
    missing setup/service authority with `401` and dispatch no mutation.
11. Storage credentials and invitation plaintext do not appear in project
    storage, browser persistence, logs, URLs, query keys, or response payloads.
12. Storage outage and recovery preserve identity state and reload projections
    safely.
13. Dev-picker endpoints are isolated to explicit local development mode.
14. Focused domain, runtime, web, E2E, root typecheck, and fitness evidence is
    recorded.
15. Changed module responsibilities and public collaborations are documented.
16. Every stop-condition proposal is resolved or explicitly accepted as
    deferred scope.
17. Welcome, setup, invitation, administration, forbidden, and recovery UI use
    the Display System's semantic tokens and established Collab.AI interaction
    grammar without a feature-local duplicate design foundation.
18. The onboarding design brief, component contracts, token-use map, state
    matrix, responsive rules, and selector coverage are reviewed before visual
    completion is claimed.
19. Visual review evidence covers the accepted viewport, theme, font,
    type-scale, keyboard, and reduced-motion matrix, with dynamic data
    differences separated from actual design drift.
20. Every role-based or parallel slice has a materialized shared evidence
    packet, selected role finding packets, fan-in execution matrix,
    implementation log, validation report, and verifiable execution provenance.
21. Parallel execution never assigns the same file, public contract, shared
    schema, global Display System token, E2E fixture, or external repository
    state to more than one writer in the same wave.

Plan creation alone does not satisfy these criteria.

All 21 criteria are proven at the selected non-live boundary by the final
completion-audit fan-in. Explicit unsupported and deferred live-system scope
remains governed by the section below and is not represented as delivered
parity.

## Deferred Follow-Up

These capabilities require separate plans after this loop:

- Passkey enrollment and recovery;
- OIDC or enterprise SSO;
- email or messaging delivery of invitation links;
- multi-organization identity linking;
- production external secret manager and KMS integration;
- administrator self-service recovery beyond the initial recovery material;
- organization-wide audit export and compliance retention.
