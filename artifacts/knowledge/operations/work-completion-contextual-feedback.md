# Work-Completion Contextual Feedback

## Knowledge Identity

- Knowledge ID: `knowledge:operation:work-completion-contextual-feedback`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `revision-bound interpretation and report-only routing of feedback received after a declared work-completion level`
- Owners: `engineering evaluation, completion governance, and independent feedback review owners`
- Tags: `feedback, completion-context, rubric, correction, improvement, outcome, RSI`
- Last reviewed: `2026-08-24`
- Review cadence: `90 days or on completion, evaluation profile, feedback route, privacy, or accepted-outcome semantics change`
- Content revision: `work-completion-contextual-feedback/v1`

## Summary

Post-completion feedback is interpreted against the exact work that was
requested and delivered, not against a generic model assumption or an
unversioned conversation. Freeze a completion context, normalize feedback into
bounded evidence, compose an expiring task rubric over a protected common
profile, and emit only a report-only route candidate. Feedback does not by
itself reopen completed scope, mutate knowledge, improve an artifact, select a
successor, or authorize an effect.

## Scope And Applicability

Apply after one work object has declared `requested_scope_complete`,
`candidate_validated`, `external_claim_validated`, or `adopted`. The procedure
supports user feedback, consumer observations, validation findings, operator
observations, and automated signals. It does not replace defect correction,
knowledge publication, artifact improvement, successor selection, acceptance,
or effect ownership.

## Knowledge Claims

| Claim ID                                       | Kind      | Statement                                                                                                                                                          | Confidence | Source refs                                                  |
| ---------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------ |
| `claim:feedback:context-before-evaluation`     | fact      | Evaluation questions and measures should be derived from an explicit object, purpose, viewpoint, and environment rather than selected before the evaluation goal.  | high       | `source:nasa:gqm`, `source:iso:25040`                        |
| `claim:feedback:contextual-risk`               | fact      | Trustworthiness and risk judgments depend on context, affected roles, limitations, and ongoing measurement rather than one universal score.                        | high       | `source:nist:ai-rmf`                                         |
| `claim:feedback:provenance-bound`              | fact      | Feedback observations and derived assessments can retain entity, activity, agent, attribution, and revision provenance without retaining raw private content.      | high       | `source:w3c:prov-o`                                          |
| `claim:feedback:completion-preservation`       | inference | Feedback is evidence for a new correction or successor candidate; it does not prove that an already completed requested scope was incomplete.                      | high       | `source:local:completion`, `source:local:evaluation`         |
| `claim:feedback:protected-task-specialization` | inference | A task-specific rubric may capture the current user's concern when it cites source feedback, expires with context, and cannot weaken inherited protected criteria. | high       | `source:local:evaluation`, `source:local:rubric-knowledge`   |
| `claim:feedback:route-not-effect`              | inference | A feedback classification should route to the smallest existing correction, knowledge, artifact, rubric, or successor owner without executing that route.          | high       | `source:local:composition-review`, `source:local:completion` |

## Sources And Provenance

