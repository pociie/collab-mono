# Algorithm Mechanism Assessment Contract

## Purpose

`algorithm-mechanism-assessment/v1` decides, in report-only form, whether a
functional requirement should remain a checklist, use a deterministic rule or
state machine, use an exact algorithm, introduce a deterministic heuristic, use
model-assisted selection in shadow mode, or remain a human-owned decision.

It specializes the mandatory, qualifying, comparative, and observational
separation in the Engineering Decision Rubric Contract. It never turns a score,
algorithm recommendation, passing fixture, or model output into execution,
authority, acceptance, risk ownership, or promotion.

## Decision Order

1. Validate the exact functional-requirement, owner, effect, input, and evidence
   boundary.
2. Apply non-compensatory gates for authority separation, typed input,
   invariants, failure states, observability, privacy, and conditional recovery.
3. Select a control mechanism from concurrency and statefulness.
4. Select a candidate-selection mechanism from semantic uncertainty,
   constraint complexity, exact feasibility, objective definition, scale, and
   repetition.
5. Require typical, edge, negative, and adversarial evaluation classes.
6. Require shadow execution for heuristics and model-assisted mechanisms.
7. Emit one closed report-only disposition and preserve blockers and
   limitations.

No weighted total is calculated. A favorable comparative dimension cannot
compensate for a mandatory gate failure.

## Records

- `algorithm-mechanism-assessment-set/v1`: one revision-bound set of functional
  requirement observations and evaluation plans.
- `algorithm-mechanism-assessment-report/v1`: deterministic recommendations,
  blockers, limitations, input digest, and report digest.
- `algorithm-introduction-rubric/v1`: the closed gate, dimension, mechanism,
  evaluation, and disposition vocabulary.

## Mechanism Separation

The report separates a control mechanism from a selection mechanism. A bounded
workflow can therefore require a deterministic state machine for lifecycle
control while using an exact graph algorithm, a deterministic heuristic, or a
model-assisted ranker only for a bounded selection step.

`human_decision_support` means the algorithm may prepare evidence but the named
owner retains the decision. `model_assisted` is never eligible for direct
activation from this contract.

A rubric is not another control or selection algorithm. When semantic
judgment, multiple material quality dimensions, preference sensitivity, or
material uncertainty is present, use the
[Engineering Rubric Operation Contract](../rubric-operation/contract.md)
to classify evidence and protect eligibility around the selected mechanism.
The state machine, exact algorithm, heuristic, model, or human remains the
owner of its distinct responsibility.

## Validation

```sh
python3 artifacts/agent-loop/assessment/engineering-evaluation/algorithm-mechanism-assessment/scripts/check_algorithm_mechanism_assessment.py \
  --input artifacts/agent-loop/assessment/engineering-evaluation/algorithm-mechanism-assessment/examples/algorithm-mechanism-assessments.example.json \
  --pretty

python3 artifacts/agent-loop/assessment/engineering-evaluation/algorithm-mechanism-assessment/scripts/test_algorithm_mechanism_assessment.py
```

The example applies the rubric to reusable-artifact discovery, workflow-pattern
execution, runtime memory lifecycle, and external tool effects. These are
design-time observations, not proof that every runtime adapter exists or that a
recommended mechanism is accepted.

## Promotion Boundary

The contract begins `report_only`. Promotion requires representative and
adversarial workload evidence, known false-positive and false-negative
behavior, deterministic replay, independent review, rollback, a named owner,
and a separate activation decision. Assessment validity has
`authorityEffect: none`.

## References

- [Engineering Decision Rubric Contract](../decision-rubric/contract.md)
- [Engineering Rubric Operation Contract](../rubric-operation/contract.md)
- [Operational Observability Contract](../../../observation/execution-supervision/operational-observability/contract.md)
- [Tool Adapter Contract](../../../execution-preparation/tool-capability-resolution/tool-adapter/contract.md)
- [Algorithm and mechanism research](../../../../knowledge/sources/engineering-loop-algorithms-and-evaluation.md)
