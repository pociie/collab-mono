# Phase 1: Contract And Artifact-Responsibility Hardening

- Phase ID: `phase-1-contract-and-artifact-responsibility-hardening`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/six-mode-engineering-operation/six-mode-engineering-operation-roadmap.md`
- Phase revision: `3`
- Owner: `instruction-execution-admission-writer`
- Predecessor phase: `phase-0-predecessor-and-baseline-reconciliation`
- Successor phase: `phase-2-mode-and-agent-architecture-validation`
- Canonical state ref: `.collab/memory/six-mode-engineering-operation/phase-1/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Add one report-only, backward-compatible instruction execution admission
contract that cross-checks instruction, Task Root/worktree, phase, authority,
canonical state, transition evidence, completion, and settlement without
turning the checker into runtime enforcement.

## Entry Gate

- Phase 0 completed with a digest-bound transition and exact Phase 1 base.
- Every predecessor is ordered, integrated, or fenced and the selected
  worktree settlement is accepted.
- Shared-worktree preflight approves one serialized writer for every owned
  path and semantic conflict domain.
- Current mode catalog, pre-route workflow, knowledge, tool, recovery, and
  project owner-document digests are bound.
- Source-write capability is explicitly approved for the listed scope by the
  current user authorization. One later stacked Draft PR is also authorized,
  but Phase 1 itself has no push/PR, merge, session-control, provider, runtime,
  or enforcement capability.

## Inputs And Evidence

- Accepted Phase 0 baseline, predecessor decision, transition, and tool
  readiness.
- The immutable Phase 0 predecessor/scope reference and exact PR #88 stacked
  base, plus the PR #89 shared-index fences.
- Six-mode governance/catalog/checker and tests from the selected base.
- Reusable operation and Codex/Orca/Git knowledge profiles selected by claim ID.
- Project reference and relevant indexes.
- `AGENTS.md`, module boundary map, governance fitness, architecture operating
  documents, and `docs/operations/agent-workflow.md`.

Live attempt, checkpoint, writer, validation, and resource state remains under
the canonical state ref.

## Owned Scope

Subject to the Phase 0 transition, one serialized writer may own only:

- a new report-only package under
  `artifacts/loop-architecture/package/instruction-execution-admission-contract/**`
  containing the contract, schema, semantic checker, focused tests, and the
  sanitized missing-`worker_done` incident regression;
- `artifacts/loop-architecture/core/ai-execution-mode-operation-governance.md`;
- `artifacts/loop-architecture/README.md` and
  `artifacts/loop-architecture/registry/loop-artifact-index.md` only as needed
  to route the new contract;
- `artifacts/loop-architecture/scripts/check_loop_architecture.py` only as
  needed to register and exercise the new report-only package check;
- `artifacts/knowledge/operations/ai-execution-mode-operation.md`;
- `docs/reference/operations/ai-execution-mode-operation.md`;
- `docs/operations/agent-workflow.md`.

The semantic conflict domain is report-only instruction execution admission
across the six-mode plan/worktree/phase boundary. The checker may compare a
source plan revision with canonical state and transition evidence supplied as
inputs; it may not discover private runtime state or mutate either source.

## Non-Scope

- Runtime enforcement, product UI, model selection, cost routing, source-module
  reorganization, unrelated knowledge/reference cleanup, or historical-plan
  rewriting.
- `artifacts/knowledge/index.md` and `docs/reference/index.md`, which are fenced
  because Draft PR #89 owns parallel changes to both paths.
- Changes to either AI execution mode catalog, provider adapters, runtime
  dispatch code, tool grants, session state, or hard-gate configuration.
- Parallel writers in the same semantic domain.
- Arbitrary session control, checkpoint restoration, cross-worktree
  integration, push, pull-request mutation, and release of external or unowned
  resources are out of scope, while lifecycle settlement and release
  disposition for owned Tasks, Dispatches, and terminals remain required.
- Provider CLI flags inside provider-neutral catalogs or mutable runtime state
  inside knowledge/reference/plan documents.

## Allowed Task Kinds

