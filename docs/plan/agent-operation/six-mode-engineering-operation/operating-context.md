# Six-Mode Engineering Operation Context

## Document Role

This is the bounded, plan-specific context for the selected
[Six-Mode Engineering Operation Roadmap](./six-mode-engineering-operation-roadmap.md).
It composes current repository facts with the reusable six-mode contracts. It
is not a reusable knowledge item, runtime ledger, acceptance record, or source
of mutation authority.

The authoritative reusable/project surfaces already present in the selected
base are:

- `artifacts/loop-architecture/core/ai-execution-mode-operation-governance.md`;
- `artifacts/loop-architecture/package/ai-execution-mode-operation-catalog.json`;
- `artifacts/knowledge/operations/ai-execution-mode-operation.md`;
- `artifacts/knowledge/tools/codex-cli-capability-profile.md`;
- `docs/reference/operations/ai-execution-mode-operation.md`.

This plan does not duplicate those owners. It records why and how this project
will reconcile, validate, and adopt them.

## Bootstrap Provenance And Local Binding

The seven-file source plan bundle was observed read-only at source HEAD
`2b7c20cc5a01ca4f16f1e92400c35ef5c42f57a7` and tree
`53059dd8eeda0bd24f0368aa593d757eb0b37b19`. Its recorded aggregate
`7abba967861612f452846cb11886d05a8a6bd2b57f01e5e12d006c78a9d65a85`
is exactly reproducible from the source worktree root and intentionally binds
repository-root-relative path strings. The seven raw per-file SHA-256 values
in the sanitized Phase 0 reference are also bound source inputs. A
path-normalized successor manifest over those values produces
`c1895858ac89b9c82c46840957d8d062f775ec83442a65fdf6351691774eb518`.
The source worktree remains read-only and has `authorityEffect: none`.

Tracked plan documents bind only symbolic topology and ownership:
`dedicated_task_root_required`, `task_root_single_writer`, and
`local-execution-envelope:runtime-only`. Exact local paths, Run, Task,
Dispatch, terminal, and mutable assignment state exist only in the ignored
canonical state namespace. Neither the symbolic binding nor its local envelope
grants acceptance, integration, provider, or enforcement authority.

## Authority And Artifact Responsibilities

| Surface                                                        | Responsibility in this work                                                                              | Must not contain or decide                                                   |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| repository `AGENTS.md` and nested instructions                 | routing, safety, structure, and validation protocol                                                      | generated tours or mutable phase status                                      |
| `config/project-structure/module-boundary-map.mjs`             | current module boundary facts                                                                            | work-item priority or delivery authority                                     |
| `governance/governance-fitness.mjs`                            | central architecture fitness entrypoint                                                                  | human acceptance by itself                                                   |
| `docs/architecture/**` and `docs/operations/agent-workflow.md` | project owner decisions and execution policy                                                             | live attempts, workers, or checkpoints                                       |
| `artifacts/loop-architecture/**`                               | provider-neutral vocabulary, contracts, hooks, schemas, and report-only checks                           | project-specific target selection or tool permission                         |
| `artifacts/knowledge/**`                                       | portable procedures and version-aware capability claims with provenance                                  | active assignment, expected revision, or mutable runtime state               |
| `docs/reference/**`                                            | maintained project-purpose composition of owner sources, knowledge claims, paths, versions, and commands | common contract ownership or live phase state                                |
| `docs/plan/**`                                                 | selected roadmap and one immutable execution contract per phase                                          | attempts, heartbeat, acknowledgement, current worker count, or release state |
| `.collab/memory/**`                                            | canonical mutable objective, phase, attempt, transition, checkpoint, validation, and settlement records  | reusable policy or undocumented source authority                             |

All non-communication modes must select the relevant project owner documents,
affected source/tests, reusable claim IDs, and project-reference slices. They
must also record exclusions and freshness. `communication` is the only mode
allowed to complete from the request alone when no current-state claim, tool,
workspace, session, or durable effect is needed.

## Privacy-Safe Local Baseline

