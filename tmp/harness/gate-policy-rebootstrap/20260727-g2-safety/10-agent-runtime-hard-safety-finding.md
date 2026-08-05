# Agent Runtime Hard-Safety Finding — G2 Track A Review

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_902be2fb-f491-418b-99af-962d7375325f`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_758a1a325d3d` / `ctx_630151afdb54`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- completed_at: `2026-07-27T12:36:27+09:00`
- files_written:
  - `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/10-agent-runtime-hard-safety-finding.md`
- authorization: review-only implementation packet generation; no product,
  plan, public contract, root configuration, other packet, or runtime activation
  was authorized
- selected_track: `Track A — Gate Rebootstrap Core`
- gate_state: `G2=defer`
- product_feature_state: `P1-P4=not_selected`
- track_b_state: `not_selected`; this review does not select, recommend, or
  authorize Track B
- worktree_note: focused checks ran against the current shared worktree. Product
  changes already present in that worktree were treated as pre-existing and
  were not edited by this lane.

## evidence_reviewed

### authority and architecture

- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/00-shared-evidence.md`
- `AGENTS.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- `config/project-structure/module-boundary-map.mjs:19-96,245-252`
- `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
  (Track A, Phase 2B, G2/G3, Slice Packet Contract)
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/00-shared-evidence.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/10-conversation-contract-finding.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/20-agent-runtime-contract-finding.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/30-gateway-contract-finding.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/80-g2-fan-in-report.md`

### Agent Runtime source and tests

- Input/result guards:
  - `domain/tooling/tool-guard-policy.ts:1-245`
  - `application/tool-runtime/tool-runtime.ts:1-43`
  - `application/tool-runtime/tool-guard.ts:1-29`
  - `application/runtime-policy-hooks.ts:89-135,179-215,241-312`
  - `adapters/outbound/model-execution/local-tool-context.ts:105-212`
  - `adapters/outbound/model-execution/browser-fetch.ts:49-114`
  - `test/chat-runtime-context.test.ts:1659-1745`
- Filesystem and local process host:
  - `domain/runtime-session/chat-runtime-policy.ts:8-18,225-233`
  - `application/runtime-filesystem-sandbox.ts`
  - `adapters/outbound/model-execution/cli-command-runner.ts:9-35,104-149,217-249`
  - `adapters/outbound/model-execution/cli/claude-cli-model-adapter.ts:35-79,105-205`
  - `adapters/outbound/model-execution/cli/codex-cli-model-adapter.ts:43-118,143-176`
  - `adapters/outbound/model-execution/cli/ollama-cli-model-adapter.ts:26-67,94-150`
  - `test/runtime-filesystem-sandbox.test.ts:15-195`
  - `test/codex-cli-model-adapter.test.ts:1-67`
- Provider and MCP hosts:
  - `application/runtime-tool-projection.ts:34-94,149-195,262-375,401-412`
  - `application/runtime-driver-session.ts:33-109,112-167`
  - `adapters/outbound/model-execution/agent-runtime-driver-factory.ts:39-110,141-237,253-299`
  - `adapters/outbound/model-execution/openai-agents-runtime-driver.ts:54-65,113-189,191-225`
  - `adapters/outbound/model-execution/strands-agents-runtime-driver.ts:58-69,151-227`
  - `adapters/outbound/framework/openai-agents/agent-factory.ts:13-25,47-74`
  - `adapters/outbound/framework/openai-agents/mcp-server-registry.ts:18-98`
  - `adapters/outbound/framework/strands/mcp-client-registry.ts:17-72`
  - `test/runtime-tool-projection.test.ts:25-101,347-441`
  - `test/agent-runtime-driver.test.ts:352-440,1059-1200`
- Grants and compatibility:
  - `domain/execution-configuration/grant-preparation.ts:100-195,284-333`
  - `domain/execution-configuration/configuration.ts:313-468`
  - `domain/execution-configuration/configuration-material.ts:18-50`
  - `domain/execution-configuration/configuration-policies.ts:5-86`
  - `application/runtime-preparation-lifecycle.ts:37-78,140-253`
  - `application/ports/inbound/prepare-runtime-execution.ts:58-122`
  - `application/use-cases/prepare-runtime-execution-use-case.ts:500-659`
  - `test/execution-configuration.test.ts:594-621`

### actual Chat Gateway host and admission path

- Composition:
  - `composition/runtime-collaboration.providers.ts:36-83`
  - `composition/runtime-adapter.providers.ts:40-74`
  - `adapters/outbound/model/server-ai-clients.ts:142-228`
- Preparation to invocation:
  - `application/use-cases/chat-prompt/runtime-manifest/runtime-manifest-preparation.ts:44-98`
  - `application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.ts:83-139`
  - `application/use-cases/chat-prompt/runtime-text/runtime-text-response-generation.ts:39-66`
  - `application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.ts:43-80`
- Observation and presentation:
  - `domain/prompt-run/runtime/prompt-run-runtime-stream-step.ts:11-52`
  - `domain/prompt-run/runtime/prompt-run-runtime-trace-projection.ts:51-125`
  - `adapters/inbound/cli/chat-prompt-cli-runner.ts:554-572`
  - `adapters/inbound/cli/terminal-chat-client.ts:73-121,147-183,208-220`
  - `adapters/inbound/cli/chat-prompt-cli-runner.test.ts:1120-1196`
  - `adapters/inbound/cli/terminal-chat-client.test.ts:4-91`
  - `application/use-cases/chat-prompt/runtime-text/runtime-text-response-generation.test.ts:48-176`
  - `application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.test.ts:42-137`
  - `application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts:13-108`

