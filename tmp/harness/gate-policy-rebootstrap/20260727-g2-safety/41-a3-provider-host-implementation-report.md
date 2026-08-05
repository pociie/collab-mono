# A3 Provider/Host Implementation Return

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_902be2fb-f491-418b-99af-962d7375325f`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_e2734504d461` / `ctx_62e4302b4f77`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- completed_at: `2026-07-27T18:43:17+09:00`
- toolchain: Node `v22.23.1`, npm `10.9.8`
- selected_slice:
  `g2-track-a-a3-strict-empty-provider-host-allowlist`
- disposition: `DEFER_RETURN_TO_A1`
- gate_state: `G2=defer`
- capability_state: unchanged; no capability activation, development-open
  exception, provider tool enablement, MCP enablement, or fallback was added
- file_written:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/41-a3-provider-host-implementation-report.md`

## executive_finding

The A3 slice is **DEFERRED** under its explicit stop condition. Final A1 is
independently accepted by report 95, but the new A3 mechanisms require host
invocation shapes that final A1 does not currently admit:

1. a default `execFile(executable, ['--version'])` mechanism attestation would
   bypass `RuntimeHostInvocationAdmission` entirely; and
2. the proposed explicit Claude and Ollama disable arguments do not match the
   exact final A1 model-command grammar.

Proceeding would either create an unadmitted host side effect or cause every
supported Claude/Ollama request to fail at A1. Both outcomes violate reports
40 and 95 and the task's stop conditions. The tentative A3 source changes were
removed; no product or test edit from this dispatch is retained.

The smallest safe dependency is a serialized, three-file A1 integration slice.
After that slice receives its own validation and independent acceptance, A3
can be redispatched using the existing admitted CLI runner for fixed version
probes and using only model argv shapes that the revised A1 policy recognizes.

## authority_and_evidence_reviewed

- `AGENTS.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- active
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/00-shared-evidence.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/40-a3-provider-host-readiness-report.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/92-a2-final-revalidation-report.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/95-a1-http-abort-final-revalidation-report.md`
- current final A1 policy, admission, runner, adapters, factories, SDK drivers,
  MCP registries, and focused tests

Report 95 is the independent A1 PASS authority. Report 92 remains the final A2
PASS authority. This return does not reopen either accepted implementation;
it identifies a new A1 integration requirement introduced by the contemplated
A3 host mechanism.

## exact_contract_obstruction

### Unadmitted version probe

`runtime-host-invocation-policy.ts:1-5` defines only:

- `claude_model`
- `codex_model`
- `ollama_model`
- `curl_public_fetch`

`runtime-host-invocation-admission.ts:161-165` recognizes the same four
profiles. There is no strict fixed-shape Claude or Ollama version-probe
profile. A direct `execFile(executable, ['--version'])` therefore cannot be
represented as an A1-admitted invocation and would perform process resolution
and execution outside the accepted A1 path.

The current `NodeCliCommandRunner` is already the correct reusable mechanism:
`cli-command-runner.ts:233-248` calls `admitCommand` before `spawn` and fixes
`shell: false`. A3 must inject/use that runner for attestation rather than own
or call `execFile`, `spawn`, or another process primitive.

### Strict model argv mismatch

Final A1 admits exact argument languages:

- Claude text: only `['-p']`
  (`runtime-host-invocation-policy.ts:182-183`)
- Claude stream: the fixed `-p --verbose --output-format stream-json
--include-partial-messages` prefix followed only by `--add-dir <path>` pairs
  (`:184-199`)
- Ollama: exactly `run --nowordwrap --think=<level> <model> <prompt>`
  (`:218-230`)

Report 40 requires explicit host-native disabling on every supported command:

- Claude `2.1.178`: `--tools ''`, `--safe-mode`,
  `--strict-mcp-config`, and `--mcp-config '{}'`
- Ollama `0.31.1`: `--experimental=false`,
  `--experimental-websearch=false`, and `--experimental-yolo=false`

Those flags are deliberately rejected by the current closed A1 grammar.
Changing the A3 adapters alone cannot safely satisfy both policies. A1 must
first authorize the exact strict shapes, and A3 must then emit precisely those
shapes.

### Codex remains fail-closed

No Codex version probe or model grammar expansion is needed for this slice.
Report 40 requires Codex `0.145.0` to reject before probe, model process, or
fallback because a complete zero-tool/zero-MCP mechanism was not established.
A3 must preserve that zero-host-call rejection.

## minimal_A1_integration_owner_expansion

Exactly these existing final-A1 files are required:

1. `apps/components/core-domain/agent-runtime/domain/tooling/runtime-host-invocation-policy.ts`
2. `apps/components/core-domain/agent-runtime/application/runtime-host-invocation-admission.ts`
3. `apps/components/core-domain/agent-runtime/test/runtime-host-invocation-admission.test.ts`

### Policy owner change

Add two internal strict profiles:

- `claude_version_probe`
- `ollama_version_probe`

Each profile must admit only its targeted executable, exactly
`['--version']`, no stdin, no explicit environment override, a present
canonical sandbox/cwd/executable snapshot, and
`providerNativeTools: 'disabled'`. Any extra, missing, stale, accessor-backed,
uninspectable, or malformed material rejects with existing stable value-free
A1 evidence.

Extend the exact model grammars to recognize only these A3 strict shapes:

```text
Claude text/structured/repair:
  -p
  --tools ""
  --safe-mode
  --strict-mcp-config
  --mcp-config {}

