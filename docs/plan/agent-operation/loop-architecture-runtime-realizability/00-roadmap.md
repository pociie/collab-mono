# Loop Architecture Runtime Realizability Roadmap

- Plan ID: `loop-architecture-runtime-realizability`
- Plan status: `proposed`
- Roadmap revision: `1`
- Owner: `prompt-ingress, loop-architecture, runtime-preparation, and architecture-integration owners`
- Assessment: [Loop Architecture Realizability Assessment](../../../architecture/loop-architecture-realizability-assessment.md)
- Rubric profile: `engineering-evaluation:loop-architecture-realizability/v1`
- Knowledge source: `knowledge:architecture:prompt-driven-loop-architecture-realizability`
- Authority effect: `none`
- Runtime activation: `not selected`

## Objective

Close the evidence-preserving path from a runtime-only user prompt through an
engineering objective and applicable execution environment, reusable-artifact
selection, Loop Architecture Composition, product runtime preparation,
validation, settlement, and accepted-outcome observation. Preserve native
artifact ownership and keep routing, instruction admission, capability,
effect, acceptance, and integration as separately owned decisions.

Creating this roadmap, its rubric, or a passing source checker does not select
a phase or activate the Composition. Each executable phase requires its own
selection, readiness, exact target revision, rollback, and transition record.

## Engineering Priorities

1. Tier 0: objective semantics, authority, privacy, evidence integrity, and
   no-effect separation are mandatory.
2. Tier 1: environment applicability, producer-consumer compatibility,
   convergence, recovery, migration, rollback, and settlement qualify a
   candidate.
3. Tier 2: cohesion, maintainability, testability, observability,
   traceability, portability, and independent review compare the safe set.
4. Tier 3: speed, coordination cost, and structural cost apply only after the
   protected criteria pass.

## Phase Sequence

| Order | Phase                                      | Executable contract                                                                                         | Entry fence                                                                |
| ----: | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
|    10 | prompt engineering-context contract        | [10-prompt-engineering-context-contract.md](phases/10-prompt-engineering-context-contract.md)               | exact goal, owner, target consumers, and schema-version decision           |
|    20 | discovery and runtime adapter closure      | [20-discovery-and-runtime-adapter-closure.md](phases/20-discovery-and-runtime-adapter-closure.md)           | accepted Phase 10 contract and product-package readiness                   |
|    30 | shadow parity and evaluation               | [30-shadow-parity-and-evaluation.md](phases/30-shadow-parity-and-evaluation.md)                             | tested no-effect adapter, sanitized workload, independent labels           |
|    40 | migration settlement and activation review | [40-migration-settlement-and-activation-review.md](phases/40-migration-settlement-and-activation-review.md) | representative evidence, rollback, exact remote target, independent review |

The sequence is dependency order only. Mutable phase status belongs in the
runtime phase-state contract, not this roadmap.

## Target Contract Chain

```text
prompt runtime material
  -> prompt-work-request/v2 candidate
  -> engineering-context/v1
  -> execution-environment-snapshot/v1
  -> artifact-candidate-projection/v2
  -> loop-architecture-component-composition/v2
  -> runtime-execution-preparation-request/v1
  -> runtime interruption | prepared execution | typed failure
  -> execution and validation receipts
  -> acceptance handoff + terminal settlement
  -> sanitized observation and accepted-outcome join
```

Names are plan candidates, not pre-approved schemas. Prefer extending existing
Chat Gateway and Agent Runtime language through an anti-corruption adapter over
creating parallel runtime concepts.

## Cross-Phase Invariants

- keep raw prompts, transcripts, private reasoning, identities, credentials,
  mutable handles, and replayable authority outside tracked artifacts;
- preserve missing, stale, conflicting, unsupported, and inapplicable facts;
- bind every reusable source and runtime snapshot by exact revision and digest;
- treat repository presence as neither availability nor applicability;
- keep generated inventories and migration reports non-authoritative;
- do not reintroduce `loop-architecture/core`, `hooks`, or `package` as
  compatibility owners;
- prevent one model or agent from evaluating and activating its own revision;
- do not derive acceptance, integration, effect, or success from a rubric
  disposition; and
- stop equivalent retries when the subject and failure fingerprint are
  unchanged.

## Plan-Wide Validation

Every selected phase must run the narrow package checks first. Cross-module
changes then run affected package typechecks and tests, Loop Architecture
component/composition checks, Knowledge and documentation fitness, root
`npm run typecheck`, and `npm run fitness` as appropriate to the blast radius.

The reusable realizability evaluation must be regenerated against exact
digests. Promotion claims additionally require no-effect shadow evidence,
independent review, false-allow/block and abstention analysis, rollback, and
accepted consumer settlement.

## Stop Conditions

Stop and return to the named owner on missing objective, quality scenario,
environment, target revision, consumer, authority boundary, acceptance owner,
producer-consumer contract, workload, independent oracle, rollback, or
settlement route. A mandatory rubric failure blocks; unavailable mandatory or
qualifying evidence requests context. Neither condition authorizes automatic
schema or runtime mutation.
