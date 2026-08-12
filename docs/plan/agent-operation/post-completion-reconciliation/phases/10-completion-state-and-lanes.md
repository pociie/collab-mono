# Phase 10: Completion State And Lanes

- Phase ID: `post-completion-state-and-lanes`
- Plan status: `completed`
- Plan ref: `docs/plan/agent-operation/post-completion-reconciliation/00-roadmap.md`
- Phase revision: `1`
- Owner: `owner:agent-operation`
- Predecessor phase: `none`
- Successor phase: `post-completion-router-and-regression`
- Canonical state ref: `.collab/memory/plans/post-completion-reconciliation/phase-10.json`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Define the state axes, lane dependencies, authority boundaries, evidence refs,
and convergence criteria that distinguish worker, candidate, delivery,
work-item and session completion.

## Active Slice

Own the new loop structure, loop profile, state vocabulary, input/output
contracts and role composition. Exclude runtime adapters and provider effects.

## Dependencies

Use the accepted execution-supervision, session-slice-delivery,
runtime-operation-convergence, worktree-settlement, branch-operation,
knowledge, GitHub work-item and observability contracts.

## Context Budget

Use direct owner contracts, current agent profiles, registry conventions and
the bounded plan. Exclude archived plan history and raw runtime transcripts.

## Entry Gate

Require `allow_current_writer`, one owned worktree, a clean accepted base,
current target observation and no overlapping source claim.

The preflight baseline is the immutable settlement snapshot at commit
`6b113b698d53e5afff82fd24fdad0dce3b030e81`, clean dirty-manifest digest and
observed target commit recorded by the roadmap.

## Inputs And Evidence

Use the user-approved objective, exact Git/worktree snapshot, existing PR ref,
selected reusable loop inventory and current source-owner documents.

## Owned Scope

Own `artifacts/agent-loop/operation/post-completion-reconciliation/**` and the
minimum plan documents needed for this phase.

## Non-Scope

Exclude enforcement, PR merge, issue closure, production release, knowledge
publication effects, runtime database migration and worktree deletion.

## Allowed Task Kinds

Allow contract synthesis, schema design and read-only composition review.

## Execution Contract

One writer defines closed state and decision vocabularies. Reuse existing role
profiles unless a stable responsibility cannot be expressed by composition.

## Observation

Record owner contracts, state-axis coverage, lane dependencies, authority gaps,
target drift and any vocabulary mismatch.

## Completion Contract

The loop contract covers intake, candidate acceptance, review, merge decision,
post-merge verification, parallel reconciliation, session close and terminal
completion without collapsing their authorities.

## Completion Criteria

Every state transition has a closed outcome, required evidence, a named owner,
parallelism rule, HITL boundary, stop condition and successor.

## Stop Conditions

Stop for duplicate responsibility, unclear acceptance owner, effectful
report-only behavior, unresolved state collapse or incompatible source owner.

## HITL Conditions

Route product direction, public-contract break, production release,
destructive cleanup, legal hold and canonical lifecycle recovery to `judang`.

## Worker Settlement

No worker is required for this serialized writer phase. Any later review
Dispatch must receive an explicit release, retention or transfer disposition.

## Validation

Use a validation ladder: focused schema parsing first, package loop links and
composition checks second, plan-contract validation third, then integration
`git diff --check` for the phase-owned candidate.

## Evidence Strategy

Keep exact runtime facts in the ledger, portable contracts in artifacts,
project interpretation in docs and sanitized provider state in GitHub.

## Tool Readiness

Require Python, Node, repository dependencies, Orca status, authenticated
GitHub access and exact worktree selection before mutation.

## Retry And Replan

Correct one new contract fingerprint locally. Repeated unchanged rejection
routes to replan/HITL and does not create an equivalent Task. Retry locality is
limited to checks invalidated by the correction before rerunning the phase
integration check.

## Blocked External Policy

Provider or target drift fences publication, not local report-only contract
work. Re-read the exact target before delivery.

## Transition And Successor

Advance to Phase 20 only after the state/lane contract passes focused review
and the transition records the accepted tree digest.

## Rollback

Drop only the new uncommitted phase-owned files or preserve an immutable
checkpoint. Do not rewrite the published branch or clean unrelated paths.

## Evidence

Use source diffs, checker receipts and immutable Git/Orca refs; do not persist
raw terminal output in portable documents.

## Outputs

Produce a reusable loop profile, governance structure and closed state/lane
contract ready for deterministic routing.
