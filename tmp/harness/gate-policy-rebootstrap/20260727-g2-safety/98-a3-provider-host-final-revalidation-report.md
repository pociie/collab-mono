# A3 Provider-Host Final Revalidation

## packet_status

`RETURN`

The complete report-42/report-43 A3 state is not independently acceptable.
All source-managed suites, exact-version checks, strict CLI grammar checks,
SDK/MCP construction checks, A1/A2 regressions, adjacent Gateway checks, and
architecture checks pass. However, an independent malformed-readiness probe
found that `requireProviderHostReady` can expose an exception thrown by a
hostile decision field or empty-array `length` trap instead of replacing it
with stable value-free enforcement evidence.

This is a high-severity failure of the report-42 claim that malformed or
inconsistent readiness material fails closed through the fixed
`ProviderHostEnforcementError`. A3 remains
`implemented_awaiting_bounded_correction`; G2 remains deferred.

## execution_provenance

- Execution mode: Orca orchestration, independent read-only validation.
- Task / dispatch: `task_848fa4a60e75` / `ctx_5b84009ef672`.
- Validator terminal:
  `term_47d959cf-6885-4dbb-98d3-9ba9405cab01`.
- Coordinator after runtime reconnection:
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
- No model request, MCP call, provider network request, DNS query, public
  network request, credential use, or external action was performed.

## authority_and_evidence_reviewed

