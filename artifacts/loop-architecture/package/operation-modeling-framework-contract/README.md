# Operation Modeling Framework Contract

## Purpose

`operation-modeling-framework-responsibility/v1` records which bounded
mechanical responsibilities may be delegated to a document, statechart, schema,
or test framework while preserving loop-architecture semantic ownership.

The contract is provider-neutral and report-only. It does not install a
framework, parse a DSL, calculate a phase transition, grant authority, approve
a candidate, settle a worker, mutate canonical state, perform a Git operation,
or activate a runtime effect.

## Layout

```text
operation-modeling-framework-contract/
  README.md
  vocabularies/framework-responsibility-catalog.json
  schemas/operation-modeling-framework.schema.json
  examples/operation-modeling-framework.example.json
  references/domain-driven-test-architecture.md
  scripts/check_operation_modeling_framework_contract.cjs
  scripts/test_check_operation_modeling_framework_contract.cjs
```

## Responsibility Boundary

| Responsibility class                                                       | Candidate mechanism    | Semantic owner                                  |
| -------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------- |
| document syntax, symbols, scope, references, dependency index, diagnostics | Langium adapter        | operation-document graph contract               |
| legal phase states/edges and pure transition/path calculation              | XState adapter         | phase topology contract                         |
| interchange record shape                                                   | JSON Schema adapter    | record contract                                 |
| generated/shrunk test inputs and replay metadata                           | property-test adapter  | test oracle owner                               |
| suite execution, assertions, type checks, coverage, and reporting          | Vitest runner          | test contract and domain oracle owner           |
| transition admissibility                                                   | no framework ownership | `PhaseTransitionPolicy`                         |
| authority                                                                  | no framework ownership | `AuthorityPolicy` and capability owner          |
| approval                                                                   | no framework ownership | `ApprovalPolicy` and decision owner             |
| settlement                                                                 | no framework ownership | `SettlementPolicy` and runtime projection owner |
| evidence freshness                                                         | no framework ownership | `EvidenceFreshnessPolicy`                       |
| effects and canonical read-back                                            | excluded               | future runtime/Git/ledger adapters              |

Framework bindings must list the catalog's complete allowed and prohibited
responsibility sets. A missing prohibition fails closed; the checker does not
infer safety from a framework name.

The checked-in catalog and schema are closed trust inputs whose semantic
digests are pinned by the checker. CLI callers cannot replace either source.
The checker also compares the closed catalog cardinalities with the schema's
`minItems`/`maxItems` declarations, while the responsibility checks require the
example document to contain the same exact catalog members. This bounded
schema-catalog-example parity oracle prevents a digest update from legitimizing
an inverted cardinality.
Limitations use three cataloged identifiers instead of free text, so prompts,
transcripts, credentials, local paths, runtime handles, or replayable approvals
cannot be smuggled into an otherwise valid responsibility record.

## Domain And Test Architecture

The contract also freezes the `loop_operation_governance` ubiquitous language,
DDD modeling principles, five test layers, immutable Test Data Builder pattern,
port-fake preference, domain-owned oracle, seed replay, and mutation isolation.
See [Domain-Driven Test Architecture](references/domain-driven-test-architecture.md)
for the object model, layer matrix, framework-specific contract tests, and
phase application.

## Pipeline Boundary

The contract fixes responsibility order, not runtime control flow:

```text
document_graph
  -> record_shape
  -> domain_policy_decisions
  -> phase_topology
  -> report_only_candidate
  -> independent_validation
  -> owner_decision
  -> future_effect_adapter (excluded)
```

The report-only candidate never becomes an owner decision automatically.

## Canonicality

- tracked contracts and selected plans remain source-managed owner documents;
- canonical phase-state ownership remains with an external, digest-bound phase
  state authority; this provider-neutral contract names no runtime ledger or
  storage implementation;
- mutable phase/worker observations remain under the owning
  `.collab/memory/**` namespace;
- Git and ledger evidence remain external facts supplied through adapters;
- Langium indexes and XState snapshots are disposable projections;
- generated test inputs are evidence only and do not define the oracle.

## Check

```sh
node artifacts/loop-architecture/package/operation-modeling-framework-contract/scripts/check_operation_modeling_framework_contract.cjs \
  --input artifacts/loop-architecture/package/operation-modeling-framework-contract/examples/operation-modeling-framework.example.json \
  --pretty
```

Run regressions with:

```sh
node artifacts/loop-architecture/package/operation-modeling-framework-contract/scripts/test_check_operation_modeling_framework_contract.cjs
```

The checker pins the versioned JSON Schema and catalog, enforces their closed
shape, catalog/schema cardinality parity, and cross-field ownership invariants
with Node built-ins, and rejects schema/catalog substitution. It is not a
general JSON Schema implementation; independent Draft 2020-12 validation
remains acceptance evidence. It has `authorityEffect: none` and performs no
filesystem discovery, framework execution, network access, package
installation, phase transition, or effect.

## Promotion Boundary

Passing this contract qualifies a responsibility declaration only. Each
framework requires a separately selected phase, exact dependency/source
evidence, positive and negative fixtures, replaceable adapter boundary,
independent review, rollback, and owner decision. Runtime integration remains a
separate prohibited concern in the current qualification roadmap.

## Relationships

- [Framework qualification reference](../../../../docs/reference/operations/loop-operation-modeling-framework-qualification.md)
- [Selected qualification roadmap](../../../../docs/plan/agent-operation/loop-operation-modeling-framework-qualification/00-roadmap.md)
- [Harness Phase Contract](../harness-phase-contract/README.md)
- [Module Operating Model](../../../../docs/architecture/module-operating-model.md)
- [Engineering Operating Model](../../../../docs/architecture/engineering-operating-model.md)
