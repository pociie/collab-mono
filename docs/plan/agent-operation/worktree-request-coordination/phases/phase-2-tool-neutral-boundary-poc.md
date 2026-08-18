# Phase 2 — Tool-Neutral Boundary POC

Document role: `phase_execution_contract`.

Durable outcome: `completed-for-consumer-scope`.

## Entry Gate

- Phase 1 owns a closed fact and responsibility vocabulary.
- The existing graph POC remains report-only and its baseline tests pass.

## Owned Scope

- remove CLI/filesystem dependencies from the graph domain kernel;
- add file-only inbound CLI adapters;
- implement closed provider-neutral observation normalization and admission;
- add schema and sanitized complete-current fixture;
- bind the boundary into the owning loop metadata.

## Hard Gates

- domain and boundary code import no filesystem, process, network, environment,
  clock or provider SDK;
- incomplete, stale, contradictory or digest-mismatched evidence cannot invoke
  graph analysis;
- provider metadata cannot enter semantic graph digests or decisions;
- raw/unknown fields fail closed without reflection;
- no effect or acceptance authority is introduced.

## Completion Evidence

- graph `11/11`, boundary `11/11` and request-coordination `41/41` focused tests
  pass;
- existing shadow replay remains compatible;
- `apps/components/core-domain/agent-runtime` is unchanged.

## Retry, Stop And Successor

One correction retry is allowed for a changed test/schema fingerprint. Stop on
backward incompatibility, private fixture content or policy in an adapter. The
successor is Phase 3 after focused evidence settles.
