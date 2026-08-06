# Provider Governance Findings

- Metered capability includes currency and operator-supplied estimated minor
  units per generated candidate.
- A governance port authorizes the full candidate/regeneration ceiling before
  dispatch and settles consumed units afterward.
- The bounded local ledger prevents concurrent cost or image-quota
  oversubscription, replays authorization identity, and releases unused units.
- Missing governance, invalid quotes, cost overflow, and quota exhaustion
  finalize unavailable before provider start.
- Exact authorization and settlement identity, unit/cost ceilings, consumed
  units, and settled minor units are persisted on the durable image operation.
- The process-local ledger is appropriate for local/fake evidence and a single
  runtime. Multi-process production needs a transactional adapter for this port.
