# Workspace Write Authority Contract Decision Review

## verdict

**PASS**

Decision packet `62` is sufficient for a standalone user `yes` or `no`
decision. It closes the report-`60`/`61` contract and path-scope stop without
claiming approval, activating a capability, or authorizing a
production-positive authority source. No hidden high-, medium-, or low-severity
scope correction was found.

## execution provenance

- Review date: `2026-07-27`
- Repository:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Reviewed revision: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- Task: `task_b2d0f840185b`
- Dispatch: `ctx_ba7442490e1e`
- Review method: independent comparison of reports `60` and `61`, packet `62`,
  and the current deterministic opening, structured routing, workspace
  projection, approval, root, write, and composition sources. No source, test,
  plan, packet, prior report, manifest, dependency, configuration, or public
  contract was edited.

Reviewed artifact hashes:

| Artifact             | SHA-256                                                            |
| -------------------- | ------------------------------------------------------------------ |
| Report `60`          | `51631b4a4f9ac48d2c9ffca96c96b1dd1960555a4919b36164b6894ebfb8e7f8` |
| Report `61`          | `ac66e3c259f1137c20af1e63eceff9ef3e143b1c91ec8a6213dfe13cde4f9115` |
| Decision packet `62` | `9d39463107e17826b56cac0d5fee4b18286ea08221ff58ade814aeeb48d23c3d` |

## decision-state review

Packet `62` is explicitly non-approving:

- `decision_status` is `awaiting_explicit_user_decision`;
- the requested record is exactly `yes | no`;
- capability activation is `none`;
- `development_open` is false;
- a production-positive authority source is not authorized; and
- G2 remains deferred (`62-workspace-write-authority-contract-decision-request.md:3-16`).

The approval question names only the internal
`workspace-write-authority-v1` contract, the fail-closed unavailable source,
and bounded pre-routing carriers
(`62-workspace-write-authority-contract-decision-request.md:18-24`). The
consequences of both `yes` and `no` are complete and asymmetric in the right
way: `yes` permits only the strict carrier correction, while `no` leaves the
independently validated `PASS-STOP` in force
(`62-workspace-write-authority-contract-decision-request.md:664-694`).
Silence and prior approvals cannot answer this gate.

## owner and contract review

### Owner placement is bounded and non-circular

Packet `62` selects a new internal Chat Gateway workspace-write authority
lifecycle with the repository's standard ownership split:

- domain owns immutable lifecycle vocabulary and binding invariants;
- application owns the source port, descriptor-safe admission, projection, and
  orchestration;
- an adapter supplies the mechanism; and
- composition binds only the fixed unavailable mechanism
  (`62-workspace-write-authority-contract-decision-request.md:92-110`).

This is a bounded owner addition, not a scan of the approval registry, a copy of
Conversation or Agent Runtime policy, or a filesystem inference. It is
non-circular because the first implementation has no positive source and
depends on no route, approval, path, host-writability, or environment result.
Any later positive adapter must return to a separate decision naming its actual
storage, canonical-root verifier, opaque-reference issuer, lifecycle owner,
and final-edge integrations.

### Discriminated internal types are complete

The packet defines:

- a fixed policy version and operation;
- value-free negative reason codes;
- revocation, cancellation, and consumption states;
- a `phase: 'prepare'` input bound to the new `requestRefId`, principal,
  operation, candidate root, and observation time;
- discriminated `unavailable`, `verified_read_only`, and `authorized`
  preparation results;
- separate root-verification and authority-lifecycle snapshots;
- discriminated `bind_run` input/results; and
- discriminated `consume` input/results
  (`62-workspace-write-authority-contract-decision-request.md:114-330`).

The source interface exposes only `prepare`, `bindRun`, and `consume`. The
first authorized slice calls only `prepare`; positive run binding and
consumption remain contract vocabulary for a future separately approved
source, not reachable production behavior.

## positive-material safety review

Although no positive implementation is authorized, the proposed positive
contract has the required hard conditions:

| Required property       | Packet-`62` evidence                                                                                                                                   | Result |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| Exact request binding   | Preparation result must match the newly created `requestRefId`; prior requests/runs cannot satisfy later phases                                        | Pass   |
| Exact operation binding | Input and every phase use only `workspace_edit_plan`; mismatch fails closed                                                                            | Pass   |
| Canonical-root binding  | The source must verify one canonical root for the candidate and intended operation; later consumption requires the same root authority                 | Pass   |
| Freshness               | Root and authority intervals require `issuedAt <= observedAt < expiresAt`                                                                              | Pass   |
| Revision currency       | Root, authority, revocation, cancellation, and consumption revisions must equal current owner state                                                    | Pass   |
| Revocation/cancellation | Both states must be `active`; either negative state returns unavailable                                                                                | Pass   |
| Consumption             | Preparation requires `available`; `consume` atomically changes it to `consumed` immediately before the later write edge; failed writes remain consumed | Pass   |
| Later run binding       | `bindRun` atomically joins the original request/ref to the new orchestrator; `consume` additionally names the sub-agent and settled approval           | Pass   |
| Approval separation     | A settled approved result is required only at later consumption; pending/synthetic/prior-run approval cannot satisfy it                                | Pass   |
| Opaque refs             | Authorization, root verification, request/run binding, run binding, and consumption refs are owner-issued and non-derived                              | Pass   |
| Snapshot integrity      | Positive material must be immutable own data with no accessors, symbols, extras, inherited fields, sparse arrays, or proxy-dependent meaning           | Pass   |

These requirements are stated as owner-source invariants, not facts the Gateway
may manufacture. The stop conditions separately require any later positive
proposal to prove current authorization and the same canonical root with fresh
revisions and exact request/run binding
(`62-workspace-write-authority-contract-decision-request.md:720-735`).

Opaque references are expressly forbidden from containing or encoding paths,
request/run/user/team ids, reasons, prompts, commands, environment values,
credentials, or approval prose
(`62-workspace-write-authority-contract-decision-request.md:400-403`).

## strict-default and negative-state review

The first implementation is strict-only:

- composition binds only the unavailable source;
- it never inspects the filesystem, approval registry, process identity, host
  writability, or environment;
- it produces false/unavailable evidence with no refs;
- no authorized source, canonical verifier, approval retention, run binding,
  consumption integration, or final-write change is authorized; and
- positive contract fixtures cannot become production composition
  (`62-workspace-write-authority-contract-decision-request.md:332-353,433-452`).

The resolver must snapshot and admit source material inside one descriptor-safe
catch-all boundary. Omission, source error, malformed or hostile material,
request/operation/root mismatch, staleness, expiry, revision drift,
revocation, cancellation, consumption, and unsupported discriminants all map
to false/unavailable. A false result may retain a candidate path only as
non-authoritative routing context; no caller may promote it
(`62-workspace-write-authority-contract-decision-request.md:355-403`).

The packet explicitly rejects path presence, `fs.access`, `W_OK`, write probes,
process identity, registry scans, constructed approvals, pending or synthetic
approval, and prior-run reuse. There is no permissive fallback.

## current-source and carrier-path review

The packet's source reconciliation matches the repository:

1. `PromptRunOpeningReadiness.prepare` resolves the current path
   (`prompt-run-opening-readiness.ts:54-58`).
2. It creates `requestRefId` (`prompt-run-opening-readiness.ts:59`).
3. It calls the Conversation owner without explicit `hasWriteAccess`
   (`prompt-run-opening-readiness.ts:68-74`).
4. Opening collaborators currently expose no authority resolver
   (`prompt-run-opening-readiness-collaborators.ts:22-45`).
5. Opening composition forwards only the root resolver and route owner
   (`prompt-run-opening-collaboration.ts:18-37,45-57`).
6. Submission composition owns the root resolver and approval registry but
   supplies neither authority-grade material nor a resolver at opening
   (`prompt-run-submission.providers.ts:98-159`).
7. Downstream routing context currently maps any present path to
   `hasWriteAccess: true`
   (`prompt-run-routing-context.ts:48-76`).
8. Structured routing constructs another Conversation call without explicit
   `hasWriteAccess` (`structured-prompt-routing.ts:23-62`).

Packet `62` now names all three missing files identified by reports `60` and
`61`:

1. `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness-collaborators.ts`;
2. `application/use-cases/chat-prompt/prompt-run/submission/prompt-run-opening-collaboration.ts`; and
3. `composition/prompt-run-submission.providers.ts`.