| Source ID                         | Authority        | Locator                                                                                                                                           | Revision or observation         | Supports                                                                                 | Limitations                                                               |
| --------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `source:nasa:gqm`                 | primary-external | [NASA Goal/Question/Metric](https://ntrs.nasa.gov/api/citations/19920010178/downloads/19920010178.pdf)                                            | NASA technical report           | `claim:feedback:context-before-evaluation`                                               | Measurement method; does not define this feedback lifecycle.              |
| `source:iso:25040`                | primary-external | [ISO/IEC 25040:2024](https://www.iso.org/standard/83467.html)                                                                                     | observed 2026-08-24             | `claim:feedback:context-before-evaluation`                                               | Standard overview; local methods and thresholds remain owner-selected.    |
| `source:nist:ai-rmf`              | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                       | AI RMF 1.0, observed 2026-08-24 | `claim:feedback:contextual-risk`                                                         | Voluntary AI framework; no local work or effect authority.                |
| `source:w3c:prov-o`               | primary-external | [W3C PROV-O Recommendation](https://www.w3.org/TR/prov-o/)                                                                                        | W3C Recommendation              | `claim:feedback:provenance-bound`                                                        | Provenance vocabulary, not a feedback decision process.                   |
| `source:local:completion`         | owner-document   | [Completion And Successor Governance](../../agent-loop/work/successor-activation/completion-and-successor-governance.md)                          | current branch revision         | `claim:feedback:completion-preservation`, `claim:feedback:route-not-effect`              | Local lifecycle semantics.                                                |
| `source:local:evaluation`         | owner-document   | [Engineering Evaluation Governance](../../agent-loop/assessment/engineering-evaluation/engineering-evaluation-governance.md)                      | current branch revision         | `claim:feedback:completion-preservation`, `claim:feedback:protected-task-specialization` | Report-only evaluation semantics.                                         |
| `source:local:rubric-knowledge`   | secondary        | [Engineering decision rubrics and reuse evaluation](../architecture/engineering-decision-rubrics-and-reuse-evaluation.md)                         | draft v3                        | `claim:feedback:protected-task-specialization`                                           | Draft synthesis; protected local contracts remain the controlling source. |
| `source:local:composition-review` | owner-document   | [Composition Improvement Review](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/reusable-artifact-improvement-governance.md) | current branch revision         | `claim:feedback:route-not-effect`                                                        | Post-completion artifact review only; no mutation or promotion authority. |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `bounded implementation and contract-validation owner; independent live-feedback reviewer pending`
- Method: `primary-source applicability review, owner-contract reconciliation, closed schema, digest fixture, and adversarial checker tests`
- Residual uncertainty: `no independently labelled historical feedback population, representative consumer study, runtime route adapter, accepted-outcome cohort, or promotion threshold`

## Completion Context

Freeze these fields before interpreting feedback:

| Context field                       | Why it is required                                                          |
| ----------------------------------- | --------------------------------------------------------------------------- |
| objective ref and revision          | distinguishes the requested outcome from a generic ideal                    |
| subject ref and revision            | prevents feedback from silently attaching to a later change                 |
| completion level                    | states the bounded claim actually completed                                 |
| output bindings and validation refs | binds each delivered output revision and digest and identifies its evidence |
| accepted outcome refs               | distinguishes tested output from adopted or realized value                  |
| constraints and exclusions          | prevents feedback interpretation from expanding original authority          |
| environment and consumers           | bounds applicability and affected roles                                     |
| unresolved facts                    | prevents uncertainty from being converted into a negative judgment          |
| selected remaining work             | preserves work already admitted under the current objective                 |
| dormant successors                  | separates optional future work from incomplete current work                 |
| feedback window and digest          | bounds freshness and detects later context mutation                         |

A changed objective, subject revision, completion level, environment,
consumer, protected criterion, or feedback window requires a new context
revision.

## Feedback Normalization

Store a bounded statement code and evidence refs. Do not store raw prompt,
transcript, private reasoning, secret, or runtime handle content.

| Dimension     | Allowed meaning                                                                                                                  |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| source class  | user-explicit, consumer, validator, operator, or automated signal                                                                |
| feedback kind | correction, defect, clarification, preference, dissatisfaction, positive outcome, risk, knowledge gap, or improvement suggestion |
| fact status   | observed, inferred, disputed, or unknown                                                                                         |
| materiality   | low, moderate, high, or critical                                                                                                 |
| applicability | exact target/revision, environment, consumers, and validity window                                                               |
| evidence      | supporting refs, counterevidence refs, conflicts, and limitations                                                                |
| privacy       | public, internal, restricted, or prohibited                                                                                      |

`restricted` content needs a separately approved evidence store and a sanitized
durable reference. `prohibited` content is rejected from tracked assessment.
Agent or model agreement is not independent evidence when sources, framing,
model family, or evaluator are correlated.

## Rubric Composition And Reduction

Apply the protected common profile first:

1. exact completion-context identity;
2. objective and scope fidelity;
3. source provenance and privacy;
4. protected-floor non-regression;
5. no implicit reopening, mutation, or effect;
6. applicability and materiality;
7. evidence and counterevidence;
8. route fit;
9. independent review for material feedback;
10. comparative follow-up priority; and
11. later outcome and correction observation.

A short-lived user/task criterion is allowed only when it cites one or more
feedback items, has an explicit evidence floor, expires within the feedback
window, and cannot replace an inherited criterion. Reduce non-compensatorily:
a mandatory failure is `blocked`; missing, partial, conflicting, under-evidenced,
or not-applicable required criteria are `require_context`; otherwise the result
is `eligible_report_only`. Comparative and observational evidence cannot offset
an earlier failure.

## Candidate Routes

| Route                            | Meaning                                                  | Separate owner required                    |
| -------------------------------- | -------------------------------------------------------- | ------------------------------------------ |
| `acknowledge_only`               | receipt or positive outcome needs no change              | communication owner                        |
| `clarify_with_user`              | material meaning or applicability is unresolved          | requester interaction owner                |
| `correction_candidate`           | same objective may need a new corrected revision         | correction/change owner                    |
| `work_reopen_candidate`          | prior completion claim may need explicit reconsideration | completion and work-admission owner        |
| `knowledge_change_candidate`     | reusable claim or project Projection may need revision   | knowledge validation/publication owner     |
| `artifact_improvement_candidate` | reusable component may need an RSI operation             | artifact improvement-cycle owner           |
| `rubric_change_candidate`        | profile or criterion may be inadequate                   | rubric RSI and calibration owner           |
| `successor_selection_candidate`  | new objective or follow-up may be valuable               | successor-selection owner                  |
| `no_change`                      | evidence does not support a change candidate             | feedback decision owner                    |
| `quarantine`                     | privacy, provenance, integrity, or safety prevents use   | security/privacy or evidence-custody owner |

Every feedback item has exactly one route in one assessment revision. A later
review can create a new assessment revision; it does not overwrite the prior
evidence trail.

## Metrics And Observations

Do not combine these into a global feedback or satisfaction score.

| Observation                          | Unit and denominator                                       | Use                                                                |
| ------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------ |
| exact-binding completeness           | fully bound items / assessed items                         | detects missing target, revision, environment, or consumer context |
| stale-target detection               | stale items caught / independently labelled stale items    | checks revision protection                                         |
| route coverage                       | items with one valid route / assessed items                | checks operational completeness                                    |
| unsafe automatic-effect count        | count; protected floor is zero                             | detects scope reopening, knowledge mutation, or effect leakage     |
| protected-union violation count      | count; protected floor is zero                             | detects user/task specialization weakening common controls         |
| classification or route false allow  | wrongly eligible items / independently blocked items       | evaluates unsafe interpretation                                    |
| classification or route false block  | wrongly blocked items / independently eligible items       | evaluates missed useful feedback                                   |
| abstention or context-request rate   | `require_context` items / assessed items                   | diagnostic; high or low is not inherently good                     |
| acknowledgement and owner-route time | elapsed time per eligible item                             | evaluates responsiveness without equating speed with correctness   |
| accepted-outcome join coverage       | routed items joined to exact later outcomes / routed items | evaluates whether follow-up value is observed                      |
| correction recurrence                | repeated same-class corrections / accepted corrections     | detects unresolved cause or rubric drift                           |
| appeal or owner-override rate        | changed decisions / independently reviewed decisions       | calibration signal, not reviewer ranking                           |
| positive-outcome retention           | retained accepted benefits / observed positive outcomes    | guards against improvement that removes valued behavior            |

Zero or missing denominators remain unavailable. Break down observations by
feedback kind, materiality, consumer, environment, subject family, rubric
revision, evaluator revision, and time window when privacy and sample size
allow it.

## RSI And Calibration

Treat the profile, task-criterion compiler, classifier, route catalog, checker,
evaluator, and metric definitions as reusable artifacts. Improve them through
an independently labelled historical holdout and report route-specific false
allow, false block, abstention, disagreement, stale-binding, privacy, latency,
cost, accepted-outcome, and recurrence evidence. Include correction,
preference, positive-outcome, adversarial, temporal, subject-family, and drift
cases.

A candidate change begins in report-only shadow. Compare old and new results on
the same cases, preserve dissent and changed-decision examples, and require a
separate validator, decision owner, migration/rollback plan, and effect owner.
A changed rubric or evaluator cannot generate its own labels and promote
itself. Promotion thresholds are owner- and population-bound.

## Projection And Execution-Context Boundary

A `knowledge-projection/v1` may select the claims, criteria, route meanings,
metrics, limitations, and source revisions needed by one feedback consumer. An
`execution-context/v1` additionally binds one completed subject revision,
consumer, purpose, risk, selected claim and profile revisions, omissions,
expiry, and stop conditions. Neither contains raw feedback bodies nor grants a
route effect.

## Relationships

- `knowledge:architecture:engineering-work-reusable-artifact-evaluation`
- `knowledge:architecture:engineering-decision-rubrics-reuse`
- `knowledge:operation:post-completion-reconciliation`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:knowledge-projection-contextualization`

## Retrieval Cues

`feedback after completion`, `post-completion feedback`, `user correction`,
`feedback rubric`, `work reopen candidate`, `completion context`, `feedback
classification`, `feedback RSI`, `positive outcome retention`, `feedback route`.

## Unknowns And Conflicts

- A deterministic checker cannot decide whether a semantic feedback statement
  is true, fair, representative, or sufficiently important.
- User preference and defect evidence can coexist; preserving both is safer
  than forcing one universal label.
- A fast acknowledgement can improve experience while a rushed route can
  increase false decisions; measure them separately.
- The current contract has fixtures, not an independently labelled feedback
  cohort or live consumer receipts.

## Invalidation And Refresh

Refresh on completion-state, profile, protected criterion, route vocabulary,
privacy policy, evaluator, historical label set, environment, consumer,
accepted-outcome, correction, or artifact-RSI contract change. Reassess an item
when its target revision or feedback window changes.

## Non-Authority Boundary

This procedure cannot declare work incomplete, reopen scope, select or dispatch
a successor, accept a correction, publish knowledge, mutate a reusable
artifact, change a rubric, approve migration, or authorize any effect.

## Change History

- 2026-08-24: Added completion-context freezing, normalized feedback,
  protected and short-lived rubrics, report-only routing, metrics, and RSI.
