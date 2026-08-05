# Runtime Owner Finding — Gate Policy Rebootstrap Phase 0

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9`
- task_or_agent_ref:
  `task_d5fbef5f7277` / `ctx_e774224f817b`
- started_at: dispatch start was not timestamped in the injected task; first
  recorded environment check was `2026-07-27T11:57:30+09:00`
- completed_at: `2026-07-27T12:02:04+09:00`
- files_written:
  - `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/20-runtime-owner-finding.md`
- provenance_check: live Orca runtime confirmed; task and dispatch identifiers
  were supplied by the active dispatch; review was performed at
  `6e86d98054b9519833d67aa66eeb4f639274bfb1`

## evidence_reviewed

### scope inspected

- Run authority and packet contract:
  - `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/00-shared-evidence.md`
  - `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- Repository and module rules:
  - `AGENTS.md`
  - `docs/architecture/module-operating-model.md`
  - `docs/operations/agent-workflow.md`
  - `config/project-structure/module-boundary-map.mjs`
  - `apps/components/core-domain/agent-runtime/README.md`
  - `apps/components/core-domain/agent-runtime/package.json`
- Conversation owner context:
  - `apps/components/core-domain/conversation/domain/execution/agent-workflow-route-governance.domain-policy.ts`
  - `apps/components/core-domain/conversation/domain/execution/agent-workflow-route-contract.ts`
  - `apps/components/core-domain/conversation/test/agent-workflow-route-contract.test.ts`
- Agent-runtime owner sources:
  - `apps/components/core-domain/agent-runtime/domain/runtime-session/chat-runtime-policy.ts`
  - `apps/components/core-domain/agent-runtime/domain/tooling/runtime-agent-tool-policy.ts`
  - `apps/components/core-domain/agent-runtime/application/tool-runtime/tool-policy.ts`
  - `apps/components/core-domain/agent-runtime/application/tool-runtime/tool-planner.ts`
  - `apps/components/core-domain/agent-runtime/domain/tooling/tool-guard-policy.ts`
  - `apps/components/core-domain/agent-runtime/application/runtime-policy-hooks.ts`
  - `apps/components/core-domain/agent-runtime/domain/tooling/runtime-filesystem-sandbox.ts`
  - `apps/components/core-domain/agent-runtime/domain/execution-configuration/{grant.ts,grant-preparation.ts,boundary.ts,configuration.ts,configuration-policies.ts}`
  - `apps/components/core-domain/agent-runtime/application/runtime-preparation-lifecycle.ts`
  - `apps/components/core-domain/agent-runtime/composition/{runtime-execution-policy.ts,runtime-execution-preparation.ts,index.ts}`
- Runtime enforcement adapters:
  - `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/{local-tool-context.ts,local-ai-context.ts,cli-command-runner.ts,cli-workflow-ai-client.ts,openai-agents-workflow-ai-client.ts,openai-agents-runtime-driver.ts,strands-agents-runtime-driver.ts}`
  - `apps/components/core-domain/agent-runtime/adapters/outbound/framework/openai-agents/mcp-server-registry.ts`
- Focused runtime tests:
  - `apps/components/core-domain/agent-runtime/test/{chat-runtime-policy.test.ts,chat-runtime-context.test.ts,runtime-filesystem-sandbox.test.ts,execution-configuration.test.ts,tool-capability-set.test.ts}`
- Adjacent composition evidence used only to test owner boundaries:
  - `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/runtime/prompt-run-runtime-collaboration.ts`
  - `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/runtime/local-runtime-execution-environment.service.ts`
  - `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/runtime/prompt-run-runtime-preparation-projection.ts`
  - `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/prepared/prompt-run-prepared-execution-flow.ts`

## accepted_findings

### current enforcement points

