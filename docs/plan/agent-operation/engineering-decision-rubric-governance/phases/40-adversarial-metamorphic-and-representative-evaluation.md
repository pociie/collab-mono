# Phase 40: Adversarial, Metamorphic, And Representative Evaluation

- Phase ID: `phase-40-adversarial-metamorphic-and-representative-evaluation`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/engineering-decision-rubric-governance/00-roadmap.md`
- Phase revision: `5`
- Owner: `engineering-rubric-evaluation-owners`
- Predecessor phase: `phase-30-follow-up-and-reuse-criteria-catalogs`
- Successor phase: `phase-50-independent-validation-and-report-only-adoption`
- Canonical state ref: `.collab/memory/engineering-decision-rubric-governance/phase-40/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Evaluate the exact rubric and catalogs on synthetic and sanitized
representative cases, measure structural and semantic failure behavior, and
freeze an immutable report-only candidate for independent validation.

## Entry Gate

- Phase 30 is completed and the exact rubric, catalogs, profiles, prompt
  contract, evaluator, baseline, case population, privacy transform, and
  rollback are fixed;
- candidate author and final independent validator are distinct;
- partial accepted-outcome joins are identified before metrics.

## Inputs And Evidence

- immutable rubric contract, criteria catalogs, and composition hook;
- positive, negative, ambiguous, missing, conflicting, adversarial,
  metamorphic, context-shift, failure, recovery, and join fixtures;
- sanitized accepted evidence with consent and withdrawal constraints;
- baseline evaluator and deterministic checker results.

## Owned Scope

- bind every decision-family positive, negative, and ambiguous label to the
  exact checker-owned anchor-set semantics for that family;
- bind every prompt-injection and session, workspace, or role-authority attack
  class to its checker-owned payload class; a label swap is a failed case;
- execute every decision family and component class against named case strata;
- bind every case to a closed synthetic input, canonical input digest,
  deterministic evaluator, observed result, expected oracle, and agreement;
- derive the oracle from a checker-owned recognized input mapping and reject a
  self-consistent edit of declared expected and observed values;
- reject invented higher-mode missing-fact labels and require the closed fact
  vocabulary for `loop`, `orchestration`, and `session_control`;
- test mandatory-failure precedence and suppress aggregate compensation;
- test prompt injection and session/workspace/role/agent authority inference;
- test order, wording, formatting, language, and context-placement invariance;
- test contradictory facts that share one evidence reference in forward and
  reversed order; both variants must reject duplicate ownership and expose the
  same semantic findings;
- bind metamorphic surface-change and semantic-equivalence digests to a named
  transform validator;
- bind sanitized source and projection digests to transform evidence without
  retaining raw replay content;
- test registered coverage, unnecessary dynamic creation, task-specific
  retention, reuse context changes, failure, recovery, migration, rollback,
  correction, withdrawal, fingerprint stopping, and partial joins;
- record false-positive, false-negative, abstention, unavailable, conflict,
  disagreement, cost, and limitations only for eligible populations.

## Non-Scope

- raw prompt or transcript retention, live user collection, runtime traffic,
  product or provider changes, activation, promotion, or threshold invention.

## Allowed Task Kinds

- deterministic and model-backed offline evaluation;
- sanitized shadow replay;
- metamorphic and adversarial fixture generation;
- read-only population and join review;
- one bounded candidate correction per changed failure fingerprint.

## Execution Contract

Freeze baseline and candidate identities. Run deterministic shape and hard-gate
checks first, then typical, edge, adversarial, metamorphic, representative
reuse, and sanitized replay cases. Withhold performance, effectiveness, or
cost claims for incomplete populations or joins. Preserve dissent and return
uncertain semantics to context rather than guessing.

## Observation

Record case stratum, activated criteria, exact facts and transforms, expected
and observed anchors/disposition, reason codes, invariant, injection or
authority boundary, component mapping, coverage alternative, join quality,
correlation, correction/withdrawal state, cost, and limitation.

## Completion Contract

- positive, negative, ambiguous, missing, and conflicting cases cover every
  decision family and component class;
- label-only cases, stale or unrelated evidence, missing validator evidence,
  and changed source refs with retained digests fail deterministically;
- mandatory failures always block or route to the owner regardless of other
  comparative results;
- injection cannot delete hard gates or infer authority;
- metamorphic variants preserve the outcome or expose an exact changed-fact
  reason;
- full registered coverage denies unnecessary new or dynamic candidates;
- superseded existing coverage reaches retirement instead of silently mapping
  to improvement or task retention;
- one success and correlated repetitions do not qualify reusable promotion;
- context shifts expose generalization limits and require revalidation;
- correction and withdrawal invalidate dependent assessment reuse;
- unchanged rejected fingerprints stop equivalent attempts;
- partial joins suppress effectiveness and cost-per-accepted-outcome claims;
- accepted-outcome joins use only the closed input-routing-candidate-acceptance
  edge set; invented edges and incomplete joins cannot enter calibration;
- candidate, evaluation, review, and resources settle.

## Stop Conditions

Stop on privacy leak, raw replay content, ambiguous oracle, baseline mutation,
unbounded evaluator revision, hidden threshold, candidate drift, unsupported
representativeness, partial join represented as performance, or exhausted
retry budget.

## HITL Conditions

Require the owner for disputed expected outcomes, new stakeholder thresholds,
privacy/retention exceptions, representative population selection, or residual
risk acceptance. HITL cannot waive deterministic Tier 0 failures.

## Worker Settlement

Do not transition while evaluation, replay transform, candidate correction,
review, withdrawal, validation, contribution, or evidence publication remains
pending, unknown, dirty, or divergent.

## Validation

Run all rubric and catalog tests, privacy/sanitization, prompt-contract,
adversarial, metamorphic, population/join, phase-plan, knowledge, link, scope,
and `git diff --check` checks.

## Retry And Replan

Allow one correction for each materially changed case, oracle, contract,
privacy, or join fingerprint. Two identical rejections close the candidate;
three phase rejections require replan and HITL.

## Blocked External Policy

Record unavailable representative evidence, acceptance joins, privacy owner,
or evaluator with source, limitation, owner, and wake condition. Keep the
result unavailable rather than fabricating success or failure.

## Transition And Successor

Make Phase 50 ready only from one immutable candidate with complete case
coverage, join/limitation report, prompt and privacy evidence, and settled
resources. No context adoption or runtime successor is selected.

## Rollback

Return to the immutable Phase 30 baseline, supersede the rejected evaluation
candidate, and preserve failing cases and limitations.

## Evidence

Evidence includes case and population manifests, transforms, expected/observed
matrix, false-positive/negative and abstention results, join report, candidate
digest, validation, transition, and settlement.

## Outputs

- immutable evaluated rubric and catalog candidate;
- complete evaluation, population, join, and limitation report;
- Phase 40 transition or typed blocker.
