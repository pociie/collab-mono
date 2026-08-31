# Reward Evaluation Contract

## Purpose

`artifact-improvement-reward-assessment/v1` converts revision-bound evidence
about one `artifacts/**` improvement candidate into named reward dimensions and
one fail-closed Harbor-compatible primary reward. It specializes Engineering
Evaluation for Workset-driven improvement of reusable Artifacts and Loop
Architecture.

The contract is report-only. A reward is evaluation evidence, not routing,
phase, ownership, instruction-admission, authority, acceptance, adoption,
integration, promotion, or effect.

## Responsibility

This unit owns:

- the Artifact-improvement reward profile;
- exact activation of unconditional and algorithm-change criteria;
- protected-gate-first reward reduction;
- model-judge calibration admission;
- named dimension rewards;
- Harbor-compatible primary and diagnostic reward projection; and
- deterministic improvement-target ordering.

It does not own the Workset task, private prompt, hidden oracle, Harbor trial,
grader prompt, Artifact change, Loop Architecture component, algorithm being
evaluated, independent acceptance, or repository integration.

## Evaluation Order

```text
exact subject/profile/workset/evaluator freeze
  -> active criterion closure
  -> scope, authority, privacy, determinism and settlement gates
  -> model-judge calibration admission
  -> independent dimension rewards
  -> all-required-dimensions primary reward
  -> optional diagnostic comparison
  -> report-only improvement targets
```

One protected failure yields `blocked`. Missing, conflicting, partial,
uncalibrated, or under-evidenced required input yields `require_context`.
Complete evidence below a qualifying reward threshold yields
`not_eligible_report_only`. Only complete protected evidence and every required
dimension above its frozen threshold yields `eligible_report_only` and primary
`reward = 1`.

`freeze.thresholdsDigest` binds the complete ordered dimension-threshold set
and model-judge calibration admission thresholds. Changing either after
candidate observation invalidates the assessment rather than merely changing
its score.

## Algorithm Changes

When `algorithmChange.affected` is true, the assessment must bind all of:

- functional requirement refs;
- algorithm specification refs;
- implementation refs;
- deterministic test refs; and
- representative evaluation refs.

The assessment evaluates parity between these references; it cannot move the
algorithm implementation into this reward package. Algorithm ownership remains
with the native high-level Component or reusable Artifact.

## Reward Engine Mapping

| Local construct            | Harbor Reward Kit mapping                            | Constraint                                                |
| -------------------------- | ---------------------------------------------------- | --------------------------------------------------------- |
| protected criterion        | programmatic criterion or isolated verifier          | `all-pass`/`required-pass`; model-only evidence forbidden |
| semantic quality criterion | judge TOML or independent scorer                     | calibrated human holdout and abstention required          |
| reward dimension           | named reward directory                               | preserve independent result                               |
| primary `reward`           | root `all-pass` aggregate                            | never use a weighted mean for protected eligibility       |
| diagnostic reward          | separate weighted aggregate                          | eligible evidence comparison only                         |
| per-criterion detail       | `reward-details.json` or equivalent private evidence | sanitize before tracked projection                        |
| hidden oracle              | separate verifier environment                        | never materialize into candidate workspace                |

Inspect may collect multiple scorer results and evaluator disagreement. OpenAI
graders may supply semantic observations after calibration. Neither changes the
local reducer or authority boundary.

## Files

- `profiles/loop-architecture-artifact-improvement.reward-profile.json` —
  provider-neutral criterion and reward-dimension descriptor;
- `schemas/artifact-improvement-reward-assessment.schema.json` — tracked
  assessment contract;
- `algorithms/reward-gated-improvement/algorithm.json` — deterministic
  algorithm specification;
- `algorithms/reward-gated-improvement/implementation.py` — deterministic
  reducer and target selector;
- `examples/artifact-improvement-reward-assessment.example.json` — safe
  report-only example; and
- `algorithms/reward-gated-improvement/tests/test_implementation.py` — positive,
  negative, adversarial, calibration, and non-compensation tests.

## Validation

```sh
python3 artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation/algorithms/reward-gated-improvement/implementation.py \
  --repository-root . \
  --profile artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation/profiles/loop-architecture-artifact-improvement.reward-profile.json \
  --input artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation/examples/artifact-improvement-reward-assessment.example.json \
  --pretty

python3 artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation/algorithms/reward-gated-improvement/tests/test_implementation.py
```

Passing tests prove deterministic contract behavior only. The bounded Harbor
0.22.0 and Reward Kit 0.2.0 reproduction is recorded by
[Harbor Adapter Qualification](../../engineering-workset-simulation/adapters/harbor/qualification/contract.md), but its
independent claim review remains pending. Phase 40 also still needs private
grader material, independently labeled calibration and holdout populations,
accepted thresholds, and reward-hacking audits before a Luna shadow trial.

## Related Contracts

- [Engineering Evaluation Contract](../contract.md)
- [Engineering Rubric Operation Contract](../rubric-operation/contract.md)
- [Algorithm Mechanism Assessment Contract](../algorithm-mechanism-assessment/contract.md)
- [Component Interoperability Contract](../component-interoperability/contract.md)
- [Reward evaluation knowledge](../../../../knowledge/sources/reward-gated-artifact-improvement-evaluation.md)
