# Phase 50: Non-Runtime Acceptance And Handoff

- Phase ID: `phase-50-non-runtime-acceptance-and-handoff`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening/00-roadmap.md`
- Phase revision: `1`
- Owner: `non-runtime-acceptance-and-handoff-owners`
- Predecessor phase: `phase-40-observability-and-governance-readiness`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/six-mode-non-runtime-readiness-and-review-hardening/phase-50/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Validate and independently review the complete non-runtime candidate, settle all
resources, record a bounded handoff, and complete this roadmap without releasing
or activating any runtime phase.

## Entry Gate

- Phase 40 is completed and this exact revision is ready;
- all predecessor candidates and transitions are immutable and accepted;
- final reviewer eligibility, acceptance owner, integration disposition,
  validation ladder, rollback, and settlement boundaries are fixed;
- runtime holds, denied paths, and `authorityEffect: none` remain unchanged.

## Inputs And Evidence

- accepted Phase 10 scope fence, Phase 20 corpus, Phase 30 review coverage, and
  Phase 40 observation/governance candidate;
- exact plan/phase/package/policy/schema/checker/fixture digests;
- source-evidence, architecture, authority/lifecycle, metric/privacy review
  rubrics;
- worktree, contribution, validation, and settlement evidence.

## Owned Scope

- freeze one final candidate commit/tree and dirty digest;
- run the complete focused and repository validation ladder;
- obtain distinct review findings and one lossless synthesis;
- record accepted, rejected, deferred, and unresolved findings;
- publish a non-runtime handoff with limitations and future wake conditions;
- complete the supplemental roadmap only through a digest-bound transition.

## Non-Scope

- product/runtime integration, prompt ingress, live pilot, runtime calibration,
  provider/model work, effect enforcement, hold release, runtime successor
  activation, merge, push, PR, deployment, or production adoption.

## Allowed Task Kinds

- read-only `source_evidence_reviewer`, `architecture_reviewer`,
  `authority_lifecycle_reviewer`, and `metric_privacy_reviewer` tasks against
  one immutable candidate when an independently eligible execution surface is
  available;
- one `fan_in_synthesis` recommendation-only task;
- one bounded correction per changed finding fingerprint;
- one transition-only task after validation and settlement.

## Execution Contract

Use a report-only fan-out/fan-in review only when independence, capability,
assignment, output, correlation, and settlement evidence are available.
Otherwise keep the candidate validated-but-unaccepted and record the missing
independence evidence. Acceptance and integration owners remain separate.

## Observation

Record reviewer eligibility, candidate binding, finding disposition, dissent,
correlation, validation, correction, acceptance, integration disposition,
handoff, worktree/terminal settlement, and runtime-hold continuity.

## Completion Contract

- the complete path fence and validation ladder pass on one exact candidate;
- all required review lenses materialize or a typed blocker prevents acceptance;
- every finding is accepted, rejected, deferred, or unresolved in one synthesis;
- no runtime path/effect, sensitive content, or unsupported runtime claim exists;
- the final disposition explicitly keeps runtime integration/calibration
  unauthorized and successor activation at `none`;
- all plan-owned resources settle and no phase remains selected;
- the roadmap completion transition is accepted.

## Stop Conditions

Stop on candidate drift, reviewer/owner aliasing, missing review output,
unresolved material finding, denied path, runtime claim, validation failure,
dirty ownership, lifecycle divergence, or exhausted retry limits.

## HITL Conditions

Require HITL for residual-risk acceptance, independence waiver, runtime hold
release, public/external delivery, compatibility exception, destructive
recovery, or a request to treat offline evidence as runtime calibration.

## Worker Settlement

No terminal transition occurs while a review, correction, validator, terminal,
contribution, delivery, external effect, or settlement projection is live,
pending, unknown, or divergent.

## Validation

Run every predecessor phase validation command, the candidate path fence,
agent-review, prompt, observability, loop/package/skill/link and plan checks,
`git diff --check`, `npm run typecheck` when the checker blast radius requires
it, and `npm run fitness`.

## Retry And Replan

Allow one correction per changed finding or validation fingerprint. Two
identical rejections close correction; three phase rejections require replan and
HITL. An unavailable independent validator remains a blocker rather than a
self-acceptance route.

## Blocked External Policy

Record missing independent reviewer, delivery authority, provider capability,
or target evidence with exact source/digest, owner, limitation, and wake
condition. External delivery is a separate future decision.

## Transition And Successor

This final phase has no successor. Complete the roadmap only from a digest-bound
record with `runtimeIntegrationAuthorized: false`,
`runtimeCalibrationAuthorized: false`, `effectiveRouteChanged: false`,
`authorityEffect: none`, and `successorActivation: none`.

## Rollback

Return to the last accepted predecessor phase, preserve truthful review and
validation evidence, and supersede the rejected final candidate. Never alter the
held runtime roadmaps as rollback.

## Evidence

Evidence includes the complete digest manifest, candidate commit/tree, path
fence, validation results, reviewer packets and fan-in, finding dispositions,
limitations, handoff, final transition, and per-resource settlement.

## Outputs

- accepted or typed-blocked non-runtime candidate;
- independent multi-lens review synthesis and residual limitations;
- non-runtime implementation handoff with runtime wake conditions;
- completed roadmap transition with no runtime successor activation.