## accepted_findings

### decision

All four vetoes remain open. Current strict defaults are useful but are not
evidence that every actual host enforces them. G2 therefore remains deferred,
no runtime capability may be relaxed, and a capability whose veto is not
closed must remain explicitly denied.

The current production-shaped Chat Gateway chain is:

```text
Chat Gateway prepareRuntimeExecution.conduct(...)
  -> preparation result drops the constructed Configuration value
  -> gateway builds AgentRuntimeDriverExecutionInput
  -> gateway creates an Agent Runtime driver
  -> gateway calls driver.stream(...) directly
  -> gateway projects/yields trace and reply material
```

Exact edges are
`runtime-manifest-preparation.ts:61`,
`runtime-text-execution-context.ts:90-124`, and
`runtime-text-response-generation.ts:42-56`. There is no compatibility
decision between driver selection and `driver.stream(...)`.

### prevention versus observation inventory

<!-- prettier-ignore -->
| Veto and edge | Current mechanism | Classification | Finding |
| --- | --- | --- | --- |
| Initial `web.fetch`/`browser.fetch` target | `DefaultToolGuardPolicy.validateInput` parses HTTP(S) and blocks literal private hosts (`tool-guard-policy.ts:119-149,180-199`); `local-tool-context.ts:163-168,203-208` consumes the decision before calling the host | **prevention at host** for the initial URL only | Accepted baseline, but incomplete for redirects, DNS rebinding, subresource network requests, and post-connect address verification. |
| Curl redirect/network edge | Curl is invoked with `-L` (`local-tool-context.ts:116-134`) after validating only the original URL | **unprevented host behavior** | A public URL may redirect to a private or disallowed target without a second owner decision. |
| Browser redirect/subresource edge | Playwright calls `page.goto` and later records `page.url()` (`browser-fetch.ts:49-90`) | **unprevented host behavior** | Final redirects and subresource network requests are not checked at the browser host. |
| Local process spawn | `NodeCliCommandRunner` checks allowed executable and `cwd` (`cli-command-runner.ts:119-149,242-249`) and uses `spawn(executable, args)` without `shell: true` | **prevention at host**, limited to executable and cwd | Array-based spawn avoids implicit shell parsing, but args, stdin, env, path operands, redirection semantics of the child, and child-initiated network are not admitted. |
| Provider-issued CLI commands | Claude/Codex stream adapters translate provider events after the provider process ran (`claude-cli-model-adapter.ts:132-205`; `codex-cli-model-adapter.ts:81-109,164-169`) | **observation after execution** | A `blocked` status in a trace is not a prevented command. Codex specifically maps disabled shell policy to a blocked-looking event at `codex-cli-model-adapter.ts:86-95` but supplies no corresponding pre-invocation host denial at `47-55`. |
| Local fetched result before model context | Successful curl/browser results pass `runAfterToolResultHooks` before `withAgentToolResultContext` (`local-tool-context.ts:168-179,203-212`) | **pre-context prevention/modification** for prompt-injection content and size only | The result guard checks only `content` for injection and length (`tool-guard-policy.ts:152-167,201-240`); it does not inspect secrets, `summary`, or `error`. Curl failures at `local-tool-context.ts:180-190` bypass the result hook entirely. |
| Unified SDK result and trace stream | OpenAI and Strands yield tool-call detail and final output directly (`openai-agents-runtime-driver.ts:191-225`; `strands-agents-runtime-driver.ts:108-148,204-227`) | **unfiltered admission after provider execution** | No secret classifier runs before gateway trace, reply, or output admission. Provider-internal tool results can also reach provider context before Agent Runtime sees a stream event. |
| Gateway stream projection | Gateway appends reasoning, emits trace detail, streams deltas, and accepts final output (`unified-runtime-text-stream.ts:48-78`; `prompt-run-runtime-stream-step.ts:17-45`) | **observation/transport after execution** | Gateway is a consumer, not the safety owner. It cannot repair missing owner admission. |
| Gateway pretty CLI redaction | Pretty output drops command/detail-like keys (`terminal-chat-client.ts:92-121,170-220`) | **presentation-time redaction** | Useful output hygiene, not runtime prevention. JSON output intentionally remains unchanged (`terminal-chat-client.test.ts:72-91`), so it cannot count as secret-result safety. |
| Gateway evidence tool-attempt summary | Counts terminal events and statuses (`chat-prompt-cli-runner.ts:554-572`) and omits command text in the focused test | **post-hoc observation** | It reports what an adapter claimed. It does not prove that the host denied the action. |
| OpenAI/Strands unified SDK registration | Current unified drivers construct `Agent` without tool/MCP registrations (`openai-agents-runtime-driver.ts:145-150`; `strands-agents-runtime-driver.ts:183-196`) | **prevention by non-registration in the current gateway SDK path** | Safe current absence, but tool projection is still prompt/trace metadata. Any future registration needs an explicit owner-enforced filter before construction. |
| Claude/Ollama CLI registration flags | Claude adds default tools only when `providerNativeTools=allowed`; Ollama adds experimental flags only when allowed (`claude-cli-model-adapter.ts:57-75`; `ollama-cli-model-adapter.ts:34-53`) | **partial host configuration** | Absence of an enable flag is not a provider-version-independent denial contract. Claude passes `--disallowedTools Bash` only inside the tools-allowed branch. |
| Codex CLI provider-native tools | `codex exec` is launched without a provider-native disable mapping (`codex-cli-model-adapter.ts:47-55`) | **not prevented** | Later event relabeling cannot satisfy host enforcement. |
| OpenAI framework MCP registry | Blocks an explicitly blocked projection and applies an allow filter; absent projection permits connection (`mcp-server-registry.ts:31-85`) | **partial pre-registration prevention** | Stdio receives sandbox/projection environment and cwd; HTTP receives neither a filesystem host boundary nor address admission. Connection precedes any result guard. |
| Strands framework MCP registry | Rejects a present non-enabled projection, but absent projection permits connection (`mcp-client-registry.ts:30-59`) | **partial pre-registration prevention** | No per-tool static filter is applied, and HTTP receives no sandbox boundary. |
| Grant construction | Runtime loads become grants and open approvals (`grant-preparation.ts:288-331`); missing approvals are rejected by a pure compatibility policy (`configuration-policies.ts:44-86`) | **preparation-time model only** | The policy is correct in isolation but is not called by production preparation or a driver/tool host. |
| Execution-time grant consumption | Preparation retains only a configuration ref in its runtime material, while the public result has no configuration/compatibility decision (`prepare-runtime-execution.ts:96-118`) | **not enforced** | Gateway constructs driver input without the decision and calls `stream` directly. Required approvals in tool projection are diagnostic/advisory until a host consumes them. |

