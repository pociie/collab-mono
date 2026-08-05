# A2 Adversarial Correction Revalidation

## execution_provenance

- Validation role: independent, review-only revalidator of the final A2
  correction after `task_544ae285b4cf`.
- Orca task: `task_e936c253067c`.
- Orca dispatch: `ctx_f9f062bcaab0`.
- Validator terminal:
  `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9`.
- Coordinator terminal:
  `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`.
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`.
- Reviewed commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`.
- Validation completed: `2026-07-27T13:28:17+09:00`.
- Toolchain: Node `v22.23.1`, npm `10.9.8`.
- Installed OpenAI Agents Core compatibility target:
  `@openai/agents-core@0.11.6`.
- Authorization: review only. This validator changed no product, test, plan,
  public contract, package export, root configuration, or prior report.

## evidence_reviewed

- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- G2 safety fan-in:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/80-g2-safety-fan-in-report.md`
- Original A2 implementation report:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/20-a2-implementation-report.md`
- Failed independent validation:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/90-a2-validation-report.md`
- Adversarial correction report:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/21-a2-adversarial-correction-report.md`
- Complete authorized A2 source/test diff.
- Installed OpenAI Agents SDK event, agent, and run-item implementations plus
  the Agent Runtime OpenAI event projection path.

## authorized_diff_audit

The complete A2 product diff remains seven Agent Runtime files:

1. `domain/tooling/secret-bearing-material-policy.ts`
2. `domain/tooling/tool-guard-policy.ts`
3. `application/runtime-driver-event-admission.ts`
4. `adapters/outbound/model-execution/local-tool-context.ts`
5. `adapters/outbound/model-execution/agent-runtime-driver-factory.ts`
6. `test/chat-runtime-context.test.ts`
7. `test/agent-runtime-driver.test.ts`

The correction itself changed the two policies, the admission service, and the
two focused tests. It did not change the prior local-context or factory wiring.
`application/runtime-policy-hooks.ts` remains authorized but unchanged.

Import/export and path audits found no A2 change to an Agent Runtime public
entry, public port, composition surface, package manifest, provider adapter,
framework/MCP adapter, grant/configuration area, root manifest, or lockfile.
The shared worktree still contains unrelated, pre-existing G0B Gateway and
Phase 1 Harness diffs; they were excluded from this revalidation and were not
edited. No A2 hunk changes Gateway, provider registration, MCP, grant
behavior, A1, A3, A4, or P1-P4.

## commands_and_results

All Node commands ran after `nvm use 22`.

| Command or probe                                                                                   | Result                                                                                                              |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Focused Agent Runtime tests: `test/chat-runtime-context.test.ts test/agent-runtime-driver.test.ts` | PASS; 2 files / 96 tests                                                                                            |
| Full Agent Runtime test suite                                                                      | PASS; 97 files / 903 tests                                                                                          |
| Agent Runtime `typecheck`                                                                          | PASS                                                                                                                |
| Agent Runtime `build`                                                                              | PASS                                                                                                                |
| Agent Runtime package lint with `--no-cache`                                                       | PASS; zero errors                                                                                                   |
| Adjacent Gateway focused unified-stream and terminal-client tests                                  | PASS; 2 files / 4 tests                                                                                             |
| Adjacent Gateway `typecheck`                                                                       | PASS                                                                                                                |
| `npm run fitness`                                                                                  | PASS; governance, strict module documentation, plugin runtime contract, and Turbo fitness completed                 |
| Synthetic fixture/value scan over all seven A2 files                                               | PASS for repository hygiene; 7 candidate-bearing lines, all explicitly synthetic and confined to the two test files |
| Authorized diff/import/export audit                                                                | PASS                                                                                                                |
| `git diff --check`                                                                                 | PASS                                                                                                                |
| Original adversarial matrix                                                                        | PASS for the corrected cases detailed below                                                                         |
| Installed OpenAI SDK event compatibility probes                                                    | FAIL; safe `RunAgentUpdatedStreamEvent` and safe `RunItemStreamEvent` instances are rejected                        |
| Stable-evidence probe                                                                              | FAIL; prompt-injection reason still embeds the selected regular-expression source                                   |
| Admission-error cause-chain probe                                                                  | FAIL; a preconstructed admission error is trusted and rethrown without inspecting its cause                         |

