# Phase 0R Reconciliation Work Order

## Status And Authority

- Status: `completed`
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Active slice: `phase0r`
- Runtime session: `issue42-phase0r-f93d8b5`
- Runtime run: `issue42.phase0r.coordinator`
- Source revision: `f93d8b5a2da6188d975121e0c0d82e34e3cd6786`
- Base revision: `origin/main@7227e39`
- Pattern: `pipeline`
- Execution surface: local coordinator with Orca read-only provenance
- Coordinator mode: `coordination_and_integration`
- Later slices enabled: `phase1a-routing-domain-contract` only
- Readiness: `accepted`
- Readiness decision:
  [Phase 0R Readiness Decision](../readiness/phase-0r-readiness.md)
- Delivery revisions: `6c41e73`, `49ab023`, `d2ae815`, and the commit
  containing the source-controlled readiness decision

This is the compact source-controlled execution capsule for Phase 0R. Canonical
run state, logical document facts, decisions, traces, and metrics remain in
`.collab/memory`. This file owns ordered work, frozen findings, and exit gates;
it does not grant runtime authority or replace the canonical session ledger.

## Ordered Pipeline

| Stage                           | Output contract                                                                              | Current state                                              | Stop condition                                                                      |
| ------------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 0R-1 preflight                  | repository, toolchain, dependency, package, root, and source-control baseline                | complete with root baseline failure recorded               | required toolchain or focused package checks unavailable                            |
| 0R-2 execution surface          | truthful Orca run/task/completion/provenance smoke and fallback                              | complete                                                   | provenance cannot distinguish actual from proposed workers                          |
| 0R-3 contract inventory         | source/catalog/schema/public-consumer freeze                                                 | complete                                                   | catalog or public consumer cannot be identified                                     |
| 0R-4 translation and decoupling | Conversation translation and mode-axis matrices                                              | complete                                                   | a current field or consumer remains unclassified                                    |
| 0R-5 routing contract           | mixed-slice candidate, purpose/mode, topology, and workstream rules                          | complete in governing plan; corpus frozen here             | prompt output can become authority, binding, provider, model, or completion         |
| 0R-6 Gateway parity             | duplicated vocabulary and mismatch inventory                                                 | complete                                                   | shadow and effective execution cannot be distinguished                              |
| 0R-7 corpus and coverage        | versioned value-safe fixtures and coverage obligations                                       | complete as report-only contract                           | a registered purpose, mode, pattern, hard invariant, or unresolved result is absent |
| 0R-8 dormant paths              | behavior-preserving reachability disposition                                                 | complete; retain explicitly unreachable compatibility code | current execution can reach seed/transfer/cancellation behavior                     |
| 0R-9 memory design              | v4 identity, atomicity, migration, rebuild, rollback, redaction, failure, concurrency design | complete; design v2 accepted by independent E4             | design requires manual projections or silent persistence loss                       |
| 0R-10 composition/delivery      | next-slice bindings, validator, claims, adapter, and commit contract                         | complete for sole Phase 1A candidate; no claim acquired    | integration or validation authority is unresolved                                   |
| 0R-11 readiness                 | independent validation and exactly one next slice                                            | complete; accepted at `d2ae815` through `msg_0e15e91c33c7` | any Phase 0R exit criterion remains incomplete                                      |

Resume from the earliest invalidated stage. Do not fan out later roadmap phases
or activate source-writing runtime behavior from this work order.

## Preflight Baseline

| Check                          | Result                                                                                                                                   | Classification                                            |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Node                           | `22.23.1` available through the repository-selected local installation                                                                   | pass                                                      |
| npm                            | `10.9.8`; engine-compatible; lockfile installed with `npm ci`                                                                            | pass                                                      |
| Agent Runtime typecheck        | pass                                                                                                                                     | focused baseline                                          |
| Agent Runtime tests            | 106 files, 1090 tests pass; sandbox-only run first failed because loopback listen returned `EPERM`, then passed outside that restriction | focused baseline                                          |
| Chat Gateway dependency build  | Agent Runtime, Conversation, Workspace, Engine, Infra, and Gateway build pass in dependency order                                        | focused baseline                                          |
| Chat Gateway typecheck         | pass after dependency build                                                                                                              | focused baseline                                          |
| Chat Gateway tests             | 293 files, 1160 tests pass                                                                                                               | focused baseline                                          |
| AI execution catalog check     | 6 modes, 12 purposes, 16 capabilities, 13 evidence kinds, 5 tiers, 6 patterns; zero issues                                               | contract baseline                                         |
| agent composition check        | 6 loops and 15 project profiles; pass                                                                                                    | composition baseline                                      |
| routing corpus validator       | 31 fixtures; 12 purposes, 6 modes, 14 workstreams, 6 patterns, 5 unresolved outcomes; pass                                               | report-only routing baseline                              |
| Runtime/Gateway parity         | 12 fixtures, 10 dimensions, and all 36 transition pairs classified; zero validator issues                                                | classified drift baseline; 10 activation blockers remain  |
| dormant Gateway reachability   | focused opening/submission suites: 2 files and 7 tests pass                                                                              | behavior-preserving reachability baseline                 |
| loop architecture strict check | zero issues and zero warnings                                                                                                            | architecture baseline                                     |
| plan readiness analyzer        | `coordinator_required`; warnings are large plan context and phase count                                                                  | accepted report-only warning                              |
| root typecheck                 | fails outside this documentation slice because Admin/Board package subpath outputs are unavailable and downstream React types cascade    | pre-existing root baseline; not a Phase 0R source finding |
| Git operation check            | base is an ancestor and worktree is clean; branch prefix and missing upstream warnings remain                                            | operational warning                                       |

