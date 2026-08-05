# A4 Authority And Surface-Edge Contract Decision Request

## decision state

- `decision_status`: `awaiting_fresh_independent_review`
- `requested_decision`: `yes | no`
- `implementation_authorized_by_this_packet`: `none until approval`
- `development_open_activation_authorized`: `false`
- `provider_or_tool_activation_authorized`: `false`
- `g2_status`: `deferred`
- `packet_date`: `2026-07-28`

This packet corrects only the A4 authority, carrier, and exhaustive final-edge
contract that reports `81` and `82` returned. It supersedes the unimplemented
A4 portions of packet `90`; it does not alter the already completed
Conversation strict-parity, Agent Runtime strict-parity, or workspace-write
strict-unavailable results.

No implementation may begin from this draft. A fresh independent reviewer must
first return `PASS` against this exact packet. Only then may the user's standing
conditional structural-consistency `yes` be applied to this packet without a
second user round-trip. A `RETURN`, a changed packet hash, or any widened path,
public surface, owner, dependency, or behavior requires a fresh explicit user
choice.

## bound evidence

| Material                                      | SHA-256                                                            | Reconciled result                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `81-a4-owner-readiness-audit.md`              | `5702b5ba4573fa35f86e1bd8d8306c322bca1016a29c54f6f02b7253cc40b24a` | `PASS-STOP`: no authoritative revisions and two missing local-client carriers      |
| `82-a4-final-edge-inventory.md`               | `dcf7c4107ca173046f2b558bfa037f14e92506919c88c3d9d6961bce265a2487` | `RETURN`: legacy model hosts, A1 ordering, support constructors, and edge gaps     |
| `90-public-contract-decision-request.md`      | `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986` | Earlier public contract; its unimplemented A4 portion is corrected here            |
| `92-public-contract-decision-final-review.md` | `07abec6a08269968acf742e13211788f155b00f525b74848968fe97961730578` | Earlier review did not discover the report-`81`/`82` authority and edge gaps       |
| `93-public-contract-decision-record.md`       | `c85e71ab60e2e7c645e7af347c33fa44c93eb433264680e33b9da0408c5e1ba6` | Binds the earlier `yes` to packet `90`; it does not itself approve this correction |
| Active implementation plan                    | `7a0302038774cb9c6376c14d1d85666548475ceef1db5bc05a0c2e7c03b9929f` | A4 not started; Gateway mapping and activation remain downstream                   |

Current source still contains no `RuntimeExecutionCompatibilitySnapshot`,
configuration revision, approval-settlement revision, or A4 final-edge check.
The correction therefore changes an approved but unmaterialized TypeScript
contract; it does not migrate stored or runtime A4 data.

## yes/no approval question

**Yes or no: after a fresh independent review returns `PASS` for this exact
packet, approve one serialized Agent Runtime A4 implementation and independent
validation using only the authority, surface/grant edge contract, strict legacy
disposition, paths, compatibility impacts, tests, rollback, exclusions, and
stop conditions below?**

`yes` does not activate any capability. `no` leaves A4 unimplemented, every
grant-backed capability denied, and G2 deferred.

## selected disposition

This packet selects one bounded design:

1. Agent Runtime owns one composition-scoped, in-memory configuration and
   approval-settlement authority.
2. That authority assigns monotonic revisions; neither revision is a digest,
   timestamp, random label, consumer assertion, or content fingerprint.
3. One deeply frozen public snapshot is registered by object identity in that
   authority scope and carried unchanged from preparation.
4. Surface edges and grant-backed edges are distinct. A zero-grant
   configuration can authorize a surface edge without inventing a grant ref.
5. The production Gateway `MODEL_CLIENT_FACTORY` family that runs before
   runtime preparation is strict-unavailable in this slice. Omission blocks
   before its test fake, model resolver, provider probe, constructor, process,
   or SDK call.
6. The workflow client nested behind an already authorized `local_cli` outer
   driver is not retired: it captures the same prepared snapshot and shared
   authority through the selected driver builder.
7. No hidden singleton, module-global registry, `AsyncLocalStorage`, ambient
   mutable carrier, synthetic grant, content hash, or Gateway-issued lookalike
   is permitted.

