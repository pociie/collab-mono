# A4 Owner Readiness Audit

## verdict

**PASS-STOP — implementation disposition: STOP**

The approved A4 public shapes and most of the owner-local carrier sequence are
additive and boundary-correct, but the current source cannot honestly implement
the complete packet-`90` semantics within its authorized path family.

Two independent blockers require a fresh explicit owner/scope decision:

1. Agent Runtime has a configuration reference and approval booleans, but no
   authoritative configuration revision or approval-settlement revision,
   expiry, revocation, or settlement lifecycle that a final edge can recheck.
2. The local-tool final edge is reached inside `CliWorkflowAIClient`, after the
   public driver input has been reduced to `WorkflowAIChatInput`. Neither
   `cli-workflow-ai-client.ts` nor `workflow-ai-client-factory.ts` is in the A4
   authorized path family, so the exact preparation-owned snapshot cannot
   reach `withLocalToolContext` without an unapproved carrier, hidden ambient
   state, or an out-of-packet edit.

Packet `90` expressly stops when configuration/settlement identity lacks an
authoritative source or a required path falls outside its named family.
Therefore no A4 implementation writer should be dispatched from record `93`
alone. G2 remains deferred, all grant-backed capability remains denied, and no
decision request is created by this audit.

## execution provenance

- Audit date: `2026-07-28`
- Task / dispatch: `task_f6458d67210a` / `ctx_5fd5e9cb51c1`
- Repository:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Mode: read-only architecture stop audit; this report is the only write
- Governing packet:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/90-public-contract-decision-request.md`
- Independent packet review:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/92-public-contract-decision-final-review.md`
- Approval record:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/93-public-contract-decision-record.md`
- Current-state evidence:
  reports `51`, `95`, `96`, and workspace-authority fan-in `80`
- Architecture evidence:
  `config/project-structure/module-boundary-map.mjs` and
  `docs/architecture/module-operating-model.md`

| Artifact                             | SHA-256                                                            |
| ------------------------------------ | ------------------------------------------------------------------ |
| Active implementation plan           | `7a0302038774cb9c6376c14d1d85666548475ceef1db5bc05a0c2e7c03b9929f` |
| Decision packet `90`                 | `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986` |
| Final review `92`                    | `07abec6a08269968acf742e13211788f155b00f525b74848968fe97961730578` |
| Approval record `93`                 | `c85e71ab60e2e7c645e7af347c33fa44c93eb433264680e33b9da0408c5e1ba6` |
| Strict-parity correction report `51` | `a5df8b3a2c83494d44df1c678b7abcbe7c2614fd0373c72b8db45ce43d962b7f` |
| Strict-parity validation `95`        | `fa420138b31ee9be74581595879a1534408ecb7789a59d56ecc06347697ee95d` |
| Strict-parity final validation `96`  | `6d37646b2de9dba5fe2d5702aa60d1af218d52f48246e63e8dd35a53cfde2346` |
| Workspace-authority fan-in `80`      | `caf3fba6ccd71d4b3e5397ddfda8f573a586f9900b2607847d78b93851eb6f35` |
| Module boundary map                  | `8edc4e9f28c0110efcd7590bf85816ee6e6e460d2ed2bc280b2d65ef7bf519e2` |
| Module operating model               | `21e6233dc7b667bed4a13e2f025f7ca177427e4659660e165b83158fb36f16f2` |

## approved contract reconciled to current source

Packet `90` requires one preparation-owned, deeply immutable
`RuntimeExecutionCompatibilitySnapshot`:

- `policyVersion`
- `configurationRef`
- `configurationRevision`
- `approvalSettlementRevision`
- strict `evaluatedDecision` and equal `effectiveDecision`
- `wouldBlock`
- `coveredGrantRefs`
- exact `coveredEdges`
- stable `reasonCodes`
- `observedAt`

Each `RuntimeGrantBackedEdgeRef` binds one `grantRef`, `grantKind`,
`edgeKind`, and `subjectRef`. The approved edge taxonomy is exhaustive:

- `outer_driver_create`
- `driver_stream`
- `driver_run`
- `sdk_agent_construct`
- `provider_tool_invoke`
- `mcp_registry_lookup`
- `mcp_server_construct`
- `mcp_client_construct`
- `mcp_transport_construct`
- `skill_execute`
- `mcp_connect`
- `mcp_tool_invoke`
- `local_tool_invoke`
- `assistant_hook_dispatch`
- `runtime_policy_hook_dispatch`

The same snapshot instance must be retained by preparation, Gateway creation,
and driver execution. A reserialized or consumer-manufactured structural
lookalike is not authority. Omission is source-compatible only at the three
migration carriers and must produce
`runtime_execution_compatibility_missing` before model resolution, provider
probe, construction, stream/run delegation, or final host invocation.

Current source contains none of
`RuntimeExecutionCompatibilitySnapshot`, `RuntimeGrantBackedEdgeRef`,
`executionCompatibility`, `configurationRevision`,
`approvalSettlementRevision`, `coveredGrantRefs`, or `coveredEdges`. This
matches strict-parity report `96`: A4 has not started.

## current carrier signatures

| Carrier                                              | Current signature/state                                                               | Approved A4 change                             |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `RuntimeExecutionPreparation`                        | Required `runtimeAccess`; no compatibility field                                      | Required `executionCompatibility`              |
| `CreateAgentRuntimeDriverInput`                      | Extends `CreateWorkflowAIClientInput`; surface/workflow/native preferences only       | Migration-optional `executionCompatibility`    |
| `AgentRuntimeDriverExecutionInput`                   | Run/request/manifest/assembly/policy/sandbox/output/selection; no compatibility field | Migration-optional `executionCompatibility`    |
| Gateway `ServerAgentRuntimeDriverRequest`            | Providers/auth/model/surface/native requirements; no compatibility field              | Migration-optional `executionCompatibility`    |
| Gateway `ManifestPreparationResult`                  | Retains manifest, assembly, handoff, workflow, capabilities, interruption only        | Retain the exact required preparation snapshot |
| `RuntimeTextExecutionContext.driverRequest()`        | Builds the current creation request without compatibility                             | Pass the identical snapshot                    |
| `RuntimeTextExecutionContext.driverExecutionInput()` | Builds the public driver input without compatibility                                  | Pass the identical snapshot                    |

The Agent Runtime public impact is already approved and does not need a new
subpath:

- `application/ports/inbound/prepare-runtime-execution.ts` is re-exported by
  the existing `./inbound` entry;
- `application/ports/outbound/agent-runtime-driver.ts` is re-exported by the
  existing `./runtime-orchestration` entry; and
- composition already exposes the existing named preparation/model adapter
  functions.

No root index, package export map, package manifest, dependency, boundary map,
or new public subpath is required for the approved type additions themselves.

## configuration and approval-source audit

### What exists

`DefaultRuntimeConfigurationMaterialInputAssembler` sets configuration `id`
from
`RuntimeExecutionPlan.fromSnapshot(assemblyPlan.runtimeExecution).ref().id()`.
`DefaultRuntimeConfigurationPreparer` creates the `Configuration`, and
`RuntimePreparationMaterialInput.materialInput()` reduces it to
`configuration.ref()` for the runtime-preparation material plan.

`ConfigurationSnapshot` currently contains:

- `id`
- `grants`
- `approvals`
- `boundary`
- `contract`
- optional `capabilityLink`

It has no revision. `Configuration` remains mutable through grant, approval,
boundary, contract, and capability-link transitions, and the lifecycle
currently discards the complete configuration after reducing it to a
reference.

Approval requirements are generated from grant source status by
`DefaultApprovalRequirementPreparation`. `ApprovalSnapshot` contains only
`id`, `grantRef`, prose `reason`, and boolean `granted`. Default runtime
material creates approval requirements as `granted: false`.

`DefaultExecutionConfigurationCompatibilityPolicy` checks only whether each
approval snapshot has `granted: true`. It does not own:

- an approval issuer or verifier;
- a settlement reference or revision;
- validity start/expiry;
- revocation state/revision;
- consumption/replay state;
- a current-settlement lookup; or
- an edge-time freshness operation.

It also does not currently reject a contract-level approval requirement when
there is no corresponding approval snapshot. That policy defect is fixable in
the already authorized `configuration-policies.ts`, but fixing it only yields
a safer block; it does not create an authoritative settlement.

### Why an A4-local label is not enough

The new authorized preflight file could clone/freeze the configuration,
generate strings named `configurationRevision` and
`approvalSettlementRevision`, and register the public object in a `WeakMap`.
That is sufficient to reject a consumer-manufactured lookalike and to detect
mutation of the public object. It is not sufficient to prove that a granted
approval is current, unexpired, or unrevoked at a later final edge.

Comparing a private copy of `ApprovalSnapshot.granted` to the same captured
copy is tautological freshness. A process-local counter or timestamp would
version A4's observation, not the approval owner's settlement. A digest would
bind content but still would not establish issuer, validity, revocation, or
current state. Packet `90` forbids treating any of those as an authoritative
settlement substitute.

An allow decision can therefore be honest only for a configuration whose
owner can supply an exact immutable configuration revision and a current
approval-settlement revision. Those sources do not exist today.

### Minimum new owner decision required

A fresh decision must select the owner and exact paths for:

- configuration revision ownership;
- approval issuance/settlement, expiry, revocation, and current revision;
- the private final-edge freshness verifier; and
- lifecycle/rollback of the issuer/verifier state.

Likely owner paths include existing
`domain/execution-configuration/configuration.ts`,
`domain/execution-configuration/approval.ts`, the execution-configuration
barrel, or a new owner value object/port. None is authorized for A4 by packet
`90`. This audit does not choose among them and does not authorize those edits.

## object identity and immutable ownership

Object-identity enforcement is technically feasible without expanding the
public shape:

1. the Agent Runtime preparation owner creates one deeply frozen public
   snapshot;
2. owner-private state registers that exact object identity;
3. Gateway passes the object unchanged;
4. each Agent Runtime edge rejects absent, structurally hostile, unregistered,
   copied, mismatched, or stale material; and
5. arrays and edge records are recursively frozen, not merely typed
   `readonly`.

This belongs in the new authorized
`application/runtime-execution-compatibility-preflight.ts` plus the authorized
owner composition. Gateway cannot register, copy, reconstruct, or settle the
snapshot.

Identity feasibility does not close the settlement-source blocker. A registry
can prove “Agent Runtime issued this object”; it cannot prove “the approval
owner still reports this settlement revision” unless that owner and lookup
contract exist.

## preparation ordering

Current preparation order is:

1. runtime-access preflight;
2. context assembly;
3. runtime-policy hook dispatch for the guardrail preparation;
4. runtime-access settlement;
5. manifest, inspection, confidence, and dynamic-workflow preparation;
6. configuration/gate/runtime-preparation materialization; and
7. final result projection.

A4 depends on the configuration but requires every runtime-policy hook
dispatch to check A4 first. Installing a missing-material check in the current
hook at step 3 would make preparation unable to reach configuration creation
at step 6.

This circularity is resolvable within packet `90`: split the authorized
runtime-preparation lifecycle into configuration/compatibility preflight after
assembly, then perform guarded hook dispatch, and finally settle the gate and
runtime preparation using the same retained configuration. It is not itself a
scope blocker, but the implementation must preserve A2 ordering and prove zero
hook invocation on a negative A4 check.

## final-edge carrier gap

The public driver snapshot reaches `LocalCliAgentRuntimeDriver.stream()`, but
the local tool host is not invoked there. The driver calls
`WorkflowAIClient.generateText()` or `streamText()` with
`WorkflowAIChatInput`. `CliWorkflowAIClient.prepareInput()` then calls:

1. `withLocalAIContext`;
2. `withLocalToolContext`; and
3. `withLocalSkillContext`.

`WorkflowAIChatInput` has no A4 carrier. `CliWorkflowAIClientOptions` has no
A4 carrier. The factory constructs `CliWorkflowAIClient` without one.
Consequently `local-tool-context.ts` cannot receive the exact object by an
explicit current path.

The missing paths are:

- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/workflow-ai-client-factory.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/cli-workflow-ai-client.ts`