### owner and non-owner boundaries

<!-- prettier-ignore -->
| Concern | Authoritative owner | Allowed responsibility | Forbidden responsibility |
| --- | --- | --- | --- |
| Command/argument/path/network/result safety semantics | `apps/components/core-domain/agent-runtime` domain/application | Define capability-aware decisions and fail-closed admission material | Chat Gateway, Harness, or a neutral package must not define equivalent policy. |
| Physical `spawn`, browser, SDK, and MCP enforcement | Agent Runtime outbound adapters | Consume the owner decision immediately before the irreversible host call and admit results before context/event egress | A trace label, prompt instruction, or gateway projection must not be presented as host enforcement. |
| Explicit route/action/write authority | Conversation | Produce the authority ceiling and explicit denial | Agent Runtime must not infer authority from workspace-path presence; Gateway must not synthesize it. |
| Environment, provider credential lookup, physical workspace discovery, driver selection request | Chat Gateway composition/adapters | Validate environment and map it into existing owner entrypoints | Gateway must not recompute effective tool/sandbox/grant decisions or patch owner output. |
| Runtime execution compatibility | Agent Runtime | Evaluate configuration/grant approval and expose/consume one owner decision atomically | Gateway must not grant an approval, treat required approval as satisfied, or continue on missing/malformed owner material. |
| Private recording and presentation hygiene | Chat Gateway | Store owner results privately and redact presentation | Redaction cannot be credited as pre-context or pre-host prevention. |
| Harness evidence | Harness Python | Report owner evidence and `runtime_not_evaluated` when absent | Harness cannot create runtime authority, grants, or effective decisions. |

The boundary map permits Agent Runtime only through `.`, `./inbound`,
`./read-model`, `./runtime-orchestration`, and `./composition`
(`module-boundary-map.mjs:29-36`). Its composition allowlist and forbidden
exports (`:38-86`) rule out exposing `NodeCliCommandRunner`, policy helpers, or
sandbox helpers merely to let Gateway enforce them.

## bounded_implementation_packets

These are review packets only. They do not authorize a patch or activation.
Each packet preserves strict behavior, opens no capability, and requires a
separate owner dispatch before implementation.

### A1 — capability-aware path and shell host admission

- `featureSliceId`: `g2-track-a-agent-runtime-host-input-admission-v1`
- `ownerModule`: `apps/components/core-domain/agent-runtime`
- `acceptedBaseline`: initial public URL validation; no implicit shell parsing
  in `spawn(executable, args)`; executable/cwd sandbox checks; current strict
  defaults remain disabled/proposal-only.
- `capabilityGap`: no typed admission of args, stdin, env, path operands,
  redirect/final address, subresource network, or provider-issued command at
  the actual host.
- `contractChange`: add an owner-internal discriminated host-invocation
  material and pure decision policy under `domain/tooling`; add an application
  admission service; consume it in `NodeCliCommandRunner` immediately before
  both `spawn` calls and in curl/browser navigation at each redirect/final
  address boundary. The v1 capability allowlist is only the commands already
  generated by Agent Runtime; unknown command shapes, shell executables,
  unclassified path-like operands, unsafe env overrides, and unverifiable
  redirect addresses reject.
- `candidateFiles`:
  - new internal
    `domain/tooling/runtime-host-invocation-policy.ts`
  - new internal
    `application/runtime-host-invocation-admission.ts`
  - `adapters/outbound/model-execution/cli-command-runner.ts`
  - `adapters/outbound/model-execution/local-tool-context.ts`
  - `adapters/outbound/model-execution/browser-fetch.ts`
  - new focused
    `test/runtime-host-invocation-admission.test.ts`
  - focused additions in `test/runtime-filesystem-sandbox.test.ts`
