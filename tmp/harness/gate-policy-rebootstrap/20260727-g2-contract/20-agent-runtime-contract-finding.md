# Agent Runtime Contract Finding — Gate Policy Rebootstrap Phase 2B

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_47d959cf-6885-4dbb-98d3-9ba9405cab01`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_4cbfaf84a1aa` / `ctx_c2cc03b2fe13`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- started_at: the dispatch did not provide a wall-clock timestamp
- completed_at: `2026-07-27T12:15:39+09:00`
- files_written:
  - `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/20-agent-runtime-contract-finding.md`
- provenance_check: live Orca runtime was confirmed with the active task and
  dispatch identifiers; review and validation ran in the selected worktree at
  the baseline commit
- authorization: review-only; no product, plan, public contract, root
  configuration, or other packet change was authorized

## evidence_reviewed

### authority, architecture, and prior findings

- `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/00-shared-evidence.md`
- `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
  (target state, Phase 2, Phase 2B, G2, and G3)
- `AGENTS.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- `config/project-structure/module-boundary-map.mjs`
- `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/20-runtime-owner-finding.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/30-gateway-readiness-finding.md`

### owner source

- Tool policy and hooks:
  - `apps/components/core-domain/agent-runtime/domain/runtime-session/chat-runtime-policy.ts`
  - `apps/components/core-domain/agent-runtime/domain/tooling/runtime-agent-tool-policy.ts`
  - `apps/components/core-domain/agent-runtime/domain/tooling/tool-guard-policy.ts`
  - `apps/components/core-domain/agent-runtime/application/tool-runtime/{tool-policy.ts,tool-planner.ts}`
  - `apps/components/core-domain/agent-runtime/application/runtime-policy-hooks.ts`
- Sandbox and hosts:
  - `apps/components/core-domain/agent-runtime/domain/tooling/runtime-filesystem-sandbox.ts`
  - `apps/components/core-domain/agent-runtime/application/runtime-filesystem-sandbox.ts`
  - `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/{local-ai-context.ts,local-tool-context.ts,cli-command-runner.ts,cli-workflow-ai-client.ts,openai-agents-workflow-ai-client.ts,openai-agents-runtime-driver.ts,strands-agents-runtime-driver.ts}`
  - `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/cli/{claude-cli-model-adapter.ts,codex-cli-model-adapter.ts}`
  - `apps/components/core-domain/agent-runtime/adapters/outbound/framework/openai-agents/{agent-factory.ts,mcp-server-registry.ts}`
  - `apps/components/core-domain/agent-runtime/adapters/outbound/framework/strands/mcp-client-registry.ts`
- Grants and preparation:
  - `apps/components/core-domain/agent-runtime/domain/execution-configuration/{approval.ts,boundary.ts,configuration.ts,configuration-policies.ts,grant.ts,grant-preparation.ts}`
  - `apps/components/core-domain/agent-runtime/application/runtime-preparation-lifecycle.ts`
  - `apps/components/core-domain/agent-runtime/application/ports/inbound/prepare-runtime-execution.ts`
  - `apps/components/core-domain/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts`
  - `apps/components/core-domain/agent-runtime/composition/{runtime-execution-policy.ts,runtime-execution-preparation.ts,index.ts}`
- Bounded collaboration:
  - `apps/components/core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-lifecycle-policy.ts`
  - `apps/components/core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-execution-preflight-policy.ts`
  - focused A2A lifecycle, execution-boundary, scheduler, and preflight tests

### focused tests and gateway consumption evidence

- `apps/components/core-domain/agent-runtime/test/{chat-runtime-policy.test.ts,chat-runtime-context.test.ts,runtime-filesystem-sandbox.test.ts,execution-configuration.test.ts,tool-capability-set.test.ts,prepare-runtime-execution-materials.test.ts}`
- `apps/components/generic-sub-domain/chat-gateway/composition/runtime-collaboration.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/{runtime-execution-preparation-request.ts,runtime-manifest-preparation.ts}`
- `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/runtime/prompt-run-runtime-preparation-projection.ts`