This is narrower than inventing a persistence service or moving approval
ownership to Gateway, yet it leaves a replaceable outbound port for a later
durable adapter if restart-surviving authority becomes an approved
requirement.

## authoritative revision and settlement model

### composition-scoped authority

The Agent Runtime application owns a
`RuntimeExecutionCompatibilityAuthority` outbound port. The selected concrete
adapter is an Agent Runtime in-memory adapter constructed exactly once by
`runtimeExecutionPreparationUseCases()`.

That same composition result also contains the `RuntimeModelAdapters` built
against the same private authority instance. Chat Gateway injects the existing
`RUNTIME_EXECUTION_PREPARATION_COMPOSITION` provider into both current runtime
adapter factories and uses the contained model adapters. Gateway never
receives the authority port, its mutation operations, its registries, or its
private revision state.

The existing public composition names remain unchanged:

```ts
interface RuntimeExecutionPreparationUseCases {
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
  readonly runtimeModelAdapters: RuntimeModelAdapters;
}
```

The additive `runtimeModelAdapters` member is a wiring capability, not an
authority API. The existing standalone `runtimeModelAdapters()` function
remains source-compatible for tests and non-Gateway composition, but its new
private authority scope has no registered prepared snapshot; omission or a
snapshot issued by another scope blocks. No named composition export or
package subpath is added.

### configuration revision

The authority accepts only an Agent Runtime-owned `Configuration` materialized
inside runtime preparation. For each accepted configuration registration it:

- retains an owner-private immutable configuration snapshot;
- allocates the next positive safe-integer revision from the composition
  scope's strictly increasing sequence;
- represents that number publicly as a canonical base-10 string;
- binds it to the existing opaque `configurationRef`; and
- invalidates every compatibility snapshot for the preceding revision.

The counter never decreases or reuses a value during the authority scope.
Equal content registered again receives a new revision. Changing the
configuration ID without owner registration does not create authority.
Hashing, canonical JSON, prompts, paths, commands, provider values, grant
payloads, or other content cannot supply or verify the revision.

A process restart disposes the complete authority scope, all object-identity
registrations, and all counters. A pre-restart snapshot is therefore
unregistered after restart even if the new scope happens to allocate the same
decimal revision. Cross-restart continuity is explicitly excluded; adding it
requires a separately approved durable adapter and lifecycle.

### approval-settlement authority

The authority owns one settlement record for each approval-required grant in
the current configuration. Grants that do not require approval have no
settlement record and cannot be given a synthetic one.

```ts
type RuntimeApprovalSettlementStatus = 'open' | 'granted' | 'revoked' | 'expired';
```

The exact semantics are:

- `open`: the required grant has no current positive settlement; it blocks.
- `granted`: an Agent Runtime-owned approval for that exact current grant and
  configuration revision is settled and not expired; it is the only allowing
  state.
- `revoked`: the current or previously granted settlement was explicitly
  withdrawn; it is terminal for that settlement and blocks.
- `expired`: the settlement's owner time reached its optional expiry; it is
  terminal for that settlement and blocks.

The allowed transitions are `open -> granted`, `open -> revoked`,
`open -> expired`, `granted -> revoked`, and `granted -> expired`. `revoked`
and `expired` do not transition back to `granted`; a later approval requires a
new settlement record and revision. Repeating the current state is rejected,
not silently versioned.

Each initial settlement set, grant, revoke, expiry materialization, or
configuration replacement allocates the next positive safe-integer
`approvalSettlementRevision` from a second strictly increasing
composition-scope sequence. The canonical decimal string is public; the
mutable state and transition operation are private. The authority checks its
injected clock before every issuance and final-edge validation, materializes a
due expiry before comparison, and then compares the exact current settlement
revision.

Existing `ApprovalSnapshot.granted` is not settlement authority. Registration
starts every approval-required grant as `open`; a legacy `granted: true`
without an authority-owned settlement is recorded as unresolved and blocks.
Only the instance-private owner transition can produce `granted`, `revoked`,
or `expired`. A detached snapshot, Gateway boolean, test payload, or caller
assertion cannot grant or reopen a settlement. This slice exposes no public
grant/revoke endpoint, wires no production caller to the private grant
transition, and therefore activates no approval flow.

