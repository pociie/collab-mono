# Domain-Driven Test Architecture

## Status And Boundary

This reference defines the non-runtime test architecture for the operation
modeling framework qualification. It is a Phase 10 responsibility contract,
not a framework installation, source-module decision, test oracle, acceptance
decision, or authorization to advance a phase.

The owning bounded context is `loop_operation_governance`. Its ubiquitous
language is `operation_document_graph`, `phase_topology`,
`canonical_phase_state_ownership`, `transition_admissibility`,
`authority_decision`, `approval_decision`, `settlement_decision`,
`evidence_freshness`, and `domain_test_oracle`.

## DDD And Object Model

Use object orientation to protect meaning, not to wrap every record in a class.

| Model role           | Project expression                                                                                             | Test responsibility                                                                                             |
| -------------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| value object         | immutable phase id, document ref, digest, authority decision, evidence revision, or Unicode connection profile | equality, invalid construction, defensive reads, side-effect-free operations                                    |
| entity or aggregate  | only a concept with identity and one explicit consistency boundary                                             | invariant-preserving command sequences and mutation isolation; do not invent an aggregate for a read-only graph |
| domain policy        | framework-independent transition, authority, approval, settlement, freshness, or Unicode decision              | decision table and invariant properties using real domain values                                                |
| domain service       | a significant domain transformation that does not naturally belong to one value or entity                      | input/output semantics without adapter or runner types                                                          |
| application use case | orders policy and topology queries through inbound/outbound ports                                              | outcome plus observable port effects using state-based fakes                                                    |
| adapter              | Langium, XState, JSON Schema, property generator, filesystem, Git, or provider translation                     | contract conformance against the application port and provider fixtures                                         |
| composition          | constructs the selected implementation graph                                                                   | minimal wiring smoke test; no duplicated domain assertions                                                      |

Eric Evans' DDD reference treats value objects as immutable and side-effect
free, keeps aggregate invariants behind explicit boundaries, delegates storage
through repositories, and recommends automated tests for assertions that cannot
be encoded directly. Those constraints align with the repository's
`domain/application/adapters/composition` dependency direction.

### Object Design Rules

- Name classes and methods with the ubiquitous language. Avoid names such as
  `Manager`, `Helper`, `Processor`, or framework terms when a domain role exists.
- A class must own an invariant, identity lifecycle, policy decision, or
  collaboration. Prefer a type or immutable record for passive transport data.
- Construct valid objects atomically. Reject invalid input at the value-object
  or aggregate boundary instead of relying on a later test helper.
- Return immutable or defensive snapshots. Tests must prove that source and
  returned collection mutation cannot change owned state.
- Prefer composition of policies and ports over test or production inheritance.
  Inheritance is reserved for a stable substitutable domain abstraction, not
  fixture reuse.
- Domain and application code must not import Langium, XState, fast-check,
  Vitest, generated AST types, or provider test types.
- Framework adapters translate into provider-neutral values. A generated AST,
  machine snapshot, test seed, or mock call history is never a domain decision.

## Test Layers

| Layer                | Subject                                              | Collaborators                                      | Double policy                            | Primary assertion                                    |
| -------------------- | ---------------------------------------------------- | -------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------- |
| domain invariant     | value objects, aggregates, domain policies           | real domain objects                                | no doubles                               | observable domain outcome and invariant              |
| application use case | use case and ports                                   | deterministic in-memory port fakes                 | state-based fake preferred               | returned outcome and published/persisted port effect |
| adapter contract     | one adapter and its application port                 | provider contract fixture or bounded sandbox       | contract fake where required             | port conformance, translation, error normalization   |
| composition smoke    | composition root                                     | real wiring with external effects stopped at ports | mock only at an external-effect boundary | selected implementation and dependency direction     |
| property and model   | domain oracle plus generated inputs or command paths | real domain policy and disposable reference model  | no double for the oracle                 | invariant, reference parity, replayable failure      |

Vitest remains the TypeScript module runner because it is already the repository
standard. Its role is suite execution, assertions, type assertions, coverage,
and reporting. Test context or module mocking does not grant ownership of
fixtures, business semantics, or phase state.

The current contract checker deliberately retains `node:test` and uses only
Node built-ins so the tracked artifact stays an independently runnable
self-check. The JSON Schema remains a portable contract artifact; executing it
through a schema engine is deferred to a separately selected adapter. A later
TypeScript qualification module uses Vitest rather than adding a second module
runner.

## Fixtures And Test Doubles

Use a small immutable Test Data Builder when valid construction needs multiple
domain values:

```ts
class PhaseTransitionScenarioBuilder {
  private constructor(private readonly value: PhaseTransitionScenario) {}

  static admissible(): PhaseTransitionScenarioBuilder {
    return new PhaseTransitionScenarioBuilder(validAdmissibleScenario());
  }

  withUnsettledResource(resource: UnsettledResource): PhaseTransitionScenarioBuilder {
    return new PhaseTransitionScenarioBuilder({
      ...this.value,
      unsettledResources: [...this.value.unsettledResources, resource],
    });
  }

  build(): PhaseTransitionScenario {
    return structuredClone(this.value);
  }
}
```

