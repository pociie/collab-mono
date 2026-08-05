# A3 Provider/Host Readiness Review

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_de054e822c43` / `ctx_2ecc35c2262d`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- completed_at: `2026-07-27T13:57:06+09:00`
- authorization: review-only A3 readiness analysis; no product, test, plan,
  prior report, public contract, Gateway, root configuration, dependency,
  lockfile, A1, A2, A4, or P1-P4 edit was authorized
- file_written:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/40-a3-provider-host-readiness-report.md`
- selected_track: `Track A — Gate Rebootstrap Core`
- gate_state: `G2=defer`
- capability_state: `strict_only_empty_allowlist`; no capability activation,
  development-open exception, remote MCP enablement, or product feature
  selection
- worktree_note: this review inspected the current shared worktree, including
  the completed A2 diff. Existing unrelated changes were not edited.

## recommendation

**READY**, narrowly, for an owner-internal strict-only empty-allowlist A3
implementation slice.

The slice is ready only under these conservative meanings:

1. OpenAI Agents SDK and Strands SDK may continue ordinary model execution only
   with explicit empty tool/MCP construction and an exact supported SDK
   mechanism attestation.
2. Claude CLI `2.1.178` and Ollama CLI `0.31.1` may continue ordinary model
   execution only after an exact-version probe and only when every command path
   contains the installed version's explicit disable configuration.
3. Codex CLI `0.145.0` must be unavailable under A3 because no complete,
   testable zero-tool/zero-MCP disable mapping was found. A blocked Codex
   surface must not fall back to another surface.
4. Every MCP request is rejected before client/server construction in this
   empty-allowlist slice, including a nominally `enabled` projection. Missing,
   malformed, `blocked`, and `requires_approval` projections therefore make
   zero connections by construction.
5. Unknown, absent, unparsable, or changed provider/mechanism versions reject
   before a model-capable command, SDK agent construction, MCP transport
   construction, or MCP `connect`.

This recommendation does not pass G2. Any nonempty provider-tool or MCP
allowlist remains deferred on A1 host-input/network admission, later
approval/grant consumption through A4, provider-specific pre-context result
coverage, and a separately authorized slice.

## evidence_reviewed

### authority and prior decisions

- `AGENTS.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
  (Execution Scope Lock, Track A, Phase 2B, G2/G3)
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/00-shared-evidence.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/10-agent-runtime-hard-safety-finding.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/80-g2-safety-fan-in-report.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/22-a2-sdk-compatibility-correction-report.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/92-a2-final-revalidation-report.md`

### current owner boundaries

- CLI construction/execution:
  - `adapters/outbound/model-execution/cli/cli-model-adapter.ts`
  - `adapters/outbound/model-execution/cli/{claude-cli-model-adapter.ts,codex-cli-model-adapter.ts,ollama-cli-model-adapter.ts}`
  - `adapters/outbound/model-execution/cli-workflow-ai-client.ts:105-210`
  - `adapters/outbound/model-execution/cli-command-runner.ts`
  - `adapters/outbound/model-execution/workflow-ai-client-factory.ts:41-92`
- unified SDK construction:
  - `adapters/outbound/model-execution/openai-agents-runtime-driver.ts:190-225`
  - `adapters/outbound/model-execution/strands-agents-runtime-driver.ts:170-210`
  - `adapters/outbound/model-execution/openai-agents-workflow-ai-client.ts:76-96`
  - `adapters/outbound/model-execution/agent-runtime-driver-factory.ts:144-240,256-302`
- legacy framework registration:
  - `adapters/outbound/framework/openai-agents/{agent-factory.ts,compile-workflow.ts,mcp-server-registry.ts}`
  - `adapters/outbound/framework/strands/{agent-factory.ts,compile-workflow.ts,mcp-client-registry.ts}`
- projection, selection, and composition:
  - `application/runtime-tool-projection.ts`
  - `application/model-execution/agent-execution-selection.ts:31-98`
  - `domain/execution-configuration/runtime-execution-surface-selection.ts:56-119`
  - `composition/runtime-model-adapters.ts`
  - Chat Gateway
    `composition/runtime-adapter.providers.ts` and
    `adapters/outbound/model/server-ai-clients.ts`

