# Work-Completion Contextual Feedback Operation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:work-completion-contextual-feedback-operation`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `project-purpose operation of revision-bound feedback assessment after work completion`
- Owners: `engineering evaluation contract owner, completion-context owner, and independent feedback validator`
- Tags: `feedback, completion, rubric, correction, composition-improvement, RSI`
- Last reviewed: `2026-08-24`
- Review cadence: `90 days or on feedback profile, completion, route, checker, privacy, or accepted-outcome contract change`
- Content revision: `work-completion-contextual-feedback-operation/v1`
- Projection profile ref: `knowledge:operation:work-completion-contextual-feedback@work-completion-contextual-feedback/v1`

## Summary

This procedure applies the reusable completion-feedback model to this
repository. It freezes the exact completed work context, validates a bounded
feedback bundle, and hands one report-only candidate route to an existing
owner. It preserves the distinction between feedback assessment, correction,
knowledge publication, artifact RSI, successor selection, acceptance, and
effect execution.

## Scope And Applicability

Use after output validation and resource settlement when a user, consumer,
validator, operator, or automated observer provides feedback about a declared
completion level. Do not use this procedure to infer that a new message is an
exact task assignment, to mutate `docs/plan/**`, or to reactivate a completed
phase. If a route is later admitted as work, run six-mode and execution-policy
routing again for the new objective and revision.

## Knowledge Claims

| Claim ID                                        | Kind      | Statement                                                                                                                                                                | Confidence | Source refs                                                 |
| ----------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ----------------------------------------------------------- |
| `claim:feedback-operation:exact-context`        | procedure | Bind objective, subject, output, validation, completion, constraints, consumers, environment, exclusions, remaining work, and successors before feedback interpretation. | high       | `source:feedback-knowledge`, `source:completion-governance` |
| `claim:feedback-operation:protected-resolution` | procedure | Resolve the common feedback profile plus expiring source-linked task criteria without weakening the protected union.                                                     | high       | `source:feedback-contract`, `source:evaluation-governance`  |
| `claim:feedback-operation:report-only-route`    | procedure | Validate one compatible candidate route per feedback item while keeping automatic scope reopening, knowledge mutation, and effect false.                                 | high       | `source:feedback-contract`, `source:composition-review`     |
| `claim:feedback-operation:rsi-observation`      | procedure | Join later corrections, accepted outcomes, appeals, and retained benefits to the exact assessment revision before proposing rubric RSI.                                  | medium     | `source:feedback-knowledge`, `source:evaluation-governance` |

## Sources And Provenance

| Source ID                      | Authority          | Locator                                                                                                                                                        | Supports                                                                              | Limitations                                     |
| ------------------------------ | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `source:feedback-knowledge`    | reusable knowledge | [Work-completion contextual feedback](../../../artifacts/knowledge/operations/work-completion-contextual-feedback.md)                                          | context, classification, rubric, metrics, RSI                                         | Portable guidance; no project effect authority. |
| `source:feedback-contract`     | owner contract     | [Engineering Evaluation Contract](../../../artifacts/agent-loop/assessment/engineering-evaluation/contract.md)                                                 | profile, schemas, fixture, checker, tests, dispositions                               | Report-only fixture; no live accuracy claim.    |
| `source:completion-governance` | owner document     | [Completion And Successor Governance](../../../artifacts/agent-loop/work/successor-activation/completion-and-successor-governance.md)                          | completion levels, remaining-work separation, correction revision, successor boundary | Does not classify feedback.                     |
| `source:evaluation-governance` | owner document     | [Engineering Evaluation Governance](../../../artifacts/agent-loop/assessment/engineering-evaluation/engineering-evaluation-governance.md)                      | method selection, rubric composition, non-compensatory reduction, calibration         | Does not authorize a routed action.             |
| `source:composition-review`    | owner hook         | [Composition Improvement Review](../../../artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/reusable-artifact-improvement-governance.md) | post-completion artifact-improvement candidate consumption                            | Cannot accept or execute an artifact operation. |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `bounded implementation owner; independent live-feedback validation pending`
- Method: `schema compilation, canonical digest generation, exact-set and route checks, privacy scan, non-compensatory derivation, and adversarial unit tests`
- Residual uncertainty: `no representative historical labels, live feedback adapter, consumer acknowledgement receipt, accepted-outcome cohort, or promoted rubric thresholds`

## Operating Procedure

1. Confirm the target work has a declared completion level and that output
   validation and resource settlement are complete. If not, route to the
   active work owner rather than this post-completion operation.
2. Build `completionContext` from the exact completion report: objective and
   subject revisions and digest, output revision/digest bindings,
   validation/outcome refs, constraints, protected
   criteria, unresolved facts, selected remaining work, dormant successors,
   exclusions, environment, consumers, feedback window, and digest.
3. Normalize each feedback item into a source class, target/revision, kind,
   bounded statement code, evidence/counterevidence, materiality, fact status,
   privacy class, environment, consumers, expiry, and limitations. Keep raw
   prompt bodies and transcripts outside tracked records.
4. Load the exact `work-completion-feedback-profile/v1` digest. Add a
   user/task-specific criterion only when the criterion cites source feedback,
   has an evidence floor, and expires inside the feedback window.
