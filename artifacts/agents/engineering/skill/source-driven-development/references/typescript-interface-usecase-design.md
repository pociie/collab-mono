# TypeScript Interface And Use-Case Design

Use this reference when writing or refactoring TypeScript application contracts,
ports, and use-cases.

## Interface Intent

Interfaces represent collaboration contracts. Do not create interfaces only to
decorate DTO shapes or mirror a single implementation.

Good interface candidates:

- policy roles;
- planner roles;
- repository or publisher ports;
- runtime execution ports;
- use-case inbound contracts;
- adapter-facing capability contracts.

Weak interface candidates:

- one-off data bags;
- response DTO aliases;
- pass-through wrappers that hide no implementation detail;
- interfaces named after implementation classes.

## Design Order

1. Identify the functional requirement.
2. Identify the collaboration.
3. Identify aggregate/entity/value object/policy/factory/domain-service roles.
4. Identify inbound port contracts.
5. Identify outbound dependency ports.
6. Write the use-case as orchestration over those contracts.

## Use-Case Shape

Use-cases should depend on contracts and domain behavior:

```ts
export interface PrepareRuntimeExecution {
  conduct(input: PrepareRuntimeExecutionInput): Promise<PrepareRuntimeExecutionResult>;
}

export function createPrepareRuntimeExecutionUseCase(deps: {
  readonly policy: ExecutionPolicy;
  readonly planner: RuntimePlanner;
  readonly runtime: RuntimeExecutionPort;
}): PrepareRuntimeExecution {
  return {
    async conduct(input) {
      const decision = deps.policy.decide(input);
      const plan = deps.planner.plan({ input, decision });
      return deps.runtime.conduct(plan);
    },
  };
}
```

Avoid:

- concrete adapter construction inside use-cases;
- SDK, database, HTTP, filesystem, or framework types in domain contracts;
- repeated discriminator switches across multiple use-cases;
- raw booleans for reusable domain decisions;
- interfaces that only rename a DTO.

## Port Naming

- Inbound ports are named after commands or queries a consumer can ask the
  module to perform.
- Outbound ports are named after the external collaboration the use-case needs.
- Use verbs for operations and nouns for value objects or snapshots.
- Prefer capability names over technical mechanism names.

## Review Questions

- Can the use-case be tested with in-memory ports?
- Does the domain own the business decision?
- Can the adapter be swapped without changing the use-case?
- Is the interface reused as a role, not as a shape alias?
- Are public contracts immutable enough for external consumers?