The 2026-08-13 calibration used status, commit summaries, worktree topology,
Orca run/worktree metadata, installed command help, and the first
`session_meta` record needed to associate Codex sessions with a checkout. It
did not inspect transcript bodies or model reasoning and does not retain
mutable terminal, session, Task, Dispatch, or Run handles in this document.

Observed facts relevant to planning are:

- the main checkout was clean at `95c0e126` and behind `origin/main` at
  `58168ba0`; `origin/integration` was `698fea2e`;
- Git and Orca each reported 46 managed/local worktree entries at observation
  time, so the integration checkout is not a safe default writer;
- 867 local Codex session files existed; a purpose-minimal exact-path filter
  associated 522 with this repository's main or Orca-managed checkouts, of
  which 451 used Orca-managed worktrees and 71 used the main checkout;
- the selected base `2b7c20cc` is a clean report-only six-mode candidate based
  on the integration line and is also the head of the PR #88 worktree;
- the 2026-08-13 bootstrap snapshot observed Draft PR #89 at
  `16265c09aa9467b2f570d52a1cd7296a937fe8b5`; that exact head is historical
  calibration evidence only, while the durable boundary classifies PR #89 as
  parallel rather than an ancestry input and fences
  `artifacts/knowledge/index.md` and `docs/reference/index.md`;
- a prior Orca worker-completion smoke placed the worker and accepted input but
  did not produce `worker_done` or complete resource release. Its declared
  coordinator-only fallback was therefore the only credible completion path.

These facts are calibration evidence, not productivity measures. Counts and
mutable provider values can change and must be refreshed in Phase 0. A
read-only validation snapshot at `2026-08-13T11:56Z` observed PR #89 at
`320a2ef95e73ab41daa6556d6fc2ddc7f8ca89f5` with 43 changed paths, the same
base and parallel relationship, the same two PR #88 intersections, and zero
overlap with Phase 1 owned paths. Those exact values are also historical
evidence only. Branch names, commit counts, terminal counts, and worktree
lineage are signals only; they do not prove a mode, workflow pattern, delivery
state, or acceptance.

Immediately before validation, transition, or admission, the local execution
envelope must capture PR #89's fresh head and base, a digest of its current
changed-path set, its current PR #88 intersection, and its current Phase 1
owned-path overlap. Head-only or changed-path count drift requires evidence
refresh without tracked-plan mutation when the base, parallel relationship,
two fenced indexes, zero owned-scope overlap, and authority boundary remain
unchanged. Drift in any of those stable facts requires replan.

## Existing Gap And Immediate Improvement

The selected base already provides practical six-mode governance, commands,
knowledge composition, and report-only checks. Its earlier plan under
`docs/plan/agent-runtime/ai-execution-mode-operation/` is not a valid current
multi-phase execution contract: it uses `README.md` instead of exactly one
`*-roadmap.md`, and its phase files omit the required metadata and required
phase headings. The phase-plan checker consequently discovers no executable
phases and reports dozens of findings.

The new plan directory closes that operational gap without rewriting planning
history. It provides exactly one active roadmap, exactly one selected phase,
one complete contract per executable phase, canonical mutable-state refs,
bounded retries, transition gates, worker settlement, and recovery rules. The
bounded implementation slice additionally introduces report-only instruction
execution admission so an instruction cannot be represented as executable from
mode selection alone: supplied plan/phase, exact worktree/Git, authority,
canonical-state, transition, completion, and settlement evidence must agree.

The current user authorization covers that bounded implementation and one
stacked Draft PR. It does not authorize runtime/tool/provider hard enforcement,
merge, deployment, destructive recovery, or direct writes to protected
branches. The Draft PR initially targets the PR #88 head branch and is
retargeted to `integration` only after provider read-back proves #88 merged and
the target contains its accepted contribution.

## Structural Mode Resolution

Evaluate the highest-precedence signaled shape first. If that shape lacks a
required fact, return `require_context`; do not silently fall through to an
easier mode.

