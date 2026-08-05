# EM4 P2-B owner-fact design

## Verdict

`RETURN`

Base reviewed: `7c57ff3`.

P2-B must not activate the dormant transition authorizer on this base. The repository has
the underlying operations needed to recompute most transition material, but it does not
yet have an owner-issued, continuation-bound proof for every lifecycle/check fact accepted
by the authorizer. In particular, there is no production owner for transition `reason`, no
fresh-derivation receipt that retains the exact workspace material used by Runtime, and no
reservation owner that proves active/cancellation state across the synchronous Runtime
evaluation. Passing literal `true` values or caller-selected lifecycle strings would violate
the P2-A activation condition.

The next bounded slice should therefore be **P2-B0 owner-fact hardening**, not broad P2-B
lifetime activation. P2-B0 may change only composition-private Gateway application/port/
adapter code and focused tests. It must leave opening, continuation, effective routing,
Runtime attempts, public DTOs, events, React, provider/model/tool calls, and workspace
authority behavior unchanged.

## Evidence from the current base

The dormant authorizer currently accepts caller-authored `priorMode`, `reason`,
`sessionState`, `workspace`, the complete `checks` object, and `evidenceRefs`
(`prompt-run-shadow-mode-transition-authorizer.ts:14-24`). It forwards those values into
the Runtime input (`:87-99`). Exact-shape validation proves syntax, not provenance.

The existing readiness owner does perform the important source calls in one synchronous
path:

- `DecideConversationPurpose.conduct` (`prompt-run-shadow-mode-readiness.ts:65-69`);
- trusted-mode, workstream, capability, and posture reads (`:70-89`);
- `PromptRunShadowWorkspaceProjection.project` (`:80-83`);
- `DeriveRuntimeExecutionProfile.conduct` (`:90-96`).

However, `observe()` returns only a one-shot seed receipt. The seed keeps workspace
**status**, not the `present_untrusted.root`, and keeps neither the selected transition
cause nor a successor/coordination freshness attestation (`:136-154`). All failures are
converted to `undefined` (`:155-160`), which is correct for shadow observation but cannot
serve as positive transition proof.

`ContinuablePromptRequests.prepareContinuation()` proves only that the original snapshot
was found and that coordination evidence was copied into a successor request
(`context-evidence-continuation.ts:48-69`). It does not call Conversation, capability,
workspace, budget, or Runtime owners, and therefore cannot by itself prove any
`*Reevaluated` flag.

The binding registry owns the reserved record, exact correlations, expiry, revision, and
prior seed. Its current `issue()` checks the reservation only **after** Runtime evaluation
(`in-memory-prompt-run-shadow-mode-binding-registry.ts:275-307`). It has no private
pre/post evaluation challenge or callback. Therefore the future caller cannot truthfully
derive `sessionState: active` or `cancellationChecked: true` from an existing call before
invoking Runtime.

The production continuation seam is correctly located but not activated:
`NegotiationResolutionWorkflowService.apply()` materializes the conclusion at
`negotiation-resolution-workflow.service.ts:71-74` and immediately settles it at `:75`.
Reservation may be inserted between those operations only when the conclusion contains a
materialized continuation command. Fresh transition evaluation belongs later, after
`prepareContinuation()` returns the successor request and immediately before consume.

Finally, repository search finds transition reason literals only in Agent Runtime policy/
tests and Gateway P2-A tests. No production Gateway use case currently owns the semantic
mapping to `explicit_user_request`, `trusted_session_request`,
`automatic_unprivileged`, `loop_execution_required`, `deep_loop_required`, or
`degraded_fallback`.

## Owner matrix

