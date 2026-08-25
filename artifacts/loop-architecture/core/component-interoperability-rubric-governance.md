# Component Interoperability Rubric Governance

## Purpose

This governance separates three questions that must not be collapsed into one
architecture score:

1. **component responsibility** — does one component own and satisfy its stable
   functional responsibility without taking another owner's role;
2. **typed interoperability** — do a producer and consumer preserve structure,
   meaning, protocol, authority, lifecycle, provenance, and recovery across one
   declared relation; and
3. **composition fitness** — does the complete scenario preserve every
   mandatory component and edge condition through an accepted outcome.

The common contract is report-only. A rubric result cannot select an execution
mode, change a state, authorize an effect, accept an outcome, migrate a
consumer, promote a checker, or mutate a component.

## Mechanism Boundary

Use the smallest mechanism that preserves the requirement:

| Requirement                                                    | Owning mechanism                     | Rubric role                                     |
| -------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------- |
| exact identity, digest, schema, vocabulary, cardinality        | deterministic checker                | explain a failure or missing binding            |
| ordering, retry, timeout, checkpoint, recovery, settlement     | state machine                        | assess entry/exit and recovery evidence         |
| reachability, cycle, dependency closure                        | graph algorithm                      | assess semantic meaning and incomplete adapters |
| consumer/provider structural expectation                       | schema or contract test              | classify compatibility evidence                 |
| semantic fitness, several quality attributes, failure adequacy | rubric                               | primary assessment interface                    |
| eligible-alternative cost or preference                        | constrained optimization after gates | compare only the safe set                       |
| authority, acceptance, residual risk, migration effect         | named decision/effect owner          | prepare evidence only                           |

Unknown is not false and missing is not compatible. A favorable component result
cannot compensate for a failed material edge. A favorable edge cannot
compensate for a failed end-to-end scenario.

## Three-Layer Evaluation Algorithm

1. Bind the exact objective, architecture revision, component inventory,
   relation inventory, execution mode, evidence boundary, and owners.
2. Resolve one component profile for each selected stable component class.
3. Apply deterministic component invariants, then semantic mandatory and
   qualifying criteria.
4. Build typed producer/consumer edges from schema, registry, source, owner,
   runtime, and settlement adapters. Propagate partial or unavailable adapter
   coverage.
5. Resolve one relation profile for every material edge. Check its exact
   invariants before semantic criteria.
6. Activate representative normal, stale, duplicate, unavailable, conflict,
   timeout, partial-delivery, recovery, migration, and rollback scenarios as
   required by the relation profile.
7. Project all nine architecture perspectives without averaging them.
8. Evaluate the end-to-end composition. One exact or mandatory failure blocks;
   one unavailable or conflicting required fact returns `require_context`.
9. Compare cost, latency, coordination, or preference only among compositions
   that passed every protected condition.
10. Join the exact assessment to accepted outcomes and later corrections. A
    partial join remains observable but cannot support promotion.

## Component Responsibility Profiles

A profile binds a component class to its stable unit, owned functional
requirements, must-not-own boundary, mandatory criteria, qualifying evidence,
and invalidation triggers. Current common classes include workflow, loop,
agent profile, agent architecture, skill, hook, contract/checker,
knowledge/reference, and dynamic blueprint.

The interoperability package also models prompt contract, context projection,
tool/MCP adapter, memory operation, rubric definition, and rubric profile.
These are catalog roles in this bounded phase. Adding them to the generic
artifact-RSI component enum is a separate digest- and migration-bearing change.

## Typed Interoperability Profiles

Every material relation declares:

- producer and consumer component classes;
- relation type and direction;
- exact invariants and their deterministic checker owner;
- semantic mandatory and qualifying criteria;
- required failure and evolution scenarios;
- evidence classes and accepted-outcome join expectations;
- compatibility window, invalidation triggers, fallback, and stop behavior;
- relation, evidence, calibration, and effect owners.

Structural conformance does not prove semantic compatibility. A repository link
does not prove runtime use. Runtime use does not prove owner acceptance. A send
attempt does not prove acknowledgement, reconciliation, acceptance, or
settlement.

## Architecture Perspectives

The assessment retains these non-exclusive projections:

| Perspective              | Primary concern                                                        |
| ------------------------ | ---------------------------------------------------------------------- |
| responsibility           | stable ownership and must-not-own separation                           |
| structural               | schema, vocabulary, revision, and exact binding                        |
| semantic                 | intended meaning, invariants, conflict, and information loss           |
| behavioral               | ordering, acknowledgement, idempotency, retry, and protocol            |
| authority/effect         | capability, effect, acceptance, and role separation                    |
| lifecycle/recovery       | timeout, checkpoint, fallback, migration, rollback, settlement         |
| observability/provenance | source, transform, correlation, receipt, and outcome join              |
| operational              | latency, throughput, backpressure, context, coordination, and cost     |
| evolution                | ownership, version, consumer closure, deprecation, retirement, and RSI |

