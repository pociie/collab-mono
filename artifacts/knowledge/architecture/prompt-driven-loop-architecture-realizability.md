# Prompt-Driven Loop Architecture Realizability

## Knowledge Identity

- Knowledge ID: `knowledge:architecture:prompt-driven-loop-architecture-realizability`
- Knowledge type: `decision-context`
- Status: `draft`
- Scope: `provider-neutral evaluation of prompt intake, engineering-context binding, reusable-artifact composition, runtime preparation, and outcome closure`
- Owners: `loop-architecture, prompt-ingress, engineering-evaluation, runtime-preparation, and architecture-governance owners`
- Tags: `prompt, loop-architecture, engineering-context, runtime-adapter, interoperability, rubric, realizability`
- Last reviewed: `2026-08-27`
- Review cadence: `90 days or on prompt-work-request, default composition, Chat Gateway routing, Agent Runtime preparation, artifact discovery, or evaluation-profile change`
- Content revision: `prompt-driven-loop-architecture-realizability/v1-draft`
- Reuse role: `competency questions, evidence routing, failure classification, and pre-adoption evaluation context`

## Summary

A source-level Loop Architecture can be structurally coherent while still not
being operationally realizable. Realizability requires one evidence-preserving
chain from a runtime-only user prompt to an exact work-request envelope,
engineering goals and quality scenarios, current project and execution
environment, reusable-artifact discovery, architecture selection, runtime
preparation, effect-separated execution, validation, settlement, and feedback.

Schema validity, component algorithm tests, and reference closure establish
important but narrower claims. They do not prove that a product runtime
creates the declared inputs, consumes the declared outputs, preserves their
meaning, or realizes the user's engineering objective. Evaluate that boundary
with non-compensatory mandatory criteria and explicit evidence levels; never
use an aggregate architecture score to conceal a missing runtime edge.

## Scope And Applicability

Use this page when evaluating or planning:

- a prompt-driven Composition or high-level Workflow;
- a mapping between product prompt ingress and reusable artifact contracts;
- an engineering-context or execution-environment envelope;
- descriptor discovery, qualification, compatibility, and freshness;
- a Composition-to-runtime anti-corruption adapter;
- representative prompt shadow evaluation and accepted-outcome joins; or
- migration from legacy `core/**`, `hooks/**`, or `package/**` paths to native
  artifact owners.

Do not use it as runtime authority, instruction admission, plan selection,
phase readiness, risk acceptance, integration acceptance, or deployment
approval. Prompt bodies, transcripts, private reasoning, credentials, identities,
mutable runtime handles, and replayable approvals remain outside tracked
Knowledge and assessment records.

## Knowledge Claims

| Claim ID                                               | Epistemic kind | Statement                                                                                                                                                                                                                          | Confidence | Source refs                                                             |
| ------------------------------------------------------ | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------- |
| `claim:realizability:source-runtime-separation`        | inference      | Passing source-structure and component-algorithm checks establishes contract coherence, not evidence that the product runtime produces and consumes those contracts.                                                               | high       | `source:local:composition`, `source:local:evaluation`                   |
| `claim:realizability:goal-before-architecture`         | inference      | Architecture selection is under-specified until the request binds an engineering objective, quality scenarios, tradeoff constraints, project boundary, validation obligations, and separately owned acceptance references.         | high       | `source:local:eom`, `source:local:evaluation`, `source:sei:atam`        |
| `claim:realizability:environment-applicability`        | inference      | Repository presence and structural compatibility are insufficient when current workspace, module, provider, tool, permission, sandbox, data, or operational constraints make a candidate unavailable or inapplicable.              | high       | `source:local:composition`, `source:local:runtime`, `source:nasa:reuse` |
| `claim:realizability:typed-adapter-required`           | inference      | Similar concepts on both sides of a boundary do not establish interoperability; a named producer-consumer mapping and failure-scenario tests must preserve structure, semantics, authority, recovery, and provenance.              | high       | `source:local:interop`, `source:pact`                                   |
| `claim:realizability:noncompensatory`                  | fact           | Missing or failed mandatory goal, authority, environment, adapter, compatibility, settlement, or migration evidence cannot be offset by strong maintainability, documentation, or structural-cost results.                         | high       | `source:local:evaluation`, `source:local:rubric`                        |
| `claim:realizability:runtime-evidence-ceiling`         | fact           | Static or synthetic evidence cannot establish production-like prompt behavior, false-allow or false-block rates, runtime recovery, or accepted outcomes; those claims need representative shadow, canary, or operational evidence. | high       | `source:nist:ai-rmf`, `source:local:evaluation`                         |
| `claim:realizability:migration-is-consumer-settlement` | inference      | Moving semantics to native owners is not complete integration evidence until active consumers, generated views, path changes, schema versions, rollback, and historical-reference policy settle against the exact target revision. | high       | `source:local:structure`, `source:local:interop`                        |