Adding `executionCompatibility` to `WorkflowAIChatInput` would instead require
an unapproved public domain/runtime-session carrier change. An async/global
ambient snapshot would violate explicit ownership, concurrency isolation, and
security honesty. Blocking every local-tool attempt at
`withLocalToolContext` is safe but does not implement the approved allow
semantics for a compatible covered `local_tool_invoke` edge.

This is a genuine out-of-packet path requirement and independently triggers
the explicit-decision stop.

## authorized path readiness

### Existing production paths

The following packet-`90` paths exist and are the correct bounded homes for
their stated purposes:

- `apps/components/core-domain/agent-runtime/domain/decision-gate/runtime-enforcement-posture.ts`
- `apps/components/core-domain/agent-runtime/domain/decision-gate/index.ts`
- `apps/components/core-domain/agent-runtime/domain/execution-configuration/configuration-policies.ts`
- `apps/components/core-domain/agent-runtime/application/runtime-preparation-lifecycle.ts`
- `apps/components/core-domain/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts`
- `apps/components/core-domain/agent-runtime/application/ports/inbound/prepare-runtime-execution.ts`
- `apps/components/core-domain/agent-runtime/application/ports/outbound/agent-runtime-driver.ts`
- `apps/components/core-domain/agent-runtime/composition/runtime-execution-preparation.ts`
- `apps/components/core-domain/agent-runtime/composition/runtime-model-adapters.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/agent-runtime-driver-factory.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/local-cli-agent-runtime-driver.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/openai-agents-runtime-driver.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/strands-agents-runtime-driver.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/local-tool-context.ts`
- `apps/components/core-domain/agent-runtime/application/runtime-policy-hooks.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/framework/openai-agents/agent-factory.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/framework/strands/agent-factory.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/framework/openai-agents/mcp-server-registry.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/framework/strands/mcp-client-registry.ts`

