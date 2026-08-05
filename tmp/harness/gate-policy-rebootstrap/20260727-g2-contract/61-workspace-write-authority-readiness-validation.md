# Workspace Write Authority Readiness Validation

## verdict

**PASS-STOP**

Report `60` is accurate: the current Chat Gateway has no pre-routing boundary
that supplies both product authorization and verified normalized-root evidence
with request/run binding, freshness, revocation, consumption, and opaque
references. Its `STOP` verdict is therefore the only decision-packet-compliant
outcome. This validates the readiness audit; it does not approve an
implementation, activate a capability, or advance G2.

## execution provenance

- Review date: `2026-07-27`
- Repository:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Reviewed revision: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- Task: `task_176c6ce232af`
- Dispatch: `ctx_4110695e3f92`
- Runtime used for the focused validation: Node `v22.23.1`, npm `10.9.8`
- Method: independent source, composition, focused-test, decision-scope, and
  report-format review. No source, test, plan, prior report, configuration,
  manifest, dependency, or public surface was edited.

The governing artifact hashes independently match report `60`:

| Artifact             | SHA-256                                                            |
| -------------------- | ------------------------------------------------------------------ |
| Active plan          | `6c8d8e61d4cee1cd56832b80a5bb930e22e89027a55f43f2115288bee48166f1` |
| Decision packet `90` | `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986` |
| Final review `92`    | `07abec6a08269968acf742e13211788f155b00f525b74848968fe97961730578` |
| Approval record `93` | `c85e71ab60e2e7c645e7af347c33fa44c93eb433264680e33b9da0408c5e1ba6` |

## governing decision

Decision packet `90` defines `WorkspaceWriteAccessEvidence` as authority-grade
only when an existing workspace-edit boundary supplies both product
authorization and a verified normalized root for the intended operation
(`90-public-contract-decision-request.md:332-360`). It expressly rejects path
presence and host `W_OK`, requires missing/conflicting/stale/unverifiable
material to fail closed, requires deterministic and structured routing to
share one immutable result, and permits only opaque value-free evidence refs.

Review `92` passed that contract while leaving its concrete authority adapter
unresolved and requiring implementation to stop if no existing owner boundary
exists (`92-public-contract-decision-final-review.md:211-219`). Record `93`
approves only the bounded contract and preserves the exclusions against
activation, public payload/export/dependency/root-configuration changes, and
hard-floor weakening (`93-public-contract-decision-record.md:24-52`).

Packet `90` repeats the decisive implementation condition: select an adapter
from an existing authorized workspace-edit boundary; if none exists, stop, and
do not substitute path presence or `fs.access`
(`90-public-contract-decision-request.md:759-766`).

## independent pre-routing trace

The current deterministic opening order is:

1. `PromptRunOpeningReadiness.prepare` resolves a workspace string
   (`prompt-run-opening-readiness.ts:54-58`).
2. It creates `requestRefId` (`prompt-run-opening-readiness.ts:59`).
3. It prepares workflow context (`prompt-run-opening-readiness.ts:60-67`).
4. It invokes the Conversation route owner with the string path
   (`prompt-run-opening-readiness.ts:68-74`).

That leaves a precise insertion interval after line 59 and before line 68, but
no current collaborator supplies authority there:

- `PromptRunOpeningReadinessContext` carries only the root resolver, route
  owner, continuation store, request-id provider, and workflow-context provider
  (`prompt-run-opening-readiness-collaborators.ts:22-45`).
- `PromptRunOpeningCollaboration` accepts and forwards only the root resolver
  and route owner for this concern
  (`prompt-run-opening-collaboration.ts:18-37,45-57`).
- `prompt-run-submission.providers.ts` owns both the approval registry and root
  resolver, but opening receives only the root resolver and route owner
  (`prompt-run-submission.providers.ts:98-131`). The registry is supplied only
  to later run execution (`prompt-run-submission.providers.ts:144-159`).

Structured routing is downstream of opening and is not an independent
authority boundary. Its material readiness receives `workspacePath`, then the
current domain projection emits
`{ path: input.workspacePath, hasWriteAccess: true }` whenever a path is
present (`prompt-run-routing-context.ts:48-76`). That is the prohibited
path-presence behavior the approved projection must replace, not reusable
authority evidence.

## authority capability matrix

No inspected boundary satisfies the required conjunction.

