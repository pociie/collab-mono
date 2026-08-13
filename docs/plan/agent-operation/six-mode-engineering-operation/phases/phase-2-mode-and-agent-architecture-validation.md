# Phase 2: Mode And Agent-Architecture Validation

- Phase ID: `phase-2-mode-and-agent-architecture-validation`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/six-mode-engineering-operation/six-mode-engineering-operation-roadmap.md`
- Phase revision: `2`
- Owner: `six-mode-validation-coordinator`
- Predecessor phase: `phase-1-contract-and-artifact-responsibility-hardening`
- Successor phase: `phase-3-shadow-operation-and-recovery-drill`
- Canonical state ref: `.collab/memory/six-mode-engineering-operation/phase-2/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Independently validate the exact Phase 1 candidate across mode routing,
artifact responsibility, workflow-pattern evidence, and change/recovery
lifecycle before any live shadow operation.

## Entry Gate

- Phase 1 completed with an accepted candidate commit/tree and digest-bound
  transition.
- The candidate worktree and all Phase 1 resources are settled.
- A bounded-lane decision proves at least three independent read-only
  contribution units and one aggregation contract.
- The exact Orca worker path passes placement, input, result, `worker_done`,
  Dispatch closure, and release smoke; otherwise the phase records
  `coordinator_only` before activation or stops if independence cannot be
  preserved.
- Read-only worker capability is approved; source/session/integration/external
  effects remain denied.

## Inputs And Evidence

- Exact Phase 1 candidate commit/tree, checkpoint, transition, and validation
  receipts.
- Current pre-route workflow resolution, six-mode governance/catalog, knowledge
  and project reference, instruction execution admission contract/checker,
  mode checker/tests, and owner documents.
- Three bounded context capsules: routing/plan policy,
  knowledge/reference/command responsibility, and architecture/change/
  recovery lifecycle.
- Worker-completion smoke and resource-settlement evidence.

## Owned Scope

- Read-only candidate inspection and deterministic command execution.
- `.collab/memory/six-mode-engineering-operation/phase-2/**` for lane reports,
  receipts, aggregation, validation, and transition.
- No source path is owned for writing. Findings route back through a new Phase 1
  revision rather than being repaired inside a validation lane.

## Non-Scope

- Candidate edits, opportunistic fixes, shared index changes, runtime
  enforcement, production Run takeover, session mutation, integration, push,
  PR mutation, or release.
- Equivalent reviewers with identical criteria.
- Inferring pattern activation from worker count, parentage, terminal output, or
  role labels.

## Allowed Task Kinds

- One `routing_validator` lane.
- One `artifact_responsibility_validator` lane.
- One `architecture_recovery_validator` lane.
- One coordinator-owned `fan_in_aggregation` after all required lane outcomes.
- One `transition_only` task after candidate acceptance and settlement.

No implementation, unbounded review, duplicate lane, live shadow, integration,
or external-effect Task is allowed.

## Execution Contract

Select `orchestration` because three material contribution units must be
aggregated against one exact candidate and dependency shape. Activate static
`fan_out_fan_in` only when all three context capsules, independent output
schemas, worker cap of three, execution surface, completion smoke, aggregation
rule, interrupt policy, and settlement policy are recorded.

If capability smoke fails before activation, one local coordinator may execute
the three criteria serially only when independence and output schemas remain
intact; record the architecture as selected-but-not-activated and the fallback
reason. Once material fan-out activates, do not silently collapse or replace a
failed lane. Each Task carries phase/objective revisions, candidate tree,
capsule digest, lane fingerprint, and no-mutation constraint.

## Observation

Record architecture selected/activated/completed/accepted/converged states;
Task/Dispatch/worker/worktree mappings; heartbeat and terminal presence;
delivery and acknowledgement; exact candidate tree; lane fingerprints;
criterion outcomes; contradictions; aggregation classification; validation;
unexpected mutation; interrupts; and per-resource terminal/retained state.

