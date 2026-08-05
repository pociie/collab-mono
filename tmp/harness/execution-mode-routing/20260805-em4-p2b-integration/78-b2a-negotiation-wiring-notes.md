# EM4 P2-B2A negotiation and composition wiring notes

## Result

`PASS-B2A-NEGOTIATION-WIRING-DESIGN`

This analysis is based on `a335a96` plus the accepted B2 transfer design. No product code
was changed. The current resolution and composition structure can add a pre-terminal
private reservation hook without changing the resolution result, continuation command,
public publisher contract, run patches, or `CoordinationWorkflowService` resume behavior.

## Current construction and execution facts

`NegotiationResolutionWorkflowService` currently owns the exact point where all trusted
inputs meet:

- the resolved `CoordinationNegotiationSessionRecord`;
- the approved/recommended action;
- the current orchestrator read through the run owner;
- the ordered session sub-agent reads and selected primary run;
- the `CoordinationExecutionConclusion` that may contain the fully materialized
  `ContextEvidenceContinuationCommand`.

It then calls `settleCoordinationResolution()`. Settlement currently performs this order:

```text
project conclusion to immutable impact
  -> emit all existing traces
  -> update sub-agent runs
  -> update old orchestrator
  -> publish existing reply
  -> return the existing continuation command
```

The old orchestrator update is the B1 terminal delivery edge. Reservation must therefore
occur after command materialization and successful existing trace emission, but before the
first run transition. Calling reserve from `CoordinationWorkflowService` after
`negotiationResolution.apply()` is too late because the old binding has already received
terminal delivery.

Composition currently creates `NegotiationResolutionWorkflowService` in
`coordination.providers.ts` with only `CHAT_PROMPT_CLIENT_PUBLISHER`. The resulting service
is injected into `CoordinationWorkflowService`. There is no dedicated provider test for
this factory today. All prompt-run shadow providers and coordination providers are flattened
into the same `CHAT_GATEWAY_PROVIDERS` module graph; provider declaration order is not an
ownership boundary.

## Minimal private seam

Add one application-private collaboration, for example:

```ts
interface CoordinationContinuationReservation {
  reserve(input: {
    readonly clientConnectionId: string;
    readonly command: ContextEvidenceContinuationCommand;
    readonly coordination: {
      readonly coordinationId: string;
      readonly requestRefId: string;
      readonly orchestratorRunId: string;
      readonly primarySubAgentRunId: string;
    };
  }): unknown;
}
```

This is not an inbound port or DTO. It belongs beside the private lifetime/continuation
owner and is injected only into negotiation settlement and the later successor coordinator.
It must not be exported from a package/public barrel.

`NegotiationResolutionWorkflowService` should receive this collaboration in its
constructor and put it in the private settlement context together with correlation copied
from the trusted session and the exact primary run used to create the conclusion. The
settlement context addition is optional/no-op for focused legacy construction and tests.
Neither `NegotiationResolutionWorkflowResult` nor the conclusion/domain types change.

Inside `applyCoordinationResolutionImpact()` the only new call is:

```text
emit existing traces
  -> if complete command exists, try private reserve
  -> apply existing run transitions
  -> publish existing reply
  -> return the same result
```

Putting the hook after traces avoids retaining a reservation when an earlier existing
trace operation already aborts settlement. Putting it before `applyRunTransition()` makes
the old terminal notifier observe `reserved_for_continuation`. No public event, callback,
or `await` belongs between reserve and the old terminal patch.

Do not add reservation methods to `CoordinationWorkflowService`, `CoordinationRuns`,
`RunRegistryService`, or the continuation command. Those wider seams either act too late
or turn private binding authority into a broad run/public collaboration.

## Complete-command and exact-correlation validation

Reserve is attempted only when the conclusion kind is
`context_continuation_requested` and its command is present. The private owner must reject
without throwing into settlement unless all of the following are true:

1. the command is an exact plain data object with the existing required keys only;
2. `kind === 'resume_with_context_evidence'`, `status === 'ready'`, and
   `evidenceKind === 'coordination_response'`;
3. command coordination, request, old orchestrator, and sub-agent ids exactly equal the
   trusted session/primary-run correlation supplied by the resolution owner;
4. the loaded-context entries retain their existing exact shape and every
   `sourceRef` belongs to the same coordination id;
5. the loaded old orchestrator exists, its id equals the session/command orchestrator,
   and its `requestRefId` equals the session/command request;
6. the selected primary sub-agent exists, is named by both command and session, and its
   `orchestratorRunId` equals the old orchestrator;
7. the client connection id is nonblank and matches the principal already owned by the
   attached/retained binding;
8. the lifetime owner supplies the original task and claimed team/user from its private
   attached record; the negotiation caller does not author those values;
9. current binding revision/state and bounded reservation expiry pass inside the lifetime
   owner/registry.

