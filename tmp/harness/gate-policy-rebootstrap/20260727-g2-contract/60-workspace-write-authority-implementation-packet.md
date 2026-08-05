# Workspace Write Authority Implementation Readiness Packet

## verdict

**STOP**

There is no existing Chat Gateway boundary that can return both product
authorization and verified normalized-workspace-root evidence at the exact
pre-routing point. The current route/access policy, approval registry, accepted
approval workflow, root resolver, and write applier each own only part of the
meaning, and combining them would either treat a path/policy/pending approval as
authority or require files and an owner contract outside decision packet `90`.

No `WorkspaceWriteAccessEvidence` implementation may start from this packet.
G2 remains deferred, `development_open` remains inactive, and P1-P4 remain
unselected.

## execution_provenance

- Review date: `2026-07-27`
- Repository:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Reviewed repository revision:
  `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- Task: review-only readiness audit for the approved
  `WorkspaceWriteAccessEvidence` step
- Selected active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- Governing decision artifacts:
  - `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/90-public-contract-decision-request.md`
  - `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/92-public-contract-decision-final-review.md`
  - `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/93-public-contract-decision-record.md`
- Method: source, composition, and focused-test inspection plus a focused
  regression run. No source, test, plan, prior report, public surface, package
  manifest, dependency, or configuration file was edited.

The reviewed governing artifact hashes were:

| Artifact             | SHA-256                                                            |
| -------------------- | ------------------------------------------------------------------ |
| Active plan          | `6c8d8e61d4cee1cd56832b80a5bb930e22e89027a55f43f2115288bee48166f1` |
| Decision packet `90` | `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986` |
| Final review `92`    | `07abec6a08269968acf742e13211788f155b00f525b74848968fe97961730578` |
| Approval record `93` | `c85e71ab60e2e7c645e7af347c33fa44c93eb433264680e33b9da0408c5e1ba6` |

## governing_constraints

### Active gate state

- The active plan says G1 passed, G0B is formally conditional, G2 is deferred
  with A1/A2/A3 passed, and the active wave is the Conversation and Agent
  Runtime strict-parity owner contracts
  (`harness-gate-policy-rebootstrap-implementation-plan.md:31-38`).
- The same status table keeps G2 deferred and Track B P1-P4 `not_selected`
  (`harness-gate-policy-rebootstrap-implementation-plan.md:45-52`).
- G2 remains deferred until A4 and owner posture/rollback are closed
  (`harness-gate-policy-rebootstrap-implementation-plan.md:68-73`).
- The approved next action names authority-grade
  `WorkspaceWriteAccessEvidence` as the correction for path presence, retains
  public socket compatibility, and reserves activation for a later G3 packet
  (`harness-gate-policy-rebootstrap-implementation-plan.md:1623-1649`).

### Required authority meaning

Decision packet `90` requires the gateway-local result:

```ts
interface WorkspaceWriteAccessEvidence {
  readonly hasWriteAccess: boolean;
  readonly workspacePath?: string;
  readonly source: 'authorized_workspace_edit_boundary' | 'verified_read_only' | 'unavailable';
  readonly evidenceRefs: readonly string[];
}
```

The result is authority-grade only when the existing workspace-edit
access/approval boundary authorizes the request **and** the normalized workspace
root is verified for the intended operation
(`90-public-contract-decision-request.md:332-350`). Path presence and host
`W_OK` are explicitly insufficient; missing, conflicting, stale, or
unverifiable evidence must be false, and deterministic and structured routing
must receive the same immutable evidence
(`90-public-contract-decision-request.md:351-356`). Evidence refs must be
opaque and contain no paths, commands, prompts, environment values,
credentials, approval reasons, or secret-bearing material
(`90-public-contract-decision-request.md:358-360`).

The final review passed the **contract**, not a concrete adapter. It explicitly
records that the authority-grade workspace-write adapter was unresolved and
that implementation must stop if no existing authorized boundary exists
(`92-public-contract-decision-final-review.md:211-219`). Approval record `93`
authorizes only bounded later implementation of that contract and preserves
the exclusions against activation, public payload/export/dependency/root
configuration changes, and hard-floor weakening
(`93-public-contract-decision-record.md:24-52`).

### Architecture placement

- Repository guidance assigns business language to domain, ports/use cases to
  application, external/runtime mechanisms to adapters, and wiring to
  composition (`AGENTS.md:31-45`).
- The module operating model forbids domain-to-infrastructure imports,
  application-to-concrete-adapter imports, and default-feature exposure of
  concrete adapters
  (`docs/architecture/module-operating-model.md:36-58`).
- A new authority source therefore cannot be synthesized in routing domain
  code, and a concrete filesystem check cannot be promoted to product
  authorization by a gateway use case.

## exact_pre_routing_point

The deterministic route is opened in this order:

1. `PromptRunOpeningReadiness.prepare` asks `WorkspaceRootResolver` for a path
   (`prompt-run-opening-readiness.ts:54-58`).
2. It creates the request reference id (`prompt-run-opening-readiness.ts:59`).
3. It calls the Conversation route owner immediately with the path
   (`prompt-run-opening-readiness.ts:68-74`).

Therefore an immutable write-access result shared by deterministic and
structured routing must be resolved after the request reference exists and
before the call at `prompt-run-opening-readiness.ts:68`.

Current composition cannot supply such a collaborator:

- `PromptRunOpeningReadinessContext` contains only the root resolver, route
  request, continuation store, request-id provider, and workflow-context
  provider
  (`prompt-run-opening-readiness-collaborators.ts:22-36`).
- `PromptRunOpeningCollaboration` forwards only the root resolver and route
  request (`prompt-run-opening-collaboration.ts:18-37,45-57`).
- `prompt-run-submission.providers.ts` receives the approval registry and root
  resolver, but passes only the root resolver and route request into opening;
  the approval registry is not passed until run execution
  (`prompt-run-submission.providers.ts:98-131,144-159`).

The structured path is later built from
`PromptRunRoutingMaterialReadiness.prepare`
(`prompt-run-routing-material-readiness.ts:47-80`) and is passed into the
structured judgement before the Conversation route owner is invoked again
(`structured-prompt-routing.ts:35-62`). The current projection makes every
present workspace path writable:
`PromptRunRoutingContextProjection.from` emits
`{ path: input.workspacePath, hasWriteAccess: true }`
(`prompt-run-routing-context.ts:48-76`). This is the exact path-presence
baseline that packet `90` requires removing, not an authority source that can
be reused.

## authority_state_analysis

The reviewed states are distinct and must not be collapsed:

| State                  | Current source                                                                             | What it proves                                                                                                                                         | Why it is not pre-routing write authority                                                                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route policy           | `RouteExecutionAuthorityAssessment` and `WorkspaceEditApprovalPath`                        | Whether a route/tool policy is read-only, plan-only, approval-before-write, or write-allowed; whether an editable request should enter approval review | It is calculated from route contract, runtime tool policy, and mere path presence. It neither verifies an accepted authorization nor verifies the root.                                                       |
| Pending approval       | `PendingWorkspaceEditApproval` in `ApprovalRegistryService`                                | A concrete plan and workspace path are awaiting a decision for named run/request ids                                                                   | Its status is `pending`; it is not user acceptance and cannot authorize routing or writing.                                                                                                                   |
| Accepted approval      | Resolved `WorkspaceEditApprovalRequest` plus the transient accepted resolution             | The pending approval was changed to `approved` at `resolvedAt`                                                                                         | The durable approved request no longer carries the workspace path or plan; the pending entry containing them is deleted. It has no expiry, revocation, consumption, or normalized-root verification contract. |
| Actual write execution | `WorkspaceApprovalWorkflowService.accept` and `LocalWorkspaceEditApplierService.applyPlan` | After acceptance and run lookup/cancellation checks, the supplied plan is written                                                                      | This occurs after routing and after approval resolution. Its lexical path containment is an execution check, not a reusable product-authorization attestation or verified pre-routing root.                   |

### Route policy is policy, not settled authority

- Route authority is derived from the Conversation contract and constrained by
  runtime tool policy
  (`route-execution-authority-assessment.ts:41-65,133-165`).
- The policy can say `write_allowed`, yet the approval requirement still says
  approval is required for a workspace-edit route
  (`route-execution-authority-assessment.ts:67-105`).
- `WorkspaceEditApprovalPath` treats a trimmed path plus non-disabled policy as
  enough to enter `approval_review`
  (`workspace-edit-approval-path.ts:20-54`). It does not inspect an approval
  settlement or verify a root.
- The disabled-policy access boundary only publishes a blocked run/response and
  route-policy trace (`workspace-edit-access-boundary.ts:36-97`;
  `workspace-edit-access-boundary-resolution.ts:54-76`). A denial boundary is
  not positive write authority.

### Pending approval is not accepted approval

- `WorkspaceEditApprovalRequest` contains run/request ids, status, timestamps,
  and optional file descriptions, but no workspace root
  (`workspace-edit-approval-request-types.ts:52-82`).
- Only `PendingWorkspaceEditApproval` contains `workspacePath` and the concrete
  plan (`workspace-edit-approval-request-types.ts:84-102`).
- Lifecycle resolution accepts only a still-pending record and changes its
  status to approved/rejected
  (`workspace-edit-approval-request-lifecycle.ts:64-68,88-137`).

Treating the pending object as positive evidence would manufacture an approval
before the user decision and violate packet `90`.

### Accepted approval is not a reusable, root-bound attestation

- The registry stores the approved request, then deletes the pending entry that
  contains `workspacePath` and plan
  (`approval-registry.service.ts:36-55`).
- The focused registry test explicitly asserts that an accepted request remains
  with `status: approved` while
  `getPendingWorkspaceEditApproval('approval-1')` is `undefined`
  (`approval-registry.service.test.ts:37-60`).
- The remaining approved request has run/request ids but no root, validity
  window, revocation revision, use/consumption marker, or root-verification
  reference. `resolvedAt` alone cannot prove freshness.
- The transient accepted resolution contains both approved request and pending
  data (`workspace-edit-approval-request-types.ts:104-115`), but it is consumed
  by the resolution workflow immediately
  (`workspace-approval-resolution-workflow.service.ts:36-49`); it is not a
  pre-routing lookup surface.

An approved plan from a prior run also cannot authorize a new pre-routing
request. Run scope currently checks only whether a supplied id equals the
approval's orchestrator or sub-agent run id
(`workspace-edit-approval-request-lifecycle.ts:70-74`), while the new request
has no orchestrator/sub-agent run yet at the exact pre-routing point.

### Execution checks are not pre-routing authority

- Acceptance looks up the two existing runs, rejects a missing/cancelled
  execution target, then calls `applyPlan`
  (`workspace-approval-workflow.service.ts:54-105`).
- `WorkspaceEditApprovalExecutionTarget` proves only that both run objects are
  present (`workspace-edit-approval-execution-target.ts:23-66`); it does not
  verify authorization freshness or workspace-root identity.
- `LocalWorkspaceEditApplierService` lexically normalizes the supplied root,
  rejects lexical traversal/protected path strings, creates directories, and
  writes files (`local-workspace-edit-applier.service.ts:23-45,59-75`).
- It does not return an authorization decision, does not bind the resolved root
  to the accepted approval, and does not expose an immutable evidence ref.
- It also does not canonicalize existing filesystem objects before writing, so
  its `relative(resolve(root), resolve(root, file))` test must not be described
  as symlink-safe authoritative root verification.

Using this adapter as the pre-routing source would move execution-mechanism
meaning into authorization, happen too late, and require an unauthorized edit
to the existing adapter/port.

### Root resolution is not root verification

- The `WorkspaceRootResolver` port returns only `string | undefined`
  (`workspace-root-resolver.ts:7-14`).
- For an explicit absolute path, the local implementation returns the trimmed
  input unchanged; only the context-ref inference branch uses `resolve`
  (`local-workspace-root-resolver.service.ts:11-31`).
- The focused test confirms direct acceptance of an explicit absolute string,
  not an authorization or verification proof
  (`local-workspace-root-resolver.service.test.ts:4-30`).

The root resolver has no actor, request, run, approval, clock, expiry,
revocation, or evidence-reference inputs. It cannot satisfy either product
authorization or staleness/run binding.

## why_the_approved_file_set_cannot_close_the_gap

Packet `90` authorizes a new outbound
`application/ports/outbound/workspace/workspace-write-access-resolver.ts`, new
gate composition/provider files, the named routing/readiness/domain consumers,
private recorder, runtime carriers, and paired focused tests
(`90-public-contract-decision-request.md:704-751`). It then requires the
concrete adapter to be selected from an **existing authorized** workspace-edit
boundary; if none exists, implementation stops
(`90-public-contract-decision-request.md:759-762`).

No existing source meets that requirement. Further, placing the authorized new
port at the exact pre-routing point would require at least these current files,
which packet `90` does not list:

- `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness-collaborators.ts`
- `application/use-cases/chat-prompt/prompt-run/submission/prompt-run-opening-collaboration.ts`
- `composition/prompt-run-submission.providers.ts`

Reusing accepted approval state would additionally require changing an
authority-owning source such as:

- `application/use-cases/approvals/registry/approval-registry.service.ts`; and/or
- `domain/prompt-run/workspace-edit/workspace-edit-approval-request-types.ts`

to retain and expose authoritative root/freshness/revocation/consumption
material. Those files are also outside the authorized path families. Packet
`90` says any required path outside the named families returns to an explicit
decision gate and forbids socket adapters, public DTOs, exports, root
configuration, dependencies, or owner-policy copies
(`90-public-contract-decision-request.md:764-766`).

## exact_missing_authority_contract

Implementation is blocked on an owner-approved,
`WorkspaceEditAuthorizationAttestationSource` (name descriptive, not an
authorized new export) available before deterministic routing. The missing
contract must, in one owner-authoritative result or two explicitly joined
owner-authoritative results, establish all of the following:

1. **Product authorization:** the current actor/request is allowed to enter the
   workspace-edit/approval workflow. A route classifier result, tool-policy
   label, pending approval, synthetic approval, environment mode, path
   presence, or host writability is not sufficient.
2. **Verified normalized root:** the owner-verified normalized root for the
   intended operation, not merely a trimmed or lexically resolved request
   string.
3. **Request/run binding:** binding to the pre-routing `requestRefId`, with an
   explicit rule carrying that binding to the later orchestrator/sub-agent run.
   A prior run's accepted approval must never authorize a new run.
4. **Freshness and revocation:** owner-defined issued/resolved time, validity
   window or revision, revocation/cancellation state, and observation time so
   missing/stale/revoked/consumed material fails closed.
5. **Root binding:** the authorization and root-verification facts must name the
   same normalized root and intended operation; mismatch fails closed.
6. **Opaque references:** the owner issues non-value-bearing authorization and
   root-verification references suitable for projection into
   `evidenceRefs`. The gateway may not derive them by embedding or trivially
   encoding paths, ids, reasons, prompts, environment values, or credentials.
7. **Negative states:** pending, rejected, cancelled, missing, malformed,
   stale, revoked, consumed, root-mismatched, request-mismatched, and
   run-mismatched outcomes must be representable without throwing a permissive
   fallback.

Packet `90`'s already-approved `WorkspaceWriteAccessEvidence` remains the
gateway projection of that missing source, not a replacement for it. The
source owner, lifecycle semantics, exact input/output type, storage/lookup
authority, authorized integration files, and request-to-run binding require a
new explicit decision. This report deliberately does not invent a gateway
registry scan, filesystem fallback, synthetic approval, or public DTO.

## implementation_slices_after_a_new_decision

These are readiness requirements, not authorization to implement.

1. **Owner authority-source slice**
   - Select the true product-authorization owner.
   - Define the attestation lifecycle, normalized-root verifier, request/run
     binding, freshness/revocation/consumption semantics, and opaque-ref issuer.
   - Authorize the exact owner files and independent tests.
2. **Gateway resolver adapter slice**
   - Implement the already-approved
     `WorkspaceWriteAccessResolver` port against only that owner source.
   - Map negative states to
     `{ hasWriteAccess: false, source: 'unavailable' | 'verified_read_only' }`.
   - Do not call `fs.access`, inspect `W_OK`, infer from a path, scan the
     approval registry ad hoc, or construct an approval.
3. **Exact pre-routing wiring slice**
   - Explicitly authorize the three missing opening/collaboration/composition
     integration files listed above.
   - Resolve once after `requestRefId` creation and before deterministic route
     invocation.
   - Carry the same immutable result into routing-material readiness and
     structured route consultation.
4. **Private evidence and compatibility slice**
   - Record only opaque refs and stable codes in the private recorder.
   - Preserve socket/CLI/reply/trace/status/public DTO and package export
     compatibility.
5. **Independent validation slice**
   - Use a different validator from every implementation writer.
   - Re-run scope, non-leak, public-shape, dependency/export/boundary, package,
     typecheck, build, and fitness checks before G2 fan-in.

## required_test_matrix_for_any_reproposal

| Scenario                                                                 | Expected result                                                                             |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Owner-authorized request + verified same normalized root + fresh binding | `hasWriteAccess: true`, source `authorized_workspace_edit_boundary`, opaque nonempty refs   |
| Verified root + no product authorization                                 | false; never promoted by path or host state                                                 |
| Product authorization + missing/unverified root                          | false, `unavailable`                                                                        |
| Pending approval                                                         | false                                                                                       |
| Rejected or cancelled approval                                           | false                                                                                       |
| Accepted authorization for a different request/run                       | false                                                                                       |
| Accepted authorization for a different normalized root                   | false                                                                                       |
| Stale, expired, revoked, or consumed authorization                       | false                                                                                       |
| Malformed/missing owner source                                           | false, zero fallback and zero host calls                                                    |
| Host is writable but owner authorization is absent                       | false                                                                                       |
| Host is not writable but owner claims authorization                      | no permissive result; execution still fails safely without redefining product authorization |
| Lexical alias normalizes to the verified root                            | one owner-defined deterministic result                                                      |
| Symlink/canonical escape or unverifiable root identity                   | false before routing/write                                                                  |
| Deterministic plus structured consultation                               | exact same immutable evidence instance/value; no second authority decision                  |
| Structured router skipped/fails                                          | deterministic result retained; no authority widening                                        |
| Omitted resolver/configuration during compatibility rollback             | strict false/unavailable behavior                                                           |
| Public socket/CLI/reply/trace/status snapshots                           | byte-/deep-compatible with current public shape                                             |
| Evidence value scan                                                      | no path, command, prompt, environment value, credential, reason prose, or secret fixture    |
| Export/dependency/boundary scan                                          | no new public export, dependency, manifest, lockfile, root config, or boundary-map change   |

## validation_commands_for_any_authorized_implementation

Start with the exact focused tests for the owner source, resolver, deterministic
opening, routing-material projection, structured routing, composition, private
recorder, rollback, and public payload parity. Then run:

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
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm run typecheck
npm run fitness
```

