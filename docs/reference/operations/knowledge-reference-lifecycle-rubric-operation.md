# Knowledge And Reference Lifecycle Rubric Operation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:knowledge-reference-lifecycle-rubric-operation`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `project-purpose application of lifecycle rubrics to artifacts/knowledge, docs/reference, Knowledge Projections, Execution Contexts, retrieval selections, and refresh feedback`
- Owners: `knowledge repository boundary, context assessment, reference publication, and independent validation owners`
- Tags: `knowledge, reference, rubric, projection, retrieval, publication, feedback, RSI`
- Last reviewed: `2026-08-24`
- Review cadence: `90 days or on rubric profile, repository gate, knowledge context, publication, retrieval, or feedback contract change`
- Content revision: `knowledge-reference-lifecycle-rubric-operation/v1`
- Projection profile ref: `knowledge:operation:knowledge-reference-lifecycle-rubric@knowledge-reference-lifecycle-rubric/v1`

## Summary

This procedure applies the reusable lifecycle rubric to the repository's two
Markdown knowledge surfaces and their machine Projections. It selects one
lifecycle stage, validates the exact target and rubric revision, preserves a
protected non-compensatory floor, and emits only a candidate next route. It
does not replace repository fitness, context sufficiency assessment,
publication ownership, consumption receipts, or effects.

## Scope And Applicability

Apply when a material knowledge/reference candidate requires semantic judgment
at intake, source assurance, pre-publication, Projection composition,
retrieval selection, Execution Context assembly, post-use observation, or
feedback refresh. For exact metadata/link/digest checks, run the deterministic
fitness/checker without adding a rubric. For a material target mutation, use
the publication hook and shared-document/worktree settlement after this
report-only assessment.

## Knowledge Claims

| Claim ID                                     | Kind      | Statement                                                                                                                                                   | Confidence | Source refs                                                |
| -------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------- |
| `claim:knowledge-rubric-operation:stage`     | procedure | Select one lifecycle stage and activate the exact common criteria declared for that stage before adding project, consumer, user, or task specialization.    | high       | `source:rubric-knowledge`, `source:assessment-contract`    |
| `claim:knowledge-rubric-operation:placement` | procedure | Reusable cross-task claims belong in `artifacts/knowledge`; project-purpose selections and owner-source bindings belong in `docs/reference`.                | high       | `source:knowledge-readme`, `source:reference-readme`       |
| `claim:knowledge-rubric-operation:mechanism` | procedure | Deterministic fitness owns exact structure while the rubric owns bounded semantic classification; neither owns publication or context-use effects.          | high       | `source:repository-policy`, `source:assessment-contract`   |
| `claim:knowledge-rubric-operation:rsi`       | procedure | Profile changes begin report-only and require representative independent labels, per-stage errors, migration, waiver, rollback, monitoring, and acceptance. | high       | `source:rubric-knowledge`, `source:repository-gate-policy` |

## Sources And Provenance