| Order | Mode              | Complete structural evidence                                                                        | Incomplete outcome                                      |
| ----- | ----------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 1     | `session_control` | requested action, explicit existing session ref, and expected revision for mutation                 | require the session ref or expected revision            |
| 2     | `orchestration`   | at least two material contribution units, explicit aggregation, and a dependency-shape ref          | require aggregation or dependency shape                 |
| 3     | `loop`            | checkpoint, iteration, or multi-phase signal plus a bounded phase/revision count and stop condition | require a bound or stop condition                       |
| 4     | `single_task`     | one primary task-boundary ref and one output-contract ref                                           | require the task boundary or output contract            |
| 5     | `investigation`   | source-backed inspection and explicit `mutationIntent: none`                                        | require mutation intent or rescope the requested effect |
| 6     | `communication`   | direct response needs no execution state or effect and no higher shape is signaled                  | require an executable shape                             |

The primary reassessment ladder is
`communication -> investigation -> single_task -> loop -> orchestration`.
Promotion is adjacent so each new context, plan, capability, validation, and
settlement boundary is evaluated. `session_control` is a separate branch that
suspends and later resumes a named primary mode.

## Mode Operating Profiles

### Communication

- Entry: the user needs a bounded explanation, clarification, translation, or
  ideation response with no current workspace or session claim and no effect.
- Context and plan: the request is sufficient; no project plan is required.
- Architecture: direct response. A `pipeline` is not activated unless at least
  two ordered stages and their handoff materialize.
- Tools and commands: none are required. Repository or runtime inspection
  triggers reassessment to at least `investigation`.
- Completion: the bounded response, with no fabricated freshness, validation,
  tool, delivery, or acceptance claim.

### Investigation

- Entry: evidence-backed inspection, review, diagnosis, status analysis, or
  validation with `mutationIntent: none`.
- Context and plan: select current owner documents, exact source/test scope,
  target revision, applicable knowledge claims and project reference, plus
  exclusions, freshness, contradictions, unknowns, and confidence. A selected
  plan is required when repository policy or an active loop supplies one.
- Architecture: local-coordinator `pipeline` by default. `expert_pool` may
  choose one specialist. Two or more material reviewers plus aggregation
  promote the active mode to `orchestration` before dispatch.
- Typical commands: `rg --files`, scoped `rg -n`, `git status --short --branch`,
  bounded `git log`, `git worktree list --porcelain`, and read-only `orca
status`, worktree, terminal, or Run inspection. Session-history analysis uses
  purpose-minimal metadata and aggregation only.
- Completion: sourced findings and uncertainty with proof of no mutation. A
  proposed fix is not an implemented fix.

### Single Task

- Entry: one bounded task boundary, one primary output contract, and no need
  for repeated revisions, multiple phases, or material fan-in.
- Context and plan: investigation context plus exact owned paths, semantic
  conflict domains, effect intent, focused validation, and delivery boundary.
  This repository requires a selected plan for material multi-file,
  public-boundary, module-crossing, or external-effect work.
- Architecture: one serialized-writer `pipeline`; one evidence-backed
  specialist route or bounded `generator_validator` cycle is conditional.
  Multiple material contributions promote to `orchestration`; repeated or
  phase-bound work promotes to `loop`.
- Typical commands: owned-path `git diff`, package-scoped `typecheck`, `test`,
  or `build`, `git diff --check`, then wider checks only for the accepted blast
  radius.
- Completion: exact output, focused checks, effect receipts, reviewed diff, and
  residual risk. A commit alone is insufficient.

### Loop

- Entry: explicit checkpoint, bounded iteration, revision cycle, or two or
  more executable phases with a stop condition.
- Context and plan: one selected roadmap revision, one plan document per
  executable phase, a canonical `.collab/memory` state ref, checkpoint digest,
  attempt/retry/rejection limits, validation ladder, and transition owner.
- Architecture: ordered local `pipeline` by default; bounded
  `generator_validator` for local revision and `expert_pool` for one route
  choice. Multiple assignments requiring fan-in promote the active shape to
  `orchestration` even when each lane has a nested loop.
- Typical commands: phase-plan checker, plan-readiness review, work-history
  checker, active-work-change impact review, worktree settlement, and
  shared-worktree preflight.
