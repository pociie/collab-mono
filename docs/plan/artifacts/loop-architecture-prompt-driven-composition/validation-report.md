# Prompt-Driven Composition Validation Report

## Result

- Status: focused implementation validated as a candidate
- Authority effect: none
- Runtime effect: none

## Passing Evidence

| Surface                       | Result                                                  |
| ----------------------------- | ------------------------------------------------------- |
| Loop Architecture components  | 6 components; checker and 5 adversarial tests pass      |
| Component-owned algorithms    | 6 algorithms; checker and 5 adversarial tests pass      |
| Deterministic evaluation      | 24 cases: 18 positive and 6 typed negative cases pass   |
| Python unit tests             | 6 modules and 25 tests pass                             |
| Loop Architecture composition | 1 composition; checker and 9 adversarial tests pass     |
| Architecture patterns         | 1 routing, 6 Workflow, and 6 coordination patterns pass |
| Reusable Agent artifacts      | 64 profiles, 2 Architectures, and 1 context pass        |
| Agent Swarm                   | 1 reusable Swarm and 3 tests pass                       |
| Agent Loop v2                 | 11 Loops and 2 tests pass                               |
| Workflow composition v2       | canonical Workflow and 3 tests pass                     |
| Gate definitions              | 15 Gates and 2 tests pass                               |
| External artifact             | canonical manifest and 6 tests pass                     |
| Repository typecheck          | `npm run typecheck` passes                              |

The External artifact regression test used the pre-reorganization repository
parent and therefore looked outside `collab-mono`. Its repository-root
calculation was corrected; manifest checking and all six tests now pass.

## Repository-Wide Fitness Boundary

`npm run fitness` does not reach a passing repository-wide state. The reported
failures are outside this selected composition slice and arise from the wider
package-to-native-family and harness reorganization, including:

- harness fitness references to removed
  `artifacts/loop-architecture/package/harness-engineering/**` paths;
- missing or moved `artifacts/agent-loop/operation/**` fixtures and hook
  examples after purpose-family relocation;
- phase and inventory tests that compute an outdated repository root and look
  below `artifacts/docs/**` or `artifacts/artifacts/**`;
- stale Loop-scope registry coverage for newly moved native Loops; and
- unrelated reusable-artifact assessment digest mismatches.

These failures do not invalidate the focused composition, component,
algorithm, native-family, or typecheck evidence. They also must not be hidden
or treated as completed migration work. Repository-wide fitness requires a
separate owner to reconcile the active harness and generated-registry
migration.