Add explicit scope checks proving that only newly authorized owner/Gateway
files changed, plus public payload snapshot/diff checks and value scans for
evidence leakage. Packet `90` also requires owner-focused tests first and its
full Conversation, Agent Runtime, Gateway, typecheck/build/lint, and fitness
matrix (`90-public-contract-decision-request.md:768-805`).

## focused_validation_executed_for_this_audit

The current behavior was verified without source edits:

```text
Test Files  9 passed (9)
Tests       27 passed (27)
```

The focused command covered the approval registry, resolution request/workflow,
approval application workflow, workspace-root resolver, approval lifecycle,
approval path, deterministic opening, and structured routing. Passing these
tests confirms the inspected current behavior; it does not satisfy the missing
authority contract. Notably, there is no focused
`local-workspace-edit-applier.service.test.ts` in the current package, so no
existing test can be cited as proof of canonical/symlink-safe root
verification.

The report itself passed:

```sh
npx prettier --check tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/60-workspace-write-authority-implementation-packet.md
git diff --check --no-index /dev/null tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/60-workspace-write-authority-implementation-packet.md
```

The second command returns the normal no-index "files differ" status for a new
artifact and reported no whitespace errors.

## compatibility_and_rollback_requirements

- Omission or source unavailability must fail closed to false and must not alter
  current public event/payload shapes.