## corrected_adversarial_matrix

### Passing correction cases

- All three inconsistent classifier shapes fail closed on both tool-result and
  driver paths:
  - redaction with zero findings;
  - allow with findings;
  - count mismatch.
- Throwing getters on every current tool-result field are not invoked.
- Runtime non-string tool-result material and descriptor/proxy failures return
  the fixed, value-free failed replacement.
- The sanitized replacement contains stable reason/field metadata and none of
  the hostile input.
- Secret-bearing non-enumerable class detail, Error detail, structured output,
  and ordinary thrown Error cause chains block.
- Own, prototype, and symbol accessors are not invoked. Each shape fails closed
  with `secret_material_unclassifiable`.
- Cyclic, fully inspectable plain material is accepted by identity.
- Throwing reflection/proxy traps are contained behind stable unclassifiable
  evidence.
- Fully inspectable plain events and results retain identity.
- Ordinary inspectable Error instances retain identity.
- Prompt-injection removal still removes content, secret-plus-injection still
  selects the stricter secret path, and size capping still returns the expected
  truncated content.

### Failing boundary cases

1. A safe installed `RunAgentUpdatedStreamEvent` containing an ordinary
   `Agent` is rejected as `secret_material_unclassifiable` when placed in the
   exact `model_trace.detail` position used by
   `OpenAIAgentsRuntimeDriver`.
2. Safe installed `RunItemStreamEvent` representatives are rejected in both
   the `model_trace.detail` handoff position and `tool_call.detail` position.
3. A `RuntimeDriverMaterialAdmissionError` carrying classified material in a
   non-enumerable cause is rethrown unchanged because
   `rethrowAdmittedDriverError` trusts every instance of that class before
   traversing it.
4. Prompt-injection hook evidence constructs its reason from
   `matched.source`; the runtime probe confirms that the stable reason contains
   regular-expression implementation detail.

The SDK failures are ordinary-output compatibility failures. They cannot be
deferred as provider-native tool safety: the OpenAI adapter emits an
`agent_updated_stream_event` during normal non-tool streaming and directly
places the SDK class instance in `model_trace.detail`. The factory then wraps
that adapter with the new admission service, so a normal safe update terminates
the consumer-facing stream before later text can be delivered.

## findings_by_severity

### critical

None.

### high

1. **The correction blocks ordinary OpenAI Agents SDK streaming.** The
   admission algorithm intentionally rejects a custom class instance when no
   classified finding is detected, because hidden/private state cannot be
   proven inspectable. That conservative rule is internally coherent, but the
   existing OpenAI adapter sends safe SDK event classes directly as detail.
   Independent probes against the installed package reproduced rejection for
   `RunAgentUpdatedStreamEvent` and `RunItemStreamEvent`; the former is a
   normal non-tool model-stream event. This violates the A2 requirement that
   ordinary outputs remain behavior-compatible. The current focused tests use
   plain synthetic detail and therefore do not exercise the actual adapter
   shape.

2. **A driver can bypass error-cause admission by throwing an admission-error
   instance.** `rethrowAdmittedDriverError` immediately rethrows any
   `RuntimeDriverMaterialAdmissionError`, which is necessary for errors created
   by the wrapper but also trusts the same class when supplied by the delegate.
   A value-bearing non-enumerable cause therefore crosses the Agent Runtime
   boundary unchanged. This violates the complete driver-error and cause-chain
   admission requirement.

### medium

1. **Stable prompt-injection evidence still exposes regular-expression
   source.** Removal behavior remains compatible, but the hook reason includes
   `matched.source` rather than a stable value-free reason code. This fails the
   explicit revalidation requirement that stable evidence embed neither
   matched values nor regex source and remains an A2 acceptance blocker.

