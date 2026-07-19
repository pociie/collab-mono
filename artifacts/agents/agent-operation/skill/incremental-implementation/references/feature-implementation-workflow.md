# Feature Implementation Workflow

Use this reference when executing a broad feature or refactor through
incremental slices.

## Phases

1. Gather source evidence.
2. Identify module boundary and public contracts.
3. Model collaborations and domain concepts.
4. Plan implementation slices.
5. Stabilize contracts and compatibility surfaces.
6. Implement domain behavior.
7. Implement application ports and use-cases.
8. Implement adapters and composition.
9. Update tests and validation.
10. Remove obsolete surfaces after zero-consumer evidence.

## Transition Criteria

Move from planning to implementation when:

- the owner module is clear;
- public contracts and compatibility needs are known;
- slice order and validation commands are documented;
- stop conditions are explicit.

Move from one implementation slice to the next when:

- the current slice has focused validation evidence;
- changed contracts are reflected in callers;
- temporary compatibility is documented;
- remaining work is recorded.

## Implementation Guardrails

- Do not update reusable skill guidance as a mandatory feature step. Update
  skills only when repeated behavior should be preserved for future loops.
- Do not mix domain modeling, adapter rewrites, and deletion in one slice.
- Keep generated outputs and runtime evidence out of reusable skill packages.
- Record validation limitations before broadening scope.
