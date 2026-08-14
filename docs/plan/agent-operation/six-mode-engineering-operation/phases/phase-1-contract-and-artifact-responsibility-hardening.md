# Phase 1: Contract And Artifact-Responsibility Hardening

- Phase ID: `phase-1-contract-and-artifact-responsibility-hardening`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/six-mode-engineering-operation/six-mode-engineering-operation-roadmap.md`
- Phase revision: `1`
- Owner: `six-mode-contract-owner`
- Predecessor phase: `phase-0-predecessor-and-baseline-reconciliation`
- Successor phase: `phase-2-mode-and-agent-architecture-validation`
- Canonical state ref: `.collab/memory/six-mode-engineering-operation/phase-1/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Reconcile the report-only six-mode candidate with accepted predecessors and
produce one coherent contract/knowledge/reference candidate whose artifact
responsibilities, commands, mode criteria, change handling, and recovery rules
agree.

## Entry Gate

- Phase 0 completed with a digest-bound transition and exact Phase 1 base.
- Every predecessor is ordered, integrated, or fenced and the selected
  worktree settlement is accepted.
- Shared-worktree preflight approves one serialized writer for every owned
  path and semantic conflict domain.
- Current mode catalog, pre-route workflow, knowledge, tool, recovery, and
  project owner-document digests are bound.
- Source-write capability is explicitly approved for the listed scope; session,
  external delivery, and enforcement capabilities remain denied.

## Inputs And Evidence

- Accepted Phase 0 baseline, predecessor decision, transition, and tool
  readiness.
- Six-mode governance/catalog/checker and tests from the selected base.
- Reusable operation and Codex/Orca/Git knowledge profiles selected by claim ID.
- Project reference and relevant indexes.
- `AGENTS.md`, module boundary map, governance fitness, architecture operating
  documents, and `docs/operations/agent-workflow.md`.

Live attempt, checkpoint, writer, validation, and resource state remains under
the canonical state ref.

## Owned Scope

Subject to the Phase 0 predecessor decision, one serialized writer may own:

- `artifacts/loop-architecture/core/ai-execution-mode-operation-governance.md`;
- `artifacts/loop-architecture/package/ai-execution-mode-operation-catalog.json`;
- focused mode contract/checker and test files under
  `artifacts/loop-architecture/scripts/`;
- `artifacts/knowledge/operations/ai-execution-mode-operation.md`;
- selected version-aware tool profiles under `artifacts/knowledge/tools/`;
- `docs/reference/operations/ai-execution-mode-operation.md`;
- only the registry/index entries explicitly granted by Phase 0.

The semantic conflict domain is six-mode operation and its knowledge/reference
publication surface.

## Non-Scope

- Runtime enforcement, product UI, model selection, cost routing, source-module
  reorganization, unrelated knowledge/reference cleanup, or historical-plan
  rewriting.
- Parallel writers in the same semantic domain.
- Worker/session control, checkpoint restoration, cross-worktree integration,
  push, pull-request mutation, or release.
- Provider CLI flags inside provider-neutral catalogs or mutable runtime state
  inside knowledge/reference/plan documents.

## Allowed Task Kinds

- One `contract_writer` task after entry and preflight acceptance.
- Read-only `focused_validator` and `independent_reviewer` tasks after a
  candidate commit/tree exists.
- One `correction` attempt only for a changed failure fingerprint and within
  the active-attempt limit.
- One `transition_only` task after acceptance and settlement.

No broad refactor, equivalent writer, unbounded revision, integration, worker-
fan-out, or external-effect task is allowed.

## Execution Contract

Run a local-owner `pipeline`: accepted baseline -> one serialized writer ->
focused deterministic checks -> bounded `generator_validator` correction ->
independent review -> candidate checkpoint -> transition decision. The
generator and validator criteria are separate, the revision limit is two same-
fingerprint attempts, and automated checks are not represented as independent
human acceptance.

Every attempt records phase/objective revisions, exact base/tree, owned paths,
semantic domain, output contract, context capsule digest, validation criteria,
and fingerprint. No agent orchestration is activated. Worker terminal presence
is `not_requested`; unexpected resources block transition.

## Observation

