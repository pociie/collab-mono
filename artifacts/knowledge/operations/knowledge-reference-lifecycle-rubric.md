# Knowledge And Reference Lifecycle Rubric Operation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:knowledge-reference-lifecycle-rubric`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `stage-bound semantic rubric operation for reusable knowledge, project-reference Projections, retrieval selections, Execution Contexts, and feedback-driven refresh`
- Owners: `knowledge architecture, context assessment, independent assurance, and publication owners`
- Tags: `knowledge, reference, rubric, publication, projection, retrieval, context, feedback, RSI`
- Last reviewed: `2026-08-24`
- Review cadence: `90 days or on knowledge lifecycle, context assessment, publication, projection, retrieval, bias, rubric, or metric contract change`
- Content revision: `knowledge-reference-lifecycle-rubric/v1`

## Summary

A knowledge rubric is useful only where contextual meaning or several material
qualities must be judged. Apply it at an explicit lifecycle stage after exact
identity and policy facts are bound. Keep schema, digest, index, graph, budget
arithmetic, and lifecycle transitions in deterministic mechanisms. The rubric
classifies placement, source adequacy, applicability, conflict materiality,
representation coverage, transformation fidelity, consumer fit, negative
transfer, and refresh evidence without becoming publication or use authority.

## Scope And Applicability

Use this procedure for reusable pages under `artifacts/knowledge`, maintained
project-purpose Projections under `docs/reference`, machine Knowledge
Projections, consumer Execution Contexts, retrieval selections, knowledge
change sets, and post-use feedback. It specializes the general engineering
rubric model and complements—not replaces—the Knowledge Context Assessment,
knowledge publication, repository fitness, graph closure, and consumption
receipt contracts.

## Knowledge Claims

| Claim ID                                      | Kind      | Statement                                                                                                                                                                                          | Confidence | Source refs                                                            |
| --------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------- |
| `claim:knowledge-rubric:goal-before-measure`  | fact      | Evaluation questions and measures should be derived from a declared object, purpose, viewpoint, and environment rather than selected independently of the goal.                                    | high       | `source:nasa:gqm`, `source:iso:25040`                                  |
| `claim:knowledge-rubric:contextual-assurance` | fact      | Trustworthiness, validity, privacy, transparency, fairness, and risk are contextual and require ongoing evidence rather than one universal score.                                                  | high       | `source:nist:ai-rmf`, `source:nist:sp1270`                             |
| `claim:knowledge-rubric:provenance`           | fact      | Entities, activities, agents, derivation, attribution, and revision relations support traceable knowledge and Projection assessment without proving truth by themselves.                           | high       | `source:w3c:prov-o`                                                    |
| `claim:knowledge-rubric:mechanism-separation` | inference | Exact repository invariants, lifecycle transitions, graph closure, semantic judgment, and effect authority require different mechanisms and owners.                                                | high       | `source:local:knowledge-governance`, `source:local:engineering-rubric` |
| `claim:knowledge-rubric:stage-activation`     | inference | Activating only criteria relevant to the current lifecycle stage reduces rubric noise while retaining a common protected authority, privacy, provenance, conflict, and integrity floor.            | high       | `source:local:context-assessment`, `source:local:repository-policy`    |
| `claim:knowledge-rubric:projection-boundary`  | inference | Reusable source knowledge, maintained project Projection, consumer Execution Context, and derived graph require distinct applicability, persistence, omission, and refresh assessment.             | high       | `source:local:context-bias`, `source:local:knowledge-context`          |
| `claim:knowledge-rubric:rsi-outcomes`         | inference | Rubric improvement should use independent labels, false allow/block, abstention, disagreement, correction, negative transfer, outcome joins, drift, cost, and rollback rather than activity count. | high       | `source:local:engineering-rubric`, `source:nist:ai-rmf`                |

## Sources And Provenance