5. Assess mandatory and qualifying criteria first. Preserve unavailable,
   partial, conflicting, and dissenting evidence. Material feedback requires a
   distinct assessor, independent validator, decision owner, and effect owner.
6. Select one type-compatible report-only route per feedback item. Validate the
   assessment and its canonical digest. Do not convert an eligible route into
   an accepted action.
7. Hand the candidate to its existing owner. A correction creates a new
   candidate revision; knowledge change uses knowledge validation/publication;
   artifact improvement uses the improvement cycle; rubric change uses rubric
   RSI; new work uses successor selection and fresh six-mode routing.
8. Later, join exact acknowledgements, accepted outcomes, corrections,
   recurrence, appeals, and retained positive outcomes to the assessment for
   calibration. Never infer success from route creation alone.

## Deterministic Validation

Regenerate the example only after intentional profile or example changes:

```sh
node artifacts/agent-loop/assessment/engineering-evaluation/scripts/build_work_completion_feedback_example.cjs --write
```

Normal validation is read-only:

```sh
node artifacts/agent-loop/assessment/engineering-evaluation/scripts/build_work_completion_feedback_example.cjs --check
node artifacts/agent-loop/assessment/engineering-evaluation/scripts/check_work_completion_feedback.cjs --check-all --pretty
node --test artifacts/agent-loop/assessment/engineering-evaluation/scripts/test_work_completion_feedback.cjs
```

The checker owns schema, digest, exact profile and criterion sets, protected
union, target/revision/environment/consumer binding, validity windows, route
compatibility, privacy scanning, role separation, and derived disposition. A
rubric review owns semantic truth, materiality, evidence sufficiency, route
fitness, and tradeoffs. Neither grants downstream authority.

## Disposition And Route Handling

| Assessment disposition | Required handling                                                                |
| ---------------------- | -------------------------------------------------------------------------------- |
| `blocked`              | quarantine or correct mandatory integrity/privacy/authority failure before reuse |
| `require_context`      | request the smallest missing context or independent review; preserve completion  |
| `eligible_report_only` | deliver the candidate route to its separately named owner                        |

`eligible_report_only` is not acceptance. In particular,
`work_reopen_candidate` does not reopen scope and
`artifact_improvement_candidate` does not create, split, merge, retire, remove,
or modify an artifact.

## Rubric RSI Procedure

Build an independently labelled historical holdout before changing the common
profile or route catalog. Include every feedback kind, stale revisions,
conflicting evidence, restricted/prohibited content, missing context,
positive outcomes, correction recurrence, and user appeal. Compare baseline
and candidate on the same cases and report false allow, false block,
abstention, route confusion, stale-target detection, protected-floor
violations, latency, accepted-outcome joins, and retained benefit separately.

Start a candidate in report-only shadow. A candidate author cannot also supply
the labels, independent validation, promotion decision, and activation effect.
Promotion requires a named population and threshold policy, migration,
rollback, correction/appeal route, monitoring window, and owner acceptance.

## Projection Binding

For `knowledge-projection/v1`, select only the reusable claim IDs, common
criteria, route semantics, observations, limitations, and exact source
revisions needed by the current consumer. This page is the project-purpose
Projection and must not become a second canonical owner of the reusable model.

## Execution-context Boundary

An `execution-context/v1` binds one completed subject and objective revision,
one consumer and purpose, the selected feedback/profile/assessment digests,
omissions, expiry, stop conditions, and no-effect boundary. It excludes raw
feedback bodies, prompts, transcripts, private reasoning, secrets, mutable
runtime handles, and unvalidated model output. Target, objective, profile,
consumer, environment, or protected-criterion change invalidates it.

## Relationships

- `knowledge:operation:work-completion-contextual-feedback`
- `knowledge:architecture:engineering-work-reusable-artifact-evaluation`
- `knowledge:operation:post-completion-reconciliation`
- `knowledge:operation:knowledge-projection-contextualization`

## Retrieval Cues

`post-completion feedback operation`, `feedback bundle`, `feedback checker`,
`completion context digest`, `feedback route candidate`, `feedback rubric RSI`,
`work reopen candidate`, `artifact improvement feedback`.

## Unknowns And Conflicts

- The current example intentionally remains `require_context` because live
  independent review and a representative feedback population are absent.
- The route compatibility table prevents obviously incompatible routes but
  cannot prove that the selected route is semantically correct.
- Central checker registration currently reaches the feedback tests through
  the engineering-evaluation package entrypoint; a separate runtime adapter is
  not selected.

## Invalidation And Refresh

Reassess on objective, subject revision, completion level, profile digest,
route vocabulary, privacy, feedback window, evaluator, consumer, environment,
accepted outcome, correction, or owner-contract change.

## Non-Authority Boundary

This operation cannot reopen work, select a successor, assign a task, accept a
correction, publish knowledge, mutate an artifact or rubric, approve migration,
promote a checker, or execute an external effect.

## Change History

- 2026-08-24: Added the project-purpose completion-context, feedback bundle,
  protected/task rubric, deterministic checks, route handling, and RSI process.
