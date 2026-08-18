# Phase 50: Independent Validation And Successor Disposition

- Phase ID: `phase-50-independent-validation-and-successor-disposition`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/six-mode-hitl-feedback-and-improvement/00-roadmap.md`
- Phase revision: `1`
- Owner: `six-mode-feedback-acceptance-handoff-owners`
- Predecessor phase: `phase-40-offline-candidate-improvement-and-calibration-population`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/six-mode-hitl-feedback-and-improvement/phase-50/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Independently validate the exact feedback-derived offline candidate, synthesize
all findings, decide accept/reject/defer/block through the owning authority,
settle resources, and complete the selected follow-up plan without runtime integration,
calibration, promotion, or hold release. Classify whether the observed work
supports no reusable change, reuse of this operation, a bounded operation
improvement candidate, task-specific retention, or a separately selected
future plan.

## Entry Gate

- Phase 40 is completed and this exact revision is ready;
- the candidate, feedback mapping, population, join report, validation criteria,
  reviewer eligibility, acceptance owner, rollback, and scope fence are fixed;
- the user response is not withdrawn or superseded by a newer revision;
- all material decision packets remain fresh;
- the exact candidate-validation and component-reuse rubric refs and digests
  remain current;
- no candidate author is assigned final independent validation or acceptance.

## Inputs And Evidence

- immutable baseline and feedback-derived candidate;
- question, response, feedback, privacy, decision, and withdrawal lineage;
- all seven evaluation-family reports and deterministic test receipts;
- routing-semantics, architecture, authority/privacy, population/join, and
  prompt-contract review rubrics;
- component responsibility, reuse disposition, generalizability,
  failure/recovery, migration/rollback, version, owner, and retirement evidence;
- worktree, contribution, delivery, transition, and settlement evidence.

## Owned Scope

- freeze one exact candidate commit/tree/digest and dirty manifest;
- run the complete focused and repository validation ladder;
- perform independent read-only review with explicit correlation limitations;
- synthesize accepted, rejected, deferred, unresolved, and dissenting findings;
- obtain one owner disposition for the exact candidate;
- publish a non-runtime handoff, limitations, invalidation conditions, and
  future wake conditions;
- decide candidate acceptance, component-reuse disposition, and promotion
  eligibility as three separate records;
- run the composition-improvement review and record one closed
  `nextLoopDisposition` without activating it;
- complete or block the plan through a digest-bound transition.

## Non-Scope

- candidate repair by validators, self-acceptance, runtime source or component
  changes, live calibration, telemetry production, model/provider changes,
  runtime hold release, control promotion, deployment, merge, push, PR, or
  external publication authority.

## Allowed Task Kinds

- deterministic validation against one immutable candidate;
- read-only `routing_semantics_reviewer`, `architecture_reviewer`,
  `privacy_authority_reviewer`, and `population_join_reviewer` only when
  independent capability and output contracts are verified;
- one lossless `finding_synthesis` owner;
- one correction per changed finding fingerprint returned to the candidate
  owner;
- one transition-only task after acceptance and settlement.

## Execution Contract

Use `generator_validator` with an immutable candidate and the exact
candidate-validation and component-reuse rubrics. Select review-only
`fan_out_fan_in` only if four distinct lenses, shared input, correlation record,
aggregation owner, output contracts, and settlement are available. Otherwise
keep the candidate validated-but-unaccepted with a typed independence blocker.
Validators return corrections to the candidate owner.

## Observation

Record candidate identity, validator and reviewer eligibility, source/framing
correlation, rubric and negative coverage, finding dispositions, dissent,
feedback withdrawal/supersession, material decision freshness, population/join
quality, limitations, owner disposition, rollback, handoff, and settlement.

## Completion Contract

- one exact candidate passes the required deterministic validation ladder;
- every required review output is present or a typed blocker prevents
  acceptance;
- all findings and dissent are losslessly classified;
- user feedback remains evidence and does not self-authorize the disposition;
- accepted-outcome metrics exist only for exact eligible populations;
- no sensitive content, denied path, runtime claim, authority widening, or
  in-place baseline mutation exists;
- the final record preserves runtime holds and explicitly denies runtime
  integration, calibration, route change, and successor activation;
- `nextLoopDisposition` is one of `none`, `reuse_existing_loop`,
  `compose_existing`, `improve_existing_component`,
  `report_only_component_candidate`, `retain_task_specific`,
  `retire_or_supersede_candidate`, or `new_separate_plan_required`, with
  evidence and an owner when non-`none`;
- candidate acceptance, execution counts, reviewer agreement, or aggregate
  rubric values do not grant component promotion or successor activation;
- all plan-owned resources settle and no phase remains selected.

## Stop Conditions

Stop on candidate drift, reviewer/author/acceptance aliasing, missing output,
stale material decision, withdrawn feedback reuse, unresolved material
finding, partial join represented as performance, privacy leak, denied path,
runtime claim, rubric/profile drift, a masked mandatory failure,
responsibility-class mismatch, missing generalizability or validation-parity
evidence, candidate acceptance represented as promotion, dirty ownership,
lifecycle divergence, or exhausted retries.

## HITL Conditions

Require the named owner for residual-risk acceptance, disputed policy meaning,
feedback withdrawal conflict, independence waiver, compatibility exception,
public/external delivery, any runtime follow-up, or treating a population as
eligible despite unresolved material limitations. A decision cannot waive Tier
0 privacy, authority, or evidence-integrity violations.

## Worker Settlement

No terminal transition occurs while a validator, reviewer, correction,
candidate, contribution, terminal, decision, delivery, external effect,
withdrawal, or settlement projection is live, pending, unknown, or divergent.

## Validation

Run all Phase 40 validations plus the complete HITL feedback, offline routing,
agent-review, prompt, observability, loop/package/link, phase-plan, privacy, and
scope checks; run `git diff --check` and `npm run fitness` on one exact
candidate.

## Retry And Replan

Allow one correction for a changed finding or validation fingerprint. Two
identical rejections close correction; three phase rejections require replan
and HITL. An unavailable independent reviewer is a blocker, not permission for
self-review.

## Blocked External Policy

Record missing reviewer capability, acceptance owner, delivery authority,
population evidence, provider state, or settlement evidence with source,
limitation, owner, and wake condition. No unavailable fact becomes success or
failure.

## Transition And Successor

This phase has no automatic successor. Complete the roadmap only from a
digest-bound disposition with `authorityEffect: none`, runtime integration and
calibration unauthorized, effective route unchanged, runtime holds preserved,
successor activation `none`, and a composition-improvement result. An eligible
reusable improvement is only a report-only candidate for the owning review
flow; it is not activated here. Any later component promotion, runtime,
external, or new-plan work requires separate selection, readiness, and owning
authority.

## Rollback

Return to the last accepted predecessor, preserve feedback, review, validation,
and rejection evidence, supersede the rejected candidate, and honor response
withdrawal. Do not rewrite immutable history or alter runtime holds.

## Evidence

Evidence includes candidate commit/tree/digest, complete validation, reviewer
packets, correlation and fan-in, finding dispositions, owner decision, feedback
lineage, population/join report, limitations, handoff, final transition, and
per-resource settlement.

## Outputs

- accepted, rejected, deferred, or typed-blocked feedback-derived candidate;
- independent review synthesis and residual limitations;
- composition-improvement and next-loop disposition;
- non-runtime handoff and completed-plan transition with no automatic
  successor.