### Approved new production path

This path does not yet exist, as expected:

- `apps/components/core-domain/agent-runtime/application/runtime-execution-compatibility-preflight.ts`

It is sufficient for A4-owned materialization, deep-freeze, identity
registration, validation, and stable errors only after authoritative
configuration/settlement sources are selected.

### Existing authorized tests

- `apps/components/core-domain/agent-runtime/test/execution-configuration.test.ts`
- `apps/components/core-domain/agent-runtime/test/prepare-runtime-execution-materials.test.ts`
- `apps/components/core-domain/agent-runtime/test/agent-runtime-driver.test.ts`
- `apps/components/core-domain/agent-runtime/test/chat-runtime-context.test.ts`
- `apps/components/core-domain/agent-runtime/test/workflow-declaration-runners.test.ts`
- `apps/components/core-domain/agent-runtime/test/provider-host-mcp-registration.test.ts`

Packet `90` also allows one new focused A4 compatibility-admission test under
the Agent Runtime `test/` directory.

Current tests cover configuration cloning/open approvals, the existing
boolean compatibility policy, strict-parity preparation, driver creation and
stream/run behavior, local tool/hook behavior, legacy SDK Agent construction,
and strict empty MCP registration. They do not cover A4 snapshot issuance,
identity, deep immutability, revision/freshness, edge coverage, omission, or
zero-invocation denial because those symbols and behavior do not exist.

