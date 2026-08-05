# Phase 23 Observed Provider Unit Accounting Context

## selected finding

Phase 21 provider audit P0:
the orchestrator reserved the full bounded ceiling correctly but settled the
planned initial plus regeneration candidate count rather than candidate starts
observed in provider events.

## bounded slice

- Keep the full `maxCandidates` reservation until terminalization.
- Count unique observed candidate starts within each provider dispatch round.
- Count the same candidate again when a bounded regeneration round dispatches it
  again.
- Treat success/failure as an implicit start for defensive compatibility with a
  provider adapter that omits the explicit start event.
- Settle zero units when cancellation or stream termination occurs before any
  candidate starts.
- Persist the observed total in operation governance and generation metrics.
- Replay a terminal operation without another provider or ledger mutation.

## non-scope

- HTTP-attempt or provider-specific billing semantics;
- vision-critic cost;
- restart recovery, completed in Phase 22;
- provider credential or paid endpoint use;
- UI/source changes.

## stop conditions

- observed units can exceed the authorized ceiling;
- a terminal replay can settle twice;
- regeneration cannot be distinguished from duplicate events in one dispatch;
- accounting requires provider-specific receipt parsing.
