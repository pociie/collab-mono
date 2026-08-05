# Workspace Write Authority Contract Decision Request

## decision status

- `decision_status`: `awaiting_explicit_user_decision`
- `requested_decision`: `yes | no`
- `decision_scope`: internal, strict-only workspace-write authority contract
  and unavailable-source carrier slice
- `capability_activation`: `none`
- `development_open_activation`: `false`
- `production_positive_authority_source`: `not_authorized`
- `g2_status`: `deferred`

No approval is recorded by this packet. Silence, prior packet approval,
campaign state, support evidence, implementation progress, or merge state
cannot answer this decision.

## explicit approval question

**Yes or no: approve the exact internal Chat Gateway
`workspace-write-authority-v1` contract, the default fail-closed unavailable
source, and the bounded pre-routing carrier paths in this packet, while
authorizing no production-positive source, no `development_open` activation,
and no capability?**

## why a new decision is required

Reports `60` and `61` independently establish `PASS-STOP`.

- The current route policy is policy, not settled authorization.
- A pending approval is not accepted approval.
- The durable accepted approval loses the root-bearing pending record.
- The accepted transient resolution is already bound to an existing run and is
  consumed by the write workflow.
- The current workspace-root resolver returns a path string, not a canonical
  root attestation.
- The local write applier performs late lexical containment, not product
  authorization or canonical/symlink-safe root verification.
- No current source owns request binding, expiry/revision freshness,
  revocation, cancellation, consumption, or opaque evidence references.
- The exact deterministic opening interval exists after `requestRefId`
  creation and before the Conversation route call, but the three required
  opening/composition carrier files were not authorized by packet `90`.

Packet `90`, review `92`, and decision record `93` intentionally required a
return to a new decision when no existing authority-grade source could be
selected. This packet resolves that stop by selecting an internal contract and
a strict unavailable implementation only. It deliberately does not invent or
approve a provider capable of returning positive authority.

## current source reconciliation

The current deterministic order is:

```text
PromptRunOpeningReadiness.prepare
  -> WorkspaceRootResolver.resolve
  -> requestId()
  -> workflow context
  -> RouteInstructionRequest.conduct
```

The current collaborators and composition prove the missing carrier:

- `prompt-run-opening-readiness-collaborators.ts` has no write-authority
  collaborator.
- `prompt-run-opening-collaboration.ts` forwards only the root resolver and
  route owner for this concern.
- `prompt-run-submission.providers.ts` owns the approval registry and root
  resolver, but opening receives neither an authority source nor an
  authority-grade result.

The downstream structured path also confirms that one result must be carried,
not recomputed:

```text
PromptRunSubmissionWorkflow
  -> PromptRunRouteCollaborationReadiness
  -> PromptRunRuntimeMaterialReadiness
  -> PromptRunRoutingMaterialReadiness
  -> PromptRunStructuredRouteReadiness
  -> resolveStructuredPromptRoute
  -> RouteInstructionRequest.conduct
```

`PromptRunRoutingContextProjection` currently emits
`hasWriteAccess: true` whenever a workspace path is present. The structured
route request does not currently supply `hasWriteAccess`, so the Conversation
owner can again fall back to path presence. Both behaviors are the strict
baseline defect; neither is an authority source.

## selected owner posture

The smallest owner-correct posture is a new **internal Chat Gateway workspace
write authority lifecycle**:

- domain owns the immutable lifecycle vocabulary and binding invariants;
- application owns the source port, descriptor-safe admission, projection to
  the already-approved `WorkspaceWriteAccessEvidence`, and orchestration;
- adapters may supply a mechanism, but the first and only authorized adapter
  is a fixed unavailable source;
- composition binds that unavailable source by default; and
- deterministic and structured routing consume the same immutable projected
  result without another source call.

This is not an approval-registry scan and does not redefine approval. A later
production-positive adapter must be separately proposed, reviewed, and
explicitly approved with its actual storage, canonical-root verifier, opaque
reference issuer, lifecycle authority, and final-edge integration paths.

