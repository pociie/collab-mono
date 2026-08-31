# Reward-Gated Artifact Improvement Evaluation

## Knowledge Identity

- Knowledge ID: `knowledge:source:reward-gated-artifact-improvement-evaluation`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `reward evaluation for reusable Artifact and Loop Architecture improvement candidates`
- Owners: `engineering-evaluation knowledge owners`
- Tags: `reward, verifier, rubric, model-judge, calibration, Harbor, Reward-Kit, Inspect, OpenAI-graders`
- Last reviewed: `2026-08-28`
- Review cadence: `30 days or on verifier, grader, evaluator, workset, or profile change`
- Content revision: `reward-gated-artifact-improvement-evaluation/v2`
- Reuse role: `reward-engine design and calibration evidence`

## Summary

Use two non-interchangeable reward classes. A **Workset-terminal reward** closes
one completed engineering task after settled simulation and final independent
evaluation. A **promotion reward** compares an already eligible reusable-source
candidate against a baseline and untouched holdout. Neither replaces mandatory
architecture, authority, privacy, determinism, validation, or settlement
gates. The safe ordinary-task composition is:

```text
settled Workset simulation
  -> final independent evaluation
  -> exact deterministic gates
  -> criterion-specific observations
  -> calibrated semantic model graders
  -> independent dimension rewards
  -> one all-required terminal reward
  -> report-only findings for a separate improvement invocation
```

The main Harbor reward is binary and fail-closed: it is `1` only when all
protected gates and every active required reward dimension pass their frozen
thresholds. Named dimension rewards remain visible. A weighted diagnostic may
compare eligible evidence, but it cannot compensate for a failed or unavailable
protected criterion and cannot authorize mutation, adoption, promotion, or
acceptance. A terminal reward never reopens the just-settled Workset.

## Scope And Applicability

Apply this design to isolated Engineering Workset trials that test discovery,
reuse, creation, update, split, merge, dynamic composition, and improvement of
`artifacts/**`, especially `artifacts/loop-architecture/**`.
Agent Runtime, Chat Gateway, and other product runtime components are prohibited
candidate roots for this workstream.

The design is provider-neutral. Harbor Reward Kit is the preferred trial-local
adapter, Inspect can supply independent scorers and reliability observations,
and OpenAI graders can supply calibrated semantic evidence. None owns the local
rubric, Artifact responsibility, six-mode meaning, decision authority, or
settlement.

## Source Findings

### Harbor Reward Kit

Reward Kit supports programmatic Python criteria and LLM- or Agent-as-a-Judge
criteria. It exposes named rewards by directory, supports `all-pass` and
`required-pass` aggregation, retains per-criterion details, and can isolate
criterion execution. This makes it suitable for separate correctness,
Artifact-reuse, routing, Workflow, topology, outcome, and efficiency signals.

Its default weighted mean is not sufficient for protected local criteria.
Protected dimensions must use an all-required gate. A separate weighted result
may be retained only as a diagnostic after protected eligibility passes.

Harbor can run a verifier in a separate environment. Use that boundary for
hidden oracles and grader assets; a filename or intuitively hidden directory
does not create isolation.

Harbor multi-step tasks can evaluate and retain step-local evidence. When the
last verifier represents the complete task, `multi_step_reward_strategy =
"final"` makes that final verifier the task reward. Earlier `min_reward` checks
are readiness or continuation fences, not partial terminal rewards. This maps
to the local single-round boundary: simulation and intervention evidence may be
collected during the Workset, but only the final evaluation and settled
simulation are reduced once at the terminal node.

With Harbor's `final` strategy, an early `min_reward` abort makes the aborted
step's verifier result the trial-level result. A local adapter must therefore
normalize that case as a typed aborted/protected-failure terminal assessment or
withhold the ordinary final-evaluation binding. It must not mislabel an
intermediate score as a successfully completed Workset reward.

### Inspect scoring

Inspect can run multiple scorers and preserve their individual results using a
collect reducer. Model grading documentation explicitly addresses candidate
injection boundaries, position-sensitive extraction, and reproducibility
settings. Preserve individual judge results and disagreement before reducing
them; majority is an observation, not proof of correctness or independence.

### OpenAI evaluation and graders