### immutable snapshot and identity

The authority issues exactly one recursively frozen public object per current
configuration/settlement decision. It freezes the object, both edge arrays,
every edge record, `coveredGrantRefs`, and `reasonCodes`, and registers that
exact object in an instance-private `WeakMap`.

An accepted check requires all of the following at the same synchronous
authority observation:

- exact registered object identity;
- exact current `configurationRef` and `configurationRevision`;
- exact current `approvalSettlementRevision`;
- `evaluatedDecision === effectiveDecision === 'allow'`;
- `wouldBlock === false`;
- exact requested edge identity in `coveredEdges`;
- exact grant existence/kind and current `granted` settlement for a
  grant-backed edge;
- no due expiry or revocation; and
- the same authority-scope identity that issued the snapshot.

`observedAt` is diagnostic owner time, not a time-to-live or authority token.
An unchanged old snapshot may remain current, but every edge re-reads current
authority state. A revision or settlement change invalidates it immediately.

The complete public A4 reason-code vocabulary for this slice is:

- `runtime_execution_compatibility_missing`
- `runtime_execution_compatibility_malformed`
- `runtime_execution_compatibility_unregistered`
- `runtime_execution_compatibility_blocked`
- `runtime_execution_configuration_stale`
- `runtime_approval_settlement_stale`
- `runtime_approval_open`
- `runtime_approval_revoked`
- `runtime_approval_expired`
- `runtime_execution_edge_not_covered`
- `runtime_execution_edge_mismatch`
- `runtime_execution_authority_scope_mismatch`

Thrown errors and Gateway unavailable projections may expose only one of these
codes and a fixed generic message. They do not expose authority values,
revisions, grant refs, subjects, or operational content. Safe-integer sequence
exhaustion is `runtime_execution_compatibility_blocked` and requires scope
disposal/restart; it never wraps or reuses a revision.

## corrected public edge contract

Packet `90`'s `RuntimeExecutionCompatibilitySnapshot` remains public but its
unimplemented `coveredEdges` element becomes a discriminated union:

```ts
interface RuntimeExecutionCompatibilitySnapshot {
  readonly policyVersion: 'g2-a4-v2';
  readonly configurationRef: string;
  readonly configurationRevision: string;
  readonly approvalSettlementRevision: string;
  readonly evaluatedDecision: 'allow' | 'block';
  readonly effectiveDecision: 'allow' | 'block';
  readonly wouldBlock: boolean;
  readonly coveredGrantRefs: readonly string[];
  readonly coveredEdges: readonly RuntimeExecutionEdgeRef[];
  readonly reasonCodes: readonly string[];
  readonly observedAt: number;
}

type RuntimeExecutionEdgeRef = RuntimeSurfaceEdgeRef | RuntimeGrantBackedEdgeRef;

type RuntimeSurfaceEdgeRef =
  | {
      readonly kind: 'surface';
      readonly edgeKind: 'outer_driver_create';
      readonly selectionStage: 'base';
      readonly surface: 'runtime_base';
      readonly subjectRef: string;
    }
  | {
      readonly kind: 'surface';
      readonly edgeKind: 'outer_driver_create';
      readonly selectionStage: 'requested' | 'selected';
      readonly surface: 'local_cli' | 'openai_agents_sdk' | 'strands_agents_sdk';
      readonly subjectRef: string;
    }
  | {
      readonly kind: 'surface';
      readonly edgeKind:
        | 'driver_stream'
        | 'driver_run'
        | 'workflow_ai_client_create'
        | 'provider_mechanism_probe'
        | 'provider_support_construct'
        | 'sdk_agent_construct'
        | 'model_host_invoke';
      readonly surface:
        | 'local_cli'
        | 'openai_agents_sdk'
        | 'strands_agents_sdk'
        | 'workflow_ai_client';
      readonly subjectRef: string;
    };

interface RuntimeGrantBackedEdgeRef {
  readonly kind: 'grant';
  readonly grantRef: string;
  readonly grantKind: 'tool' | 'skill' | 'mcp' | 'assistant_hook' | 'runtime_policy_hook';
  readonly edgeKind:
    | 'provider_tool_invoke'
    | 'mcp_registry_lookup'
    | 'mcp_server_construct'
    | 'mcp_client_construct'
    | 'mcp_transport_construct'
    | 'mcp_connect'
    | 'mcp_tool_invoke'
    | 'skill_execute'
    | 'assistant_hook_dispatch'
    | 'runtime_policy_hook_dispatch'
    | 'local_tool_invoke'
    | 'local_tool_proxy_listen'
    | 'local_tool_process_invoke'
    | 'local_tool_browser_runtime_load'
    | 'local_tool_browser_launch'
    | 'local_tool_browser_navigate'
    | 'local_tool_network_connect';
  readonly subjectRef: string;
}
```

