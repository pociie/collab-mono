# A1 Provider-Host Grammar Final Revalidation

## execution_provenance

- execution_mode: `orca_orchestration`
- validation_role: independent, read-only validator of the three-file A1
  provider-host probe/strict-argv integration
- executor: `term_47d959cf-6885-4dbb-98d3-9ba9405cab01`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_fcd347786ed4` / `ctx_87e6ef63835d`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- validated_at: `2026-07-27T18:59:50+09:00`
- toolchain: Node `v22.23.1`, npm `10.9.8`
- selected_slice:
  `g2-track-a-a1-provider-host-probe-and-strict-argv-final-revalidation`
- review_mode: `read_only`
- recommendation: `PASS`
- enforcement_mode: `strict_only`
- policy_version: `g2-a1-v1`
- gate_state: `G2=defer`
- activation_scope: none
- product_feature_state: `P1-P4=not_selected`
- file_written:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/97-a1-provider-host-grammar-final-revalidation.md`

This validator changed no product source, test, plan, prior report, public
contract, package entry, Gateway source, root configuration, dependency,
lockfile, A2/A3/A4, Track B, or P1-P4 artifact. Installed executable
resolution used fake spawn only. No model process, provider request,
credential use, DNS query, public network, MCP host, or external action was
performed.

## authority_and_evidence_reviewed

- `AGENTS.md`
- active
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- A1 accepted baseline:
  `94-a1-correction-final-revalidation-report.md`
- A1 HTTP lifecycle acceptance:
  `95-a1-http-abort-final-revalidation-report.md`
- A2 final acceptance:
  `92-a2-final-revalidation-report.md`
- A3 readiness:
  `40-a3-provider-host-readiness-report.md`
- A3 stop-condition return:
  `41-a3-provider-host-implementation-report.md`
- three-file A1 integration:
  `36-a1-provider-host-grammar-integration-report.md`
- current A1 policy, admission, unchanged runner/provider adapters, and
  focused test

Reports 94 and 95 remain the accepted A1 safety/network/lifecycle baseline.
Report 92 remains the accepted A2 event/result admission baseline. Report 41
is the controlling obstruction and exact contract for this serialized A1
prerequisite: fixed version probes must use the admitted runner, and only the
strict-disable Claude/Ollama model argv may pass.

## exact_three_file_diff_audit

The integration is confined to:

1. `apps/components/core-domain/agent-runtime/domain/tooling/runtime-host-invocation-policy.ts`
2. `apps/components/core-domain/agent-runtime/application/runtime-host-invocation-admission.ts`
3. `apps/components/core-domain/agent-runtime/test/runtime-host-invocation-admission.test.ts`

The domain policy adds two internal profile values, their executable
bindings, exact version-probe grammar, and the exact report-41 Claude/Ollama
strict-disable grammars. The application admission layer recognizes those
two profiles and maps them to no provider-specific ambient environment keys.
The focused test adds positive fake-spawn, negative zero-spawn, installed
resolution, strict grammar, legacy adapter rejection, and canonical stream
path coverage.

The existing `NodeCliCommandRunner` is unchanged by this integration. Its
`run` and `stream` paths both call `RuntimeHostInvocationAdmission` before
the only `spawn` edge and pass `shell: false`. The two changed production
files contain no `node:child_process`, `execFile`, or `spawn` reference.

The new profile symbols occur only in the domain policy, application
admission, and focused test. They do not occur in Agent Runtime package
exports, composition entries, Chat Gateway, root configuration, dependency
manifests, lockfiles, the boundary map, provider registration, MCP
registration, grants, or capability registries. No new runner, public,
Gateway, dependency, or capability surface exists.

## exact_probe_contract

`claude_version_probe` accepts only the resolved `claude` executable and
`ollama_version_probe` accepts only the resolved `ollama` executable. Each
accepts exactly:

```text
--version
```

Both profiles require:

- policy version `g2-a1-v1`;
- descriptor-safe command material;
- a present canonical sandbox with at least one admitted read root;
- canonical executable entrypoint/target proof;
- an admitted canonical cwd;
- `providerNativeTools: disabled`;
- `stdin === undefined`; and
- `env === undefined`.

The probe environment is produced only after admission from the existing
descriptor-snapshotted common allowlist plus canonical path constraints.
The profile-specific environment allowlists are empty, so Anthropic, Ollama,
OpenAI, proxy, Node-option, and arbitrary caller keys are not inherited.

An independent built-code fake-child probe recorded:

- exactly `2` positive spawns;
- canonical executables `/usr/bin/claude` and `/usr/bin/ollama`;
- exact argv `['--version']` for both;
- canonical cwd `/workspace/project`;
- `shell: false`;
- admitted environment keys only `LANG` and narrowed `PATH`;
- provider credential/environment key count `0`; and
- child-stdin write count `0`.