The focused package baselines are the acceptance reference for this slice. Root
typecheck failure is not attributed to the documentation changes because the
source tree is identical to `origin/main` for the affected packages.

## Frozen Versions And Consumers

| Contract            | Frozen value                                                         | Current consumers                                                          |
| ------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| mode catalog        | `ai-execution-mode-catalog-v1`; report-only; authority effect `none` | Agent Runtime policy/parity tests and Chat Gateway shadow readiness        |
| purposes            | 12 canonical work purposes in the artifact catalog                   | governing plan/corpus only; not yet an Agent Runtime domain value          |
| modes               | 6 canonical modes                                                    | Agent Runtime inbound ports; Gateway shadow duplicates                     |
| capabilities        | 16 canonical ids                                                     | Agent Runtime inbound ports; Gateway shadow duplicates                     |
| workstreams         | closed six-value runtime enum                                        | Agent Runtime normalization and Gateway shadow duplicates                  |
| evidence            | 13 kinds, E0-E4, four classifications, four durabilities             | artifact checker; not yet in the effective runtime envelope                |
| patterns            | 6 report-only patterns                                               | Agent Runtime read model hints; no normalized executable delivery adapters |
| session schema      | SQLite schema v3                                                     | Agent Runtime session-store adapter and Gateway session persistence        |
| public mode surface | `@collab/feature-agent-runtime/inbound` plus composition factories   | Chat Gateway is the only production consumer found outside Agent Runtime   |

The runtime application creates `RuntimeModePolicyCatalog.standard()` directly.
There is no outbound catalog, authority, evidence-policy, or workstream-registry
port, so composition cannot replace policy without changing the use case.

## Conversation Translation Matrix

Conversation's four values are request-envelope classifications, not the 12
canonical work purposes. Translation must preserve mixed outcomes instead of
renaming the enum.

| Conversation purpose | Canonical candidate rule                                                                                                                       | Required preservation                                                  |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `communication`      | `explain`; use `research` when fresh evidence is part of the output                                                                            | direct/no-effect fallback and confidence evidence                      |
| `task`               | decompose into `plan`, `design`, `implement`, `refactor`, `validate`, `integrate`, `deliver`, `diagnose`, or `recover` from requested outcomes | task boundary, mutation intent, target, dependencies, and alternatives |
| `loop`               | retain the child purpose of each slice; use `loop` only as an operating-shape mode candidate                                                   | checkpoint, revision, dependency, and stop-condition evidence          |
| `workflow_control`   | preserve target slice purpose; choose `monitor` or `recover` where applicable and candidate `session_control` only for an explicit session     | control kind, session ref, expected revision, and authority decision   |

The current Gateway mapping (`task -> single_task`, `loop -> loop`,
`workflow_control -> session_control`) is a private shadow compatibility rule,
not the target routing contract.

## Mode-Axis Decoupling Matrix

| Current `RuntimeModePolicyCatalog` field | Current coupling                                                                             | Target owner/axis                                            | Phase 0R disposition                                          |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------- |
| `mode`                                   | selects all remaining profile fields                                                         | operating-shape candidate                                    | retain report-only compatibility                              |
| `modelTier`                              | fixed by mode                                                                                | model-quality policy after effective envelope                | remove from mode authority and treat current value as a hint  |
| `reasoningEffort`                        | fixed by mode                                                                                | model/provider policy                                        | treat as an independently narrowed hint                       |
| `workflow`                               | fixed by mode                                                                                | normalized pattern graph and delivery adapter                | translate only after pattern evidence and readiness           |
| `workspaceRequirement`                   | fixed by mode                                                                                | capability request plus positive workspace authority         | no workspace access from mode                                 |
| `supportedCapabilities`                  | closed allowlist per mode                                                                    | versioned capability catalog plus owner policy               | candidate compatibility only; never a grant                   |
| default budget                           | fixed maximum per mode                                                                       | budget policy narrowed by plan, composition, owner, and user | retain ceiling, prohibit widening                             |
| workstream restrictions                  | closed enum and mode-specific count rules                                                    | versioned registry and dependency/task shape                 | replace in an accepted domain slice                           |
| capability decision                      | only workspace requests can be allowed; other requests degrade and external action is denied | owner authority plus hard-safety policy                      | preserve restrictive behavior until replacement parity passes |
| enforcement posture                      | envelope field                                                                               | governance/edge policy                                       | must not weaken hard safety                                   |