- No gateway socket adapter production file, public DTO, package export, root
  configuration, dependency, manifest, lockfile, or boundary-map change is
  allowed under the current decision.
- No Conversation route meaning, Agent Runtime tool/sandbox/grant meaning,
  approval meaning, provider/MCP/tool/grant capability, or host call may be
  recomputed or activated by the gateway.
- Resolver failure, malformed owner material, root mismatch, staleness, or
  revocation must produce no fallback and no write/host call.
- Rollback is removal of the later immutable configuration or explicit
  `enforced`, followed by process restart; the same scenario must return strict
  owner outputs and byte-compatible public events
  (`90-public-contract-decision-request.md:808-812`).
- The resolver/provider must be removable independently without deleting
  existing approval hard floors or write-adapter containment checks.

## sole_writer_scope

Under packet `90`, Chat Gateway write authority has one sole writer, followed
by an independent validator
(`90-public-contract-decision-request.md:602-630`). That writer may not begin
until the missing source contract and exact additional files receive a new
decision.

If a new decision is approved:

- the authorization/root-attestation owner is sole writer for its own source
  lifecycle and files;
- the Chat Gateway write-authority writer is sole writer for the authorized
  resolver/projection/pre-routing wiring files;
- the Chat Gateway composition/private-recorder writer remains a separate
  serialized scope where packet `90` requires it; and
