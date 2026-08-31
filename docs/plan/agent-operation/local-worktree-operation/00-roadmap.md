# Local Worktree Operation Improvement Roadmap

Status: `blocked`.

Selected phase contract: `none`.

Document role: `roadmap`.

## Purpose

Make local parallel work easy to inventory, understand, resume, integrate, and
retire by composing Git, Orca, canonical loop state, and GitHub delivery facts
without merging their authority. Preserve current source-control, worktree,
branch-flow, and public package contracts.

This roadmap governs a report-only worktree operation improvement. It does not
activate a new agent architecture, six-mode change, runtime mutation control,
or destructive cleanup.

## Source Documents And Skills

- [Local Worktree Parallel Operation](../../../reference/operations/local-worktree-parallel-operation.md)
- [Agent Workflow](../../../operations/agent-workflow.md)
- [Engineering Operating Model](../../../architecture/engineering-operating-model.md)
- [Shared Worktree Coordination Contract](../../../../artifacts/loop-architecture/package/shared-worktree-coordination-contract.md)
- [Worktree Lifecycle And Recovery Contract](../../../../artifacts/agent-loop/work/shared-worktree-coordination/worktree-lifecycle-recovery-contract.md)
- [Worktree Settlement Hook](../../../../artifacts/loop-architecture/hooks/worktree-settlement.md)
- [Branch Operation Governance](../../../../artifacts/loop-architecture/core/branch-operation-governance.md)
- repository `loop-plan-generation` skill and its plan/readiness references;
- official Git worktree/configuration and GitHub branch/PR/check documentation,
  observed 2026-08-17;
- installed Git 2.39.3 help and Orca 1.4.183 version-matched guide/status.

## Module Role

The existing shared-worktree coordination operation owns provider-neutral
classification, preflight, settlement, and lifecycle decision support. This
roadmap adds a normalized operator inventory and views to that owner rather
than creating another mutable worktree ledger.

## Non-Responsibilities

- no local worktree object is added to GitHub;
- no Git/Orca/GitHub command gains authority from the report;
- no same-checkout parallel writer is introduced;
- no task assignment, agent architecture, six-mode, product UI, or runtime
  control-plane implementation is selected;
- no automatic branch/worktree deletion, force removal, rebase, push, PR, or
  merge is allowed;
- no live paths, handles, prompts, transcripts, credentials, or personal data
  enter tracked artifacts.

## Current Pressure

The repository has many retained linked worktrees and multiple state sources.
Git can show path, branch, HEAD, locked/prunable, and dirty state; Orca can show
lineage, comments, card state, terminals, agents, and linked work items; GitHub
can show branch, PR, review, and checks. Operators must currently reconcile
these views manually, which makes wrong-base, stale-card, unknown-ownership,
review-queue, retention, and cleanup decisions hard to see.

The root cause is not missing `git worktree` commands. It is the absence of one
normalized, authority-separated lifecycle view and next-action classification.

## Incident Containment Amendment

No roadmap phase is selected. The 2026-08-17 duplicate-writer collision
authorizes only a bounded safety correction to the already-current
shared-worktree contract: immutable assignment/HEAD runtime packet names, an
atomic repository-local writer claim after report-only preflight, and
integration-owner-only fan-in indexes. This amendment does not activate the
broader inventory roadmap, a hard dispatch gate, cleanup automation, or a new
agent architecture. Its real-worktree run remains a shadow observation until
the commit, independent review, integration settlement, and claim release are
recorded.

## Target State

1. One read-only inventory record joins exact Git, Orca, lifecycle, and optional
   GitHub evidence with freshness and unknowns.
2. Every worktree is classified by required next action, not activity or age.
3. Existing settlement and preflight contracts remain the decision owners.
4. Orca comments/cards become explicit projections of accepted checkpoints.
5. Retirement candidates remain report-only until exact contribution,
   lifecycle, resource, descendant, and provider evidence is settled.
6. A shadow pilot measures false-safe, false-block, unknown, and stale-view
   outcomes before any promotion proposal.
7. Source write admission closes the preflight/write race with an expected-old
   Git ref update shared across linked worktrees. Initial enforcement compares
   the entire Git common directory; family metadata cannot weaken it.
8. Workers hand off bounded commits and index intents; only the integration
   owner edits fan-in-only indexes after accepted ordering is known.