## focused_baseline_commands

Authoritative commands used Node `v22.23.1` and npm `10.9.8`. An initial
non-authoritative preflight inherited Node `v24.16.0`/npm `11.13.0`; its
passing result was discarded and the focused suites were rerun under the
required toolchain.

| Command                                                                                                                                                                                                                                                              | Result                                                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `npm --prefix apps/components/core-domain/agent-runtime test -- --run test/agent-runtime-driver.test.ts test/cli-workflow-ai-client-dip.test.ts test/codex-cli-model-adapter.test.ts test/runtime-tool-projection.test.ts test/workflow-declaration-runners.test.ts` | PASS, 5 files / 60 tests                                                                              |
| `npm --prefix apps/components/core-domain/agent-runtime run typecheck`                                                                                                                                                                                               | PASS                                                                                                  |
| `npm --prefix apps/components/core-domain/agent-runtime test -- --run test/agent-execution-selection.test.ts`                                                                                                                                                        | PASS, 1 file / 4 tests                                                                                |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- --run application/use-cases/chat-prompt/runtime-text/runtime-text-response-generation.test.ts application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.test.ts`           | PASS, 2 files / 4 tests                                                                               |
| Node probe constructing installed OpenAI and Strands agents without `tools`/`mcpServers`                                                                                                                                                                             | PASS: OpenAI `tools=0`, `mcpServers=0`; Strands `_toolRegistry._tools.size=0`, `_mcpClients.length=0` |
| `claude --version`; focused `claude --help` flag scan; `claude -p --tools '' --safe-mode --strict-mcp-config --mcp-config '{}' --help`                                                                                                                               | PASS; version `2.1.178`; disable configuration parses                                                 |
| `codex --version`; focused `codex exec --help`/feature scan                                                                                                                                                                                                          | PASS as inventory; version `0.145.0`; no complete empty-tool switch found                             |
| `ollama --version`; focused `ollama run --help` scan; `ollama run --experimental=false --experimental-websearch=false --experimental-yolo=false --help`                                                                                                              | PASS; version `0.31.1`; explicit false configuration parses                                           |
| installed package version probe                                                                                                                                                                                                                                      | OpenAI Agents/Core `0.11.6`; Strands SDK `1.4.0`; MCP SDK `1.29.0`                                    |
| production caller `rg` for legacy workflow engines/registries                                                                                                                                                                                                        | No production caller or public/composition export found                                               |
| `git diff --check`                                                                                                                                                                                                                                                   | PASS                                                                                                  |
| lockfile/Agent Runtime package diff inventory                                                                                                                                                                                                                        | No lockfile or Agent Runtime package manifest drift                                                   |

These are baseline/readiness probes, not proof of the proposed enforcement,
which does not exist yet.

## provider_version_mechanism_matrix

| Boundary                              | Installed version                        | Current mechanism                                                                                                                                                                                                                                                                                                             | Readiness decision for empty allowlist                                                                                                                                                                                                                                                          |
| ------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude CLI                            | `2.1.178`                                | Stream construction adds `--tools default --permission-mode auto` only when provider-native tools are allowed (`claude-cli-model-adapter.ts:52-79`), but text/structured/repair use bare `claude -p` (`:39-49,85-95`). Absence of an enable flag is not an explicit deny and user MCP/customization state can remain visible. | **Supported only after correction.** Exact-version probe, then every text/structured/repair/stream invocation must include `--tools ""`, `--safe-mode`, `--strict-mcp-config`, and a strict empty MCP config. No `--add-dir` may be credited as tool authority. Drift or parse failure rejects. |
| Codex CLI                             | `0.145.0`                                | `codex exec [--json] --model ...` has no disable mapping (`codex-cli-model-adapter.ts:43-65`). Shell/MCP/web events are relabelled only after execution (`:81-109`). `--ignore-user-config` and sandbox controls do not prove that every provider-native tool is absent.                                                      | **Unsupported/fail closed.** Factory/client creation returns a stable internal `provider_host_mechanism_unavailable` decision and executes no Codex process. Do not maintain an incomplete denylist of current Codex features.                                                                  |
| Ollama CLI                            | `0.31.1`                                 | Agent loop and web search are enabled only by `--experimental` and `--experimental-websearch`; structured paths omit them (`ollama-cli-model-adapter.ts:34-67`). Installed CLI also exposes experimental yolo.                                                                                                                | **Supported only after correction.** Exact-version probe, then all text/structured/repair/stream paths carry explicit `--experimental=false`, `--experimental-websearch=false`, and `--experimental-yolo=false`. Unknown flags/version reject rather than omit.                                 |
| OpenAI Agents SDK unified driver      | `@openai/agents` and core `0.11.6`       | `new Agent(...)` currently omits tools/MCP (`openai-agents-runtime-driver.ts:203-208`); installed constructor defaults both arrays to empty. A separate workflow client also omits them (`openai-agents-workflow-ai-client.ts:83-89`).                                                                                        | **Supported after explicit construction.** Pass `tools: []` and `mcpServers: []` at both constructors; attest the exact SDK mechanism before construction; spies assert zero registration.                                                                                                      |
| Strands SDK unified driver            | `1.4.0`                                  | `new Agent(...)` omits tools (`strands-agents-runtime-driver.ts:183-196`); installed constructor produces an empty tool registry and MCP client list.                                                                                                                                                                         | **Supported after explicit construction.** Pass `tools: []`; attest exact SDK mechanism; inspect/spies assert zero tool and MCP registration before `stream`.                                                                                                                                   |
| OpenAI legacy MCP registry            | OpenAI Agents `0.11.6`, MCP SDK `1.29.0` | Explicit `blocked` rejects, but missing projection and `requires_approval` construct/connect; a present projection may install a static empty filter yet still connect (`mcp-server-registry.ts:31-85`).                                                                                                                      | **Must become unconditional zero-connect for v1.** A nonempty `mcpNames` input rejects before config lookup, filter creation, server/transport construction, DNS/network/process work, or `connect`, irrespective of projection status.                                                         |
| Strands legacy MCP registry           | Strands `1.4.0`, MCP SDK `1.29.0`        | A present non-enabled projection rejects, but absent projection connects; no per-tool filter exists (`mcp-client-registry.ts:30-59`).                                                                                                                                                                                         | **Must become unconditional zero-connect for v1.** Same pre-construction rejection for every named MCP. No remote or stdio client is created.                                                                                                                                                   |
| Legacy OpenAI/Strands agent factories | same SDK versions                        | Factories can accept resolved MCP servers/clients; current engines receive them from their registries.                                                                                                                                                                                                                        | No registration can be reached after the registries return only empty arrays. Focused constructor spies remain required. Any direct nonempty registration discovered during implementation is a stop condition, not a reason to widen scope.                                                    |

The package manifest uses wildcard dependency ranges, while the current lock
resolves the versions above. Therefore package-lock presence alone is not a
runtime attestation. The bounded implementation needs an internal
version/mechanism witness: SDK package metadata is read and matched before
agent construction; CLI versions are obtained by an injectable, fixed-shape
`--version` probe before any model-capable invocation. Only that bounded
introspection process may run on a cold cache. Missing executable, unexpected
stdout, extra output, timeout, unknown version, or reflection/package-metadata
failure denies. Tests must distinguish this non-capability probe from the
model command and prove zero model/tool/MCP host calls after denial.

If the implementation cannot isolate and admit the fixed-shape version probe
without treating a general CLI process as safe, it must stop and return to A1;
it must not replace attestation with an environment assertion from Gateway.

## current_caller_and_fallback_graph

```text
Chat Gateway runtime-adapter.providers
  -> Agent Runtime composition/runtime-model-adapters
     -> createWorkflowAIClientForModel
        -> apiKey/openai: OpenAIAgentsWorkflowAIClient
        -> cli|cloudSignin/anthropic: CliWorkflowAIClient(claude)
        -> cli|cloudSignin/openai: CliWorkflowAIClient(codex)
        -> cli|cloudSignin/ollama: CliWorkflowAIClient(ollama)
     -> createAgentRuntimeDriverForModel
        -> model resolution
        -> one RuntimeExecutionSurfaceSelection
        -> one registered surface builder
           -> local_cli -> workflow client above
           -> openai_agents_sdk -> OpenAIAgentsRuntimeDriver
           -> strands_agents_sdk -> StrandsAgentsRuntimeDriver
        -> A2 admitRuntimeDriverMaterial wrapper