No package export, index export, or public subpath is required. All new
contracts remain module-internal and are imported by relative package paths.

## exact internal contract

### stable vocabulary

```ts
type WorkspaceWriteAuthorityPolicyVersion = 'workspace-write-authority-v1';
type WorkspaceWriteAuthorityOperation = 'workspace_edit_plan';

type WorkspaceWriteAuthorityReasonCode =
  | 'workspace_write_authority_unavailable'
  | 'workspace_write_authority_material_malformed'
  | 'workspace_write_authority_request_mismatch'
  | 'workspace_write_authority_operation_mismatch'
  | 'workspace_write_authority_root_unverified'
  | 'workspace_write_authority_root_mismatch'
  | 'workspace_write_authority_not_yet_valid'
  | 'workspace_write_authority_expired'
  | 'workspace_write_authority_revision_stale'
  | 'workspace_write_authority_revoked'
  | 'workspace_write_authority_cancelled'
  | 'workspace_write_authority_consumed'
  | 'workspace_write_authority_run_unbound'
  | 'workspace_write_authority_run_mismatch'
  | 'workspace_write_authority_approval_unsettled';

type WorkspaceWriteAuthorityRevocationState = 'active' | 'revoked';
type WorkspaceWriteAuthorityCancellationState = 'active' | 'cancelled';
type WorkspaceWriteAuthorityConsumptionState = 'available' | 'consumed';
```

Reason codes are fixed and value-free. They may not contain a path, request or
run identifier, prompt, command, environment value, credential, approval
reason, exception text, or source material.

### preparation input

```ts
interface WorkspaceWriteAuthorityPreparationInput {
  readonly phase: 'prepare';
  readonly policyVersion: 'workspace-write-authority-v1';
  readonly requestRefId: string;
  readonly principal: {
    readonly teamId: string;
    readonly userId: string;
  };
  readonly operation: 'workspace_edit_plan';
  readonly candidateRoot?: string;
  readonly observedAt: number;
}
```

`requestRefId` is the reference created by
`PromptRunOpeningReadiness`; it is not an earlier request or run reference.
`candidateRoot` is untrusted candidate material. `teamId` and `userId` are
lookup/binding inputs only and must not be copied into evidence references.
Missing, blank, accessor-backed, inherited, proxy-trapped, wrong-type, or
otherwise uninspectable required input is malformed and fails closed.

### source preparation result

```ts
interface WorkspaceWriteRootVerificationSnapshot {
  readonly canonicalRoot: string;
  readonly rootVerificationRef: string;
  readonly rootRevision: string;
  readonly issuedAt: number;
  readonly observedAt: number;
  readonly expiresAt: number;
}

interface WorkspaceWriteAuthorityLifecycleSnapshot {
  readonly authorityRevision: string;
  readonly revocationRevision: string;
  readonly cancellationRevision: string;
  readonly consumptionRevision: string;
  readonly issuedAt: number;
  readonly observedAt: number;
  readonly expiresAt: number;
  readonly revocationState: WorkspaceWriteAuthorityRevocationState;
  readonly cancellationState: WorkspaceWriteAuthorityCancellationState;
  readonly consumptionState: WorkspaceWriteAuthorityConsumptionState;
}

type WorkspaceWriteAuthorityPreparationResult =
  | {
      readonly phase: 'prepare';
      readonly status: 'unavailable';
      readonly policyVersion: 'workspace-write-authority-v1';
      readonly requestRefId: string;
      readonly operation: 'workspace_edit_plan';
      readonly observedAt: number;
      readonly reasonCode: WorkspaceWriteAuthorityReasonCode;
    }
  | {
      readonly phase: 'prepare';
      readonly status: 'verified_read_only';
      readonly policyVersion: 'workspace-write-authority-v1';
      readonly requestRefId: string;
      readonly operation: 'workspace_edit_plan';
      readonly root: WorkspaceWriteRootVerificationSnapshot;
      readonly evidenceRefs: readonly string[];
      readonly reasonCode: WorkspaceWriteAuthorityReasonCode;
    }
  | {
      readonly phase: 'prepare';
      readonly status: 'authorized';
      readonly policyVersion: 'workspace-write-authority-v1';
      readonly requestRefId: string;
      readonly operation: 'workspace_edit_plan';
      readonly root: WorkspaceWriteRootVerificationSnapshot;
      readonly authority: WorkspaceWriteAuthorityLifecycleSnapshot;
      readonly authorizationRef: string;
      readonly requestRunBindingRef: string;
      readonly evidenceRefs: readonly string[];
    };
```