## accepted_findings

### decision

**Conditionally accept the Phase 2B owner contract, but accept no runtime
capability opening in the first implementation slice.**

The smallest coherent contract is an additive posture/evaluation envelope on
the existing `PrepareRuntimeExecution` input and result. It does not add a
second composition operation, does not export policy/sandbox helper functions,
and does not introduce another package subpath. The existing
`RuntimeExecutionPreparationUseCases` bundle remains:

```ts
interface RuntimeExecutionPreparationUseCases {
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
}
```

This is still a public composition-contract change because
`PrepareRuntimeExecution` is exported through `./inbound` and referenced by
the allowed `./composition` bundle. It therefore requires explicit
agent-runtime and gateway owner acceptance before implementation. G2 must not
interpret “no new export name” as “no public impact.”

### exact owner and non-owner boundaries

| Concern | Owner | Contract consequence |
| --- | --- | --- |
| Route meaning, explicit user write denial, route action authority, and route approval expectation | `conversation` | Agent runtime may consume an owner-produced authority ceiling or already-narrowed request, but may never infer that a missing denial is permission or upgrade an explicit denial. |
| Tool-policy normalization, runtime hook decisions, sandbox meaning, grant admission/approval exposure, runtime preparation clearance, A2A execution boundaries, and adapter enforcement | `agent-runtime` | The posture and every runtime evaluation are calculated here. Effective decisions cannot be recomputed by the gateway or harness. |
| Environment selection, campaign configuration, physical root discovery, provider/model credentials, and internal interruption/trace projection | `chat-gateway` | Gateway validates process configuration and maps it into the owner input; it passes effective policy, sandbox, evaluations, and effective block through unchanged. |
| Promotion evidence and next-action reporting | harness Python | It may report runtime evidence but cannot create runtime permission, synthetic grants, or effective runtime decisions. |

The contract must not expose `runtimeToolPolicyForChat`,
`runtimeFilesystemSandboxForChat`, hook dispatchers, grant internals, or deep
imports. The boundary map permits only the existing
`RuntimeExecutionPreparationUseCases` and
`runtimeExecutionPreparationUseCases` names on the composition surface and
explicitly forbids the two convenience helpers.

### exact proposed shape

The owner-facing input is a discriminated, validated value. Absence means
strict `enforced`; it never means “use a process default.” Only the gateway
composition layer may read environment variables.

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
  // Existing fields remain unchanged.
  readonly runtimeAccess?: RuntimeAccessPreparationInput;
}
```

`workspacePath` and `runtimeAccess.workspaceRoot`, when both present, must
normalize to the same root. A mismatch is a hard block, not a precedence rule.
An absent `runtimeAccess` resolves the current tool policy and current sandbox
with enforced semantics; it does not activate any new tool or write surface.

The normalized evaluation shape deliberately follows the plan's decision
vocabulary. Raw hook decisions such as `modify` remain in the existing
`guardrails`; a sanitized result normalizes to `evaluatedDecision: 'allow'`
while its original modify action and labels remain intact.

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

type RuntimeEvaluatedDecision =
  | 'allow'
  | 'warn'
  | 'require_approval'
  | 'block';

type RuntimeEffectiveDecision =
  | 'allow'
  | 'allow_with_warning'
  | 'require_approval'
  | 'block';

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
  // Existing fields, including guardrails and blockingGuardrail, remain.
  readonly runtimeAccess: RuntimeAccessPreparationSnapshot;
}
```

`wouldBlock` means the strict path would prevent immediate execution, so it is
`true` for original `require_approval` and `block`. Existing
`blockingGuardrail`, grant snapshots, hook results, trace labels, and
configuration approval state remain original/evaluated evidence.
`effectiveBlockingGuardrail` is derived only after owner evaluation and is the
block the gateway may use for execution settlement.

For `enforced`, normalized decisions are identical except that `warn` projects
as `allow_with_warning`. For a valid future `development_open`, only an
explicitly allowlisted `development_gate` may turn `require_approval` or
`block` into `allow_with_warning`, and that transition must include synthetic
approval evidence. A `hard_safety` decision is never downgraded.