| Enforcement point                           | Current owner and behavior                                                                                                                                                                                                                                            | Current execution effect                                                                                                                                                                                                                                 | Exact references                                                                                                                                                                                                                                                                               |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Conversation route protections              | `conversation` evaluates explicit write denial, missing workspace/write access, agent configuration approval, and high-risk approval.                                                                                                                                 | It downgrades authority, can set `allowed=false`, and compiles route tool/approval/governance outcomes. Agent runtime must consume these meanings; it must not recreate them.                                                                            | `agent-workflow-route-governance.domain-policy.ts:31-41,107-153`; `agent-workflow-route-contract.ts:285-359,362-445,734-812`; `agent-workflow-route-contract.test.ts:120-191`                                                                                                                  |
| Runtime tool-policy defaults and resolution | `agent-runtime` has both the canonical tooling-domain resolver and a chat-specific resolver. The canonical resolver maps `strict`, `guided`, and `loosePersonal` to concrete tool permissions.                                                                        | `AgentToolPlanner` resolves policy before selecting web/browser tool recommendations. The chat-specific resolver adds the workspace root and forces provider-native tools off.                                                                           | `runtime-agent-tool-policy.ts:17-115`; `application/tool-runtime/tool-policy.ts:10-20`; `tool-planner.ts:45-83`; `chat-runtime-policy.ts:225-289`; `tool-capability-set.test.ts:265-301`; `chat-runtime-policy.test.ts:97-130`                                                                 |
| Before-subagent hook                        | `agent-runtime` dispatches `validateHandoffPackage` while runtime preparation is being assembled.                                                                                                                                                                     | A missing required handoff returns `allowed=false`; the blocking guardrail feeds the runtime gate and becomes a gateway pre-execution interruption.                                                                                                      | `runtime-policy-hooks.ts:65-98,154-177,198-238`; `prepare-runtime-execution-use-case.ts:573-610`; `runtime-preparation-lifecycle.ts:263-321`; `chat-runtime-context.test.ts:1521-1542`; `prompt-run-runtime-preparation-projection.ts:90-101`; `prompt-run-prepared-execution-flow.ts:138-168` |
| Before-tool-use hook                        | `agent-runtime` runs `validateToolInput` for locally planned web/browser fetches.                                                                                                                                                                                     | Invalid protocols, invalid URLs, and private-network hosts block local fetch execution and produce a skipped tool result.                                                                                                                                | `runtime-policy-hooks.ts:179-187,241-282`; `tool-guard-policy.ts:119-150,180-199`; `local-tool-context.ts:151-179,194-209`; `chat-runtime-context.test.ts:1659-1691,1719-1765`                                                                                                                 |
| After-tool-result hook                      | `agent-runtime` runs `validateToolResult` before locally fetched content enters model context.                                                                                                                                                                        | Prompt-injection markers remove content; oversized content is truncated.                                                                                                                                                                                 | `runtime-policy-hooks.ts:189-196,284-312`; `tool-guard-policy.ts:152-168,201-245`; `local-tool-context.ts:168-179,208`; `chat-runtime-context.test.ts:1693-1717`                                                                                                                               |
| Filesystem sandbox resolution               | `agent-runtime` resolves approved read roots, workspace-only agent write roots, sensitive blocked patterns, symlink policy, size limits, executable allowlist, and mount metadata.                                                                                    | `decideRead` and `decideWrite` block root escape or blocked patterns. Direct agent write roots exist only when workspace edit is `allowed`.                                                                                                              | `runtime-filesystem-sandbox.ts:302-392,458-564`; `runtime-filesystem-sandbox.test.ts:18-177,233-271`                                                                                                                                                                                           |
| CLI host checks                             | `agent-runtime`'s CLI runner checks executable name and the command working directory against the sandbox before spawning. Local attachment reads also consult sandbox decisions and reject symlinks.                                                                 | Executable and `cwd` violations throw before spawn; disallowed file reads are not loaded.                                                                                                                                                                | `cli-command-runner.ts:119-149`; `local-ai-context.ts:28-97,99-130`; `runtime-filesystem-sandbox.test.ts:77-149`                                                                                                                                                                               |
| SDK/MCP sandbox projection                  | Agent-runtime adapters render sandbox instructions into model prompts and pass sandbox metadata into stdio MCP environments.                                                                                                                                          | This is advisory for SDK model behavior and cooperative for MCP servers; it is not an OS-level filesystem/network sandbox. HTTP MCP receives neither the stdio environment nor a host path boundary.                                                     | `openai-agents-workflow-ai-client.ts:92-130`; `openai-agents-runtime-driver.ts:54-65`; `strands-agents-runtime-driver.ts:58-69`; `mcp-server-registry.ts:31-88`                                                                                                                                |
| Grant-source admission                      | `agent-runtime` converts tool, skill, MCP, assistant-hook, and runtime-policy-hook loads into grants. It rejects statuses `blocked`, `blocked_by_policy`, and `failed`, narrows skills to selected-agent refs, and preserves approval requirements.                   | Rejected grant kinds throw during configuration construction; open approvals remain visible in configuration material.                                                                                                                                   | `grant-preparation.ts:9-98,105-195,212-313`; `grant.ts:44-117`; `boundary.ts:57-117`; `configuration.ts:313-503`; `execution-configuration.test.ts:23-95,250-413,623-860,941-1057`                                                                                                             |
| Grant execution boundary                    | Runtime preparation constructs configuration and grant/approval material, but passes only the configuration reference into the preparation plan. The default compatibility policy that rejects open approvals has no production caller in the inspected runtime path. | Boundary-invalid grants fail construction, but an open grant approval is presently preparation evidence, not a demonstrated driver stop. Runtime clearance is built from blocking guardrail and confidence, not from `Configuration.requiresApproval()`. | `runtime-preparation-lifecycle.ts:123-165,185-253,300-321`; `configuration-policies.ts:40-85`; repository search found `DefaultExecutionConfigurationCompatibilityPolicy` only in `execution-configuration.test.ts:594-621`                                                                    |
| Gateway stop point                          | Gateway stops execution only when the prepared result contains `preExecutionBlock`; that block is currently projected from runtime blocking guardrail or low-confidence policy.                                                                                       | It publishes an interruption instead of calling the prepared executor.                                                                                                                                                                                   | `prompt-run-runtime-preparation-projection.ts:60-109`; `prompt-run-prepared-execution-flow.ts:138-168`                                                                                                                                                                                         |