The child stdin pipe was closed normally by the unchanged runner, but no
stdin payload was admitted or written.

## negative_zero_spawn_matrix

The independent runner probe exercised `11` rejected commands:

1. wrong executable;
2. missing version argument;
3. extra version argument;
4. nonempty stdin;
5. empty explicit environment object;
6. provider-bearing explicit environment;
7. missing sandbox;
8. provider-native tools allowed;
9. stale policy version;
10. accessor-backed argv; and
11. accessor-backed command profile.

Result:

- negative spawn count: `0`;
- hostile getter calls: `0`;
- failure message: fixed `runtime host invocation blocked`;
- retained reason codes: only stable category codes; and
- synthetic rejected material absent from serialized failures.

The focused source-managed test additionally preserves wrong
entrypoint/canonical-target mismatch, symlink escape, missing/unknown
profile, shell executable, unknown option, provider-enabling model options,
option-like prompt, and invalid environment rejection on both runner edges.
Every negative fake-host counter remains zero.

## strict_model_argv_contract

### Claude

Text, structured, and repair accept exactly:

```text
-p
--tools ""
--safe-mode
--strict-mcp-config
--mcp-config {}
```

Stream accepts exactly:

```text
-p
--verbose
--output-format stream-json
--include-partial-messages
--tools ""
--safe-mode
--strict-mcp-config
--mcp-config {}
[--add-dir <canonical-admitted-path>]*
```

No suffix other than complete `--add-dir` pairs is accepted. Admission
canonicalizes every operand and then re-evaluates the command against the
canonical sandbox. The focused regression rewrites the source operand to its
proved canonical path, while the symlink-escape regression remains denied
before spawn.

### Ollama

All model paths accept exactly:

```text
run
--nowordwrap
--think=<low|medium|high>
--experimental=false
--experimental-websearch=false
--experimental-yolo=false
<bounded non-option model>
<bounded option-safe prompt>
```

The independent policy matrix admitted the exact Claude text, Claude stream,
Ollama, and preserved Codex control shapes. It denied legacy Claude, legacy
Ollama, incomplete Claude path pairs, unknown Claude suffixes,
provider-enabling Claude tools, provider-enabling Ollama flags, and
option-like Ollama prompts.

No permissive dual grammar exists. Unknown, extra, reordered, missing, true,
bare, or provider-enabling flags remain blocked.

## fail_closed_adapter_interval

**Classification: intentional, bounded, strict fail-closed compatibility
interval.**

The current Claude adapter still emits bare `['-p']` for text/structured/
repair and a legacy stream form that omits the required empty-tool/safe-mode/
empty-MCP suffix. Its provider-tools-allowed stream branch still contains
provider-enabling flags. The current Ollama adapter still emits the legacy
five-argument form without the three explicit false flags.

Final A1 therefore rejects current Claude and Ollama model commands before
spawn. This is the exact report-41 safety choice, not a regression masked by
fallback:

- the two fixed read-only version-probe shapes are available to later A3
  attestation;
- legacy Claude/Ollama model execution remains unavailable;
- no provider-enabling form is temporarily accepted;
- no `development_open` exception exists;
- no fallback is introduced; and
- ordinary Claude/Ollama availability may resume only after serialized A3
  emits the accepted strict grammar following exact mechanism attestation.

Codex grammar was not expanded. Report 40's later A3 requirement to reject
Codex before probe/model/fallback remains separate and unchanged.

## preserved_A1_A2_and_compatibility_matrix

| Required behavior                                       | Result | Evidence                                                              |
| ------------------------------------------------------- | ------ | --------------------------------------------------------------------- |
| Exact probes use admitted runner before spawn           | PASS   | Positive fake spawn and 11-case independent zero-spawn matrix         |
| Probe executable/cwd/sandbox are canonical              | PASS   | Direct capture plus entrypoint/target and path-focused tests          |
| Probe has no stdin, explicit env, or provider secrets   | PASS   | Zero writes; explicit env rejects; only `LANG`/`PATH` captured        |
| Exact Claude strict model grammar only                  | PASS   | Direct allow/deny matrix and focused tests                            |
| Exact Ollama strict model grammar only                  | PASS   | Direct allow/deny matrix and focused tests                            |
| Claude stream path stays canonical                      | PASS   | Canonical rewrite passes; symlink escape has zero spawn               |
| Legacy/provider-enabling/unknown shapes deny            | PASS   | Direct matrix and legacy adapter source-managed regression            |
| Codex A1 grammar remains unchanged                      | PASS   | Direct preserved control, report-30 matrix, Codex focused tests       |
| A1 network/proxy/browser lifecycle remains unchanged    | PASS   | Complete 60-test A1 file and 967-test Agent Runtime suite             |
| A2 event/result admission and ordering remain unchanged | PASS   | Report-30 matrix and full Agent Runtime suite                         |
| Adjacent Gateway consumption remains unchanged          | PASS   | Gateway focused tests and typecheck                                   |
| No public/export/dependency/capability expansion        | PASS   | Scoped symbol, import/export, manifest, Gateway, and capability scans |