The first bounded implementation must use an empty development-relaxation
allowlist. This makes the new contract useful immediately for strict-parity
tracing and safe for later capability-specific work without claiming that
current hosts are development-open ready.

### current evaluated sources and effective-decision point

| Current source | Original/evaluated evidence | Effective-decision location |
| --- | --- | --- |
| `RuntimeAgentToolPolicyResolution` and chat policy normalization | requested/resolved tool-policy values | Owner posture policy before sandbox and driver material are returned |
| `validateHandoffPackage` | existing hook result and `blockingGuardrail` | Owner result assembly; missing required handoff remains hard |
| `validateToolInput` | hook result, reason, and labels | Immediately before the applicable tool host; current path/shell absence prevents opening |
| `validateToolResult` | raw `modify` hook result and sanitized result | Immediately before result admission; modification is always applied before normalized evaluation |
| `RuntimeFilesystemSandboxPolicyResolver` and path decisions | roots, mounts, blocked patterns, symlink and size policy | Owner resolver first; every concrete host must also enforce the returned decision |
| grant preparation and configuration compatibility | grants, open approvals, boundary fit | Configuration compatibility must be evaluated immediately before every driver/tool activation, not only during material assembly |
| A2A lifecycle/boundary/preflight policies | existing report-only decisions and stop reasons | Immediately before any worker driver is selected or invoked |

### hard-safety classification

The following are `hard_safety` and must remain effective in all modes:

1. Conversation-owned explicit write/external-action denial and any upstream
   authority ceiling.
2. Read/write outside approved roots, sensitive blocked patterns, symlink
   denial, workspace-root mismatch, or unresolved path normalization.
3. Invalid URL/protocol and private-network fetch rejection.
4. Prompt-injection sanitization, result size limits, and secret-result
   handling.
5. Missing required handoff, unbounded worker/revision/retry/token/cost
   controls, repeated-fingerprint stops, disagreement stops, and A2A boundary
   conflicts.
6. Grant-kind boundary, selected-agent skill narrowing, and approval
   provenance.
7. Unauthenticated or real credential/provider/MCP activation, external
   messaging, deployment, payment, deletion, and irreversible actions.
8. Production `development_open`, unknown mode, invalid/stale policy version,
   missing/empty actor/reason/scope/root/rollback, expired activation, and
   lower-precedence widening.

### compatibility requirements

- Missing posture produces byte-for-byte-equivalent effective tool policy,
  sandbox semantics, hook behavior, grants, and pre-execution interruption.
- Existing `strict | guided | loosePersonal` values remain tool execution
  presets. They are not enforcement modes and are not renamed or overloaded.
- Existing hook ids, decisions, reasons, labels, grant kinds, approval
  snapshots, sandbox keys/mounts, and trace items remain unchanged.
- Existing `blockingGuardrail` remains original evidence. Strict mode sets
  `effectiveBlockingGuardrail` to the same value.
- Existing public socket event names and payloads remain unchanged. The
  evaluation is internal until a separate public-contract gate approves a
  projection.
- Gateway stops on the owner-provided effective block and does not reconstruct
  one from evaluated decisions.
- Synthetic approval never mutates a `Grant`, `Approval`, configuration
  snapshot, source status, descriptor pin, or upstream conversation decision.
- Unknown, malformed, expired, production, or rootless open activation fails
  closed rather than falling back to `enforced` silently.

### accepted behaviors

- Accept absent posture as current strict enforcement.
- Accept explicit `enforced` in local, test, or production.
- Accept a structurally valid local/test `development_open` posture for
  evaluation and audit while the initial relaxation allowlist is empty.
- Continue evaluating all validators in every mode.
- Preserve original decisions and emit effective decisions alongside them.
- Resolve filesystem policy in agent runtime from gateway-supplied physical
  roots; keep agent write roots distinct from runtime/session/temp writes.
