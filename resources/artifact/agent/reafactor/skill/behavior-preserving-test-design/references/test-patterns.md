# Behavior-Preserving Test Patterns

Use these patterns when writing tests for refactors that must keep existing behavior stable while internals move between domain, application, adapter, and composition layers.

## Test Level Selection

Choose the narrowest test that proves the behavior.

| Refactor slice | Preferred test |
|---|---|
| Aggregate root transition or invariant | Domain test beside the domain object or in the feature test folder |
| Value object replacing primitive boolean/status | Domain test for the value object and compatibility wrapper test if old helper remains |
| Policy extraction | Policy test that covers accepted, rejected, warning, and edge evidence |
| Domain service coordinating multiple objects | Domain service test with snapshots/value objects, not concrete repositories |
| Application use-case thinning | Use-case test through inbound factory/port with injected collaborators |
| Application assembler/projector extraction | Test the assembler/projector output and that the use-case delegates to it |
| Adapter behavior | Adapter test with concrete provider detail isolated from domain |
| Public facade or export change | Import/typecheck test or public contract test |
| Architecture rule | Search/fitness test, not a behavioral unit test |

## Domain Test Pattern

Domain tests should express domain language.

Prefer:

```ts
const inspection = RuntimeContextInspection.assess(input);
const outcome = inspection.inspectionOutcome();

expect(outcome.status()).toBe('insufficient');
expect(outcome.requiresContextRecovery()).toBe(true);
expect(outcome.readinessPosture().snapshot()).toEqual({
  status: 'insufficient',
  ready: false,
  requiresContextRecovery: true,
});
```

Avoid:

```ts
expect((inspection as any).status).toBe('insufficient');
```

## Reusable Value Object Pattern

When a refactor introduces a value object to replace repeated primitive checks, test the value object directly.

Cover:

- positive decision;
- negative decision;
- snapshot shape;
- compatibility wrapper if old callers still use a boolean;
- edge case where missing or optional input should be safe.

Example assertions:

```ts
expect(coverage.includesInstructionPayload()).toBe(true);
expect(coverage.snapshot()).toEqual({
  includesInstructionPayload: true,
});
```

## Mutation Isolation Pattern

Whenever snapshots, report collections, nested arrays, dates, or input material cross a boundary, add mutation isolation tests.

Test both directions:

1. Mutating the source input after construction does not change the domain object.
2. Mutating a returned snapshot/report does not change the next returned snapshot/report.

Example:

```ts
const report = inspection.toReport();
report.riskyContext.push({ code: 'mutated', message: 'mutated' });

expect(inspection.toReport().riskyContext.map(finding => finding.code))
  .toEqual(['provider_native_tools_enabled']);
```

## Application Use-Case Pattern

Application tests should verify orchestration and delegation, not re-test domain internals.

Use injected collaborators to prove the use-case depends on contracts:

```ts
const received: unknown[] = [];
const assembler = {
  assemble(input) {
    received.push(input);
    return expectedOutput;
  },
};

const useCase = createUseCase({ assembler, repository, publisher });
const output = await useCase.conduct(input);

expect(output).toMatchObject(expectedPublicShape);
expect(received).toEqual([expect.objectContaining({ request: input })]);
```

Cover:

- public input/output shape remains stable;
- injected collaborator receives expected domain/application material;
- repository or publisher side effects occur through ports;
- fallback/compatibility path still works.

## Compatibility Wrapper Pattern

When replacing procedural helpers or primitive methods, keep old wrappers until callers migrate.

Test:

- new domain object behavior;
- old wrapper delegates to new behavior;
- public output shape does not change.

Example:

```ts
expect(newReadiness.canStartRuntimeRequest()).toBe(false);
expect(oldCanStartRuntimeRequest(snapshot)).toBe(false);
```

## Boundary And Contract Pattern

When a refactor claims to preserve a public contract, test through the public entry or inbound port where practical.

Use:

- `features/<module>/inbound.ts` contract imports;
- `features/<module>/read-model.ts` read shapes;
- use-case factory public output;
- package export/typecheck when import behavior matters.

Avoid tests that require external consumers to deep-import `application/use-cases/**` unless the module has not yet migrated and the test is explicitly transitional.

## Naming Pattern

Name tests by behavior:

- `it('keeps inspection outcome reports isolated from internal collections', ...)`
- `it('assembles final runtime preparation with injected trace projection', ...)`
- `it('keeps unavailable model resolution failures in the public application contract', ...)`

Avoid names that only describe implementation:

- `it('calls helper', ...)`
- `it('maps object', ...)`
- `it('line coverage', ...)`

## What To Add Per Slice

For each behavior-preserving slice, add or update at least one of:

- characterization test for current public behavior before moving internals;
- domain test for newly named value object/policy/aggregate method;
- use-case test proving collaborator injection or public output stability;
- mutation isolation test when encapsulation changed;
- compatibility wrapper test when old method names remain;
- architecture/fitness check when a structural rule should stay enforced.