Claude stream:
  -p
  --verbose
  --output-format stream-json
  --include-partial-messages
  --tools ""
  --safe-mode
  --strict-mcp-config
  --mcp-config {}
  [--add-dir <canonical-admitted-path>]*

Ollama text/structured/repair/stream:
  run
  --nowordwrap
  --think=<low|medium|high>
  --experimental=false
  --experimental-websearch=false
  --experimental-yolo=false
  <model>
  <option-safe-prompt>
```

The policy must continue rejecting provider-enabling alternatives, unknown
flags, prompt-like leading options, malformed path pairs, noncanonical paths,
and all unsupported profiles. The policy-version handling must remain
internally consistent between policy, admission, runner commands, and focused
tests; no public version field or export is needed.

### Admission owner change

Recognize the two new probe profiles and give them an explicit curated
environment mapping. The probe mapping must not inherit provider credentials
or wholesale `process.env`; only the current common, descriptor-snapshotted
non-provider environment needed for canonical executable/cwd/path operation
may be admitted. Existing executable provenance, symlink safety, descriptor
safety, sandbox, cwd, path-list, and path admission rules remain mandatory.

### Focused A1 test change

Use the existing injected admission/filesystem/environment/spawn seams to
prove:

- each exact version probe reaches one fake spawn through
  `NodeCliCommandRunner`;
- wrong executable, missing/extra argument, stdin, explicit environment,
  absent/malformed sandbox, or non-disabled provider tools cause zero spawn;
- direct general process probing is not required;
- each exact strict Claude/Ollama model shape is admitted;
- the legacy bare Claude/Ollama shapes and every provider-enabling variant are
  denied once the strict grammar switch is serialized;
- Claude stream path operands retain canonical sandbox admission;
- value-free error evidence and the accepted A1 executable/cwd/symlink rules
  remain unchanged.

Version-output parsing, exact installed-version matching, and zero model-call
behavior after bad output remain A3 tests. The A1 focused tests own only the
host invocation shape and zero-spawn boundary.

## files_not_required_for_the_A1_expansion

- `adapters/outbound/model-execution/cli-command-runner.ts`: no change is
  required. Its existing `run()` path already admits before spawning and fixes
  `shell: false`.
- CLI provider adapters and A3 enforcement/attestation files: these belong to
  the subsequent A3 owner wave, not the prerequisite A1 wave.
- public ports, package entries, indexes, exports, Gateway, root configuration,
  package manifests, dependencies, lockfile, provider registration, MCP,
  grants, A2, A4, Track B, and P1-P4: no change is required or permitted.

If implementation discovers that any of those excluded surfaces is necessary,
the A1 integration slice must stop rather than widen.

## dependency_DAG_and_serialization

```text
report 95 final A1 PASS
  -> authorize three-file A1 profile/grammar integration
     -> implement exact probe profiles + strict model argv grammar
        -> focused A1 zero-spawn/compatibility validation
           -> full A1/A2 regression validation
              -> independent A1 integration acceptance
                 -> redispatch A3
                    -> A3 attestation injects admitted CliCommandRunner
                    -> Claude/Ollama exact version match
                    -> A3 emits only newly admitted strict argv
                    -> Codex rejects before probe/model/fallback
                    -> SDK/MCP empty construction enforcement
                       -> independent A3 validation
