# Architecture Characteristics And Tradeoffs

## Knowledge Identity

- Knowledge ID: `knowledge:architecture:characteristics-tradeoffs`
- Knowledge type: `decision-context`
- Status: `current`
- Scope: `project-wide software and agent-system architecture evaluation`
- Owners: `architecture governance and affected domain decision owners`
- Tags: `architecture, quality-attribute, scenario, tradeoff, ATAM, emergent-value`
- Last reviewed: `2026-08-12`
- Review cadence: `180 days or on engineering operating-model change`
- Content revision: `authoritative-source baseline 2026-08-12`

## Summary

Architecture characteristics are contextual, measurable qualities that shape
structure and operation. This page supplies a repeatable way to discover them,
express them as scenarios, identify sensitivity and tradeoff points, and record
secondary value or new risk created by combinations. It is a decision aid, not
a universal ranking.

## Scope And Applicability

Use this page for product modules, loop architecture, agent systems, delivery
flows, and tool integrations. The project's current product/domain value and
Tier 0–3 priorities come from owner documents. ISO/IEC 25010 is a coverage
reference; SEI ATAM/QAW supplies scenario and tradeoff methods. Neither chooses
the project's priorities.

## Knowledge Claims

| Claim ID                   | Kind      | Statement                                                                                                                                                       | Confidence | Source refs                                         |
| -------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------- |
| `claim:arch:quality-model` | fact      | ISO/IEC 25010:2023 defines a nine-characteristic product quality model for specifying, measuring, and evaluating ICT and software quality across the lifecycle. | high       | `source:iso:25010-2023`                             |
| `claim:arch:scenario`      | fact      | A quality-attribute scenario makes a quality concern testable through source, stimulus, environment, affected artifact, response, and response measure.         | high       | `source:sei:qaw`, `source:sei:quality-scenarios`    |
| `claim:arch:tradeoff`      | fact      | ATAM evaluates architecture against business-driven quality goals and records risks, non-risks, sensitivity points, and tradeoff points.                        | high       | `source:sei:atam`                                   |
| `claim:arch:context`       | fact      | Trust characteristics can interact and require transparent, context-sensitive balancing with diverse stakeholder input.                                         | high       | `source:nist:ai-rmf`                                |
| `claim:arch:composition`   | inference | A useful secondary value claim requires an explicit mechanism, measurable outcome, and failure mode; listing two desirable qualities does not prove synergy.    | high       | `source:sei:atam`, `source:local:engineering-model` |

## Sources And Provenance

