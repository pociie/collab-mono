# G2 Public Owner-Contract Decision Request

## decision_state

- `decision_status`: `awaiting_explicit_user_decision`
- `gate`: `G2`
- `track`: `Track A — Gate Rebootstrap Core`
- `decision_recorded_by_this_packet`: `none`
- `implementation_authorized_by_this_packet`: `none`
- `development_open_activation_authorized`: `false`
- `public_socket_change_authorized`: `false`
- `Track_B_or_P1_P4_selected`: `false`

This packet asks for a bounded public TypeScript contract decision. It does not
record, imply, or substitute for approval. Until an explicit `yes` is recorded,
the additive owner surfaces, the authority-grade write-access correction, and
A4 remain unauthorized; G2 remains deferred.

## yes_no_approval_question

**Yes or no: do you approve the additive existing-owner TypeScript contract
changes, authority-grade workspace-write evidence correction, and strict-only
A4 execution-compatibility material/final-edge consumption described exactly
in this packet, with no capability activation, no public socket change, and no
scope beyond the authorized path families below?**

A valid response is an explicit `yes` or `no`. Silence, a campaign flag, a
harness result, a support-lane state, a code merge, or partial agreement is not
approval.

## decision_scope

An explicit `yes` would approve only:

1. the additive Conversation composition posture input and governed result;
2. the additive Agent Runtime `PrepareRuntimeExecution` `runtimeAccess`
   input/result;
3. replacement of path-implies-write with authority-grade
   `WorkspaceWriteAccessEvidence`;
4. strict-only A4 immutable execution-compatibility material in the Agent
   Runtime preparation and runtime-orchestration contracts, consumed at every
   currently callable grant-backed final edge;
5. Chat Gateway pass-through, fail-closed settlement, and private
   original/effective evidence recording without socket changes; and
6. the strict-parity implementation and validation DAG in this packet.

It would not approve `development_open` activation, a nonempty relaxation
allowlist, a provider/tool/MCP/grant, external action, distributed A2A
execution, Track B, P1-P4, or a public payload change.

## current_authority_and_source_reconciliation

The proposal matches the current package and boundary surfaces:

- `@collab/feature-conversation` currently exports only `.`, `./inbound`,
  `./read-model`, and `./composition`.
  `composition/instruction-routing.ts` currently returns an
  `InstructionRoutingUseCases` bundle containing only
  `routeInstructionRequest`; `composition/index.ts` already exports the
  `instructionRoutingUseCases` factory.
- `@collab/feature-agent-runtime` currently exports only `.`, `./inbound`,
  `./read-model`, `./runtime-orchestration`, and `./composition`.
  `inbound.ts` already type-exports
  `application/ports/inbound/prepare-runtime-execution.ts`, and
  `composition/index.ts` already exports
  `runtimeExecutionPreparationUseCases` and
  `RuntimeExecutionPreparationUseCases`.
- `config/project-structure/module-boundary-map.mjs` permits the existing
  Conversation `instructionRoutingUseCases` name and the existing Agent
  Runtime `runtimeExecutionPreparationUseCases` /
  `RuntimeExecutionPreparationUseCases` names. It does not require, and this
  decision does not authorize, a new subpath or named composition export.
- Chat Gateway currently selects
  `instructionRoutingUseCases().routeInstructionRequest` and
  `runtimeExecutionPreparationUseCases().prepareRuntimeExecution`. The
  gateway must opt into the governed route operation and pass the additive
  runtime material; it may not deep-import owner internals.
- Conversation currently treats omitted `hasWriteAccess` as workspace-path
  presence, while Chat Gateway also projects `hasWriteAccess: true` when a
  workspace path exists. This is not authority-grade and is the accepted
  strict-baseline correction in this decision request.
- Agent Runtime currently prepares configuration/grants and can detect open
  approvals, but the complete configuration is reduced before the driver
  boundary. `AgentRuntimeDriverExecutionInput`, driver construction,
  `driver.stream` / `driver.run`, local tool hosts, and MCP hosts do not carry
  one immutable compatibility authorization.

The source reconciliation therefore classifies the Conversation and
`PrepareRuntimeExecution` changes as additive existing-surface public
TypeScript changes, and the A4 driver input as an additive existing
`./runtime-orchestration` public TypeScript change. Chat Gateway remains an
internal consumer and its socket contract remains unchanged.

## exact_conversation_contract

Conversation owns a two-mode value:

```ts
type ConversationRouteGovernancePosture =
  | { readonly mode: 'enforced' }
  | { readonly mode: 'development_open' };
```

The existing composition bundle changes additively:

```ts
interface GovernedRouteInstructionRequest {
  conduct(input: RouteInstructionRequestInput): {
    readonly route: RouteInstructionRequestOutput;
    readonly routeGovernance: ConversationRouteGovernanceEvaluation;
  };
}

interface InstructionRoutingUseCases {
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly governedRouteInstructionRequest: GovernedRouteInstructionRequest;
}

function instructionRoutingUseCases(input?: {
  readonly routeGovernancePosture?: ConversationRouteGovernancePosture;
}): InstructionRoutingUseCases;
```

The governed result has the following owner shape:

```ts
type ConversationRouteDisposition =
  | 'allow'
  | 'require_context'
  | 'require_approval'
  | 'require_review'
  | 'block';

interface ConversationRouteDecisionSnapshot {
  readonly disposition: ConversationRouteDisposition;
  readonly authority: AgentWorkflowActionAuthority;
  readonly routeContract: AgentWorkflowRouteContract;
}

interface ConversationRouteRuleEvaluation {
  readonly ruleId: string;
  readonly evaluatedDecision: ConversationRouteDisposition;
  readonly effectiveDecision: ConversationRouteDisposition;
  readonly hardSafety: boolean;
  readonly wouldBlock: boolean;
  readonly reason: string;
}

interface ConversationRouteGovernanceEvaluation {
  readonly posture: ConversationRouteGovernancePosture;
  readonly evaluatedDecision: ConversationRouteDecisionSnapshot;
  readonly effectiveDecision: ConversationRouteDecisionSnapshot;
  readonly wouldBlock: boolean;
  readonly ruleEvaluations: readonly ConversationRouteRuleEvaluation[];
}
```

`evaluatedDecision` is the complete current strict owner decision.
`effectiveDecision` is independently constructed and must contain the complete
effective authority, topology, route tool policy, approval policy, governance
outcome, and control-plane surfaces. The gateway may consume or project that
complete result but may not merge or patch it. Top-level `wouldBlock` is true
only when strict evaluation is non-allow and the effective decision is allow.
Nested snapshots do not alias.

The posture value contains no environment, campaign, credential, provider,
filesystem-root, expiry, rollback, SDK, or socket meaning. Those concerns
remain gateway-owned inputs. The existing
`instructionRoutingUseCases().routeInstructionRequest` behavior and output
remain unchanged.

This decision approves the additive contract seam, not a route relaxation.
The ordinary, non-high-risk workspace-edit approval described by finding 10 is
the first future Conversation candidate, but it remains inactive until a later
G2/G3 activation packet independently authorizes it.

## exact_agent_runtime_contract

The additive input is:

```ts
type RuntimeEnforcementMode = 'enforced' | 'development_open';
type RuntimeDeploymentEnvironment = 'local' | 'test' | 'production';

interface RuntimeDevelopmentActivationInput {
  readonly campaignId: string;
  readonly actor: string;
  readonly reason: string;
  readonly scopeRefs: readonly string[];
  readonly approvedWorkspaceRoots: readonly string[];
  readonly activatedAt: number;
  readonly expiresAt: number;
  readonly rollbackRef: string;
}

type RuntimeEnforcementPostureInput =
  | {
      readonly mode: 'enforced';
      readonly environment: RuntimeDeploymentEnvironment;
    }
  | {
      readonly mode: 'development_open';
      readonly environment: 'local' | 'test';
      readonly activation: RuntimeDevelopmentActivationInput;
    };

interface RuntimeAccessPreparationInput {
  readonly posture?: RuntimeEnforcementPostureInput;
  readonly workspaceRoot?: string;
  readonly artifactRoot?: string;
  readonly sessionRoot?: string;
  readonly tempRoot?: string;
  readonly surface?:
    | 'local_cli'
    | 'openai_agents_sdk'
    | 'strands_agents_sdk'
    | 'workflow_ai_client';
}

interface RuntimeExecutionPreparationInput {
  // Existing fields are unchanged.
  readonly runtimeAccess?: RuntimeAccessPreparationInput;
}
```

The additive owner result is:

```ts
type RuntimePolicyTarget =
  | 'tool'
  | 'hook'
  | 'sandbox'
  | 'grant'
  | 'handoff'
  | 'a2a_lifecycle'
  | 'posture';

type RuntimePolicyStrength = 'hard_safety' | 'development_gate';
type RuntimeEvaluatedDecision = 'allow' | 'warn' | 'require_approval' | 'block';
type RuntimeEffectiveDecision = 'allow' | 'allow_with_warning' | 'require_approval' | 'block';

interface RuntimeSyntheticDevelopmentApprovalSnapshot {
  readonly kind: 'synthetic_development_approval';
  readonly campaignId: string;
  readonly actor: string;
  readonly reason: string;
  readonly ruleId: string;
  readonly scopeRefs: readonly string[];
  readonly observedAt: number;
  readonly expiresAt: number;
}

interface RuntimePolicyEvaluationSnapshot {
  readonly ruleId: string;
  readonly target: RuntimePolicyTarget;
  readonly strength: RuntimePolicyStrength;
  readonly enforcementMode: RuntimeEnforcementMode;
  readonly evaluatedDecision: RuntimeEvaluatedDecision;
  readonly effectiveDecision: RuntimeEffectiveDecision;
  readonly wouldBlock: boolean;
  readonly reason?: string;
  readonly remediation?: string;
  readonly scopeRefs: readonly string[];
  readonly observedAt: number;
  readonly syntheticApproval?: RuntimeSyntheticDevelopmentApprovalSnapshot;
}

interface RuntimeAccessPreparationSnapshot {
  readonly posture: RuntimeEnforcementPostureInput;
  readonly effectiveToolPolicy: WorkflowAIToolPolicy;
  readonly sandbox: RuntimeFilesystemSandboxPolicy;
  readonly evaluations: readonly RuntimePolicyEvaluationSnapshot[];
  readonly effectiveBlockingGuardrail?: RuntimePolicyHookResult;
}

interface RuntimeExecutionPreparation {
  // Existing fields, guardrails, and blockingGuardrail remain unchanged.
  readonly runtimeAccess: RuntimeAccessPreparationSnapshot;
  readonly executionCompatibility: RuntimeExecutionCompatibilitySnapshot;
}
```

Both result additions are required owner outputs:

- `runtimeAccess` is always present. Omitted input posture produces an
  owner-built enforced snapshot; the owner never omits the result.
- `executionCompatibility` is always present. It is an owner-built accepted or
  blocked snapshot over the exact prepared configuration and approval
  settlement; the owner never represents missing material as acceptance.
- `effectiveBlockingGuardrail` and `syntheticApproval` are the only optional
  fields in these added result shapes. `effectiveBlockingGuardrail` is omitted
  only when no effective guardrail blocks. `syntheticApproval` must be omitted
  for enforced posture and for every first-slice local/test evaluation because
  the relaxation allowlist is empty. Presence without a separately authorized,
  allowlisted transition is malformed and blocks.

`RuntimeSyntheticDevelopmentApprovalSnapshot` is audit evidence only. Its
`reason` is owner input material and must be replaced by a stable reason code
in any Gateway/private evidence projection; it is never a real `Approval`,
grant settlement, or host authorization.

The owner keeps current guardrails and `blockingGuardrail` as evaluated
evidence. It returns the complete effective tool policy, sandbox, evaluations,
and effective blocking guardrail. A missing, malformed, stale, or internally
inconsistent `runtimeAccess` result blocks before execution; the gateway may
not fall back to a locally constructed policy.

`workspacePath` and `runtimeAccess.workspaceRoot`, when both present, must
normalize to the same root. A mismatch is a hard block.

## strict_omission_and_first_allowlist

- Omitted Conversation posture is `{ mode: 'enforced' }`.
- Omitted Agent Runtime `runtimeAccess` is strict enforced behavior, not a
  process default.
- Existing Conversation `routeInstructionRequest` output remains deeply
  compatible.
- Existing Agent Runtime tool policy, sandbox, hooks, grants, interruption,
  trace labels, and result ordering remain compatible under omission.
- Existing `strict | guided | loosePersonal` tool presets remain tool presets;
  they are not enforcement modes.
- The **first Agent Runtime development-relaxation allowlist is exactly empty**.
  A structurally valid local/test `development_open` input therefore emits
  posture/evaluation evidence but changes no evaluated decision, tool, sandbox,
  grant, hook, provider, MCP, or host behavior.
- The approved implementation DAG is strict-only. No Conversation transition
  and no Agent Runtime relaxation becomes active in this decision.
- Unknown, production-open, malformed, expired, rootless, or stale posture
  material fails closed rather than silently reverting to a permissive or
  partially prepared path.

## workspace_write_authority_correction

The gateway-local owner collaboration must return:

```ts
interface WorkspaceWriteAccessEvidence {
  readonly hasWriteAccess: boolean;
  readonly workspacePath?: string;
  readonly source: 'authorized_workspace_edit_boundary' | 'verified_read_only' | 'unavailable';
  readonly evidenceRefs: readonly string[];
}
```

Authority requires both:

1. the existing workspace-edit access/approval boundary authorizes the
   request; and
2. the normalized workspace root is verified for the intended operation.

Path presence is never authority, and host `W_OK` alone is never product
authorization. Missing, conflicting, stale, or unverifiable evidence returns
`hasWriteAccess: false` with source `unavailable` or
`verified_read_only`. Deterministic opening and structured routing receive the
same immutable evidence. This intentionally corrects the current strict
baseline where a present workspace path can imply `true`.

