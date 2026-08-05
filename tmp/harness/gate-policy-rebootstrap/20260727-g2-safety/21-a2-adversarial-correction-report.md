# A2 Adversarial Admission Correction Report

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_902be2fb-f491-418b-99af-962d7375325f`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_544ae285b4cf` / `ctx_66b5d444f82f`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- completed_at: `2026-07-27T13:21:00+09:00`
- correction_source:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/90-a2-validation-report.md`
- selected_slice:
  `g2-track-a-agent-runtime-secret-result-admission-v1`
- toolchain: Node `v22.23.1`, npm `10.9.8`
- authorization: bounded A2 owner correction only

## files_changed

- `apps/components/core-domain/agent-runtime/domain/tooling/secret-bearing-material-policy.ts`
- `apps/components/core-domain/agent-runtime/domain/tooling/tool-guard-policy.ts`
- `apps/components/core-domain/agent-runtime/application/runtime-driver-event-admission.ts`
- `apps/components/core-domain/agent-runtime/test/chat-runtime-context.test.ts`
- `apps/components/core-domain/agent-runtime/test/agent-runtime-driver.test.ts`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/21-a2-adversarial-correction-report.md`

The prior A2 changes in `local-tool-context.ts` and
`agent-runtime-driver-factory.ts` were not edited by this correction. No
Gateway, hook, index, export, provider, MCP, grant, root, plan, prior report,
A1/A3/A4, or P1-P4 file was changed.

## corrected_semantics

### classification contract validation

- Every classifier response is now treated as untrusted internal material.
- Admission reads `decision`, `findings`, `findingCount`, and each finding
  through own data-property descriptors.
- Accessors, missing properties, invalid types, unknown rule ids, duplicate
  rule ids, wrong field categories, wrong reason codes, excessive counts, and
  sparse/malformed finding arrays reject.
- `findingCount` must exactly equal the finding-array length.
- `allow` requires zero findings, while `redact` requires at least one
  validated finding.
- The validated result is normalized to stable rule/category/reason/count
  material; classifier values or thrown errors are never propagated.
- Both tool-result and driver admission use this one validation function.

### hostile tool-result containment

- Tool-result inspection no longer reads runtime properties through ordinary
  property access or spreads the input object.
- The exact current result fields are collected from own data descriptors.
  Symbols, unknown fields, accessors, class instances, missing required
  strings, and non-string optional fields are uninspectable and fail closed.
- Getter, proxy, descriptor, or prototype failures are contained before their
  error or value can cross the guard boundary.
- Classification failure returns a new fixed, value-free failed result with
  stable `secret_material_classification_failed` evidence; it never copies
  hostile input fields.
- Secret, prompt-injection, and size modifications are built only from the
  already inspected safe snapshot. Stricter secret removal remains first.
- A fully inspectable ordinary safe result is still returned by identity.

### adversarial driver traversal

- Event type and named event fields are read only through own data
  descriptors. Unknown event types, accessors, and non-string reasoning/text
  fields fail closed.
- Traversal uses `Reflect.ownKeys` plus property descriptors, so enumerable and
  non-enumerable own data properties are inspected without invoking getters.
- Own symbol keys and symbol/function/bigint values reject as uninspectable.
- Unsafe own or prototype accessors reject without invocation.
- Arrays are read by dense own index descriptors rather than iterators.
- Plain objects and arrays preserve identity when fully inspectable; cycles
  are bounded and accepted through an identity set.
- Custom class instances are traversed for detectable own material, but a
  class shape with no detected material remains unsupported and fails closed
  rather than implying that hidden/private state was inspected.
- Unsupported built-in/class shapes, proxy/reflection failure, traversal over
  10,000 nodes, or depth over 100 fail closed with stable field-category
  metadata.
- Error objects are inspected through non-enumerable own `message` and
  `cause` data, recursively covering cause chains. The engine-native lazy
  `stack` accessor is recognized without invocation; custom stack or other
  accessors reject.
- Safe inspectable thrown objects and safe Error instances retain identity.
- Driver results read dense event arrays and final output through descriptors;
  malformed result/output shapes reject before egress.

## adversarial_regressions

Focused tests now prove:

- `redact` with zero findings, `allow` with findings, and count mismatch all
  fail closed in tool-result admission.