| Source ID                        | Authority        | Locator                                                                                                            | Revision or observation                  | Supports                                        | Limitations                                                                                |
| -------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `source:iso:25010-2023`          | primary-external | [ISO/IEC 25010:2023](https://www.iso.org/standard/78176.html)                                                      | edition 2, 2023-11; observed 2026-08-12  | `claim:arch:quality-model`                      | Public abstract confirms model purpose and size; the full standard is not reproduced here. |
| `source:sei:atam`                | primary-external | [SEI ATAM collection](https://www.sei.cmu.edu/library/architecture-tradeoff-analysis-method-collection/)           | collection observed 2026-08-12           | `claim:arch:tradeoff`, `claim:arch:composition` | Full ATAM is facilitated and broader than this lightweight review.                         |
| `source:sei:qaw`                 | primary-external | [SEI Quality Attribute Workshops](https://www.sei.cmu.edu/library/quality-attribute-workshops-qaws-third-edition/) | CMU/SEI-2003-TR-016; observed 2026-08-12 | `claim:arch:scenario`                           | Method guidance; project measures still require stakeholder agreement.                     |
| `source:sei:quality-scenarios`   | primary-external | [Deriving Architectural Tactics](https://www.sei.cmu.edu/documents/704/2003_005_001_14213.pdf)                     | CMU/SEI-2003-TR-004; observed 2026-08-12 | `claim:arch:scenario`                           | Examples reflect the publication period; the six-part structure remains applicable.        |
| `source:nist:ai-rmf`             | primary-external | [NIST AI RMF 1.0](https://doi.org/10.6028/NIST.AI.100-1)                                                           | NIST AI 100-1; observed 2026-08-12       | `claim:arch:context`                            | Applies directly to AI risk; broader software use is an analogy.                           |
| `source:local:engineering-model` | owner-document   | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)                           | current branch revision                  | `claim:arch:composition`                        | Project-specific priorities may change.                                                    |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `architecture evidence reviewer`
- Method: `ISO coverage check, SEI method comparison, NIST AI-specific applicability review, local owner-document reconciliation`
- Residual uncertainty: `the project's actual characteristic priority changes by domain, scenario, and decision owner`

## Characteristic Discovery And Scenario

Start from business/domain value, loss scenarios, constraints, and operational
evidence. Use a catalog only to find omissions. For each driving concern write:

```text
source -> stimulus -> environment -> affected artifact -> response -> measure
```

Example: “When an external provider is unavailable during a knowledge lookup,
the composition adapter excludes provider-dependent claims, preserves local
owner documents, and emits an explicit degraded-context receipt within the
agreed latency.” The response measure and latency must be chosen by the owner;
the prose alone is not a requirement.

Useful project evaluation axes include functional/domain correctness,
reliability, safety, security/privacy, performance efficiency, compatibility,
interaction capability, maintainability/modifiability, testability,
observability, portability/flexibility, reproducibility, and cost. These are a
prompt set, not a fixed order or a claim that every axis is independent.

## Tradeoff Review

For every option record:

1. the business/domain goal and affected stakeholders;
2. the quality scenarios and response measures;
3. the architectural tactic or mechanism;
4. characteristics strengthened and weakened;
5. sensitivity points where a small change has a large effect;
6. tradeoff points where one tactic affects several characteristics;
7. evidence, assumptions, reversibility, cost, and expiry;
8. a validation/fitness function and stop condition.

Common tensions to investigate, never assume, include consistency versus
availability under a stated failure model, performance versus isolation,
security/privacy versus diagnosability, autonomy versus cross-context
consistency, portability versus provider-specific leverage, and comprehensive
context versus retrieval latency/cost.

## Characteristic Combinations And Secondary Value

| Combination                                         | Mechanism                                                           | Candidate secondary value                            | Evidence to require                                  | Failure mode                                       |
| --------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------- |
| domain purity + ports + testability                 | business rules execute without concrete infrastructure              | faster safe model evolution and provider replacement | change-impact and adapter-replacement tests          | abstraction overhead without real substitution     |
| provenance + reproducibility + observability        | a result can be traced, replayed, and compared                      | reusable validation and faster diagnosis             | exact inputs/digests plus replay/trace evidence      | detailed logs that cannot reproduce the decision   |
| isolation + explicit ownership + reversibility      | writers cannot silently overlap and accepted work stays recoverable | parallel throughput with bounded integration risk    | claim, checkpoint, settlement, and rollback receipts | isolated worktrees still collide semantically      |
| least authority + auditability + fail-closed gates  | capability, permission, and effect receipts remain separate         | trustworthy automation and safer delegation          | denied-path tests and effect reconciliation          | bureaucracy without enforced capability boundaries |
| bounded context + ubiquitous language + context map | model meaning is cohesive locally and translations are explicit     | team autonomy without semantic ambiguity             | owner documents, dependency rules, consumer examples | duplicated concepts drift across contexts          |

These outcomes are hypotheses until measured in the relevant scenario. Record a
combination in an ADR only when its causal mechanism and expected evidence are
clear.

## ADR Use

Use the [ADR practice](architecture-decision-records.md) when a selected tactic
has durable consequences. The ADR should link the exact scenarios, tradeoffs,
sources, accepted owner, and revisit trigger.

## Relationships

- `knowledge:architecture:decision-records`
- `knowledge:domain:ddd-strategic-design`
- `knowledge:operation:evidence-cross-validation`
- [Architecture Characteristics compatibility reference](../../agents/engineering/references/architecture-characteristics.md)

## Retrieval Cues

`quality attribute`, `architecture characteristic`, `non-functional
requirement`, `ATAM`, `QAW`, `scenario`, `sensitivity point`, `tradeoff point`,
`emergent value`, `synergy`, `fitness function`, `architecture review`.

## Unknowns And Conflicts

Characteristic names overlap across standards and communities. Do not infer
equivalent definitions from matching labels. A project-specific scenario and
measure is stronger decision evidence than an unqualified category name.

## Invalidation And Refresh

Refresh on ISO quality-model revision, material SEI method revision, NIST AI
RMF revision for AI decisions, or changes to the engineering operating model.
Revalidate an individual claim whenever its domain, workload, threat model, or
stakeholder priority changes.

## Non-Authority Boundary

This page does not rank characteristics, approve an architecture, waive a
safety floor, accept an ADR, or authorize implementation.

## Change History

- 2026-08-12: Added source-backed characteristic, scenario, tradeoff, and
  secondary-value guidance.
