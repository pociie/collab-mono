# Phase 23 Fan-In Decision

| Role                   | Expected artifact                               | Execution mode      | Task or agent ref               | Status               | Synthesis decision                    |
| ---------------------- | ----------------------------------------------- | ------------------- | ------------------------------- | -------------------- | ------------------------------------- |
| accounting implementer | observed-unit projection and settlement         | local coordinator   | `/root`                         | coordinator_executed | accepted                              |
| validator              | cancellation/partial/regeneration/replay matrix | deterministic tests | orchestrator/port/store suites  | coordinator_executed | accepted                              |
| paid provider operator | account-specific billing receipt                | external            | not required for local contract | deferred             | provider-specific evidence remains O2 |

## decision

Accept the provider-neutral observed candidate unit contract. Remove the stale
plan statement that operation settlement still uses planned candidate count.

Critic governance and provider-specific billing semantics remain separate
slices.