- independent validators write only their validation reports.

No writer may overlap approval registry/domain lifecycle files, opening
composition files, socket/public DTOs, package exports, dependencies, or root
configuration unless the new decision names those exact files and purposes.

## non_negotiable_safety_boundaries

1. No path-presence authorization.
2. No `fs.access`, `W_OK`, owner/process identity, or successful write probe as
   product authorization.
3. No pending, synthetic, inferred, copied, or gateway-manufactured approval.
4. No reuse of a prior request/run approval for a new request/run.
5. No false-positive result on missing, malformed, stale, expired, revoked,
   cancelled, consumed, root-mismatched, or unverifiable material.
6. No gateway recomputation of Conversation route meaning, Agent Runtime
   policy/grants, or approval meaning.
7. No socket/public DTO/CLI/reply/trace/status schema change.
8. No public export, new package subpath, root configuration, dependency,
   manifest, lockfile, or boundary-map change.
9. No provider, MCP, tool, grant, credential, hook, external action,
   distributed A2A, Track B, or P1-P4 activation.
10. No weakening or removal of A1/A2/A3, explicit denial, workspace/path,
    network/secret, approval, execution-target, or write-time containment
    floors.
11. No raw or value-bearing operational material in evidence refs, private
    records, errors, or test fakes.
12. No implementation-author self-validation and no cross-owner file
    collision.

These match packet `90`'s stop conditions
(`90-public-contract-decision-request.md:842-860`). Because the current
repository lacks the required source and authorized integration scope, the
only compliant outcome is **STOP** and return to an explicit decision gate.
