# Phase 2C Chat Gateway Contract Finding

## execution_provenance

- Review date: `2026-07-27`
- Task: read-only Phase 2C owner-contract and gateway-consumption review
- Repository: `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Selected plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- Shared evidence read first:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/00-shared-evidence.md`
- Owner findings consumed:
  - `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/10-conversation-contract-finding.md`
  - `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/20-agent-runtime-contract-finding.md`
- Review method: source and test inspection only. No product source, plan, public
  contract, root configuration, or sibling packet was edited.
- Finding status: the gateway contract is designable, but G2 is **defer** until
  both owner signature additions are explicitly accepted and the unresolved
  write-access and runtime host-enforcement authorities are closed.

## evidence_reviewed

- `AGENTS.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- `config/project-structure/module-boundary-map.mjs`
- Chat Gateway README, package, composition providers, tokens, inbound ports,
  routing readiness, structured routing, routed request, route execution
  handoff, runtime preparation request/settlement/recording, interruption
  projection, socket event builders/publishers, runtime execution environment,
  and their focused tests
- Conversation public `inbound` and `composition` surfaces plus its current
  `hasWriteAccess` compiler default
- Agent Runtime public `inbound` and `composition` surfaces plus its current
  tool-policy, hook, grant-preparation, sandbox, and execution-preparation
  behavior

The gateway package is private (`"private": true`) and has no package export
map. It already imports:

- `@collab/feature-conversation/composition`
- `@collab/feature-conversation/inbound` through its local inbound port
- `@collab/feature-agent-runtime/composition`
- `@collab/feature-agent-runtime/inbound` through its local inbound port

Those are allowed by the boundary map. The boundary map explicitly prohibits
gateway consumption of runtime adapter policy helpers such as
`runtimeToolPolicyForChat` and `runtimeFilesystemSandboxForChat`.

## accepted_contracts

### Owner and non-owner boundary

The gateway may own:

- parsing and validating process configuration;
- classifying the process as `local`, `test`, or `production`;
- validating a campaign envelope and narrowing it to a request scope;
- normalizing a request workspace path for scope matching;
- mapping validated configuration into owner-declared posture inputs;
- supplying owner inputs such as workspace root, artifact/session/temp roots,
  route contract, and execution surface;
- carrying owner results unchanged to downstream gateway orchestration;
- storing an internal envelope containing both original and effective owner
  results;
- projecting an owner-returned blocking result into the existing internal
  pre-execution interruption path.

The gateway must not own:

- route meaning, approval policy, or construction of an effective route
  contract;
- runtime tool, hook, sandbox, grant, A2A, or guardrail evaluation;
- conversion of a campaign into a grant approval;
- capability widening based on environment alone;
- secret or prompt-injection policy;
- provider-native host enforcement;
- public socket or payload evolution in Phase 2C.

### Owner surface consumption

No new package export path or new named public package export is required.
Both findings place their additions on already-allowed surfaces:

- Conversation: existing `instructionRoutingUseCases(...)` composition factory
  and conversation inbound types.
- Agent Runtime: existing `runtimeExecutionPreparationUseCases()` bundle,
  `PrepareRuntimeExecution`, and runtime inbound input/result types.

However, current surfaces are insufficient. Phase 2C requires these additive
owner changes exactly as proposed by the owner findings:

1. Conversation composition accepts an optional route-governance posture and
   exposes the owner-composed governed route operation/result.
2. Agent Runtime execution-preparation input accepts `runtimeAccess`, and its
   result exposes owner-computed posture, evaluations, effective tool policy,
   effective sandbox, and effective blocking guardrail.

These are additive public composition/inbound signature changes. They are not a
new export path and do not change the gateway socket contract, but they still
require explicit owner/public-contract acceptance before implementation.

### Why no internal alternative is ownership-correct

The reviewed internal alternatives are rejected:

| Alternative                                                     | Result                                                                                              |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Wrap current `routeInstructionRequest` inside the gateway       | Cannot obtain original/effective owner decisions and would require gateway recomputation.           |
| Call strict routing and patch its `routeContract`               | Reconstructs conversation-owned route meaning.                                                      |
| Import conversation policy internals by a deep path             | Violates package exports and module ownership.                                                      |
| Let Conversation read environment/campaign state                | Violates the configuration-resolution boundary and makes strict behavior ambient.                   |
| Wrap current `prepareRuntimeExecution` and patch policy/sandbox | Duplicates runtime ownership and can disagree with prepared hooks, grants, A2A evidence, and roots. |
| Resolve runtime posture before preparation                      | Cannot evaluate the prepared grant/hook/A2A evidence needed by the owner contract.                  |
| Import runtime policy/sandbox adapters directly                 | Explicitly forbidden by the boundary map.                                                           |
| Record a gateway-only shadow decision                           | Produces no owner-authoritative effective result and cannot safely drive execution.                 |

Therefore the additive existing-surface signatures are the smallest viable
contract. If additive public signatures are not accepted, Phase 2C and G2 must
stop; an internal workaround is not acceptable.

## proposed_gateway_configuration_shape

The smallest gateway-local adapter is an immutable startup parser with injected
environment and clock inputs. It must live in composition, not domain:

```ts
type GatewayGateMode = 'enforced' | 'development_open';
type GatewayGateEnvironment = 'local' | 'test' | 'production';

