# A3 legacy factory closure report

## packet_status

`IMPLEMENTED_AWAITING_INDEPENDENT_VALIDATION`

The report-42 minimal owner expansion is closed within its exact four-file
source/test scope. Both legacy SDK agent factories now enforce the internal
`provider-host-empty-v1` invariant before and after construction,
clone, or reconstruction. This packet does not pass or activate G2; G2 remains
deferred pending independent validation and A4/fan-in decisions.

## provenance

- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- A1 authority: reports 36 and 97
- A2 final authority: report 92
- A3 authority: readiness report 40, stop-condition return 41, and bounded
  implementation report 42
- Runtime inventory was checked against installed OpenAI Agents/Core `0.11.6`
  and Strands `1.4.0` object shapes.

## exact_scope

Modified:

1. `apps/components/core-domain/agent-runtime/adapters/outbound/framework/openai-agents/agent-factory.ts`
2. `apps/components/core-domain/agent-runtime/adapters/outbound/framework/strands/agent-factory.ts`
3. `apps/components/core-domain/agent-runtime/test/workflow-declaration-runners.test.ts`
4. `apps/components/core-domain/agent-runtime/test/runtime-host-invocation-admission.test.ts`
5. this report

No other product, test, plan, public/export, Gateway, root, dependency,
manifest, lockfile, A1 policy/runner, A2, A4, Track B, or P1-P4 file was edited
by this dispatch. The shared worktree contains earlier unrelated changes; they
were preserved.

## enforced_semantics

### OpenAI legacy agent construction

- `createBaseAgent` rejects any named MCP before the injected/default Agent
  constructor is called.
- Exact OpenAI Agents/Core readiness is re-attested immediately before
  construction.
- The constructor always receives explicit `tools: []` and `mcpServers: []`.
- The returned installed SDK instance must expose own data-array `tools` and
  `mcpServers` fields with exact zero lengths. Missing, accessor-backed,
  malformed, proxied, nonempty, or otherwise uninspectable state fails closed.
- `withWorkScope` and `withHandoffs` validate the source instance, re-attest,
  clone with explicit empty arrays, and validate the returned clone. They
  neither preserve nor reintroduce nonempty provider registration.
- Clone/constructor exceptions are replaced by stable value-free
  `provider_host_registration_unverifiable` evidence.

### Strands legacy agent construction

- `createStrandsAgent` rejects any supplied `McpClient` before the
  injected/default Agent constructor is called.
- Exact Strands readiness is re-attested immediately before construction.
- The constructor always receives `tools: []`.
- The returned installed SDK instance must have an own data-array
  `_mcpClients` of length zero and an own `_toolRegistry._tools` genuine Map
  with native size zero. The Map size is read with the native Map accessor,
  never through a caller getter.
- `withStrandsWorkScope` descriptor-safely extracts only the installed
  adapter-owned model, name, and system prompt, forces `tools: []`, re-attests
  immediately before reconstruction, then validates the returned instance.
- Nonempty, accessor-backed, malformed, proxy-trapped, or otherwise
  uninspectable source/result state fails closed with stable value-free
  evidence.

### stable failure contract

All rejection paths reuse the internal `ProviderHostEnforcementError`:

- message: `provider host enforcement blocked`
- policy: `provider-host-empty-v1`
- `wouldBlock: true`
- stable reason only, including
  `provider_host_allowlist_nonempty`,
  `provider_host_registration_unverifiable`, or exact-version rejection

No MCP name, tool object, accessor exception, version output, credential, URL,
environment, or model response is copied into evidence.

### final A1 compatibility assertion

The one stale temporary fail-closed-interval assertion was replaced without
altering adjacent A1 lifecycle or negative coverage. It now proves:

- generated Claude text uses the exact report-36 empty-tools/empty-MCP argv;
- generated Ollama text uses all three explicit experimental false flags;
- both final generated commands are admitted by A1;
- legacy bare Claude argv is denied; and
- a provider-enabling Ollama variant is denied.

## focused_zero_construction_and_compatibility_evidence