## Capability And Collaboration Classification

- Work purpose: `investigation`, `planning`, and later `validation`; no current
  runtime-control activation.
- High-level execution mode candidate: single Task Root writer with concurrent
  read-only discovery; mode is not authority.
- Required capabilities: Git machine-state observation, Orca managed-worktree
  observation, optional GitHub provider observation, deterministic normalization,
  report generation, and document validation.
- Evidence tier: installed-tool and owner-contract evidence for local state;
  provider reread for delivery claims; independent review before promotion.
- Collaboration boundary: inventory collectors are read-only; one implementation
  owner writes the package; one independent reviewer evaluates results; the
  integration owner remains separate.

## Contract Placement And Ownership

| Concern                                      | Owner surface                     | Planned placement                                                |
| -------------------------------------------- | --------------------------------- | ---------------------------------------------------------------- |
| reusable Git/Orca capability                 | artifact knowledge profiles       | update existing pages only                                       |
| Collab operator procedure                    | project reference wiki            | `docs/reference/operations/local-worktree-parallel-operation.md` |
| normalized inventory input/output            | shared-worktree operation package | package-local schema and script                                  |
| current phase contracts                      | this plan directory               | one roadmap plus one document per executable phase               |
| mutable execution observations               | `.collab/memory/**`               | local/private and source-namespaced                              |
| sanitized immutable pilot/readiness evidence | `.collab/artifacts/**`            | generated evidence only                                          |

Do not create a second canonical runtime ledger or a neutral contracts folder.
The report reads owner state and produces a revision-bound projection.

## Operating Rules

- Freeze one baseline per inventory/report and display freshness per axis.
- Missing Orca, lifecycle, or provider evidence is `unknown`, never empty,
  clean, complete, or retirement-ready.
- Compare exact paths and semantic domains across worktrees that share an
  integration target.
- Keep worktree lock, task claim, writer ownership, lifecycle settlement, and
  provider branch protection distinct.
- Use meaningful checkpoint age, queue age, target/contract drift, and unknown
  state as operational signals; never rank agents or people.
- No phase advances from a worker, terminal, card, commit, or checker alone.
- Runtime preflight, claim, settlement, and release packets are immutable and
  named by assignment plus baseline HEAD; generic shared filenames are invalid.
- `cp`, directory synchronization, and mutable-tree copying are not worktree
  handoff or integration. Use a bounded commit and an explicit three-way Git
  operation.

## Phase Contracts

1. [Phase 0 — Capability And Inventory Baseline](./phases/phase-0-capability-and-inventory-baseline.md)
2. [Phase 1 — Lifecycle Report And Operator View](./phases/phase-1-lifecycle-report-and-operator-view.md)
3. [Phase 2 — Admission, Settlement, And Projection Integration](./phases/phase-2-admission-settlement-and-integration.md)
4. [Phase 3 — Shadow Pilot And Promotion Evaluation](./phases/phase-3-shadow-pilot-and-promotion-evaluation.md)

Only one phase may be selected by a digest-bound runtime transition. This
roadmap records ordering, not mutable phase state.

## Slice Rules

- Phase 0 freezes vocabulary and evidence before code.
- Phase 1 is read-only and provider-neutral; optional adapters degrade to
  `unknown` instead of failing the whole report.
- Phase 2 composes existing checks and explicit Orca projection effects; it
  cannot bypass their authority.
- Phase 3 stays shadow/report-only. Hard-gate or cleanup automation needs a new
  governance decision and separately approved plan.
- Keep each commit reviewable by phase and never mix worktree cleanup with
  implementation.

## Stop Conditions

Stop and replan if:

- another writer claims an owned path or semantic domain;
- the stacked predecessor or accepted integration target changes;
- a new canonical lifecycle ledger would be required;
- a provider/tool cannot expose required freshness or exact identity;
- a false-safe ownership, wrong-base, integration, or retirement decision is
  observed;
- execution would require force removal, broad cleanup, rebase of published
  history, or another destructive effect;
- runtime enforcement, product UI, six-mode, or agent-architecture scope is
  introduced without a separately selected plan.

## Validation Ladder

Focused:

