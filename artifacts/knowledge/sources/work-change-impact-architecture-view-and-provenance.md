# Work Change Impact, Architecture Views, And Provenance

## Knowledge Identity

- Knowledge ID: `knowledge:source:work-change-impact-architecture-view-provenance`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `concern-specific work-change impact analysis, scenario evaluation, and successor provenance`
- Owners: `loop-architecture and knowledge owners`
- Tags: `work-change, architecture-view, scenario, impact, provenance, successor`
- Last reviewed: `2026-08-29`
- Review cadence: `180 days or on work-impact, structure-view, provenance, or receipt-contract change`
- Content revision: `work-change-impact-architecture-view-provenance/v1`
- Reuse role: `algorithm-design and evaluation evidence`

## Summary

Work-change impact should start from the actual change stimulus and current
work state, then derive concern-specific views. A preselected structure label
cannot substitute for objective, requirement, responsibility, dependency,
effect, acceptance, lifecycle, or evidence impact. Every derived decision and
receipt remains bound to the exact predecessor and successor provenance.

## Scope And Applicability

Use this analysis when a propagated change must be interpreted against active
work, affected concerns must be derived, or a successor revision and its
receipts must retain auditable lineage. It applies to work-impact algorithms,
Component selection, structure-view activation, and evaluation cases. It does
not prescribe one architecture viewpoint for every change and does not grant
execution, acceptance, or settlement authority.

## Source Findings

The [ISO/IEC/IEEE 42010 standard page](https://www.iso.org/standard/74393.html)
describes architecture descriptions in terms of stakeholder concerns,
viewpoints, views, and model kinds. Local inference: structure is one
conditional concern view. It is derived when affected work or the observed
environment requires it; it is not the initial or universal impact class.

The SEI
[ATAM technical report](https://resources.sei.cmu.edu/asset_files/TechnicalReport/2000_005_001_13706.pdf)
uses concrete scenarios to expose how architectural decisions respond to
change and quality stimuli. Local inference: propagated successor work is
compared to every current work item across independently inspectable semantic
dimensions, with explicit relations and evidence, before choosing a response.

[W3C PROV semantics](https://www.w3.org/TR/prov-sem/) distinguishes entities,
activities, agents, derivation, invalidation, communication, ordering, and
validity. Local inference: predecessor work, successor work, impact decisions,
invalidated evidence, owner acceptance, application, verification, and outcome
join are different revision-bound facts. A transport observation cannot replace
their lineage or validity constraints.

## Required Engineering Invariants

- Compare propagated work with current work-item semantics and lifecycle state
  before deriving Component or structure views.
- Preserve objective, outcome, requirement, concern, Bounded Context,
  responsibility, dependency, contract, capability, effect, acceptance,
  structure, lifecycle-state, and evidence impacts independently.
- Use exact overlap and declared relation evidence; preserve unknown and
  conflict instead of inventing a structural interpretation.
- Derive affected Component closure from affected work and the earliest native
  owner.
- Activate structure resolution only when affected work or current environment
  evidence requires it.
- Bind every operation and receipt to the same propagation identity and
  successor revision.
- Keep delivery, receiver alignment, owner acceptance, application,
  verification, accepted outcome, and settlement distinct.

## Evaluation Guidance

Use exact-output representative, order-equivalent, structural-change,
conflicting-relation, unchanged-work, stale-revision, and provider-field
negative cases. A stage-local mandatory failure cannot be compensated by a
later score. Measure false impact and stale rebinds only with exact current-work
and outcome joins.

## Knowledge Claims

| Claim ID                                    | Epistemic kind | Reusable roles        | Statement                                                                                                                                                      | Confidence | Source refs                                     |
| ------------------------------------------- | -------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------- |
| `claim:work-impact:concern-specific-views`  | fact/inference | interface, constraint | Work-change analysis derives concern-specific views from the actual stimulus and affected work instead of treating a preselected structure label as universal. | high       | `source:iso:42010`, `source:sei:atam`           |
| `claim:work-impact:scenario-first-analysis` | fact/inference | algorithm, evaluation | Concrete successor scenarios are compared with current work across independently inspectable semantic dimensions before choosing a disposition.                | high       | `source:sei:atam`, `source:iso:42010`           |
| `claim:work-impact:revision-bound-lineage`  | fact/inference | interface, rule       | Predecessor, successor, impact decision, invalidation, acceptance, application, verification, and outcome joins are distinct revision-bound provenance facts.  | high       | `source:w3c:prov-semantics`, `source:iso:42010` |

## Sources And Provenance

| Source ID                   | Authority        | Locator                                                                                         | Observation | Supports                                     | Limitations                                     |
| --------------------------- | ---------------- | ----------------------------------------------------------------------------------------------- | ----------- | -------------------------------------------- | ----------------------------------------------- |
| `source:iso:42010`          | primary-external | [ISO/IEC/IEEE 42010](https://www.iso.org/standard/74393.html)                                   | 2026-08-29  | concern, viewpoint, view, model kind         | page does not define repository Component order |
| `source:sei:atam`           | primary-external | [ATAM report](https://resources.sei.cmu.edu/asset_files/TechnicalReport/2000_005_001_13706.pdf) | 2026-08-29  | scenario-based architecture impact           | method grants no execution or acceptance        |
| `source:w3c:prov-semantics` | primary-external | [PROV semantics](https://www.w3.org/TR/prov-sem/)                                               | 2026-08-29  | derivation, invalidation, ordering, validity | semantics do not select a work disposition      |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `loop-architecture implementation owner against architecture-description, scenario-analysis, and provenance sources`
- Method: `source-to-dimension trace, counterexample review, exact-output cases, and non-authority boundary review`
- Residual uncertainty: `the cited sources do not select repository Component order, runtime ownership, or local acceptance policy`

## Relationships

- `knowledge:source:work-propagation-continuation-retry-failure`
- `knowledge:source:network-control-plane-conflict-propagation-models`
- [Adaptive Execution Control](../../loop-architecture/components/adaptive-execution-control/README.md)

## Retrieval Cues

`work change impact`, `architecture concern view`, `successor scenario`,
`current work comparison`, `component closure`, `structure view activation`,
`revision provenance`, `receipt lineage`.

## Unknowns And Conflicts

- A concern view can reveal several valid dispositions; the source material
  does not choose among local rebind, replan, hold, replace, or continue rules.
- Provenance records derivation and validity but does not prove semantic
  alignment or acceptance.
- Structure evidence can become material after the first comparison and must
  trigger reassessment rather than being permanently omitted.

## Invalidation And Refresh

Refresh on cited-standard revision, work-impact dimension or relation change,
Component-order change, structure-view contract change, provenance/receipt
change, or new counterexample evidence.

## Non-Authority Boundary

This analysis cannot select a work disposition, activate a Component, execute
an operation, accept an outcome, mutate work, or grant authority.

## Change History

- 2026-08-29: Added source-backed concern-view, scenario-impact, and successor-
  provenance constraints for work-change propagation.