ISO/IEC 25010 supplies a quality-coverage reference; it does not supply local
thresholds. ISO/IEC/IEEE 42010 supports separate viewpoints and correspondence
rules. SEI quality-attribute scenarios supply stimulus, environment, affected
artifact, response, and response-measure grounding.

## Six-Mode Activation

Resolve the six-mode structural decision before rubric activation. Routing has
no authority effect, and a rubric cannot alter the selected mode. Activate the
smallest material profile set:

- `communication`: prompt, selected context, output/evidence and privacy;
- `investigation`: knowledge, provenance, conflict, bias and disclosure depth;
- `single_task`: workflow slice, skill, checker and prompt-to-tool relation;
- `loop`: workflow-to-loop, hook, memory, checkpoint, recovery and convergence;
- `orchestration`: agent architecture/profile, handoff, aggregation, dissent,
  correlated failure and synthesis-owner recovery; and
- `session_control`: memory namespace, checkpoint, handoff, resume, worktree
  ownership and resource settlement.

Apply common protected criteria first, the selected mode profile second, and
task/team/user profiles last. Later profiles may narrow scope or raise evidence
floors; their protected union cannot be weakened.

## Rubric RSI Loop

Rubric definitions and profiles are improvement subjects, not self-authorizing
evaluators:

```text
accepted baseline rubric
  -> exact consumer and outcome population
  -> false allow/block, abstention, disagreement, drift, cost observations
  -> independently labeled historical and holdout replay
  -> create/improve/split/merge/retire/remove/retain candidate
  -> independent validation
  -> separate decision and effect owners
  -> migration, canary, rollback, outcome observation
```

The meta-rubric evaluates purpose fit, responsibility boundary, construct and
interoperability coverage, non-compensatory integrity, evidence traceability,
anchor clarity, independent reliability, outcome validity, drift,
operational value, privacy/accessibility/fairness, and lifecycle
maintainability.

Candidate author, independent validator, decision owner, and effect owner must
be distinct for a material change. Freeze rubric, profile, evaluator, corpus,
baseline, workload, and threshold digests before candidate generation. A
changed rubric cannot evaluate and promote its own change.

## RSI Operation Semantics

- `create`: a repeated stable responsibility or material relation has no
  existing coverage and registered reuse has been exhausted;
- `improve`: identity remains stable and independently observed false decisions,
  drift, ambiguity, or cost justify a bounded treatment;
- `split`: distinct owners, decision families, populations, change reasons, or
  failure semantics are losslessly separable;
- `merge`: meanings, consumers, anchors, lifecycle, and union coverage are
  compatible without weakening a protected floor;
- `retire`: new selection stops after an accepted successor and active
  consumers are watched;
- `remove`: zero active semantic consumers, settled resources, retention,
  tombstone, migration, and rollback are independently verified; and
- `retain`: no-change rationale and reassessment trigger are explicit.

## Promotion And Stop Conditions

Remain report-only until representative component, relation, and composition
populations include positive, negative, edge, adversarial, stale, duplicate,
missing, conflicting, recovery, migration, rollback, correction, and drift
cases. Require exact accepted-outcome joins, independent labels, assessor
agreement with correlation disclosed, privacy review, provider/runtime parity
where applicable, owner acceptance, migration, observability, and rollback.

Stop on missing owner, component profile, material edge, compatibility window,
protected criterion, evidence provenance, outcome population, independent
review, migration, rollback, or effect owner. Stop when a scalar average hides
a protected failure or when one evaluator authors and promotes its own change.

## Sources And Related Contracts

- [ISO/IEC 25010:2023](https://www.iso.org/standard/78176.html)
- [ISO/IEC/IEEE 42010:2022](https://www.iso.org/standard/74393.html)
- [ISO/IEC/IEEE 15288:2023](https://www.iso.org/standard/81702.html)
- [SEI Quality Attribute Workshops](https://www.sei.cmu.edu/library/quality-attribute-workshops-2nd-edition/)
- [SEI ATAM](https://insights.sei.cmu.edu/library/the-architecture-tradeoff-analysis-method-2/)
- [JSON Schema Validation](https://json-schema.org/draft/2020-12/json-schema-validation)
- [Pact Specification](https://docs.pact.io/implementation_guides/pact_specification)
- [W3C PROV-O](https://www.w3.org/TR/prov-o/)
- [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)
- [NIST AI 800-4](https://www.nist.gov/publications/challenges-monitoring-deployed-ai-systems-center-ai-standards-and-innovation)
- [Engineering Rubric Operation Governance](engineering-rubric-operation-governance.md)
- [Workflow, Loop, And Agent Responsibility Governance](workflow-loop-agent-responsibility-governance.md)
- [Artifact Recursive Improvement Governance](artifact-recursive-improvement-governance.md)
- [Operational Observability Contract](../package/operational-observability-contract/README.md)