- `nonOwnerRules`: Gateway supplies already-validated environment/root inputs
  only; it does not parse commands, redirect URLs, or tool arguments. Harness
  observes only. Conversation authority is never widened.
- `compatibilityPath`: existing internally generated model CLI and curl
  commands remain accepted only when their executable, cwd, operands, and
  network destination satisfy the same or narrower current sandbox. Omitted
  or unclassifiable material rejects; there is no permissive fallback.
- `publicSurfaceImpact`: `none`; no package export, Gateway port, socket, or
  root configuration change.
- `runtimeBehaviorImpact`: `host_prevention`; previously unclassified unsafe
  invocations fail before `spawn`, navigation, or redirect continuation.
- `patchEvidenceDependency`: owner-approved command-shape inventory for
  Claude, Codex, Ollama, curl, browser, and MCP stdio; DNS/final-address
  validation design; proof that allowed generated commands preserve strict
  baseline operation.
- `validationCommands`:
  - `npm --prefix apps/components/core-domain/agent-runtime test -- test/runtime-host-invocation-admission.test.ts test/runtime-filesystem-sandbox.test.ts test/chat-runtime-context.test.ts test/cli-workflow-ai-client-dip.test.ts test/codex-cli-model-adapter.test.ts`
  - `npm --prefix apps/components/core-domain/agent-runtime run typecheck`
  - `npm run fitness`
- `regressionHandoff`: accepted known argv-array invocation reaches the fake
  runner; rejected input proves the runner/browser fake was never called and
  evidence contains only reason codes, not raw command/secret text.
- `evidenceState`: `specified_not_implemented`
- `enforcementMode`: `strict_only`; no development-open exception.
- `evaluatedDecision`: capability-aware allow/block at every named host.
- `effectiveDecision`: equal to evaluated decision; no relaxation.
- `wouldBlockEvidence`: diagnostic only and never substitutes for the block.
- `hardSafetyFloorImpact`: strengthens the floor.
- `activationScope`: none.
- `profileExpiry`: not applicable.
- `rollbackPath`: revert the owner slice; never bypass via Gateway.
- `policyVersion`: owner must assign before implementation.
- `negativeTests`:
  - shell executable or shell-evaluation flag is rejected even when text looks
    read-only;
  - `..`, symlink escape, absolute path outside roots, blocked-pattern path,
    path hidden in an option, unsafe `cwd`, and path-bearing stdin reject;
  - redirect from public URL to loopback/private/link-local rejects before the
    redirected request; browser final URL and subresource private request
    reject;
  - unapproved env keys and credential-bearing env forwarding reject without
    logging values;
  - fake runner/browser/spawn invocation count remains zero on rejection.
- `acceptedBehavior`: exact known argv-array commands, approved cwd/root
  operands, approved environment keys, and public network targets.
- `rejectedBehavior`: unknown command grammar, implicit/explicit shell,
  unapproved paths, redirects or network destinations, missing sandbox, or
  missing classification.
- `whatRemainsDenied`: arbitrary shell, provider-issued shell/file operations,
  remote MCP, workspace write, external actions, and any unclassified command.
- `stopConditions`: command grammar cannot be made capability-specific; DNS or
  redirect address cannot be verified at the host; an accepted command needs a
  public API/root-config change; or a negative test can reach the fake host.
- `residualRisk`: child programs can initiate behavior not inferable from argv;
  provider-native hosts therefore remain denied until A3.

### A2 — secret-bearing result admission

- `featureSliceId`: `g2-track-a-agent-runtime-secret-result-admission-v1`
- `ownerModule`: `apps/components/core-domain/agent-runtime`
- `acceptedBaseline`: prompt-injection content is removed and oversized local
  fetch content is capped before local context injection.
- `capabilityGap`: no secret classifier; `summary`/`error` bypass the current
  content-only guard; SDK/CLI event detail, reasoning, text deltas, output, and
  JSON presentation can carry secret-bearing values.
- `contractChange`: add an owner-internal, value-redacting secret classifier
  with reason-code-only evidence; make `validateResult` classify all textual
  result fields and route every local success/failure through it; add one
  Agent Runtime driver-event/output admission wrapper before any event leaves
  a driver. Provider-internal tool result admission is explicitly out of v1
  and keeps provider-native tools denied.
- `candidateFiles`:
  - `domain/tooling/tool-guard-policy.ts`
  - new internal `domain/tooling/secret-bearing-material-policy.ts`
  - `application/runtime-policy-hooks.ts`
  - new internal `application/runtime-driver-event-admission.ts`
  - `adapters/outbound/model-execution/local-tool-context.ts`
  - `adapters/outbound/model-execution/agent-runtime-driver-factory.ts`
  - `test/chat-runtime-context.test.ts`
  - `test/agent-runtime-driver.test.ts`
- `nonOwnerRules`: Gateway may retain presentation redaction but cannot own
  classification or restore removed values. Harness evidence receives only
  stable reason codes/counts.
- `compatibilityPath`: non-secret result shape/output is byte-compatible;
  detected material is removed or replaced before context/trace/error/audit
  egress. Missing classifier or classifier failure blocks admission.
