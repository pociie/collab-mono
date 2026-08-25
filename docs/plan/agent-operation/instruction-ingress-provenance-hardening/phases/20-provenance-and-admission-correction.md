# Phase 20: Provenance And Admission Correction

- Phase ID: `instruction-ingress-provenance-admission`
- Plan status: `planned`
- Plan ref:
  `docs/plan/agent-operation/instruction-ingress-provenance-hardening/00-roadmap.md`
- Phase revision: `2`
- Objective revision: `objective:successor-2026-08-14-r1`
- Owner: `owner:instruction-ingress-writer`
- Predecessor phase: `instruction-ingress-baseline-authority`
- Successor phase: `instruction-ingress-shadow-validation`
- Canonical state ref:
  `.collab/memory/instruction-ingress-provenance-hardening/phase-20/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Implement the smallest additive report-only correction that binds instruction
ingress provenance to execution admission without duplicating PR #89 task
assignment or PR #90 prompt quality ownership and without granting authority.

## Active Slice

One serialized writer owns the existing
`artifacts/loop-architecture/package/instruction-execution-admission-contract/**`
semantic domain. The writer adds the selected provenance schema/revision,
checker behavior, sanitized examples/fixtures, focused tests, and minimum
package documentation. All other tracked paths are excluded unless Phase 10
revises this contract through fresh change-impact/HITL evidence.

## Dependencies

Require the accepted Phase 10 transition, exact baseline, typed provenance
vocabulary, additive compatibility decision, fresh PR #89/#90 non-overlap,
clean Task Root settlement, and current instruction admission owner sources.

## Context Budget

Use only the Phase 10 decision, existing package files/tests, selected lifecycle
contracts, sanitized scenario matrix, and exact failure IDs. Treat PR #89/#90
content as read-only interface context. Exclude broad repository history,
provider payloads, raw prompts/transcripts, and unrelated knowledge.

## Entry Gate

Require one acknowledged writer assignment at the selected Task Root/HEAD/tree,
exclusive ownership of the package path, no fenced-path intersection, current
write capability, an `execute_now` intake/admission decision that does not
self-authorize, focused-check smoke, and a pre-mutation checkpoint. Bind the
writer assignment and admission to
`decision:successor-bounded-delivery-2026-08-14`; no additional user decision
is needed while the package-local scope and objective remain unchanged.

## Inputs And Evidence

Use the accepted provenance matrix; v1 schema/checker/tests; all three rejected
candidate identities; current privacy scan behavior; session handoff/resume,
work-objective-change, checkpoint/recovery, and authority contracts; expected
output and focused validation refs; and current source/effect authority.

## Owned Scope

- provenance-aware schema and closed vocabulary within the instruction
  admission package;
- additive checker/report behavior with explicit legacy/provenance status;
- synthetic fixtures for lifecycle, authority, stale replay, and privacy
  false-negative paths;
- deterministic focused tests and package README updates.

## Non-Scope

Exclude `AGENTS.md`, every knowledge/reference/report/index path, loop registry,
root governance fitness, prompt-engineering contract, team-work admission,
product/runtime/provider adapters, `.collab/memory`, external delivery, hard
gates, and any PR #89/#90 changed path.

## Allowed Task Kinds

Allow one `contract_writer`, writer-local deterministic checks, one bounded
`correction` only for a changed fingerprint, and one `transition_only` owner
after candidate settlement. Independent acceptance belongs exclusively to
Phase 30.

## Execution Contract

Implement a content-free portable ingress chain whose records bind:

- opaque envelope, instruction, actor, correlation, causation, and evidence
  refs;
- actor kind; purpose; channel; content digest; lifecycle/session/objective
  revisions; and current/superseded/rejected/replay-only disposition;
- requested authority classes, separately evidenced granted authority, exact
  scope, freshness, and explicit denial/non-authority;
- privacy classification, payload policy, and managed-content reference status.

Closed semantics must ensure:

- a direct fresh user HITL can select the successor objective only within its
  declared scope;
- coordinator assignment/handoff supplies coordination but no implicit
  source, validation, acceptance, integration, or external-effect authority;
- a validator finding is evidence and may request correction but cannot grant
  correction or acceptance authority;
- pause and resume are separate session decisions, and resume requires current
  claims, target, authority, and admission;
- objective change pauses affected mutation, binds impact/checkpoint/HITL and
  owner acknowledgement, invalidates affected evidence, and resumes only on
  the accepted successor revision;
- replay and stale Run evidence never become current intent or authority;
- rollback references a safety checkpoint and selected recovery mode without
  rewriting history.

Keep v1 behavior available as explicitly provenance-unverified legacy evidence.
The new revision must fail closed or require context when a required provenance
role, causal edge, authority source, lifecycle binding, or privacy declaration
is absent, stale, contradictory, duplicated, or self-attested.

The broad user decision authorizes this bounded implementation and correction
class but is not a writer assignment, capability receipt, phase transition, or
acceptance. A validator finding may identify a changed fingerprint; only the
current phase owner can issue the separate exact correction assignment.

## Observation

Capture changed files, schema/report versions, closed vocabulary coverage,
legacy behavior, provenance/admission precedence, authority separation,
privacy findings, fixture outcomes, exact candidate commit/tree, corrections,
and resource dispositions.

## Completion Contract

The exact candidate has an additive, provider-neutral, report-only provenance
contract; deterministic admission semantics; synthetic lifecycle and privacy
fixtures; backward-compatible v1 handling; no fenced-path change; no runtime
effect; passing focused checks; one candidate checkpoint; and settled writer
resources ready for independent Phase 30 replay.

## Completion Criteria

- Every required actor/purpose/channel/authority combination has a positive,
  missing-context, contradiction, stale, and replay case where applicable.
- Fresh HITL is distinguishable from prior/replayed user input.
- Session pause/resume, handoff, validator finding, objective change,
  checkpoint, rollback, and delivery request cannot widen authority.
- Current privacy false-negative fixtures no longer pass silently.
- Portable examples contain only synthetic refs and fake-safe payload markers.
- The checker remains `authorityEffect: none` and `acceptedAsEvidence: false`.

## Stop Conditions

Stop on schema ambiguity, v1 silent reinterpretation, path-fence overlap,
prompt/task-assignment responsibility duplication, private payload retention,
heuristic-only privacy acceptance, provider terminology in the core contract,
wrong-tree checks, authority widening, runtime mutation, or repeated rejection.

## HITL Conditions

Require HITL for breaking v1, changing public responsibility, editing a fenced
surface, accepting residual sensitive payload exposure, enabling runtime
adapters or enforcement, destructive recovery, or expanding delivery scope.

## Worker Settlement

The writer records output and focused-check receipts, creates one reviewable
candidate commit, releases its exclusive claim, and receives a terminal
release/transfer/retention disposition before Phase 30 starts. Writer
completion is not acceptance.

## Validation

Run the package test script; check representative positive/negative inputs;
run existing six-mode and loop checks affected by the package; run Markdown,
JSON/schema, and `git diff --check`; then record the exact commit/tree. Do not
run mutating formatters outside the owned path.

## Evidence Strategy

Use digest-only synthetic fixtures, closed finding IDs, deterministic command
receipts, and exact Git identities. High-cardinality or sensitive content stays
outside portable evidence; the test suite uses fake-safe sentinels rather than
live secrets or provider/runtime identifiers.

## Tool Readiness

Require current Node/Python/Git versions, package checker help, a clean exact
worktree, focused test smoke, no generated-output drift, and fresh PR path-set
intersection immediately before writer activation.

## Retry And Replan

One correction is allowed only for a changed failure fingerprint. Rerun the
invalidated focused test first, then the full Phase 20 ladder. Two unchanged
rejections or three total phase rejections close the route and require HITL;
contract or fence drift is replan, not implementation retry. A same-scope
correction uses the current user decision plus a fresh exact writer assignment;
it does not ask the validator to authorize mutation.

## Blocked External Policy

Preserve the candidate commit and writer checkpoint when a provider, tool, or
review prerequisite blocks progress. Record the owner, missing condition,
digest, and wake event and create no equivalent writer for unchanged evidence.

## Transition And Successor

Transition to `instruction-ingress-shadow-validation` only after one exact
candidate commit/tree, focused validation, no path-fence overlap, released
writer claim, settled Phase 20 resources, and accepted replay/validator context
capsules are bound.

## Rollback

Use `resume`, digest-bound `restore_owned_paths`, or
`fork_from_checkpoint` after a safety checkpoint. Preserve all rejected commits
and unrelated paths. Published history requires a forward correction; no
reset, clean, amend, rebase, or force push.

## Evidence

Evidence includes Phase 10 transition, assignment/authority refs, preflight,
owned-path claim, source diffs, focused test receipts, candidate commit/tree,
checkpoint, writer settlement, and transition or block.

## Outputs

Produce one provenance-aware admission candidate and synthetic regression
suite, with explicit legacy and promotion boundaries, ready for Phase 30.