- Completion: a revision-bound phase acceptance and digest-bound transition;
  worker completion, tests, or a roadmap row cannot advance a phase.

### Orchestration

- Entry: at least two assignments, specialists, validators, branches, or
  dynamic worker units whose outputs require explicit aggregation and have a
  dependency shape.
- Context and plan: all loop context plus a dependency DAG, frozen active
  slice, lane contracts, bounded context capsules, worker cap, execution
  surface, fan-in rule, integration owner, interrupt/change policy, completion
  capability, and per-resource settlement policy.
- Architecture: any registered pattern only with its distinct activation
  evidence. Orca is the preferred supervised DAG surface after an exact worker
  completion smoke. `local_coordinator_only` is permitted only before pattern
  activation and only if one owner can preserve the accepted scope/output.
- Typical commands: bounded-lane planner; `orca orchestration run-create`,
  `task-create`, `worker-start`, `send`, `ask`/`reply`, `wait`, `worker-done`,
  resource inspection, and worktree settlement. Exact syntax comes from the
  installed Orca guide at execution time.
- Completion: every required output classified at fan-in, the exact candidate
  independently validated, integration/delivery separately acknowledged, and
  Task, Dispatch, worker, worktree, contribution, session, and external
  resources terminally compatible or explicitly retained.

### Session Control

- Entry: observe, pause, resume, cancel, retry, recover, transfer, archive, or
  fork one explicitly selected existing session. Mutating actions also need the
  current and expected session revision, owner policy, and causation ref.
- Context and plan: bind the suspended primary mode, objective/plan revision,
  checkpoint, action, session identity, result contract, and authority. Resume,
  retry, and checkpoint fork are different operations.
- Architecture: one-session `pipeline`; bounded specialist or validator advice
  is conditional. Multi-session aggregation promotes to `orchestration`.
- Typical commands: explicit Orca terminal/session inspection or control and
  explicit `codex resume <session-id>` / `codex exec resume <session-id>`.
  `--last` is a cwd-sensitive convenience, not a durable identity. Resolve
  flags from installed help and the current capability profile.
- Completion: the selected action is reconciled and the suspended primary mode
  is explicitly resumed, replanned, or closed. Session control never inherits
  source-write, integration, or delivery authority.

## Agent Architecture Resolution

The architecture is selected from evidence after mode selection; a role name,
parent/child relation, terminal count, or model count does not prove it.

| Pattern                   | Activation evidence                                                                          | Useful mode fit                                                 | Unsupported or incomplete disposition                                     |
| ------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `pipeline`                | at least two ordered stages and a material handoff                                           | every mode; simplest default                                    | record selected but not activated or collapse to direct/local execution   |
| `fan_out_fan_in`          | shared input, at least two bounded independent lanes, and one aggregation contract           | orchestration; investigation only before material dispatch      | promote to orchestration before workers; otherwise serialize              |
| `expert_pool`             | candidate capability set, explicit route decision, selected expert, and rejected reasons     | investigation, single task, loop, orchestration, session advice | local owner performs the selected route; do not launch equivalent experts |
| `generator_validator`     | separate generator and criterion-bound validator, revision limit, and stop policy            | single task, loop, orchestration, session advice                | use automated checks honestly; do not claim independent acceptance        |
| `supervisor`              | runtime-discovered assignments, worker cap, task contracts, interrupt rules, and aggregation | orchestration only                                              | replace with a static bounded DAG or stop for context                     |
| `hierarchical_delegation` | two or more ownership levels, bounded local fan-out, local synthesis, and parent fan-in      | high-complexity orchestration only                              | flatten ownership; do not infer hierarchy from Orca lineage               |

For every pattern, record `selected`, `activated`, `completed`, `accepted`, and
`converged` separately. A worker-start receipt establishes neither completion
nor acceptance.

## New Instruction And Dependency Impact

When a material instruction arrives during a loop or orchestration phase:

1. freeze only affected mutation and capture objective, plan, phase, target,
   checkpoint, owner, lane, validation, external-effect, and resource revisions;
