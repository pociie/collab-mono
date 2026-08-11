# Architecture Characteristics

Use this reference when an engineering decision needs explicit quality-attribute
tradeoffs.

The canonical detailed catalog, six-part scenario method, ATAM-style
sensitivity/tradeoff review, and characteristic-combination analysis live in
[Architecture Characteristics And Tradeoffs](../../../knowledge/architecture/architecture-characteristics-and-tradeoffs.md).
This local reference retains only engineering-package defaults and routes.

## Priority Rule

Use the [Engineering Operating Model](../../../../docs/architecture/engineering-operating-model.md#eom-tier-rule)
as the semantic owner. Its Tier 0–3 rule replaces a total order: safety,
positive authority, data integrity, and required validation are floors; domain
meaning and contracts follow; then engineering qualities; then local
convenience. Record and authorize any exception; stop when Tier 0 evidence or
authority is absent.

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

## Evaluation Rule

Do not score these labels in the abstract. Link a business/domain goal, write a
measurable scenario, record the tactic, strengthened/weakened characteristics,
sensitivity and tradeoff points, evidence, and stop condition. Treat any
claimed secondary value from a characteristic combination as a hypothesis
until its causal mechanism and measure are verified.
