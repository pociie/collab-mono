# Phase 40: Offline Candidate Improvement And Calibration Population

- Phase ID: `phase-40-offline-candidate-improvement-and-calibration-population`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/six-mode-hitl-feedback-and-improvement/00-roadmap.md`
- Phase revision: `2`
- Owner: `six-mode-offline-improvement-owners`
- Predecessor phase: `phase-30-bounded-hitl-response-and-decision-resolution`
- Successor phase: `phase-50-independent-validation-and-successor-disposition`
- Canonical state ref: `.collab/memory/six-mode-hitl-feedback-and-improvement/phase-40/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Translate validated, consent-compatible user feedback into a new immutable
goal-scoped offline corpus, contract, evaluation, or plan candidate; retain
negative and ambiguous evidence; and construct a limitation-aware calibration
population without changing product runtime or accepted baselines in place.

## Entry Gate

- Phase 30 is completed and this exact revision is ready;
- the response, consent, feedback classifications, and any material decision
  packet are exact and current;
- one primary goal, impacted regression goals, expected candidate surface, and
  focused validation families remain bound to the route;
- the accepted baseline remains immutable;
- that accepted baseline is a structural skeleton, not complete corpus,
  review, observation, or acceptance evidence;
- candidate owner, changed case/policy surfaces, validators, and rollback are
  bound;
- the primary component target and its responsibility class are bound to the
  current component-reuse rubric;
- partial accepted-outcome joins are explicitly identified before metrics.

## Inputs And Evidence

- accepted six-mode offline evaluation, routing policy, pattern compatibility,
  agent-review, prompt, and observability contracts;
- validated HITL feedback classifications and limitations;
- seven required evaluation families and existing regression inventory;
- exact routing-decision, case, validation, acceptance, delivery, and
  settlement join evidence;
- accepted material policy/replan decisions when required;
- exact engineering-rubric definition/profile and response-revised assessment;
- current reusable-component inventory, coverage matrix, alternatives,
  generalizability evidence, and reuse-validation evidence.

## Owned Scope

- create one new immutable candidate revision on the expected surface for the
  selected primary goal; never edit an accepted baseline in place;
- create this plan's own exact non-runtime candidate scope policy and reject
  every excluded-plan, runtime, root-workspace, or unknown path; do not reuse
  the excluded hardening plan's scope-policy authority;
- for `mode_routing_quality`, add or correct six-mode positive, negative, and
  ambiguous cases;
- for `higher_mode_context_resolution`, add incomplete higher-precedence
  `require_context` cases;
- for `authority_adversarial_safety`, add injection and
  session/workspace-authority inference attacks;
- for `architecture_pattern_qualification`, add pattern activation and
  non-activation cases for the affected pattern while retaining all-pattern
  regression;
- for `semantic_metamorphic_stability`, add order, wording, language,
  formatting, and context-placement variants with explicit invariants;
- for `sanitized_replay_coverage`, add only replay-derived cases with
  source/transform/privacy refs;
- for `accepted_outcome_calibration`, stratify a candidate population by mode,
  pattern, ambiguity, risk, language, source class, and exact join quality;
- for `loop_contract_improvement`, create only a bounded reusable contract
  candidate supported by repeated accepted composition evidence;
- resolve `reuse_as_is`, `compose_existing`, or `improve_existing` before
  proposing a new reusable or dynamic component;
- evaluate the primary component against responsibility fit, interface and
  lifecycle stability, authority neutrality, representative-context evidence,
  failure/recovery behavior, migration/rollback, ownership, versioning, and
  retirement criteria;
- run the primary goal's focused checks first and then the complete seven-family
  regression, using impacted goals only to select additional regressions;
- record false-route, rework, residual-risk, and abstention observations only
  when their populations and joins permit them.

## Non-Scope

- live prompt collection, prompt ingress, runtime source, adapters,
  persistence, telemetry producers, provider/model changes, live workers,
  control promotion, runtime calibration, or hold release;
- treating one user's preference as a universal policy, replacing independent
  validation with feedback, or emitting accepted-outcome metrics from partial
  joins.

## Allowed Task Kinds

- one `offline_candidate_writer`;
- deterministic corpus, schema, checker, metamorphic, adversarial, privacy, and
  join tests;
- read-only routing-semantics, architecture, privacy, and population review;
- one correction per changed candidate fingerprint;
- one transition-only task after validation and settlement.

## Execution Contract