interface GatewayDevelopmentCampaign {
  readonly campaignId: string;
  readonly enforcementMode: 'development_open';
  readonly environment: 'local' | 'test';
  readonly activationScopes: readonly string[];
  readonly allowedModules: readonly string[];
  readonly allowedCapabilities: readonly string[];
  readonly deniedCapabilities: readonly string[];
  readonly allowedPathPrefixes: readonly string[];
  readonly externalActions: 'deny' | 'approval_required';
  readonly publicContractChanges: 'deny' | 'approval_required';
  readonly workerBudget: number;
  readonly retryBudget: number;
  readonly tokenOrCostBudget?: number;
  readonly owner: string;
  readonly reason: string;
  readonly expiresAt: string;
  readonly rollbackPath: string;
}

type ValidatedGatewayGateConfiguration =
  | {
      readonly requestedMode: 'enforced';
      readonly effectiveMode: 'enforced';
      readonly environment: GatewayGateEnvironment;
      readonly source: 'default' | 'explicit';
    }
  | {
      readonly requestedMode: 'development_open';
      readonly effectiveMode: 'development_open';
      readonly environment: 'local' | 'test';
      readonly source: 'explicit_campaign';
      readonly campaign: GatewayDevelopmentCampaign;
    };

interface GatewayGateConfigurationAdapter {
  resolve(): ValidatedGatewayGateConfiguration;
}
```

The minimal process inputs are:

- `COLLAB_GATE_ENFORCEMENT_MODE`
- `COLLAB_GATE_ENVIRONMENT`
- `COLLAB_GATE_DEVELOPMENT_CAMPAIGN`, a JSON serialization of the campaign
  envelope

The adapter constructor accepts `env: NodeJS.ProcessEnv` and
`now: () => Date`, following existing gateway composition/adaptor patterns and
making tests deterministic. It resolves once at startup. It must never log the
raw environment or the raw JSON value.

The active plan lists `shadow` and `warn`, but neither owner finding defines
their semantics. Phase 2C must reject them as unsupported startup values rather
than silently mapping them to either owner mode. Supporting them is a separate
owner-contract decision.

### Configuration validation

- Unset mode resolves to `enforced`.
- Explicit `enforced` resolves to `enforced`.
- Unknown, `shadow`, or `warn` mode fails startup for this contract version.
- `development_open` requires an explicit `COLLAB_GATE_ENVIRONMENT` equal to
  `local` or `test`.
- `development_open` with `production`, or with `NODE_ENV=production`, fails
  startup.
- `development_open` requires a complete, parseable campaign whose
  `enforcementMode` and `environment` match the process fields.
- Missing owner, reason, expiry, rollback path, activation scope, allowed
  module, allowed capability, allowed path prefix, or finite positive budgets
  fails startup.
- An already-expired campaign fails startup.
- Contradictory allowed/denied capability entries fail startup.
- A campaign that permits a public contract change or external action without
  `approval_required` remains incapable of authorizing it; `deny` is the
  default.
- Campaign JSON present while mode is unset or `enforced` fails startup. This
  prevents a stale latent campaign from becoming active due to a one-field
  configuration mistake.

## precedence_expiry_and_rollback

Precedence is an intersection, never a merge that widens:

```text
hard owner safety
  ∩ organization/team restriction
  ∩ project restriction
  ∩ validated process campaign
  ∩ workspace/session/scenario match
  ∩ request-specific grant
  = gateway posture input
