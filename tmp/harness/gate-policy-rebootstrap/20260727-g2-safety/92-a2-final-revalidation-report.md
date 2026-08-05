# A2 Final Correction Revalidation

## execution_provenance

- Validation role: independent, review-only validator of the second bounded
  A2 correction after `task_75cdf10fbda5`.
- Orca task: `task_e5375e34aeef`.
- Orca dispatch: `ctx_1b31dc43240a`.
- Validator terminal:
  `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9`.
- Coordinator terminal:
  `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`.
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`.
- Reviewed commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`.
- Validation completed: `2026-07-27T13:46:39+09:00`.
- Toolchain: Node `v22.23.1`, npm `10.9.8`.
- Installed compatibility target:
  `@openai/agents@0.11.6` / `@openai/agents-core@0.11.6`.
- Authorization: review only. This validator changed no product, test, plan,
  prior report, public contract, package entry, root configuration, or
  dependency material.

## evidence_reviewed

- `AGENTS.md`
- `docs/architecture/project-structure.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- Shared safety evidence:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/00-shared-evidence.md`
- Agent Runtime hard-safety finding:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/10-agent-runtime-hard-safety-finding.md`
- G2 safety fan-in:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/80-g2-safety-fan-in-report.md`
- Original implementation report:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/20-a2-implementation-report.md`
- First adversarial correction report:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/21-a2-adversarial-correction-report.md`
- SDK compatibility correction report:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/22-a2-sdk-compatibility-correction-report.md`
- Failed first validation and revalidation:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/90-a2-validation-report.md`
  and
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/91-a2-revalidation-report.md`
- Complete authorized A2 source/test diff, installed OpenAI Agents event and
  run-item implementations, package entries, and focused test coverage.

## authorized_diff_audit

The complete A2 product/test diff consists of these eight Agent Runtime files:

1. `domain/tooling/secret-bearing-material-policy.ts`
2. `domain/tooling/tool-guard-policy.ts`
3. `application/runtime-driver-event-admission.ts`
4. `adapters/outbound/model-execution/local-tool-context.ts`
5. `adapters/outbound/model-execution/agent-runtime-driver-factory.ts`
6. `adapters/outbound/model-execution/openai-agents-runtime-driver.ts`
7. `test/chat-runtime-context.test.ts`
8. `test/agent-runtime-driver.test.ts`

The sixth path is the explicit second-correction expansion recorded in report 22. `application/runtime-policy-hooks.ts` was authorized by the original
fan-in but remains unchanged.

The SDK projection helper is exported only from its internal adapter module so
the relative focused test can exercise it. It is not re-exported from the
package root, `./inbound`, `./read-model`, `./runtime-orchestration`, or
`./composition`, and the package export map is unchanged.

No A2 diff touches Agent Runtime public entries or package manifest, Gateway
source, provider registration, MCP registration or connection, grants,
approval/configuration contracts, A1, A3, A4, Track B, P1-P4, root
configuration, dependency manifests, or lockfiles. The existing factory wraps
the selected driver but does not enable a surface or tool. Provider-native
tools, remote MCP, shell, network, credentials, external actions, and
distributed A2A remain denied or unselected.

The shared worktree contains unrelated pre-existing Gateway, Harness, plan,
and generated-evidence changes. They were excluded from the A2 diff review and
were not edited by this validator.

## commands_and_results

All Node commands ran after `nvm use 22`.

| Command or probe                                                                                   | Result                                                                                                      |
| -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Focused Agent Runtime tests: `test/chat-runtime-context.test.ts test/agent-runtime-driver.test.ts` | PASS; 2 files / 100 tests                                                                                   |
| Full Agent Runtime test suite                                                                      | PASS; 97 files / 907 tests                                                                                  |
| Agent Runtime `typecheck`                                                                          | PASS                                                                                                        |
| Agent Runtime `build`                                                                              | PASS                                                                                                        |
| Agent Runtime package lint with `--no-cache`                                                       | PASS; zero errors                                                                                           |
| Adjacent Gateway focused unified-stream and terminal-client tests                                  | PASS; 2 files / 4 tests                                                                                     |
| Adjacent Gateway `typecheck`                                                                       | PASS                                                                                                        |
| `npm run fitness`                                                                                  | PASS; governance, strict module documentation, plugin runtime contract, and Turbo fitness command completed |
| Installed SDK projection/admission probe                                                           | PASS; actual agent-update, tool-call, and handoff run-item class representatives                            |
| Adapter projection through material-admission wrapper probe                                        | PASS; two projected ordinary events crossed by identity, no raw SDK identity                                |
| Full malformed-classifier probe                                                                    | PASS; all three inconsistent shapes blocked on both tool and driver paths                                   |
| Getter/non-string/cause/cycle/stable-evidence probe                                                | PASS; zero unsafe getter calls and only value-free failures                                                 |
| Scoped synthetic fixture/value scan                                                                | PASS; 10 marker or `example.invalid` occurrences, all confined to the two focused tests                     |
| Authorized path/import/export/dependency audit                                                     | PASS                                                                                                        |
| `git diff --check`                                                                                 | PASS                                                                                                        |

The direct probes emitted only booleans, class names, counts, and stable result
codes. They did not print classified fixture material or detector
expressions.

## installed_sdk_compatibility

The independent probe instantiated the actual installed classes:

- `RunAgentUpdatedStreamEvent` with an actual `Agent`;
- `RunItemStreamEvent` containing `RunToolCallItem`; and
- `RunItemStreamEvent` containing `RunHandoffOutputItem`.

The adapter projection produced the existing Agent Runtime event kinds and
semantics:

- agent update became `model_trace` with the existing agent label;
- tool call became `tool_call` with the existing tool name and `running`
  status; and
- handoff became `model_trace` with the existing handoff label.

Every resulting `detail` had `Object.prototype` and contained only
adapter-owned string metadata. A descriptor-based recursive identity probe
found no reference to the raw SDK event, agent, run item, raw item, source
agent, or target agent in any projected event. Both direct
`RuntimeDriverMaterialAdmission.admitEvent` and a wrapped delegate stream/run
accepted the safe projections while preserving projected event identity.

All variable strings that appear outside detail are duplicated into admitted
detail:

- agent name for the agent label;
- tool name for the tool event; and
- provider event type, run-item event name, and run-item type used by the
  adapter projection.

The focused regression and independent synthetic agent-name probe confirm
that classified projected strings are stopped by generic
`driver_tool_detail` admission before egress. Raw SDK class identity is
therefore neither trusted by the generic walker nor exposed to downstream
consumers.

This is an ordinary non-tool streaming compatibility pass, not a claim about
provider-internal tool-result safety. Normal agent-update streaming is
preserved, and provider-native tools plus MCP remain denied pending A3.

## adversarial_matrix

| Required case                                 | Result | Evidence                                                        |
| --------------------------------------------- | ------ | --------------------------------------------------------------- |
| Redact with empty findings                    | PASS   | Tool and driver paths return stable classification failure      |
| Allow with findings                           | PASS   | Tool and driver paths return stable classification failure      |
| Finding-count mismatch                        | PASS   | Tool and driver paths return stable classification failure      |
| Throwing getters on every tool-result field   | PASS   | Focused regressions show zero calls and fixed replacement       |
| Runtime non-string tool-result fields         | PASS   | Fixed value-free failed replacement                             |
| Tool-result proxy/reflection failure          | PASS   | Stable classification failure; hostile error is not propagated  |
| Non-enumerable class detail                   | PASS   | Classified material blocks                                      |
| Structured/class-instance final output        | PASS   | Classified material blocks                                      |
| Error detail non-enumerable message           | PASS   | Classified material blocks                                      |
| Ordinary thrown Error cause chain             | PASS   | Classified cause is replaced by stable admission error          |
| Delegate-supplied admission-error cause chain | PASS   | Classified cause is reinspected and replaced                    |
| Safe delegate-supplied admission error        | PASS   | Original error identity is preserved                            |
| Own/prototype/symbol accessors                | PASS   | Rejected as uninspectable without invocation                    |
| Cyclic inspectable material                   | PASS   | Accepted by identity                                            |
| Throwing/revoked proxy and reflection traps   | PASS   | Contained behind stable unclassifiable evidence                 |
| Safe plain event/result/error                 | PASS   | Identity preserved                                              |
| Installed SDK custom classes                  | PASS   | Adapter-owned plain projection passes generic admission         |
| Prompt injection                              | PASS   | Fixed reason contains neither matched input nor detector detail |
| Secret plus prompt injection                  | PASS   | Stricter secret removal wins                                    |
| Existing content-size behavior                | PASS   | Focused and full package regressions remain green               |

The wrapper now separates delegate acquisition/iteration/run failures from
errors created by event or result admission. Consequently, a wrapper-created
admission failure retains its original category and reason, while every
delegate-supplied object—including an instance of
`RuntimeDriverMaterialAdmissionError`—is traversed before identity rethrow.

## findings_by_severity

### critical

None.

### high

None.

### medium

None.

### low

None.

### informational

- The internal SDK anti-corruption projection is intentionally coupled to the
  installed event/run-item contract. The focused actual-class regression is
  the compatibility tripwire for a future SDK update.
- Generic arbitrary custom classes remain fail closed. This is the correct A2
  posture because private or accessor-backed state cannot be proven
  inspectable; known provider classes must be normalized at their adapter
  boundary.

## non_leak_proof

- The classifier exposes only validated rule id, field category, reason code,
  decision, and count. Malformed classification structures are normalized to
  stable failure and never copied.
- All current tool-result fields are collected through own data descriptors.
  Getter, type, prototype, symbol, unknown-field, and reflection failures
  produce a fixed replacement that contains no input material.
- Driver traversal covers enumerable and non-enumerable own data,
  `Error.message`, recursive `Error.cause`, arrays, structured output, and
  cycles. Own/prototype accessors and symbol/function/bigint or failed
  reflection shapes reject without permissive property reads.
- Independent probes recorded zero unsafe getter calls.
- The delegate-supplied admission-error cause probe proved that classified
  nested cause material is replaced and absent from serialized error evidence
  and the replacement message. The corresponding safe error retained
  identity.
- Prompt-injection evidence now uses one fixed reason code; neither matched
  content nor detector implementation detail is embedded in the reason.
- Exact installed SDK object identities do not occur in projected detail.
  Adapter-owned projected strings remain subject to the generic classifier.
- The scoped candidate scan found synthetic marker or reserved-example
  material only in the two focused tests, never in the six production files.
  No snapshot or generated evidence file was added.

No matched fixture value or detector expression is reproduced in this
report.

## compatibility

Preserved:

- ordinary Korean and English tool-result identity;
- stable non-sensitive error identity;
- safe plain driver event and run-result identity;
- fully inspectable cyclic material identity;
- actual installed OpenAI agent-update, tool-call, and handoff event behavior
  after adapter projection;
- normal non-tool model streaming past the agent-update event;
- prompt-injection removal, secret-first precedence, and content-size
  truncation;
- local curl and browser success/failure convergence on the same result hook;
- driver surface selection, configuration, capabilities, and failure shape;
  and
- adjacent Gateway consumption without recomputation or contract change.

Intentionally not claimed:

- provider-internal result admission before Agent Runtime receives a provider
  event;
- provider-native or MCP host enforcement;
- path, shell, redirect, DNS, or network admission; or
- execution-time grant compatibility.

Those remain A1, A3, and A4 work or denied capabilities and do not weaken the
bounded A2 result.

## A2_final_revalidation

**PASS.**

The second bounded correction closes every blocker from report 91: ordinary
installed SDK events are normalized to bounded plain metadata before generic
admission, delegate-supplied admission errors no longer bypass cause-chain
inspection, and prompt-injection evidence is stable and expression-free. The
complete adversarial matrix, owning-package checks, adjacent-consumer checks,
fitness, fixture scan, scope audit, and diff integrity are green.

This is acceptance of the internal A2 secret-result admission slice only.
**G2 remains deferred** pending the separate A1, A3, and A4 vetoes and any
required owner/public decisions. The result does not authorize G3,
`development_open`, Track B, P1-P4, a provider, a tool, MCP, credentials,
network, shell, external action, grant, or distributed A2A.

## residual_risks

- Pattern-based secret detection retains unavoidable false-positive and
  false-negative limits; provenance-aware handling remains later hardening.
- A future OpenAI Agents SDK class or field change requires the adapter
  compatibility regression and bounded owner review to stay green.
- JavaScript cannot portably prove hidden private state in arbitrary classes
  or fully identify transparent proxies. Unknown classes remain fail closed.
- Provider-internal tool results can enter provider context before Agent
  Runtime observes an event. A2 does not close or claim that boundary.
- A1 input/path/shell/network admission, A3 provider/MCP host enforcement, and
  A4 final-edge grant compatibility remain open G2 vetoes.
