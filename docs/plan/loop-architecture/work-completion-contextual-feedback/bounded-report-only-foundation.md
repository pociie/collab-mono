# Work Completion Contextual Feedback — Bounded Report-Only Foundation

## Selection

This is the selected bounded implementation plan for the 2026-08-24 request.
Six-mode resolution selects `loop`: the work adds a revision-bound completion
context, a feedback-specific short-lived rubric, deterministic validation,
knowledge guidance, and a project Projection. It does not add a runtime
adapter, reopen completed work, publish a knowledge change, select a successor,
or authorize any effect.

The integration checkout already contains material loop-architecture and
knowledge work. This plan uses one serialized writer, preserves all existing
changes, and extends the existing Engineering Evaluation responsibility rather
than introducing a competing feedback controller.

## Outcome

Provide a reusable mechanism that:

1. freezes the objective, revision, outputs, validation, limitations,
   environment, consumers, and completion level before interpreting feedback;
2. binds every feedback item to the exact completed subject or output;
3. distinguishes correction, defect, clarification, preference, positive
   outcome, risk, knowledge gap, and improvement feedback;
4. composes a bounded task rubric over the protected common feedback profile;
5. derives a non-compensatory report-only disposition;
6. routes feedback to an existing correction, knowledge, artifact-improvement,
   rubric-RSI, or successor-selection owner without executing that route; and
7. preserves completion: feedback is evidence for a candidate next action, not
   implicit scope reopening.

## Owned Scope

- `artifacts/loop-architecture/core/engineering-evaluation-governance.md`;
- `artifacts/loop-architecture/hooks/composition-improvement-review.md`;
- `artifacts/loop-architecture/package/engineering-evaluation-contract/**`;
- `artifacts/knowledge/operations/work-completion-contextual-feedback.md`;
- `artifacts/knowledge/index.md`;
- `docs/reference/operations/work-completion-contextual-feedback-operation.md`;
- `docs/reference/index.md`; and
- this plan document.

Generated loop-architecture registries, runtime code, provider adapters,
central routing catalogs, accepted work state, and external publication are
outside the selected scope.

## Mechanism Allocation

| Requirement                                         | Mechanism                                        |
| --------------------------------------------------- | ------------------------------------------------ |
| exact subject, revision, profile and digest binding | deterministic checker                            |
| completion level and successor state                | existing completion/successor state model        |
| feedback meaning, applicability and route fitness   | semantic rubric                                  |
| user/task-specific emphasis                         | expiring task criterion with source feedback ref |
| protected-floor composition                         | set inclusion and non-compensatory reduction     |
| correction, knowledge, RSI or successor action      | separate existing owner and contract             |

The checker validates record shape and derived disposition. It does not decide
whether feedback is true, important, accepted, or authorized for effect.

## Deliverables

- a reusable knowledge page and project-purpose reference Projection;
- `work-completion-feedback-profile/v1`;
- `work-completion-feedback-bundle/v1` schema and digest-bound example;
- a read-only checker and adversarial tests; and
- explicit composition-improvement and engineering-evaluation integration.

## Validation

```sh
node artifacts/loop-architecture/package/engineering-evaluation-contract/scripts/build_work_completion_feedback_example.cjs --check
node artifacts/loop-architecture/package/engineering-evaluation-contract/scripts/check_work_completion_feedback.cjs --input artifacts/loop-architecture/package/engineering-evaluation-contract/examples/work-completion-feedback.example.json --pretty
node --test artifacts/loop-architecture/package/engineering-evaluation-contract/scripts/test_work_completion_feedback.cjs
node governance/documentation/artifact-knowledge-fitness.mjs
node governance/documentation/reference-knowledge-fitness.mjs
node governance/documentation/knowledge-repository-boundary-fitness.mjs
```

## Completion And Promotion Boundary

The requested implementation scope is complete when the schema, profile,
example, checker, tests, knowledge page, reference page, and integration prose
pass their targeted checks. Passing proves only shape, revision binding,
protected-union preservation, closed routing, privacy scanning, and
non-compensatory derivation.

Representative feedback collection, model-assisted classification,
independent label calibration, live consumption receipts, automated knowledge
change creation, successor activation, and hard-gate promotion are dormant
successors. They require separate selection, owners, migration, false-decision
review, and rollback evidence.