Evidence refs are opaque identifiers. They must not contain paths, commands,
prompts, environment values, credentials, approval reasons, or secret-bearing
material.

## a4_immutable_compatibility_contract

A4 adds one owner-produced, immutable strict-only compatibility decision next
to the exact prepared configuration:

```ts
interface RuntimeExecutionCompatibilitySnapshot {
  readonly policyVersion: string;
  readonly configurationRef: string;
  readonly configurationRevision: string;
  readonly approvalSettlementRevision: string;
  readonly evaluatedDecision: 'allow' | 'block';
  readonly effectiveDecision: 'allow' | 'block';
  readonly wouldBlock: boolean;
  readonly coveredGrantRefs: readonly string[];
  readonly coveredEdges: readonly RuntimeGrantBackedEdgeRef[];
  readonly reasonCodes: readonly string[];
  readonly observedAt: number;
}

interface RuntimeGrantBackedEdgeRef {
  readonly grantRef: string;
  readonly grantKind: 'tool' | 'skill' | 'mcp' | 'assistant_hook' | 'runtime_policy_hook';
  readonly edgeKind:
    | 'outer_driver_create'
    | 'driver_stream'
    | 'driver_run'
    | 'sdk_agent_construct'
    | 'provider_tool_invoke'
    | 'mcp_registry_lookup'
    | 'mcp_server_construct'
    | 'mcp_client_construct'
    | 'mcp_transport_construct'
    | 'skill_execute'
    | 'mcp_connect'
    | 'mcp_tool_invoke'
    | 'local_tool_invoke'
    | 'assistant_hook_dispatch'
    | 'runtime_policy_hook_dispatch';
  readonly subjectRef: string;
}
```

The concrete implementation may use opaque owner classes internally, but its
public snapshot must preserve these semantics and cardinality. It binds one
configuration identity/revision, one approval-settlement revision, the
covered grant refs, and the exact final-edge subjects. It contains only stable
policy/reason codes and opaque refs. It contains no approval prose, grant
payload, prompt, path, command, argument, environment value, credential,
provider response, tool result, or secret.

The existing compatibility policy evaluates the exact immutable
configuration snapshot. `effectiveDecision` always equals
`evaluatedDecision`; A4 has no `development_open` exception and never creates
an approval. Missing, malformed, rejected, mismatched, expired, revoked, or
stale material blocks. A decision for one configuration, revision, grant,
driver, tool, server, hook, or subject cannot authorize another.

### exact public carriers and omission behavior

All cross-owner carriers use the **same deeply immutable public
`RuntimeExecutionCompatibilitySnapshot` instance** produced by Agent Runtime
preparation. This packet does not authorize a Gateway-issued copy, a
Gateway-issued decision, or a distinct opaque derivative. Owner-internal
validation may produce an ephemeral private check result at a final edge, but
that result is not a carrier and cannot outlive or replace the public snapshot.

The exact additive carriers are:

```ts
interface RuntimeExecutionPreparation {
  // Existing fields remain unchanged.
  readonly runtimeAccess: RuntimeAccessPreparationSnapshot;
  readonly executionCompatibility: RuntimeExecutionCompatibilitySnapshot;
}

interface CreateAgentRuntimeDriverInput extends CreateWorkflowAIClientInput {
  // Existing fields remain unchanged.
  readonly executionCompatibility?: RuntimeExecutionCompatibilitySnapshot;
}

interface AgentRuntimeDriverExecutionInput {
  // Existing fields remain unchanged.
  readonly executionCompatibility?: RuntimeExecutionCompatibilitySnapshot;
}
```

The Gateway mirrors the driver-creation carrier without interpreting it:

```ts
interface ServerAgentRuntimeDriverRequest extends ServerAIClientRequest {
  // Existing fields remain unchanged.
  readonly executionCompatibility?: RuntimeExecutionCompatibilitySnapshot;
}
```

Cardinality and migration semantics are exact:

- `RuntimeExecutionPreparation.executionCompatibility` is required because the
  owner always returns an accepted or blocked decision.
- `CreateAgentRuntimeDriverInput.executionCompatibility`,
  `ServerAgentRuntimeDriverRequest.executionCompatibility`, and
  `AgentRuntimeDriverExecutionInput.executionCompatibility` are optional only
  to keep the additive TypeScript migration source-compatible.
- Omission at Gateway pre-create, Agent Runtime pre-create, execution-input
  assembly, or pre-stream/pre-run is a stable
  `runtime_execution_compatibility_missing` block before model resolution,
  provider probe, driver/SDK Agent construction, delegate stream/run, local
  host, hook, transport, connect, or tool invocation.