```

A1 policy/admission/test ownership must be serialized before the A3 owner
files because both sides define one exact invocation contract. No parallel
edit to those three A1 files is safe. A2 files do not collide and must remain
untouched; the subsequent A3 driver/factory work must preserve A2 material
admission ordering.

## accepted_and_rejected_behavior_after_the_prerequisite

Accepted:

- fixed Claude/Ollama `--version` commands only through the existing admitted
  runner;
- exact supported installed versions parsed by later A3 code;
- exact strict-disable Claude/Ollama model commands;
- existing ordinary supported outputs after both A1 and A3 admit;
- explicit empty SDK tool/MCP arrays in the later A3 owner wave.

Rejected before host side effect:

- direct or general `execFile`/`spawn` attestation;
- any unprofiled probe, probe stdin, provider credential override, or probe
  argument beyond `--version`;
- unknown, missing, malformed, or changed version output at A3;
- legacy bare Claude/Ollama model argv after the serialized strict switch;
- any provider-enabling or unclassified flag;
- every Codex request before probe/process/fallback;
- any named MCP before lookup, construction, or connect;
- any nonempty native-tool or MCP allowlist.

The legacy bare Claude/Ollama invocation shapes are an intentional strict-mode
compatibility break. The break must be atomic: A1 may not switch grammar
without the A3 adapter emitter in the same serialized integration, or the
system must remain unavailable until the A3 wave lands. No permissive dual
grammar or development-open interval is accepted.

## validation_and_reversion_evidence

All tentative A3 product edits were reversed with narrow patches before this
report. Source scans found no retained provider-host enforcement,
provider-host attestation, Claude safe-mode, or Ollama explicit-false A3
material from this dispatch.

Commands run under Node `v22.23.1` / npm `10.9.8`:

```text
npm --prefix apps/components/core-domain/agent-runtime run typecheck
```

Result: **PASS**.

```text
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/cli-workflow-ai-client-dip.test.ts \
  test/codex-cli-model-adapter.test.ts \
  test/agent-runtime-driver.test.ts \
  test/agent-execution-selection.test.ts \
  test/runtime-tool-projection.test.ts
```

Result: **PASS**, 5 files / 55 tests.

```text
git diff --check
```

Result: **PASS** after reversion.

The shared worktree still contains accepted earlier A1, A2, Harness, Gateway,
plan, and packet changes. They were not reverted or rewritten. This dispatch
retains only this report.

## stop_conditions_and_residual_risk

Stop the prerequisite A1 wave if:

- a version probe cannot use the existing admitted runner;
- exact probe admission needs a public type/export, Gateway input, dependency,
  root configuration, or ambient credential expansion;
- the strict provider argv cannot be represented as a closed exact grammar;
- any negative fake host counter increments;
- the legacy/strict grammar change cannot be serialized with A3;
- A1 or A2 accepted behavior regresses.

Residual risks after this return:

- A3 enforcement does not yet exist; provider-host strict readiness therefore
  remains unavailable rather than partially active.
- Executable version stdout remains untrusted until later A3 parsing validates
  exact decision/findings and supported version consistency.
- Provider-internal behavior beyond the attested documented disable
  mechanisms remains a residual provider limitation.
- Nonempty provider-tool/MCP allowlists and grant consumption remain deferred
  to later authorized work, including A4.

## final_recommendation

**DEFER A3 and return one bounded integration packet to the A1 owner.** Authorize
only the three files listed above, validate and independently accept the exact
probe/model grammar, then redispatch A3 with the invariant that attestation
uses the existing admitted runner and every emitted provider command matches
the accepted A1 policy. G2 remains deferred and no capability is activated.
