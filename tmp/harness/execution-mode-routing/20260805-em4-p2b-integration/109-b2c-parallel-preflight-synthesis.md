# EM4 P2-B2-C parallel preflight synthesis

## Decision

`PASS-B2C-PREFLIGHT-WITH-SUCCESSOR-IDENTITY-REMEDIATION`

Three read-only tracks audited `ee35745` against controlling documents 72, 75, 79, 94, and 95. The authority and acceptance tracks found the private proof/registry graph ready. The lifetime
track found one concrete prerequisite defect: route preparation receives the object returned by
`PromptRunRuntimeClaimBinding`, but that use case returned the pre-reasoning update object instead
of the final object returned by reasoning persistence. The exact three-run cancellation authority
would therefore reject the normal successor by object identity.

B2-C implementation is authorized only after the final persisted-successor identity is corrected
and independently validated. This correction is an internal run-state collaboration contract; it
does not change a public DTO, transport, domain value, route, provider, model, tool, workspace
policy, event, trace, or React surface.

## Selected critical section

```text
exact persisted successor returned by route preparation
  -> cancellation challenge issue with exact generation/correlation/successor object
  -> lifetime owner burns and validates the exact reservation claim
  -> current handle/revision/reservation challenge
  -> transition authorizer
       -> fresh derivation claim
       -> reservation precheck
       -> exact three-run cancellation precheck
       -> Runtime transition conduct
       -> exact three-run cancellation postcheck
       -> reservation postcheck and transition receipt
  -> immediate registry consume
  -> move the same attached record and allocation entry to successor
  -> return the new registry-epoch attempt capability
  -> existing cancellation session registration
  -> existing prepared execution
```

The coordinator and lifetime consume methods must be synchronous. No `await`, Promise chain,
publisher, event, trace, persistence, session operation, or user callback may occur between
successful authorization and registry consume.

## Owner boundaries

- `PromptRunSubmissionWorkflow` remains the only live caller after successor persistence and
  before cancellation-session registration.
- The existing singleton `PromptRunShadowModeContinuationTransferCoordinator` owns proof ordering
  and delegates authoritative binding state changes.
- `PromptRunShadowModeBindingLifetimeOwner` exclusively owns claim-to-reservation custody, handle,
  revision, reservation id/expiry, attached mapping, allocation mapping, consume, local move, and
  wrapped attempt capability.
- The binding registry remains the sole binding state/revision/attempt-epoch authority.
- The cancellation authority remains the exact run-identity and cancellation-state proof owner.
- The existing transition authorizer remains the only Runtime policy evaluation owner.

## Atomic composition

Composition must add one class-token transition-authorizer provider and extend the existing
lifetime-owner and coordinator factories. The same coordinator singleton already reaches
negotiation, actual-ready selection, and submission. No second coordinator or new public/private
token is needed.

## Failure contract

- Before consume success, any proof, Runtime, challenge, receipt, or consume failure leaves the
  successor executing unbound and never restores ordinary candidate creation.
- A matched transfer attempt is one-shot. Foreign proof mismatches cannot burn the rightful exact
  claim; later failure after an exact claim burns the attempt.
- After consume success, the predecessor mapping and attempt epoch are never restored.
- Cancellation-session registration failure invokes the transferred successor capability once,
  finalizes only the successor epoch, and preserves the established failure publication/close
  behavior.
- Private cleanup failure remains contained and bounded; it cannot replace effective behavior.

## Reconciled implementation boundary

Prerequisite identity correction:

- `application/ports/outbound/run/run-state-collaboration.ts`;
- `application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-claim-binding.ts`;
- adjacent runtime-claim-binding test.

B2-C production boundary after that correction:

- binding lifetime owner and adjacent test;
- continuation transfer coordinator and adjacent test;
- submission workflow and adjacent test;
- shadow composition providers and adjacent test;
- optional comment-only dormancy correction in the transition authorizer;
- bounded integration tests for terminal lifetime and end-to-end transfer.

No Gateway domain, inbound contract, transport, adapter behavior, Agent Runtime, Conversation,
RSC, React, root configuration, or boundary map change is authorized.

## Required acceptance

- exact persisted successor object identity from write through cancellation issue;
- exact issue/challenge/authorize/consume/register/start order;
- same attached/allocation object move, revision advance, and registry-only attempt epoch;
- stale predecessor capability and live successor capability;
- every pre-consume failure preserves effective/public parity with no ordinary fallback;
- registration failure cancels the successor once with no predecessor revival;
- replay, re-entry, thenable, expiry, capacity, drift, cancellation, replacement, and successor-id
  conflict tests;
- one coordinator/authorizer instance and no partial composition graph;
- structural source scans excluding any async gap or private proof leakage;
- focused and full Chat Gateway test/typecheck/lint/build, governance fitness, touched Prettier,
  boundary, and diff checks;
- fresh independent `PASS-IMMEDIATE-CONSUME` before B2-C completes.