It also names the new internal domain/source/resolver/unavailable-adapter
files, their focused tests, `workspace.providers.ts`,
`prompt-run.providers.test.ts`, opening readiness and test, and every existing
carrier from `PromptRunSubmissionWorkflow` through route collaboration,
runtime material, routing material, structured readiness, structured routing,
and the routing-context projection
(`62-workspace-write-authority-contract-decision-request.md:454-511`).

No additional existing file is required by the current call chain:

- the changed opening snapshot type lives in the named opening-readiness file;
- submission workflow owns the first downstream destructure and is named;
- route-collaboration collaborator interfaces import the named readiness input
  types, so they do not require a separate edit;
- structured-readiness collaborators import the named structured-routing
  input type, so they do not require a separate edit;
- the existing Conversation inbound type already accepts optional
  `hasWriteAccess`; and
- the structured-routing file can pass the explicit boolean at its existing
  `RouteInstructionRequest.conduct` call without a Conversation or public type
  change.

The deterministic source call is specified exactly once after request-id
creation and before the first route call. The same deeply immutable
`WorkspaceWriteAccessEvidence` instance is retained in the opening snapshot
and carried through all named stages. Deterministic and structured calls both
receive its false boolean, structured routing never calls the source again,
and skips/failures cannot widen authority
(`62-workspace-write-authority-contract-decision-request.md:405-431`).

## scope and compatibility review

Packet `62` explicitly excludes edits to approval registry/lifecycle/workflow,
root resolver, write applier, run-opening/recording, approval settlement, and
the final write edge in the first slice
(`62-workspace-write-authority-contract-decision-request.md:548-567`).
Those exclusions prevent the strict carrier work from implying a positive
source.

It also authorizes no:

- socket, public DTO, CLI, reply, trace, status, or model-prompt field;
- package index/export/subpath, dependency, manifest, lockfile, root config, or
  boundary-map change;
- Conversation or Agent Runtime edit or recomputation;
- A4 implementation;
- provider, MCP, tool, executable skill, hook, grant, credential, external
  action, or distributed A2A capability;
- `development_open`, relaxation allowlist, Track B, or P1-P4 scope; or
- weakening of A1/A2/A3 or existing approval, execution-target, cancellation,
  workspace/path, network/secret, and write-time hard floors
  (`62-workspace-write-authority-contract-decision-request.md:644-714`).

The intentional compatibility effect is stated clearly: prompts retain their
workspace path as context but receive explicit false/unavailable authority, so
current path-presence-based workspace-edit routing can become blocked until a
separately approved positive source exists. Public shapes remain compatible.

## ownership, validation, rollback, and rejection

The sole-writer DAG is safe and non-overlapping:

```text
explicit user yes
  -> W1 internal contract + unavailable source
  -> W2 opening/composition carrier
  -> W3 deterministic-to-structured carrier
  -> V1 independent contract/source validation
  -> V2 independent Gateway routing/compatibility validation
  -> fan-in with G2 still deferred
```

W1-W3 serialize shared work, each has exact file ownership, and both validators
must be independent from all writers and write only validation reports
(`62-workspace-write-authority-contract-decision-request.md:569-595`).

The validation matrix covers hostile descriptors/proxies, every negative
lifecycle state, zero source/host calls, exact false delivery, one source call,
same-object identity, structured failure/skip behavior, public compatibility,
non-leakage, scope, exports, dependencies, configuration, boundary fitness,
package tests, typecheck, build, and lint
(`62-workspace-write-authority-contract-decision-request.md:597-642`).

Rollback is the fixed unavailable source followed by restart. It restores the
same strict false/unavailable result without restoring path-presence authority
or weakening approval/write containment
(`62-workspace-write-authority-contract-decision-request.md:644-662`).

A `no` records no implementation authority and retains `PASS-STOP`. Every
unnamed path or proposed positive source, verifier, approval retention,
run-binding, consumption, final-write, public, export, dependency, root,
provider, or socket requirement returns to a new explicit gate.

## findings by severity

- Blocker: none.
- High: none.
- Medium: none.
- Low: none.
- Informational: the positive discriminants and later lifecycle phases are
  contract vocabulary only. Packet `62` correctly requires a separate future
  yes/no decision before any production-positive source or final-edge
  integration can exist.

## recommendation

**PASS the packet to the user for the exact recorded `yes` or `no` decision.**

This review records neither answer. Until the user explicitly records one,
`decision_status` remains `awaiting_explicit_user_decision`, no implementation
may start, no capability is activated, and G2 remains deferred.