`workflow-declaration-runners.test.ts` now proves:

- nonempty OpenAI MCP input causes zero constructor calls;
- drifted OpenAI readiness causes zero constructor calls;
- proxy-trapped/malformed OpenAI registration causes zero constructor calls;
- nonempty OpenAI source registration causes zero clone calls;
- a clone that reintroduces MCP registration is rejected;
- accessor-backed OpenAI state is rejected without exposing the accessor
  exception;
- ordinary OpenAI empty construction, work-scope clone, and handoff clone
  preserve empty arrays;
- nonempty Strands MCP/tool input causes zero constructor calls;
- drifted Strands readiness causes zero constructor calls;
- accessor-backed Strands state causes zero reconstruction calls;
- a reconstruction that reintroduces an MCP client is rejected; and
- ordinary Strands empty construction and reconstruction pass explicit
  `tools: []` and retain empty internal registration.

## validation

All commands ran with Node `v22.17.0` and npm `10.9.2` unless noted.

| Check | Result |
| --- | --- |
| Focused expansion/A1 matrix: `workflow-declaration-runners`, `runtime-host-invocation-admission`, `provider-host-enforcement`, `provider-host-mcp-registration` | PASS, 4 files / 82 tests |
| Report-40 focused A3 matrix | PASS, 7 files / 64 tests |
| Full Agent Runtime suite | PASS, 100 files / 980 tests |
| Agent Runtime typecheck | PASS |
| Agent Runtime build | PASS |
| Agent Runtime lint `--no-cache` | PASS |
| Adjacent Gateway focused tests | PASS, 2 files / 4 tests |
| Adjacent Gateway typecheck | PASS |
| `npm run fitness` | PASS |
| `git diff --check` | PASS |
| Product fixture/value scan | PASS; no synthetic fixture values in either factory |
| Public export scan | PASS; no factory/enforcement export added |
| Dependency/manifest scan | PASS for this dispatch; no dependency or manifest edit |
| Installed local mechanism inventory | Claude `2.1.178`; Ollama `0.31.1`; OpenAI Agents/Core `0.11.6`; Strands `1.4.0` |

No model call or public-network request was made during the installed
mechanism inventory.

## compatibility

- Empty legacy workflow declarations remain constructible.
- OpenAI work-scope and handoff cloning retain their existing instructions,
  handoffs, and guardrails while registration stays explicitly empty.
- Strands work-scope reconstruction retains the installed model, name, and
  system prompt while registration stays explicitly empty.
- Final Claude/Ollama generated commands now align with the already accepted
  A1 grammar; legacy and provider-enabling alternatives remain denied.
- A2 driver event/result admission and the in-scope A3 CLI/SDK/MCP enforcement
  remain unchanged.

Intentional compatibility breaks:

- any legacy named MCP, inherited provider tool, stale SDK version, malformed
  registration shape, accessor-backed state, or unverifiable clone result now
  fails closed;
- Codex CLI and provider-enabling Claude/Ollama forms remain unavailable.

## stop_condition_audit

| Stop condition | Result |
| --- | --- |
| Factory closure requires another source/test file | No |
| Nonempty registration reaches an SDK constructor/clone/reconstruction in focused spies | No |
| Public/export/Gateway/dependency/root change required | No |
| A1 policy/runner or A2 change required | No |
| Capability activation or development-open exception required | No |
| Stable value-free rejection cannot be preserved | No |

## residual_risk_and_next_action

- Enforcement is intentionally pinned to inspected SDK internal shapes:
  OpenAI own `tools`/`mcpServers` arrays and Strands
  `_toolRegistry._tools`/`_mcpClients`. A future SDK layout or version change
  fails closed and requires a new reviewed attestation.
- The legacy framework path remains internal and has no supported public
  composition export; this slice closes its registration behavior rather than
  activating it.
- Provider-internal behavior beyond the explicit empty registration guarantee
  is not claimed.
- A3 is ready for independent validation, but G2 remains deferred pending that
  validation, A4 execution-time grant compatibility, and final safety fan-in.