```

- Any higher-precedence denial narrows the request posture to `enforced`.
- A request grant cannot activate `development_open` when the process campaign
  is absent, expired, or out of scope.
- Scope matching requires the named module, capability, activation scope, and
  normalized workspace path all to match.
- A request outside a valid campaign runs `enforced`; it is not widened and the
  internal record states the scope-miss reason.
- Malformed or internally contradictory startup configuration fails startup.
- Unknown request scope or an unresolvable workspace path is fail-closed.
- Owner hard-safety results always win even when the gateway supplied
  `development_open`.

Expiry is checked both at startup and immediately before each owner handoff.
Once the clock reaches `expiresAt`, all new work resolves to `enforced`.
Continuation under the expired campaign is rejected until a new campaign or
explicit renewal is installed. No in-memory grace period is allowed.

Rollback is configuration removal or explicit `enforced` followed by process
restart. The configuration is immutable for one process lifetime; no hot
reload is needed in Phase 2C. Rollback proof is the same focused scenario run
with campaign configuration removed, demonstrating byte-compatible public
socket events and strict owner outputs.

## effective_route_and_runtime_handoff

### Route handoff

The gateway passes the validated per-request posture to the owner-composed
governed route operation. It retains:

- `original`: the current strict route decision/result;
- `effective`: the complete owner-built effective route decision/result;
- owner rule/evaluation evidence;
- campaign reference and scope-match evidence.

`RoutedPromptRequest` and all route-control, context, execution-authority, and
workflow-expectation consumers must be constructed from the owner-returned
effective route contract. The gateway must not spread, merge, or patch fields
from original and effective contracts.

The strict original remains evidence only. Structured-router consultation must
also use the governed owner operation for the selected output; otherwise a
deterministic open decision can be silently replaced with an ungoverned strict
structured decision.

### Runtime handoff

The gateway passes:

- the owner-returned effective conversation route/tool/authority inputs;
- validated posture and campaign reference;
- normalized workspace, artifact, session, and temp roots;
- execution surface and provider identity;
- current prepared runtime request fields

to `PrepareRuntimeExecution`. Agent Runtime alone returns the effective runtime
tool policy, sandbox, evaluations, and blocking guardrail. The gateway uses
those returned effective fields unchanged for execution and pre-execution
settlement.

`PromptRunRuntimePreparationProjection` currently consumes
`preparation.blockingGuardrail`. Phase 2C must instead consume the owner-returned
effective blocking guardrail while retaining the original guardrail and
evaluations in the internal record. If both legacy and runtime-access
guardrails are temporarily present, the runtime owner must define their
relationship; the gateway may not choose the less restrictive one.

An absent, malformed, or internally inconsistent owner runtime-access result is
a pre-execution block, not a fallback to the gateway’s duplicated policy.

## internal_original_effective_projection

The projection is gateway-private:

```ts
interface PromptRunGateEvaluationRecord {
  readonly schemaVersion: 1;
  readonly requestRefId: string;
  readonly runId?: string;
  readonly evaluatedAt: string;
  readonly configuration: {
    readonly requestedMode: GatewayGateMode;
    readonly effectiveMode: GatewayGateMode;
    readonly campaignId?: string;
    readonly scopeStatus: 'matched' | 'missed' | 'expired' | 'not_configured';
    readonly reasons: readonly string[];
  };
  readonly conversation: {
    readonly original: unknown; // exact owner result type in implementation
    readonly effective: unknown; // exact owner result type in implementation
    readonly evaluations: readonly unknown[];
  };
  readonly runtime?: {
    readonly original: unknown;
    readonly effective: unknown;
    readonly evaluations: readonly unknown[];
  };
}
```

The implementation must use the exact owner types, not retain `unknown`. The
shape above shows ownership and cardinality only.

This record must use a new gateway-internal recorder/store port or remain in the
internal prompt-run preparation aggregate. It must not be emitted through
`emitRunTrace`, because current `RunRegistryService.emitRunTrace` is published
as `chat_trace_event`/`run_trace_event`; adding fields there would change a
public socket payload. It also must not be added to `RunStatusSnapshot`,
`runtime_inspection`, component descriptors, or existing reply envelopes in
Phase 2C.

The existing `PromptRunInterruptionProjection` may translate an owner-returned
effective block into its existing internal interruption item, without adding a
new socket event or payload field. Original/effective campaign evidence stays
in the private record until a separate public contract gate approves exposure.

## current_has_write_access_mapping

Current gateway behavior is not an authority-grade mapping:

- `PromptRunOpeningReadiness` passes `workspacePath` but omits
  `hasWriteAccess`.
- Structured route input also omits `hasWriteAccess`.
- Conversation currently defaults the missing value to
  `Boolean(workspacePath?.trim())`.
- `PromptRunRoutingContextProjection.from(...)` explicitly sets
  `hasWriteAccess: true` whenever a workspace path exists.
- Existing focused tests use or expect `true`; they do not prove authorization
  or filesystem write readiness.

A path’s presence is not proof of write authority. `fs.access(W_OK)` alone
would only prove host permissions and also is insufficient product
authorization. No current gateway port supplies the combined route/user
authorization and writable-root fact needed by the proposed owner contract.

The smallest correct addition is a gateway-local
`WorkspaceWriteAccessResolver` inbound-to-composition collaboration returning:

```ts
interface WorkspaceWriteAccessEvidence {
  readonly hasWriteAccess: boolean;
  readonly workspacePath?: string;
  readonly source: 'authorized_workspace_edit_boundary' | 'verified_read_only' | 'unavailable';
  readonly evidenceRefs: readonly string[];
}
```

It must derive authority from the existing workspace-edit access/approval
boundary plus a verified normalized workspace root. The default when evidence
is absent is `false`. Both deterministic opening and structured routing must
receive the same resolved value.

This is a compatibility-sensitive correction: strict runs with a workspace
path may route differently when the prior implicit `true` becomes explicit
`false`. Treating workspace presence as a legacy assumed approval would
preserve output but violate the owner contract. G2 must therefore defer until
the owner and gateway accept the explicit source and update the strict baseline
evidence.

## duplicated_tool_and_sandbox_drift

The gateway currently duplicates runtime-owned meaning in two places:

1. `domain/prompt-run/runtime/prompt-run-runtime-collaboration.ts` constructs a
   default tool policy, merges auth policy, opens web/browser, adds an approved
   root, and forces provider-native tools off.
2. `adapters/outbound/runtime/local-runtime-execution-environment.service.ts`
   constructs roots, mounts, blocked patterns, executables, limits, and
   provider-native settings.

The local environment also permits runtime-managed artifact/session/temp write
roots when workspace editing is disabled, while the runtime owner finding
distinguishes agent-write roots from runtime-managed mounts. That difference is
evidence of semantic drift, not a safe gateway alternative.

Phase 2C may keep the execution-environment service only as a source of raw host
facts and roots. It must stop treating either gateway copy as authoritative
policy once the runtime owner returns an effective policy/sandbox. Deleting or
rewriting the duplicates is not authorized by this review, but runtime
activation must stop if any execution path still consumes them instead of the
owner result.

## compatibility_and_public_impact

Accepted compatibility requirements:

- Unset configuration is strict and matches the current default owner results.
- No new package export path is introduced.
- No new named package export is required.
- Existing composition/inbound additions are additive and optional on input.
- The gateway package remains private.
- Existing CLI request/reply behavior and socket event labels/payloads remain
  unchanged.
- Existing route/runtime callers that omit posture continue strict.
- Rollback restores strict behavior by configuration removal and restart.

Public impact requiring acceptance:

- Conversation’s existing composition factory signature/result bundle is
  additive.
- Agent Runtime’s existing inbound execution-preparation input/result types are
  additive.

No gateway-local implementation can truthfully claim “zero public type impact.”
The acceptable statement is: no new export path, no new socket contract, and
additive changes on existing owner-approved public surfaces.

## accepted_behaviors

- Strict default with no environment flag.
- Startup rejection for unknown or production-open configuration.
- Request-level narrowing to strict for scope miss or expiry.
- Complete owner-created effective route handoff.
- Complete runtime-owner effective policy/sandbox/guardrail handoff.
- Internal-only original/effective record with campaign provenance.
- Conservative false write access when authority evidence is unavailable.
- Existing interruption kind used for an effective runtime block.
- Rollback by config removal/restart.

## rejected_behaviors

- Gateway patching a strict route contract.
- Gateway computing an effective runtime tool policy or sandbox.
- Deep imports of owner internals.
- Environment reads in a domain module.
- `shadow`/`warn` guessed by the gateway.
- Workspace-path presence treated as write authority.
- Synthetic campaign evidence represented as an approved runtime grant.
- Development-open widening of path/shell, secret-result, provider-native
  tools, or execution-time grants while their owner/host enforcement gaps
  remain.
- Emitting campaign/original/effective fields through current socket traces.
- Falling back to duplicated gateway policy when owner output is absent.

## smallest_implementation_file_set

No implementation is authorized here. If G2 prerequisites are accepted, the
smallest gateway-owned set is:

New source files:

- `apps/components/generic-sub-domain/chat-gateway/composition/gate-enforcement-configuration.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/gate-enforcement.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/prompt-run-gate-evaluation-recorder.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workspace/workspace-write-access-resolver.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/memory/in-memory-prompt-run-gate-evaluation-recorder.service.ts`

Existing source files to modify:

- `apps/components/generic-sub-domain/chat-gateway/composition/chat-gateway.tokens.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/conversation-module.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/conversation.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/runtime-collaboration.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/runtime.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/chat-conversation-use-case-ports.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/chat-runtime-use-case-ports.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-routing-material-readiness.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/routing/structured/structured-prompt-routing.ts`
- `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-routing-context.ts`
- `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/route/routed-prompt-request.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-execution-preparation-request.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-manifest-preparation.ts`

The concrete workspace-write adapter is intentionally not named in the file
set: the repository currently lacks an authority-grade source. Choosing or
creating that source is an unresolved decision and a stop condition.

Focused test files:

- `apps/components/generic-sub-domain/chat-gateway/composition/gate-enforcement-configuration.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/prompt-run.providers.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-structured-route-readiness.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/routing/structured/structured-prompt-routing.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-routing-context.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-execution-preparation-request.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-manifest-preparation-recording.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/runtime/prompt-run-runtime-preparation-projection.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/socket/chat-prompt-client-publisher.service.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/chat.gateway.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-socket-evidence-runner.test.ts`

This list deliberately excludes root configuration, public socket DTO changes,
neutral shared packages, and owner source files.

## source_managed_validation

Configuration table tests must cover:

| Case                                        | Expected                                       |
| ------------------------------------------- | ---------------------------------------------- |
| Mode unset, no campaign                     | `enforced`, source `default`                   |
| Explicit `enforced`                         | `enforced`                                     |
| Unknown, `shadow`, or `warn`                | startup failure                                |
| Open without environment/campaign           | startup failure                                |
| Open in production or production `NODE_ENV` | startup failure                                |
| Open with malformed/missing/stale campaign  | startup failure                                |
| Open local/test with valid bounded campaign | accepted                                       |
| Capability/module/path/scope miss           | request posture `enforced`                     |
| Expiry after startup                        | next request `enforced`; continuation rejected |
| Remove config and restart                   | strict baseline restored                       |

Owner handoff tests must prove:

- the exact validated posture reaches the conversation factory;
- original and effective owner results are retained without gateway merging;
- effective route contract alone drives route control and authority;
- structured and deterministic routing use identical posture/write evidence;
- exact runtime roots and effective route inputs reach Agent Runtime;
- exact owner-returned effective tool policy/sandbox drive execution;
- effective runtime guardrail interrupts before execution;
- absent/malformed owner runtime access fails closed;
- campaign evidence is never presented as a grant approval.

Projection and compatibility tests must prove:

- the private record contains configuration, original, effective, evaluations,
  campaign id, expiry, reason, and scope status;
- default CLI and WebSocket fixtures remain strict;
- `chat_trace_event`, `run_trace_event`, status, inspection, component, and
  reply payload snapshots have no new gate fields;
- a development-open internal run and its rolled-back strict rerun preserve the
  same public socket schema.

When implementation is authorized, run:

```sh
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm run fitness
```

## unresolved_decisions

1. Explicit acceptance of the Conversation additive composition signature.
2. Explicit acceptance of the Agent Runtime additive inbound input/result.
3. Owner semantics for plan-listed `shadow` and `warn`.
4. An authority-grade source for `WorkspaceWriteAccessEvidence`.
5. Whether strict-baseline routing changes caused by replacing implicit
   path-based `true` with explicit evidence are accepted.
6. The private recorder’s retention/redaction policy; raw prompts, secrets, and
   environment values must not be stored.
7. Runtime owner closure of path/shell enforcement, secret-result handling,
   provider-native host enforcement, and execution-time grant approval.
8. Conversation-to-runtime authority-ceiling and provenance mapping when both
   owner results are present.

## stop_conditions

Stop G2 or any Phase 2C implementation if:

- either additive owner signature is not accepted;
- a new neutral/shared gate-contract package is proposed;
- the gateway must deep-import or recompute owner policy;
- the gateway cannot receive a complete owner-built effective route;
- the runtime result does not include a complete effective policy, sandbox, and
  blocking result;
- `hasWriteAccess` remains inferred only from workspace-path presence;
- development-open attempts to enable path/shell execution before command,
  working-directory, path-boundary, and host enforcement exist;
- a secret-result finding can be downgraded or returned to the model;
- provider-native tools can be enabled without provider/host enforcement;
- a prepared grant can execute without an execution-time approval authority;
- campaign evidence is used as a substitute for grant approval;
- original/effective evidence would require a socket payload change;
- rollback cannot be demonstrated by config removal and restart;
- production, expired, unscoped, unknown, or malformed configuration can become
  open;
- any execution path still consumes the duplicated gateway tool/sandbox result
  as authority instead of the runtime owner result.

## g2_recommendation

**DEFER G2.**

The ownership-preserving design is viable and needs no new package export path
or public socket/payload change. It does require two additive existing-surface
owner signatures, and no internal alternative avoids those signatures without
violating ownership. G2 must remain deferred until those signatures are
accepted, write-access evidence has a real source, original/effective evidence
is kept private without socket drift, rollback is proven, and the runtime
path/shell, secret-result, provider-native host-enforcement, and grant-approval
gaps are closed.

## no_product_edits

This review materialized only this finding packet. It did not modify product
source, the selected plan, public contracts, root configuration, or any other
packet.
