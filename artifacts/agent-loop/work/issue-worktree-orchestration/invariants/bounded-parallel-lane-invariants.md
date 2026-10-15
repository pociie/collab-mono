# Bounded Parallel Lane Invariants

These identifiers are stable rationale anchors for the report-only planner and
its tests. Code comments use an identifier only where a non-obvious safety or
compatibility reason would otherwise be lost. Detailed alternatives and
delivery history belong in semantic reconciliation evidence.

| Identifier     | Invariant                                                                                                                                                                                |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `INV-LANE-001` | Every required component appears exactly once in component coverage; role names or worker counts cannot substitute for component evidence.                                               |
| `INV-LANE-002` | Shared-contract decisions must be frozen and revision-bound before dependent writer dispatch.                                                                                            |
| `INV-LANE-003` | Concurrent lanes may not overlap on write/write or read/write paths, semantic conflict domains, mutable resources, generated-output groups, or serialized Tool effects.                  |
| `INV-LANE-004` | Effective concurrency is the smallest applicable worker, writer, review, integration, worktree, and context capacity.                                                                    |
| `INV-LANE-005` | Every Task dependency is explicit; validator fan-in depends on every component lane and integration depends on validator acceptance.                                                     |
| `INV-LANE-006` | Read-only and conflict-free scoped writers default to the task root after atomic admission; child worktrees require a closed collision, base, tooling, recovery, or availability reason. |
| `INV-LANE-007` | Unknown or repeatedly failed completion capability cannot create another equivalent worker wave; use a declared fallback, block, or request HITL.                                        |
| `INV-LANE-008` | Context, total-token, lane-count, revision, and escalation budgets fence dispatch but never waive safety validation.                                                                     |
| `INV-LANE-009` | One synthesis owner integrates accepted outputs; profile selection alone never proves that an agent executed or produced evidence.                                                       |
| `INV-LANE-010` | The planner is report-only and cannot create Tasks, Dispatches, terminals, worktrees, commits, pull requests, or external effects.                                                       |