| Source ID                       | Authority          | Locator                                                                                                                                                  | Supports                                                        | Limitations                                         |
| ------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------- |
| `source:rubric-knowledge`       | reusable knowledge | [Knowledge and reference lifecycle rubric](../../../artifacts/knowledge/operations/knowledge-reference-lifecycle-rubric.md)                              | stages, criteria, mechanism separation, observations, RSI       | Portable model; no project effect authority.        |
| `source:assessment-contract`    | owner contract     | [Knowledge Context Assessment Contract](../../../artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/contract.md) | profile, schema, example, checker, report-only disposition      | Structural fixtures do not prove semantic accuracy. |
| `source:knowledge-readme`       | owner document     | [Artifact Knowledge Repository](../../../artifacts/knowledge/README.md)                                                                                  | reusable-store responsibility and authoring flow                | Does not own project-reference publication.         |
| `source:reference-readme`       | owner document     | [Project Reference Wiki](../README.md)                                                                                                                   | project-purpose Projection responsibility                       | Does not own reusable theory.                       |
| `source:repository-policy`      | owner document     | [Knowledge Repository Policy](../../../artifacts/knowledge/governance/knowledge-repository-policy.md)                                                    | publication, provenance, privacy, bias and authority boundaries | Does not select a runtime consumer.                 |
| `source:repository-gate-policy` | owner contract     | [Knowledge Repository Gate Policy](../../../artifacts/agent-loop/execution-preparation/context-resolution/policy/knowledge-repository-gate.policy.json)  | strict versus report-only rule strengths and promotion evidence | Policy is initially report-only for semantic rules. |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `bounded implementation owner; independent representative knowledge/retrieval reviewer pending`
- Method: `owner-boundary reconciliation, profile/schema compilation, target and catalog digest binding, stage activation, non-compensatory derivation, and adversarial tests`
- Residual uncertainty: `no historical publication/retrieval label corpus, live consumption cohort, affected-viewpoint pilot, calibrated thresholds, or activated hard gate`

## Operation

1. Resolve six-mode routing for the surrounding task. The rubric stage does not
   select or change the execution mode.
2. Bind one target surface, stable knowledge IDs, exact target revision and
   digest, objective, purpose, consumers, environment, risk, sources,
   constraints, bias concerns, feedback, and validity window.
3. Select one lifecycle stage. Do not map these stages to plan phases or mutable
   publication state.
4. Run exact structural checks first: schema, ID uniqueness, index, links,
   metadata, source refs, portable values, privacy patterns, digest, graph
   closure where relevant, and budget arithmetic.
5. Load the exact lifecycle profile and metric-catalog digests. Activate the
   criteria whose `applicableStages` contain the selected stage.
6. Add an expiring task criterion only from a cited source, constraint, bias
   concern, or feedback ref. It may narrow the question or raise evidence but
   cannot delete or weaken the active protected union.
7. Record one result for every active criterion. Keep evidence,
   counterevidence, limitations, unknowns, conflicts, and independent dissent.
8. Derive `blocked`, `require_context`, or `eligible_report_only`; then choose
   one recommendation allowed by the selected stage.
9. Hand the recommendation to the existing owner. Publication, source review,
   Projection revision, retrieval recomposition, context reassembly,
   knowledge change, refresh, quarantine, and no-change remain different
   operations.
10. Join later use, acceptance, rejection, correction, negative transfer,
    recurrence, latency, cost, and disagreement to the exact assessment for
    calibration. Do not infer value from publication or retrieval alone.

## Surface-Specific Application

| Surface                    | Required rubric emphasis                                                                                  |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| `artifacts/knowledge` page | portable identity, cross-task responsibility, claims/sources, facets, bias, refresh                       |
| `docs/reference` page      | composition purpose, target/consumer binding, reusable inputs, transformations, exclusions, owner sources |
| `knowledge-projection/v1`  | task roles, normativity, derivation, phase view, conflicts, source snapshot                               |
| `execution-context/v1`     | named consumer, order, compression, omissions, budget, safety, expiry                                     |
| retrieval result           | required coverage, no-match/unavailable distinction, freshness, unsafe selection, long-tail exclusion     |
| knowledge change set       | exact base, operation, sources, conflict domain, validation, migration/replacement direction              |
| post-use feedback          | delivered/applied/accepted distinction, correction, harm, negative transfer, retained benefit             |

## Disposition And Recommendation

| Disposition            | Allowed handling                                                                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `blocked`              | `quarantine`; correct protected integrity/privacy/authority failure before reuse                                      |
| `require_context`      | `request_context` or stage-compatible `continue_draft`; acquire the smallest missing evidence                         |
| `eligible_report_only` | one stage-compatible candidate such as publication, Projection revision, recomposition, refresh, change, or no change |

The recommendation has `authorityEffect: none`. `publication_candidate` does
not publish, and `knowledge_change_candidate` does not mutate a source,
catalog, index, corpus, issue, plan, or runtime context.