```

`RuntimeExecutionSurfaceSelection` records fallback metadata:
`openai_agents_sdk -> local_cli` and
`strands_agents_sdk -> openai_agents_sdk -> local_cli`
(`runtime-execution-surface-selection.ts:115-119`). The production builder,
however, looks up exactly `selection.surface` and builds it once
(`agent-runtime-driver-factory.ts:218-229,282-302`). No production source
consumes `fallbackSurfaces`. A3 must preserve that behavior: readiness
rejection is returned to the caller and cannot trigger a fallback.

The older `createOpenAIWorkflowEngine` and
`createStrandsWorkflowEngine` paths call their respective MCP registries, but
the full source inventory found no production caller and no root, inbound,
runtime-orchestration, or composition export. They are dormant internal
boundaries, not evidence that MCP is safe. They remain in the enforcement set
because a future internal caller must not revive absent-projection connection.

## registration_and_connect_enforcement_inventory

- The irreversible CLI model edges are `NodeCliCommandRunner.run` and
  `.stream`, which call `spawn`. Current admission checks executable and cwd,
  not provider tool registration. A3 readiness must be consumed before those
  model commands are handed to the runner.
- Claude and Codex blocked-looking trace events occur after the provider
  process has acted. They are observation only and cannot satisfy A3.
- The unified OpenAI and Strands agents currently have no registered tools,
  but the absence is implicit constructor-default behavior. A3 makes the
  arrays explicit and version-attested.
- OpenAI MCP creates `MCPServerStdio` or
  `MCPServerStreamableHttp` and calls `connect`; Strands MCP creates a
  transport/client and calls `connect`. For the empty allowlist, the decision
  must precede all of those constructors, not merely `connect`.
- OpenAI's static empty tool filter does not make a connection acceptable.
  Network/process connection itself is a denied capability in v1.
- Runtime prompts, projection environment variables, trace status, and A2
  output admission are not registration authority.

## exact_internal_contract

The smallest composition-facing contract is **no new composition-facing
contract**. Keep the decision and mechanism evidence internal to Agent Runtime:

```ts
type ProviderHostKind =
  | 'claude_cli'
  | 'codex_cli'
  | 'ollama_cli'
  | 'openai_agents_sdk'
  | 'strands_agents_sdk'
  | 'openai_mcp'
  | 'strands_mcp';