- `publicSurfaceImpact`: `none` for v1 if the driver wrapper remains internal;
  no new read-model or socket fields.
- `runtimeBehaviorImpact`: `pre_context_and_pre_gateway_admission`; not
  provider-internal pre-context enforcement.
- `patchEvidenceDependency`: owner-approved detector taxonomy, false-positive
  fixtures containing synthetic values only, and proof that evidence/logging
  never embeds the matched value.
- `validationCommands`:
  - `npm --prefix apps/components/core-domain/agent-runtime test -- test/chat-runtime-context.test.ts test/agent-runtime-driver.test.ts`
  - `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts adapters/inbound/cli/terminal-chat-client.test.ts`
  - both package typechecks
  - `npm run fitness`
- `regressionHandoff`: synthetic secret in each of content, summary, error,
  tool detail, reasoning, text delta, and final output is absent from context,
  traces, errors, audit/read-model snapshots, pretty output, and JSON output.
- `evidenceState`: `specified_not_implemented`
- `enforcementMode`: `strict_only`.
- `evaluatedDecision`: allow/modify/block before each named admission.
- `effectiveDecision`: equal to evaluated decision.
- `wouldBlockEvidence`: contains classifier id and field category only.
- `hardSafetyFloorImpact`: strengthens the floor.
- `activationScope`: none.
- `profileExpiry`: not applicable.
- `rollbackPath`: revert only after returning provider-native and external
  result capabilities to explicit denial.
- `policyVersion`: owner must assign before implementation.
- `negativeTests`:
  - synthetic API key, bearer token, private-key header, credential assignment,
    and secret-like URI in every textual field;
  - prompt-injection plus secret chooses the stricter removal and emits neither
    matched value nor regex detail;
  - curl failure and browser failure cannot bypass admission;
  - SDK tool-call `detail` and final output cannot reach the gateway fake;
  - JSON CLI output no longer exposes admitted secret-bearing material.
- `acceptedBehavior`: ordinary result text and stable non-sensitive error
  codes retain current output.
- `rejectedBehavior`: raw or partially masked secret-bearing material in any
  context, trace, error, audit, reply, or output field.
- `whatRemainsDenied`: provider-native tools and MCP results until their own
  pre-provider-context callbacks can consume the same owner policy.
- `stopConditions`: detector evidence would contain the value; a provider
  cannot intercept a result before internal context; classification failure
  falls through; or public payload fields are required.
- `residualRisk`: pattern detectors cannot prove absence of all secrets;
  provenance-aware tainting and provider callback coverage remain necessary.

### A3 — provider-native registration and host enforcement

- `featureSliceId`: `g2-track-a-agent-runtime-provider-host-enforcement-v1`
- `ownerModule`: `apps/components/core-domain/agent-runtime`
- `acceptedBaseline`: unified OpenAI/Strands drivers currently register no
  tools; Claude/Ollama gate enable flags; OpenAI MCP applies a static tool
  filter when a projection exists; strict default says provider-native tools
  are disabled.
- `capabilityGap`: Codex lacks an explicit disable mapping; provider policy is
  partly prompt/trace metadata; absent MCP projection can connect; Strands
  lacks per-tool filtering; HTTP MCP lacks host path/network/result boundary;
  provider event status is post-hoc.
- `contractChange`: add an internal provider-host capability contract required
  by driver construction. A provider adapter must prove, before construction,
  that disabled native tools are explicitly disabled or absent, only
  owner-enabled registrations are supplied, MCP projection is present and
  `enabled`, per-tool allowlists are enforceable, and A1/A2 admission hooks are
  installed. Otherwise driver/MCP creation rejects. The first allowlist is
  empty, so this slice opens nothing.
- `candidateFiles`:
  - new internal
    `application/model-execution/provider-host-enforcement.ts`
  - `adapters/outbound/model-execution/agent-runtime-driver-factory.ts`
  - `adapters/outbound/model-execution/cli/{claude-cli-model-adapter.ts,codex-cli-model-adapter.ts,ollama-cli-model-adapter.ts}`
  - `adapters/outbound/model-execution/{openai-agents-runtime-driver.ts,strands-agents-runtime-driver.ts}`
  - `adapters/outbound/framework/openai-agents/{agent-factory.ts,mcp-server-registry.ts}`
  - `adapters/outbound/framework/strands/mcp-client-registry.ts`
  - new focused `test/provider-host-enforcement.test.ts`
  - additions in `test/agent-runtime-driver.test.ts`
- `nonOwnerRules`: Gateway selects a requested surface but cannot declare a
  provider safe, add a tool, or downgrade rejection to fallback. Provider
  prompts and trace labels are never authority.
- `compatibilityPath`: SDK drivers with zero registered tools continue.
  CLI/provider versions with a proved explicit-disabled configuration
  continue. Unproved adapters fail closed instead of silently selecting a
  legacy path. No automatic fallback may reintroduce the same capability.
- `publicSurfaceImpact`: `none` for the empty-allowlist enforcement slice.
- `runtimeBehaviorImpact`: `driver_and_registration_prevention`.
- `patchEvidenceDependency`: provider-version-specific, testable disable and
  filtering mechanism; A1 input/network admission; A2 result admission;
  inventory showing whether the older framework workflow engines have any
  production caller.
