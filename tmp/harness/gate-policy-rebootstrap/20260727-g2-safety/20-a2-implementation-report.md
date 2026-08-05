# A2 Secret-Result Admission Implementation Report

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_902be2fb-f491-418b-99af-962d7375325f`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_90ddfcf14d71` / `ctx_1274e38a81f1`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- completed_at: `2026-07-27T12:59:23+09:00`
- selected_slice:
  `g2-track-a-agent-runtime-secret-result-admission-v1`
- selected_track: `Track A — Gate Rebootstrap Core`
- runtime: Node `v22.23.1`, npm `10.9.8`
- authorization: bounded A2 implementation only; no capability activation,
  public contract, package export, index, Gateway, provider, MCP, grant,
  plan, root configuration, CI, A1/A3/A4, or P1-P4 edit

## files_changed

- Added
  `apps/components/core-domain/agent-runtime/domain/tooling/secret-bearing-material-policy.ts`.
- Updated
  `apps/components/core-domain/agent-runtime/domain/tooling/tool-guard-policy.ts`.
- Added
  `apps/components/core-domain/agent-runtime/application/runtime-driver-event-admission.ts`.
- Updated
  `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/local-tool-context.ts`.
- Updated
  `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/agent-runtime-driver-factory.ts`.
- Updated focused tests:
  - `apps/components/core-domain/agent-runtime/test/chat-runtime-context.test.ts`
  - `apps/components/core-domain/agent-runtime/test/agent-runtime-driver.test.ts`
- Added this report.

`application/runtime-policy-hooks.ts` was inspected but did not require a
change: its existing `after_tool_result` dispatcher already projects the
tool-guard decision, stable reason, labels, and admitted result. No index or
export file was changed.

## implemented_semantics

### owner-internal classifier

- Added a pure Agent Runtime domain policy that classifies:
  - bearer authorization material;
  - private-key headers;
  - common API/token prefixes;
  - credential assignments with values;
  - credential-bearing URIs.
- Classification output contains only rule id, field category, reason code,
  decision, and finding count. It never returns the matched substring.
- Tool-result field categories are stable:
  `tool_result_content`, `tool_result_summary`, and `tool_result_error`.
- Driver field categories are stable:
  `driver_tool_detail`, `driver_reasoning`, `driver_text_delta`,
  `driver_output`, and `driver_error`.

### tool-result admission

- `DefaultToolGuardPolicy.validateResult` classifies `content`, `summary`, and
  `error` before the existing prompt-injection and size guards.
- A secret finding removes all three textual fields as one stricter decision:
  optional `content` and `error` become absent, required `summary` becomes a
  stable value-free guard summary, and successful status becomes `partial`.
- Hook evidence contains stable reason/rule/field/count labels only.
- Classifier failure fails closed by removing all textual result fields and
  emitting `secret_material_classification_failed`.
- When no secret is found, the original object is returned unchanged and the
  existing prompt-injection removal and size-cap behavior remains in its
  original order.

### local success and failure coverage

- Local curl and browser paths now collect raw owner-internal results and pass
  every result through the same `after_tool_result` admission immediately
  before `withAgentToolResultContext`.
- This closes the previous curl exception bypass and covers success, partial,
  failed, skipped, blocked, and browser-returned failure results uniformly.
- The small injectable discovery/browser seams are internal to
  `local-tool-context.ts` and exist only to prove both failure paths without
  real network or browser activity.

### driver event and output admission

- Added an internal `AgentRuntimeDriver` wrapper without changing the public
  driver port.
- The actual `createAgentRuntimeDriverForModel` success edge wraps every
  selected CLI/OpenAI/Strands driver before returning it to Chat Gateway.
- Streaming admission blocks secret-bearing tool/model-trace detail,
  reasoning deltas, text deltas, output-created events, and secret-bearing
  thrown driver errors before a consumer receives them.
- `run` result admission checks every returned event plus final text or
  structured output before the result leaves Agent Runtime.