```sh
python3 -m unittest discover \
  -s artifacts/agent-loop/work/shared-worktree-coordination/scripts \
  -p 'test_*.py'
python3 artifacts/agent-loop/work/shared-worktree-coordination/scripts/test_worktree_claim_registry.py
```

Package and documentation:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_package.py \
  artifacts/agent-loop/work/shared-worktree-coordination --strict
node governance/documentation/artifact-knowledge-fitness.mjs
node governance/documentation/reference-knowledge-fitness.mjs
python3 artifacts/loop-architecture/scripts/check_loop_links.py \
  docs/reference/operations/local-worktree-parallel-operation.md
```

Final:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
npm run fitness
git diff --check
```

After a correction, rerun the smallest invalidated level. Shared schema,
contract, registry, or fixture changes widen to package and final checks.

## Plan Generation And Execution Readiness

- Active slice: none; the roadmap is blocked from phase execution until the
  stacked predecessor and fresh baseline dependencies settle.
- Owner: shared-worktree coordination owner for synthesis; independent reviewer
  and integration owner remain separate.
- Non-scope: runtime control, automatic cleanup, product UI, six-mode, and
  agent-architecture changes.
- Context budget: the selected phase, this roadmap summary, current owner
  contracts, and a runtime-local exact-target envelope; do not send all history.
- Evidence strategy: one canonical runtime evidence ledger with generated
  inventory/readiness views; Git, Orca, lifecycle, and GitHub axes retain
  distinct provenance.
- Tool readiness: smoke-test installed Git/Orca observation and any optional
  GitHub observation immediately before a phase; absence follows the declared
  unknown/fallback policy.
- Plan status: `blocked`.
- Generation evidence refs: official sources, installed tool observations,
  current Git/Orca inventory, capability profiles, owner contracts, and clean
  preflight at `2e3058916971951bc979347bcd417186736ff89b`.
- Document-validation refs: artifact-knowledge fitness, reference-knowledge
  fitness, worktree operating-page loop-link check, fallback Prettier check,
  and `git diff --check` recorded in the readiness review.
- Readiness analyzer ref: [plan readiness record](../../../../.collab/artifacts/plan-readiness/local-worktree-operation/review.md).
- Review path: `full`, because the plan is multi-phase, cross-tool,
  lifecycle-sensitive, and may later touch runtime projections.
- Revision cycle: `1`.
- Prior readiness review ref: `none`.
- Latest readiness review ref: [plan readiness record](../../../../.collab/artifacts/plan-readiness/local-worktree-operation/review.md).
- Accepted active slice: `none`; plan generation and documentation validation
  are not a phase transition.
- Blocker or re-review trigger: parent PR #100 or its exact contribution must be
  accepted into the declared target; then refresh the remote `integration`
  baseline, settle this stacked worktree, and select at most one phase.

## Branch Operation Contract

- Current base branch: `agent/work-coordination-assurance-governance`.
- Current base commit: `2e3058916971951bc979347bcd417186736ff89b`.
- Current work branch: `agent/development-workflow-loop-follow-up`.
- Source-control mode: `explicit_stacked_follow_up`.
- Current delivery predecessor: PR #100 acceptance into `integration`.
- Current external delivery: prohibited until predecessor settlement and fresh
  delivery-target review.
- Future ordinary phase branches: start from the accepted remote `integration`
  commit and target `integration`.
- Update policy: follow branch-operation governance; do not infer remotes or
  rebase published history without approval.
- Commit policy: split by phase or reviewable evidence boundary.
- Merge policy: PR merge only; no direct push to `integration` or `main`.
- Cleanup: separate settlement and exact-target retirement after delivery.

## Governance And Fitness Rules

- Report-only controls cannot authorize mutation or cleanup.
- Project owner contracts override tool convenience and heuristics.
- External provider observations are reread before and after effects.
- Exact base, branch, HEAD/tree, write paths, semantic domains, predecessor,
  reviewer, integration owner, and validation remain required.
- Current worktree counts, terminal counts, and retained-worker totals never
  become acceptance or phase-state evidence.

## Completion Criteria

The roadmap is complete only when every phase is completed or superseded,
there is no selected phase, the normalized report has independent evidence,
all accepted changes are integrated and validated, provider/runtime projections
are reconciled, and all owned worktrees/resources are settled. Writing this
roadmap or producing a clean report is not completion.