- `validationCommands`:
  - `npm --prefix apps/components/core-domain/agent-runtime test -- test/provider-host-enforcement.test.ts test/agent-runtime-driver.test.ts test/codex-cli-model-adapter.test.ts test/runtime-tool-projection.test.ts`
  - `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- application/use-cases/chat-prompt/runtime-text/runtime-text-response-generation.test.ts`
  - both package typechecks
  - `npm run fitness`
- `regressionHandoff`: for each CLI, SDK, stdio MCP, and HTTP MCP adapter, a
  registration spy proves zero unapproved tools and zero host connection on
  missing/blocked/approval-required projection.
- `evidenceState`: `specified_not_implemented`
- `enforcementMode`: `strict_only`.
- `evaluatedDecision`: provider-host-ready or reject, per adapter/version.
- `effectiveDecision`: equal to evaluated decision; empty allowlist.
- `wouldBlockEvidence`: provider id/version and reason code only.
- `hardSafetyFloorImpact`: closes advisory-to-host gaps without relaxation.
- `activationScope`: none.
- `profileExpiry`: not applicable.
- `rollbackPath`: disable the affected provider surface; never restore an
  unproved adapter as fallback.
- `policyVersion`: owner plus provider mechanism version must be pinned.
- `negativeTests`:
  - Codex disabled policy never starts a tool-capable invocation without a
    proved disable mapping;
  - Claude/Ollama missing or stale provider-version mapping rejects;
  - OpenAI/Strands SDK construction receives zero tools under strict policy;
  - missing, blocked, or requires-approval MCP projection never calls
    `connect`;
  - tool outside allowlist never reaches provider callback;
  - HTTP target redirect/private address and secret result reject through
    A1/A2;
  - fallback selection cannot choose another unproved surface.
- `acceptedBehavior`: provider with zero tools or explicitly disabled tools,
  plus enabled/approved MCP tools filtered to the owner allowlist after A1/A2.
- `rejectedBehavior`: advisory-only prompts, post-hoc blocked traces, absent
  projection, unavailable filter, stale provider mapping, remote host without
  address/result enforcement, or fallback laundering.
- `whatRemainsDenied`: all provider-native tools, remote MCP, provider shell,
  provider file edit, provider network, and external actions; the v1 allowlist
  is empty.
- `stopConditions`: provider offers no enforceable disable/filter/result hook;
  adapter version is unknown; older framework caller inventory is incomplete;
  or enforcement would require Gateway recomputation/public socket change.
- `residualRisk`: third-party provider behavior can change by version; pinning,
  contract tests, and default denial remain required.

### A4 — execution-time grant approval compatibility

- `featureSliceId`:
  `g2-track-a-agent-runtime-execution-compatibility-preflight-v1`
- `ownerModule`: `apps/components/core-domain/agent-runtime`
- `acceptedBaseline`: grant preparation creates approval requirements and
  `DefaultExecutionConfigurationCompatibilityPolicy` rejects open approvals in
  a pure, non-mutating unit test.
- `capabilityGap`: the prepared `Configuration` is reduced to a ref and is not
  returned; no compatibility decision reaches `AgentRuntimeDriverExecutionInput`;
  driver factory, `driver.stream`, local tool host, and MCP connect do not
  consume it.
- `contractChange`: first add an owner-internal compatibility preflight to
  atomic runtime preparation and retain a complete immutable decision next to
  the prepared configuration. After the separately required public-contract
  decision, add that owner result to the existing `PrepareRuntimeExecution`
  result and require the same opaque authorization at driver creation and each
  grant-backed tool/MCP invocation. Missing, malformed, rejected, mismatched,
  or stale material blocks. No consumer may manufacture approval.
- `candidateFiles`:
  - `domain/execution-configuration/configuration-policies.ts`
  - `application/runtime-preparation-lifecycle.ts`
  - new internal
    `application/runtime-execution-compatibility-preflight.ts`
  - `application/use-cases/prepare-runtime-execution-use-case.ts`
  - after public approval only:
    `application/ports/inbound/prepare-runtime-execution.ts`
  - `application/ports/outbound/agent-runtime-driver.ts`
  - `adapters/outbound/model-execution/agent-runtime-driver-factory.ts`
  - grant-backed local/MCP host adapters identified by A1/A3
  - `test/execution-configuration.test.ts`
  - `test/prepare-runtime-execution-materials.test.ts`
  - `test/agent-runtime-driver.test.ts`
- `nonOwnerRules`: Gateway passes the complete owner result unchanged and may
  block on absence; it cannot accept a configuration, grant an approval,
  compare grant refs, or infer approval from a route/workspace path. Harness
  cannot supply approval evidence.
- `compatibilityPath`: configurations with no open approvals retain current
  strict behavior. Existing callers that omit the future additive field remain
  strict-compatible during a bounded migration only by receiving an
  owner-produced denied/missing decision, never an implicit accept.
- `publicSurfaceImpact`: `gated_public_change`; existing `./inbound` preparation
  and `./runtime-orchestration` driver types must change for full host
  consumption. No new subpath or named composition export is needed. This task
  does not authorize the change.
- `runtimeBehaviorImpact`: `preparation_and_every_grant_backed_invocation`.
- `patchEvidenceDependency`: explicit owner/public-contract approval; complete
  grant-backed edge inventory; immutable configuration identity/version;
  approval settlement source; strict parity proof.
