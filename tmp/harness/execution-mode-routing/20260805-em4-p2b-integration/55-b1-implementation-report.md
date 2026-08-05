# EM4 P2-B1 lifetime-hooks implementation report

## Result

P2-B1 implements the production-private ordinary binding lifetime and remains stopped at
the P2-B2 boundary. The effective legacy route, provider/model/tool selection, workspace
policy, response, and Runtime route-session contracts are unchanged.

The implementation is not a continuation transfer activation. No production consumer
reserves, consumes, or authorizes a successor transition.

## Activated private flow

1. Opening shadow observation may return an opaque seed receipt.
2. A bounded singleton lifetime owner stages that receipt by exact request/task identity.
3. Submission claims the staged seed into a process-local candidate using the current
   connection and claimed team/user.
4. Existing route collaboration and route execution preparation run unchanged.
5. Only the persisted orchestrator identifier returned by preparation may attach the
   candidate.
6. The returned attempt-cancellation capability transfers to the existing cancellation
   session owner before execution starts.
7. Normal settlement releases the attempt after abort and Runtime close; active cancel
   cancels it after the same established sequence.
8. Approval and successfully opened handoff-review waits explicitly retain their binding
   before their first waiting patch.
9. Central orchestrator terminal recording notifies the lifetime owner only after store
   save. The owner closes ordinary bindings and preserves a pre-existing continuation
   reservation for P2-B2.

No seed, candidate, handle, revision, or attempt capability is added to request/opening
snapshots, public DTOs, events, read models, package exports, or React.

## Ownership and containment

- The singleton `PromptRunShadowModeBindingLifetimeOwner` owns staged receipts, local
  candidates, attached revisions, retain operations, and terminal delivery.
- Staged and binding-allocation storage share an explicit capacity. The owner mirrors
  registry candidate-creation order, including bounded final tombstones, so reverse
  attachment completion cannot evict a different live binding. Attached entries are
  lazily swept by expiry without a timer. Transient registry rejection preserves retry
  ownership, including a live continuation reservation.
- The in-memory cancellation-session registry owns an attached attempt capability after
  registration. Its claim-before-close state makes settle/cancel races close once.
- Registration failure cancels the attached attempt locally before preserving the
  established failure publication and Runtime close path.
- Missing seed and private create/attach/discard/retain/terminal failures are contained.
  They cannot change the effective route or wait workflow.
- Terminal notification runs for `completed`, `failed`, and `cancelled` only. Store-save
  failure sends no notification; later persistence, quality, or publisher failure still
  sends it without replacing the original result.
- Lifecycle terminal classification is provided by the `PromptRunLifecycle` domain read
  object, preserving the application/domain decision boundary.

## P2-B2 stop proof

- The lifetime owner exposes no reservation, consume, transition-authorizer, or
  run-cancellation-claimant operation.
- Submission activates only create, attach, discard, and attempt cleanup.
- Approval/handoff paths activate only explicit retain.
- Central terminal delivery activates only terminal cleanup.
- No transition authorizer is composed into the production execution path.

## Verification

- focused lifetime/recording/cancellation/approval/handoff/opening/submission tests,
  including route-unavailable/trace/readiness/preparation and private-failure parity:
  PASS;
- actual seed authority → registry → lifetime owner → submission attachment → cancellation
  settlement → central RunRegistry terminal integration: PASS;
- full Chat Gateway suite: `281` files, `954` tests PASS;
- Chat Gateway typecheck: PASS;
- Chat Gateway lint: PASS;
- Chat Gateway build: PASS;
- governance, documentation, plugin contract, and workspace fitness: PASS with a
  sandbox-local Python bytecode cache;
- changed-file Prettier and `git diff --check`: PASS;
- package-wide Prettier remains an unrelated existing baseline failure across roughly
  1,700 files; no bulk formatting was applied.

## Gate

Both independent reviews in `60` and `65` conclude `PASS-LIFETIME-HOOKS`. P2-B1 is
complete. P2-B2 may begin only with its separate preflight; this report does not activate
reservation, consume, successor transfer, transition authorization, or run-set
cancellation proof issuance.