type ProviderHostStrictDecision =
  | {
      readonly decision: 'ready';
      readonly policyVersion: 'provider-host-empty-v1';
      readonly provider: ProviderHostKind;
      readonly mechanismVersion: string;
      readonly nativeToolAllowlist: readonly [];
      readonly mcpAllowlist: readonly [];
    }
  | {
      readonly decision: 'reject';
      readonly policyVersion: 'provider-host-empty-v1';
      readonly provider: ProviderHostKind;
      readonly reason:
        | 'provider_host_mechanism_unavailable'
        | 'provider_host_version_missing'
        | 'provider_host_version_unknown'
        | 'provider_host_version_unreadable'
        | 'provider_host_projection_missing'
        | 'provider_host_projection_not_enabled'
        | 'provider_host_allowlist_nonempty'
        | 'provider_host_registration_unverifiable';
      readonly wouldBlock: true;
    };
```

The actual type may use domain value objects, but its meaning must remain:

- input is owner projection plus adapter-owned, exact-version mechanism
  evidence;
- `ready` always contains two compile-time and runtime empty allowlists;
- `reject` has stable value-free provider/version/reason evidence only;
- no command, prompt, Gateway environment, SDK event, or provider response can
  manufacture readiness;
- malformed or inconsistent decision/evidence rejects;
- there is no `development_open` branch and no approval-consuming branch;
- the decision is evaluated immediately before the relevant model
  command/agent/transport constructor and cannot be cached across an executable
  or package version change.

No field is added to an Agent Runtime public port, package export, Gateway
composition input, socket payload, root config, model-provider declaration, or
runtime projection. Gateway continues to request a surface and receives the
existing success/failure shape.

## reusable_A2_seam_and_A1_dependency

- A2 is reusable at the factory boundary:
  `createAgentRuntimeDriverForModel` wraps the selected driver with
  `admitRuntimeDriverMaterial` before returning it
  (`agent-runtime-driver-factory.ts:297-301`). The final A2 report proves
  value-free, fail-closed event/result admission and ordinary SDK stream
  compatibility.
- A3 must leave that wrapper in place and must not claim that it sanitizes
  provider-internal tool results before the provider sees them. Empty
  registration makes that unowned path unreachable rather than “covered.”
- The empty-deny slice does not require A1 to permit a provider-tool or MCP
  invocation because it permits none. Its only CLI host exception is the
  exact, read-only version probe followed by an explicitly tool-disabled model
  command.
- A1 remains a hard dependency before any future nonempty provider-native
  allowlist, MCP stdio command, MCP HTTP connection, redirect, path operand, or
  child/provider network capability. If implementing the version probe
  requires a general command/argument allowance rather than a closed exact
  shape, stop for A1.
- A4 remains a dependency before any `requires_approval` projection can become
  effective. In this slice that status always rejects and causes zero host
  construction.

## smallest_implementation_file_owner_set

All paths are under
`apps/components/core-domain/agent-runtime`. This is a proposal, not
authorization.

### product files

- new
  `application/model-execution/provider-host-enforcement.ts`
  — pure strict decision, empty-allowlist invariant, stable reason codes
- new
  `adapters/outbound/model-execution/provider-host-mechanism-attestation.ts`
  — injectable exact CLI/SDK version evidence; no public export
- `adapters/outbound/model-execution/cli/cli-model-adapter.ts`
  — internal explicit-disable/version-probe contract
- `adapters/outbound/model-execution/cli/claude-cli-model-adapter.ts`
- `adapters/outbound/model-execution/cli/codex-cli-model-adapter.ts`
- `adapters/outbound/model-execution/cli/ollama-cli-model-adapter.ts`
- `adapters/outbound/model-execution/cli-workflow-ai-client.ts`
  — consume readiness before text, structured, repair, and stream runner calls
- `adapters/outbound/model-execution/workflow-ai-client-factory.ts`
  — reject statically unsupported Codex without constructing an executable
  client
- `adapters/outbound/model-execution/agent-runtime-driver-factory.ts`
  — require ready SDK/CLI builder result; preserve the A2 wrapper and
  single-surface behavior
- `adapters/outbound/model-execution/openai-agents-runtime-driver.ts`
- `adapters/outbound/model-execution/openai-agents-workflow-ai-client.ts`
- `adapters/outbound/model-execution/strands-agents-runtime-driver.ts`
- `adapters/outbound/framework/openai-agents/mcp-server-registry.ts`
- `adapters/outbound/framework/strands/mcp-client-registry.ts`

Do not add an export. Do not touch the legacy agent factories unless focused
constructor spies reveal a direct non-registry nonempty registration path; if
they do, stop and return a scope-expansion inventory rather than adding files
opportunistically.

### focused tests

- new `test/provider-host-enforcement.test.ts`
- `test/cli-workflow-ai-client-dip.test.ts`
- `test/codex-cli-model-adapter.test.ts`
- new focused tests beside each legacy MCP registry, or one internal
  `test/provider-host-mcp-registration.test.ts`
- `test/agent-runtime-driver.test.ts`
- `test/agent-execution-selection.test.ts`
- `test/runtime-tool-projection.test.ts`

No Gateway test file needs modification. Existing focused Gateway tests are
validation consumers only.

## empty_allowlist_semantics

1. `nativeToolAllowlist=[]` and `mcpAllowlist=[]` are invariants, not defaults
   that a caller may override.
2. `providerNativeTools=allowed`, a nonempty MCP declaration, or a projected
   allowed-tool name cannot open a host in v1; it produces
   `provider_host_allowlist_nonempty`.
3. Missing projection is deny, not legacy compatibility.
4. `blocked` and `requires_approval` are deny. A nominally `enabled` MCP is also
   denied while the allowlist is empty.
5. No MCP config is resolved, no stdio/HTTP transport or SDK MCP object is
   constructed, and no connect/disconnect callback is registered for a denied
   request.
6. SDK agents are constructed with explicit empty arrays only.
7. Claude/Ollama commands are emitted only after exact mechanism attestation
   and include explicit deny flags on every generation mode.
8. Codex emits no command. Its current post-hoc event mapping remains
   irrelevant to authorization.
9. A rejected selected surface returns the existing internal creation failure;
   fallback metadata is not executed.
10. A2 admission remains around every returned driver, but no provider-native
    or MCP result path is claimed as enabled or safe.

## required_negative_tests_with_zero_host_calls

- Missing, malformed, `blocked`, `requires_approval`, and nominally `enabled`
  MCP projection with a named server: zero registry lookup side effect, zero
  server/transport/client constructor, zero DNS/process/network action, zero
  `connect`.
- Any nonempty provider-native tool or MCP allowlist: decision rejects before
  SDK agent or MCP construction.
- Codex CLI under strict policy: zero version probe and zero
  `runner.run`/`runner.stream`; no fallback builder call.
- Unknown/stale/unreadable Claude or Ollama version: only the injected
  fixed-shape version introspection may be observed; zero model command and
  zero tool/MCP host call.
- Unknown/stale/unreadable OpenAI/Strands package version: zero SDK Agent,
  Runner, model, MCP, or tool-registry construction.
- Claude command snapshots for text, structured, repair, and stream all carry
  the exact empty-tool/safe-mode/strict-empty-MCP flags and never carry
  `--tools default`.
- Ollama command snapshots for every path carry all three explicit false
  flags and never carry a bare experimental/yolo enable flag.
- OpenAI constructor spies receive `tools: []` and `mcpServers: []`; Strands
  constructor spies receive `tools: []`. The separate OpenAI workflow client
  is covered too.
- A malformed readiness object, mismatched provider, mismatched mechanism
  version, nonempty array hidden behind a getter/proxy, or reflection failure
  rejects without invoking an unsafe getter permissively and without host
  construction.
- Rejection evidence contains only stable provider/mechanism/reason codes; it
  contains no credentials, command stdin, MCP URL/header/env, projection
  payload, executable path, or tool arguments.
- A rejected selected surface never consumes `fallbackSurfaces`.
- A2 regression probes still show ordinary fully inspectable SDK model events
  and final output retain identity after explicit empty registration; secret,
  prompt-injection, size, malformed material, accessor/proxy, and cause-chain
  behavior remains as proved in report 92.

## accepted_and_rejected_behavior

### accepted

- Ordinary OpenAI/Strands model streaming on the exact installed supported SDK
  versions, with explicit empty tool/MCP arrays and the existing A2 material
  wrapper.
- Ordinary Claude/Ollama text, structured, repair, and stream generation on
  the exact supported CLI version after explicit tool/MCP disable flags.
- No-MCP workflow declarations and no-tool runtime projections.
- Existing surface selection, existing failure return shapes, existing
  strict-default semantics, and existing Gateway composition calls.
- Stable value-free readiness evidence for audit/tests.

### rejected

- Every Codex CLI request until a future exact complete disable mechanism is
  separately proved.
- All provider-native tools, provider shell/file/web/external actions, every
  MCP server/tool, and every remote MCP connection.
- Missing or advisory-only projection, prompt-only policy, post-hoc blocked
  trace, static empty tool filter after connection, and provider defaults that
  merely happen to be empty.
- Unknown/stale provider version, wildcard dependency assumption, failed
  reflection/probe, unexpected CLI version output, unavailable flag, or an
  SDK constructor whose empty-registration contract cannot be inspected.
- Fallback laundering, development-open override, approval inference,
  Gateway-computed readiness, and any public capability declaration.

## compatibility_risks

### high

- Codex local CLI becomes unavailable rather than being allowed to execute
  with unproved tools. This is an intentional hard-safety fail-closed change,
  but it affects ordinary OpenAI CLI callers.
- Claude `--safe-mode` disables user/project customizations, including hooks,
  plugins, skills, and MCP state. A caller depending on those undeclared
  facilities will no longer behave the same; preserving that behavior would
  contradict the empty-allowlist contract.

### medium

- Exact CLI version probing adds first-use latency and may fail in packaged
  environments with wrapper binaries or localized/custom version output.
- Explicit Ollama false flags are proved only for `0.31.1`; older or newer
  versions must reject until a mechanism fixture is reviewed.
- Legacy internal workflow engines with named MCPs will fail immediately.
  No current production caller was found, but dormant code can still have
  out-of-repository consumers if it is imported by path contrary to the
  package boundary.
- Wildcard manifest ranges increase future drift risk even though the current
  lock resolves exact SDK versions. This slice must not edit dependency files;
  runtime/contract attestation and CI tests provide the fail-closed boundary.

### low

- Explicit empty SDK arrays should preserve current ordinary output; installed
  constructor probes and A2 streaming tests support this, but a provider SDK
  could change constructor semantics in a future version. Exact-version
  rejection contains that risk.

## findings_by_severity

### blocker

- None for the bounded empty-deny slice, provided the exact version/mechanism
  attestation and zero-host tests are implemented as specified.

### high

- Current Codex execution is not preventively tool-disabled.
- Current OpenAI MCP missing/approval-required projections and current Strands
  MCP missing projections can reach `connect`.
- Current Claude text/structured/repair and tool-disabled stream paths rely on
  omission rather than an explicit version-pinned deny configuration.

### medium

- Unified SDK zero registration is currently implicit rather than an explicit
  owner decision.
- Current fallback metadata could be misread as executable behavior; it is not
  currently consumed and must remain non-executable after A3 rejection.
- Provider and SDK drift is not currently admitted at runtime.

### informational

- The two legacy framework engines have no in-repository production caller or
  supported public/composition export.
- A2 supplies the correct owner egress seam but does not and must not be used
  to overclaim provider-internal result safety.

## implementation_validation_commands

Run under Node `22` / npm `10` after a separately authorized patch:

```sh
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/provider-host-enforcement.test.ts \
  test/provider-host-mcp-registration.test.ts \
  test/cli-workflow-ai-client-dip.test.ts \
  test/codex-cli-model-adapter.test.ts \
  test/agent-runtime-driver.test.ts \
  test/agent-execution-selection.test.ts \
  test/runtime-tool-projection.test.ts
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run build
npm --prefix apps/components/core-domain/agent-runtime run lint -- --no-cache
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/runtime-text/runtime-text-response-generation.test.ts \
  application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm run fitness
