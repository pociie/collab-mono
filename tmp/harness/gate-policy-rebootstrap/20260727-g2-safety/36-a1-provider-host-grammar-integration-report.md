# A1 Provider/Host Grammar Integration

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_902be2fb-f491-418b-99af-962d7375325f`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_c9a4e0ce57ba` / `ctx_671638ada3c7`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- completed_at: `2026-07-27T18:53:05+09:00`
- toolchain: Node `v22.23.1`, npm `10.9.8`
- selected_slice:
  `g2-track-a-a1-provider-host-probe-and-strict-argv-grammar`
- enforcement_mode: `strict_only`
- policy_version: `g2-a1-v1`
- gate_state: `G2=defer`
- capability_state: unchanged; no provider, model, tool, MCP, network,
  credential, grant, external action, development-open exception, Track B,
  or P1-P4 capability was activated

## outcome

**IMPLEMENTED** the serialized three-file A1 prerequisite returned by report 41.

The existing internal A1 command-admission contract now recognizes exact
Claude and Ollama version probes and the exact strict-disable Claude/Ollama
model argv that the subsequent A3 owner must emit. The existing
`NodeCliCommandRunner` was not changed: it already applies
`RuntimeHostInvocationAdmission` before spawn and fixes `shell: false`.

The slice intentionally creates a fail-closed compatibility interval. Current
legacy Claude and Ollama adapters still emit their old bare argv, and final A1
now rejects those model commands until the serialized A3 follow-up emits the
new admitted strict shapes after exact mechanism attestation. No permissive
dual grammar, fallback, or development-open exception was introduced.

## authority_and_evidence

- `AGENTS.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- active
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- A1 accepted findings:
  `94-a1-correction-final-revalidation-report.md` and
  `95-a1-http-abort-final-revalidation-report.md`
- A2 final acceptance:
  `92-a2-final-revalidation-report.md`
- A3 readiness and stop-condition return:
  `40-a3-provider-host-readiness-report.md` and
  `41-a3-provider-host-implementation-report.md`
- current final A1 policy, admission, runner, provider adapters, and focused
  test

Reports 94 and 95 remain the accepted A1 network/lifecycle baseline. Report
92 remains the accepted A2 result/event admission baseline. This integration
adds only command profiles and closed argv languages; it does not alter the
accepted network proxy, browser, tool-result, or runtime-driver behavior.

## exact_files

Product:

1. `apps/components/core-domain/agent-runtime/domain/tooling/runtime-host-invocation-policy.ts`
2. `apps/components/core-domain/agent-runtime/application/runtime-host-invocation-admission.ts`

Focused test:

3. `apps/components/core-domain/agent-runtime/test/runtime-host-invocation-admission.test.ts`

Evidence:

4. `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/36-a1-provider-host-grammar-integration-report.md`

No runner, CLI adapter, A3 enforcement/attestation file, public entry, export,
package manifest, lockfile, Gateway, root configuration, dependency, provider
registration, MCP, grant, A2, A4, Track B, or P1-P4 file was edited.

## implemented_semantics

### Fixed version-probe profiles

Two internal `RuntimeHostInvocationProfile` values were added:

- `claude_version_probe`
- `ollama_version_probe`

Each profile:

- targets only the corresponding `claude` or `ollama` executable identity;
- accepts exactly `['--version']`;
- rejects missing, extra, reordered, or unknown arguments;
- rejects every stdin value;
- rejects every explicit environment object, including `{}`;
- requires the existing descriptor-safe sandbox snapshot;
- requires `providerNativeTools: 'disabled'`;
- requires canonical executable entrypoint/target proof;
- requires canonical admitted cwd and at least one canonical read root;
- inherits only the existing curated common environment;
- inherits no Anthropic/Ollama credential or provider-specific environment;
- uses the unchanged stable value-free
  `RuntimeHostInvocationAdmissionError`; and
- can reach a process only through the existing admitted runner.

No Codex probe profile was added. Per reports 40 and 41, the future A3 slice
must reject Codex before probe, model process, or fallback.

### Closed Claude grammar

Claude text, structured, and repair commands now accept only:

```text
-p
--tools ""
--safe-mode
--strict-mcp-config
--mcp-config {}
```

Claude stream commands now accept only:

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

`--add-dir` remains a classified path pair. Every operand is canonicalized
before the final policy decision and must remain inside an admitted read root.
Missing operands, unknown suffixes, legacy bare `-p`, `--tools default`,
permission-auto variants, and malformed empty-MCP shapes reject.

### Closed Ollama grammar

Ollama now accepts only:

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

The model remains bounded and non-option/path-like. The prompt remains
bounded and cannot begin with `-`. Legacy five-argument commands, true/bare
experimental flags, unknown flags, malformed model/prompt material, and
option-like prompts reject.

### Policy and environment consistency

The internal version remains `g2-a1-v1` across policy, admission input, the
unchanged runner contract, and tests. This avoids an unauthorized runner edit
or public version change.

`PROFILE_ENVIRONMENT_KEYS` contains explicit empty entries for both probes,
and the admission profile guard recognizes exactly the two new values. The
model profile environment behavior is unchanged. Probe commands may receive
the existing descriptor-snapshotted common material such as narrowed `PATH`,
but no provider-specific key and no caller-supplied override.

## focused_zero_host_evidence

The focused matrix proves:

- exact Claude and Ollama probes each reach one fake spawn through
  `NodeCliCommandRunner`;
- fake spawn sees the canonical executable, exact `['--version']`, canonical
  cwd, `shell: false`, and only curated common environment;
- wrong executable, missing/extra argument, stdin, empty or provider-bearing
  explicit environment, missing sandbox, enabled provider tools, and stale
  policy cause zero spawn;
- an entrypoint whose canonical target differs by installed packaging is
  accepted only when the filesystem proof matches;
- a mismatched entrypoint/target proof causes zero spawn;
- actual installed Claude and Ollama entrypoint resolution is exercised with
  fake spawn and exact `['--version']`, so neither provider nor a model is
  launched;
- the strict Claude text/stream and Ollama forms admit;
- legacy generated Claude/Ollama forms and provider-enabling variants make
  zero spawn;
- a canonical Claude stream path is rewritten to its proved canonical
  operand; a symlink escape remains denied before spawn; and
- failure evidence remains the fixed message plus profile, category, reason
  code, and finding count, without rejected values.

The two production files contain no `node:child_process`, `execFile`, or
`spawn` reference. The only process mechanism remains the separately owned
existing runner; this slice creates no general host primitive.

## validation_results

All authoritative commands used Node `v22.23.1` and npm `10.9.8`.

| Validation                                      | Result                                              |
| ----------------------------------------------- | --------------------------------------------------- |
| Focused A1 file                                 | PASS; 1 file / 60 tests                             |
| Report-30 six-file matrix                       | PASS; 6 files / 174 tests                           |
| Full Agent Runtime suite                        | PASS; 98 files / 967 tests                          |
| Agent Runtime typecheck                         | PASS                                                |
| Agent Runtime build                             | PASS                                                |
| Agent Runtime lint with `--no-cache`            | PASS; zero errors                                   |
| Installed Claude/Ollama probe-resolution filter | PASS; 1 selected / 59 skipped; fake spawn only      |
| Adjacent Gateway focused tests                  | PASS; 2 files / 4 tests                             |
| Adjacent Gateway typecheck                      | PASS                                                |
| `npm run fitness`                               | PASS                                                |
| New-symbol scope scan                           | PASS; only the three authorized Agent Runtime files |
| Production process-primitive scan               | PASS; no match                                      |
| Public/Gateway/export scope scan                | PASS; no match                                      |
| Production synthetic fixture/value scan         | PASS; no match                                      |
| Trailing-whitespace scan                        | PASS; no match                                      |
| `git diff --check`                              | PASS                                                |

Commands:

```text
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts

npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts \
  test/runtime-filesystem-sandbox.test.ts \
  test/cli-workflow-ai-client-dip.test.ts \
  test/codex-cli-model-adapter.test.ts \
  test/chat-runtime-context.test.ts \
  test/agent-runtime-driver.test.ts

npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run build
npm --prefix apps/components/core-domain/agent-runtime run lint -- --no-cache

npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts \
  -t "resolves installed Claude and Ollama probe entrypoints without a model call"

npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts \
  adapters/inbound/cli/terminal-chat-client.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm run fitness
git diff --check
```

A whole-file non-authoritative Prettier check reports the existing untracked
A1 source/test files as nonconforming. No formatting write was run because it
would rewrite the complete accepted A1 files and violate the no-incidental-
churn constraint. Package lint, the scoped trailing-whitespace scan, and
`git diff --check` are green; the report itself is checked separately.

## compatibility_and_interval

Preserved:

- exact policy version and unchanged runner input contract;
- shell-false, executable provenance, symlink, sandbox, cwd, path, environment,
  DNS, proxy, redirect, browser, connection, cancellation, and cleanup rules;
- Codex's current A1 command grammar, pending A3's separately owned static
  denial;
- A2 event/result admission and its ordering;
- stable A1 error/evidence shape;
- public package and Gateway contracts; and
- no model/provider calls in validation.

Intentionally unavailable during the serialized interval:

- current Claude text/structured/repair/stream adapters, because they still
  emit bare or legacy tool-enable-compatible argv; and
- current Ollama text/structured/repair/stream adapters, because they still
  omit the three explicit false flags.

This is the report-41 fail-closed choice. The follow-up A3 owner must:

1. inject/use `NodeCliCommandRunner` for the exact version probes;
2. match only Claude `2.1.178` and Ollama `0.31.1`;
3. emit exactly the admitted strict model argv on every path;
4. reject Codex before any probe or model call;
5. preserve the accepted A2 wrapper and single-surface/no-fallback behavior;
   and
6. independently validate before ordinary Claude/Ollama availability is
   restored.

No compatibility claim is made for the legacy provider behavior during this
interval. Allowing it would reopen the A3 provider-host veto.

## stop_condition_audit

| Stop condition                                        | Result |
| ----------------------------------------------------- | ------ |
| Runner edit required                                  | No     |
| Public/export/Gateway/root/dependency change required | No     |
| General process capability required                   | No     |
| Probe needs provider credentials or caller env        | No     |
| Closed exact grammar cannot express required flags    | No     |
| A negative fake host counter increments               | No     |
| A1 network/lifecycle regression                       | No     |
| A2 result/event regression                            | No     |
| A3/A4 or a product capability activated               | No     |

No task stop condition fired.

## residual_risk_and_next_gate

- A3 enforcement is not implemented. The probe profiles authorize only a
  fixed read-only mechanism shape; they do not attest or trust version output
  on their own.
- Current Claude/Ollama model execution is deliberately unavailable until the
  serialized A3 emitter and exact-version consumer land and pass independent
  validation.
- The installed executable test proves path/provenance resolution with fake
  spawn, not provider behavior.
- Provider-internal behavior remains outside A1 and must be closed by A3's
  exact supported mechanisms and invariant empty allowlists.
- A4 execution-time grant compatibility remains unresolved.

**A1 provider-host grammar prerequisite: IMPLEMENTED, pending independent
validation. G2 remains deferred.** The only next owner action is the
serialized A1 validation and then the bounded A3 follow-up; no capability is
active.
