# EM4-P2 Binding Lifetime Owner Decision

## Decision

`PASS-REVISED-LIFETIME-CONTRACT` — accept the alternative lifetime design and resume EM4
P2 as two bounded, independently reviewed implementation slices.

The original assumption that `PromptRunPreparedRouteExecution.start()` reaches a logical
terminal edge is rejected. It reaches only the end of the current awaited route attempt.
Production approval can remain pending after that Promise returns, and context evidence
can create a successor after the old orchestrator is marked completed. Attaching an
unconditional shadow-binding close to the current submission `finally` would therefore
break valid continuation behavior.

This decision changes the active EM4 plan contract only. It does not activate mode
routing, change product source, authorize a public execution-mode field, or grant
workspace authority.

## Accepted Resource Boundaries

| Resource                 | Open owner                                          | Normal attempt settle                                         | Logical close or move                                           |
| ------------------------ | --------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------- |
| Runtime route session    | effective Runtime collaboration                     | existing cancellation registry aborts and closes exactly once | never retained or reopened across approval/continuation         |
| shadow binding candidate | P1 private readiness                                | discard if attachment never succeeds                          | attach to a server-owned orchestrator correlation               |
| attached shadow binding  | private atomic binding registry                     | remains independent of submission settlement                  | terminal, cancel, expiry, explicit close, or validated transfer |
| continuation reservation | registry reservation before old terminal transition | one-shot consume only                                         | attach to successor or close on invalid consume/expiry          |

The Runtime session and shadow binding may share an idempotent cancellation lease during
an active attempt, but they do not share a normal lifetime. `settle()` closes only the
Runtime attempt. `cancel()` attempts both cleanups in `finally`-safe order, while the
semantic cancelled run transition remains a second idempotent binding-close path.

## Correlation And Safety Contract

The current Gateway boundary does not expose an authenticated stable principal. The
binding therefore records this exact, copied, immutable correlation tuple:

```text
claimedPrincipal = {
  connectionId: client.id,
  claimedTeamId: request.teamId,
  claimedUserId: request.userId
}
```

The name `claimedPrincipal` is intentional: team/user values are client claims, not
authority. Any blank tuple member prevents seed creation and fails closed. A continuation
must also exact-match the original server request,
orchestrator, sub-agent, coordination, policy version, active/reserved state, expiry, and
optional task id. Request-ref-only, team/user-only, reconnect, malformed,
expired, replayed, cancelled, or Runtime-transition-rejected resolution fails closed to
the existing P1 fallback and cannot alter current continuation behavior.

The registry and lease must never contain prompt text, workspace paths, authority
references, provider/model/tool values, `RuntimeRouteSession`, public DTO fields, secrets,
or mutable caller-owned collections. Cleanup errors remain private and cannot suppress
existing persistence, replies, cancellation responses, or effective execution.

## Accepted State And Ordering

```text
candidate
  -> attached(orchestratorRunId)
  -> retained(approval | handoff_review)
  -> reserved_for_continuation(coordinationId, expiresAt)
  -> attached(successorOrchestratorRunId)

candidate -> closed
attached/retained/reserved -> cancelled | expired | closed
```

All claims remove or transition the record before cleanup. An injected clock and bounded
capacity provide deterministic lazy expiry on registry operations; no timer or event bus
is introduced.

Terminal delivery uses the existing Gateway run-transition recording seam after a
terminal orchestrator save succeeds. Existing persistence-dependent quality/publisher
work remains inside its current behavior-preserving `try`, and the private notification
runs from `finally` so a later existing collaborator failure cannot leak the binding.
Notification errors are swallowed privately. A terminal notification closes an
attached/retained record but leaves an already reserved continuation available for one
successor.

`request_context` is the explicit completed-but-resumable exception. The coordination
owner must validate and atomically reserve the binding after materializing the
continuation command and before applying the old terminal transition. The successor uses
the server connection and copied request snapshot to validate the reservation,
re-evaluates the Runtime-owned transition, and only after an allow result atomically
consumes it once and attaches the same logical binding to the successor. A reserve-time
evaluation never replaces this consume-time evaluation. Approval waiting is a
non-terminal retain; final accept,
reject, apply failure, or cancellation closes through the central terminal seam.

## Implementation Slices

### P2-A — Dormant binding kernel

- Add Gateway-private immutable binding/terminal contracts and one bounded in-memory
  atomic registry.
- Return a sanitized seed from the existing P1 computation without adding it to public
  opening snapshots, events, traces, inspection, or package exports.
- Prove state transitions, exact correlation, lazy expiry, bounded eviction, immutable
  copies, one-shot reservation, and race winners in focused tests.
- Bind one singleton in composition, but do not attach it to effective request,
  cancellation, terminal, approval, or continuation behavior.

P2-A returns if the seed requires a public/internal object that is serialized, a second
Runtime policy catalog, Agent Runtime deep imports, or any provider/tool/workspace call.

### P2-B — Semantic lifetime integration

- Attach the P2-A candidate only after an orchestrator exists; discard unattached
  candidates on every failure edge.
- Keep existing Runtime attempt close counts and ordering unchanged.
- Integrate approval/handoff retains, a fail-safe central terminal notification,
  cancellation races, pre-terminal context reservation, one-shot successor consumption,
  and Runtime transition re-evaluation.
- Preserve all Socket, CLI, RSC, public event, status, trace, inspection, React, provider,
  model, tool, and workspace-authority behavior.

P2-B returns if any production path cannot name its retain/terminal/transfer owner, if a
semantic decision must be inferred from prompt text or route kind, or if cleanup requires
scattered non-atomic owners.

## Required Evidence

P2-A and P2-B each require a different-agent review. The final P2 fan-in must prove:

- pending approval closes the Runtime attempt but retains the binding;
- approval accept/reject/apply-failure/cancel closes the binding exactly once;
- context reservation precedes the old terminal transition and consumes once;
- mismatch, reconnect, expiry, replay, malformed transition, reject, and throw fail
  closed;
- terminal-versus-transfer and cancellation-versus-settlement races have one winner;
- Runtime close counts are unchanged, including close-throw paths;
- no binding material appears in public/events/logs/errors/fixtures/inspection/React;
- effective route/profile/topology/provider/tool/workspace calls remain at baseline.

Only after this evidence receives PASS may EM4 compatibility fan-in be reconsidered.
Decision D1 remains closed until the complete EM4 validation passes, and D3-D5 remain
separate decisions.

## Inputs

- `05-lifetime-baseline.md` — `RETURN-LIFETIME-CONTRACT`
- `10-terminal-proof-return.md` — `RETURN-TERMINAL-EDGE`
- `15-terminal-lifetime-alternative-design.md` — `PASS-ALTERNATIVE-DESIGN`
- base product revision: `9a9275a`