`coveredGrantRefs` is empty for a zero-grant configuration. Surface records
are still required, so zero-grant driver creation is representable without
inventing a grant, copying every grant across a non-grant edge, or weakening
exact subject coverage.

`subjectRef` is an owner-defined opaque stable code for a repository edge. It
is not a provider ID, model, URL, path, command, argument, prompt, credential,
tool result, or dynamic host value.

## exact ordering and freshness

### driver creation

The outer factory performs checks in this exact order:

1. Check the `outer_driver_create/base/runtime_base` surface edge before the
   model resolver or any provider mechanism probe.
2. If `preferredSurface` is present, independently check the
   `requested/<preferredSurface>` edge before the resolver.
3. Resolve the model and select the surface without host invocation.
4. Independently check the `selected/<selection.surface>` edge after selection
   and immediately before the selected builder.
5. The builder checks its exact `workflow_ai_client_create`,
   `provider_mechanism_probe`, support-constructor, SDK-Agent, and model-host
   edges at their own boundaries.

Missing, malformed, cross-scope, copied, blocked, or stale material invokes
zero resolver, selector, provider probe, builder, test fake, or constructor.
Requested and selected surface checks cannot be collapsed even when their
surface strings match.

### public driver and provider edges

Every public `stream` validates `driver_stream` on first iterator advancement,
before projector or delegate acquisition. Every public `run` validates
`driver_run` before collection and then reaches a separately validated
`driver_stream`.

`provider_support_construct` covers `OpenAIProvider`, `Runner`, and
`OpenAIModel` individually by distinct `subjectRef`. `sdk_agent_construct`
covers each SDK `Agent`/clone/reconstruction. `model_host_invoke` covers each
`Runner.run`, Strands stream acquisition/advance, and admitted Claude/Ollama
model process. No support constructor or model host is folded into driver
stream/run.

### A1 handoff and local tools

`local_tool_invoke` is the first compatibility check and occurs before any A1
filesystem/DNS collaborator. A1 then returns existing admitted immutable
command or network material. The A4 authority is checked again after that
admission and immediately before each concrete host stage:

```text
local_tool_invoke A4 precheck
  -> A1 command/network admission
  -> exact local host-stage A4 freshness check
  -> one host stage
```

The existing command runner is split into admission and single-use execution
operations. Its adapter owns the admitted-command identity and rejects a
lookalike or second consumption. The network proxy similarly separates
network-target admission from listener creation and checks every redirect or
outbound connect. Browser loading, launch, and navigation each use their
distinct edge kind. These changes add an A1-to-A4 handoff seam; they do not
relax A1 path, environment, command-shape, DNS, address, proxy, lifecycle, or
sandbox decisions.

A missing A4 snapshot fails the precheck before DNS, canonicalization, proxy
listen, process spawn, Playwright load, browser launch, page navigation, or
outbound socket. A revision change during A1 admission fails the post-admission
check before the first host stage.

### hooks, MCP, tools, and absent executors

Each runtime-policy hook dispatch is grant-backed and checks
`runtime_policy_hook_dispatch` before dispatcher selection. Before-tool and
after-result dispatch remain separate checks and preserve A2 result-admission
ordering.

MCP lookup, server/client/transport construction, connect, and tool invocation
remain distinct grant-backed edges. A3's empty registrations stay first-order
denials; isolated A4 tests may use fakes but cannot enable a production
positive registration.

