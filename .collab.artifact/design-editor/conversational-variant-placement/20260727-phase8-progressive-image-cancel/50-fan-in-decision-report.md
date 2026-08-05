# Phase 8 Progressive Image Cancellation Fan-In

## accepted

1. The browser allocates the operation ID before awaiting generation so the
   cancel command has an exact target.
2. The Vite bridge reuses one MCP child process; separate generation and cancel
   HTTP requests therefore share the active controller registry.
3. An active cancel aborts the provider signal. A cancel arriving just before
   registration is retained as a bounded, expiring intent and observed before
   capability or billable dispatch.
4. Durable terminal operation state remains authoritative. Repeated cancellation
   of a terminal operation returns its existing state.
5. A generating artifact without a local controller is fail-closed as
   `not-active`; one process does not force-finalize another owner's operation.
6. The gallery exposes cancel only while the image channel is generating and
   disables the action while acknowledgement is pending.

## deferred

- provider-account quota and cost telemetry
- production credential cancel smoke in an explicitly approved paid environment
- multi-process leases and owner recovery for crashed `queued`/`generating` work
- perceptual/semantic near-duplicate detection and bounded regeneration

## decision

The progressive cancellation slice passes. The overall loop remains active
because image critique/deduplication, production quota evidence, recovery, and
the final accessibility matrix remain incomplete.