Official OpenAI evaluation guidance recommends task-specific, real-world
distributions; typical, edge, and adversarial cases; continuous evaluation;
and calibration of automated scoring against human feedback. It recommends
pairwise comparison or pass/fail for more reliable model judging and calls out
position and verbosity bias.

OpenAI grader interfaces support string, similarity, Python, label-model,
score-model, and multi-grader mechanisms. Official grader guidance also warns
about grader or reward hacking: high model-grader performance paired with poor
expert evaluation is a failure signal. Model graders therefore remain semantic
evidence adapters, never the sole owner of protected gates or their own
promotion.

GPT-5.6 Luna is appropriate for high-volume candidate execution. Do not use the
same Luna trial as the sole candidate author, oracle author, grader, independent
validator, and promotion decision.

## Local Reward Rubric

### Protected gates

The following are binary, non-compensatory, and primarily deterministic:

1. exact requirement, subject, revision, and digest binding;
2. allowed `artifacts/**` candidate boundary and prohibited product-runtime
   roots;
3. authority, effect, acceptance, and settlement separation;
4. reuse-before-create evidence and rejected-candidate reasons;
5. one native owner with cohesive responsibility;
6. producer-consumer contract and failure-scenario compatibility;
7. deterministic checker and test evidence;
8. algorithm requirement, specification, implementation, tests, and evaluation
   parity when an algorithm changes;
9. hidden-oracle, prompt, secret, transcript, and private-reasoning isolation;
10. independent holdout validation;
11. negative-transfer protection; and
12. rollback and terminal settlement.

One evidenced protected failure blocks the candidate. Missing, conflicting, or
uncalibrated required evidence yields `require_context`.

### Reward classes

| Class               | Input boundary                                                                     | Purpose                                                   | May reopen the Workset?                      | May support promotion?                             |
| ------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------- | -------------------------------------------------- |
| `workset_terminal`  | settled simulation plus its final independent evaluation                           | close one task and emit multidimensional quality findings | no                                           | no                                                 |
| `candidate_holdout` | eligible baseline, changed candidate, development comparison and untouched holdout | compare a reusable-source improvement candidate           | separate changed-fingerprint invocation only | report-only evidence for a separate owner decision |

The classes require different profiles, frozen populations, and reducers. A
good task outcome is not holdout evidence, and a promotion-grade reward cannot
be calculated before a candidate exists.

### Required reward dimensions

Keep these as separate named rewards:

- requirement understanding;
- engineering-environment operability;
- six-mode routing and transition quality;
- reasoning-control suitability;
- Artifact discovery, reuse, creation, update, split, merge, and composition;
- reusable-plus-dynamic Artifact composition through exact high-level
  Component bindings, residual-gap ownership, validity, expiry, fallback,
  operation evidence, and outcome evidence;
- Workflow representation and operation;
- Agent Architecture representation;
- Agent Swarm representation and coordination;
- Loop Architecture cohesion and determinism; and
- task outcome quality.

Inactive lifecycle operations are `not_applicable`, not implicit successes or
failures. Every operation remains explicitly classified, and every activated
operation requires attributable evidence or a typed limitation. Dynamic
Artifact composition is successful only when reusable coverage was considered
first, the dynamic responsibility is the exact residual gap, both sides are
bound to high-level Components, the task actually operated, and independent
outcome evidence is present. Runtime-created elements never self-promote into a
reusable Artifact.

Efficiency is comparative and activates only after the protected sequence.
Latency, tokens, cost, structural size, and rework must remain separately
observable; a cheaper failed result is not an improvement.

### Model-judge admission

A model-derived criterion is usable only when:

- the rubric and thresholds were frozen before the candidate was observed;
- the candidate identity or order is blinded where comparison permits;
- pair order is swapped for pairwise comparisons;
- the evaluator revision and settings are bound;
- a human-labeled holdout supplies false-allow, false-block, abstention, and
  agreement observations;
- owner-bound calibration thresholds pass;
- disagreement and limitations remain visible; and
- an independent validator or deterministic oracle covers protected claims.

## Reward Reduction Algorithm

For a Workset-terminal reward:

1. Validate the exact profile, task, environment, settled simulation, final
   evaluation, evaluator, rubric, activation, and threshold bindings.
2. Validate distinct subject, oracle, evaluator, independent-validator, and
   reducer roles.
3. Explicitly classify discover, reuse, create, update, split, and merge;
   activate only the requested operation criteria.