| Runtime input fact                | Existing truthful source                                                                               | What the existing call proves                                                                                | Current gap / verdict                                                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| successor context material exists | `ContinuablePromptRequests.prepareContinuation(command)`                                               | Exact original snapshot exists and returned request includes loaded coordination evidence                    | Useful prerequisite only; does **not** prove reevaluation                                                                    |
| `contextReevaluated`              | fresh `DecideConversationPurpose.conduct` inside `PromptRunShadowModeReadiness`                        | Conversation purpose was recomputed from supplied successor content                                          | No receipt binds that call to the prepared successor, reservation, and same transition attempt: `RETURN`                     |
| `capabilityReevaluated`           | fresh workstream/capability readers plus `DeriveRuntimeExecutionProfile.conduct` inside readiness      | Capability requests and Runtime capability decision were recomputed                                          | Seed receipt has no successor-generation/correlation proof: `RETURN`                                                         |
| `budgetReevaluated`               | fresh `DeriveRuntimeExecutionProfile.conduct`                                                          | Runtime returned a canonical/narrowed budget for the selected mode                                           | Caller can presently claim the boolean independently of the call: `RETURN`                                                   |
| `freshWorkerCostBudget`           | the same fresh Runtime derivation, including returned worker/cost budget                               | A newly derived worker/cost budget exists for this target profile                                            | No freshness receipt; current selector also cannot select `deep_loop`, so no deep-loop escalation may be activated: `RETURN` |
| fresh workspace material          | `PromptRunShadowWorkspaceProjection.project` followed by Runtime derivation                            | Exact zero-grant state used by derivation (`not_requested`, `unavailable`, or `present_untrusted` + root)    | Root is discarded from the seed while authorizer accepts caller workspace: `RETURN`                                          |
| prior mode                        | binding registry's stored old seed                                                                     | Mode attached to the reserved logical binding                                                                | Authorizer accepts caller `priorMode`; later coherence is insufficient provenance: `RETURN`                                  |
| active reservation                | binding registry revision/state/expiry check                                                           | Exact handle, revision, reservation, and unexpired state                                                     | Only checked after evaluation; no evaluation-scoped proof: `RETURN`                                                          |
| `sessionState`                    | no existing Runtime route session may be reused; an evaluation-scoped registry challenge must own this | Old Runtime attempt is intentionally closed and is not a valid continuation session                          | No current owner: `RETURN`                                                                                                   |
| `cancellationChecked`             | binding registry pre/post active-reservation check                                                     | Cancellation/expiry did not win before or during synchronous evaluation                                      | No current pre/post operation: `RETURN`                                                                                      |
| transition `reason`               | no current production owner                                                                            | A reason must describe the actual trusted/automatic/loop cause, not be inferred merely to make Runtime allow | Missing: `RETURN`                                                                                                            |
| transition evidence               | purpose/workstream/capability evidence plus materialized coordination correlation                      | Value-free refs can identify the fresh derivation and continuation cause                                     | Authorizer currently accepts an arbitrary caller array; no opaque owner receipt: `RETURN`                                    |

## Required P2-B0 design

### 1. Replace raw authorizer facts with two opaque, one-shot capabilities

The future production caller must be unable to pass booleans, prior mode, workspace,
session state, reason, or evidence. Its input should be structurally limited to opaque
capabilities, for example:

```ts
interface AuthorizePromptRunShadowModeTransitionInput {
  readonly reservation: PromptRunShadowModeTransitionChallenge;
  readonly derivation: PromptRunShadowModeFreshDerivationReceipt;
}
```

Both objects must be process-local branded empty objects stored in `WeakMap`s. They must
be non-serializable, one-shot, bounded, unexported from package public entries, and absent
from request/event/trace/status/inspection/React models.

### 2. Make fresh readiness a proof-producing owner

Refactor `PromptRunShadowModeReadiness` around one private derivation operation reused by
ordinary `observe()` and a new composition-private continuation method. The continuation
method receives the already prepared successor request plus exact private correlation and
must synchronously execute, in order:

```text
prepared successor request
  -> DecideConversationPurpose
  -> trusted selection
  -> workstream reader
  -> capability reader
  -> workspace projection
  -> posture reader
  -> DeriveRuntimeExecutionProfile
  -> mint one fresh-derivation receipt
```

The authority behind that receipt stores, privately and together:

- a validated successor seed;
- the exact zero-grant workspace state passed to Runtime, including an untrusted root only
  when status is `present_untrusted`;
- a derivation generation nonce and exact successor request/task/coordination correlation;
- the transition cause and value-free evidence refs;
- successful-call facts for context, capability, budget, and fresh worker/cost budget.

The `true` values may be materialized only inside the receipt authority after all named
calls return and validation succeeds. They must never be arguments accepted from the
continuation caller. Any missing snapshot, unavailable reader, thrown derivation, malformed
output, correlation drift, or receipt replay yields no receipt.

### 3. Add a Gateway semantic cause owner; do not encode Runtime allow rules

P2-B0 needs a small pure Gateway owner colocated with fresh mode selection. It describes
why the successor was selected; it must not predict whether Runtime will allow it.

The bounded factual mapping is:

- accepted trusted request/session selection -> `trusted_session_request`;
- Conversation `task` selection -> `automatic_unprivileged`;
- Conversation `loop` selection -> `loop_execution_required`;
- communication fallback caused by workflow-control/low confidence ->
  `degraded_fallback`;
- unchanged communication selected by confident Conversation purpose ->
  `automatic_unprivileged`.

`explicit_user_request` requires a separately authenticated explicit-mode owner and must
not be inferred from free-form prompt text or from approval alone. `deep_loop_required`
requires a separately approved loop/workflow owner. The current selector rejects trusted
`deep_loop` and Conversation purpose never selects it, so P2-B0 must fail closed for a
deep-loop successor. It must not add a mode-to-budget, mode-to-capability, or
reason-to-transition allow table; `EvaluateRuntimeModeTransition` remains the sole policy
evaluator.