Provider-native tool callbacks remain unreachable under A3. Read-only
`SKILL.md` discovery is not `skill_execute`; assistant-hook manifest material
is not dispatch. A future executable callback or executor is a stop and
taxonomy decision, not implied coverage.

## legacy workflow-client disposition

Report `82`'s legacy family is classified exactly:

| Current legacy edge                                                                                   | Classification in this packet                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Gateway `MODEL_CLIENT_FACTORY` before runtime preparation                                             | **Strict-unavailable migration carrier.** Its optional snapshot omission blocks before the test runtime branch and Agent Runtime adapter.                                            |
| `PromptRunModelExecutionCollaboration.prepare()`                                                      | Remains source-compatible and omits the unavailable snapshot; model readiness returns its existing unavailable/error path with zero client or host calls.                            |
| `WorkflowModificationService.propose()`                                                               | Remains source-compatible and omits the unavailable snapshot; it returns the existing `null` path with zero parser/provider calls.                                                   |
| `createWorkflowAIClientForModel()`                                                                    | A surface consumer. It accepts the optional unchanged snapshot only from a shared authority-scoped adapter and checks `workflow_ai_client_create` before model resolution.           |
| `OpenAIAgentsWorkflowAIClient` provider/runner/Agent/`Runner.run`                                     | Surface edges: distinct support construction, SDK Agent construction, and model-host invocation checks on the captured unchanged snapshot.                                           |
| `CliWorkflowAIClient` mechanism probe and Claude/Ollama model process                                 | Surface edges: distinct mechanism-probe and model-host checks; the process also retains A1 admission.                                                                                |
| The workflow client nested inside an accepted `local_cli` outer driver                                | **Supported child path.** The selected driver builder passes the exact snapshot and shared authority into its workflow-client factory; no Gateway or chat-input carrier is required. |
| Standalone `runtimeModelAdapters()` or a directly constructed workflow client without the same scope  | Blocks as missing/unregistered before resolver, probe, constructor, process, or SDK call.                                                                                            |
| Legacy framework OpenAI/Strands Agent factories with no current non-test production caller            | Surface `sdk_agent_construct` edges; remain fail-closed and testable. No production reachability is inferred.                                                                        |
| Provider-native tool callbacks, positive MCP callbacks, executable skills, executable assistant hooks | Absent/unreachable; remain excluded and fail a source-presence guard if introduced.                                                                                                  |

The independent Gateway legacy callers are deliberately not given a synthetic
preparation snapshot. Moving structured routing or workflow modification
behind a completed runtime preparation, or adding a distinct pre-preparation
configuration, is a future behavior/owner decision. This slice chooses denial
over a second authority model.

Compatibility impact is explicit: after A4 implementation, current production
pre-preparation `MODEL_CLIENT_FACTORY` calls fail closed. Prompt-run model
readiness uses its existing unavailable projection and workflow modification
uses its existing `null` behavior. No public socket, CLI, trace, status, reply,
or DTO field changes. Restoring those model calls is not rollback and is not
authorized here.

## exact public carriers

The packet preserves packet `90`'s carriers and adds the internal
workflow-client creation carrier:

- required
  `RuntimeExecutionPreparation.executionCompatibility`;
- migration-optional
  `CreateAgentRuntimeDriverInput.executionCompatibility`;
- migration-optional
  `AgentRuntimeDriverExecutionInput.executionCompatibility`;
- migration-optional Gateway
  `ServerAgentRuntimeDriverRequest.executionCompatibility`; and
- migration-optional internal
  `CreateWorkflowAIClientInput.executionCompatibility`.

Gateway retains and passes the same object into driver creation and execution.
The selected driver captures that object and requires the execution input to
contain the identical object. The local selected builder passes the same object
to its workflow client at construction; `WorkflowAIChatInput` and
`WorkflowAIClientInput` are not changed.

Gateway `ServerAIClientRequest.executionCompatibility` is also optional solely
to make the strict-unavailable legacy boundary explicit. Current independent
callers omit it and block. A future caller may not make it positive without a
new decision that proves a completed preparation supplies the same object.

The public additions are intentional:

- the corrected snapshot/edge types are named from existing Agent Runtime
  `./inbound` and `./runtime-orchestration` entries;
- the existing driver/preparation interfaces receive the additive fields;
- Gateway's private outbound port receives additive optional fields; and
- the existing composition result receives the additive
  `runtimeModelAdapters` member.

No package export-map, new subpath, package name, dependency, manifest,
boundary-map, socket contract, or root configuration changes.

## exact authorized production paths after yes

One Agent Runtime writer owns all Agent Runtime files below serially. One
Gateway writer may start only after the Agent Runtime implementation and its
independent validation pass.

### Agent Runtime domain and authority

New:

- `apps/components/core-domain/agent-runtime/domain/execution-configuration/runtime-execution-authority.ts`
- `apps/components/core-domain/agent-runtime/application/ports/outbound/runtime-execution-compatibility-authority.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/runtime-execution/in-memory-runtime-execution-compatibility-authority.ts`
- `apps/components/core-domain/agent-runtime/application/runtime-execution-compatibility-preflight.ts`

Existing:

- `apps/components/core-domain/agent-runtime/domain/execution-configuration/approval.ts`
- `apps/components/core-domain/agent-runtime/domain/execution-configuration/configuration.ts`
- `apps/components/core-domain/agent-runtime/domain/execution-configuration/configuration-policies.ts`
- `apps/components/core-domain/agent-runtime/domain/execution-configuration/index.ts`
- `apps/components/core-domain/agent-runtime/application/runtime-preparation-lifecycle.ts`
- `apps/components/core-domain/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts`
- `apps/components/core-domain/agent-runtime/application/ports/inbound/prepare-runtime-execution.ts`
- `apps/components/core-domain/agent-runtime/composition/runtime-execution-preparation.ts`
- `apps/components/core-domain/agent-runtime/composition/runtime-model-adapters.ts`
- `apps/components/core-domain/agent-runtime/runtime-orchestration.ts`

`approval.ts` and `configuration.ts` may expose only owner operations needed to
register and snapshot exact current state. They may not add transport,
persistence, environment, SDK, or Gateway concepts. The execution-configuration
barrel and `runtime-orchestration.ts` may export only the types named in this
packet.

### Agent Runtime driver, legacy model, and final edges

- `apps/components/core-domain/agent-runtime/application/ports/outbound/agent-runtime-driver.ts`
- `apps/components/core-domain/agent-runtime/application/ports/outbound/workflow-ai-client.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/agent-runtime-driver-factory.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/workflow-ai-client-factory.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/local-cli-agent-runtime-driver.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/openai-agents-runtime-driver.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/strands-agents-runtime-driver.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/openai-agents-workflow-ai-client.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/cli-workflow-ai-client.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/cli-command-runner.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/local-tool-context.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/runtime-network-egress-proxy.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/browser-fetch.ts`
- `apps/components/core-domain/agent-runtime/application/runtime-policy-hooks.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/framework/openai-agents/agent-factory.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/framework/strands/agent-factory.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/framework/openai-agents/mcp-server-registry.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/framework/strands/mcp-client-registry.ts`

No edit to `WorkflowAIChatInput` or `WorkflowAIClientInput` is authorized.
`runtime-host-invocation-admission.ts` and
`runtime-host-invocation-policy.ts` remain protected because the existing
admitted command/network values are sufficient; if the adapter split cannot
reuse them without changing A1 semantics, stop.

### Chat Gateway wiring and strict legacy boundary

- `apps/components/generic-sub-domain/chat-gateway/composition/runtime-collaboration.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/runtime-adapter.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/runtime/runtime-model-client.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/model/server-ai-clients.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-manifest-preparation.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-text/runtime-text-response-generation.ts`

The first two files may only reuse the existing preparation-composition token
and its shared model adapters. The port and server adapter may only carry,
presence-block, and pass the same object. The final three files remain
pass-through-only as in packet `90`.

The following production callers are classified and protected but are not
authorized for semantic rewrites:

- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/model/prompt-run-model-execution-collaboration.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/workflow-modification/workflow-modification.service.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/workflow-modification.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/prompt-run-submission.providers.ts`

They continue omitting the carrier and exercise their existing unavailable
paths. If a type-only compatibility edit is unexpectedly required in any of
these four files, stop rather than widen the implementation.

## exact authorized tests

The Agent Runtime writer may update these existing tests:

- `apps/components/core-domain/agent-runtime/test/execution-configuration.test.ts`
- `apps/components/core-domain/agent-runtime/test/prepare-runtime-execution-materials.test.ts`
- `apps/components/core-domain/agent-runtime/test/agent-runtime-driver.test.ts`
- `apps/components/core-domain/agent-runtime/test/chat-runtime-context.test.ts`
- `apps/components/core-domain/agent-runtime/test/workflow-declaration-runners.test.ts`
- `apps/components/core-domain/agent-runtime/test/provider-host-mcp-registration.test.ts`
- `apps/components/core-domain/agent-runtime/test/runtime-host-invocation-admission.test.ts`
- `apps/components/core-domain/agent-runtime/test/generate-agent-reply-use-case.test.ts`
- `apps/components/core-domain/agent-runtime/test/cli-workflow-ai-client-dip.test.ts`

It may add exactly:

- `apps/components/core-domain/agent-runtime/test/runtime-execution-compatibility-admission.test.ts`

The later Gateway writer may update only paired tests for the seven authorized
Gateway production files plus:

- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/model/prompt-run-model-execution-collaboration.test.ts`
- the existing paired test for `workflow-modification.service.ts`

No fixture may use a real provider, credential, network host, process, browser,
nonempty provider-tool/MCP registration, positive workspace provenance, or
`development_open`.

## sole-writer implementation sequence

1. Implement the domain revision/settlement transitions and focused pure
   tests.
2. Add the application authority port, in-memory adapter, injected clock, and
   object-identity/deep-freeze preflight.
3. Reorder preparation only enough to materialize configuration, register it,
   issue compatibility, then run guarded policy hooks and final settlement on
   that same configuration object.
4. Project the corrected public types and required preparation snapshot.
5. Build the preparation composition's single shared authority and contained
   model adapters.
6. Add base/requested/selected driver-factory checks and unchanged snapshot
   carriage into each driver and nested local workflow client.
7. Add distinct provider support, SDK Agent, model-host, stream, and run checks.
8. Add A4 precheck/A1-admission/post-admission checks and single-use adapter
   handoffs for process, proxy, browser, and network stages.
9. Add hook/framework/MCP checks while preserving A2 and A3.
10. Run the complete Agent Runtime focused matrix and package validation.
11. A different worker performs an independent Agent Runtime scope,
    public-surface, ordering, zero-invocation, and no-leak review.
12. Only after that `PASS`, the Gateway writer reuses the existing composition
    scope, adds pass-through carriers, and enforces the legacy omission block.
13. A different worker validates Gateway pass-through, legacy denial, public
    compatibility, and cross-module checks before any G2 fan-in.

No overlapping writer may touch any listed source or test file during steps
1-10 or 12.

## required validation

Focused tests must prove:

- monotonic non-reused configuration and settlement revisions;
- every allowed and forbidden settlement transition;
- expiry materialization and immediate revocation;
- restart/scope disposal invalidates old object identity;
- recursive freeze and rejection of accessors, Proxies, lookalikes, copies,
  reserialization, cross-scope objects, and mutated nested arrays;
- zero-grant surface authorization with empty `coveredGrantRefs`;
- grant-backed edges require the exact current grant and `granted` settlement;
- base and requested checks occur before resolver/selector, and selected check
  occurs after selection before builder;
- every surface and grant edge has its own stable identity and immediate
  freshness check;
- missing or rejected material makes zero resolver, probe, fake, constructor,
  hook, registry, process, DNS, listener, browser, navigation, network, or
  model-host calls;
- public `stream` is tested by advancing the iterator, and `run` proves both
  run and nested stream checks;
- A1 ordering is precheck -> admission -> current check -> one host stage and
  admitted material is single-use;
- the nested local workflow client receives the identical prepared object;
- independent Gateway legacy model-client callers invoke zero Agent Runtime
  client/resolver/host operations;
- preparation, Gateway creation, driver creation, and driver execution retain
  the same object; and