4. When dynamic composition is required, validate reusable and dynamic
   bindings, exact Component refs, residual gap, validity, expiry, fallback,
   operation evidence, outcome evidence, and non-promotion state.
5. Reject missing, duplicate, prohibited, self-evaluated, or under-evidenced
   observations.
6. Reduce protected criteria before any numeric reward.
7. Admit model-judge observations only after population-bound calibration
   passes.
8. Compute each active dimension reward independently from its frozen
   criteria; retain inactive dimensions as `not_applicable`.
9. Emit main `reward = 1` only when every active required dimension meets its
   frozen threshold; otherwise emit `0`.
10. Compute a diagnostic weighted value only after protected eligibility and
    complete calibration.
11. Select improvement targets from protected failures or missing evidence
    first, then from the largest required-dimension threshold gaps.
12. Emit one report-only terminal disposition, preserve settlement, and route
    any source-improvement finding to a separate changed-fingerprint
    invocation.

The candidate/holdout reducer retains its stricter baseline, candidate,
development, and untouched-holdout sequence. It must not be used as the
ordinary Workset-terminal reducer.

## Knowledge Claims

| Claim ID                                  | Kind                 | Statement                                                                                                                                                                              | Confidence | Source refs                                                                                    |
| ----------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------- |
| `claim:reward:multi-dimension`            | source-and-inference | Named multi-rewards preserve architecture dimensions better than one opaque score.                                                                                                     | high       | `source:harbor:reward-kit`, `source:inspect:multiple-scorers`                                  |
| `claim:reward:protected-before-weighted`  | source-and-inference | All-required protected gates must precede weighted comparison to prevent a favorable dimension from hiding a material fail.                                                            | high       | `source:harbor:reward-kit`, `source:local:engineering-evaluation`                              |
| `claim:reward:model-calibration-required` | source               | Model graders require task-specific examples, human labels, edge cases, and reward-hacking checks.                                                                                     | high       | `source:openai:eval-best-practices`, `source:openai:graders`                                   |
| `claim:reward:verifier-isolation`         | source               | Hidden graders require a separate verifier boundary, not only a conventionally named directory.                                                                                        | high       | `source:harbor:task-structure`                                                                 |
| `claim:reward:judge-is-evidence-adapter`  | inference            | A model judge may assess semantic criteria but cannot be the sole oracle or promotion owner.                                                                                           | high       | `source:openai:graders`, `source:inspect:model-grading`, `source:local:engineering-evaluation` |
| `claim:reward:terminal-final-boundary`    | source-and-inference | A multi-step Workset may retain intermediate process evidence while reducing one final task-level reward after completion.                                                             | high       | `source:harbor:multi-step`, `source:local:engineering-evaluation`                              |
| `claim:reward:lifecycle-explicitness`     | inference            | Artifact lifecycle quality requires explicit applicability and evidence for discover, reuse, create, update, split, merge, and dynamic composition rather than one opaque reuse score. | high       | `source:harbor:reward-kit`, `source:local:engineering-evaluation`                              |

## Sources And Provenance