### 4. Let the registry own an evaluation-scoped active/cancellation challenge

Add an authorizer-only facade to the existing singleton registry. It should validate the
exact handle/revision/reservation, sweep expiry, and enter a synchronous callback with the
stored prior mode. It must revalidate the same record after the Runtime call and before
minting the transition receipt.

Conceptual flow:

```text
registry.withActiveReservation(correlation, callback)
  -> precheck reserved state + revision + reservation + expiry
  -> mark/claim one evaluation nonce
  -> callback(priorMode, active-evaluation proof)
       -> claim fresh-derivation receipt
       -> construct Runtime input
       -> EvaluateRuntimeModeTransition.conduct
  -> postcheck same record/revision/reservation + nonce
  -> mint transition receipt only for direct allow result
```

The callback must be synchronous (`Promise` is forbidden). If cancellation, terminal,
expiry, reentrant mutation, Runtime denial/throw, derivation replay, or receipt issuance
loses the race, no transition receipt is minted and the fresh receipt is either safely
restored for the same attempt or deterministically invalidated. The registry-derived
evaluation scope is the only source of `sessionState: 'active'` and
`cancellationChecked: true`; it is not the old Runtime route session and must never reopen
or retain that session.

The authorizer obtains `priorMode` from the stored prior seed and constructs all five
check booleans only by claiming the two owner proofs. The P2-B caller cannot see or author
them.

### 5. Preserve activation ordering and ordinary continuation

After P2-B0 independently passes, the later P2-B integration ordering remains:

```text
materialize ContextEvidenceContinuationCommand
  -> reserve exact old binding before old run transition settlement
  -> settle old run/public reply unchanged
  -> prepare existing continuation snapshot
  -> fresh readiness receipt from the prepared successor
  -> active reservation challenge
  -> Runtime transition evaluation
  -> transition receipt mint
  -> atomic consume
  -> submit successor through the existing legacy-effective path
  -> attach the moved logical binding after successor orchestrator creation
```

Shadow failure must never suppress `resumeWithContextEvidence()` or alter its boolean/user
response. On any shadow failure, explicitly close the reservation or let its bounded
deterministic expiry win; continue the current effective continuation without a binding.

## P2-B0 acceptance tests

P2-B0 is `PASS-DESIGN` only when focused tests prove all of the following before any
production caller is composed:

1. the authorizer input type has no raw prior mode, reason, session, workspace, checks,
   evidence, or seed material;
2. each successful receipt proves the exact ordered Conversation, capability, workspace,
   posture, and Runtime derivation calls for the prepared successor;
3. changing successor content, task, coordination, reservation, revision, principal, or
   workspace candidate invalidates the proof;
4. missing/throwing/malformed owner calls mint no fresh receipt;
5. workspace `present_untrusted.root` comes only from the fresh projection and cannot be
   replaced by the caller; positive workspace authority is rejected;
6. transition reason is owner-derived, while explicit/deep-loop reasons fail closed in
   this slice;
7. registry precheck occurs before Runtime and postcheck occurs before mint; cancellation,
   expiry, terminal, replay, and reentrant mutation each win cleanly with no receipt;
8. Runtime receives five `true` checks only after both proof claims; spies verify the
   named owner calls and order rather than merely matching a literal object;
9. denial, inactive decision, stop reason, malformed direct result, or Runtime throw cannot
   mint or consume;
10. no public carrier/export/read-model/event/trace/log/fixture/React surface contains any
    receipt, seed, workspace root, mode, or transition fact;
11. the authorizer/registry remain dormant after P2-B0, with no opening, continuation,
    settlement, approval, cancellation, or submission call site;
12. existing effective continuation, route/profile/topology/provider/tool/workspace calls
    and Runtime route-session close counts are byte-for-byte/spy-identical.

## Stop conditions

Return again if P2-B0 requires any of the following:

- a caller-authored `true`, lifecycle state, reason, prior mode, workspace, or evidence;
- treating `prepareContinuation()` alone as context reevaluation;
- treating a seed receipt alone as freshness proof;
- using or reopening the old Runtime route session;
- deriving `explicit_user_request` or `deep_loop_required` from prompt text or target mode;
- duplicating Agent Runtime transition, capability, budget, or workspace policy in Gateway;
- adding a public/internal DTO field, broad event bus, package export, React surface, or
  positive workspace authority;
- activating candidate creation, attachment, reservation, authorizer, or consume before
  P2-B0 receives an independent security/race review.

## Decision

Current P2-B activation is **not authorized**. Dispatch only the bounded P2-B0
owner-fact-hardening slice above, keep every registry/authorizer production consumer
dormant, and require an independent review before returning to P2-B integration.