## Deterministic Validation

Regenerate the fixture after an intentional target, profile, catalog, or
example change:

```sh
node artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/scripts/build_knowledge_lifecycle_rubric_example.cjs --write
```

Normal checks are read-only:

```sh
node artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/scripts/build_knowledge_lifecycle_rubric_example.cjs --check
node artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/scripts/check_knowledge_lifecycle_rubric.cjs --check-all --pretty
node --test artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/scripts/test_check_knowledge_lifecycle_rubric.cjs
node governance/documentation/artifact-knowledge-fitness.mjs
node governance/documentation/reference-knowledge-fitness.mjs
node governance/documentation/knowledge-repository-boundary-fitness.mjs
```

The first three validate the rubric record. The knowledge/reference fitness
commands validate the Markdown publication surfaces. Neither proves claim
truth, source independence, representativeness, consumer benefit, or
publication acceptance.

## Metrics And RSI

Use the metric catalog as separate observation semantics. Do not total them.
For rubric change, freeze a labelled population across both stores and all
affected stages. Include current, stale, conflicted, unsafe, lossy,
under-covered, over-budget, correction, negative-transfer, and no-change
cases. Compare the current and candidate profiles on the same cases.

Report at least false allow, false block, abstention, assessor disagreement,
source traceability, context-facet coverage, representation gaps, required
claim recall, unsafe selection, material omission, outcome-join coverage,
negative transfer, correction recurrence, profile drift, duration, and cost as
separate evidence. Missing denominators are unavailable.

A candidate author, label owner, independent validator, promotion decision
owner, publication owner, and effect owner remain distinct for material
changes. Promotion requires exact revision acceptance, migration,
compatibility, monitoring, an expiring waiver route, and rollback.

## Projection Binding

This page is the project-purpose Projection of
`knowledge:operation:knowledge-reference-lifecycle-rubric`. A generated
`knowledge-projection/v1` selects only the relevant reusable claims, active
stage criteria, route meanings, limitations, and exact source revisions. It
must not copy the reusable page into a second canonical owner.

## Execution-context Boundary

An `execution-context/v1` binds one target and profile revision, one stage,
consumer, purpose, risk, selected criteria/evidence, omissions, budget, expiry,
and stop conditions. It excludes raw prompts, transcripts, private reasoning,
secrets, local paths, runtime handles, and unvalidated model output. A changed
target, objective, stage, profile, consumer, source, risk, or protected
criterion invalidates it.

## Relationships

- `knowledge:operation:knowledge-reference-lifecycle-rubric`
- `knowledge:governance:repository-policy`
- `knowledge:governance:contextual-knowledge-bias-control`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:knowledge-projection-contextualization`

## Retrieval Cues

`knowledge rubric operation`, `reference publication rubric`, `projection
rubric stage`, `retrieval selection rubric`, `execution context rubric`,
`knowledge refresh rubric`, `knowledge rubric checker`, `knowledge rubric RSI`.

## Unknowns And Conflicts

- The fixture deliberately preserves missing independent representative review
  as `require_context`.
- The checker can validate stage/profile alignment but cannot decide whether a
  semantic anchor is correct.
- Repository-wide portfolio and semantic graph snapshots are managed by a
  separate generated-artifact owner and are not regenerated by this operation.

## Invalidation And Refresh

Reassess on target/source/profile/catalog digest, stage, purpose, consumer,
environment, risk, constraint, bias concern, feedback, metric, checker,
publication, Projection, retrieval, context, outcome, or gate-policy change.

## Non-Authority Boundary

This operation cannot create, accept, publish, supersede, archive, delete,
retrieve, apply, or mutate knowledge; update an index/corpus; assign work;
promote a hard gate; or authorize any effect.

## Change History

- 2026-08-24: Added stage-bound project operation, surface-specific rubric
  emphasis, candidate routes, deterministic checks, observations, and RSI.