| Current boundary/state                           | Product authorization                                       | Verified normalized root                                             | Request/run binding                                                          | Freshness/revocation/consumption                                               | Opaque refs | Result |
| ------------------------------------------------ | ----------------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------- | ------ |
| Route authority and workspace-edit approval path | No settled user/product authorization; policy only          | No; path presence only                                               | Route request only                                                           | None                                                                           | None        | Reject |
| Pending approval registry entry                  | No; status is pending                                       | Carries an unverified path string                                    | Names prior orchestrator/sub-agent/request ids                               | Cancellation while pending only; no freshness or consumption contract          | None        | Reject |
| Durable accepted approval                        | Records acceptance                                          | No root; the root-bearing pending entry is deleted                   | Names the approval's existing run/request ids, not a new pre-routing request | `resolvedAt` only; no expiry, revision, revocation, or consumption             | None        | Reject |
| Transient accepted resolution                    | Records acceptance                                          | Carries the pending path, still unverified                           | Bound to already-created runs/request                                        | Immediately consumed by the resolution/application flow; not a lookup contract | None        | Reject |
| Local workspace-root resolver                    | No                                                          | No; explicit absolute input is returned unchanged                    | None                                                                         | None                                                                           | None        | Reject |
| Workspace approval execution target              | No new authorization proof; only run existence/cancellation | No                                                                   | Existing run lookup only                                                     | Cancellation check at application time                                         | None        | Reject |
| Local workspace-edit applier                     | No                                                          | Lexical containment only; no canonical/symlink-safe root attestation | None                                                                         | None                                                                           | None        | Reject |
| Access-boundary denial flow                      | Negative policy enforcement only                            | No                                                                   | Run opening after a blocked decision                                         | No positive lifecycle                                                          | None        | Reject |

### Approval evidence is insufficient

`WorkspaceEditApprovalRequest` stores run/request ids, status, timestamps, and
descriptive material, but not a root
(`workspace-edit-approval-request-types.ts:52-82`). Only the pending record
stores `workspacePath` and the concrete plan
(`workspace-edit-approval-request-types.ts:84-102`). On resolution, the
registry stores the approved/rejected request and deletes the root-bearing
pending entry (`approval-registry.service.ts:36-55`). The accepted combination
is transient and passed directly to the later approval application workflow.

There is no owner-defined expiry window, revision, revocation observation,
single-use/consumption marker, canonical-root attestation, root-binding ref, or
rule that binds a new pre-routing request to a later run. Reusing a prior
accepted approval would therefore violate both request/run binding and
freshness.

### Root and write mechanisms are insufficient

The `WorkspaceRootResolver` port returns only `string | undefined`
(`workspace-root-resolver.ts:7-14`). Its local implementation returns an
explicit absolute string after trimming, without canonical or authority
verification; only context-ref inference applies `resolve`
(`local-workspace-root-resolver.service.ts:11-31`).

The write-applier port exposes only `applyPlan` and `summarizeDiff`
(`workspace-edit-applier.ts:7-13`). The local adapter uses `resolve` and
`relative` for lexical containment before `mkdir`/`writeFile`
(`local-workspace-edit-applier.service.ts:23-45,59-75`). It does not establish
product authorization, bind an accepted decision to a verified root, return
opaque refs, or canonicalize existing filesystem objects. It is a late
write-time containment mechanism, not pre-routing evidence.

## decision-packet scope check

Report `60` correctly identifies three necessary pre-routing integration files:

1. `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness-collaborators.ts`
2. `application/use-cases/chat-prompt/prompt-run/submission/prompt-run-opening-collaboration.ts`
3. `composition/prompt-run-submission.providers.ts`

An exact search of decision packet `90` finds none of those paths. The likely
owner-state files `application/use-cases/approvals/registry/approval-registry.service.ts`
and
`domain/prompt-run/workspace-edit/workspace-edit-approval-request-types.ts`
are likewise absent. Although packet `90` authorizes a new resolver port and
named downstream projection/consumer families, it does not authorize these
existing opening/composition or approval-owner files. Packet `90` requires any
needed path outside its named families to return to a new explicit decision
gate (`90-public-contract-decision-request.md:764-766`).

The missing file scope is substantive, not clerical: the three Gateway files
are the only current carrier chain into the exact pre-routing interval, while
an approval owner must define any durable authorization/root-attestation
lifecycle. Adding only the already-approved resolver would leave it with no
authority-grade source and no authorized way to reach opening.

## rejected alternatives

The following do not satisfy the decision and must not be implemented:

1. Treating `workspacePath` presence or the current
   `hasWriteAccess: true` projection as authorization.
2. Calling `fs.access`, checking `W_OK`, inspecting process ownership, or
   performing a successful write probe.
3. Treating a pending approval, route policy, or synthetic approval as settled
   product authorization.
4. Scanning/reconstructing approval meaning inside the Gateway or preserving a
   transient accepted object ad hoc.