git diff --check
```

Additionally audit the complete diff for:

- no package export, public type, Gateway, provider registration, MCP
  capability, grant, A1/A2/A4, P1-P4, root, package manifest, or lockfile
  change;
- no fallback execution;
- no secret/value-bearing readiness evidence;
- every SDK/CLI/MCP host constructor and invocation covered by a negative
  zero-host spy;
- installed-version mechanism fixtures matching the runtime probes.

## stop_conditions

Return **DEFER** without broadening the patch if any of the following occurs:

- exact Claude/Ollama disable flags cannot be proved before every invocation;
- SDK or CLI version cannot be attested without a general unadmitted host
  capability;
- Codex continuation is requested without a complete explicit disable
  contract;
- any MCP server/client/transport must connect to determine its tool list;
- an SDK registers a default tool/MCP despite explicit empty arrays;
- a direct legacy factory caller bypasses both MCP registries;
- rejection needs Gateway policy recomputation, a public/export/socket change,
  root configuration, dependency/lockfile edit, or environment meaning;
- fallback must execute to preserve compatibility;
- A2 must be claimed as provider-internal pre-context protection;
- a nonempty allowlist, development-open exception, remote MCP, approval
  consumption, capability activation, or P1-P4 behavior is requested.

## residual_risk_and_gate_state

The empty-deny slice can prove absence at the currently inventoried
registration/connect boundaries, not the perpetual behavior of third-party
providers. Exact version attestation, constructor/runner spies, default denial,
and rejection on reflection/probe failure contain but do not eliminate supply
chain and wrapper-binary risk.

A3 may proceed only as the strict owner-internal slice above. A1, A4, every
nonempty provider/MCP capability, and G2 remain **DEFERRED**.