- `AGENTS.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- A1 provider-host grammar implementation and final acceptance: reports `36`
  and `97`
- A2 final acceptance: report `92`
- A3 readiness, initial return, internal implementation, and legacy closure:
  reports `40`, `41`, `42`, and `43`
- The complete report-42 internal enforcement/CLI/SDK/MCP source and focused
  tests
- The complete report-43 legacy OpenAI/Strands factory closure and focused
  tests
- Installed OpenAI Agents/Core and Strands package metadata and local
  Claude/Ollama version output

The active plan keeps A3 under independent validation and keeps G2 deferred.
Reports 97 and 92 remain the accepted A1 and A2 authorities.

## exact_owner_diff_audit

The reviewed A3 production surface is:

1. `application/model-execution/provider-host-enforcement.ts`
2. `adapters/outbound/model-execution/provider-host-mechanism-attestation.ts`
3. `adapters/outbound/model-execution/cli/cli-model-adapter.ts`
4. `adapters/outbound/model-execution/cli/claude-cli-model-adapter.ts`
5. `adapters/outbound/model-execution/cli/codex-cli-model-adapter.ts`
6. `adapters/outbound/model-execution/cli/ollama-cli-model-adapter.ts`
7. `adapters/outbound/model-execution/cli-workflow-ai-client.ts`
8. `adapters/outbound/model-execution/workflow-ai-client-factory.ts`
9. `adapters/outbound/model-execution/openai-agents-runtime-driver.ts`
10. `adapters/outbound/model-execution/openai-agents-workflow-ai-client.ts`
11. `adapters/outbound/model-execution/strands-agents-runtime-driver.ts`
12. `adapters/outbound/framework/openai-agents/mcp-server-registry.ts`
13. `adapters/outbound/framework/strands/mcp-client-registry.ts`
14. `adapters/outbound/framework/openai-agents/agent-factory.ts`
15. `adapters/outbound/framework/strands/agent-factory.ts`

The reviewed focused test surface is:

- `test/provider-host-enforcement.test.ts`
- `test/provider-host-mcp-registration.test.ts`
- `test/cli-workflow-ai-client-dip.test.ts`
- `test/agent-runtime-driver.test.ts`
- `test/workflow-declaration-runners.test.ts`
- `test/runtime-host-invocation-admission.test.ts`
- the unchanged report-40 selection/projection/Codex focused tests

Provider-host symbols occur only in Agent Runtime internal application,
adapter, and focused-test files. They are absent from Agent Runtime package
entries and composition exports, Chat Gateway, root configuration, the module
boundary map, manifests, lockfiles, and capability registries. The only
manifest currently modified in the shared worktree is the earlier
Chat Gateway G0B package manifest; it is outside and unrelated to the A3
owner diff.

## accepted_invariants

### Empty decision and rejection shape

- The generated declaration file retains
  `EmptyProviderHostAllowlist = readonly []`.
- `providerHostReady` creates frozen ready decisions with separately frozen
  runtime `nativeToolAllowlist: []` and `mcpAllowlist: []`.
- Helper-generated rejected decisions contain `wouldBlock: true`, the fixed
  policy/mechanism/reason vocabulary, and no provider output or input value.
- Valid helper-generated ready and rejected decisions preserve their intended
  behavior.

The malformed-decision consumer gap described below prevents acceptance of
the complete invariant.

### Claude and Ollama mechanism/command behavior

- Installed local mechanism inventory matches the pinned contract:
  Claude `2.1.178 (Claude Code)` and Ollama
  `ollama version is 0.31.1`.
- Exact supported output uses only `claude_version_probe` or
  `ollama_version_probe`, exact `['--version']`, the admitted
  `CliCommandRunner`, canonical cwd/sandbox, no stdin, and no explicit caller
  environment.
- The adapter snapshots its executable once. An independent environment-drift
  probe confirmed that all later probe/model commands retained the original
  executable and exact sandbox identity.
- Readiness runs before local context preparation and before the first visible
  CLI stream event. A rejected text call and rejected stream iterator produced
  zero runner/model calls and zero visible events.
- Missing, drifted, and unreadable Claude/Ollama output produced six fixed
  failures after exactly six version probes and zero model calls.
- Claude text, structured, and repair use exactly:

  ```text
  -p
  --tools ""
  --safe-mode
  --strict-mcp-config
  --mcp-config {}
  ```

- Claude stream uses exactly the fixed streaming prefix, the same strict
  disable suffix, and only canonical `--add-dir <root>` pairs.
- Ollama text, structured, repair, and stream all use exactly:

  ```text
  run
  --nowordwrap
  --think=<low|medium|high>
  --experimental=false
  --experimental-websearch=false
  --experimental-yolo=false
  <model>
  <option-safe-prompt>
  ```

- The independent adapter matrix covered all eight Claude/Ollama generation
  paths. A1 focused coverage continues to reject missing, reordered, legacy,
  provider-enabling, unknown, and option-like alternatives.

### Codex fail-closed behavior

- `createWorkflowAIClientForModel` rejects Codex CLI/cloud-signin before
  reading or constructing a runner/client.
- `createAgentRuntimeDriverForModel` propagates the same selected-surface
  rejection without executing fallback metadata.
- Direct Codex `CliWorkflowAIClient` text and stream attempts reject before a
  probe, process, local-context runner call, or visible event.
- The independent counter probe recorded zero factory runner reads, zero
  process/probe calls, zero events, and zero fallback execution.

### SDK construction

- Installed metadata resolves exactly:
  `@openai/agents@0.11.6`,
  `@openai/agents-core@0.11.6`, and
  `@strands-agents/sdk@1.4.0`.
- Version metadata is read on every attestation; no ready result is cached.
- The unified OpenAI runtime driver checks both OpenAI packages immediately
  before `new Agent` and passes explicit `tools: []` and `mcpServers: []`.
- The OpenAI workflow client rechecks both packages immediately before every
  `new Agent` and passes both explicit empty arrays.
- The unified Strands driver rechecks Strands immediately before `new Agent`
  and passes explicit `tools: []`.
- The legacy OpenAI factory rejects named MCP before construction, rechecks
  versions before construction/clone, supplies both explicit empty arrays,
  descriptor-safely verifies returned arrays, and prevents nonempty source or
  result registration from crossing clone.
- The legacy Strands factory rejects supplied MCP clients before construction,
  rechecks versions before construction/reconstruction, supplies explicit
  `tools: []`, verifies own empty MCP/tool registry state, and prevents
  malformed/nonempty source or result registration from crossing
  reconstruction.
- Constructor/clone/reconstruction exceptions are normalized to fixed
  registration evidence in the legacy factories.

### MCP zero-connect boundary

- Both registries invoke `requireEmptyProviderHostMcpNames` at function entry,
  before registry lookup, projection, config/environment inspection,
  transport/server/client construction, DNS/process/network behavior, or
  `connect`.
- Every named declaration rejects regardless of missing, blocked,
  requires-approval, enabled, or malformed downstream projection state.
- Registry proxies record zero reads after a named declaration.
- Empty declarations retain empty active/failed results and idempotent
  close/disconnect behavior.
- Malformed array reflection is contained by the MCP-name helper with stable
  registration evidence.

## high_finding

### H1 — hostile readiness material escapes stable value-free enforcement

Location:

- `application/model-execution/provider-host-enforcement.ts:79-99`

`requireProviderHostReady` reads `decision.decision`,
`decision.policyVersion`, `decision.mechanism`, both allowlist properties,
both array `.length` values, and a rejected decision's `reason` directly.
Those reads are not inside a reflection containment boundary. Although
TypeScript callers normally supply the union type, the attestation seam is an
injectable runtime adapter boundary and cannot assume that foreign JavaScript
material obeys its declared shape.

An independent Node 22 built-code matrix supplied eight ready/rejected-shaped
objects with one hostile accessor or empty-array proxy trap each:

1. `decision` accessor;
2. `policyVersion` accessor;
3. `mechanism` accessor;
4. `nativeToolAllowlist` accessor;
5. empty native allowlist with a hostile `length` trap;
6. `mcpAllowlist` accessor;
7. empty MCP allowlist with a hostile `length` trap; and
8. rejected `reason` accessor.

Observed result:

```text
cases=8
accepted=0
stable ProviderHostEnforcementError=0
value-bearing exception escapes=8
```

The unsafe values are not included in this report. Every case rejected, but
all eight exposed the hostile exception type/message rather than the fixed
`provider host enforcement blocked` failure with `wouldBlock: true`. This
violates the strict value-free evidence contract and the report-42 malformed
readiness claim. Existing focused tests cover only normal helper-created
decisions and therefore do not detect this boundary.

## findings_by_severity

### critical

None.

### high

- H1: hostile/accessor-backed readiness material can escape stable value-free
  enforcement evidence.

### medium

None beyond H1's missing source-managed adversarial coverage.

### low

None.

### informational

- SDK empty-registration inspection intentionally depends on the pinned
  installed SDK layouts. Future version/layout drift remains fail closed and
  requires a new reviewed mechanism fixture.
- Provider-internal behavior beyond the explicit pinned empty-registration
  mechanisms is not claimed.

## commands_and_results

All authoritative Node commands ran under Node `v22.23.1` and npm `10.9.8`.

| Validation                                                          | Result                                                              |
| ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Report-40 focused A3 matrix plus legacy closure and A1 focused file | PASS, 9 files / 137 tests                                           |
| Report-30 A1/A2 matrix                                              | PASS, 6 files / 174 tests                                           |
| Full Agent Runtime suite                                            | PASS, 100 files / 980 tests                                         |
| Agent Runtime typecheck                                             | PASS                                                                |
| Agent Runtime build                                                 | PASS                                                                |
| Agent Runtime lint `--no-cache`                                     | PASS                                                                |
| Adjacent Gateway unified-stream/terminal-client tests               | PASS, 2 files / 4 tests                                             |
| Adjacent Gateway typecheck                                          | PASS                                                                |
| `npm run fitness`                                                   | PASS                                                                |
| Installed local Claude/Ollama version probes                        | PASS, exact pinned output; no model/public network                  |
| Installed OpenAI/Core/Strands metadata probe                        | PASS, exact pinned versions                                         |
| Independent eight-path strict argv/executable/sandbox matrix        | PASS                                                                |
| Independent missing/drift/unreadable zero-model matrix              | PASS, 6 probes / 0 model calls / 6 stable failures                  |
| Independent Codex zero-call/fallback matrix                         | PASS, 0 runner reads / 0 process calls / 0 events                   |
| Independent malformed-readiness matrix                              | **FAIL**, 8 cases / 0 stable replacements / 8 value-bearing escapes |
| Public/export/Gateway/dependency/capability scan                    | PASS for the A3 owner diff                                          |
| Production fixture/non-leak scan                                    | PASS outside H1's runtime exception escape                          |
| `git diff --check`                                                  | PASS                                                                |

The full A1 file continues to cover strict HTTP/CONNECT grammar, DNS and
remote pinning, response/tunnel/connection/idle/lease bounds, established
HTTP abort coupling, late connector quarantine, live close, curl proxy
enforcement, Chromium route ordering, redirect/subresource denial, browser
cleanup, and WS/WSS denial. The full suite and report-30 matrix preserve A2
event/result admission and value-free failure behavior.

## compatibility_and_scope

Preserved:

- supported exact-version Claude/Ollama ordinary text, structured, repair, and
  stream behavior behind readiness;
- supported exact-version unified and legacy OpenAI/Strands ordinary empty
  model construction;
- empty MCP declarations;
- A1 network/lifecycle behavior;
- A2 event/result admission;
- adjacent Gateway consumption without recomputation or contract change; and
- strict single-surface selection without fallback execution.

Intentionally rejected:

- Codex CLI;
- legacy or provider-enabling Claude/Ollama argv;
- missing/drifted/unreadable CLI or SDK versions;
- named MCP;
- nonempty native tool/MCP registration;
- malformed/unverifiable SDK registration; and
- capability, approval, development-open, or fallback laundering.

H1 does not add capability, but it prevents acceptance because the rejection
evidence itself is not safely contained.

No A3 change adds a public package path, package export, socket/payload field,
Gateway behavior, root configuration, dependency, manifest, lockfile,
capability registry entry, A4 grant behavior, Track B feature, or P1-P4
behavior.

## exact_minimal_correction_scope

Return only these two Agent Runtime files to one serialized owner:

1. `application/model-execution/provider-host-enforcement.ts`
2. `test/provider-host-enforcement.test.ts`

Required bounded correction:

- inspect the readiness object and every required field through own data
  descriptors inside one containment boundary;
- inspect array length through its own data descriptor rather than direct
  `.length`;
- reject missing, inherited, accessor-backed, proxy-trapped, wrong-type,
  nonempty, or otherwise unverifiable material with the fixed
  `ProviderHostEnforcementError`;
- preserve a valid helper-created rejected decision's stable reason without
  reading an accessor;
- never copy a hostile exception, property value, provider output, or
  registration value into the replacement;
- add source-managed cases for all eight independent hostile shapes and assert
  fixed name/message/policy/mechanism/reason/`wouldBlock`, zero accessor
  leakage, and preservation of valid ready/rejected behavior.

No attestation, CLI adapter/client, SDK driver/factory, MCP registry, A1/A2,
Gateway, public/export, manifest/dependency, plan, or root file is needed.
If the correction cannot remain inside this pair, stop and return a new scope
decision rather than widening A3.

After correction, rerun:

```sh
npm --prefix apps/components/core-domain/agent-runtime test -- --run \
  test/provider-host-enforcement.test.ts \
  test/provider-host-mcp-registration.test.ts \
  test/cli-workflow-ai-client-dip.test.ts \
  test/codex-cli-model-adapter.test.ts \
  test/agent-runtime-driver.test.ts \
  test/agent-execution-selection.test.ts \
  test/runtime-tool-projection.test.ts \
  test/workflow-declaration-runners.test.ts \
  test/runtime-host-invocation-admission.test.ts
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run build
npm --prefix apps/components/core-domain/agent-runtime run lint -- --no-cache
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts \
  adapters/inbound/cli/terminal-chat-client.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm run fitness
git diff --check
```

The hostile matrix must then report eight stable replacements and zero
value-bearing escapes.

## stop_condition_audit

| Stop condition                                                          | Result        |
| ----------------------------------------------------------------------- | ------------- |
| Malformed readiness always becomes stable value-free evidence           | **Fired: no** |
| CLI probe or strict argv requires runner/A1 widening                    | No            |
| Codex reaches probe/process/client/fallback                             | No            |
| Named MCP reaches lookup/construction/connect                           | No            |
| SDK drift reaches Agent construction                                    | No            |
| Empty registration is implicit or reintroduced by clone/reconstruction  | No            |
| A1 network/lifecycle or A2 admission regresses                          | No            |
| Public/export/Gateway/dependency/capability/A4/Track B expansion occurs | No            |

## recommendation

**RETURN A3 for the exact two-file malformed-readiness correction above.**

Reports 42 and 43 establish the intended strict empty provider-host posture
and all ordinary compatibility/regression evidence remains green, but H1
means not all A3 high findings are closed. Do not pass A3, fan it into G2, or
activate any provider/capability until the correction is implemented and
independently revalidated. **G2 remains deferred.**
