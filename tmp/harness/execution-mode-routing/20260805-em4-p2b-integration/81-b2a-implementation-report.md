# EM4 P2-B2-A dormant reservation seam implementation report

## Result

`IMPLEMENTED-DORMANT`

This checkpoint implements the reservation owner and pre-settlement seam authorized by
`PASS-B2-SYNTHESIS`. Production reservation remains unreachable because composition does
not inject the optional reservation collaborator. No transition authorizer, consume,
successor carrier, candidate suppression, or run-cancellation authority is activated.

## Production changes

### Binding lifetime owner

`PromptRunShadowModeBindingLifetimeOwner` now:

- copies canonical request, optional task, and claimed connection/team/user facts once at
  candidate creation and moves the same immutable correlation into attachment;
- exposes an application-private `reserveForContinuation({ command, connectionId })`;
- strictly validates the complete command and current server-observed connection;
- computes a fixed 300-second reservation lease from its owned clock;
- marks the exact binding reservation attempt one-shot before the registry call;
- snapshots request/orchestrator/sub-agent/coordination primitives before the call so a
  synchronous mutation of the retained command object cannot split registry and local
  correlation;
- requires exact reserved state, next revision, nonblank reservation id, and exact expiry;
- updates the same attached object with the returned revision and reservation expiry;
- retains the exact command object identity separately from its immutable correlation
  snapshot.

The registry remains authoritative for binding state and revision. No local attempt epoch,
second handle/revision store, timer, event bus, or public carrier was added.

### Negotiation seam

`NegotiationResolutionWorkflowService` accepts an optional application-private
reservation collaborator. After a complete `context_continuation_requested` conclusion is
materialized and before settlement begins, it verifies the resolved session, old
orchestrator, selected primary sub-agent, request/parent relations, loaded-context source,
and current connection. It then passes only the same command object and `connectionId` to
the collaborator inside a narrow private `try/catch`.

Existing conclusion, trace, run patch, reply, result, publication, and continuation
behavior is unchanged. Existing settlement errors are not caught.

### Production dormancy

`COORDINATION_PROVIDERS` is unchanged and still constructs
`NegotiationResolutionWorkflowService` with only `CHAT_PROMPT_CLIENT_PUBLISHER`. The
optional collaborator is therefore absent in the production graph. The binding registry's
only shadow-provider consumer remains the existing singleton lifetime owner.

## Review remediation

The first negotiation review returned for missing parity evidence. Tests were added for
all non-context actions, missing old/primary runs, invalid connection identity,
contained/unavailable deep parity, and existing settlement failure propagation. The
follow-up decision is `PASS-NEGOTIATION-SEAM`.

The first lifetime review found a command-mutation TOCTOU defect and missing strict/race
coverage. The implementation now uses one immutable primitive correlation snapshot for
registry input and local installation. Tests cover successful mutation, mutate-then-throw,
clock overflow and exact TTL, attached/reservation expiry, capacity eviction, invalid
shape/orchestrator, and unsafe/extra/accessor results. The follow-up decision is
`PASS-RESERVATION-OWNER`.

## Validation

- focused lifetime owner + real registry + terminal integration: `3` files, `80` tests;
- focused negotiation + composition dormancy: `2` files, `27` tests;
- full Chat Gateway: `281` files, `995` tests;
- Chat Gateway typecheck: PASS;
- Chat Gateway lint: PASS;
- Chat Gateway build: PASS;
- governance fitness: PASS;
- changed-file Prettier: PASS;
- `git diff --check`: PASS;
- excluded public/neighboring-module diff: empty;
- production reserve/consume/authorize composition scan: no activation.

## Boundary

This checkpoint does not authorize B2-B. Reservation may become production-active only in
the same composition change that installs and passes exact reserved-successor carrier
claim and ordinary-candidate suppression. Until then B2-A remains dormant.