An `authorized` result is structurally valid only when:

- the exact request reference and operation match the input;
- the source verified one canonical root for the candidate and intended
  operation;
- root and authority intervals satisfy
  `issuedAt <= observedAt < expiresAt`;
- the observed revisions equal the source's current revisions;
- revocation and cancellation are `active`;
- consumption is `available`;
- all required opaque references are nonempty, distinct where semantically
  distinct, and owner-issued; and
- the complete result is an immutable own-data snapshot with no accessors,
  symbols, extras, inherited fields, sparse arrays, or proxy-dependent
  meaning.

`verified_read_only` proves a fresh canonical root but proves no write
authorization. It always projects to `hasWriteAccess: false`.

### source port and phases

```ts
interface WorkspaceWriteAuthorityRunBindingInput {
  readonly phase: 'bind_run';
  readonly policyVersion: 'workspace-write-authority-v1';
  readonly requestRefId: string;
  readonly operation: 'workspace_edit_plan';
  readonly authorizationRef: string;
  readonly requestRunBindingRef: string;
  readonly orchestratorRunId: string;
  readonly observedAt: number;
}

type WorkspaceWriteAuthorityRunBindingResult =
  | {
      readonly phase: 'bind_run';
      readonly status: 'unavailable';
      readonly reasonCode: WorkspaceWriteAuthorityReasonCode;
      readonly observedAt: number;
    }
  | {
      readonly phase: 'bind_run';
      readonly status: 'bound';
      readonly requestRefId: string;
      readonly operation: 'workspace_edit_plan';
      readonly authorizationRef: string;
      readonly requestRunBindingRef: string;
      readonly runBindingRef: string;
      readonly orchestratorRunId: string;
      readonly authorityRevision: string;
      readonly revocationRevision: string;
      readonly cancellationRevision: string;
      readonly consumptionRevision: string;
      readonly observedAt: number;
      readonly expiresAt: number;
    };

interface WorkspaceWriteAuthorityConsumptionInput {
  readonly phase: 'consume';
  readonly policyVersion: 'workspace-write-authority-v1';
  readonly requestRefId: string;
  readonly operation: 'workspace_edit_plan';
  readonly authorizationRef: string;
  readonly requestRunBindingRef: string;
  readonly runBindingRef: string;
  readonly orchestratorRunId: string;
  readonly subAgentRunId: string;
  readonly settledApprovalRef: string;
  readonly observedAt: number;
}

type WorkspaceWriteAuthorityConsumptionResult =
  | {
      readonly phase: 'consume';
      readonly status: 'unavailable';
      readonly reasonCode: WorkspaceWriteAuthorityReasonCode;
      readonly observedAt: number;
    }
  | {
      readonly phase: 'consume';
      readonly status: 'consumed';
      readonly authorizationRef: string;
      readonly runBindingRef: string;
      readonly consumptionRef: string;
      readonly consumptionRevision: string;
      readonly observedAt: number;
    };

interface WorkspaceWriteAuthoritySource {
  prepare(
    input: WorkspaceWriteAuthorityPreparationInput,
  ): Promise<WorkspaceWriteAuthorityPreparationResult>;
  bindRun(
    input: WorkspaceWriteAuthorityRunBindingInput,
  ): Promise<WorkspaceWriteAuthorityRunBindingResult>;
  consume(
    input: WorkspaceWriteAuthorityConsumptionInput,
  ): Promise<WorkspaceWriteAuthorityConsumptionResult>;
}
```