- no value-bearing reason, prompt, path, command, argument, environment,
  provider, model, credential, approval prose, or tool result enters A4
  material or errors.

Then run:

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
git diff --check
```

The independent validators must also compare package entry declarations,
public socket/CLI/event snapshots, manifests, dependency files, boundary maps,
and the exact authorized path set.

## protected scope and exclusions

This decision preserves:

- A1 command/path/environment/network/proxy/lifecycle admission;
- A2 secret-bearing input/result/event admission and hook ordering;
- A3 exact mechanism/version attestation and empty provider-tool/MCP
  registrations;
- strict A4 equality of evaluated/effective decisions with no relaxation;
- runtime-access strict parity and workspace-write strict-unavailable;
- explicit user denial and every current hard-safety floor;
- unchanged public socket, CLI, status, trace, reply, and event shapes; and
- G2 deferred until final independent fan-in.

This decision does not authorize:

- provider, provider-native tool, MCP, local tool, executable skill, hook,
  grant, credential, write, external action, or distributed A2A activation;
- `development_open`, a nonempty relaxation allowlist, Track B, or P1-P4;
- a public approval mutation endpoint or Gateway settlement;
- content-derived revisions, synthetic grant refs, synthetic approvals, or a
  pre-preparation compatibility snapshot;
- a module-global/hidden singleton, ambient carrier, thread-local carrier, or
  consumer registry;
- persistence, database, cache, file, socket, root configuration, environment
  schema, package, dependency, manifest, lockfile, export-map, new subpath,
  governance, or boundary-map edits; or
- restoration/migration of the independent legacy model-client callers to a
  positive path.

## rollback

Rollback is configuration-scope disposal and process restart, followed by
proof that:

- every old snapshot is unregistered;
- independent legacy model-client paths remain unavailable;
- every grant-backed and provider host edge fails before invocation;
- current strict owner outputs are restored; and
- public socket/CLI/event bytes remain compatible.

Code rollback may revert the bounded A4 slice only if all affected surface and
grant-backed runtime edges are disabled at composition first. It may not
remove final-edge checks while leaving a provider, driver, workflow client,
local tool, hook, or MCP path callable. Durable state cleanup is unnecessary
because this packet authorizes no persistence.

## stop conditions

Stop and return to a new decision if:

- any revision comes from content, time, randomness, a caller, or a detached
  snapshot instead of the selected authority sequence;
- approval grant/revoke/expire needs a public mutation path or another owner;
- a positive independent legacy model-client path is required;
- preparation and a final-edge consumer cannot share the same exact authority
  instance and snapshot object through the named composition scope;
- a module-global, ambient, copied, reserialized, or Gateway-created carrier
  appears;
- `WorkflowAIChatInput` or `WorkflowAIClientInput` must change;
- A1 admitted values cannot be reused without changing A1 policy semantics;
- a negative A4 case can invoke DNS, canonicalization, resolver, selector,
  test fake, probe, SDK/provider constructor, process, listener, browser,
  navigation, network, hook, registry, connect, tool, or model host;
- a new constructor, callback, process, browser, network, tool, skill, hook,
  transport, connect, or irreversible edge is discovered;
- any required production/test path is outside the exact lists above;
- a new named composition export, package subpath, export-map, dependency,
  manifest, lockfile, root configuration, governance, or boundary-map edit is
  needed;
- a public socket/CLI/status/trace/reply/event shape changes;
- A1/A2/A3, user denial, strict omission, or another hard floor must weaken;
  or
- implementation would activate any excluded capability or change G2/G3
  status.

## requested record

After a fresh independent `PASS`, record exactly one:

- `yes` — approve only this packet's A4 authority, corrected public edge
  contract, strict legacy disposition, exact paths, serialized implementation,
  independent validation, rollback, exclusions, and stop conditions; or
- `no` — reject this correction, leave A4 unimplemented, deny all
  grant-backed/host execution that depends on it, and keep G2 deferred.

The standing structural-consistency `yes` is honest only if the independent
review is fresh, reviews this exact hash, returns unconditional `PASS`, and
finds no new owner, public, dependency, path, or edge choice. Until then:

`decision_status: awaiting_fresh_independent_review`.