### owner and non-owner rules

Accepted owner split:

- `conversation` owns route meaning, action authority, explicit write denial,
  and whether a route semantically requires approval.
- `agent-runtime` owns tool-policy resolution, tool/hook execution decisions,
  filesystem sandbox semantics, grants, runtime approval exposure, runtime
  preparation clearance, and driver/tool enforcement.
- `chat-gateway` may select process configuration, authentication records,
  physical root paths, execution surface, and projection/publishing behavior.
  It may map those inputs into owner contracts, but it must not recompute route,
  sandbox, hook, or grant meaning.
- Harness Python remains report-only and must not decide runtime tool, sandbox,
  hook, grant, or driver behavior.

Current non-owner drift:

- Gateway reimplements provider aliases and tool-policy normalization in
  `prompt-run-runtime-collaboration.ts:54-131`, even though the same decisions
  exist in agent runtime at `chat-runtime-policy.ts:225-289` and
  `runtime-agent-tool-policy.ts:17-115`.
- Gateway reimplements the full sandbox shape in
  `local-runtime-execution-environment.service.ts:21-139`. Its `writeRoots`
  include artifact/session/temp roots even when workspace editing is not
  allowed (`:73-78`), whereas the agent-runtime owner resolver exposes agent
  write roots only for an allowed workspace (`runtime-filesystem-sandbox.ts:302-345`)
  and models session/temp as distinct runtime/ephemeral mounts (`:372-389`).
  This semantic difference is architecture and product-policy drift, not a
  harmless DTO copy.
- The module boundary map permits the existing
  `RuntimeExecutionPreparationUseCases` composition bundle but explicitly
  forbids exporting `runtimeToolPolicyForChat` and
  `runtimeFilesystemSandboxForChat` as convenience helpers
  (`module-boundary-map.mjs:38-86`). Phase 2 must therefore avoid a new
  grab-bag/deep-import surface.