The session may have multiple sub-agents. Correlation must use the exact `primaryRun` that
`NegotiationResolutionWorkflowService` passed to
`CoordinationResolution.concludeForExecution()`, not a later lookup by array index. Missing
old or primary runs means no reservation even if the command identifiers look valid.

The complete command object identity should become the process-local lookup key for the
later resume. Validation copies only value-free ids into private owner state; reservation
id, handle, revision, lease, principal, or seed never enters the command, conclusion,
trace, run output, reply, or result.

## Exception containment

The reserve call is best-effort with respect to the existing continuation:

- no command, missing binding, mismatch, reconnect, stale revision, expiry, registry
  rejection, or private throw produces no reservation;
- the same sub-agent/orchestrator patches, reply, result, and later
  `resumeWithContextEvidence()` still occur;
- only the private reuse path is denied;
- a reserve failure must not be converted into a public trace/error/log payload;
- a successful reservation followed by an existing run-update or reply failure remains
  bounded and expires; the original existing failure remains authoritative;
- the private hook must not catch existing trace, run transition, or publisher failures.

Implement containment as a narrow `try/catch` around only the private reserve call. Do not
wrap `applyRunTransition()` or `publishReply()` in that catch.

## Constructor and factory wiring

Recommended private construction:

```text
PromptRunShadowModeContinuationTransferCoordinator provider (one singleton)
  -> injected into NegotiationResolutionWorkflowService factory
  -> service passes the same instance as settlement reservation collaboration
  -> later ChatPrompt/submission B2 factories inject the same token
```

Use the coordinator class token or one private symbol consistently. Register the provider
exactly once in `PROMPT_RUN_SHADOW_PROVIDERS`; do not construct it again inside
`coordination.providers.ts`. Nest's default provider scope then supplies one instance even
though coordination providers appear before prompt-run providers in the flattened array.

The resolution service constructor can add the private collaboration as a new dependency
while retaining an explicit/default clock for tests. Prefer an options object or append the
new dependency without silently treating it as the existing clock. The factory's `inject`
array and parameters must have identical order.

The internal negotiation client contract currently guarantees only `emit()`, while the
actual `CoordinationWorkflowService.resolve()` client also has `id`. B2-A should strengthen
only the private resolution/settlement client type to the existing
`ChatPromptClientConnectionPort`, or pass a validated connection id from the workflow
factory boundary. It must not change a public socket request or transport contract.

## Required focused tests

### Resolution/settlement tests

- request-context with a real response calls reserve exactly once;
- the reserved command is the same object identity returned in
  `result.continuationCommand` and used by existing continuation trace/run output;
- order is trace -> reserve -> sub-agent patch -> old orchestrator patch -> reply;
- no response/no command and all non-context actions call reserve zero times;
- missing old orchestrator, missing primary run, wrong parent, or trusted-correlation
  mismatch call registry reserve zero times;
- reserve throw and contained reserve rejection preserve exact run patches, reply, result,
  and command values;
- existing trace throw happens before reserve and remains the thrown error;
- existing sub-agent/orchestrator/reply throws are not swallowed after a successful
  reserve;
- no private reservation material appears in trace detail, run output, reply, or result.

There is currently no `coordination-resolution-settlement.test.ts`; add a focused adjacent
test rather than overloading only the resolution workflow test.

### Composition tests

Add a focused `coordination.providers.test.ts` or equivalent aggregate-provider test that
proves:

- the transfer coordinator provider appears exactly once in `CHAT_GATEWAY_PROVIDERS`;
- the `NegotiationResolutionWorkflowService` provider injects the exact coordinator token
  and publisher token once, in factory parameter order;
- the factory returns a service using the supplied sentinel coordinator rather than
  constructing another instance;
- later ChatPrompt/submission provider injection refers to the same token;
- `RESOLVE_NEGOTIATION`, `RESOLVE_COORDINATION`, and
  `SUBMIT_COORDINATION_RESPONSE` continue to use the single existing
  `CoordinationWorkflowService` instance;
- no transition authorizer, prepared-successor issuer, registry handle, or cancellation
  claimant is injected directly into negotiation workflow. Those remain encapsulated by
  the coordinator.

Static source-negative scans should confirm no change under public inbound ports,
Gateway domain, adapters/inbound, publishers/read models/status/inspection, React,
Conversation, Agent Runtime, package exports, or boundary configuration.

## B2-A stop conditions

Return if implementation needs to change the continuation command/result schema, create a
reservation after `settleCoordinationResolution()` returns, infer the primary sub-agent
from untrusted command values, expose raw handle/revision/principal facts, instantiate a
second coordinator, swallow existing settlement failures, or inject the hardened
authorizer directly into negotiation code.

With the seam above, B2-A negotiation wiring is implementable as a bounded private change.
This note authorizes design only; it does not activate reserve or transfer.
