# Harness Execution Mode Routing Compatibility Note

## Status

- Document role: `superseded_plan_compatibility_note`
- Active plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../agent-runtime/ai-execution-mode-evidence-routing-loop-plan.md)
- Runtime policy version: `ai-execution-mode-catalog-v1`
- Runtime effect: `report_only`

The original roadmap in this directory predates the shared AI execution
catalog. It is not an independent source of runtime vocabulary or activation
authority.

## Canonical Contracts

- [AI Execution Governance](../../../artifacts/loop-architecture/core/ai-execution-governance.md)
- [AI Execution Envelope Contract](../../../artifacts/loop-architecture/package/ai-execution-envelope-contract.md)
- [AI Execution Mode Catalog](../../../artifacts/loop-architecture/package/ai-execution-mode-catalog.json)
- [Runtime Capability Catalog](../../../artifacts/loop-architecture/package/runtime-capability-catalog.json)
- [Runtime Evidence Policy Catalog](../../../artifacts/loop-architecture/package/runtime-evidence-policy-catalog.json)

The canonical modes are `communication`, `investigation`, `single_task`,
`loop`, `orchestration`, and `session_control`. No compatibility alias is
retained as a second canonical or public mode.

## Integration Boundary

The implementation may retain provider-neutral purpose projection, zero-grant
policy resolution, and private in-memory shadow comparison. It must not issue a
binding seed, select a continuation lane, alter cancellation, activate direct
execution, select providers, accept public mode input, or expose workflow UI
before the active plan's separate gates are accepted.

See the [integration note](./harness-execution-mode-routing-implementation-plan.md)
for the exact retained and deferred scope.