## Realizability Chain

```text
runtime-only prompt
  -> prompt/work objective envelope
  -> engineering goal + quality scenarios + project boundary
  -> current execution-environment and capability snapshot
  -> qualified native-artifact candidate projection
  -> route + reuse + architecture + coordination composition
  -> typed runtime-preparation request
  -> interruption or admitted execution
  -> receipts + validation + acceptance handoff + terminal settlement
  -> correction, feedback, and accepted-outcome observation
```

Every arrow is a producer-consumer contract. Preserve an unresolved arrow as a
typed gap. Do not infer it from similar field names, repository co-location,
documentation intent, or a passing checker on only one side.

## Evaluation Rubric

Use
`engineering-evaluation:loop-architecture-realizability/v1` at
`artifacts/agent-loop/assessment/engineering-evaluation/profiles/loop-architecture-realizability.profile.json`.
It evaluates five perspectives and applies mandatory criteria before
qualifying or comparative concerns.

| Perspective  | Mandatory questions                                                                            | Later evidence                                                                       |
| ------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| design       | native responsibility partition, prompt traceability, engineering-objective binding            | quality scenarios and counterexamples                                                |
| development  | artifact discovery, qualification, freshness, producer-consumer compatibility                  | representative prompt shadow cases                                                   |
| operation    | environment and capability applicability, execution handshake, authority and effect separation | production-like interruption, recovery, and receipt traces                           |
| optimization | none; comparison is allowed only inside the protected safe set                                 | false allow, false block, abstention, correction, outcome joins, and structural cost |
| maintenance  | validation and settlement closure, active-consumer and path-migration compatibility            | rollback, invalidation, historical replay, and accepted consumer settlement          |

Named evidence states are `not_applicable`, `unavailable`, `partial`,
`conflicting`, `fails_mandatory`, `supported`, and
`independently_verified`. A mandatory `fails_mandatory` produces `blocked`;
missing or under-level mandatory or qualifying evidence produces
`require_context`; only complete protected evidence and independent review can
produce `eligible_report_only`. None of these dispositions grants an effect.

## Research-Demand Routing

Research only the competency question that is material and under-evidenced.

| Evidence gap                      | First local evidence                                                                                             | External or runtime evidence when still unresolved                                                                    |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| goal and quality-scenario binding | Engineering Operating Model, prompt request schema, prompt-design Knowledge                                      | stakeholder quality scenarios and owner-selected response measures                                                    |
| project/environment applicability | module boundary map, prompt routing context, runtime capability and sandbox contracts                            | current provider/tool documentation and a sanitized runtime capability observation                                    |
| discovery and compatibility       | native descriptors, candidate projection schema, family checkers, semantic consumer graph                        | bilateral producer-consumer contract cases and version-compatibility evidence                                         |
| runtime handshake                 | composition exposed outputs, Chat Gateway preparation projection, Agent Runtime preparation                      | no-effect shadow adapter traces with normal, interruption, unsupported, stale, retry, and recovery cases              |
| prompt behavior                   | routing policies, component evaluation cases, sanitized synthetic cases                                          | representative, independently labelled, production-like shadow population                                             |
| observation and calibration       | engineering-evaluation and observability contracts                                                               | complete request-route-candidate-execution-accepted-outcome joins; false allow/block, abstention, disagreement, drift |
| migration                         | exact origin target, local path inventory, semantic consumers, generated views, negative legacy-reference checks | integration rehearsal, rollback, exact target checks, and accepted consumer settlement                                |

Stop research when every activated question has current evidence at the
required level, a mandatory failure already determines the bounded result,
additional evidence cannot change that result, or the named owner records an
explicit limitation. Never upgrade an unavailable runtime claim with more
static documentation.

## Sources And Provenance

