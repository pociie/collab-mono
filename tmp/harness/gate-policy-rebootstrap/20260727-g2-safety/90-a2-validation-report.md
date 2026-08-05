# A2 Agent Runtime Secret-Result Admission Validation

## execution_provenance

- Validation role: independent, review-only validator of the completed A2
  Agent Runtime slice.
- Orca task: `task_43df3288d174`.
- Orca dispatch: `ctx_164aab6910f7`.
- Validator terminal:
  `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9`.
- Coordinator terminal:
  `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`.
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`.
- Reviewed commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`.
- Validation completed: `2026-07-27T13:07:00+09:00`.
- Toolchain: Node `v22.23.1`, npm `10.9.8`.
- Authorization: review only. This validator changed no product, test, plan,
  public contract, package export, root configuration, or prior packet.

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
- A2 implementation report:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/20-a2-implementation-report.md`
- Parent G2 contract fan-in:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/80-g2-fan-in-report.md`
- Complete authorized A2 Agent Runtime source/test diff.

## authorized_diff_and_boundary_review

The A2 product slice contains seven changed Agent Runtime files:

1. `domain/tooling/secret-bearing-material-policy.ts`
2. `domain/tooling/tool-guard-policy.ts`
3. `application/runtime-driver-event-admission.ts`
4. `adapters/outbound/model-execution/local-tool-context.ts`
5. `adapters/outbound/model-execution/agent-runtime-driver-factory.ts`
6. `test/chat-runtime-context.test.ts`
7. `test/agent-runtime-driver.test.ts`

`application/runtime-policy-hooks.ts` was authorized but unchanged. The new
classifier and driver admission files are imported only by owner-internal
source and focused tests; no Agent Runtime index, public subpath, package
manifest, public port, or composition export changed.

The shared worktree also contains pre-existing G0B Chat Gateway and Phase 1
Harness changes. They were excluded from the A2 product review and were not
edited by this validator. No A2 hunk changes Gateway, provider registration,
MCP behavior, grants, A1 input/network admission, A3 host enforcement, A4
approval compatibility, P1-P4, root configuration, dependency manifests, or
lockfiles.

## commands_and_results

All Node commands ran after `nvm use 22`.

| Command or probe                                                                                   | Result                                                                                                              |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Focused Agent Runtime tests: `test/chat-runtime-context.test.ts test/agent-runtime-driver.test.ts` | PASS; 2 files / 88 tests                                                                                            |
| Full Agent Runtime test suite                                                                      | PASS; 97 files / 895 tests                                                                                          |
| Agent Runtime `typecheck`                                                                          | PASS                                                                                                                |
| Agent Runtime `build`                                                                              | PASS                                                                                                                |
| Adjacent Chat Gateway focused tests: unified runtime text stream and terminal chat client          | PASS; 2 files / 4 tests                                                                                             |
| Chat Gateway `typecheck`                                                                           | PASS                                                                                                                |
| `npm run fitness`                                                                                  | PASS; governance, strict module documentation, plugin runtime contract, and Turbo fitness completed                 |
| `git diff --check`                                                                                 | PASS                                                                                                                |
| Prettier check for the two new source files                                                        | PASS                                                                                                                |
| Secret-candidate scan over the seven A2 files                                                      | PASS for fixture hygiene; 7 candidate-bearing lines, all explicitly synthetic and all in the two focused test files |
| Adversarial runtime admission probe                                                                | FAIL; reproduced the three high-severity contract gaps below without printing matched material                      |
| Agent Runtime package lint                                                                         | FAIL; 2 `require-yield` errors in newly added test generators                                                       |

A supplemental whole-package Prettier check is not a usable slice gate in this
worktree: it reports broad pre-existing style drift, including generated
`dist/**`, across 1,183 files. A check limited to all seven A2 files also
reported whole-file style warnings in five pre-existing files; the two new
source files pass. No product/source formatter was run with `--write`; only
this validation report was formatted.

## findings_by_severity

### critical

None.

### high

1. **An inconsistent classifier result can admit material that the classifier
   marked for redaction.** Both `DefaultToolGuardPolicy` and
   `RuntimeDriverMaterialAdmission` decide solely from `findings.length`. The
   internal classifier interface can legally return `decision="redact"` with
   an empty findings array and zero count; the tool result then returns
   `allow`, and a driver text event reaches the downstream consumer unchanged.
   The exact A2 contract requires malformed or unclassifiable classification
   to fail closed. Admission must validate the consistency of decision,
   findings, and count before using the result.

2. **Tool-result accessor failure can escape as a raw, value-bearing error.**
   `secretDecisionFor` reads `content`, `summary`, and `error` while building
   its field list outside the classification `try` block. A throwing getter
   therefore bypasses the stable
   `secret_material_classification_failed` result and propagates the original
   error. The adversarial probe proved that the original error message crosses
   the call boundary. A plain runtime non-string field does fail closed, but
   getter/property-access failure does not satisfy the no-value-in-errors
   contract.

3. **Driver traversal does not cover all class, structured-output, or `Error`
   material.** Recursive traversal uses `Object.values`, so non-enumerable own
   properties and prototype accessors are not inspected. A class instance
   carrying classified material in a non-enumerable property passed in both a
   tool-call detail and structured final output, and an `Error` object in tool
   detail passed because its message is non-enumerable. Separately, thrown
   `Error` handling checks only `message`; a safe message with classified
   material in `cause` is rethrown unchanged. Enumerable getter failure does
   correctly become a stable classification-failed error, but the uncovered
   shapes violate the requirement that tool detail, final output, and driver
   error material cannot escape before the Agent Runtime boundary.