The first implementation calls `prepare` only. Its unavailable source returns
only the fixed unavailable result and never inspects the filesystem, approval
registry, process identity, host writability, or environment.

`bindRun` and `consume` define the later safety contract but are not wired to a
positive source by this decision. Before any future positive implementation:

1. `bindRun` must atomically bind the original request reference and
   `requestRunBindingRef` to the newly created orchestrator run.
2. A sub-agent may consume only under that bound orchestrator and only after
   the existing approval owner has produced a settled approved result for the
   same request, operation, root authority, orchestrator, and sub-agent.
3. `consume` must atomically change `available` to `consumed` immediately
   before the existing write host edge.
4. A failed write remains consumed; a retry requires a new authority result.
5. Revocation, cancellation, expiry, revision drift, request mismatch, run
   mismatch, unsettled approval, or prior consumption returns unavailable and
   produces zero write calls.

An accepted approval from a prior request or run can never satisfy these
bindings. The existing execution-target and write-time containment checks
remain additional hard floors and are never replaced.

### resolver projection

The packet-`90` result remains exact:

```ts
interface WorkspaceWriteAccessEvidence {
  readonly hasWriteAccess: boolean;
  readonly workspacePath?: string;
  readonly source: 'authorized_workspace_edit_boundary' | 'verified_read_only' | 'unavailable';
  readonly evidenceRefs: readonly string[];
}
```

The internal resolver:

- snapshots and admits source material inside one catch-all, descriptor-safe
  boundary;
- returns a deeply immutable result;
- maps a valid authorized result to
  `authorized_workspace_edit_boundary`;
- maps verified root without write authority to `verified_read_only`;
- maps omission, source error, malformed material, mismatch, staleness,
  expiry, revocation, cancellation, consumption, or unsupported material to
  `unavailable`;
- never calls `fs.access`, checks `W_OK`, probes a write, scans approvals,
  constructs approval, or derives authority from a path;
- preserves the candidate workspace path only as non-authoritative routing
  context on false/unavailable results; and
- emits only owner-issued opaque references from a valid source.

The default source always produces:

```ts
{
  hasWriteAccess: false,
  workspacePath: candidateRoot,
  source: 'unavailable',
  evidenceRefs: [],
}
```

`workspacePath` presence in this false result proves nothing. Unknown or
uninspectable candidate material is omitted. No Gateway caller may promote it,
and no fallback may change `hasWriteAccess`.

Opaque references are random/owner-issued references. They must not be a path,
request/run/user/team identifier, reason, prompt, command, environment value,
credential, approval prose, hash/base64/encoding of those values, or a
concatenation from which those values can be recovered.

## one-result routing rule

The source is called exactly once after `requestRefId` creation and before the
deterministic Conversation route call. The owner-built
`WorkspaceWriteAccessEvidence` instance is retained in
`PromptRunOpeningSnapshot`.

The deterministic call uses:

```ts
{
  workspacePath: workspaceWriteAccess.workspacePath,
  hasWriteAccess: workspaceWriteAccess.hasWriteAccess,
}
```

The exact same immutable instance is then carried through submission, route
collaboration, runtime material, routing material, and structured-route
readiness. The routing-context projection may copy the path and boolean into
its existing internal workspace shape, but it may not copy or expose evidence
references to the model. The structured Conversation call receives
`hasWriteAccess` from the same carried evidence, not from path presence or a
second source lookup.

If structured routing is skipped, fails, or falls back, the deterministic
evidence is retained. No route can widen authority. No evidence reference is
added to public socket, CLI, reply, trace, status, or model prompt material.

## first authorized implementation slice

A `yes` authorizes one non-activating slice only:

1. Add the internal contract, source port, resolver, and fixed unavailable
   adapter.
2. Bind the unavailable adapter in composition by default.
3. Resolve once at the exact pre-routing interval.
4. Pass the same immutable false/unavailable evidence to deterministic and
   structured routing.
5. Replace both current path-presence `true` fallbacks with the explicit
   `false` result.
6. Add focused negative, identity, compatibility, and zero-call tests.

No `authorized` production source, canonical filesystem verifier, approval
retention change, run binding, consumption integration, write-host change, or
production-positive composition binding is authorized in this first slice.
Synthetic value-free contract fixtures may exercise admission failures, but
the positive discriminant exists only so the contract can later support an
approved owner source; it is not an activation switch.

## exact authorized paths

### New internal owner/source paths

- `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/workspace-edit/workspace-write-authority.ts`
- `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/workspace-edit/workspace-write-authority.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workspace/workspace-write-authority-source.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workspace/workspace-write-access-resolver.ts`
  (already authorized by packet `90`)
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.test.ts`

No domain index, package index, package export, or public subpath edit is
authorized.

### Composition and exact pre-routing carrier paths

- `apps/components/generic-sub-domain/chat-gateway/composition/workspace.providers.ts`
  only to bind the unavailable source/resolver
- `apps/components/generic-sub-domain/chat-gateway/composition/prompt-run-submission.providers.ts`
  only to inject and pass the resolver
- `apps/components/generic-sub-domain/chat-gateway/composition/prompt-run.providers.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness-collaborators.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/submission/prompt-run-opening-collaboration.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts`

This list includes all three missing pre-routing files identified by reports
`60` and `61`:

1. `prompt-run-opening-readiness-collaborators.ts`
2. `prompt-run-opening-collaboration.ts`
3. `prompt-run-submission.providers.ts`

### Deterministic-to-structured carrier paths

- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-collaboration-readiness.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-collaboration-readiness.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-material-readiness-collaborators.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-material-readiness.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-material-readiness.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-routing-material-readiness.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-routing-material-readiness.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-structured-route-readiness.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-structured-route-readiness.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/routing/structured/structured-prompt-routing.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/routing/structured/structured-prompt-routing.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-routing-context.ts`
- `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-routing-context.test.ts`

These paths may carry, freeze, validate, or consume only the immutable
workspace-write access result. They may not recompute Conversation,
Agent Runtime, approval, filesystem, grant, provider, MCP, tool, or host
meaning.

### Packet-90 paths that remain authorized

Packet `90` remains the authority for these workspace-write paths and purposes:

- new
  `application/ports/outbound/workspace/workspace-write-access-resolver.ts`;
- new `composition/gate-enforcement-configuration.ts` and
  `composition/gate-enforcement.providers.ts`;
- new
  `application/ports/outbound/run/prompt-run-gate-evaluation-recorder.ts`;
- new
  `adapters/outbound/memory/in-memory-prompt-run-gate-evaluation-recorder.service.ts`;
- existing `composition/conversation-module.providers.ts`,
  `composition/conversation.providers.ts`,
  `composition/runtime-collaboration.providers.ts`, and
  `composition/runtime.providers.ts` for their packet-`90` pass-through-only
  purposes;
- existing
  `application/ports/inbound/chat-conversation-use-case-ports.ts` and
  `application/ports/inbound/chat-runtime-use-case-ports.ts` only to consume
  owner exports without type duplication;
- existing `prompt-run-opening-readiness.ts`,
  `prompt-run-routing-material-readiness.ts`,
  `structured-prompt-routing.ts`,
  `prompt-run-routing-context.ts`, and
  `routed-prompt-request.ts`; and
- focused tests paired with those paths plus packet-`90` private-recorder and
  public-shape compatibility tests.

This packet selects only the strict unavailable source and carrier subset
listed above. It does not broaden or reinterpret packet `90`'s Conversation,
Agent Runtime, or A4 path authority. The six A4 Gateway carrier files and all
Agent Runtime A4 files remain governed solely by packet `90` and are excluded
from this implementation.