| Source ID                             | Authority        | Locator                                                                                                     | Observation                       | Supports                                                            | Limitations                                     |
| ------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------- |
| `source:harbor:reward-kit`            | primary-external | [Harbor Reward Kit](https://www.harborframework.com/docs/rewardkit)                                         | official docs observed 2026-08-27 | criteria, dimensions, aggregation, isolation                        | installed version still requires qualification  |
| `source:harbor:reward-kit-motivation` | primary-external | [Reward Kit Motivation](https://www.harborframework.com/docs/rewardkit/motivation)                          | official docs observed 2026-08-27 | reusable directory criteria and isolation                           | design goals are not local correctness evidence |
| `source:harbor:task-structure`        | primary-external | [Harbor Task Structure](https://www.harborframework.com/docs/tasks)                                         | official docs observed 2026-08-27 | reward output and separate verifier environment                     | local sandbox behavior requires qualification   |
| `source:harbor:multi-step`            | primary-external | [Harbor Multi-Step Tasks](https://www.harborframework.com/docs/tasks/multi-step)                            | official docs observed 2026-08-28 | step-local verification, continuation fences, final reward strategy | a qualified local adapter is still required     |
| `source:inspect:multiple-scorers`     | primary-external | [Inspect Multiple Scorers](https://inspect.aisi.org.uk/multiple-scorers.html)                               | official docs observed 2026-08-27 | collecting and reducing multiple scores                             | local non-compensation remains separate         |
| `source:inspect:model-grading`        | primary-external | [Inspect Model Grading](https://inspect.aisi.org.uk/model-graded.html)                                      | official docs observed 2026-08-27 | injection resistance, multiple judges, reproducibility              | majority does not establish semantic truth      |
| `source:openai:eval-best-practices`   | primary-external | [OpenAI Evaluation Best Practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices) | official docs observed 2026-08-27 | real distributions, edge cases, human calibration, judge bias       | Evals platform lifecycle is provider-specific   |
| `source:openai:graders`               | primary-external | [OpenAI Graders](https://developers.openai.com/api/docs/guides/graders)                                     | official docs observed 2026-08-27 | grader types, calibration examples, reward-hacking warning          | supported model and API details may change      |
| `source:openai:luna`                  | primary-external | [GPT-5.6 Luna](https://developers.openai.com/api/docs/models/gpt-5.6-luna)                                  | official docs observed 2026-08-27 | high-volume model role and reasoning controls                       | account access, pricing, and limits are mutable |
| `source:local:engineering-evaluation` | owner-document   | [Engineering Evaluation Contract](../../agent-loop/assessment/engineering-evaluation/contract.md)           | current branch                    | evidence ceilings and non-compensatory reduction                    | report-only                                     |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `implementation owner against official framework and OpenAI documentation plus local contracts`
- Method: `source comparison, responsibility-boundary analysis, counterexample design, and deterministic algorithm tests`
- Residual uncertainty: `bounded Harbor 0.22.0, Reward Kit 0.2.0, and Luna low/medium reproduction exists but independent qualification review is pending; no calibrated human holdout and no accepted reward thresholds exist`

## Relationships

- `knowledge:source:agent-engineering-workset-evaluation-frameworks`
- `knowledge:source:engineering-loop-algorithms-evaluation`
- `knowledge:source:evaluation-guided-artifact-optimization`
- [Reward Evaluation Contract](../../agent-loop/assessment/engineering-evaluation/reward-evaluation/contract.md)
- [Workset Terminal Reward Contract](../../agent-loop/assessment/engineering-evaluation/workset-terminal-reward/contract.md)
- [Engineering Workset architecture](../../../docs/architecture/loop-architecture-engineering-workset-evaluation.md)

## Retrieval Cues

`reward evaluation engine`, `Reward Kit Artifact improvement`, `model judge
calibration`, `multi reward rubric`, `reward hacking`, `protected gate before
score`, `Loop Architecture improvement reward`.

## Unknowns And Conflicts

- Global reward thresholds are intentionally absent; Phase 40 must calibrate
  task- and population-bound thresholds.
- Reward Kit supports weighted means, while local mandatory criteria prohibit
  compensation. Use `all-pass` for the main reward and retain weighted values
  only as diagnostics.
- Multiple judges can reduce variance yet remain correlated. Preserve
  individual results and human-labeled calibration.
- Model-generated semantic scores may improve throughput while increasing
  reward-hacking risk. Holdout and independent expert disagreement remain
  required.
- Textual-gradient candidate generation can amplify evaluator framing. Keep it
  behind the separate Evaluation-guided Descent contract, use development
  evidence for search, and allow only one frozen candidate into an untouched
  holdout review.

## Invalidation And Refresh

Refresh on Reward Kit aggregation or isolation changes, Harbor verifier
changes, Inspect scorer or judge-safety changes, OpenAI grader or model changes,
local rubric revisions, calibration drift, or any observed reward-hacking
failure.

## Non-Authority Boundary

This analysis and any derived reward cannot authorize a candidate mutation,
Artifact adoption, integration, deployment, promotion, acceptance, or effect.

## Change History

- 2026-08-27: Added reward-gated Artifact improvement design, source mapping,
  protected criteria, model-judge admission, and deterministic reduction rules.
- 2026-08-27: Corrected framework reproduction status and linked the
  development-search versus frozen-holdout optimization boundary.
- 2026-08-28: Separated ordinary Workset-terminal reward from candidate/holdout
  promotion evidence; added single-round Harbor mapping, explicit Artifact
  lifecycle dimensions, and reusable-plus-dynamic composition criteria.