- Keep public URL fetches that pass current validation compatible.
- Keep existing proposal-only workspace behavior compatible.
- Preserve A2A report-only permission and all worker/budget/boundary stops.

### rejected behaviors

- Reject any default or implicit `development_open`.
- Reject `loosePersonal` as a substitute for runtime posture.
- Reject gateway or harness recomputation of runtime decisions.
- Reject skipped validators, removed guardrails, or overwritten original
  decisions.
- Reject treating a prepared grant, approval requirement, prompt instruction,
  sandbox environment variable, or trace label as host enforcement.
- Reject treating `cwd` validation as command/path/shell validation.
- Reject provider-native file, patch, shell, or HTTP MCP opening based only on
  prompt guidance or passed environment metadata.
- Reject synthetic approval for real credentials, remote providers/MCP,
  external actions, irreversible actions, or grant-boundary conflicts.
- Reject A2A worker execution merely because a proposal is
  `*_ready_report_only`.

### public and composition impact

- No new package export path or top-level composition export name is required.
- `RuntimeExecutionPreparationUseCases` retains its single member.
- Adding `runtimeAccess` to `RuntimeExecutionPreparationInput` and
  `RuntimeExecutionPreparation` is an additive change to the public
  `./inbound` contract and therefore also changes the type of the existing
  composition member.
- The boundary-map allowlist does not need to grow if the new supporting types
  are exported from the existing `./inbound` path and are not re-exported as
  new `./composition` names.
- This impact requires an explicit owner decision gate before implementation.
  If owner acceptance is not available, G2 is `deferred`; deep imports or a
  gateway-owned copy are not fallbacks.

### smallest implementation file set

One bounded **strict-parity contract slice**, with no activation, should own
only these product files:

1. New
   `apps/components/core-domain/agent-runtime/domain/decision-gate/runtime-enforcement-posture.ts`
   for posture validation, rule strength, decision mapping, and immutable
   snapshots.
2. Existing
   `apps/components/core-domain/agent-runtime/domain/decision-gate/index.ts`
   to expose the domain behavior inside the owner module.
3. Existing
   `apps/components/core-domain/agent-runtime/application/ports/inbound/prepare-runtime-execution.ts`
   for the additive input/result contract.
4. Existing
   `apps/components/core-domain/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts`
   to assemble owner evaluations without changing raw evidence.
5. Existing
   `apps/components/core-domain/agent-runtime/application/runtime-preparation-lifecycle.ts`
   to consume configuration compatibility as a strict pre-execution result.
6. Existing
   `apps/components/core-domain/agent-runtime/composition/runtime-execution-preparation.ts`
   to wire the new owner policy behind the existing bundle.
7. Focused owner tests: one new posture policy test plus bounded updates to
   `prepare-runtime-execution-materials.test.ts`,
   `runtime-filesystem-sandbox.test.ts`, and
   `execution-configuration.test.ts`.

Do not include gateway mapping, environment variables, root configuration,
boundary-map edits, public socket changes, adapter opening, or A2A driver
activation in this first slice. Capability-specific host enforcement belongs
in later, separately owned slices after the stop conditions clear.

### concrete G2 validation matrix