- One `contract_writer` task after entry and preflight acceptance.
- One `independent_read_only_validator` task after a candidate commit/tree and
  writer settlement exist; focused deterministic checks remain writer-local.
- One `correction` attempt only for a changed failure fingerprint and within
  the active-attempt limit.
- One `transition_only` task after acceptance and settlement.

No broad refactor, equivalent writer, unbounded revision, integration, worker
fan-out, independent session-control, or external-effect task is allowed.

## Execution Contract

Run Orca `orchestration` containing a checkpointed `loop` and one serialized
`pipeline`: accepted baseline -> one target-local writer with focused
deterministic checks -> one independent read-only validator -> one
transition-only owner. A rejected review may return to one bounded correction
writer under the retry/replan rules, then to a fresh validator. At most one
target-local writer or validator Dispatch is active at a time; no fan-out is
activated. Automated checks are writer-local `generator_validator` evidence
and are not represented as independent acceptance.

Every attempt records phase/objective revisions, exact base/tree, owned paths,
semantic domain, output contract, context capsule digest, validation criteria,
and fingerprint. The source plan, canonical state, and transition records
remain separate inputs with explicit digests; comparison never promotes a
projection into authority. Every Task, Dispatch, terminal, and release
disposition is explicit; unexpected resources block transition.

## Observation

Capture path claims, semantic ownership, selected/excluded knowledge claims,
catalog/governance/reference parity, mode-specific command-family placement,
provider-neutral versus project-specific boundaries, structural mode outcomes,
pattern evidence states, changed files, candidate commit/tree, validation
receipts, corrections, residual risks, and per-resource settlement.

## Completion Contract

The exact candidate must consistently provide:

- an admission contract binding instruction identity/content digest, exact
  Task Root/worktree and Git state, selected plan/phase revisions and digests,
  assignment/authority/capability decision, expected output, validation,
  completion signal, and per-resource settlement;
- semantic checks that compare supplied source-plan facts with canonical state
  and transition evidence when those inputs exist, distinguish absent,
  mismatched, stale, and backward-compatible legacy evidence, and never read
  private transcripts or mutate live runtime state;
- a sanitized regression for the observed incident in which placement and
  input acceptance existed but `worker_done`, Dispatch completion, and release
  evidence did not, with the outcome classified as incomplete/not admitted
  rather than successful;
- aligned six-mode governance, reusable knowledge, project reference, and
  agent-workflow guidance at their existing responsibility boundaries;
- backward compatibility for the current report-only six-mode catalog and
  existing evidence that does not opt into the new admission packet;
- report-only checker coverage and no authority expansion or hard enforcement.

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

The target-local writer and independent read-only validator are separate,
serialized Orca Dispatches in the current owned worktree; the validator starts
only after the writer candidate settles. A transition-only owner acts only
after validator acceptance and settlement. External predecessor resources are
observed but not released. Current-phase Task, process, session, terminal, and
worktree state must be terminal or explicitly retained with owner, reason, and
wake condition.

If Orca rejects a final `worker_done` send, the worker stops without retry. The
coordinator may record a degraded settlement only by explicit override bound to
the rejection plus independent candidate evidence. It is never ordinary
acceptance, and transition remains fenced until the independent evidence and
all per-resource dispositions are compatible.

## Validation

Bind checks to the exact candidate commit/tree and run focused checks first:

```sh
node artifacts/loop-architecture/package/instruction-execution-admission-contract/scripts/test_check_instruction_execution_admission.cjs
node artifacts/loop-architecture/package/instruction-execution-admission-contract/scripts/check_instruction_execution_admission.cjs --input artifacts/loop-architecture/package/instruction-execution-admission-contract/examples/missing-worker-done.incident.json --json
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

- One coherent six-mode governance/admission/knowledge/reference/agent-workflow
  candidate with the existing mode catalogs unchanged and backward compatible.
- One report-only instruction execution admission package with semantic checker,
  schema, focused tests, and sanitized incident regression.
- Focused six-mode governance/knowledge/reference/agent-workflow updates.
- Candidate commit/tree and checkpoint.
- Validation and independent-review receipts.
- One transition or typed block with Phase 2 lane capsules.