The preserved A1 focused file includes the accepted HTTP/CONNECT grammar,
pinning, bounds, abort coupling, curl no-bypass, browser route/cleanup, and
Chromium WebSocket denial controls from reports 94 and 95. The report-30
matrix preserves Codex behavior and A2 driver/result admission.

## commands_and_results

All authoritative commands ran after:

```text
source /Users/judangs/.nvm/nvm.sh
nvm use 22
```

Toolchain:

```text
node --version
npm --version
```

Result: PASS; Node `v22.23.1`, npm `10.9.8`.

Independent built-code probe:

```text
npm --prefix apps/components/core-domain/agent-runtime run build
node --input-type=module <fake-child probe/grammar matrix>
```

Result: PASS; `2` exact positive spawns, `0` stdin writes, `11` negative
cases with `0` spawn and `0` getter calls, `4` strict grammar controls
allowed, and `7` legacy/enabling/unknown shapes denied.

Focused A1:

```text
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts
```

Result: PASS; `1` file / `60` tests.

Installed resolution without model invocation:

```text
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts \
  -t 'resolves installed Claude and Ollama probe entrypoints without a model call'
```

Result: PASS; `1` selected / `59` skipped. The real installed paths were
resolved, but the process edge was replaced with fake spawn and accepted
only `['--version']`; no provider or model was invoked.

Report-30 matrix:

```text
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts \
  test/runtime-filesystem-sandbox.test.ts \
  test/cli-workflow-ai-client-dip.test.ts \
  test/codex-cli-model-adapter.test.ts \
  test/chat-runtime-context.test.ts \
  test/agent-runtime-driver.test.ts
```

Result: PASS; `6` files / `174` tests.

Full Agent Runtime:

```text
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run build
npm --prefix apps/components/core-domain/agent-runtime run lint -- --no-cache
```

Result: PASS; full suite `98` files / `967` tests; typecheck, build, and lint
completed with zero errors.

Adjacent Gateway:

```text
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts \
  adapters/inbound/cli/terminal-chat-client.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
```

Result: PASS; `2` files / `4` tests and typecheck.

Repository and integrity:

```text
npm run fitness
git diff --check
```

Result: PASS; governance, strict module documentation, plugin runtime
contract, Turbo fitness entrypoint, and whitespace validation completed.

Scoped scans proved:

- the new profiles occur only in the exact three files;
- the two production files contain no process primitive or synthetic fixture
  value;
- no Agent Runtime public export or package subpath exposes the profiles;
- no Gateway, package manifest, lockfile, root config, boundary-map,
  dependency, or capability reference was added; and
- the adapter sources still emit legacy forms, confirming the intended
  fail-closed interval rather than unreviewed A3 enablement.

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

- Version stdout is not trusted or interpreted by A1. Exact output parsing,
  version matching, and the decision to emit a strict model command belong to
  the later A3 attestation owner.
- The intentional fail-closed interval temporarily makes current
  Claude/Ollama model adapters unavailable. This is safer than a dual grammar
  and is required by report 41.
- A1 acceptance does not establish provider-internal enforcement, SDK/MCP
  empty construction, or execution-time grant compatibility. Those remain A3
  and A4 responsibilities.

## stop_condition_audit

| Stop condition                                         | Result |
| ------------------------------------------------------ | ------ |
| Probe requires runner modification or general spawn    | No     |
| Probe admits stdin or explicit caller environment      | No     |
| Probe inherits provider credentials                    | No     |
| A malformed/accessor/sandbox/tools case reaches spawn  | No     |
| Strict grammar admits a legacy or enabling alternative | No     |
| Canonical stream path or symlink safety regresses      | No     |
| Codex, A1 network, or A2 behavior regresses            | No     |
| Public/export/Gateway/dependency/capability expands    | No     |
| A3/A4, Track B, P1-P4, or `development_open` activates | No     |

No stop condition fired and no correction scope is required.

## recommendation

**PASS the bounded three-file A1 provider-host probe/strict-argv
integration.**

The integration closes report 41's A1 prerequisite without reopening reports
94 or 95 and without disturbing report 92. It authorizes only fixed
host-invocation shapes; it does not activate a provider or pass G2. The next
serialized owner may redispatch the bounded A3 implementation, preserving
the fail-closed interval until exact Claude/Ollama mechanism attestation and
strict argv emission are independently accepted. **G2 remains deferred.**