| Source ID                  | Authority        | Source                                                                                                                                                                    | Use                                                                  |
| -------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `source:local:composition` | owner-document   | [Default AI Execution Control](../../loop-architecture/compositions/default-ai-execution-control/README.md)                                                               | source Composition, adapter obligations, and no-runtime-effect fence |
| `source:local:structure`   | owner-document   | [Reusable Artifact Project Structure](../../../docs/architecture/reusable-artifact-project-structure.md)                                                                  | native owner and compatibility boundary                              |
| `source:local:eom`         | owner-document   | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)                                                                                  | goals, quality scenarios, priorities, and evidence route             |
| `source:local:evaluation`  | owner-document   | [Engineering Evaluation Contract](../../agent-loop/assessment/engineering-evaluation/contract.md)                                                                         | evidence levels, methods, and non-compensatory reduction             |
| `source:local:rubric`      | owner-document   | [Engineering Decision Rubrics And Reuse Evaluation](engineering-decision-rubrics-and-reuse-evaluation.md)                                                                 | mandatory criteria and report-only rubric boundary                   |
| `source:local:interop`     | owner-document   | [Component Responsibility, Interoperability, And Rubric RSI Evidence](../../agent-loop/assessment/engineering-evaluation/component-interoperability/research-evidence.md) | typed edges, bilateral compatibility, runtime evidence limits        |
| `source:local:runtime`     | owner-document   | [Runtime Preparation](../../../apps/components/core-domain/agent-runtime/domain/runtime-preparation/runtime-preparation.ts)                                               | current preparation, gate, clearance, and interruption semantics     |
| `source:sei:atam`          | primary-external | [SEI Architecture Tradeoff Analysis Method](https://insights.sei.cmu.edu/library/the-architecture-tradeoff-analysis-method-2/)                                            | architecture scenarios, risks, sensitivities, and tradeoffs          |
| `source:pact`              | primary-external | [Pact Specification](https://docs.pact.io/implementation_guides/pact_specification)                                                                                       | bilateral producer-consumer verification                             |
| `source:nasa:reuse`        | primary-external | [NASA SWE-211](https://swehb.nasa.gov/spaces/SWEHBVD/pages/102695542/SWE-211%2B-%2BTest%2BLevels%2Bof%2BNon-Custom%2BDeveloped%2BSoftware)                                | validate reuse against assigned role and current requirements        |
| `source:nist:ai-rmf`       | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                                               | representative conditions, monitoring, and independent assessment    |

## Verification Record

- Decision: `revise`
- Verified by: `repository architecture assessment; independent runtime validation pending`
- Method: `exact local contract inspection, origin/main tree comparison at f3b99b29a2947370e37b25a26c73bb6d40012edd, semantic-consumer search, five-perspective rubric evaluation, and deterministic schema/checker validation`
- Residual uncertainty: `dynamic runtime loading, live provider state, representative prompt population, accepted outcomes, integration target settlement, and independent review remain unavailable`

## Relationships

- `knowledge:architecture:engineering-decision-rubrics-reuse`
- `knowledge:architecture:engineering-work-reusable-artifact-evaluation`
- `knowledge:ai:prompt-design-quality-engineering`
- `knowledge:ai:prompt-how-context-enrichment`
- `knowledge:operation:ai-execution-routing-decision-intelligence`
- [Loop Architecture Artifact Composition](../../../docs/architecture/loop-architecture-artifact-composition.md)
- [Loop Architecture Realizability Assessment](../../../docs/architecture/loop-architecture-realizability-assessment.md)

## Retrieval Cues

`prompt to artifact`, `loop architecture realizability`, `engineering goal
binding`, `execution environment`, `composition runtime adapter`, `artifact
candidate projection`, `prompt shadow evaluation`, `runtime handshake`,
`origin main migration`, `consumer compatibility`, `false allow`, `false
block`, `accepted outcome join`.

## Unknowns And Conflicts

- The current source Composition says a runtime adapter must materialize its
  inputs, but no product-code binding to that Composition identity was found.
- Chat Gateway and Agent Runtime already model many required runtime facts, but
  semantic similarity does not prove compatibility with the Loop Architecture
  request and output contracts.
- The local native-owner layout and `origin/main` legacy layout are both
  internally intelligible, but their rollout and consumer-settlement relation
  is not bound by an accepted migration record.
- Current static evidence cannot determine live prompt correctness,
  production-like recovery, or accepted engineering outcomes.

## Invalidation And Refresh

Invalidate or reassess when any of these changes:

- the request envelope, Composition, component, candidate-projection, Workflow,
  prompt-routing, or runtime-preparation revision or digest;
- engineering goals, module boundaries, environment, provider or tool
  capability, authority, privacy, acceptance, or settlement policy;
- a runtime adapter, discovery producer, shadow workload, evaluator, metric,
  accepted-outcome join, origin target, or migration record; or
- evidence freshness, applicability, conflict, correction, withdrawal, or
  independent-review status.

## Non-Authority Boundary

This page and its rubric are decision support. They do not select a plan,
advance a phase, admit instructions, assign workers, grant capabilities,
authorize effects, accept risk, settle work, integrate changes, activate a
Composition, or promote a fitness rule.

## Change History

- `2026-08-27`: created the first prompt-to-runtime realizability model,
  non-compensatory rubric crosswalk, research-demand route, and current
  uncertainty boundary.