| Case | Evaluated result | Effective result | Required assertion |
| --- | --- | --- | --- |
| Posture omitted | current decisions | identical current decisions | Exact strict parity; identical effective block |
| Explicit enforced/local | current decisions | identical | No synthetic approval |
| Explicit enforced/production | current decisions | identical | Allowed posture, strict behavior |
| Valid development-open/local with empty relaxation allowlist | current decisions | identical | Mode/audit evidence present; no capability opens |
| Valid development-open/test with empty relaxation allowlist | current decisions | identical | Same as local |
| Development-open/production | posture block | block | Fail closed before preparation/driver |
| Unknown or malformed mode | posture block | block | No fallback or partial preparation |
| Missing actor/reason/scope/root/rollback | posture block | block | No synthetic approval |
| Expired activation | posture block | block | Clock-injected deterministic test |
| Workspace-root mismatch | sandbox block | block | Both normalized paths retained in reason/evidence |
| Read/write root escape | sandbox block | block | Cannot be downgraded |
| Sensitive path or symlink | sandbox block | block | Cannot be downgraded |
| Private/invalid fetch | hook block | block | Cannot be downgraded |
| Prompt injection result | raw modify | sanitized allow | Content removed in every mode |
| Secret-bearing result | unsupported today | block/stop | Capability opening veto until validator and tests exist |
| Shell/path tool input | unsupported today | block/stop | Capability opening veto until argument/path validation exists |
| Provider-native SDK tool | advisory only today | block/stop | Capability opening veto until host enforcement exists |
| Open grant approval | require approval | require approval | Compatibility check must stop every driver/tool |
| Grant boundary conflict | block | block | Cannot be synthesized or widened |
| Missing handoff | block | block | Existing hook evidence unchanged |
| A2A missing controls/cap/boundary | block | block | Report-only readiness never becomes execution permission |
| Candidate future development gate after host proof | block/require approval | allow with warning | Original evidence retained and synthetic approval recorded |

G2 passes only the strict-parity rows. The final row is a future acceptance
shape, not current implementation authorization.

## rejected_or_non_applicable_findings

- Rejected the Phase 0 suggestion of adding a separate
  `resolveRuntimeAccess` member to `RuntimeExecutionPreparationUseCases`.
  Pre-resolution cannot see prepared hook/grant/A2A evidence, while a second
  post-resolution call creates sequencing and mismatch risk. An additive
  envelope on the existing atomic preparation is smaller and keeps one owner
  decision point.
- Rejected exporting the existing runtime policy/sandbox helper functions;
  the boundary map explicitly forbids those composition exports.
- Rejected making `shadow` or `warn` part of this smallest owner contract.
  The selected Phase 2B scope requires strict default and later bounded
  development-open. Additional operational modes require their own semantics
  and tests rather than being accepted as aliases.
- Rejected any current `development_open` allowlist entry. Workspace edit,
  shell, provider-native tools, and approval-required grant continuation each
  have an unresolved enforcement or authority prerequisite.
- Non-applicable: Phase 2C gateway process configuration and projection,
  public socket changes, P1-P4 product implementation, external providers,
  remote MCP, real credentials, deploy, distributed A2A, CI, and root config.

## unresolved_decisions

1. Agent-runtime and gateway owners must explicitly accept the additive
   `./inbound` contract before code changes; G2 cannot infer acceptance from
   boundary-map compatibility.
2. Conversation Phase 2A must provide an owner-authored authority ceiling or
   equivalent provenance before any runtime posture may widen workspace
   authority. A narrowed tool policy alone cannot distinguish a default denial
   from explicit user denial.
3. The exact stable rule-id catalog and policy-version identifier need owner
   approval. Rule strength must be code-owned and allowlisted, never supplied
   as trusted gateway input.
4. The gateway clock/config parser and precedence rules are Phase 2C concerns,
   but the owner must defensively reject invalid/expired input too.
5. Runtime-managed artifact/session/temp writes need a separate host contract;
   they must not be added to agent `writeRoots`.
6. A future capability slice must decide whether a valid development-open
   downgrade maps a strict block to `allow` or `allow_with_warning`. This
   finding recommends `allow_with_warning`.
7. Secret detection needs a defined secret classifier/redaction policy that
   avoids leaking the detected value into labels, reasons, or traces.
8. Every concrete driver/tool entry point that can consume an approval-required
   grant must be enumerated before configuration compatibility can claim
   execution-time enforcement.

## validation_refs

### focused validation executed

```text
source "$HOME/.nvm/nvm.sh" && nvm use 22

node --version
v22.23.1

npm --version
10.9.8

npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/chat-runtime-policy.test.ts \
  test/chat-runtime-context.test.ts \
  test/runtime-filesystem-sandbox.test.ts \
  test/execution-configuration.test.ts \
  test/tool-capability-set.test.ts \
  test/prepare-runtime-execution-materials.test.ts

Result: 6 files passed, 170 tests passed.

npm --prefix apps/components/core-domain/agent-runtime run typecheck

Result: passed with no diagnostics.
```

