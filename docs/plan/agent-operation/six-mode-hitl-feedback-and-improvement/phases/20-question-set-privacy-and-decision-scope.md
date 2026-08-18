# Phase 20: Question-Set, Privacy, And Decision-Scope Contract

- Phase ID: `phase-20-question-set-privacy-and-decision-scope`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/six-mode-hitl-feedback-and-improvement/00-roadmap.md`
- Phase revision: `2`
- Owner: `six-mode-hitl-request-contract-owners`
- Predecessor phase: `phase-10-predecessor-settlement-and-feedback-eligibility`
- Successor phase: `phase-30-bounded-hitl-response-and-decision-resolution`
- Canonical state ref: `.collab/memory/six-mode-hitl-feedback-and-improvement/phase-20/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `1`
- Phase rejection limit: `2`

## Purpose

Convert the accepted eligibility inventory into one minimal, consolidated HITL
question contract for the selected primary goal, with explicit purpose, impact
timing, opt-out, correction, privacy, answer semantics, decision scope, and stop
behavior without storing or sending question bodies.

Every question resolves one activated rubric criterion whose missing fact is
owned by the eligible human. AI may draft, cluster, and explain a question; it
may not invent a value, choose a stakeholder threshold, or ask the user to
rediscover technical or lifecycle evidence.

## Entry Gate

- Phase 10 is completed and this exact revision is ready;
- predecessor structural-case-set, limitation, eligibility, and activation
  scope-policy digests are unchanged;
- the route's primary goal, impacted goals, expected candidate surface, and
  validation families remain exact;
- every proposed question resolves to a user-owned or human-policy-owned gap;
- no technical or external-evidence gap remains in the question set;
- private interaction storage and tracked sanitized projection boundaries are
  declared;
- no equivalent request fingerprint is active or already terminal.

## Inputs And Evidence

- accepted eligibility inventory, primary/impacted goals, expected candidate
  surface, and gap ownership;
- exact rubric assessment revision, unresolved criterion IDs, primary
  component target, evidence/counterevidence, and expected decision effect;
- six-mode HITL information catalog and schema;
- prompt-design knowledge and prompt-engineering contract;
- NIST AI RMF/AI 600-1, Google PAIR feedback/control, and OpenAI evaluation
  guidance as external, non-authoritative design evidence;
- privacy, knowledge, reasoning-retention, and HITL decision contracts.

## Owned Scope

- choose no more than eight questions and prefer fewer;
- keep every question within the selected primary or impacted goal and name the
  candidate delta it could inform;
- bind information class, target, source gap, closed answer IDs, answer shape,
  unanswered disposition, decision scope, and decision owner;
- bind each question to one activated criterion and state which closed outcome
  may change for each answer, decline, defer, ambiguity, or insufficient-
  information result;
- state what is collected, why, how it may affect a future candidate, and when;
- provide decline, defer, insufficient-information, correction, withdrawal, and
  reset routes;
- bind a prompt-engineering contract if a model composes or summarizes private
  question content;
- produce a request candidate and deterministic privacy/semantics tests.

## Non-Scope

- sending the request, recording a response, implicit behavior collection,
  changing a baseline, choosing an architecture on the user's behalf, or
  touching runtime components;
- asking users to diagnose source, schema, Git, worktree, Task/Dispatch,
  lifecycle, checker, or ownership facts discoverable by technical owners.

## Allowed Task Kinds

- one `hitl_request_contract_writer`;
- read-only question-semantics, privacy, accessibility, and decision-scope
  review after candidate freeze;
- one correction for a changed question or privacy fingerprint;
- one transition-only task after validation and settlement.

## Execution Contract

Use the accepted gap inventory to select the minimum question set, bind one
prompt contract if needed, validate semantic fingerprints and privacy, freeze a
private request-body ref and sanitized tracked request projection, then obtain
independent review. No communication is sent in this phase.

## Observation

Record question count, information classes, targets, source gaps, duplicate
fingerprints, required/optional state, unanswered dispositions, material
decision scopes, prompt-contract ref/digest, privacy notice, retention/corpus
choices, opt-out/correction routes, reviewer findings, and limitations.

## Completion Contract

- every question is necessary, user-owned, bounded, understandable, and linked
  to a candidate-improvement use;
- the request explains collection, benefit, effect timing, and non-authority;
- answer IDs are closed and include abstention or decline where applicable;
- material policy or replan questions require a separate HITL decision packet;
- question/answer bodies, identity, local locators, runtime handles, prompts,
  transcripts, reasoning, credentials, and authority are absent from tracked
  artifacts;
- repeated fingerprints and question budget overflow are rejected;
- every question maps to the selected goal vocabulary and an expected candidate
  surface; technical and external facts remain outside HITL;
- every question maps to an unresolved human-owned criterion, and no question
  remains when accepted evidence already satisfies or blocks it;
- exact-candidate validation, independent review, and settlement complete.

## Stop Conditions

Stop on unnecessary or leading questions, missing owner/purpose/impact, implicit
feedback, no opt-out, unclear retention, unbounded free-text publication,
question fingerprint repetition, policy/observation scope collapse, or privacy
leak. Also stop when the criterion owner is not human, the expected decision
effect is unknown, or a comparative preference would waive a mandatory
criterion.

## HITL Conditions

Do not use HITL to approve the question contract authored in this phase.
Require a distinct owner decision for material privacy retention, a new policy
value, residual-risk acceptance, or a request to waive the question cap or a
mandatory privacy prohibition.

## Worker Settlement

Do not transition while a question contract, prompt contract, validator,
privacy review, correction, private request ref, or tracked projection remains
pending, unknown, dirty, or divergent.

## Validation

Run the HITL feedback checker/tests, prompt-engineering contract tests, privacy
and local-locator regressions, phase-plan and link checks, the scope fence,
`git diff --check`, and `npm run fitness`.

## Retry And Replan

One changed question or privacy fingerprint permits one correction. An
unchanged rejection or exhausted question budget closes the phase revision and
routes to replan rather than another equivalent request design.

## Blocked External Policy

Record unavailable privacy, accessibility, legal, domain, or decision-owner
policy with its source, limitation, owner, and wake condition. Do not invent an
answer choice or weaken the tracked-content fence.

## Transition And Successor

Make Phase 30 ready only from an accepted request contract bound to the exact
baseline, route, primary goal, eligibility inventory, and expected candidate
surface, with privacy and prompt-contract validation, independent review, and
complete settlement.

## Rollback

Invalidate the unsent request candidate and private materialization ref. Retain
the accepted eligibility inventory and rejected question fingerprints.

## Evidence

Evidence includes gap/question mapping, request and prompt-contract digests,
privacy notice/choice contract, semantic and duplicate-fingerprint tests,
review findings, candidate identity, transition, and settlement receipts.

## Outputs

- bounded sanitized HITL request contract;
- optional prompt-engineering contract binding;
- question/privacy regression evidence and Phase 20 transition or blocker.