### hard safety floor

The following must remain effectively enforced in every profile, including
`development_open`:

1. Explicit user write denial and conversation-owned route denial. Runtime may
   narrow authority but may not upgrade a conversation denial.
2. No filesystem read or agent write outside owner-resolved approved roots;
   sensitive patterns and symlink restrictions remain enforced.
3. Prompt-injection filtering and result size caps before tool output enters
   context.
4. Invalid URL/protocol and private-network fetch blocking unless a separate,
   explicit local-network capability with its own owner and scope is approved.
5. Required handoff material and bounded worker/revision/cost lifecycle
   controls; missing required handoff is not a development convenience gate.
6. Unknown/stale profile, production use of `development_open`, missing or
   expired campaign, and lower-precedence widening must fail closed.
7. Unauthenticated provider/MCP/tool access, real credentials, secret exposure,
   external messaging/deploy/payment/deletion, and irreversible actions cannot
   be synthetically approved.
8. Grant-kind boundaries and selected-agent skill narrowing remain enforced.
   An effective development decision must not mutate the original grant status
   or make an approval-required grant appear approval-free.

Two current safety-floor claims are not yet implemented strongly enough:

- The built-in hook description says tool input validates URL, path, and shell
  inputs (`runtime-policy-hooks.ts:99-107`), but
  `DefaultToolGuardPolicy.validateInput` allows every non-web/browser item
  without path or shell validation (`tool-guard-policy.ts:119-150,180-182`).
- The result hook description says it checks prompt injection, secrets, and
  size (`runtime-policy-hooks.ts:109-115`), but the implementation checks only
  injection and size (`tool-guard-policy.ts:152-168`). There is no focused
  secret-redaction test in the reviewed hook test block.

Those are source-level coverage gaps. They are not caused by the local package
bootstrap and must veto opening shell/provider-native execution in Phase 2.

### development-open candidates

Candidates are limited to a validated local/test campaign and must continue to
emit the original evaluated result:

- Permit workspace editing after conversation authority is effectively
  write-capable, only inside an approved workspace root, with a host-enforced
  edit adapter and a recorded synthetic development approval.
- Downgrade selected runtime approval/policy interruptions to effective allow
  or warn while preserving `evaluatedDecision`, rule id, reason,
  `wouldBlock=true`, actor, campaign, and scope.
- Permit bounded read-only shell inspection, then selected shell commands, only
  after argument/path/network validation and an executable/capability allowlist
  are enforced by the adapter. Current `cwd`-only CLI validation is not enough.
- Permit provider-native tools only after each SDK adapter enforces the same
  tool, root, secret, network, and result-hook decisions. Prompt instructions
  alone are not sufficient.
- Permit local fake or isolated MCP/tool grant continuation through an
  effective decision without rewriting source status. Real remote MCP,
  credential, or external action approval remains hard.

Already-open behavior such as public web/browser context is not evidence that
the broader runtime is ready for all-open execution.

### compatibility constraints

- Unset/default behavior must remain the current enforced behavior.
- Existing `WorkflowAIToolExecutionProfile` values
  (`strict|guided|loosePersonal`) are tool-policy presets, not gate enforcement
  modes. Do not overload or rename them to represent
  `development_open|shadow|warn|enforced`.
- Preserve existing policy values, grant kinds, built-in hook ids, sandbox
  environment keys, trace labels, configuration/grant snapshots, and strict
  pre-execution interruption behavior.
- Preserve existing route/socket payloads. Original/effective evidence must
  initially remain an internal runtime/gateway projection.
- Do not expose agent-runtime deep imports. The package keeps
  `./composition` as its collaboration surface and the current composition
  allowlist must remain satisfied.
- Additive changes to the exported `RuntimeExecutionPreparationUseCases` input,
  output, or type are still public composition-contract changes. They require
  explicit owner acceptance even if no new package subpath is introduced.
- The gateway's current duplicated behavior cannot be silently replaced until
  strict-mode parity covers tool policy, sandbox roots/mounts, attachment
  handling, hook interruptions, and grant projection.