- The Gateway passes the exact preparation snapshot unchanged into both the
  driver-creation request and driver-execution input. Agent Runtime checks
  object identity plus configuration/settlement/edge freshness; it does not
  accept a reserialized or consumer-manufactured lookalike.
- A blocked snapshot remains a blocked snapshot at every carrier. No carrier
  may omit it, replace it, narrow its reason codes, or derive acceptance.

### every grant-backed final edge

The `edgeKind` union is exhaustive for this decision version. Every current
edge maps normatively as follows:

| Current edge                                                                                        | Stable `edgeKind`              | Required independent check                                                                                                |
| --------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Agent Runtime factory before selecting/building a local CLI, OpenAI Agents, or Strands outer driver | `outer_driver_create`          | One covered-edge record per grant/selected-surface subject before resolver, probe, builder, or constructor                |
| Every public driver `stream(...)` entry                                                             | `driver_stream`                | Fresh check before obtaining or advancing the delegate iterator                                                           |
| Every public driver `run(...)` entry                                                                | `driver_run`                   | Fresh check before delegate run or stream collection                                                                      |
| OpenAI Agents, Strands, or legacy framework SDK `Agent` construction inside execution               | `sdk_agent_construct`          | Distinct from outer driver creation; one record/check for the exact SDK-agent subject immediately before `new Agent(...)` |
| Provider-native tool callback/invocation                                                            | `provider_tool_invoke`         | Must remain unreachable under the A3 empty allowlist; a future callback needs its own record/check                        |
| OpenAI/Strands MCP registry lookup or named registration lookup                                     | `mcp_registry_lookup`          | Before map/filter/descriptor lookup, even when later construction would also check                                        |
| OpenAI MCP server object construction                                                               | `mcp_server_construct`         | Before server constructor                                                                                                 |
| Strands MCP client object construction                                                              | `mcp_client_construct`         | Before client constructor                                                                                                 |
| Stdio/HTTP MCP transport construction                                                               | `mcp_transport_construct`      | Before transport constructor, DNS, network, or process side effect                                                        |
| MCP server/client connection                                                                        | `mcp_connect`                  | Immediately before each `connect()`                                                                                       |
| MCP tool callback/invocation                                                                        | `mcp_tool_invoke`              | Before each tool call; remains unreachable under the empty MCP allowlist                                                  |
| Local curl, browser, or another admitted local tool host call                                       | `local_tool_invoke`            | After A1 input admission and before the runner/browser/host call                                                          |
| Executable skill or skill-script dispatch                                                           | `skill_execute`                | Before execution; current read-only skill material loading is not this edge                                               |
| Executable assistant-hook dispatch                                                                  | `assistant_hook_dispatch`      | Before every dispatch; manifest/load evidence is not authorization                                                        |
| Runtime-policy hook dispatch, including before-tool and after-result                                | `runtime_policy_hook_dispatch` | Before every dispatch; result admission ordering remains A2-owned                                                         |

`grantRef`, `grantKind`, `edgeKind`, and `subjectRef` form one covered-edge
identity. Sharing a grant or subject does not collapse checks: outer driver
creation, SDK Agent construction, stream/run, MCP lookup/construction/
transport/connect/tool, and hook/tool execution each require their own
covered-edge record and freshness check.

Discovery of any new provider callback, registry, constructor, transport,
connect, tool, skill, hook, process, browser, network, or irreversible edge not
listed above is a stop condition. It must not be folded into a nearby
`edgeKind`, inferred from an existing check, or made callable before a new
explicit decision updates the exhaustive taxonomy.

Approval revocation/expiry and settlement revision are checked at each final
edge, not only during preparation. Negative tests must prove zero driver,
runner, browser, SDK-agent, hook, transport, MCP-connect, and MCP-tool calls
for every rejected case.

## gateway_contract

Chat Gateway may:

- parse immutable startup configuration from injected environment and clock
  inputs;
- reject unsupported `shadow` / `warn`, malformed, production-open, stale, or
  contradictory campaign values;
- narrow each request by module, capability, activation scope, normalized
  workspace root, expiry, and higher-precedence restrictions;
- pass the exact owner posture and raw normalized root facts;
- use the complete Conversation effective route contract and complete Agent
  Runtime effective result unchanged;
- stop on absent or rejected owner/A4 material; and
- record one private immutable original/effective evaluation record.

The private record may contain request/run refs, configuration mode, campaign
ref, scope status, stable reason codes, owner evaluated/effective decisions,
rule ids, grant refs, and policy versions. It must not contain raw environment,
campaign JSON, prompts, content, paths, commands, arguments, credentials,
approval prose, provider material, tool results, or secrets.

Chat Gateway may not compute route meaning, tool policy, sandbox meaning,
approval settlement, grant coverage, or an effective owner decision. Existing
gateway policy/sandbox projections may supply raw host facts only and cannot
override owner results.

