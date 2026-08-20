# Phase 40: Agent Consumption And Runtime-refactor Readiness

- Phase ID: `phase-40-agent-consumption-and-runtime-refactor-readiness`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/project-knowledge-operation-hardening/project-knowledge-operation-hardening-roadmap.md`
- Phase revision: `1`
- Owner: `unassigned; required capability roles are agent-workflow-and-module-architecture-owners`
- Predecessor phase: `phase-37-legacy-reference-projection-migration`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/project-knowledge-operation-hardening/phase-40/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Verify how agent instruction, tracked knowledge, worktree-local inputs, runtime
memory, and retrieval evidence are consumed, then issue a report-only decision
for whether a separate provider-neutral runtime-refactor plan may be proposed.

## Entry Gate

- Phase 37 has an accepted transition and settled resources;
- exact evaluation, context, source, and corpus revisions are immutable;
- Orca/Codex capability observations are refreshed read-only;
- no runtime source mutation or live private-context publication is authorized.

## Inputs And Evidence

Accepted Phase 10-37 transitions, official Codex instruction/worktree guidance,
version-matched Orca CLI guidance and sanitized status, agent workflow,
workspace-memory operation, module boundaries, current domain/provider leakage,
and offline evaluation evidence.

## Owned Scope

- synthetic consumer matrix for instruction, tracked files, ignored/local files,
  runtime memory, catalog/corpus, Projection, and Execution Context;
- explicit `available != discovered != retrieved != selected != delivered !=
applied != accepted` consumption-state semantics;
- revision-bound consumption receipt profile and omission/freshness semantics;
- provider-neutral target domain/application vocabulary and adapter metadata map;
- compatibility, migration, rollback, validation, and runtime-plan readiness report;
- P-KNOW-003/006 and final residual-risk updates.

## Non-Scope

Editing `apps/**`, provider/composition/runtime configuration, live worktree
handoff, `.collab/memory/shared` publication, production pilot, external effect,
or activation of a successor runtime plan.

## Allowed Task Kinds

- one `readiness_writer` for matrix/contracts/report;
- read-only `codex_consumption_review`, `orca_consumption_review`,
  `workspace_memory_privacy_review`, `hexagonal_architecture_review`, and
  `compatibility_review` after candidate freeze;
- one `transition_only` task for the report-only final decision.

## Execution Contract

Refresh official/tool observations, construct synthetic consumption cases, bind
exact source/Projection/context revisions, validate receipts and omissions,
draft domain/port/adapter target mapping, assess compatibility/rollback, freeze
candidate, independently review, and issue `ready`, `revise`, or `blocked` for
future plan creation. `ready` is not runtime authorization.

## Observation

Record consumer/tool revisions, input-channel coverage, source/context bindings,
omissions, stale/conflict handling, privacy results, domain leakage inventory,
compatibility findings, candidate tree, independent reviews, decision, and
resource settlement.

## Completion Contract

At least Codex and Orca-oriented synthetic cases distinguish availability,
discovery, retrieval, use, and acceptance. Receipts bind exact source,
Projection, and Execution Context revisions without runtime-private material.
The target architecture keeps provider/mode/endpoint/workspace in
adapter/composition metadata. The final report names exact runtime scope,
non-scope, migration, tests, stop/rollback conditions, owners, and unresolved
blockers without changing runtime.

## Stop Conditions

Stop on live prompt/credential/handle capture, memory namespace violation,
unverified tool behavior, domain target ambiguity, runtime source change,
provider selection, predecessor drift, or exhausted rejection limits.

## HITL Conditions

Require HITL to accept runtime compatibility breaks, choose provider/storage,
publish shared memory, waive private-data controls, select a runtime successor,
or proceed without qualified independent architecture/privacy review.

## Worker Settlement

Every read-only tool observation, reviewer, candidate claim, terminal, and
handoff must be terminal/released. Orca/Codex availability is not worker or
phase settlement; unknown resource state blocks final transition.

## Validation

Run receipt/matrix/schema tests, privacy checks, module/knowledge/reference
fitness, strict links, formatter checks, phase-plan validation,
`git diff --check`, and repository fitness on the exact candidate.

## Retry And Replan

Fingerprint consumer, channel, source/context revisions, expected disposition,
and failure code. Retry only the invalidated synthetic case or report section.
Repeated compatibility/authority ambiguity requires new revision/HITL.

## Blocked External Policy

Record unavailable tool/owner/reviewer or unchanged product limitation with
digest, owner, wake condition, and one reassessment rule. Do not substitute
another provider or infer behavior from a different agent runtime.

## Transition And Successor

The final digest-bound transition records `ready`, `revise`, or `blocked` for a
separate future runtime-refactor plan. There is no automatic successor and no
runtime source, phase, authority, or activation effect.

## Rollback

Supersede the readiness candidate and preserve accepted predecessors and dated
tool observations. Do not edit runtime sources or clean worktrees/memory as
rollback.

## Evidence

Predecessor transitions, official/tool observation revisions, synthetic matrix
and receipt results, privacy/architecture/compatibility reviews, exact candidate
tree, final decision, and settlement receipts.

## Outputs

- accepted agent-consumption matrix and portable receipt profile;
- provider-neutral domain/application and adapter-metadata target map;
- report-only runtime-refactor readiness decision with residual risks;
- no automatic successor or runtime activation.
