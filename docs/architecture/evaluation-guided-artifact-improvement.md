# Evaluation-Guided Artifact Improvement

## Outcome

The Engineering Workset can improve reusable `artifacts/**` through an
AI-assisted but constrained optimization loop. User intent controls what may
change; criterion-specific evaluation controls what needs improvement; native
Artifact owners control where a proposal belongs; independent holdout evidence
controls how strong the improvement claim may be.

This architecture does not add Agent Runtime or Chat Gateway integration.

## Improvement Flow

```text
run-private prompt
  -> task-context intent projection
     required | prohibited | negotiable | unknown | conflicting
  -> Workset execution and named reward dimensions
  -> failed or weak criterion evidence
  -> AI textual direction (private critique ref only)
  -> bounded proposal-only control candidates
     routing | reasoning | prompt group | Workflow | Agent | Swarm | reuse | evaluator
  -> deterministic evaluation-guided descent
     protected gates -> paired deltas -> regression guard -> minimum useful effect
  -> Pareto beam on development population
  -> one frozen candidate
  -> independent untouched holdout
  -> report-only native-owner proposal
```

## Responsibility Map

| Responsibility                                                 | Owner                                                    |
| -------------------------------------------------------------- | -------------------------------------------------------- |
| exact task-context intent criteria and expiring preferences    | Engineering Rubric Operation                             |
| protected gates and named reward dimensions                    | Reward Evaluation                                        |
| textual critique generation                                    | run-private AI or independent human critic               |
| allowed values and target boundary for one control             | native Artifact or Loop Architecture owner               |
| constrained paired comparison, Pareto beam, and minimum effect | Evaluation-guided Descent under Engineering Optimization |
| Harbor task execution and evidence translation                 | qualified evaluation harness                             |
| candidate validation                                           | distinct evaluator and independent validator             |
| acceptance, integration, promotion, and effect                 | separate native owners outside this evaluation result    |

Textual feedback is not stored as chain-of-thought and does not become a new
semantic owner. The tracked record contains criterion, task, evidence, control,
owner, and private-critique references only.

## Improvement Controls

One round exposes only controls that the task and Artifact owners admitted:

| Control                        | Example fine-grained change                                                | Required owner evidence                           |
| ------------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------- |
| prompt instruction group       | clarify one success criterion or remove duplicated instruction             | prompt-contract owner and private prompt revision |
| routing fact or threshold      | add one material-change trigger or tighten missing-fact handling           | Execution Routing owner                           |
| reasoning effort policy        | compare `low` and `medium` for one task family                             | reasoning-control and evaluator owner             |
| Workflow transition or stop    | make one join, retry, checkpoint, or stop condition explicit               | owning Workflow/coordination owner                |
| Agent Architecture topology    | change one role, independence, handoff, or aggregation boundary            | Agent Architecture owner                          |
| Swarm coordination policy      | change one membership, dispatch, dissent, reassignment, or settlement rule | Agent Swarm owner                                 |
| Artifact discovery/composition | alter one admissibility, reuse, rejection, or port mapping                 | Artifact reuse/composition owner                  |
| evaluator criterion/threshold  | correct one calibrated rubric or population-bound threshold                | Engineering Evaluation owner                      |

The control's `allowedValues` are a small closed domain. The AI cannot invent a
new source root or mutate files directly through this algorithm.

## Meaningful Improvement

A development candidate is useful for search only when it keeps protected
criteria supported, does not regress required dimensions, meets frozen task
and domain coverage, and crosses the minimum median gain plus improved-task
fraction on a targeted intent dimension.

Thresholds are declared per dimension. A guard dimension can permit no target
gain while enforcing zero or bounded regression; a target dimension declares
its own useful gain and coverage. `targetSatisfaction` explicitly chooses
whether any target or all targets must improve, so the evaluator does not infer
that tradeoff from one average.

This is still only `shadow_candidate_proposed`. The stronger
`meaningful_holdout_gain_report_only` requires:

1. exactly one candidate frozen before holdout observation;
2. an untouched holdout population not used for gradients, beam selection, or
   threshold setting;
3. independent validator evidence;
4. the same protected, regression, coverage, and minimum-effect checks; and
5. explicit owner, rollback, privacy, and settlement evidence in the enclosing
   roadmap phase.

No disposition automatically updates a prompt, Component, Workflow, Agent,
Swarm, or Artifact.

## Iteration And Stop Rules

- Run multiple candidates on development evidence, not multiple peeks at the
  holdout.
- Stop when the patience count expires, the maximum round count is reached,
  every candidate repeats an unchanged failure fingerprint, a protected fact
  becomes unknown, or evaluator drift invalidates the frozen policy.
- Bind each round to current and previous failure fingerprints and require a
  material-change flag; an unchanged fingerprint emits `stop_and_replan`
  instead of spending another AI evaluation round.
- Route evaluator errors back to Engineering Evaluation instead of expanding
  Loop Architecture.
- Route model capability failures to a model/workset applicability record.
- Route repeated representation gaps only to the smallest native Artifact
  owner after independent reproduction.

## Current Readiness

The deterministic contract, schema, Python reducer, synthetic development
example, and adversarial tests exist. They demonstrate mechanism behavior,
not real quality improvement. Live AI-guided optimization remains behind the
selected Workset roadmap gates: accepted Phase 10 qualification, Workset v1,
stable Harbor events, calibrated evaluators, a Luna shadow pilot, an untouched
holdout, and independent owner review.

## References

- [Engineering Workset architecture](loop-architecture-engineering-workset-evaluation.md)
- [Evaluation-guided Descent Contract](../../artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-descent/contract.md)
- [Evaluation-guided optimization knowledge](../../artifacts/knowledge/sources/evaluation-guided-artifact-optimization.md)
- [Selected Workset roadmap](../plan/loop-architecture/prompt-driven-engineering-workset-evaluation/00-roadmap.md)