### Paths explicitly not authorized in this first slice

The following current files were inspected but may not be edited under this
decision:

- `application/use-cases/approvals/registry/approval-registry.service.ts`
- `domain/prompt-run/workspace-edit/workspace-edit-approval-request-types.ts`
- `domain/prompt-run/workspace-edit/workspace-edit-approval-request-lifecycle.ts`
- `application/use-cases/approvals/resolution/workspace-approval-resolution-workflow.service.ts`
- `application/use-cases/approvals/workflow/workspace-approval-workflow.service.ts`
- `application/ports/outbound/workspace/workspace-root-resolver.ts`
- `adapters/outbound/workspace-root/local-workspace-root-resolver.service.ts`
- `application/ports/outbound/workspace/workspace-edit-applier.ts`
- `adapters/outbound/workspace-edit/local-workspace-edit-applier.service.ts`
- run-opening, run-recording, approval-settlement, and final write-edge files.

A later positive-source decision must name the exact subset needed for
canonical verification, approval settlement, request-to-run binding,
revocation/cancellation, and atomic consumption. Discovery that the later
binding needs any unnamed path is another stop, not implied authority.

## sole-writer and validation DAG

```text
explicit user yes
  -> W1 internal authority contract + unavailable source
  -> W2 exact opening/composition carrier
  -> W3 deterministic-to-structured immutable carrier
  -> V1 independent contract/source validation
  -> V2 independent Gateway routing/compatibility validation
  -> fan-in (G2 remains deferred)
```

- `W1` is the sole writer for the new domain, port, resolver, unavailable
  adapter, and their focused tests.
- `W2` is serialized after `W1` and is the sole writer for
  `workspace.providers.ts`, `prompt-run-submission.providers.ts`, the three
  missing pre-routing files, opening readiness, and paired tests.
- `W3` is serialized after `W2` and is the sole writer for the exact downstream
  carrier/projection files and paired tests.
- `V1` and `V2` use different agents from all implementation writers and write
  only new validation reports.
- No writer may edit approval owner state, root/write adapters, public
  surfaces, Conversation, Agent Runtime, A4, sockets, manifests, dependencies,
  root configuration, or boundary maps.

Any shared file collision serializes the writers. No implementation writer may
self-validate its own slice as the independent validator.

## required validation

Focused tests must prove:

- the default source returns only unavailable;
- omitted source, thrown source, malformed result, hostile descriptor/proxy
  material, unknown discriminant, stale timestamps, revision drift, revoked,
  cancelled, consumed, request mismatch, operation mismatch, and root mismatch
  all become fixed false/unavailable results;
- path presence, `fs.access`, `W_OK`, process identity, writable-host state,
  pending/synthetic approval, prior-run approval, and registry contents cannot
  produce true;
- no filesystem, approval lookup, write, provider, network, process, MCP, tool,
  hook, or socket fake is called by the unavailable source;
- deterministic routing receives explicit `hasWriteAccess: false`;
- routing-context projection receives false even when a path exists;
- structured routing receives false from the exact same immutable evidence
  instance and never invokes the source again;
- skipped/failed structured routing cannot widen the deterministic result;
- evidence refs contain no path, request/run/user/team identifier, reason,
  prompt, command, environment value, credential, approval prose, encoded
  equivalent, or synthetic secret fixture;
- public socket, CLI, reply, trace, status, and model prompt shapes remain
  deep-compatible; and
- no package export, public subpath, dependency, manifest, lockfile, root
  configuration, or boundary-map diff exists.