- `validationCommands`:
  - `npm --prefix apps/components/core-domain/agent-runtime test -- test/execution-configuration.test.ts test/prepare-runtime-execution-materials.test.ts test/runtime-tool-projection.test.ts test/agent-runtime-driver.test.ts`
  - `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.test.ts application/use-cases/chat-prompt/runtime-text/runtime-text-response-generation.test.ts`
  - both package typechecks
  - `npm run fitness`
- `regressionHandoff`: open approval, mismatched grant ref, absent decision,
  stale configuration id/version, and approval revoked between preparation and
  invocation all prove zero calls to driver stream, local runner, SDK runner,
  and MCP connect.
- `evidenceState`: `specified_blocked_on_public_decision`
- `enforcementMode`: `strict_only`.
- `evaluatedDecision`: accepted/rejected by the existing compatibility policy
  over the exact immutable configuration snapshot.
- `effectiveDecision`: equal to evaluated decision at every edge.
- `wouldBlockEvidence`: reason codes and grant refs only; never an approval.
- `hardSafetyFloorImpact`: closes execution-time approval bypass.
- `activationScope`: none.
- `profileExpiry`: not applicable.
- `rollbackPath`: disable the grant-backed capability or provider surface; do
  not remove the preflight while an edge remains callable.
- `policyVersion`: bind to configuration identity/version and approval
  settlement revision.
- `negativeTests`:
  - every grant kind (`tool`, `skill`, `mcp`, `assistant_hook`,
    `runtime_policy_hook`) with open approval rejects;
  - missing/malformed compatibility material rejects;
  - prepared acceptance cannot authorize a different driver, tool, server, or
    configuration revision;
  - revoked/expired approval rejects at the final host edge;
  - Gateway cannot continue by omitting the field or selecting fallback;
  - trace/projection `requiredApprovals` never counts as settlement.
- `acceptedBehavior`: exact current configuration, all required approvals
  granted and current, requested edge covered by a grant, owner decision
  accepted.
- `rejectedBehavior`: open/revoked/expired approval, uncovered capability,
  identity mismatch, stale decision, absence, parse failure, or consumer-made
  approval.
- `whatRemainsDenied`: every grant-backed edge until the public decision and
  end-to-end host consumption land; no development-open exception.
- `stopConditions`: public owner decision is absent; a grant-backed edge is
  unenumerated; approval settlement lacks authority/revision; TOCTOU cannot be
  closed at invocation; or Gateway would need to interpret owner internals.
- `residualRisk`: a preparation-only check is insufficient; final-edge
  consumption and revocation freshness are mandatory.

## dependency_dag

```text
owner/public contract decision for Agent Runtime strict-parity result
  └─> A4 internal compatibility material
        └─> A4 public projection + final-edge consumption

A1 host input/network admission ─┐
                                ├─> A3 provider/MCP host enforcement
A2 result/event admission ──────┘          │
                                           └─> enumerate every A4 grant-backed edge

A1 + A2 + A3 + A4 closed (or corresponding capability explicitly denied)
  └─> G2 re-review
        └─> only a later G3 decision may authorize bounded local/test activation
```

Parallelism is limited. A1 policy design and A2 classifier design can be
reviewed in parallel, but their implementation must serialize where both touch
tool guards/local context. A3 must follow usable A1/A2 host contracts. A4
internal materialization may proceed after its public decision is recorded,
but final-edge wiring must serialize with A3.

## file_collision_and_serialization

<!-- prettier-ignore -->
| File/area | Slices | Collision | Required serialization |
| --- | --- | --- | --- |
| `domain/tooling/tool-guard-policy.ts`, `application/runtime-policy-hooks.ts`, `test/chat-runtime-context.test.ts` | A1 if integrated with hooks; A2 | Shared policy labels/precedence and fixtures | A1 decision shape first, then A2 strict secret precedence, one owner writer. |
| `local-tool-context.ts` | A1, A2 | Before-host and after-result ordering | A1 pre-call, host call, A2 admission must be one reviewed sequence. |
| `agent-runtime-driver-factory.ts`, `test/agent-runtime-driver.test.ts` | A2, A3, A4 | Driver wrapping, host readiness, compatibility preflight | A2 admission wrapper, then A3 readiness, then A4 authorization; one owner writer. |
| CLI adapters and `cli-command-runner.ts` | A1, A3 | Process admission versus provider-native flags | A1 runner contract before A3 provider mapping. |
| OpenAI/Strands drivers and MCP registries | A2, A3, A4 | Registration, result admission, final grant check | A2/A3 contracts first; A4 final-edge check last. |
| `runtime-preparation-lifecycle.ts`, `prepare-runtime-execution-use-case.ts`, inbound result type | A4 and any later posture implementation | Atomic owner result/public surface | Serialize behind explicit public-contract decision; no gateway-first patch. |
| Chat Gateway runtime-text files | A4 consumer only | Existing invocation chain | Only after Agent Runtime owner surface lands; pass/block, never recompute. |

## public_surface_impact

- A1: none.
- A2: none for owner-internal result/event admission.
- A3: none for empty-allowlist driver/registration enforcement.
- A4: a gated additive change to existing Agent Runtime `./inbound` and
  `./runtime-orchestration` types is required for complete end-to-end
  enforcement. This is a public TypeScript change even though it adds no
  export name or subpath.