No field is added to `chat_trace_event`, `run_trace_event`, run status,
runtime inspection, reply envelopes, CLI payloads, or any public socket schema.
The existing interruption projection may translate an effective block into
its existing shape without exposing the private record.

## hard_floors

The following remain effective in every mode:

- explicit user or upstream denial, absent authority, route `allowed=false`,
  missing context, high risk, agent configuration, approval flow, review,
  workflow-management, and recovery decisions;
- canonical root/path validation, workspace-root equality, sensitive-path and
  symlink denial, sandbox escape denial, strict command/argv/stdin/environment
  admission, and no shell evaluation;
- URL/protocol/global-address admission, DNS/redirect/subresource pinning,
  private-network denial, network lease limits, and browser/curl no-bypass;
- prompt-injection removal, size caps, secret-bearing result/event admission,
  classifier fail-closed behavior, and value-free failure evidence;
- provider-native and MCP empty allowlists, exact mechanism/version
  attestation, no fallback, and pre-construction host enforcement;
- grant boundary/skill narrowing, real approval provenance, current
  configuration/settlement identity, and final-edge revocation checks;
- missing handoff, worker/revision/retry/token/cost bounds, repeated-fingerprint
  stops, disagreement stops, A2A lifecycle/boundary stops, and report-only
  status;
- production, unknown, malformed, stale, expired, rootless, or
  lower-precedence-widening posture rejection; and
- credentials, external messaging, deployment, payment, deletion,
  irreversible actions, and public-contract changes without their own explicit
  authority.

Synthetic development evidence is never a real `Grant`, `Approval`,
configuration settlement, workspace-write authority, credential, or upstream
decision.

## explicitly_excluded

This decision excludes:

- Track B and all P1-P4 product work;
- any provider, provider-native tool, MCP server/client/tool, local tool,
  executable skill, assistant hook, runtime policy hook, credential, or grant
  enablement;
- any nonempty Conversation or Agent Runtime relaxation allowlist;
- distributed A2A execution, worker activation, external action, or fallback;
- public socket, CLI payload, trace schema, run-status, reply, persistence,
  package export-map, package name, boundary-map, root configuration, CI,
  dependency, manifest, or lockfile changes;
- a neutral shared gate-contract package or owner-internal deep import;
- gateway-owned route/runtime/grant recomputation;
- support Harness authority or runtime interpretation;
- changes to the already accepted A1 path/network, A2 secret-result, or A3
  provider-host implementations except their read-only regression validation;
  and
- G2 passage, G3 activation, formal G0B activation, or campaign start.

## implementation_dag_and_ownership

```text
explicit yes to this exact packet
  ├─> Conversation strict-parity contract (Conversation sole writer)
  └─> Agent Runtime strict-parity runtimeAccess contract
      (Agent Runtime posture sole writer)
        └─> authority-grade write evidence
            (Chat Gateway write-authority sole writer)
              └─> A4 immutable compatibility material
                  (Agent Runtime A4 sole writer)
                    └─> A4 public projection and every final-edge consumer
                        (same Agent Runtime A4 writer, serialized)
                          └─> Gateway pass-through/private recorder/rollback
                              (Chat Gateway composition sole writer)
                                └─> independent owner/consumer validators
                                    └─> G2 safety and contract fan-in
```

Conversation and Agent Runtime strict-parity contracts may proceed in parallel
because their file sets do not collide. A4 materialization, public projection,
driver/local-tool/SDK/MCP/hook consumption are serialized under one Agent
Runtime writer. Gateway starts only after both owner results and A4 pass
independent validation.

Each implementation packet has one sole writer and a different independent
validator. Validators are read-only except for their own validation reports.
No implementation author validates its own gate to PASS. Any cross-owner file
collision stops dispatch and returns to the coordinator.

## exact_authorized_path_families_after_yes

An explicit `yes` authorizes later, separately dispatched edits only within
these families and exact owner purposes:

### Conversation owner

- `apps/components/core-domain/conversation/domain/execution/conversation-route-governance-posture.domain-policy.ts`
  (new)
- `apps/components/core-domain/conversation/domain/execution/agent-workflow-route-contract.ts`
- `apps/components/core-domain/conversation/application/use-cases/route-instruction-request-use-case.ts`
- `apps/components/core-domain/conversation/composition/instruction-routing.ts`
- `apps/components/core-domain/conversation/test/agent-workflow-route-contract.test.ts`
- `apps/components/core-domain/conversation/test/route-instruction-request-use-case.test.ts`

No Conversation package index, export map, inbound/read-model entry, root
facade, dependency, or boundary-map edit is authorized.

### Agent Runtime posture and A4 owner