After focused tests:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm run typecheck
npm run fitness
git diff --check
```

Independent validation must repeat the hostile matrix, source-call count,
object-identity, public-shape, non-leak, scope, export, dependency, and
boundary checks from a clean command invocation.

## compatibility and rollback

- Public request/event/Socket.IO/CLI/reply/trace/status shapes do not change.
- Existing package exports and import subpaths do not change.
- Existing Conversation and Agent Runtime contracts are not edited.
- Ordinary prompts without a workspace root retain their current non-write
  behavior.
- Prompts with a workspace path retain the path as routing context but now
  receive explicit false/unavailable write evidence. This intentional strict
  correction can block current path-presence-based workspace-edit routing
  until a separately approved positive source exists.
- Existing approval, execution-target, A1/A2/A3, and write-time containment
  floors remain unchanged.

Rollback is the unavailable source. Removing later positive configuration or
binding the fixed unavailable source, followed by process restart, must return
the same false/unavailable result and byte-/deep-compatible public output.
Rollback never restores path-presence authority and never removes approval or
write-time safety checks.

## consequences of `yes`

A `yes`:

- approves only the internal contract, default unavailable source, exact
  carrier paths, compatibility impact, and validation DAG in this packet;
- permits the first strict-only implementation to replace path-presence
  authority with explicit false/unavailable evidence;
- leaves all positive discriminants unreachable from production composition;
- does not approve a production-positive source, canonical verifier, approval
  retention, run binding, consumption integration, or write edge;
- does not activate `development_open` or any capability; and
- keeps G2 deferred pending independent validation and later separately
  approved authority/A4 work.

A future production-positive source requires another explicit yes/no decision
over its actual owner, storage, verifier, reference issuer, lifecycle,
run-binding, consumption, final-edge files, tests, and rollback.

## consequences of `no`

A `no`:

- rejects this internal contract and unavailable-source carrier slice;
- leaves the report-`60`/`61` `PASS-STOP` in force;
- authorizes no resolver, carrier, owner, source, or projection edit;
- retains current code until another owner-correct proposal is explicitly
  approved;
- does not permit path presence, `W_OK`, pending/synthetic approval, prior-run
  approval, Gateway recomputation, or any other rejected shortcut; and
- keeps G2 deferred, Track B unselected, and P1-P4 unselected.

## hard floors and exclusions

This decision does not authorize:

- a public socket or public DTO field;
- a package export, package subpath, dependency, manifest, lockfile, root
  configuration, or boundary-map change;
- any Conversation or Agent Runtime policy change;
- A4 implementation or execution-compatibility carrier work;
- approval-registry retention or approval-lifecycle changes;
- a root resolver, canonical filesystem verifier, write applier, write probe,
  or host-side change;
- a provider, provider-native tool, MCP, local tool, executable skill, hook,
  grant, credential, external action, or distributed A2A capability;
- `development_open`, a nonempty relaxation allowlist, Track B, or P1-P4;
- evidence containing raw or value-bearing operational material; or
- weakening A1, A2, A3, explicit denial, workspace/path/network/secret,
  approval, execution-target, cancellation, revocation, or write-time
  containment floors.

## stop conditions

Stop and return to a new explicit decision if:

- the strict unavailable slice needs an unnamed file;
- a public/export/dependency/root/provider/socket change is required;
- opening cannot become authority-aware without changing a public request or
  event shape;
- deterministic and structured routing cannot share one immutable result;
- the model prompt would receive private evidence references;
- a source lookup occurs more than once per request;
- unavailable or malformed material can yield true or call a host;
- a production-positive source, canonical verifier, approval retention,
  request-to-run binding, consumption integration, or final write-edge change
  is proposed;
- any later positive result cannot prove current product authorization and the
  same canonical root with fresh revisions and exact request/run binding;
- revocation, cancellation, expiry, or consumption cannot be checked
  immediately at each later transition; or
- any hard floor or exclusion above would be weakened.

## requested record

Record exactly one:

- `yes` — approve only this internal strict-only contract, fixed unavailable
  source, named carrier paths, compatibility correction, and validation DAG;
  or
- `no` — reject this proposal and retain the independently validated
  `PASS-STOP`.

Until that explicit record exists:

`decision_status: awaiting_explicit_user_decision`.