Rules:

- builders expose domain-relevant variants and always return fresh objects;
- defaults describe one named valid scenario and never silently decide an
  authority, approval, settlement, or privacy outcome;
- prefer builders over a deep Object Mother catalog; shared canned objects can
  couple unrelated tests to incidental defaults;
- use an in-memory fake for repository/registry ports when state matters;
- use a stub for one deterministic response and a spy only when the interaction
  itself is the port contract;
- reserve mocks for external-effect or provider boundaries; never mock the
  domain object being specified;
- every fake used by an adapter requires contract tests against the same port;
- create a fresh builder, fake state, and subject per test unless a documented
  expensive boundary requires controlled sharing.

## Example, Property, And Model Tests

Examples and generated tests have different jobs and both are required where a
combinatorial boundary exists.

1. Fixed examples document ubiquitous-language cases and accepted regressions.
2. A domain-owned oracle decides the expected result.
3. A fast-check arbitrary generates only the selected input space.
4. A property compares the real domain decision with the invariant or accepted
   reference, never with generator behavior.
5. A failing seed, path, and model replay path are retained as private runtime
   evidence; only a minimal sanitized counterexample may become a fixture.
6. The minimized example is added to the fixed regression suite before a fix is
   accepted.

For stateful model tests, command objects may describe `check`, `run`, and a
readable `toString`, but their model is disposable test infrastructure. A legal
XState edge or fast-check command precondition cannot decide authority,
approval, settlement, evidence freshness, or acceptance.

For Unicode properties, generate classes deliberately instead of relying on a
general random string alone: letters, combining marks, decimal digits,
connector punctuation, astral code points, balanced delimiters, URI-safe
punctuation, hard-tail punctuation, and invalid opaque handles. Normalization is
not assumed unless the domain owner selects it explicitly.

## Framework-Specific Contract Tests

- Langium: use an empty/in-memory filesystem and parse helper for syntax,
  linking, scoping, diagnostics, and affected-document candidates. Assert the
  provider-neutral graph returned by the adapter, not generated AST internals.
- XState: test the pure transition/topology adapter and path parity. Actors,
  invocation, timers, actions, persistence, and effects remain excluded.
- JSON Schema: retain positive/negative closed-shape fixtures and then assert
  cross-field meaning through the provider-neutral checker.
- fast-check: evaluate direct `fast-check` and `@fast-check/vitest` in Phase 40.
  The connector may reduce lifecycle/timeout glue, but neither dependency is
  selected as a direct project API or installed by this contract. A transitive
  `fast-check` package observed in the current dependency graph is not adoption.
- Vitest: use focused module tests and type tests where public port type
  compatibility is material; coverage is an observation, not an acceptance
  threshold by itself.

## Phase Application

| Phase | Required test expression                                                                                                                 |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 10    | schema, responsibility, DDD boundary, test-layer, oracle-ownership, replay, and mutation-isolation negatives                             |
| 20    | domain graph values first; Langium adapter contract, diagnostic fixtures, generation drift, and framework-import quarantine              |
| 30    | policy decision tables, value-object invariants, application port fakes, XState parity/path tests, and forbidden actor/effect inspection |
| 40    | fixed Unicode examples, generated properties, sanitized shrinking/replay, mutation isolation, and held-checker comparison                |
| 50    | test maintenance cost, failure clarity, flake/replay evidence, adapter replaceability, rollback, and independent review                  |

## Primary Sources

- [Domain-Driven Design Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf)
- [Vitest test context](https://vitest.dev/guide/test-context.html)
- [Vitest type testing](https://vitest.dev/guide/testing-types.html)
- [Vitest mocking functions](https://vitest.dev/guide/mocking/functions)
- [Langium configuration via services](https://langium.org/docs/reference/configuration-services/)
- [Langium generator testing with `parseHelper`](https://langium.org/docs/learn/workflow/generate_everything/)
- [fast-check with Vitest](https://fast-check.dev/docs/tutorials/setting-up-your-test-environment/property-based-testing-with-vitest/)
- [fast-check model-based testing and replay](https://fast-check.dev/docs/advanced/model-based-testing/)
- [XState testing](https://stately.ai/docs/testing)
- [Test Double](https://martinfowler.com/bliki/TestDouble.html)
- [Object Mother](https://martinfowler.com/bliki/ObjectMother.html)
- [Contract Test](https://martinfowler.com/bliki/ContractTest.html)

External examples demonstrate tool capability only. This repository's owner
contracts decide which subset is admissible.

## Validation And Promotion Boundary

The responsibility checker must reject a missing DDD principle, framework type
leakage, interaction mocks in the domain layer, a framework-owned oracle,
missing replay, or mutable shared fixtures. Passing proves only that the
declared strategy preserves the boundary. Source implementation still requires
the selected phase, exact-candidate validation, independent review,
digest-bound transition, and complete settlement.