- new
  `apps/components/core-domain/agent-runtime/domain/decision-gate/runtime-enforcement-posture.ts`
- `apps/components/core-domain/agent-runtime/domain/decision-gate/index.ts`
- `apps/components/core-domain/agent-runtime/domain/execution-configuration/configuration-policies.ts`
- new
  `apps/components/core-domain/agent-runtime/application/runtime-execution-compatibility-preflight.ts`
- `apps/components/core-domain/agent-runtime/application/runtime-preparation-lifecycle.ts`
- `apps/components/core-domain/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts`
- `apps/components/core-domain/agent-runtime/application/ports/inbound/prepare-runtime-execution.ts`
- `apps/components/core-domain/agent-runtime/application/ports/outbound/agent-runtime-driver.ts`
- `apps/components/core-domain/agent-runtime/composition/runtime-execution-preparation.ts`
- `apps/components/core-domain/agent-runtime/composition/runtime-model-adapters.ts`
  for pass-through of the unchanged creation snapshot only
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/agent-runtime-driver-factory.ts`
  for required pre-create validation and pass-through into the selected driver
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/local-cli-agent-runtime-driver.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/openai-agents-runtime-driver.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/strands-agents-runtime-driver.ts`
  only for pre-stream/pre-run or pre-SDK-Agent consumption of the unchanged
  snapshot
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/local-tool-context.ts`
  only for the final `local_tool_invoke` check after A1 admission and before
  the existing host call
- `apps/components/core-domain/agent-runtime/application/runtime-policy-hooks.ts`
  only for final `runtime_policy_hook_dispatch` /
  `assistant_hook_dispatch` checks without changing A2 ordering
- `apps/components/core-domain/agent-runtime/adapters/outbound/framework/openai-agents/agent-factory.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/framework/strands/agent-factory.ts`
  only for the distinct `sdk_agent_construct` check
- `apps/components/core-domain/agent-runtime/adapters/outbound/framework/openai-agents/mcp-server-registry.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/framework/strands/mcp-client-registry.ts`
  only for the separately mapped registry, object, transport, connect, and
  tool-invocation checks
- `apps/components/core-domain/agent-runtime/test/execution-configuration.test.ts`
- `apps/components/core-domain/agent-runtime/test/prepare-runtime-execution-materials.test.ts`
- `apps/components/core-domain/agent-runtime/test/agent-runtime-driver.test.ts`
- `apps/components/core-domain/agent-runtime/test/chat-runtime-context.test.ts`
- `apps/components/core-domain/agent-runtime/test/workflow-declaration-runners.test.ts`
- `apps/components/core-domain/agent-runtime/test/provider-host-mcp-registration.test.ts`
- one new focused A4 compatibility-admission test in the Agent Runtime
  `test/` directory.

The Agent Runtime carrier files above may add or forward only
`executionCompatibility`; they may not reinterpret Gateway evidence, relax a
decision, change provider readiness, or alter A1/A2/A3 ordering.

No Agent Runtime index/export map, package manifest, dependency, A1/A2/A3
policy semantics, provider enabling flag, or new public subpath is authorized.
If immutable configuration revision or approval settlement cannot be added
without another public type or owner file, implementation stops and returns a
new decision request.

### Chat Gateway composition

- `apps/components/generic-sub-domain/chat-gateway/composition/gate-enforcement-configuration.ts`
  (new)
- `apps/components/generic-sub-domain/chat-gateway/composition/gate-enforcement.providers.ts`
  (new)
- `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/prompt-run-gate-evaluation-recorder.ts`
  (new)
- `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workspace/workspace-write-access-resolver.ts`
  (new)
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/memory/in-memory-prompt-run-gate-evaluation-recorder.service.ts`
  (new)
- `apps/components/generic-sub-domain/chat-gateway/composition/conversation-module.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/conversation.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/runtime-collaboration.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/runtime.providers.ts`
  only to select the governed owner operation and pass the preparation
  collaboration
- `apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/chat-conversation-use-case-ports.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/chat-runtime-use-case-ports.ts`
  only to consume existing owner exports without duplicating their types
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-routing-material-readiness.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/routing/structured/structured-prompt-routing.ts`
- `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-routing-context.ts`
- `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/route/routed-prompt-request.ts`
  only to consume one authority-grade `WorkspaceWriteAccessEvidence` and the
  complete Conversation effective result
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-execution-preparation-request.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-manifest-preparation.ts`
  only to pass exact roots and retain the required owner-produced
  `executionCompatibility` snapshot in `ManifestPreparationResult`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/runtime/runtime-model-client.ts`
  only to add the optional creation carrier to
  `ServerAgentRuntimeDriverRequest`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/model/server-ai-clients.ts`
  only to pass the identical snapshot to
  `RuntimeModelAdapters.createAgentRuntimeDriver`
