# Architecture Characteristics

Use this reference when an engineering decision needs explicit quality-attribute
tradeoffs.

## Priority Order

When characteristics conflict, prefer:

1. Domain purity.
2. Maintainability.
3. Testability.
4. Portability.
5. Reliability.
6. Observability.
7. Safety.

Safety gate decisions still require human or policy authority when an automated
change could affect user data, secrets, deployment, or irreversible state.

## Characteristics

### Domain Purity

Domain code should use TypeScript types and functions without framework, SDK,
UI, storage, filesystem, or network dependencies.

### Maintainability

A business rule should change in one concept or layer. If a rule change touches
several unrelated files, check whether the rule belongs in a domain policy,
value object, or strategy registry.

### Testability

Domain functions and use-cases should be testable with in-memory collaborators.
External side effects should sit behind ports.

### Portability

Provider, SDK, and framework choices should be isolated in adapters or
composition so they can be replaced without rewriting domain or application
logic.

### Reliability

Automated changes should be reversible, validated, and sliced so failures are
bounded.

### Observability

Important runtime and agent decisions should leave traceable evidence through
reports, events, logs, or artifacts.

### Safety

Changes that modify secrets, deployments, permissions, data deletion, or
external side effects need explicit approval or a hard policy gate.
