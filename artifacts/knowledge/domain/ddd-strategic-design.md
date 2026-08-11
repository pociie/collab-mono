# DDD Strategic Design And Domain Vision

## Knowledge Identity

- Knowledge ID: `knowledge:domain:ddd-strategic-design`
- Knowledge type: `concept`
- Status: `current`
- Scope: `strategic Domain-Driven Design concepts used in project architecture`
- Owners: `domain architecture and product/domain decision owners`
- Tags: `DDD, Core-Domain, Generic-Subdomain, Bounded-Context, Ubiquitous-Language, Domain-Vision-Statement`
- Last reviewed: `2026-08-12`
- Review cadence: `365 days or on product/domain-boundary change`
- Content revision: `Eric Evans DDD Reference 2015 baseline`

## Summary

DDD focuses development on the Core Domain, explores models through
collaboration between domain and software practitioners, and uses a Ubiquitous
Language inside explicit Bounded Contexts. A Domain Vision Statement is a
short, revisable description of the Core Domain and its differentiating value.
It guides focus across contexts without replacing detailed models, a Context
Map, product authority, or architecture decisions.

## Scope And Applicability

This page interprets Eric Evans' official DDD Reference for this repository's
strategic design work. It does not claim that current directory labels prove a
business subdomain classification. Validate product value with domain experts
and current owner documents before changing the boundary map or package roles.

## Knowledge Claims

| Claim ID                       | Kind      | Statement                                                                                                                                                                                                                       | Confidence | Source refs                                                                                 |
| ------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------- |
| `claim:ddd:summary`            | fact      | DDD centers on the Core Domain, collaborative model exploration, and a Ubiquitous Language within an explicitly Bounded Context.                                                                                                | high       | `source:evans:ddd-reference`                                                                |
| `claim:ddd:bounded-context`    | fact      | A Bounded Context states where a model is defined and applicable; model expressions only have meaning in context.                                                                                                               | high       | `source:evans:ddd-reference`                                                                |
| `claim:ddd:vision`             | fact      | A Domain Vision Statement is about one page, describes the Core Domain and value proposition, excludes non-differentiating aspects, balances diverse interests, stays narrow, and is revised as insight grows.                  | high       | `source:evans:ddd-reference`                                                                |
| `claim:ddd:vision-limit`       | fact      | A vision statement identifies the Core Domain broadly but does not by itself identify every core model element.                                                                                                                 | high       | `source:evans:ddd-reference`                                                                |
| `claim:ddd:repository-mapping` | inference | The repository's `core-domain`, `generic-sub-domain`, and `supporting-domain` paths are architecture classifications that must be justified by current product value and context evidence; their names alone are not DDD proof. | high       | `source:local:project-structure`, `source:local:boundary-map`, `source:evans:ddd-reference` |

## Sources And Provenance

| Source ID                        | Authority        | Locator                                                                                                                           | Revision or observation                                           | Supports                                                                                                                       | Limitations                                                                         |
| -------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `source:evans:ddd-reference`     | primary-external | [Eric Evans, Domain-Driven Design Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf) | March 2015 PDF, especially pp. 2–3 and 40–43; observed 2026-08-12 | `claim:ddd:summary`, `claim:ddd:bounded-context`, `claim:ddd:vision`, `claim:ddd:vision-limit`, `claim:ddd:repository-mapping` | Pattern summary, not a substitute for the full books or domain discovery.           |
| `source:local:project-structure` | owner-document   | [Project Structure](../../../docs/architecture/project-structure.md)                                                              | current branch revision                                           | `claim:ddd:repository-mapping`                                                                                                 | Describes current technical placement, not independently verified product strategy. |
| `source:local:boundary-map`      | owner-document   | [`module-boundary-map.mjs`](../../../config/project-structure/module-boundary-map.mjs)                                            | current branch revision                                           | `claim:ddd:repository-mapping`                                                                                                 | Machine boundary registry; it does not contain the entire domain rationale.         |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `DDD source and repository applicability reviewer`
- Method: `official DDD Reference page-level check plus local structure/boundary comparison`
- Residual uncertainty: `a current product-approved Domain Vision Statement and explicit value evidence are not created by this theory page`

## Domain Vision Statement Practice

Create a Domain Vision Statement early and revise it when domain insight or
product value changes. Keep it short enough to be read without studying the
model. It should answer:

- Who benefits and which interests must be balanced?
- What is the Core Domain in broad terms?
- Which differentiating capability or value proposition justifies investment?
- What is intentionally excluded because it is generic, supporting, or not a
  differentiator?
- Which observations would invalidate or materially revise the statement?

Do not turn it into a feature list, roadmap, architecture style catalog,
bounded-context inventory, KPI dashboard, or immutable mission slogan. The
statement informs prioritization; Highlighted Core, models, code, Context Maps,
ADRs, and owner documents provide more specific evidence.

### Minimal Template

```text
For <beneficiaries and affected interests>,
the <Core Domain> enables <differentiating outcome/value>
by <domain capability or insight>.
Unlike <generic or existing alternative>, it focuses on <distinction>.
It does not own <explicit exclusions>.
Revise when <value, model, stakeholder, or evidence triggers> change.
```

The wording is a local authoring aid, not text from the DDD Reference.

## Strategic Concept Boundaries

| Concept                 | Owns                                                                                          | Does not prove                                                 |
| ----------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Core Domain             | the project's differentiating model and highest modeling investment                           | that every technically central component is core               |
| Generic Subdomain       | necessary but non-differentiating capability that may use established/off-the-shelf solutions | that low priority means low operational risk                   |
| Bounded Context         | the boundary within which one model and language apply                                        | organizational or deployment isolation by itself               |
| Ubiquitous Language     | shared model language used in speech, writing, diagrams, and code inside the context          | one global vocabulary across contexts                          |
| Context Map             | explicit relationships and translations among model contexts                                  | automatic agreement or dependency safety                       |
| Domain Vision Statement | broad focus and differentiating value across interests                                        | detailed core elements, implementation, or decision acceptance |

## Relationships

- `knowledge:architecture:characteristics-tradeoffs`
- `knowledge:architecture:decision-records`
- [Module Operating Model](../../../docs/architecture/module-operating-model.md)
- [Ubiquitous Language Governance](../../loop-architecture/core/ubiquitous-language-governance.md)

## Retrieval Cues

`Domain Vision Statement`, `Core Domain`, `value proposition`, `DDD`, `strategic
design`, `Bounded Context`, `Ubiquitous Language`, `Context Map`, `Generic
Subdomain`, `supporting domain`, `domain prioritization`.

## Unknowns And Conflicts

The DDD Reference uses “Generic Subdomains”; this repository also distinguishes
supporting domains as an operating classification. Preserve that project
specialization explicitly rather than attributing every local label to the
reference. Product owners must supply the current value judgment.

## Invalidation And Refresh

Refresh when the official reference changes, the project adopts a different
strategic DDD source, the boundary map changes meaning, or a product-approved
Domain Vision changes Core Domain value. Re-review before any broad context or
package reclassification.

## Non-Authority Boundary

This page does not declare the project's Core Domain, approve a Domain Vision,
rename packages, change the boundary map, or prioritize a roadmap.

## Change History

- 2026-08-12: Added official-reference-based DDD and Domain Vision guidance
  with repository applicability limits.