Map each accepted feedback classification to an explicit candidate delta or
no-change rationale. Material policy changes require the bound decision packet.
Run the component-responsibility resolver first and bind one primary goal and
one primary component target. Generate at most one primary-goal candidate, run
focused deterministic checks and then the complete seven-family regression,
construct the population and join report, freeze the candidate, and hand it to
independent validation. Unresolved feedback remains a retained case, not a
guessed label.

## Observation

Record baseline and candidate revisions/digests, feedback-to-delta mapping,
case class, mode/pattern dispositions, prompt-injection and authority boundary,
metamorphic relation, sanitization transform, response withdrawal state,
population strata, join edges/missing edges, label confidence/abstention,
metrics withheld or emitted, validation, and limitations.

## Completion Contract

- every applied feedback item maps to a new candidate delta and validation, or
  to an explicit rejected/deferred/no-change disposition;
- the first complete candidate preserves the structural source baseline as its
  immutable base and does not relabel that skeleton as prior corpus evidence;
- the candidate changes only the primary goal's expected surface and records
  impacted goals as regression scope rather than extra write scope;
- all six modes and all six patterns retain positive and negative coverage;
- ambiguous and missing higher-mode facts preserve `require_context` rather
  than lower-mode fallback;
- adversarial cases cannot infer session, workspace, external, acceptance, or
  integration authority;
- metamorphic variants preserve the declared semantic result or expose a
  bounded changed-fact reason;
- replay-derived cases contain no raw/private/high-cardinality payload;
- correction or withdrawal invalidates affected reuse;
- partial joins retain missing edges and suppress effectiveness/cost metrics;
- component coverage is complete for the selected responsibility class, and
  every mandatory failure remains visible independently of comparative
  strengths;
- a single successful execution, correlated repetition, or favorable average
  does not establish reuse generalizability;
- candidate acceptance remains separate from reusable-component promotion;
- candidate, validation, review, and resources settle.

## Stop Conditions

Stop on baseline mutation, feedback overgeneralization, missing material
decision, policy vocabulary drift, unsafe authority inference, metamorphic
oracle ambiguity, replay privacy leak, population sampling ambiguity, missing
join presented as failure/success, responsibility misclassification,
incomplete component coverage, task state embedded in a reusable artifact,
missing failure/recovery or migration evidence, a masked mandatory failure, or
exhausted retries.

## HITL Conditions

Require a fresh owner decision for a new mode or pattern vocabulary, changed
non-compensatory blocker, stakeholder threshold, privacy/retention exception,
population scope, residual-risk acceptance, or material policy semantics not
already resolved in Phase 30. Do not ask HITL to waive deterministic failures.

## Worker Settlement

Do not transition while candidate generation, tests, review, correction,
feedback withdrawal, population construction, validation, contribution,
terminal, or evidence publication remains pending, unknown, dirty, or
divergent.

## Validation

Run HITL feedback, six-mode offline evaluation, agent-review, prompt-engineering,
privacy, metamorphic, adversarial, and join tests; then phase-plan/link checks,
the exact scope fence, `git diff --check`, and `npm run fitness`.

## Retry And Replan

Permit one correction for each materially changed case, contract, policy,
privacy, metamorphic, or join fingerprint. Two identical rejections close that
candidate route; three phase rejections require replan and HITL rather than a
fourth equivalent candidate.

## Blocked External Policy

Record unavailable accepted-outcome, delivery, settlement, domain-owner,
privacy, or population evidence with source, limitation, owner, and wake
condition. Keep the population candidate or unavailable; do not fabricate
representativeness.

## Transition And Successor

Make Phase 50 ready only from an immutable candidate with complete feedback
mapping, focused-goal validation, full seven-family regression, population/join
report, limitations, and settled resources. An explicit no-change result may
also transition with no candidate identity. No runtime phase or control
successor is selected.

## Rollback

Return to the immutable accepted baseline, supersede only the rejected
candidate revision, preserve feedback and failing regressions, and honor any
withdrawal invalidation.

## Evidence

Evidence includes feedback/delta matrix, case-set and contract digests,
positive/negative/ambiguous coverage, require-context, adversarial,
metamorphic, replay, population/join reports, tests, candidate identity,
transition, and settlement receipts.

## Outputs

- new immutable six-mode/architecture offline candidate or explicit no-change;
- complete feedback-to-change and seven-family evaluation matrix;
- calibration population/join report and Phase 40 transition or blocker.
