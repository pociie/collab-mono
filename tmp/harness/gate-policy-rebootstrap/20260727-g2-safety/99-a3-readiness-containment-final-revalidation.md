# A3 Readiness Containment Final Revalidation

## packet_status

`PASS`

The exact report-98 H1 correction is independently accepted. Every original
hostile readiness case and every additional malformed decision/allowlist
control now becomes fixed value-free `ProviderHostEnforcementError` evidence.
The accepted report-43 A3 implementation and all report-98 green behavior
remain intact.

This passes the bounded A3 readiness-containment correction only. G2 remains
deferred for A4 and final safety fan-in; no provider, MCP, tool,
`development_open`, Track B, or P1-P4 capability is activated.

## execution_provenance

- Execution mode: Orca orchestration, independent read-only validation.
- Task / dispatch: `task_d8c0a3d5eb13` / `ctx_b0821ee26c32`.
- Validator terminal:
  `term_47d959cf-6885-4dbb-98d3-9ba9405cab01`.
- Coordinator:
  `term_6fc0f0da-fd44-479b-9d2c-050360d04b6f`.
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`.
- Baseline commit recorded by the governing packets:
  `6e86d98054b9519833d67aa66eeb4f639274bfb1`.
- Validation date: `2026-07-27`.
- Toolchain: Node `v22.23.1`, npm `10.9.8`.
- Review mode: read-only. No product, test, plan, prior report, public
  contract, Gateway, root configuration, dependency, manifest, lockfile, A1,
  A2, A4, Track B, or P1-P4 file was edited.
- Sole materialized file: this report.
- No model request, MCP call, provider network request, public network
  request, credential use, or external action was performed.

## authority_and_evidence_reviewed

- `AGENTS.md`
- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- A3 internal implementation and legacy factory closure: reports `42` and
  `43`
- H1 independent return: report `98`
- Exact correction implementation packet: report `44`
- Final source/test state:
  - `application/model-execution/provider-host-enforcement.ts`
  - `test/provider-host-enforcement.test.ts`
- Preserved report-43 product/test surface exercised by the report-40 matrix
  and full Agent Runtime suite

The active plan authorizes only the two-file hostile-readiness correction and
keeps G2 deferred.

## exact_two_file_diff_audit

The correction is confined to:

1. `apps/components/core-domain/agent-runtime/application/model-execution/provider-host-enforcement.ts`
2. `apps/components/core-domain/agent-runtime/test/provider-host-enforcement.test.ts`

The production correction:

- changes `requireProviderHostReady` to accept runtime material as `unknown`;
- adds the closed stable rejection-reason set;
- performs all decision and allowlist inspection inside one `try`/`catch`
  containment boundary;
- uses only `Reflect.getPrototypeOf`, `Reflect.getOwnPropertyDescriptor`, and
  `Reflect.ownKeys` for foreign material;
- requires exact own data fields and exact object/array prototypes;
- validates array length from its own data descriptor rather than direct
  property access;
- preserves a validated rejected decision's stable reason only after leaving
  the containment boundary; and
- replaces every malformed/reflection failure with
  `provider_host_material_malformed`.

The focused test adds the original eight H1 cases, revoked/inherited/prototype
controls, exact-key controls, array-shape controls, wrong-type controls, and
valid ready/rejected compatibility controls.

No correction symbol occurs in Agent Runtime public entries or composition,
Chat Gateway, root configuration, the boundary map, package manifests,
lockfiles, dependencies, or capability registries. The earlier modified Chat
Gateway package manifest remains unrelated shared-worktree state.

## descriptor_containment_audit

No foreign decision or allowlist property is read before containment:

1. `decision` is first checked for non-null object shape.
2. Its prototype is inspected through `Reflect.getPrototypeOf` inside the
   catch-all.
3. Each required field is obtained only through an own property descriptor
   that must contain a data `value`; getters/setters are never invoked.
4. Exact decision key sets come from `Reflect.ownKeys`.
5. A ready allowlist must be a genuine array with exact `Array.prototype`.
6. Exact allowlist keys must be only `length`.
7. Length must be an own numeric data descriptor with value `0`.
8. Rejected `reason` and `wouldBlock` use the same own-data snapshot and are
   checked against closed values.
9. Any proxy/prototype/own-key/descriptor operation that throws is caught
   before its exception or value can cross the boundary.

The only value that exits the containment block is a validated stable
rejection reason. A malformed decision cannot choose the mechanism or reason
of its replacement: the error uses the trusted expected mechanism and fixed
`provider_host_material_malformed`.

## independent_adversarial_matrix

The emitted Node 22 build was exercised directly without provider/model
execution.

### Original report-98 eight cases

1. `decision` accessor;
2. `policyVersion` accessor;
3. `mechanism` accessor;
4. native allowlist accessor;
5. native empty-array `length` descriptor trap;
6. MCP allowlist accessor;
7. MCP empty-array `length` descriptor trap; and
8. rejected `reason` accessor.

### Additional malformed cases

- revoked decision proxy;
- inherited decision fields;
- null/wrong decision prototype;
- extra decision string field;
- extra decision symbol;
- extra allowlist string field;
- extra allowlist symbol;
- extra allowlist accessor;
- wrong allowlist prototype;
- sparse/nonempty array;
- allowlist own-key proxy trap;
- revoked allowlist proxy;
- non-array allowlist;
- unknown decision kind;
- unknown rejected reason;
- `wouldBlock: false`;
- missing `wouldBlock`; and
- extra rejected-decision field.

### Results

```text
original hostile cases = 8
additional malformed cases = 18
stable malformed replacements = 26
hostile getters invoked = 0
contained descriptor/own-key traps = 3
hostile markers escaped = 0
value-bearing exceptions escaped = 0
valid helper ready = pass
valid helper rejected reason = preserved
```

The descriptor/own-key proxy traps were intentionally reached to exercise the
reflection catch-all; their exceptions and markers were fully contained.
Neither `String(error)` nor serialized evidence contained a hostile marker.

Every malformed result had exactly:

- class/name: `ProviderHostEnforcementError`;
- message: `provider host enforcement blocked`;
- policy: `provider-host-empty-v1`;
- mechanism: trusted expected `openai_agents_sdk`;
- reason: `provider_host_material_malformed`; and
- `wouldBlock: true`.

The valid helper-created ready decision passed. The valid helper-created
rejected decision produced the same fixed error while preserving only
`provider_host_version_unknown`.

## source_managed_and_regression_results

All authoritative commands ran under Node `v22.23.1` and npm `10.9.8`.

| Validation                                                | Result                                         |
| --------------------------------------------------------- | ---------------------------------------------- |
| Focused `provider-host-enforcement.test.ts`               | PASS, 1 file / 17 tests                        |
| Report-40 A3/A1 matrix including report-43 legacy closure | PASS, 9 files / 149 tests                      |
| Full Agent Runtime suite                                  | PASS, 100 files / 992 tests                    |
| Agent Runtime typecheck                                   | PASS                                           |
| Agent Runtime build                                       | PASS                                           |
| Agent Runtime lint `--no-cache`                           | PASS                                           |
| Adjacent Gateway unified-stream/terminal-client tests     | PASS, 2 files / 4 tests                        |
| Adjacent Gateway typecheck                                | PASS                                           |
| `npm run fitness`                                         | PASS                                           |
| Independent built-code readiness matrix                   | PASS, 26 malformed / 26 stable / 0 leaks       |
| Installed Claude/Ollama inventory                         | PASS, exact `2.1.178` / `0.31.1` output        |
| Installed OpenAI/Core/Strands metadata                    | PASS, exact `0.11.6` / `0.11.6` / `1.4.0`      |
| Correction symbol/public/export/Gateway scan              | PASS, symbols confined to exact two-file scope |
| Production marker/non-leak scan                           | PASS                                           |
| Dependency/manifest scan                                  | PASS for correction; no relevant edit          |
| `git diff --check`                                        | PASS                                           |

The report-40 matrix includes the A1 focused host/network/lifecycle file,
provider-host CLI/MCP enforcement, SDK driver behavior, legacy
clone/reconstruction closure, selection, projection, and Codex fail-closed
tests. The full Agent Runtime suite preserves A2 event/result admission.

## report_98_green_evidence_preserved

- Claude/Ollama exact-version probes still use only the admitted runner and
  exact immutable executable/sandbox command profile.
- Readiness still precedes local context, model calls, and visible CLI stream
  events.
- Missing, drifted, and unreadable versions still perform only the fixed
  probe and make zero model/tool/MCP calls.
- All Claude/Ollama text, structured, repair, and stream argv remain the
  report-36 strict grammar.
- Codex remains zero-probe, zero-client/process, and zero-fallback.
- OpenAI Agents/Core `0.11.6` and Strands `1.4.0` checks remain immediately
  before unified and legacy Agent construction.
- Explicit empty OpenAI tools/MCP and Strands tools remain enforced across
  constructors, OpenAI clones, and Strands reconstruction.
- Named MCP remains rejected before lookup, construction, or connect; empty
  declarations remain compatible.
- A1 host/network/lifecycle and A2 event/result admission remain green.
- Adjacent Gateway behavior remains unchanged and does not recompute
  readiness.

The correction changes only validation of foreign readiness material. It does
not alter CLI, SDK, MCP, A1, A2, public, Gateway, dependency, or capability
behavior.

## findings_by_severity

### critical

None.

### high

None. Report-98 H1 is closed.

### medium

None.

### low

None.

### informational

- Exact plain decision objects and exact dense empty arrays are intentional.
  A future representation change fails closed and requires a reviewed
  contract update.
- Provider-internal behavior beyond the pinned empty-registration mechanisms
  remains outside this bounded proof.

## stop_condition_audit

| Stop condition                                              | Result |
| ----------------------------------------------------------- | ------ |
| Any original H1 case escapes stable evidence                | No     |
| Any added malformed case invokes a getter or leaks a marker | No     |
| Valid ready or rejected helper compatibility regresses      | No     |
| A property is read before descriptor containment            | No     |
| Correction requires a third source/test file                | No     |
| CLI/SDK/MCP/A1/A2 behavior regresses                        | No     |
| Public/export/Gateway/dependency/capability scope expands   | No     |
| A4, Track B, P1-P4, or `development_open` is activated      | No     |

## recommendation

**PASS the exact two-file A3 hostile-readiness containment correction and
close report-98 H1.**

The accepted report-43 A3 implementation and all report-98 green evidence are
preserved with no high or medium finding. This result may feed the future G2
safety fan-in, but it does not pass G2 by itself. **G2 remains deferred for A4
and final fan-in.**