- Classifier failure and non-textual/unclassifiable thrown errors fail closed.
- Admission failures throw only a stable reason code, field categories, rule
  ids, and count. Safe driver events, result object identity, and safe errors
  remain unchanged.

## non_leak_proof

- All fixtures are explicit synthetic test-only strings and use
  `example.invalid` or `/synthetic` targets.
- Tool-result tests serialize complete hook decisions/results and prove the
  synthetic value is absent from reason, labels, result summary, content, and
  error.
- The combined prompt-injection/secret test proves secret removal wins and
  neither the bearer value nor prompt-injection content survives.
- Curl and browser failure tests prove neither failure value reaches the
  downstream model-context material.
- Driver tests keep a downstream event fake empty on rejection and serialize
  admission errors/evidence to prove the synthetic value is absent.
- Separate tests prove final output, driver error, classifier failure, and
  unclassifiable error evidence contain stable metadata only.
- No snapshot was added, and no synthetic value is written to generated
  evidence or report material.

## compatibility_evidence

- Safe Korean/English content and stable non-sensitive error codes retain the
  same tool-result object.
- Existing prompt-injection removal remains active.
- Existing size-cap behavior and output remain active.
- Safe driver stream events are yielded unchanged, safe `run` results retain
  object identity, and safe thrown errors retain identity.
- Factory selection, surface, capabilities, configuration, and failure shape
  are unchanged; only the successful internal driver instance is wrapped.
- No public package subpath, port, socket payload, Gateway source, provider
  registration, MCP behavior, approval/grant behavior, or root configuration
  changed.

## validation

All commands ran under Node `v22.23.1` and npm `10.9.8`.

1. Focused Agent Runtime tests:

   ```text
   npm --prefix apps/components/core-domain/agent-runtime run test -- \
     test/chat-runtime-context.test.ts \
     test/agent-runtime-driver.test.ts
   ```

   Result: `2` files passed, `88` tests passed.

2. Agent Runtime typecheck:

   ```text
   npm --prefix apps/components/core-domain/agent-runtime run typecheck
   ```

   Result: passed.

3. Adjacent Chat Gateway tests:

   ```text
   npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
     application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts \
     adapters/inbound/cli/terminal-chat-client.test.ts
   ```

   Result: `2` files passed, `4` tests passed.

4. Repository fitness:

   ```text
   npm run fitness
   ```

   Result: governance fitness, strict module documentation, plugin runtime
   contract checks passed; Turbo reported no package fitness tasks configured.

5. Diff and scoped format checks:

   ```text
   npx prettier --check \
     apps/components/core-domain/agent-runtime/domain/tooling/secret-bearing-material-policy.ts \
     apps/components/core-domain/agent-runtime/application/runtime-driver-event-admission.ts
   git diff --check
   ```

   Result: passed. The accidental whole-file formatting rewrite was removed;
   existing-file diffs contain only narrow semantic and focused-test hunks.

## scope_and_non_activation

- No Agent Runtime capability was enabled.
- Provider-native tools and MCP remain denied because A2 does not provide
  provider-internal pre-context callbacks.
- A1 path/shell/network admission, A3 provider-host enforcement, and A4
  execution-time grant compatibility were not implemented or modified.
- G2 remains subject to the remaining vetoes; this slice alone is not G2
  passage, G3 activation, Track B selection, or P1-P4 authorization.

## residual_risks

- Pattern classification cannot prove absence of every secret and may still
  produce false positives or false negatives; provenance-aware tainting is a
  later hardening need.
- Provider-internal tool results can enter provider context before Agent
  Runtime receives an event. Those capabilities must remain denied until A3
  supplies enforceable provider callbacks using this owner policy.
- Driver admission covers the actual factory edge used by Chat Gateway.
  Internal direct construction remains an implementation/testing mechanism
  and must not become a new external composition path.
- Deep structured output/detail traversal is fail closed on classifier or
  property-access failure, but it does not add a new aggregate object-size
  limit; the existing local textual content cap remains unchanged.