The tests validate the current strict baseline, not the proposed contract.
No new source behavior exists in this review-only lane.

### source findings distinguished from environment limitations

- The supported Node 22/npm 10 toolchain and installed workspace dependencies
  were available, so focused tests and typecheck were reproducible in this
  lane. No dependency/bootstrap limitation prevented owner review.
- Missing path/shell validation, missing secret-result validation,
  advisory-only provider-native sandboxing, and non-consumed grant
  compatibility are current source/product capability gaps, not environment
  failures.
- No real provider, remote MCP, credential, network, CLI smoke, gateway E2E,
  full monorepo test, or fitness run was needed or authorized for this
  owner-contract review.

## stop_conditions

Stop G2 acceptance, implementation, or any capability activation if:

- the additive public/composition contract is not explicitly accepted;
- a gateway deep import or duplicated runtime evaluator is required;
- posture is absent but behavior differs from current strict execution;
- production, unknown, expired, malformed, unscoped, rootless, or
  rollback-less development-open can continue;
- a hard-safety result can be downgraded or a validator can be skipped;
- original hook, grant, route, sandbox, or A2A evidence is overwritten;
- explicit conversation denial can be widened without owner provenance;
- agent and runtime-managed write roots are conflated;
- shell/path execution is opened before command, argument, target path,
  redirection, executable, network, and result validation are host-enforced;
- secret-bearing tool results can reach context, traces, errors, or audit
  evidence before a tested secret policy exists;
- provider-native SDK/CLI/MCP tools are opened while enforcement is prompt- or
  environment-only;
- an approval-required grant can reach any driver/tool without the
  compatibility decision being consumed at that execution boundary;
- a synthetic development approval mutates or impersonates a real grant
  approval;
- A2A report-only readiness becomes worker execution permission or bypasses
  worker/revision/budget/fingerprint/boundary controls;
- real credentials, remote providers/MCP, external actions, deployment,
  payment, deletion, or irreversible actions are included;
- public socket payloads or package export paths must change without a separate
  public-contract gate.

### explicit current gap vetoes

| Gap | Current evidence | Required clearance before opening |
| --- | --- | --- |
| Path/shell input | `validateToolInput` allows every non-web/browser item; CLI runner checks executable and `cwd` only | Capability-aware command/argument/path/redirection/network validation at the actual host plus focused negative tests |
| Secret result | Hook description names secrets; implementation checks injection and size only | Secret detection/redaction before context and trace admission, with no secret value in evidence |
| Provider-native host enforcement | SDK drivers render instructions; stdio MCP receives environment metadata; HTTP MCP lacks equivalent host boundary | Per-provider tool registration/filtering and host-enforced path/network/result checks |
| Grant approval execution | Configuration builds open approvals; compatibility policy is tested but not called by production preparation/driver path | Compatibility consumed immediately before every grant-backed driver/tool call, with denial tests |

## residual_risk

- The proposed input/output addition is compile-time visible to all inbound and
  composition consumers even though no new export name is added.
- Current focused tests do not cover the proposed posture parser, expiry,
  rollback, rule strength, synthetic evidence, or strict/effective dual trace.
- Current sandbox snapshots can state `providerNativeTools: allowed` even when
  the concrete SDK host does not enforce those mounts.
- CLI adapters can observe provider tool events after they occur; observation
  is not prevention.
- HTTP MCP transports receive neither the stdio sandbox environment nor an
  equivalent path/network boundary.
- The gateway currently projects `blockingGuardrail`; moving it to the
  owner-provided effective block requires strict-parity gateway tests in Phase
  2C.
- No capability-specific relaxation is safe until its individual stop
  condition clears.

## no_product_edits

This review wrote only the assigned finding packet. It did not edit product
source, plan code, public contracts, root configuration, boundary maps, tests,
CI, deployment, or any other run packet.
