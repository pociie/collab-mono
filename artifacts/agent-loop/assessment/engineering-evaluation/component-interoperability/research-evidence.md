# Component Responsibility, Interoperability, And Rubric RSI Evidence

## Purpose

Use this source-backed evidence page when an engineering loop must evaluate a
reusable component, compatibility between components, an end-to-end
composition, or a rubric improvement candidate. It is research context for
this bounded package, not an acceptance threshold, runtime route, effect grant,
or proof that two components interoperated in production.

Publication into `artifacts/knowledge` is a separate repository-index and
verification operation after the shared checkout settles. This page therefore
does not claim a stable repository Knowledge ID.

## Knowledge Claims

| Claim ID                                    | Kind      | Statement                                                                                                                                                                                    | Confidence | Source refs                                           |
| ------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------- |
| `claim:interop:quality-model-not-threshold` | inference | A quality model helps check coverage across software, data, infrastructure, and communication elements, while response measures and thresholds remain context- and owner-bound.              | high       | `source:iso:25010`, `source:sei:qaw`                  |
| `claim:interop:view-correspondence`         | fact      | Architecture concerns require multiple viewpoints and correspondence relations rather than one universal architecture score.                                                                 | high       | `source:iso:42010`                                    |
| `claim:interop:scenario-grounding`          | fact      | Quality requirements become evaluable when grounded in stimulus, environment, affected artifact, response, and response measure.                                                             | high       | `source:sei:qaw`, `source:sei:atam`                   |
| `claim:interop:structure-not-semantics`     | inference | Schema validity establishes structural constraints but cannot alone prove semantic, behavioral, authority, lifecycle, or outcome compatibility.                                              | high       | `source:json-schema`, `source:openapi`, `source:pact` |
| `claim:interop:consumer-provider-bilateral` | fact      | Consumer expectations and provider behavior must both be verified with consistent matching semantics; one side passing is incomplete integration evidence.                                   | high       | `source:pact`                                         |
| `claim:interop:provenance-chain`            | fact      | Entity, activity, agent, use, generation, derivation, association, and delegation relations support portable provenance chains across systems.                                               | high       | `source:w3c:prov-o`                                   |
| `claim:interop:lifecycle-recursion`         | fact      | System lifecycle processes may be iterative, concurrent, and recursively applied to system elements from conception through retirement.                                                      | high       | `source:iso:15288`                                    |
| `claim:interop:runtime-monitoring`          | fact      | Pre-deployment evaluation cannot capture every real-world dynamic; functionality, operations, human factors, security, compliance, and downstream impacts need post-deployment monitoring.   | high       | `source:nist:ai-800-4`, `source:nist:ai-rmf`          |
| `claim:interop:rubric-no-self-promotion`    | inference | A rubric change needs frozen evaluators and populations, independent replay, a separate decision owner, migration, rollback, and outcome observation; it cannot validate and promote itself. | high       | `source:nist:ai-rmf`, `source:local:artifact-rsi`     |

## Research-Demand Rubric

Collect more external evidence only when a required claim is missing, stale,
conflicting, materially uncertain, or outside the evaluated environment.

| Demand                      | Required evidence                                                                                          | Escalation condition                               |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| component responsibility    | local owner, stable unit, must-not-own, representative consumer and failure evidence                       | responsibility collision or no exact owner         |
| structural interoperability | schema/dialect/version and producer/consumer fixtures                                                      | implementation- or dialect-dependent behavior      |
| semantic interoperability   | quality-attribute scenario, counterexample, domain owner, information-loss observation                     | structural pass with outcome disagreement          |
| behavioral interoperability | protocol state machine, retry/idempotency/timeout/partial cases                                            | ambiguous ordering or duplicate effect             |
| authority/effect            | capability/effect/target, policy, precheck, receipt, readback                                              | any uncertain or irreversible effect               |
| runtime validity            | representative population, accepted outcome, correction, operational and failure observations              | offline/runtime parity missing                     |
| rubric RSI                  | independent labels, temporal and family holdouts, false allow/block, migration, rollback, owner separation | self-assessment, drift, or zero-denominator metric |

The research loop stops when all activated competency questions have sufficient
current evidence, no high-priority gap remains, additional evidence would not
change the bounded decision, or the named owner accepts an explicit limitation.

## Component, Edge, And Composition Separation

```text
component profile
  owns one stable responsibility

typed edge profile
  owns one producer/consumer compatibility relation

composition scenario
  owns one end-to-end response and response-measure projection
```

A component result cannot imply edge compatibility. An edge result cannot
imply full-system outcome fitness. A composition result cannot grant authority
or acceptance.

## Source Registry

| Source ID                   | Authority            | Source                                                                                                                                                                  | Use                                                               |
| --------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `source:iso:25010`          | primary external     | [ISO/IEC 25010:2023](https://www.iso.org/standard/78176.html)                                                                                                           | product-quality characteristic coverage                           |
| `source:iso:42010`          | primary external     | [ISO/IEC/IEEE 42010:2022](https://www.iso.org/standard/74393.html)                                                                                                      | architecture viewpoints, model kinds, correspondence              |
| `source:iso:15288`          | primary external     | [ISO/IEC/IEEE 15288:2023](https://www.iso.org/standard/81702.html)                                                                                                      | iterative and recursive lifecycle processes                       |
| `source:sei:qaw`            | primary external     | [Quality Attribute Workshops](https://www.sei.cmu.edu/library/quality-attribute-workshops-2nd-edition/)                                                                 | pre-architecture quality scenarios                                |
| `source:sei:atam`           | primary external     | [Architecture Tradeoff Analysis Method](https://insights.sei.cmu.edu/library/the-architecture-tradeoff-analysis-method-2/)                                              | architecture risk, sensitivity, and tradeoff analysis             |
| `source:json-schema`        | primary external     | [JSON Schema Validation](https://json-schema.org/draft/2020-12/json-schema-validation)                                                                                  | structural validation boundary                                    |
| `source:openapi`            | primary external     | [OpenAPI Specification](https://spec.openapis.org/oas/)                                                                                                                 | language-neutral interface description and version considerations |
| `source:pact`               | primary external     | [Pact Specification](https://docs.pact.io/implementation_guides/pact_specification)                                                                                     | bilateral consumer/provider contract verification                 |
| `source:w3c:prov-o`         | primary external     | [PROV-O](https://www.w3.org/TR/prov-o/)                                                                                                                                 | interoperable provenance relations                                |
| `source:nist:ai-rmf`        | primary external     | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                                             | continuous govern/map/measure/manage and independent review       |
| `source:nist:ai-800-4`      | primary external     | [NIST AI 800-4](https://www.nist.gov/publications/challenges-monitoring-deployed-ai-systems-center-ai-standards-and-innovation)                                         | post-deployment monitoring categories and limitations             |
| `source:local:artifact-rsi` | local owner document | [Artifact Recursive Improvement Governance](../../../improvement/reusable-artifact-capability-lifecycle/improvement-cycle/artifact-recursive-improvement-governance.md) | evidence-closed RSI and anti-self-judgment                        |

## Current Evidence Gaps

- Standards and research sources do not supply repository-specific thresholds,
  owners, consumers, runtime evidence, or acceptance decisions.
- Structural contracts cannot prove semantic or operational interoperability.
- Current static graph adapters cannot prove exhaustive runtime consumer
  closure.
- The bounded example is an architecture assessment candidate, not live
  calibration or promotion evidence.
- False-allow, false-block, abstention, assessor-disagreement, drift,
  assessment-cost, and accepted-outcome metrics need representative and
  independently labeled populations before enforcement.