## current unreachable edges

The A3 strict-empty provider/MCP closure keeps provider-native callbacks and
MCP tool callbacks unreachable. Read-only local skill discovery/loading is not
`skill_execute`, and there is no executable assistant-hook dispatch. Packet
`90` correctly says those absent/unreachable edges must not be inferred as
authorized execution.

This audit does not require speculative provider callback, executable skill,
or assistant-hook files. If any becomes callable, the packet's exhaustive
taxonomy rule requires a new edge inventory and, when outside the named paths,
a fresh decision before invocation.

## file-collision audit

The shared worktree is intentionally dirty from completed strict-parity,
A1/A2/A3, and workspace-authority slices. Several A4-authorized Agent Runtime
files already carry those completed changes; they are the baseline to preserve,
not edits to revert.

At audit time:

- no A4 implementation writer is active;
- the concurrently dispatched task `task_b78f402f5edd` is read-only and owns
  only report `82`;
- this audit owns only report `81`; and
- no report-path collision exists.

A later A4 writer must still obtain an exclusive file claim for the complete
authorized set. Any active writer in an overlapping source/test path is a
packet-`90` stop, not a merge task.

## sole-writer sequence after fresh authority

No step below is authorized by this report. After a fresh decision names the
missing owner sources and local-tool carrier paths, one Agent Runtime writer
must work serially in this order:

1. **Authoritative identity/settlement**
   - implement the selected configuration revision and approval-settlement
     owner/lifecycle;
   - expose only an owner-internal current-revision/freshness operation;
   - prove expiry/revocation and value-free failure semantics.
2. **Domain compatibility decision**
   - update only the selected owner files and the already authorized
     `configuration-policies.ts`;
   - evaluate the exact immutable configuration and emit stable codes, never
     approval prose.
3. **A4 materialization and identity**
   - add
     `application/runtime-execution-compatibility-preflight.ts`;
   - produce one recursively frozen snapshot and owner-private identity record;
   - reject structural lookalikes and stale owner revisions.
4. **Preparation and public projection**
   - split configuration preflight from later lifecycle settlement in
     `runtime-preparation-lifecycle.ts` and
     `prepare-runtime-execution-use-case.ts`;
   - project the required snapshot through
     `ports/inbound/prepare-runtime-execution.ts`;
   - wire only through `composition/runtime-execution-preparation.ts`.
5. **Driver creation and execution carriers**
   - add the approved optional fields in the factory/driver port;
   - pass unchanged through `runtime-model-adapters.ts`;
   - check before model resolution/build and before concrete stream/run/SDK
     construction.