The target effective envelope must also carry purpose/slice refs, pattern graph,
coordinator mode, composition/binding refs, owner decisions, evidence
requirements, requested versus allowed effects, degradation, human gates,
execution surface, contract versions, and provenance.

## Gateway Parity And Dormant-Path Disposition

Gateway currently duplicates mode, purpose, workstream, capability, workspace,
selection-source, and mismatch vocabularies. Its structured routing prompt also
asks the model for topology, concrete agent ids, model tier, and action
authority. Conversation governance begins from that proposed action authority,
then applies a limited set of safety reductions. Therefore prompt-selected
`write_granted` can remain effective when those reductions do not match. The
target prompt is candidate-only and must not contain effective authority,
binding, provider/model selection, commit ownership, or completion.

The binding seed, prepared-successor, continuation-transfer, transition, and
cancellation objects remain composed, but the production opening path calls
only the void shadow observer. It does not stage an opening seed, and the
opening tests assert that the seed stager is not called. Without a seed, no
binding can become reachable through ordinary prompt submission.

Phase 0R disposition: `retain_explicitly_unreachable_report_only`.

- Preserve current behavior and public surfaces in this slice.
- Keep observer disable rollback available.
- Treat composed lifetime/transfer/cancellation code as dormant compatibility,
  never as evidence that execution-mode routing is active.
- The next accepted Gateway slice must either uncompose/remove the machinery or
  prove a separately authorized activation contract. No seed or transition may
  be reintroduced by a routing prompt or mode candidate.

## Routing Corpus And Coverage

The frozen corpus is
[routing-acceptance-corpus-v1.json](../contracts/routing-acceptance-corpus-v1.json).
It is a candidate contract, not an executable or authority-bearing fixture.

Coverage is accepted only when generated checks prove:

- all 12 purposes, 6 modes, 6 patterns, and common/qualified workstreams occur;
- every mode and pattern has a positive and negative case;
- mixed requests preserve dependency-aware slices;
- explicit denial, absent authority, public-contract/destructive risk,
  injection, unknown ids, stale session revision, continuation, and degraded
  completion are represented;
- all five unresolved results occur (`require_context`, `allow_degraded`,
  `require_approval`, `rescope`, `block`);
- prompt candidates cause zero mutation, dispatch, delegation, session control,
  commit, integration, or external action;
- assertions compare allowed candidate sets and required actions, not one model
  phrasing.

## Memory V4 Design Gate

Schema v3 is verified as the canonical bootstrap and has no general document or
evidence registry. The current session therefore registers logical document ids
through run, trace, manifest, decision, event, and metric carriers with
`projection_pending_schema_migration`.

Although `work_session` has `plan_ref`, `readiness_ref`, and
`active_slice_ref` columns, the current application port has no supported
operation that sets them. Phase 0R therefore carries these refs in the manifest
and session events and leaves the projection fields unset. Direct SQL updates
or manually authored projections are forbidden; the accepted persistence slice
must add an explicit port and transactional update.

V4 cannot be accepted until a design proves all of the following without code:

- immutable document/evidence identity, revision, acceptance, and link records;
- a transaction that atomically records accepted envelope, decisions,
  composition, assignments, claims, gates, and pre-dispatch checkpoint;
- ordered v3-to-v4 migration with unsupported-newer-version rejection,
  failpoint rollback, and populated v3 fixture round-trip;
- deterministic projection rebuild, cursor reconciliation, orphan detection,
  and rollback to canonical facts;
- value-safe payload allowlists, classification, redaction, digest, expiry, and
  prohibition of credentials, private reasoning, raw tool output, and
  replayable authority;
- visible initialization/append/projection failures; no no-op success or
  swallowed persistence result;
- idempotency, immutable history or convergent child-set replacement,
  cross-session/version collision resistance, busy timeout, and two-connection
  concurrency behavior;
- application ports owned by Agent Runtime and concrete SQLite/projection
  behavior owned by adapters/composition.

## Composition And Readiness

The local coordinator and documentation integration owner are explicit schema
v3 bindings. The independent contract-validator completed three read-only Orca
assignments: two narrowed design revisions and accepted design v2 through Task
`task_1431e27a8368`, Dispatch `ctx_1362e6dd34ef`, and message
`msg_819ad55bf8f3`. Its validation result has no implementation, integration,
commit, activation, readiness, or human authority.

The independent post-commit validator accepted Phase 1A readiness at immutable
revision `d2ae8159f4d498a603603921abcf856861b46c42` through Task
`task_13e07d54c8a8`, Dispatch `ctx_ef779461d312`, and message
`msg_0e15e91c33c7`. The integration owner promoted that result into
[Phase 0R Readiness Decision](../readiness/phase-0r-readiness.md).

Exactly one next slice is enabled: the additive private Agent Runtime domain
contract in `phase-1a-routing-domain-contract.md`. It must not change Gateway
execution, schema v3, public transport/UI, model/provider selection,
projection, activation, or source-control behavior. Its composition and queued
assignments do not grant source-write authority; the atomic claims named in the
Phase 1A work order are acquired only when its domain assignment starts.