2. map direct path overlap, semantic conflict domains, dependency edges,
   contracts, generated artifacts, validation, integration, and delivery;
3. collect owner acknowledgements and produce one impact packet;
4. classify work as `unaffected`, `adaptable`, `replan_required`, or
   `invalidated`;
5. checkpoint affected lanes and preserve their contributions;
6. publish one successor objective/plan revision and update the active phase
   contract when its scope, DAG, outputs, or acceptance changes;
7. send revision-bound change envelopes and record delivery separately from
   acknowledgement;
8. rebind or fence affected work, invalidate only affected checks, and keep
   dependent fan-in blocked;
9. rerun readiness, ownership, worktree settlement, and shared-worktree
   preflight before resuming.

An unchanged external blocker or repeated rejected fingerprint creates no
equivalent Task. It produces a blocked record, replan, or HITL decision.

## Checkpoint And Rollback Safety

A checkpoint binds accepted facts, objective/plan/phase revisions, target
commit/tree, owned-path diff, dependencies, contributions, validation,
integration, external effects, and resource dispositions. Before recovery,
capture a safety checkpoint and select one disposition:

- `resume`: continue the same accepted revision from the checkpoint;
- `restore_owned_paths`: restore only explicitly owned paths while preserving
  unrelated work and causal history;
- `fork_from_checkpoint`: create an isolated recovery branch/worktree and
  reconcile it as a new contribution.

Never use destructive broad Git cleanup as rollback. After recovery, rerun
only invalidated checks and then the final candidate-level validation. Settle
source, ownership, projection, session, worker, worktree, integration, and
external-effect state before transition.

## Limitations And Planned Resolution

| Current limitation                                         | Operational risk                                                          | Resolution in this plan                                                                                                   |
| ---------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| mode operation is report-only                              | prose/catalog parity can drift from adapters                              | Phases 1 and 2 add parity and activation fixtures; Phase 3 gathers shadow evidence before any promotion                   |
| predecessor plan is not phase-contract compliant           | no reliable selected phase or transition                                  | this new directory supplies the active roadmap and complete phase contracts without rewriting history                     |
| prior worker smoke did not reach completion/release        | false orchestration completion and leaked resources                       | Phase 2 requires exact completion-capability smoke; fallback occurs before activation and equivalent waves are prohibited |
| mode and architecture can be conflated                     | fan-out may run under investigation or loop without orchestration context | structural precedence and five-state pattern evidence are validated together                                              |
| mutable status can leak into plans                         | stale roadmaps appear executable                                          | all live state and current provider observations move to `.collab/memory`; tracked exact heads/counts remain historical   |
| new instructions can split nested loop goals               | lanes continue against incompatible objectives                            | change-impact packet, one successor revision, acknowledgements, fencing, and scoped validation invalidation               |
| parallel branches touch shared knowledge/reference indexes | silent semantic conflict during integration                               | PR #89 owns the parallel index edits; Phase 1 fences both shared indexes and uses one serialized writer elsewhere         |
| tool flags and runtime capabilities drift                  | stale command recipes appear executable                                   | version-aware knowledge profiles plus installed-help and completion smoke at each phase                                   |
| session history can contain private content                | excessive durable context and disclosure                                  | metadata-minimum aggregation; no transcript body as routine knowledge                                                     |
| session resume can select or empower the wrong work        | wrong-context effects and authority leakage                               | explicit session identity/revision, primary-mode rebind, and independent effect authority                                 |

## Phase-0 Readiness Decision Boundary

The current work is a docs-first plan bootstrap plus read-only Phase 0
investigation, not Phase 0 acceptance or transition. The target-local executor
may commit the selected plan and immutable sanitized predecessor/scope
reference together after phase-contract, readiness, format, and link checks.
That exact commit/tree then becomes the candidate for independent review and a
digest-bound transition or typed block. Mutable evidence remains in
`.collab/memory`, including the fresh PR #89 head/base/change-set digest and
recomputed overlaps required immediately before validation or transition;
this bootstrap cannot make reusable-contract, product, runtime, provider,
integration, or external effects.
