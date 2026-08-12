# Post-Completion Reconciliation Invariants

These stable identifiers explain non-obvious ordering and authority decisions
inside the post-completion router.

| Identifier   | Invariant                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| `INV-PC-001` | Canonical lifecycle or Dispatch divergence has precedence over candidate, delivery, and close routing.              |
| `INV-PC-002` | Exact Dispatch and worker-resource settlement precedes candidate acceptance.                                        |
| `INV-PC-003` | An unresolved digest-bound human gate fences delivery, merge, and close even when technical evidence is ready.      |
| `INV-PC-004` | Provider merge readiness is evidence, not merge authority; merge requires its own human gate.                       |
| `INV-PC-005` | A merged candidate must be proven reachable from the declared target before post-merge follow-up lanes begin.       |
| `INV-PC-006` | Required knowledge, work-item, and resource lanes fan out to distinct owners and all fan in before canonical close. |
| `INV-PC-007` | Canonical close requires both the close checkpoint and final report; a lifecycle label alone is insufficient.       |