Capture path claims, semantic ownership, selected/excluded knowledge claims,
catalog/governance/reference parity, mode-specific command-family placement,
provider-neutral versus project-specific boundaries, structural mode outcomes,
pattern evidence states, changed files, candidate commit/tree, validation
receipts, corrections, residual risks, and per-resource settlement.

## Completion Contract

The exact candidate must consistently provide:

- all six objective selection predicates and missing-context outcomes;
- context and plan policy for every non-communication mode;
- mode-specific capability families and project command recipes at the correct
  artifact layer;
- compatible agent patterns without claiming runtime activation;
- material-instruction impact, dependency fencing, checkpoint, rollback, and
  validation-invalidation rules;
- explicit knowledge/reference/runtime-state responsibility boundaries;
- report-only checker coverage and no authority expansion.

Completion also requires an independent review, candidate checkpoint, and
compatible settlement. A writer completion or commit is insufficient.

## Stop Conditions

Stop on predecessor drift, unowned overlap, shared index conflict, common/
knowledge/reference responsibility inversion, catalog/checker disagreement,
provider-specific leakage into common contracts, privacy violation, wrong-tree
validation, closed fingerprint, exhausted limits, unexpected resource, or need
for ungranted session/integration/external/enforcement authority.

## HITL Conditions

Require HITL for unresolved authority or artifact ownership, incompatible
accepted predecessor semantics, a public contract break, destructive recovery,
three rejected candidate decisions, or any proposal to promote report-only
checks to enforcement.

## Worker Settlement

No delegated worker is required. If an independent reviewer runs as a separate
process, it is read-only and must be terminal before transition. The writer
worktree remains the current owned worktree. External predecessor resources are
observed but not released. Current-phase Task, process, session, terminal, and
worktree state must be terminal or explicitly retained with owner, reason, and
wake condition.

## Validation

Bind checks to the exact candidate commit/tree and run focused checks first:

```sh
node artifacts/loop-architecture/scripts/test_check_ai_execution_contract.cjs
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/check_phase_plan_documents.py docs/plan/agent-operation/six-mode-engineering-operation --pretty
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
git diff --check
```

Run applicable knowledge/reference/link/format checks and `npm run fitness` if
the accepted changes cross guarded architecture surfaces. The independent
reviewer verifies structural precedence, artifact responsibility, command
placement, change/recovery semantics, and authority boundaries against the
same candidate tree.

## Retry And Replan

The fingerprint binds base/tree, owned-path set, governing digests, failure
IDs, and output contract. Correct only the failed or invalidated slice, rerun
its focused checks, then rerun candidate-level validation. A repeated unchanged
fingerprint closes that route after two attempts. Scope or dependency change
requires Active Work Change Impact Review and a new phase revision; three
rejections require HITL.

## Blocked External Policy

Record exact predecessor/tool/reviewer owner, digest, missing condition, and
wake event. Keep the writer checkpointed and do not create a substitute Task
for an unchanged blocker. Reassess only on changed evidence or an explicitly
approved fallback.

## Transition And Successor

Transition to `phase-2-mode-and-agent-architecture-validation` only when the
candidate contract is accepted, its exact commit/tree and validation ladder are
bound, Phase 1 resources are settled, and the Phase 2 read-only lane plan is
ready. The transition records changed surfaces, selected claim revisions,
candidate checkpoint, residual risks, and successor context capsules.

## Rollback

Capture a safety checkpoint and recover only Phase 1 owned paths by `resume`,
`restore_owned_paths`, or `fork_from_checkpoint`. Preserve predecessor and
unrelated changes. Supersede incorrect candidate evidence instead of rewriting
history, then rerun invalidated checks and the final candidate ladder.

## Evidence

Evidence includes the Phase 0 transition, shared-worktree preflight, ownership
claims, selected knowledge projection, writer context digest, candidate
commit/tree, deterministic checks, independent review, checkpoint, worktree
settlement, and transition decision.

## Outputs

- One coherent six-mode governance/catalog/knowledge/reference candidate.
- Focused checker/test updates where required by accepted gaps.
- Candidate commit/tree and checkpoint.
- Validation and independent-review receipts.
- One transition or typed block with Phase 2 lane capsules.
