# EM4 P2-B2-B3 reserved successor activation implementation report

## Decision proposed for independent review

`PASS-RESERVED-SUCCESSOR-AUTHORITY`

This slice atomically activates the B2-A reservation seam together with the B2-B reserved opening
and candidate-suppression lane. It does not activate the B2-C cancellation/transition critical
section.

Baseline: `3b0f2d2` (`PASS-DORMANT-EXACT-CANCELLATION-AUTHORITY`).

## Activated production path

```text
negotiation resolution
  -> same coordinator reserves the exact complete continuation command
  -> existing settlement and resume
  -> prepareContinuation(command) exactly once
  -> coordinator prepares the exact ready request
  -> ordinary: existing submission lane
  -> reserved/suppression-only: private reserved submission entry
       -> claim exact carrier/request/connection synchronously before first await
       -> effective opening with the ordinary seed stager omitted
       -> optional fresh derivation after opening and before route collaboration
       -> existing route, persistence, registration, execution, failure, and close behavior
       -> no ordinary candidate create/attach/discard
```

## Atomic singleton composition

One class-token `PromptRunShadowModeContinuationTransferCoordinator` is constructed from the
binding lifetime owner and prepared-successor owner. Provider tests use exact-object `toBe`
assertions to prove that the same singleton reaches:

- `NegotiationResolutionWorkflowService` as the reservation collaborator;
- `ChatPromptWorkflowService` as the actual-ready selector;
- `PromptRunSubmissionWorkflows` as the reserved submission claimant.

The submission factory also receives the existing singleton
`PromptRunShadowModeContinuationReadiness` for submission-local fresh derivation.

## Suppression and effective parity

- The existing public `send(client, request)` shape and ordinary lane are unchanged.
- The reserved entry selects suppression before its first asynchronous boundary.
- Authorized, denied, malformed, expired, throwing, replayed, or fresh-derivation-failed reserved
  outcomes call `stageOpeningSeed`, `createCandidate`, `attach`, and `discard` zero times.
- Reserved and ordinary opening variants share workspace resolution, workspace write-access
  evidence, route instruction, continuation memory, and shadow observation. Only the ordinary seed
  stager is omitted from the reserved variant.
- Fresh receipt/generation derivation runs only after opening and before route collaboration, and
  its result is retained only in the method-local reserved lane for later B2-C use.
- Opening failures preserve their original rejection; private transfer/fresh-proof failures keep
  effective execution available without falling back to an ordinary candidate.

## Exact identity evidence

- `ChatPromptWorkflowService` tests prove missing-original parity, one preparation, exact command,
  ready-request, connection, and carrier identity, ordinary routing, reserved routing, and
  denial-only no-fallback routing.
- The cross-boundary integration test uses the real coordinator and proves the same ready request
  crosses prepared proof creation and reserved submission claim once.
- Coordinator tests prove exact reserve delegation and the existing clone, reconnect, mutation,
  replay, capacity, expiry, callback, re-entry, and tombstone semantics.
- Submission tests prove synchronous claim ordering, fresh derivation ordering, every reserved
  zero-edge outcome, and ordinary behavior preservation.
- Composition tests prove exact singleton identity and required collaborator injection.

## B2-C remains dormant

No live path in this slice:

- issues or evaluates the run-cancellation challenge;
- constructs or invokes `PromptRunShadowModeTransitionAuthorizer`;
- calls binding-registry `consume()`;
- transfers an old attempt to the persisted successor.

Those operations remain the separately reviewed B2-C synchronous critical section.

## Boundary and leakage result

The diff is confined to 15 Gateway-private application/composition/test files. No change was made
to public/inbound contracts, the Gateway domain, adapters, RSC, React, Agent Runtime, Conversation,
configuration, or boundary maps. No carrier, reservation claim, prepared receipt, fresh generation,
handle, revision, expiry, or seed was added to a public request, command, run, event, trace, reply,
error, read model, inspection payload, fixture, or React type.

## Validation evidence

- focused post-integration suite: PASS, 5 files / 57 tests;
- full Chat Gateway suite: PASS, 284 files / 1,116 tests;
- Chat Gateway typecheck: PASS;
- Chat Gateway lint: PASS after correcting one type-only import in the new integration test;
- Chat Gateway build: PASS;
- central governance fitness: PASS (`[governance fitness] ok`);
- Prettier on all 15 touched files: PASS;
- `git diff --check`: PASS;
- file-boundary diff against `3b0f2d2`: Gateway-private application/composition/tests only;
- production source scans show no newly activated cancellation issue/evaluate, transition
  authorizer, binding consume, or attempt-transfer consumer.

The package-wide `format:check` still reports the repository's pre-existing broad formatting
baseline (1,727 files); all files touched by this slice pass the targeted Prettier gate.

## Next gate

An independent agent must inspect the diff and evidence against documents 90, 92, and 95 and issue
`PASS-RESERVED-SUCCESSOR-AUTHORITY` before B2-C begins.