- Public Chat Gateway socket payload impact: none accepted.
- Root configuration, CI, package export map, and public package name impact:
  none.

If A4 cannot receive explicit public-contract authorization, grant-backed
capabilities remain denied and G2 remains deferred. Gateway-local duplication
is rejected as an alternative.

## accepted_and_rejected_behavior

### accepted now

- Strict default policy values:
  `shellCommand=disabled`, `workspaceEdit=proposalOnly`,
  `providerNativeTools=disabled`.
- Initial public HTTP(S) URL validation and private literal-host rejection.
- Sandbox executable and cwd rejection at `NodeCliCommandRunner`.
- Prompt-injection removal and size capping for successful local fetched
  content before local context injection.
- Unified OpenAI/Strands SDK drivers registering no tools in the actual Gateway
  driver path.
- Private reporting/presentation redaction as defense in depth, explicitly
  classified as observation rather than prevention.

### rejected as safety evidence or future behavior

- A `blocked` trace emitted after a provider executed a command.
- Prompt instructions stating that provider tools should honor mounts.
- `requiredApprovals` in a projection/environment without final-edge
  compatibility consumption.
- MCP connection when projection is absent, requires approval, or cannot apply
  a complete allow filter.
- Secret redaction only in pretty output while JSON/audit/context saw the
  original value.
- Gateway-owned parsing or effective decision recomputation.
- Permissive fallback when a provider, classifier, compatibility decision, or
  host mechanism is missing.
- Any Track B or P1-P4 selection inferred from this Track A review.

## validation

Focused current-state baselines were useful because they prove the accepted
behavior while also showing that existing tests do not cover the four missing
host guarantees.

1. Agent Runtime:

   ```text
   npm --prefix apps/components/core-domain/agent-runtime test -- \
     test/chat-runtime-context.test.ts \
     test/runtime-filesystem-sandbox.test.ts \
     test/execution-configuration.test.ts \
     test/runtime-tool-projection.test.ts \
     test/agent-runtime-driver.test.ts \
     test/codex-cli-model-adapter.test.ts
   ```

   Result: `6` files passed, `131` tests passed.

2. Chat Gateway:

   ```text
   npm --prefix apps/components/generic-sub-domain/chat-gateway test -- \
     adapters/inbound/cli/chat-prompt-cli-runner.test.ts \
     adapters/inbound/cli/terminal-chat-client.test.ts \
     application/use-cases/chat-prompt/runtime-text/runtime-text-response-generation.test.ts \
     application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts \
     application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.test.ts
   ```

   Result: `5` files passed, `21` tests passed.

No product source changed, so package typecheck and repository fitness were not
rerun in this review-only lane. Every future implementation slice requires its
listed focused tests, owning package typecheck, adjacent-consumer tests when a
public surface changes, and `npm run fitness`.

## stop_conditions

Stop implementation or G2 re-entry if any of the following is true:

- a decision is advisory, prompt-only, trace-only, or evaluated after the host
  acted;
- an invocation, redirect, provider tool, MCP connect/tool, result field, or
  grant-backed edge is not enumerated;
- missing/malformed/stale evidence defaults to allow;
- an accepted negative test can call the fake host;
- secret-bearing test material appears in context, trace, error, audit, reply,
  pretty output, or JSON output;
- Gateway or Harness must reproduce Agent Runtime semantics;
- explicit conversation denial or absent write authority is upgraded;
- a public type is changed without its owner decision;
- a provider mechanism depends on an unpinned or untested version;
- fallback can bypass the same veto;
- shell, provider-native tools, remote MCP, credentials, network, external
  actions, distributed A2A, or P1-P4 would be activated;
- Track B would need to be selected.

## residual_risks

- Initial hostname checks do not close DNS rebinding, redirect, browser
  subresource, or child-process network risk.
- A child executable can perform behavior not visible in argv, so process
  admission alone cannot secure provider-native execution.
- Pattern-based secret classifiers have false-positive and false-negative
  limits; provider callbacks and provenance-aware handling are still needed.
- Current unified SDK non-registration is an absence, not a reusable
  enforcement contract.
- Older framework MCP engines exist in Agent Runtime even though the inspected
  Gateway unified driver path does not call them directly; their production
  caller inventory must be completed before claiming package-wide closure.
- A preparation-time approval decision can become stale; each irreversible
  host needs identity/version/revocation-aware final consumption.
- Existing focused tests validate policy construction and observation, not the
  absence of side effects at every rejected host.

## recommended_first_slice

Recommend A2,
`g2-track-a-agent-runtime-secret-result-admission-v1`, as the first bounded
implementation slice after a separate owner dispatch. It is owner-internal,
requires no public surface or provider enablement, preserves all non-secret
outputs, and immediately closes the current local failure bypass plus the
driver-to-Gateway secret egress path. A2 must not be described as closing
provider-internal result safety: provider-native tools and MCP remain
explicitly denied until A1 and A3 install pre-host/pre-provider-context
enforcement and A4 consumes approval compatibility at every final edge.

The next order is A1, then A3, then A4 final-edge wiring after the required
public-contract decision. Completion of these packets is evidence for a later
G2 re-review only; it is not G2 passage, G3 activation, Track B selection, or
P1-P4 authorization.
