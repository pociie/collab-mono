# EM4 P2-B2-B2 dormant exact cancellation authority implementation report

## Decision proposed for independent review

`PASS-DORMANT-EXACT-CANCELLATION-AUTHORITY`

This slice implements the private, process-local three-run cancellation proof selected by
`94-b2b-cancellation-authority-preflight.md`. It deliberately does not activate the live
transition-authorizer, transition-receipt, binding-consume, or attempt-transfer path.

Baseline: `a215e3f` (`feat(chat-gateway): add dormant reserved carrier foundation`).

## Implemented boundary

- Added `PromptRunShadowModeRunCancellationAuthority` under the prompt-run lifetime owner.
- Added one private issuer input/port beside the existing opaque cancellation challenge and
  claimant contracts.
- Added one composition singleton backed by a frozen, capability-reduced view of `RUN_STORE`.
- Added frozen method-bound issuer and claimant facets over that same singleton.
- Added focused authority and composition-dormancy tests.

No source change was made to Agent Runtime, Conversation, React, the Gateway domain, inbound
adapters/ports, RSC composition, `RunStore`, `RunRegistryService`, cancellation workflow,
cancellation-session registry, boundary maps, or root configuration.

## Proof semantics

The authority:

- exact-validates and freezes the complete continuation correlation;
- permits one challenge issue per exact prepared-successor generation;
- proves the exact old orchestrator, required sub-agent, and persisted successor objects at
  issue time;
- retains the three run witnesses through `WeakRef`, leaving the run store as their strong owner;
- rejects missing, replaced, re-parented, re-associated, task-drifted, or cancelled runs;
- burns a matching challenge before the callback while preserving a rightful challenge across
  foreign generation/correlation mismatches;
- repeats exact identity, relationship, and cancellation checks before and after the callback;
- rejects re-entry, competing evaluation of the same exact run tuple, Promise/thenable results,
  callback failure, expiry, and capacity eviction;
- owns a bounded challenge map (default 256, maximum 4,096) and a bounded TTL (default 30 s,
  maximum 300 s) with lazy sweeping;
- emits only frozen owner facts containing `cancellationChecked: true` and the proven successor
  orchestrator id;
- never mutates run state or publishes/logs/traces proof material.

## Production dormancy

The new composition graph ends at two unconsumed private facets:

```text
RUN_STORE
  -> PromptRunShadowModeRunCancellationAuthority
       -> cancellation challenge issuer (no production consumer)
       -> cancellation claimant (no production consumer)
```

There is still no production provider for `PromptRunShadowModeTransitionAuthorizer`; no
production call to shadow `authorize()` or binding `consume()`; and no transition receipt or
attempt transfer is activated. B2-B3 and B2-C therefore remain separately gated.

## Validation evidence

- Required focused test set after remediation: PASS, 6 files / 79 tests.
- Full Chat Gateway test suite after remediation: PASS, 283 files / 1,101 tests.
- Chat Gateway typecheck: PASS.
- Chat Gateway lint: PASS.
- Chat Gateway build: PASS.
- Central governance fitness: PASS (`[governance fitness] ok`).
- Prettier on all six touched source/test files: PASS.
- `git diff --check`: PASS.
- Forbidden boundary diff against `60982ef`: empty.
- Production `.authorize()` / `.consume()` scan excluding tests: empty.
- Public/inbound/domain/RSC/React cancellation-proof vocabulary scan: empty.

## Remaining gates

1. Independent re-review issued `PASS-DORMANT-EXACT-CANCELLATION-AUTHORITY` after the initial
   RETURN test-evidence gaps were remediated.
2. B2-B3 may now atomically activate reservation plus opening-seed/candidate suppression while
   transition authorization and binding consumption stay dormant.
3. B2-C alone may later connect issuer, claimant, authorizer, and immediate consume in the
   reviewed synchronous critical section.

The first implementation review and remediation are recorded in evidence documents 103 and 104;
the final independent PASS is recorded in document 105.