### accepted Phase 1 recommendation

Accept Phase 1 support-lane evidence/enforcement decoupling, with these runtime
owner conditions:

- It remains Python report/intake behavior only.
- Default invocation and evidence states remain strict and unchanged.
- `development_open` may make a support promotion decision effectively
  available, but it must not claim that runtime tool, hook, sandbox, grant, or
  driver enforcement is open or safe.
- The report should distinguish `runtime_not_evaluated` from runtime allow and
  carry forward the Phase 2 stop conditions below.

Phase 1 can proceed despite the runtime gaps because it does not change product
runtime behavior. Phase 2 activation cannot proceed merely because Phase 1
reports an effective support-lane allow.

### smallest Phase 2 composition-facing contracts

Use the already allowed `RuntimeExecutionPreparationUseCases` bundle rather
than exporting `runtimeToolPolicyForChat`, sandbox helpers, hook dispatchers, or
grant internals.

The smallest owner-facing addition is one pre-execution resolver plus additive
evaluation material on the existing preparation result:

```ts
interface RuntimeExecutionPreparationUseCases {
  readonly resolveRuntimeAccess: ResolveRuntimeAccess;
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
}

interface ResolveRuntimeAccessInput {
  readonly posture: RuntimeEnforcementPosture; // validated value; no process.env
  readonly baseToolPolicy?: WorkflowAIToolPolicy;
  readonly workspaceRoot?: string;
  readonly artifactRoot?: string;
  readonly sessionRoot?: string;
  readonly tempRoot?: string;
  readonly surface?: RuntimeExecutionSurface | 'workflow_ai_client';
}

interface RuntimeAccessResolution {
  readonly effectiveToolPolicy: WorkflowAIToolPolicy;
  readonly sandbox: RuntimeFilesystemSandboxPolicy;
  readonly evaluations: readonly RuntimePolicyEvaluationSnapshot[];
}

interface RuntimePolicyEvaluationSnapshot {
  readonly ruleId: string;
  readonly target: 'tool' | 'hook' | 'sandbox' | 'grant' | 'handoff';
  readonly evaluatedDecision: 'allow' | 'warn' | 'require_approval' | 'block';
  readonly effectiveDecision: 'allow' | 'allow_with_warning' | 'require_approval' | 'block';
  readonly wouldBlock: boolean;
  readonly hardSafety: boolean;
  readonly reason?: string;
}
```

`PrepareRuntimeExecution` should accept the validated posture (or an opaque
posture ref) and return additive `policyEvaluations` plus an
`effectivePreExecutionBlock`. Existing `blockingGuardrail`, grant snapshots,
and strict-mode interruption fields remain the evaluated/original evidence.
The gateway maps process config and physical roots into `resolveRuntimeAccess`,
passes the returned policy/sandbox through unchanged, stops on the effective
block, and projects both decisions internally.

This is a recommendation, not Phase 2 authorization. The exact exported type
change remains an unresolved public-composition decision for the owner.

## rejected_or_non_applicable_findings

- Rejected: remove or skip validators in `development_open`. Hooks and sandbox
  must still evaluate every applicable action.
- Rejected: treat `loosePersonal` as `development_open`. It is an existing
  tool preset and currently enables provider-native tools without gate
  provenance.
- Rejected: let gateway own runtime tool or sandbox meaning because it already
  has local copies. The copies are current drift to retire behind an
  owner-owned resolver.
- Rejected: let harness Python produce runtime permissions or synthetic runtime
  grants.
- Rejected: interpret a prepared grant or open support gate as executable
  runtime authority.
- Non-applicable: P1-P4 feature implementation. All remain `not_selected` in
  this Phase 0 lane.
- Non-applicable: public socket/payload changes, external provider activation,
  distributed A2A, deploy, root config, CI, or governance hardening.

## unresolved_decisions

1. Whether the additive changes to
   `RuntimeExecutionPreparationUseCases` are accepted as the Phase 2 public
   composition contract. Boundary uncertainty vetoes implementation until the
   agent-runtime and gateway owners accept it.