- The same malformed classifier output blocks a driver text event before the
  downstream event fake receives it.
- Getters on every current tool-result property are never invoked, their raw
  errors do not escape, and the fixed failure result contains no fixture
  value.
- Non-string tool-result fields and a throwing proxy fail closed with the same
  stable evidence.
- Secret-bearing non-enumerable class detail, Error detail, structured final
  output, and thrown Error cause material are blocked.
- Unsafe detail accessors are not invoked; symbol-keyed and throwing-proxy
  detail rejects with value-free uninspectable evidence.
- Fully inspectable cyclic detail keeps event identity.
- Existing ordinary Korean/English result, safe error, prompt-injection,
  size-cap, safe event, safe result, and safe Error identity assertions remain
  green.
- The two new empty-generator `require-yield` violations were removed by
  delegating through the existing empty async iterable.

## validation

All commands ran under Node `v22.23.1` and npm `10.9.8`.

1. Focused Agent Runtime tests:

   ```text
   npm --prefix apps/components/core-domain/agent-runtime run test -- \
     test/chat-runtime-context.test.ts \
     test/agent-runtime-driver.test.ts
   ```

   Result: `2` files passed, `96` tests passed.

2. Full Agent Runtime tests:

   ```text
   npm --prefix apps/components/core-domain/agent-runtime run test
   ```

   Result: `97` files passed, `903` tests passed.

3. Agent Runtime static and package checks:

   ```text
   npm --prefix apps/components/core-domain/agent-runtime run typecheck
   npm --prefix apps/components/core-domain/agent-runtime run build
   npm --prefix apps/components/core-domain/agent-runtime run lint -- --no-cache
   ```

   Result: all passed; package lint has zero errors.

4. Adjacent Chat Gateway checks:

   ```text
   npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
     application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts \
     adapters/inbound/cli/terminal-chat-client.test.ts
   npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
   ```

   Result: focused tests passed `2` files / `4` tests; typecheck passed.

5. Repository fitness:

   ```text
   npm run fitness
   ```

   Result: governance fitness, strict module documentation, and plugin runtime
   contract checks passed; Turbo reported no package fitness tasks configured.

6. Scoped fixture/value scan:

   ```text
   rg -n \
     "SYNTHETIC(?:_[A-Z]+)*_TEST_ONLY_NOT_A_CREDENTIAL|SYNTHETIC_TEST_ONLY_NOT_A_CREDENTIAL" \
     <the five authorized A2 source/test files>
   ```

   Result: `6` explicitly synthetic fixture-marker lines, all in the two
   focused test files; zero marker values in the three source files. No
   snapshot or generated evidence contains a fixture value.

7. Scoped format and diff checks:

   ```text
   npx prettier --check \
     apps/components/core-domain/agent-runtime/domain/tooling/secret-bearing-material-policy.ts \
     apps/components/core-domain/agent-runtime/application/runtime-driver-event-admission.ts
   git diff --check
   ```

   Result: passed. No formatter write or whole-file formatting churn was
   introduced.

## compatibility_and_scope

- Safe ordinary tool results, events, results, and errors retain identity.
- Existing result status, prompt-injection, and size-cap behavior remains.
- Classification failure becomes strictly safer and value-free.
- The correction changes no public type, package export, Gateway projection,
  provider registration, MCP behavior, grant/approval behavior, or runtime
  activation.
- Provider-native tools, MCP, shell, network, credentials, external actions,
  distributed A2A, and P1-P4 remain denied or unselected.
- This correction supplies A2 validation evidence only. G2 remains deferred
  pending the separately owned A1, A3, and A4 vetoes.

## residual_risks

- Pattern detectors retain unavoidable false-positive and false-negative
  limits; provenance-aware tainting remains a later hardening need.
- Transparent proxies that faithfully emulate inspectable descriptor
  semantics cannot be identified as proxies by portable JavaScript. Throwing,
  accessor-bearing, symbol-bearing, or otherwise uninspectable proxy shapes
  fail closed.
- Custom class private fields are not reflectable. Unsupported class shapes
  therefore fail closed rather than receiving an allow decision.
- Provider-internal tool results can still enter provider context before
  Agent Runtime observes an event. A2 does not close or claim that boundary,
  and provider-native tools plus MCP remain denied pending A3.