## Completion Contract

All three required lane outputs are delivered and classified `accepted`,
`rejected`, `superseded`, or `blocked` by one aggregation. Acceptance requires:

- deterministic positive and missing-context coverage for all six modes;
- admission decisions that detect plan/phase, worktree/Git, authority,
  canonical-state, transition, completion, or settlement mismatches without
  claiming runtime enforcement;
- consistent plan/context/tool policy and artifact responsibility;
- distinct evidence for every supported workflow pattern and unsupported
  fallback;
- correct new-instruction impact, dependency fencing, checkpoint/rollback,
  validation invalidation, and settlement semantics;
- no mutation and validation against the exact Phase 1 candidate;
- terminally compatible lane and worker resources.

Worker completion or three passing lane statements alone is insufficient.

## Stop Conditions

Stop on failed completion smoke without valid serial fallback, wrong candidate
tree, missing lane independence, criterion overlap that invalidates fan-out,
worker input/delivery loss, unknown worker or Dispatch state, source mutation,
unaggregated contradiction, repeated fingerprint, exhausted limit, governing
digest drift, or need for ungranted authority.

## HITL Conditions

Require HITL for conflicting validators with no governing owner resolution,
unclear acceptance authority, unsafe resource cleanup, three rejected phase
decisions, a required enforcement change, or a material defect whose correction
would alter the accepted objective or public contract.

## Worker Settlement

Every current-phase Task, Dispatch, worker, terminal, and child worktree is
projected per resource. Terminal presence and explicit release state are
required; raw retained-worker or Run-wide Task counts are prohibited. External
resources remain under their owners. A required lane cannot transition while
unknown, still running, unacknowledged, or released inconsistently with its
Task/Dispatch state.

## Validation

Each lane runs only its declared read-only criteria. The coordinator reruns the
focused mode and instruction-admission checkers/tests plus loop-architecture/
plan checks against the exact candidate tree, verifies `git status --short` is
clean, and compares all lane reports to governing source digests. The
aggregation itself receives an independent consistency review and records the
candidate commit/tree.

## Retry And Replan

Each lane fingerprint binds candidate tree, capsule and criteria digests,
execution surface, and expected output schema. Retry only a failed lane after a
changed transient condition; do not rerun accepted lanes unless their evidence
was invalidated. Two identical failures close the lane. Candidate defects
reject the phase and route to a new Phase 1 revision. Three phase rejections
require HITL.

## Blocked External Policy

Record blocker owner, exact resource/digest, missing completion fact, and wake
condition. Do not replace an unchanged blocked worker or create an equivalent
lane. A coordinator-only fallback is valid only before activation and must be
recorded as a changed architecture disposition.

## Transition And Successor

Transition to `phase-3-shadow-operation-and-recovery-drill` only from an
accepted aggregation, exact-tree validation, compatible worker settlement,
and a reviewed shadow scenario set. The transition binds all lane outcomes,
architecture evidence states, candidate checkpoint, residual uncertainty,
and Phase 3 resource caps. Rejection returns through a new Phase 1 revision;
it does not bypass into Phase 3.

## Rollback

Validation is read-only. Supersede an incorrect lane or aggregation while
preserving prior evidence and causal links. If a worker leaves resources,
fence them and use the owning runtime's settlement process; do not alter source
or clean another worktree. Candidate recovery remains owned by a replanned
Phase 1.

## Evidence

Evidence includes the Phase 1 transition, candidate commit/tree, bounded-lane
decision, context capsules, worker-completion smoke, lane reports, delivery and
acknowledgement, aggregation, no-mutation proof, deterministic validation,
resource settlement, and transition decision.

## Outputs

- Three criterion-specific read-only validation reports.
- One fan-in aggregation and architecture activation record.
- Exact candidate acceptance or rejection.
- Per-resource settlement and one digest-bound transition or typed block.