6. **Local-tool explicit carrier**
   - use only the newly approved explicit factory/client carrier;
   - check after A1 input admission and immediately before runner/browser host
     invocation;
   - do not use ambient process state.
7. **Hook, SDK Agent, and MCP edges**
   - add distinct immediate checks in the already named hook, SDK factory, and
     MCP registry files;
   - preserve A2 ordering and A3 empty allowlists;
   - keep unreachable provider/MCP callbacks unreachable.
8. **Focused tests**
   - update the six named tests and add exactly one focused A4 test;
   - prove same-object carriage, deep freeze, omission, malformed/lookalike,
     mismatch, stale/revoked/expired, every edge identity, and zero host calls.
9. **Independent validation**
   - a different worker validates the focused matrix, full package, adjacent
     Gateway compatibility, exports, boundaries, and non-leakage before any
     Gateway A4 mapping dispatch.

Gateway pass-through remains a later, separate owner slice. It must not start
until the Agent Runtime A4 owner slice and independent validation both pass.

## protected scope

The fresh decision and any later implementation must preserve:

- A1 path/shell/network/lifecycle admission;
- A2 secret-bearing input/result/event admission and ordering;
- A3 empty provider-native and MCP allowlists and mechanism attestation;
- strict A4 equality of evaluated/effective decision;
- no synthetic approval, Gateway settlement, fallback, or lookalike snapshot;
- exact object identity and exact configuration/settlement/edge matching;
- zero host calls on missing, malformed, blocked, stale, expired, revoked, or
  mismatched material;
- existing `runtimeAccess` strict-parity behavior;
- workspace authority's strict-unavailable result from fan-in `80`;
- unchanged Socket.IO, CLI, trace, status, reply, and event shapes;
- existing package names/subpaths, dependencies, manifests, root config,
  governance, and boundary map; and
- continued denial of provider, MCP, tool, skill, hook, grant, credential,
  external action, A2A execution, Track B, P1-P4, and `development_open`
  activation.

## validation required after an authorized implementation

Run focused tests first, including the one new A4 matrix, then:

```sh
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run build
npm --prefix apps/components/core-domain/agent-runtime run lint
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm run typecheck
npm run fitness
```

The independent validator must additionally scan for:

- new export maps, subpaths, dependencies, manifests, config, or boundary-map
  edits;
- any consumer-created or copied A4 snapshot;
- value-bearing reason/error material;
- any final edge not in the approved union;
- every negative case invoking zero resolver, probe, constructor, iterator,
  process, browser, network, registry, transport, connect, tool, skill, or
  hook collaborator; and
- unchanged public socket/CLI/event material.

## rollback

This audit changes no runtime behavior. Its rollback is deletion of this report.

For a later authorized implementation, rollback must not remove A4 checks while
a grant-backed edge remains callable. Rollback must disable the affected
capability/provider surface, remove or revert its immutable owner
configuration, restart the process, and prove that the same scenario fails
closed with byte-compatible public events. Issuer/verifier state must have an
explicit invalidation/restart rule; stale in-process registrations must not
survive rollback.

## stop conditions

Stop and return to a fresh explicit decision if:

- configuration revision or approval settlement has no authoritative owner;
- settlement expiry, revocation, or current revision cannot be checked at each
  final edge;
- the local-tool snapshot requires an ambient/global carrier or an unapproved
  workflow-client/domain type edit;
- any required source/test path is outside the newly named exact family;
- a new public subpath/export, dependency, manifest, lockfile, config,
  governance, or boundary-map edit is needed;
- Gateway or a consumer must manufacture, copy, reconstruct, settle, or
  reinterpret the snapshot;
- policy prose, paths, prompts, commands, arguments, environment values,
  credentials, provider values, or tool results enter revisions, reason codes,
  errors, or evidence;
- an unenumerated provider callback, registry, constructor, transport,
  connection, process, browser, network, tool, skill, hook, or irreversible
  edge is discovered;
- omission or any negative case can reach a host collaborator;
- A1/A2/A3 ordering or a hard floor must be weakened;
- another writer owns any overlapping implementation/test file; or
- implementation is used to activate a provider, capability,
  `development_open`, G2/G3, Track B, or P1-P4.

## next authority

The next move is a fresh explicit owner-contract decision, not an A4
implementation dispatch. It must name the configuration/approval settlement
owner and lifecycle plus the exact explicit local-tool carrier paths. Record
`93`'s standing `yes` cannot honestly authorize those new paths or owner
semantics because packet `90` expressly excludes them and requires a return at
this condition.