| Source ID                           | Authority        | Locator                                                                                                                                                   | Revision or observation            | Supports                                                                             | Limitations                                                             |
| ----------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `source:nasa:gqm`                   | primary-external | [NASA Goal/Question/Metric](https://ntrs.nasa.gov/api/citations/19920010178/downloads/19920010178.pdf)                                                    | NASA technical report              | `claim:knowledge-rubric:goal-before-measure`                                         | Measurement method; does not define this knowledge lifecycle.           |
| `source:iso:25040`                  | primary-external | [ISO/IEC 25040:2024](https://www.iso.org/standard/83467.html)                                                                                             | observed 2026-08-24                | `claim:knowledge-rubric:goal-before-measure`                                         | Standard overview; local criteria and thresholds remain owner-selected. |
| `source:nist:ai-rmf`                | primary-external | [NIST AI RMF 1.0](https://doi.org/10.6028/NIST.AI.100-1)                                                                                                  | NIST AI 100-1, observed 2026-08-24 | `claim:knowledge-rubric:contextual-assurance`, `claim:knowledge-rubric:rsi-outcomes` | Voluntary framework; no local publication or effect authority.          |
| `source:nist:sp1270`                | primary-external | [NIST SP 1270](https://doi.org/10.6028/NIST.SP.1270)                                                                                                      | NIST SP, observed 2026-08-24       | `claim:knowledge-rubric:contextual-assurance`                                        | AI bias taxonomy; local repository controls are an adaptation.          |
| `source:w3c:prov-o`                 | primary-external | [W3C PROV-O Recommendation](https://www.w3.org/TR/prov-o/)                                                                                                | W3C Recommendation                 | `claim:knowledge-rubric:provenance`                                                  | Describes provenance, not truth or decision authority.                  |
| `source:local:knowledge-governance` | owner-document   | [Knowledge Governance](../governance/knowledge-governance.md)                                                                                             | current branch revision            | `claim:knowledge-rubric:mechanism-separation`                                        | Provider-neutral lifecycle; no project-specific threshold.              |
| `source:local:engineering-rubric`   | owner-document   | [Engineering Rubric Operation Governance](../../agent-loop/assessment/engineering-evaluation/rubric-operation/engineering-rubric-operation-governance.md) | current branch revision            | `claim:knowledge-rubric:mechanism-separation`, `claim:knowledge-rubric:rsi-outcomes` | General rubric model; this page supplies knowledge specialization.      |
| `source:local:context-assessment`   | owner-document   | [Knowledge Context Assessment Contract](../../agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/contract.md)               | current branch revision            | `claim:knowledge-rubric:stage-activation`                                            | Existing v1 assesses need sufficiency, not all lifecycle stages.        |
| `source:local:repository-policy`    | owner-document   | [Knowledge Repository Policy](../governance/knowledge-repository-policy.md)                                                                               | current branch revision            | `claim:knowledge-rubric:stage-activation`                                            | Publication policy; semantic truth remains reviewed.                    |
| `source:local:context-bias`         | owner-document   | [Contextual knowledge and repository bias control](../governance/contextual-knowledge-and-repository-bias-control.md)                                     | v1                                 | `claim:knowledge-rubric:projection-boundary`                                         | Does not define a machine rubric assessment.                            |
| `source:local:knowledge-context`    | owner-document   | [Knowledge Context Contract](../../agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md)                                     | current branch revision            | `claim:knowledge-rubric:projection-boundary`                                         | Machine record boundaries; no semantic acceptance.                      |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `bounded contract implementation owner; independent representative-population reviewer pending`
- Method: `primary-source applicability review, local responsibility reconciliation, closed profile/schema validation, digest-bound fixture, and adversarial checker tests`
- Residual uncertainty: `no independently labelled publication/retrieval cohort, affected-viewpoint pilot, live consumption receipt population, calibrated threshold, or hard-gate promotion evidence`

## Stage And Timing Model

| Stage                        | Apply rubric after                                        | Activate semantic criteria for                                                     | Do not infer                      |
| ---------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------------- |
| `intake`                     | purpose, owner, target, risk and candidate placement bind | identity, responsibility, reusable-versus-project placement, purpose/applicability | that a page should be created     |
| `source_assurance`           | candidate claims and source records exist                 | source quality, provenance, counterevidence, facets, bias coverage, freshness      | truth from source count           |
| `pre_publication`            | deterministic page and link checks pass                   | placement, reviewability, representation, conflict, freshness, independent review  | publication acceptance            |
| `projection_composition`     | immutable sources and purpose are bound                   | applicability, derivation, transformation fidelity, omissions, budget, dissent     | source ownership transfer         |
| `retrieval_selection`        | typed retrieval observation and candidates exist          | need coverage, negative evidence, freshness, conflict, unsafe selection, focus     | confidence from rank              |
| `execution_context_assembly` | exact Projection, consumer, risk and budget bind          | consumer fit, compression, omission, injection/privacy and required coverage       | execution admission               |
| `post_use_observation`       | delivered/applied/accepted states are observed separately | outcome join, correction, harm, negative transfer, retained benefit, disagreement  | value from delivery or use alone  |
| `feedback_refresh`           | feedback targets an exact item/context revision           | durable change need, refresh route, recurrence, drift, no-change and quarantine    | source mutation or successor work |

These stages classify evidence. Publication and change state remain in their
existing lifecycle owners.

## Mechanism Selection

Use deterministic checks for schema, ID uniqueness, index membership, links,
portable locators, sensitive patterns, ref/digest equality, exact criterion
sets, expiry, budget arithmetic, and no-effect constants. Use state machines
for draft, validation, publication, supersession, archive, retry, and rollback.
Use graph algorithms for typed relation closure and cycles. Use a rubric only
for contextual meaning, evidence adequacy, applicability, conflict
materiality, representation, transformation fidelity, consumer fitness,
negative transfer, and bounded tradeoffs.

A test validates these mechanisms; it must not become the semantic rule that
defines whether a claim is true or useful.

## Rubric Composition

Resolve the profile in this order:

```text
protected common criteria active at stage
  -> project/domain/source-policy specialization
  -> consumer and risk-specific evidence floors
  -> expiring user/task criteria from cited basis evidence
  -> exact active criterion set
```

Task criteria may be qualifying, comparative, or observational. They must cite
current sources, constraints, bias concerns, or feedback; remain purpose-bound;
expire inside the assessment window; and cannot delete protected criteria or
weaken evidence floors. A user preference may change presentation, emphasis,
or a comparison among protected-eligible options, but not truth, authority,
privacy, safety, provenance, conflict, freshness, publication, or effect.

Reduce mandatory and qualifying evidence first. One mandatory failure is
`blocked`. Missing, partial, conflicting, or under-evidenced required criteria
are `require_context`. Only a complete protected sequence is
`eligible_report_only`. Comparative and observational criteria cannot offset
an earlier failure. No total, average, weight, rank, vote, document count, or
model agreement acts as a universal score.

## Stage-Compatible Candidate Routes

| Candidate route                 | Typical stage                                   | Separate owner                             |
| ------------------------------- | ----------------------------------------------- | ------------------------------------------ |
| `continue_draft`                | intake, source assurance, publication           | candidate author                           |
| `source_review_candidate`       | source assurance                                | source/domain/contradiction reviewer       |
| `publication_candidate`         | pre-publication                                 | validator and publication owner            |
| `projection_revision_candidate` | Projection composition                          | Projection composer                        |
| `retrieval_recompose_candidate` | retrieval selection                             | retriever and context assessment owner     |
| `context_reassembly_candidate`  | Execution Context assembly                      | context assembler                          |
| `feedback_review_candidate`     | post-use observation                            | feedback assessment owner                  |
| `knowledge_change_candidate`    | post-use or refresh                             | change-set validator and publication owner |
| `refresh_candidate`             | feedback/maintenance                            | freshness and maintenance owner            |
| `request_context`               | any incomplete required stage                   | current assessment owner                   |
| `quarantine`                    | integrity, privacy, safety or authority failure | security/privacy/evidence-custody owner    |
| `no_change`                     | outcome/refresh with no supported change        | feedback decision owner                    |

A route is a report-only candidate, never the routed effect.

## Metrics And Observations

Keep dimensions separate and bind every result to population, window, profile,
target, and evaluator revisions. Important observations include:

- stage applicability and criterion evidence coverage;
- claim/source traceability and counterevidence coverage;
- context-facet coverage and representation gaps;
- independently labelled required-claim recall and unsafe selection;
- material omission and transformation-loss cases;
- accepted-outcome joins and negative transfer;
- false allow, false block, abstention, and assessor disagreement;
- correction recurrence and profile drift; and
- assessment latency and evaluation resource units.

Missing or zero denominators are unavailable. Activity, page count, citations,
retrieval score, use count, tokens, or low latency do not establish value.

## RSI And Calibration

Treat the profile, stage map, criterion definitions, evidence floors, route
catalog, metric semantics, checker, evaluator, and holdout as reusable
artifacts. Build independently labelled cases across both knowledge surfaces
and every stage. Include positive, negative, ambiguous, stale, conflicted,
missing-source, cultural-linguistic, inaccessible, poisoned, lossy,
over-budget, correction, negative-transfer, and no-change cases.

Compare baseline and candidate on the same frozen cases. Preserve per-stage and
per-group false allow/block, abstention, disagreement, correction, outcome,
latency, cost, and drift evidence. A changed rubric cannot create its own
labels, validate itself, choose promotion, and activate its own hard gate.
Promotion requires a named owner and population, thresholds, migration,
compatibility, expiring waiver, rollback, monitoring, and independent
acceptance of the exact revision.

## Projection And Execution-Context Boundary

A maintained project page in `docs/reference` is a project-purpose Projection
over reusable claims and owner sources. A `knowledge-projection/v1` is its exact
machine sibling when roles, derivation, phase view, or cross-consumer reuse
matters. An `execution-context/v1` is a narrower consumer delivery with order,
compression, omissions, budget, safety, and expiry. Rubric assessments bind
these revisions but do not embed raw content or merge their ownership.

## Relationships

- `knowledge:governance:repository-policy`
- `knowledge:governance:contextual-knowledge-bias-control`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:knowledge-projection-contextualization`
- `knowledge:architecture:engineering-decision-rubrics-reuse`
- `knowledge:operation:work-completion-contextual-feedback`

## Retrieval Cues

`knowledge rubric`, `reference rubric`, `publication rubric`, `projection
rubric`, `retrieval selection rubric`, `execution context rubric`, `knowledge
bias coverage`, `knowledge RSI`, `refresh rubric`, `negative transfer`.

## Unknowns And Conflicts

- Deterministic validation cannot prove prose truth, applicability,
  representativeness, reviewer independence, or downstream usefulness.
- More sources can improve coverage while increasing conflict, context cost,
  transformation loss, and reviewer burden.
- One project Projection may appropriately omit general knowledge for its
  purpose; omission becomes failure only when it is material and untreated.
- The current profile and fixture have no representative live labels or
  runtime consumption outcomes.

## Invalidation And Refresh

Refresh on knowledge/reference responsibility, source policy, profile, stage,
criterion, metric, checker, publication, Projection, retrieval, context,
privacy, bias concern, feedback, correction, outcome, population, evaluator,
or hard-gate policy change. Reassess whenever target or source digests change.

## Non-Authority Boundary

This procedure cannot create or publish a page, accept a claim, select work,
mutate a source/index/corpus, materialize or apply context, approve migration,
promote a hard gate, or authorize an effect.

## Change History

- 2026-08-24: Added stage-bound lifecycle criteria, mechanism separation,
  protected/task composition, candidate routing, observations, and rubric RSI.