### low / informational

None beyond the residual risks below.

## non_leak_proof

### Proven

- Candidate secret-bearing literals in the authorized files are confined to
  explicitly synthetic test fixtures.
- Corrected classifier validation normalizes decision, finding, category,
  reason, and count fields without returning classifier-owned material.
- Original malformed-classifier, hostile getter, non-string, reflection,
  proxy, non-enumerable class, Error, cause-chain, accessor, and cycle probes
  emit only stable categories and codes.
- Unsafe own/prototype/symbol getters were never invoked in the probes.
- Default detected-secret errors, labels, downstream fakes, and serialized
  evidence contain no matched synthetic value.
- No snapshot or generated evidence file was added.

### Not proven / false

- A preconstructed admission-error instance can carry classified material in
  its cause across the boundary unchanged.
- Prompt-injection evidence contains regex source rather than only stable
  reason metadata.
- Safe SDK class rejection is value-free, but it prevents compatibility and
  therefore cannot count as a successful non-leaking admission design.

No matched fixture or regex source is reproduced in this report.

## compatibility

### Preserved

- Ordinary Korean/English tool-result identity.
- Stable non-sensitive tool errors.
- Safe plain driver event identity.
- Safe plain driver result identity.
- Safe inspectable Error identity.
- Existing prompt-injection content removal.
- Secret-over-prompt-injection precedence.
- Existing content-size truncation.
- Local curl and browser success/failure convergence on one result hook.
- Driver selection, surface, capability, and configuration shape.

### Broken

- Ordinary OpenAI Agents SDK streaming through the actual factory-wrapped
  adapter, beginning with a safe agent-updated event.
- Safe SDK run-item detail projection for handoff and tool-call event shapes.
- Complete Error cause-chain admission for delegate-supplied admission-error
  instances.
- Stable value/regex-free prompt-injection evidence.

## A2_revalidation_recommendation

**FAIL / RETURN FOR A SECOND BOUNDED OWNER CORRECTION.**

The first adversarial correction successfully closes the three originally
reported generic-shape gaps and restores package lint, but it does not satisfy
the complete A2 contract. A second correction must:

1. preserve ordinary installed SDK events, preferably by projecting
   provider-owned classes into a bounded, plain, owner-admitted detail shape
   before the generic wrapper rather than permissively trusting hidden class
   state;
2. distinguish wrapper-created stable admission errors from delegate-supplied
   objects or reinspect all error cause/message material before rethrow;
3. replace regex-derived prompt-injection reasons with a stable reason code;
   and
4. add focused regressions for actual installed SDK event representatives,
   admission-error cause chains, and regex-free evidence.

Normalizing OpenAI SDK event detail appears to require an additional provider
adapter path beyond the current authorized A2 file set. Under the fan-in stop
condition, the owner/coordinator must explicitly authorize that bounded
scope expansion rather than hiding it in application policy or Gateway
recomputation. No public contract, Gateway policy, provider registration,
MCP, grant, or capability activation is required.

**G2 remains deferred.** This failed A2 revalidation does not authorize A1,
A3, A4, Phase 3, Track B, P1-P4, provider-native tools, MCP, credentials,
shell, network, external actions, or distributed A2A.

## residual_risks

- Pattern detection still has unavoidable false-positive and false-negative
  limits; provenance-aware tainting remains later hardening.
- JavaScript cannot portably prove the absence of hidden private state in an
  arbitrary class or transparent proxy. Safe adapter-owned projection is
  preferable to a broad class allow rule.
- Installed SDK class shapes may change across dependency updates; focused
  compatibility tests should construct the installed version's actual events.
- Provider-internal tool results can enter provider context before Agent
  Runtime observes an event. A2 does not close or claim that boundary, and
  provider-native tools plus MCP remain denied pending A3.
- A1 path/shell/network admission and A4 final-edge grant compatibility remain
  separate open vetoes.
- The shared worktree contains unrelated existing Gateway and Harness changes;
  follow-up validation must remain restricted to the explicitly authorized
  A2 paths.