5. Reusing an accepted approval from a prior request or run.
6. Treating lexical `resolve`/`relative` containment as verified canonical-root
   evidence.
7. Recomputing Conversation route meaning or Agent Runtime policy/grant
   meaning in the Gateway.
8. Adding a socket/public DTO field, package export/subpath, dependency,
   manifest/lockfile, root configuration, or boundary-map change.

## findings

### Blocking: required owner authority contract does not exist

Confirmed. No current source provides the complete authority result, and no
safe join is possible from existing data because accepted approval state loses
the root-bearing pending record and neither approval nor root resolution owns
freshness, revocation, consumption, canonical verification, or opaque refs.
This is the stop condition anticipated by packet `90`, not a defect in report
`60`.

### Blocking: exact pre-routing carrier files are outside packet `90`

Confirmed. The three carrier/composition files are absent from the approved
path list, and the approval-owner files needed to define durable attestation
state are also outside scope. Editing them under packet `90` would exceed the
recorded decision.

### High, medium, or low inaccuracies in report `60`

None found. Its description of current order, owner boundaries, focused tests,
missing files, rejected shortcuts, and required return to a decision gate
matches the reviewed source and governing artifacts.

## focused validation

The focused read-only command from report `60` was rerun under Node
`v22.23.1` and npm `10.9.8`:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/approvals/registry/approval-registry.service.test.ts \
  application/use-cases/approvals/resolution/workspace-approval-resolution-workflow.service.test.ts \
  application/use-cases/approvals/resolution/workspace-approval-resolution-request-workflow.service.test.ts \
  application/use-cases/approvals/workflow/workspace-approval-workflow.service.test.ts \
  adapters/outbound/workspace-root/local-workspace-root-resolver.service.test.ts \
  domain/prompt-run/workspace-edit/workspace-edit-approval-request-lifecycle.test.ts \
  domain/prompt-run/workspace-edit/workspace-edit-approval-path.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts \
  application/use-cases/chat-prompt/routing/structured/structured-prompt-routing.test.ts
```

Result:

```text
Test Files  9 passed (9)
Tests       27 passed (27)
Duration    589ms
```

The tests confirm current behavior: opening routes after path resolution,
structured routing reruns the route owner without a new authority source,
pending approvals resolve through the registry, accepted resolution is handed
to the application workflow, cancelled/missing execution targets prevent
application, and explicit absolute workspace paths are accepted as strings.
They do not prove an authority-grade normalized-root attestation. There remains
no focused `local-workspace-edit-applier.service.test.ts` in the package that
could establish canonical/symlink-safe verification.

## next required decision shape

A new user decision must remain non-activating and explicitly authorize:

1. **Owner contract and owner:** name the existing product-authorization owner
   or approve a bounded owner addition. Define an internal
   authorization/root-attestation result; the descriptive name
   `WorkspaceEditAuthorizationAttestationSource` from report `60` is not
   itself an approved public export.
2. **Exact input and binding:** include the newly created `requestRefId`, actor
   or session scope, intended workspace-edit operation, candidate root, and an
   explicit request-to-later-run binding rule. Prior-run evidence must never
   authorize a new request.
3. **Exact positive proof:** require one owner-authoritative result, or an
   explicitly owner-approved join, proving both current product authorization
   and the same verified normalized/canonical root.
4. **Lifecycle:** define issued/observed time, validity window or revision,
   cancellation/revocation state, root/request/run mismatch behavior, and
   single-use or consumption semantics. Every missing, malformed, stale,
   revoked, cancelled, consumed, or mismatched state fails closed.
5. **Opaque references:** define owner-issued, non-value-bearing
   authorization/root-verification refs; forbid paths, ids, reasons, prompts,
   commands, environment values, credentials, and encoded equivalents.
6. **Exact files:** authorize the selected approval/authority owner files and
   tests plus the three pre-routing Gateway carrier/composition files listed
   above. Keep the already-approved Gateway resolver/projection files bounded
   to pass-through and fail-closed mapping.
7. **Compatibility exclusions:** retain no socket/public DTO/export/subpath,
   dependency, manifest/lockfile, root configuration, boundary-map,
   Conversation/Agent Runtime policy recomputation, Track B, or P1-P4 scope.
8. **Independent validation and rollback:** require owner tests for binding,
   freshness, revocation, consumption, canonical-root identity, negative
   states, and non-leakage; Gateway tests must prove one immutable result is
   shared by deterministic and structured routing. Omission/unavailability is
   the rollback and must produce strict false/unavailable behavior.

Until that explicit decision exists, no writer has authority to implement the
source, carrier wiring, or projection. G2 remains deferred and the correct
action is **STOP**.