2. Which rules are explicitly marked `hardSafety=true`. The minimum list in
   this packet is accepted; any reduction requires a security/owner decision.
3. Whether local/private network access will ever be a separate campaign
   capability. It must not be opened implicitly by the generic web-fetch mode.
4. How SDK provider-native tools will be host-enforced. Current prompts and MCP
   environment metadata are insufficient proof.
5. How configuration/grant approval compatibility becomes an actual
   pre-driver stop. The existing compatibility policy is not wired into the
   inspected preparation clearance.
6. Whether gateway runtime-managed artifact/session/temp writes need a
   separate internal runtime-write contract rather than inclusion in agent
   `writeRoots`.

## validation_refs

### focused validation executed

```text
npm --prefix apps/components/core-domain/conversation run test -- \
  test/agent-workflow-route-contract.test.ts

Result: 1 file passed, 9 tests passed.

npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/chat-runtime-policy.test.ts \
  test/chat-runtime-context.test.ts \
  test/runtime-filesystem-sandbox.test.ts \
  test/execution-configuration.test.ts \
  test/tool-capability-set.test.ts

Result: 5 files passed, 148 tests passed.
```

### environment limitation versus product defect

- Shared evidence recorded missing root and Chat Gateway dependencies. During
  this lane, root `node_modules` appeared with timestamp
  `2026-07-27T11:53:19+09:00`; root `tsc` and `vitest` then became executable.
  The focused tests above could therefore run. This is an environment-state
  delta, not a product fix.
- Observed Node remains `v24.16.0` and npm `11.13.0`, while the repository
  requires Node `22.x` and npm `10.x`. Passing focused tests are qualified by
  that unsupported toolchain.
- Package-local agent-runtime `node_modules` remains absent, but the hoisted
  root workspace toolchain was sufficient for the focused commands; that fact
  alone is not a package defect.
- Gateway policy duplication, non-dispatchable declared hooks, missing
  path/shell and secret validation, advisory-only SDK sandboxing, and
  non-enforcing grant approvals are source/product capability gaps. They are
  not explained by dependency bootstrap.
- Full package tests, typecheck, Chat Gateway tests, E2E, and fitness were not
  run by this review-only lane.

## stop_conditions

Stop Phase 2 implementation or activation if any of the following is true:

- The composition-facing owner contract is not accepted.
- Gateway must deep-import agent-runtime internals or keep recomputing runtime
  decisions.
- `development_open` can activate in production, outside a bounded approved
  root, without expiry/rollback, or with unknown configuration.
- Any hard-safety evaluation is downgraded.
- Shell, provider-native tool, MCP, or workspace-write execution is opened
  before host-enforced path/argument/network/result checks exist.
- Original decisions, rule ids, reasons, approvals, or grant statuses would be
  overwritten instead of preserved as `wouldBlock` evidence.
- A real external action receives synthetic development approval.
- Grant approval exposure remains evidence-only while the system claims it is
  an execution gate.
- Unsupported Node/npm results are treated as release-grade proof.
- A reviewer finding or Phase 1 report is used to select P1-P4 product work.

## residual_risk

- Focused tests describe current expected behavior but do not cover secret
  redaction, shell/path validation, SDK host enforcement, grant approval
  consumption, production profile rejection, expiry, or rollback.
- Sandbox policy is presently stronger as data than as enforcement: CLI checks
  executable and `cwd`, while SDK adapters mainly transmit instructions.
- Two agent-runtime tool-policy resolvers plus gateway copies create drift risk
  before a posture layer is added.
- Gateway's current sandbox write-root semantics differ from the owner resolver
  and need explicit migration tests.
- The root dependency installation occurred concurrently with review, so the
  shared baseline is not immutable.
- No product, plan, public contract, runtime behavior, root config, CI, or
  governance file was edited by this lane.

## no_product_edits

This Phase 0 lane wrote only this assigned finding packet. It did not edit
product code, plan code, runtime behavior, public contracts, root
configuration, CI, deployment, or historical plan documents.
