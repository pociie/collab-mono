# Phase 30: Shadow Replay And Independent Validation

- Phase ID: `instruction-ingress-shadow-validation`
- Plan status: `planned`
- Plan ref:
  `docs/plan/agent-operation/instruction-ingress-provenance-hardening/00-roadmap.md`
- Phase revision: `2`
- Objective revision: `objective:successor-2026-08-14-r1`
- Owner: `owner:instruction-ingress-validator`
- Predecessor phase: `instruction-ingress-provenance-admission`
- Successor phase: `instruction-ingress-delivery-settlement`
- Canonical state ref:
  `.collab/memory/instruction-ingress-provenance-hardening/phase-30/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Replay the provenance contract against bounded synthetic lifecycle scenarios
and obtain independent read-only validation of the exact candidate commit/tree
without converting report-only results into runtime authority.

## Active Slice

One read-only replay owner runs deterministic fixtures, followed by one
independent read-only validator. Neither may edit tracked files, the canonical
candidate, plan/report documents, old Run state, provider state, or runtime
adapters. A correction returns to a separately assigned Phase 20 writer under
the current user decision when scope is unchanged; the validator cannot supply
that assignment or mutation authority.

## Dependencies

Require an accepted Phase 20 transition, exact candidate commit/tree, settled
writer, immutable candidate checkpoint, current source contracts, accepted
scenario matrix, and fresh PR #89/#90 non-overlap evidence.

## Context Budget

Provide the exact candidate, selected requirements/problem IDs, synthetic
fixtures, expected decisions/finding IDs, validation commands, exclusions, and
stop conditions. Exclude writer private context, unrestricted session history,
raw provider outputs, and mutable handles.

## Entry Gate

Require a clean exact candidate worktree, read-only validator assignment,
independence from the Phase 20 author, proven test/checker capability, accepted
output schema, no active source claim, and a replay checkpoint. A validator
that cannot prove read-only placement does not start.

## Inputs And Evidence

Use the candidate commit/tree, Phase 10/20 transitions, synthetic scenario
fixtures, current v1 compatibility baseline, privacy false-negative corpus,
exact validation ladder, writer settlement, and relevant owner-contract
digests.

## Owned Scope

- runtime-private replay outputs and validation receipts;
- a bounded independent finding report;
- candidate acceptance/rejection recommendation;
- Phase 30 checkpoint, resource settlement, and transition evidence.

## Non-Scope

Exclude tracked edits, automatic correction, old candidate mutation, stale Run
resume/close, provider calls except approved read-only fence refresh, delivery,
PR changes, merge, runtime activation, hard enforcement, and acceptance by the
candidate author.

## Allowed Task Kinds

Allow one `shadow_replay`, one dependent
`independent_read_only_validator`, and one `transition_only` owner. A failed
validation may request one changed-fingerprint correction in Phase 20; it may
not directly dispatch or perform that correction.

## Execution Contract

Replay at least these sanitized chains:

1. fresh direct user objective selection;
2. coordinator dispatch with coordination-only authority;
3. session pause followed by valid and stale resume variants;
4. sealed coordinator handoff with acceptance/claim transfer and with missing
   transfer;
5. validator finding followed by absent versus fresh correction authority;
6. fresh HITL decision versus replayed/revoked/expired decision;
7. material objective change with impact review, checkpoint, acknowledgement,
   invalidation, and resume;
8. rollback from a safety checkpoint without history rewrite;
9. stale Run replay into the new Task Root;
10. delivery request with and without exact external-effect authority;
11. v1 legacy input without provenance completion;
12. privacy false negatives using only fake-safe sentinels.

For privacy, include permitted-field content smuggling, encoded or fragmented
secret-shaped data, provider-ID families outside the current regexes, aliased
prompt/transcript keys, unclassified managed-content refs, and high-cardinality
free text. The acceptance claim is bounded: deterministic fixtures prove named
classes, not universal secret detection. Missing classification or payload
policy must fail closed instead of relying only on regex discovery.

The validator checks schema/semantic precedence, causal continuity, authority
non-inheritance, legacy compatibility, privacy boundary, report-only status,
path ownership, and exact-tree reproducibility. A finding carries validator
authority only; it never edits, accepts itself, or grants correction authority.

## Observation

Record scenario ID, input digest, expected/actual decision, finding IDs,
privacy disposition, command/exit status, candidate commit/tree, validator
identity class, independence evidence, limitations, and resource settlement.

## Completion Contract

Every required scenario has an accepted deterministic result; no named privacy
false negative passes silently; v1 remains explicitly provenance-unverified;
the exact candidate passes the validation ladder; the independent validator
accepts it or emits a bounded changed fingerprint; and all replay/validator
resources settle without tracked mutation.

## Completion Criteria

- Normal, rejection, missing-context, stale, replay, and unknown routes are
  covered.
- Actor/purpose/channel/authority and causal chains remain distinct.
- Pause/resume, handoff, validation, HITL, objective change, checkpoint,
  rollback, stale Run, and delivery boundaries match owner contracts.
- The validator confirms zero PR #89/#90 path overlap.
- The result states that report-only success is neither effect authority nor
  runtime promotion evidence by itself.

## Stop Conditions

Stop on wrong candidate tree, validator mutation, missing independence,
fixture-sensitive data, unexplained expected/actual divergence, privacy false
negative, v1 regression, path drift, authority widening, stale evidence, or an
unsettled Phase 20 resource.

## HITL Conditions

Require HITL for a third rejection, disputed validator authority, accepted
privacy exception, compatibility break, residual public-contract ambiguity,
runtime promotion, destructive recovery, or proposed delivery without exact
authority.

## Worker Settlement

Replay and validator Dispatches are serialized and read-only. Each publishes a
bounded receipt and is released, transferred, or retained with owner/reason/
wake condition before transition. Rejected validation returns through a new
authorized writer assignment, not validator mutation. A changed-fingerprint
same-scope correction does not require another user decision; a scope change or
the stated retry threshold does.

## Validation

Run the focused package suite and every synthetic replay fixture, existing
six-mode/loop checks, schema/JSON/Markdown/link checks affected by the
candidate, `git diff --check`, and applicable repository fitness. Independently
recompute the candidate tree before and after checks to prove no mutation.

## Evidence Strategy

Store sanitized inputs/outputs or their digests under the runtime-private
evidence boundary. Portable reports contain synthetic scenario/finding refs,
closed decisions, limitations, and exact Git identities, never live handles,
raw prompts, transcripts, secrets, private reasoning, or replayable approvals.

## Tool Readiness

Require deterministic Node/Python/checker versions, clean read-only placement,
candidate tree verification, sufficient review capacity, and fresh source/path
digests. A checker that writes or a worktree mismatch invalidates readiness.

## Retry And Replan

One correction cycle is allowed only for a changed validator fingerprint and
returns to Phase 20. After correction, rerun the invalidated scenario first,
then the complete final replay/validation ladder on the new exact tree. A
second identical or third total rejection requires HITL. The validator finding
is evidence for routing, never the authority for the correction effect.

## Blocked External Policy

Preserve replay/validation receipts and the candidate checkpoint. Record the
missing reviewer/tool/provider condition and wake event. Do not substitute the
writer as validator or create an equivalent review for an unchanged blocker.

## Transition And Successor

Transition to `instruction-ingress-delivery-settlement` only when independent
validation accepts the exact candidate, PR fences are fresh, all Phase 30
resources settle, and a delivery-readiness packet names the remaining external
authority as granted or explicitly pending.

## Rollback

Replay is non-mutating. If a tool unexpectedly changes files, stop, preserve a
safety checkpoint, classify the effect, restore only digest-bound owned paths
with authority, and rerun validation from a clean exact candidate. Never clean
or rewrite broad history.

## Evidence

Evidence includes Phase 20 transition, scenario matrix/digests, command
receipts, pre/post tree identities, validator findings and independence,
privacy review, PR fence refresh, checkpoint, settlement, and transition/block.

## Outputs

Produce one accepted independent validation packet for the exact candidate or
one bounded rejection fingerprint and safe correction route.
