# A2 SDK Compatibility Correction Report

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_902be2fb-f491-418b-99af-962d7375325f`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_75cdf10fbda5` / `ctx_06eb028f0010`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- completed_at: `2026-07-27T13:39:24+09:00`
- correction_source:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/91-a2-revalidation-report.md`
- selected_slice:
  `g2-track-a-agent-runtime-secret-result-admission-v1`
- toolchain: Node `v22.23.1`, npm `10.9.8`
- installed_sdk_target: `@openai/agents-core@0.11.6`
- authorization:
  second bounded A2 correction with explicit internal OpenAI adapter expansion

## scope_expansion_rationale

The generic driver admission policy correctly rejects an opaque custom class
whose hidden state cannot be proven inspectable. The existing OpenAI adapter,
however, placed provider-owned SDK event instances directly in optional
`detail`, so the stricter policy blocked normal agent-update streaming before a
later text event could reach a consumer.

The correction therefore uses the specifically authorized provider-adapter
edge as an anti-corruption boundary. It recognizes the installed SDK event
classes and projects only bounded strings that the adapter already uses into
new plain metadata. It does not weaken generic class handling, add a class
allowlist, serialize an SDK object, expose an SDK instance, or move provider
interpretation into application or Gateway policy.

## files_changed

- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/openai-agents-runtime-driver.ts`
- `apps/components/core-domain/agent-runtime/application/runtime-driver-event-admission.ts`
- `apps/components/core-domain/agent-runtime/domain/tooling/tool-guard-policy.ts`
- `apps/components/core-domain/agent-runtime/test/agent-runtime-driver.test.ts`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/22-a2-sdk-compatibility-correction-report.md`

No provider-focused test file was required or added. No public port, index,
package export, Gateway source, root configuration, dependency, lockfile,
provider registration, MCP, grant, A1/A3/A4, Track B, or P1-P4 artifact
changed.

## corrected_semantics

### provider-owned SDK projection

- `RunAgentUpdatedStreamEvent` becomes the existing `model_trace` event with
  the same `agent:<name>` label and a plain detail containing only provider
  event type and agent name.
- A `RunItemStreamEvent` named `tool_called` becomes the existing `tool_call`
  event with the same tool name and `running` status. Its plain detail contains
  provider event type, event name, item type, and the same projected tool name.
- A `RunItemStreamEvent` named `handoff_occurred` keeps the existing
  `handoff_occurred` label and receives plain provider event type, event name,
  and item type detail.
- Other run-item event names remain ignored as before, and processing
  continues to later raw model events and final output.
- Projection uses the actual installed event classes. The raw event, agent,
  run item, and raw item are never assigned to result detail or serialized.
- Every variable string used outside detail is duplicated in admitted plain
  detail, so the existing generic `driver_tool_detail` policy evaluates it
  before the event leaves Agent Runtime.

### driver-error provenance and cause admission

- Delegate iteration acquisition, delegate `next()`, and delegate `run()`
  failures are now isolated from errors created by event/result admission.
- Every delegate-supplied object, including a
  `RuntimeDriverMaterialAdmissionError`, is traversed before identity rethrow.
- Non-enumerable `cause` data and recursively nested Error cause chains remain
  covered by the existing descriptor-safe traversal.
- A safe delegate admission error keeps object identity.
- A delegate admission error with classified cause material is replaced by a
  new stable value-free `driver_error` admission failure.
- An admission error created by this wrapper is not reclassified as a delegate
  failure, preserving its original field category and reason.

### stable prompt-injection evidence

- Prompt-injection removal now emits the fixed reason code
  `prompt_injection_material_removed`.
- The reason contains neither matched input nor detector expression detail.
- Existing modification decision, label, content removal, partial-status
  transition, summary, secret-first precedence, and size behavior remain
  unchanged.

## focused_regressions

The authorized Agent Runtime test now constructs the actual installed
`Agent`, `RunAgentUpdatedStreamEvent`, `RunItemStreamEvent`, and
`RunToolCallItem` classes.

It proves:

- ordinary agent-update and representative tool-call SDK events project to
  expected plain detail and pass generic admission by event identity;
- projected detail is not either raw SDK event instance;
- classified agent-name and tool-name projections are both blocked by generic
  detail admission;
- a safe delegate-supplied admission error keeps identity;
- a delegate admission error with classified material at the end of a nested
  cause chain is replaced with stable reason/rule/category/count evidence;
- fixed prompt-injection evidence contains neither the matched input nor the
  detector expression used by the test.

## compatibility_and_non_leak_evidence

- Ordinary OpenAI agent-update and tool-call event labels, tool name, status,
  optional detail presence, stream continuation, raw text handling, and final
  output behavior are preserved.
- Safe plain events, results, and inspectable errors retain identity.
- The generic admission policy remains fail closed for arbitrary custom
  classes, proxies, symbols, accessors, and unsupported shapes.
- A scoped candidate scan found one explicitly synthetic fixture declaration,
  confined to the focused test file. No candidate value occurs in the three
  production files, this report, snapshots, or generated evidence.
- Source scans found no raw SDK event assignment to `detail` and no
  regex-derived prompt-injection reason.
- Tests serialize blocked evidence and assert that the synthetic value is
  absent from evidence, errors, and downstream observations.

## validation

All commands ran under Node `v22.23.1` and npm `10.9.8`.

1. Focused Agent Runtime tests:

   ```text
   npm --prefix apps/components/core-domain/agent-runtime run test -- \
     test/chat-runtime-context.test.ts \
     test/agent-runtime-driver.test.ts
   ```

   Result: PASS, `2` files / `100` tests.

2. Full Agent Runtime tests:

   ```text
   npm --prefix apps/components/core-domain/agent-runtime run test
   ```

   Result: PASS, `97` files / `907` tests.

3. Agent Runtime static/package checks:

   ```text
   npm --prefix apps/components/core-domain/agent-runtime run typecheck
   npm --prefix apps/components/core-domain/agent-runtime run build
   npm --prefix apps/components/core-domain/agent-runtime run lint -- --no-cache
   ```

   Result: PASS for all three commands; package lint reported zero errors.

4. Adjacent Chat Gateway checks:

   ```text
   npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
     application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts \
     adapters/inbound/cli/terminal-chat-client.test.ts
   npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
   ```

   Result: PASS, focused tests `2` files / `4` tests; typecheck passed.

5. Repository fitness:

   ```text
   npm run fitness
   ```

   Result: PASS for governance fitness, strict module documentation, and the
   plugin runtime contract; Turbo reported no package fitness tasks.

6. Scoped non-leak and projection scans:

   ```text
   rg -n <synthetic-candidate-pattern> <four-authorized-source-and-test-files>
   rg -n <raw-detail-or-regex-derived-reason-pattern> \
     <four-authorized-source-and-test-files>
   ```

   Result: PASS. Candidate material is confined to one explicitly synthetic
   test fixture; raw SDK detail assignment and regex-derived reason are absent.

7. Diff integrity:

   ```text
   git diff --check
   ```

   Result: PASS. The correction contains targeted semantic/test hunks and no
   formatter write or whole-file churn.

## residual_risks

- The adapter projection is intentionally coupled to the installed OpenAI
  Agents event and run-item class contract. A future SDK class or field change
  should fail focused compatibility tests and requires a bounded adapter-owner
  update.
- Pattern-based secret classification retains normal false-positive and
  false-negative limits; provenance-aware taint tracking remains later
  hardening.
- Provider-internal tool results may enter provider-owned context before Agent
  Runtime receives a stream event. This A2 correction does not claim or close
  that boundary; provider-native tools and MCP remain denied pending A3.
- A1 path/shell/network admission and A4 execution-time grant compatibility
  remain separate open vetoes. G2 remains deferred and no capability was
  activated.