### medium

1. The package lint command fails on two newly added empty async generator test
   fixtures (`require-yield`). This does not create the admission bypasses, but
   the affected package validation set is not fully green.

### low / informational

None beyond the residual risks below.

## non_leak_evidence

### Passing evidence

- The default classifier taxonomy covers the five required stable rule
  categories with synthetic test-only fixtures.
- The repository scan reports candidate-bearing literal lines only in the two
  focused tests; every such line carries an explicit synthetic marker.
- Default focused tests serialize hook decisions, admitted results, and driver
  errors without retaining the synthetic matched material.
- No regex source, matched substring, or raw value is returned in the default
  finding type, reason code, labels, snapshots, or downstream event fake.
- No snapshot file was added.
- Combined prompt-injection and classified material takes the stricter secret
  removal path; neither input survives.
- Default classifier exceptions and plain non-string tool-result fields
  produce stable value-free classification-failed evidence.

### Failing evidence

The static fixture scan and default tests do not prove the full A2 contract.
The adversarial probes used synthetic material and emitted only booleans; they
proved that:

- inconsistent redaction output is accepted by both admission paths;
- a tool-result getter's original error can escape;
- class/non-enumerable tool detail and structured output can reach a consumer;
- an `Error` used as tool detail can expose its non-enumerable message; and
- a thrown error's cause can leave Agent Runtime unchanged.

Accordingly, the requirement that no matched value appears in errors or
downstream material is **not proven and is false for these supported runtime
shapes**.

## compatibility_evidence

- Ordinary Korean/English tool results retain object identity.
- Stable non-sensitive errors remain unchanged.
- Existing prompt-injection removal tests pass.
- Existing size-cap behavior remains unchanged and passes.
- Safe stream events are yielded unchanged.
- Safe `run` results retain object identity.
- Safe thrown errors retain identity.
- Local curl success/failure and browser success/failure now converge on the
  same post-result hook before context assembly.
- The actual factory success edge wraps the selected CLI/OpenAI/Strands
  driver; selection, configuration, capabilities, and failure shape are
  unchanged.
- Content, summary, and error default-fixture coverage passes.
- Tool detail, model-trace detail, reasoning, text delta, output-created,
  final result output, and thrown error default-fixture coverage passes.

These passing compatibility checks do not override the high-severity malformed
and non-enumerable admission gaps.

## requirement_results

| Requirement                                                                   | Result                           | Evidence                                                                                            |
| ----------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------- |
| Synthetic classifier taxonomy                                                 | PASS                             | Static scan and focused taxonomy tests                                                              |
| No matched value or regex detail in evidence/errors/downstream material       | FAIL                             | Default fixtures pass, but getter error, class/non-enumerable detail/output, and error cause escape |
| Content/summary/error and local success/failure share admission               | PASS for ordinary/default shapes | Source ordering and focused tests                                                                   |
| Driver detail/reasoning/text/error/final output blocked before owner boundary | FAIL                             | Class/non-enumerable detail/output and error cause bypass                                           |
| Stricter prompt-injection/secret behavior wins                                | PASS                             | Focused combined test and source precedence                                                         |
| Classifier failure fails closed                                               | FAIL                             | Thrown classifier and plain non-string pass; inconsistent output and tool getter failure do not     |
| Ordinary output and existing size/injection compatibility                     | PASS                             | Focused and full package suites                                                                     |
| Provider-internal safety is not overclaimed                                   | PASS                             | Report/source boundary retains explicit exclusion                                                   |
| No public/export/Gateway/provider/MCP/grant/A1/A3/A4/P1-P4 change in A2       | PASS                             | Authorized path and import/export audit                                                             |
| Required validation is green                                                  | FAIL                             | Safety probes and package lint fail; tests, builds, typechecks, fitness, and diff check pass        |

## A2_recommendation

**FAIL / RETURN TO THE AGENT RUNTIME OWNER FOR A BOUNDED CORRECTION.**

The default happy-path and synthetic fixture suite is strong, but the exact A2
contract is not met. Before A2 can pass, the owner must:

1. reject inconsistent classifier outputs as classification failure;
2. contain all tool-result property access and replacement behind stable,
   value-free failure handling;
3. define and enforce traversal for class instances, non-enumerable
   properties, `Error.message`, and `Error.cause` without invoking unsafe
   accessors permissively; and
4. add adversarial regression tests while restoring package lint.

The correction can remain within the existing A2 owner-internal files and
requires no Gateway recomputation, public surface, provider registration, MCP,
grant, or capability activation.

**G2 remains deferred.** A2 failure does not authorize A1, A3, A4, Phase 3,
Track B, P1-P4, provider-native tools, MCP, credentials, shell, network, or
external actions.

## residual_risks

- Pattern classification has unavoidable false-positive and false-negative
  limits; provenance-aware tainting remains a later hardening need.
- Deep traversal needs explicit cycle, accessor, symbol, proxy, error-chain,
  and aggregate-size semantics to remain fail closed without denial-of-service
  surprises.
- Provider-internal tool results can enter provider context before Agent
  Runtime observes an event. A2 must not be described as closing that gap;
  provider-native tools and MCP remain denied pending A3.
- A1 path/shell/network admission and A4 final-edge grant compatibility remain
  open vetoes independently of this A2 result.
- The current shared worktree contains unrelated pre-existing Gateway and
  Harness changes, so future correction validation must continue to compare
  only the A2-authorized paths.