- `apps/components/generic-sub-domain/chat-gateway/composition/runtime-adapter.providers.ts`
  only to preserve that pass-through at the composition binding
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.ts`
  only to copy the identical prepared snapshot into both `driverRequest()` and
  `driverExecutionInput(...)`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-text/runtime-text-response-generation.ts`
  only to preserve the current pre-create then pre-stream call order and pass
  the two carrier values without evaluation
- focused tests paired with each exact Gateway file above, plus unchanged
  socket/CLI payload and private-recorder/rollback tests.

The six current A4 carrier files from `runtime-model-client.ts` through
`runtime-text-response-generation.ts` are authorized for pass-through only.
They must not inspect compatibility fields other than presence for fail-closed
settlement, manufacture a snapshot, compare grant refs, change reason codes,
or select a fallback.

The concrete authority adapter for workspace write must be selected in its own
implementation packet from an existing authorized workspace-edit boundary. If
none exists, implementation stops; neither path presence nor `fs.access` is a
fallback.

No gateway socket adapter production file, public DTO, package export, root
configuration, dependency, or owner-policy copy is authorized. Any required
path outside these families returns to an explicit decision gate.

## validation_and_rollback

Each slice must run its focused owner tests first, then:

```sh
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/conversation run build
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run build
npm --prefix apps/components/core-domain/agent-runtime run lint
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm run fitness
git diff --check
```

Required evidence includes:

- omitted/explicit-enforced deep parity;
- valid local/test posture with empty relaxation allowlist and no changed
  effective decision;
- fail-closed malformed/expired/production/root-mismatch cases;
- authority unavailable => `hasWriteAccess: false` in deterministic and
  structured routing;
- original/effective snapshot immutability and non-aliasing;
- every A4 grant kind and final edge rejects open/revoked/expired/missing/
  mismatched/stale material with zero host calls;
- safe current configuration with settled approvals preserves ordinary strict
  behavior;
- owner result absence never selects gateway fallback;
- no public socket/CLI payload or event-shape diff;
- value scans prove prompts, paths, commands, environment material, approval
  prose, credentials, and synthetic secret fixtures do not enter evidence,
  errors, snapshots, or downstream fakes; and
- export, dependency, boundary, scope, and generated-baseline scans remain
  unchanged.

Rollback is immutable configuration removal or explicit `enforced`, followed
by process restart. The same scenario must then produce strict owner outputs
and byte-compatible public events. A4 preflight and final-edge checks are not
removed while a grant-backed edge remains callable; rollback disables the
grant-backed capability or provider surface instead.

## consequences

### If the explicit decision is `yes`

- Later dispatches may implement only the strict-parity DAG and authorized
  path families above.
- The public TypeScript additions and strict-baseline write-authority
  correction are accepted as intentional compatibility impacts.
- A4 may carry immutable compatibility material and require it at every final
  edge.
- All first relaxation allowlists remain empty, all current A1/A2/A3 hard
  floors remain, and G2 remains deferred until independent validation and a
  final fan-in pass.
- A later, separate G3 activation decision is still required before any
  bounded local/test behavior differs.

### If the explicit decision is `no`

- No additive owner surface, authority-grade correction, or A4 public
  projection is implemented.
- Gateway wrappers, deep imports, duplicated policy, inferred write authority,
  and synthetic approval remain rejected alternatives.
- Every grant-backed capability and end-to-end `development_open` remains
  denied.
- G2 remains deferred; Track B and P1-P4 remain unselected.
- A future proposal must return with a different owner-correct contract and a
  new explicit decision request.

## stop_conditions

Stop and return to an explicit decision gate if:

- a new package subpath, named composition export, public socket field, root
  configuration, dependency, manifest, lockfile, or boundary-map change is
  required;
- the gateway must reconstruct an owner decision or manufacture approval;
- path presence or host writability is used as write authority;
- configuration identity/revision or approval settlement lacks an
  authoritative source;
- any grant-backed host edge is unenumerated or revocation freshness cannot be
  checked immediately before it;
- missing/malformed/stale material can call a fake or real host;
- an A1/A2/A3 hard floor must be weakened;
- provider, MCP, tool, grant, credential, external, A2A, Track B, or P1-P4
  capability would be activated; or
- evidence would contain raw or value-bearing operational material rather than
  stable codes and opaque references.

## requested_record

Record exactly one of:

- `yes` — approve only the decision scope, compatibility impacts, authorized
  path families, and strict-only DAG in this packet; or
- `no` — reject the proposed additive contracts/correction and retain all
  current denial/defer behavior.

Until that record exists:

`decision_status: awaiting_explicit_user_decision`.
