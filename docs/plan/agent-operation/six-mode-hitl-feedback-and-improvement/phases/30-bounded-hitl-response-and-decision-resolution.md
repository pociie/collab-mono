# Phase 30: Bounded HITL Response And Decision Resolution

- Phase ID: `phase-30-bounded-hitl-response-and-decision-resolution`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/six-mode-hitl-feedback-and-improvement/00-roadmap.md`
- Phase revision: `1`
- Owner: `six-mode-hitl-response-owners`
- Predecessor phase: `phase-20-question-set-privacy-and-decision-scope`
- Successor phase: `phase-40-offline-candidate-improvement-and-calibration-population`
- Canonical state ref: `.collab/memory/six-mode-hitl-feedback-and-improvement/phase-30/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `1`
- Phase rejection limit: `2`

## Purpose

Deliver one accepted private question set to the eligible user or decision
owner, preserve answer/decline/defer/correction semantics, create a sanitized
feedback projection, and resolve any material policy or replan answer through a
separate digest-bound HITL decision packet.

## Entry Gate

- Phase 20 is completed and the exact request revision is ready;
- question, baseline, purpose, impact, privacy, and decision-owner bindings are
  current;
- the delivery adapter can preserve private content and return one response ref;
- the user can decline, defer, correct, or withdraw without an inferred label;
- no unchanged request fingerprint has already been delivered or terminally
  resolved.

## Inputs And Evidence

- accepted private question set and sanitized request projection;
- response semantics and allowed answer IDs;
- privacy notice, consent, retention, correction, withdrawal, and corpus-use
  choices;
- generic HITL decision packet and work-objective change contracts;
- current baseline, target, owner, and governing-contract digests.
- routing decision, primary/impacted goals, plan-selection decision, and
  plan-readiness refs bound by Phase 10.
- exact engineering-rubric assessment revision and its
  question-to-criterion mapping;
- component target, criterion owner, evidence, counterevidence, alternatives,
  and expected decision effect bound by Phase 20.

## Owned Scope

- deliver one consolidated request through the selected private interaction
  channel;
- record delivery and user acknowledgement separately;
- classify the terminal response as answered, declined, deferred, or expired;
- project only structured selections, confidence bands, refs, and sanitized
  derived facts;
- create a separate decision packet for policy values or material replan;
- preserve correction, supersession, withdrawal, and invalidation lineage;
- emit one feedback record candidate with `authorityEffect: none`.
- bind the feedback record's `loopSelection` to the exact eligible route,
  selected operation/plan, primary goal, separate selection, and readiness.
- create a new immutable assessment revision for each applied response rather
  than mutating the Phase 10 assessment;
- invalidate dependent inference when an answer is corrected, withdrawn,
  superseded, or used outside its declared population or validity window.

## Non-Scope

- coercive re-asking, implicit behavior mining, sentiment inference, storing raw
  responses, applying feedback, changing a corpus or policy, accepting a label,
  triggering runtime work, or interpreting silence as consent;
- treating a chat response itself as durable authority.

## Allowed Task Kinds

- one `hitl_request_delivery` effect owned by the selected private channel;
- one `sanitized_response_curator` after response or terminal disposition;
- read-only privacy and decision-scope validation;
- one transition-only task after exact response/decision and settlement.

## Execution Contract

Deliver once, await one bounded terminal disposition, preserve the private
response ref, derive a sanitized projection, validate allowed selections and
consent, then create any required material decision packet. An answered result
may inform the selected goal; decline, defer, expiry, insufficient information,
or withdrawal completes with no-change or a typed blocker. Hold only the
dependent Phase 40 successor while allowing unrelated work to remain settled.

## Observation

Record request fingerprint, delivery/acknowledgement, response state/revision,
answered question IDs, closed answer IDs, confidence, abstention, decline,
defer, correction/withdrawal, privacy choices, material decision refs,
criterion result changes, evidence/counterevidence refs, structured component
and goal IDs, dependent-inference invalidation, reason for each disposition
change, validation, and limitations. Do not record bodies or identity.

## Completion Contract

- exactly one terminal response disposition is bound to the delivered request;
- selections reference known questions and allowed answers with correct
  cardinality;
- silence, decline, defer, ambiguity, and insufficient information remain
  distinct from positive or negative labels;
- consent controls retained representation and corpus reuse;
- material policy/replan answers have a fresh decision packet bound to the
  reviewed baseline and governing digests;
- feedback remains a candidate observation and grants no acceptance or runtime
  effect;
- classifications remain within the selected primary or impacted goals and the
  feedback record proves separate selection without successor activation;
- correction/withdrawal routes and invalidation conditions are preserved;
- every changed criterion is traceable to an exact structured response and
  admissible evidence; AI summaries never replace that response;
- the revised assessment preserves mandatory failures, unavailable facts, and
  conflicts without converting them into a favorable aggregate score;
- validation and all request-owned resources settle.

## Stop Conditions

Stop on delivery ambiguity, response/request mismatch, unknown answer ID,
identity or raw-content publication, absent consent, repeated request
fingerprint, coerced answer, stale material decision, or attempted automatic
application. Also stop when a response is used outside its bound criterion,
population, validity window, or consent, or when a correction fails to
invalidate dependent inference.

## HITL Conditions

This phase contains the selected HITL interaction. A second request is allowed
only for a materially changed request fingerprint or an explicit user-requested
correction. Do not redispatch an unchanged declined, deferred, expired, or
unanswered request. Escalate unresolved material decisions to the named owner,
not to another equivalent question.

## Worker Settlement

Do not transition while delivery, acknowledgement, private response,
sanitization, decision packet, correction/withdrawal, validator, or interaction
resource state is pending, unknown, or divergent.

## Validation

Run the HITL feedback checker/tests on the exact sanitized record, validate any
material decision packet, run privacy/local-locator checks, phase-plan and link
checks, `git diff --check`, and `npm run fitness`.

## Retry And Replan

Transport retry follows the private channel's bounded idempotency policy.
Semantic re-asking is prohibited for an unchanged fingerprint. A correction
creates a new response revision and supersedes, rather than mutates, the prior
projection.

## Blocked External Policy

Record unavailable user, decision owner, private channel, consent, or policy
authority with source, limitation, wake condition, and terminal disposition.
Do not infer an answer or create a synthetic human label.

## Transition And Successor

Make Phase 40 ready only when an answered and consent-compatible feedback
record and exact revised rubric assessment, or an explicit
no-change/declined/deferred outcome, is validated and settled. A material
answer also requires its separate current decision packet. No-change outcomes
bypass candidate generation and go directly to a Phase 40 no-change record for
closeout; they do not synthesize a label.

## Rollback

Invalidate future reuse of the affected response projection, preserve immutable
delivery and decision history, and honor withdrawal. Do not erase prior
evidence or reverse an external communication claim without a receipt.

## Evidence

Evidence includes request and delivery refs, response revision, sanitized
selection/feedback digest, consent and recourse, optional decision packet,
privacy validation, transition, and settlement receipts.

## Outputs

- terminal HITL response disposition and sanitized feedback record;
- optional material policy/replan decision packet;
- Phase 30 transition, no-change outcome, or typed blocker.
