# Agent Runtime runtimeAccess Strict-Parity Independent Validation

## verdict

**RETURN**

The runtimeAccess implementation is owner-built, strict-parity, fail-closed,
and confined to the approved Agent Runtime surface. Focused tests, the full
Agent Runtime suite, typecheck, build, central fitness, manual parity probes,
and diff checks pass, but the required Agent Runtime lint command fails on one
unused type import introduced in the implementation slice. Packet `90` requires
lint to pass, so this validator cannot return `PASS`.

The implementation owner should remove the unused
`RuntimeFilesystemSandboxPolicy` type import from
`application/runtime-preparation-lifecycle.ts:46-48`, rerun the complete matrix,
and return the unchanged semantic implementation for independent
revalidation.

## execution_provenance

- Review date: `2026-07-27`
- Task / dispatch: `task_e8874dd66ef9` / `ctx_60bc6f162a04`
- Validator terminal:
  `term_012dd7e4-2a9f-4aac-996e-e8c56f617229`
- Coordinator:
  `term_6fc0f0da-fd44-479b-9d2c-050360d04b6f`
- Repository:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Reviewed revision:
  `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- Review mode: independent and read-only except for this validation report
- No product source, test, active plan, decision packet, implementation report,
  package/export file, dependency, boundary map, or pre-existing A1-A3 file was
  edited.

## governing_authority

- The active plan identifies the current wave as the parallel Conversation and
  Agent Runtime strict-parity owner contracts, keeps G2 deferred, and keeps
  Track B P1-P4 unselected
  (`harness-gate-policy-rebootstrap-implementation-plan.md:31-52`).
- It requires the Agent Runtime owner result to contain posture, evaluations,
  effective tool policy, effective sandbox, and effective blocking guardrail,
  with an empty first development-relaxation allowlist
  (`harness-gate-policy-rebootstrap-implementation-plan.md:222-230`).
- Decision packet `90` defines optional `runtimeAccess` input and required
  owner-produced output
  (`90-public-contract-decision-request.md:177-224,226-286`).
- Omitted input must produce owner-built enforced behavior; local/test
  `development_open` must change no tool, sandbox, grant, hook, provider, MCP,
  or host decision; malformed, production-open, expired, rootless, and stale
  material must fail closed
  (`90-public-contract-decision-request.md:311-330`).
- Record `93` approves that bounded contract but explicitly does not activate
  `development_open`, pass G2/G3, select P1-P4, enable capabilities, change
  exports/dependencies/root configuration, or weaken A1-A3
  (`93-public-contract-decision-record.md:24-52`).
- Final review `92` confirms that runtimeAccess is a required owner output, the
  first relaxation allowlist is empty, missing/malformed/stale/mismatched
  material blocks, and no public export/dependency/boundary/capability change is
  allowed (`92-public-contract-decision-final-review.md:160-190`).

## implementation_identity

Implementation report `50` declares these seven Agent Runtime paths:

1. `domain/decision-gate/runtime-enforcement-posture.ts` (new)
2. `domain/decision-gate/index.ts`
3. `application/ports/inbound/prepare-runtime-execution.ts`
4. `application/use-cases/prepare-runtime-execution-use-case.ts`
5. `application/runtime-preparation-lifecycle.ts`
6. `composition/runtime-execution-preparation.ts`
7. `test/prepare-runtime-execution-materials.test.ts`

That list matches the current runtimeAccess symbol scan and diff. The tracked
portion is `670` insertions across six files; the posture policy is the one
untracked new source file. Current content hashes are:

| Path                                                          | SHA-256                                                            |
| ------------------------------------------------------------- | ------------------------------------------------------------------ |
| `domain/decision-gate/runtime-enforcement-posture.ts`         | `2cae31bb08243b6263766004c65c59b122a9510210907815974619b17a5a5176` |
| `domain/decision-gate/index.ts`                               | `34d5fc4a990762c69f5d1762b100205d681e0471f2bdc5128737d1d47300b8dd` |
| `application/ports/inbound/prepare-runtime-execution.ts`      | `819b19644796dfa030a8f75826e8b5b1230b42ee97a829053cf9aa5d7767e689` |
| `application/use-cases/prepare-runtime-execution-use-case.ts` | `1bd040b81fa76e8a753c2e4935654a5999b341bfc448ce01e7830b8e89ddbfa6` |
| `application/runtime-preparation-lifecycle.ts`                | `827c174e7d9c2fa0f228b9ad491a1d8e88a527c005230104a5e49bb236f145dc` |
| `composition/runtime-execution-preparation.ts`                | `7631411b92008f6e4b3944c5bd3ad281aa13e71b82fef3badce9ec3f2ee7b218` |
| `test/prepare-runtime-execution-materials.test.ts`            | `3568fc8e07675b595baca5852f2b20f8babcc5940859eb1fbd2a87a3310bf20c` |
| Implementation report `50`                                    | `9fda49bb9ee21d41c6d96baab7db92cb76d7e63ad5803de3085e5070b7934368` |

The authorized `configuration-policies.ts` path is unchanged because A4 is not
part of this slice, matching report `50:25-29`.

## contract_validation

### Required owner-built result — PASS

- `RuntimeExecutionPreparationInput.runtimeAccess` is optional, while
  `RuntimeExecutionPreparation.runtimeAccess` is required
  (`prepare-runtime-execution.ts:144-180,183-205`).
- The required snapshot contains posture, effective tool policy, sandbox,
  evaluations, and only an optional effective blocker
  (`prepare-runtime-execution.ts:136-142`).
- Default composition installs `DefaultRuntimeAccessPreparer`
  (`runtime-execution-preparation.ts:88-90,108-138`).
- The runner performs runtime-access preflight before context assembly, settles
  it against existing guardrails, and passes the required result to final
  assembly
  (`prepare-runtime-execution-use-case.ts:959-1012`).
- Final result material always assigns `runtimeAccess`
  (`prepare-runtime-execution-use-case.ts:1030-1083`).

There is no caller-constructed default and no Gateway-owned result.

### Omitted enforced default — PASS

- `RuntimeEnforcementPosturePolicy.evaluate(undefined, observedAt)` returns
  `{ mode: 'enforced', environment: 'production' }` plus the stable
  `runtime_posture_omitted_enforced` evaluation
  (`runtime-enforcement-posture.ts:158-171`).
- The focused test proves the owner result is present, uses enforced production
  posture, preserves the request tool policy, resolves a read-only sandbox,
  omits synthetic approval, and omits the absent effective blocker
  (`prepare-runtime-execution-materials.test.ts:216-261`).
- A separate validator probe compared omitted input with explicit enforced
  production input after removing the intentionally distinct posture-reason
  label. Effective tool policy, sandbox, evaluated/effective decisions, and
  `wouldBlock` values were identical.

### Empty relaxation allowlist and trace-only development-open — PASS

- The only development-open rule is named
  `runtime.posture.development_open_empty_allowlist`
  (`runtime-enforcement-posture.ts:40-49,199-205`).
- Preflight clones the existing request tool policy and resolves the existing
  filesystem sandbox without a relaxation branch
  (`runtime-preparation-lifecycle.ts:191-256`).
- Settlement clones the posture, policy, sandbox, and guardrail material and
  appends evaluation evidence; it does not patch any tool, root, capability,
  grant, hook, provider, MCP, host, or blocker
  (`runtime-preparation-lifecycle.ts:259-295`).
- Local and test focused cases retain tool policy, canonical roots, disabled
  provider-native tools, and the current blocking guardrail; every evaluation
  omits `syntheticApproval`
  (`prepare-runtime-execution-materials.test.ts:263-335`).

The result changes only the owner posture/evaluation evidence. There is no
runtime activation path in this slice.

### Evaluated versus effective parity — PASS

- Tool, sandbox, and posture evaluations are `allow -> allow`.
- Existing blocking guardrails are `block -> block`.
- Existing warning semantics remain `warn -> allow_with_warning`, which is the
  contract's explicit mapping rather than a development relaxation.
- Guardrail mapping is independent of enforcement posture and sets
  `wouldBlock` only for the existing block
  (`runtime-preparation-lifecycle.ts:152-180`).
- The local/test focused test asserts that evaluated and effective decisions
  are equal except for the established warning representation
  (`prepare-runtime-execution-materials.test.ts:306-335`).

The effective tool policy and sandbox are independently cloned snapshots, and
the effective blocking guardrail is cloned rather than aliased
(`runtime-preparation-lifecycle.ts:75-92,268-295`).

### Fail-closed validation — PASS

- The posture policy uses fixed value-free `RuntimeEnforcementPostureError`
  reasons and a constant public message
  (`runtime-enforcement-posture.ts:27-58`).
- Exact own-data shapes are required for posture and activation, timestamps
  must be finite/live, development-open production is denied, and unexpected
  errors are mapped to a stable malformed reason
  (`runtime-enforcement-posture.ts:60-156,158-210`).
- Runtime-access material permits only the six declared keys, rejects accessors,
  invalid strings, and unknown surfaces, and maps unexpected errors to
  `runtime_access_material_malformed`
  (`runtime-preparation-lifecycle.ts:57-150`).
- Request and access roots are normalized through the existing sandbox
  resolver; mismatch hard-blocks. Development-open requires a root included in
  the normalized approved-root set
  (`runtime-preparation-lifecycle.ts:298-328`).
- Focused tests prove unknown mode, malformed access, production-open, expired,
  rootless, and root-mismatch material fails before context assembly with zero
  assembly calls
  (`prepare-runtime-execution-materials.test.ts:337-425`).
- Independent no-file probes additionally confirmed not-yet-started activation,
  unapproved root, and extra-key material fail closed with the expected stable
  reasons.

### A4 absence — PASS

Repository scans found no `RuntimeExecutionCompatibility`,
`executionCompatibility`, `approvalSettlementRevision`, `coveredGrantRefs`, or
`coveredEdges` symbol under Agent Runtime. None of the authorized A4 carrier or
final-edge files was changed by this runtimeAccess slice. A4 remains a later
serialized owner step, as report `50:108-112` states.

### No capability or adjacent-owner change — PASS

- No `runtimeAccess`/`RuntimeAccessPreparation` contract symbol appears in
  Conversation or Chat Gateway. Existing Gateway classes named
  `PromptRunRuntimeAccess*` predate and are unrelated to this new owner
  contract.
- No Agent Runtime driver, provider, MCP registry, local-tool, hook, Gateway, or
  Conversation file is in report `50`'s changed-path list.
- The implementation clones `request.toolPolicy`; it does not set any tool or
  capability to `allowed`.
- The new contract does not create or populate `syntheticApproval`.
- G2 remains deferred and no `development_open`, provider, MCP, tool, grant,
  credential, external, A2A, Track B, or P1-P4 capability is activated.

### Public surface, export, dependency, and boundary audit — PASS

The following files have no diff:

- `apps/components/core-domain/agent-runtime/package.json`
- `apps/components/core-domain/agent-runtime/inbound.ts`
- `apps/components/core-domain/agent-runtime/composition/index.ts`
- `config/project-structure/module-boundary-map.mjs`
- root `package.json`
- root lockfile

The existing `inbound.ts:29` type-star export exposes the additive inbound
types, and the existing composition bundle/export at
`composition/index.ts:27-32` exposes the owner operation. No new subpath, named
composition export, dependency, manifest, lockfile, or boundary-map change was
needed.

## changed_path_audit

### RuntimeAccess implementation paths

All runtimeAccess-specific symbols and edits are confined to the seven paths
listed in `implementation_identity`. Six are exact packet-90 authorized paths,
and the new posture policy is also explicitly authorized
(`90-public-contract-decision-request.md:650-662,685-692`).

### Pre-existing A1-A3 dirty paths preserved

The shared worktree contains earlier Agent Runtime safety work outside report
`50`. The active plan identifies these as already-passed A1 path/network/host
admission, A2 secret/result admission, and A3 provider/MCP empty-allowlist
closures
(`harness-gate-policy-rebootstrap-implementation-plan.md:68-145`). Current
non-runtimeAccess dirty paths fall into those established groups:

- A1 host/path/network:
  `browser-fetch.ts`, `cli-command-runner.ts`,
  `runtime-network-egress-proxy.ts`,
  `runtime-host-invocation-admission.ts`,
  `runtime-host-invocation-policy.ts`, and their tests.
- A2 result/event admission:
  `runtime-driver-event-admission.ts`,
  `secret-bearing-material-policy.ts`, workflow/SDK client and driver files,
  `tool-guard-policy.ts`, and related tests.
- A3 provider/MCP enforcement:
  `provider-host-enforcement.ts`,
  `provider-host-mechanism-attestation.ts`, OpenAI/Strands agent factories and
  MCP registries, CLI model adapters, provider-host tests, and the existing
  driver/readiness tests.

`test/chat-runtime-context.test.ts` is dirty from that shared baseline, was
executed in focused validation, contains no runtimeAccess symbol, and is not
claimed by report `50`. No pre-existing dirty file was reverted, reformatted,
or attributed to this slice.

## findings

### H1 — Required Agent Runtime lint gate fails

- Severity: high
- Disposition: `RETURN`

Command:

```sh
npm --prefix apps/components/core-domain/agent-runtime run lint
```

Result:

```text
application/runtime-preparation-lifecycle.ts
  47:3  error  'RuntimeFilesystemSandboxPolicy' is defined but never used
  @typescript-eslint/no-unused-vars

1 problem (1 error, 0 warnings)
```

The unused type import is part of the authorized runtimeAccess source change at
`runtime-preparation-lifecycle.ts:46-48`. Packet `90` lists Agent Runtime lint
as a required validation command
(`90-public-contract-decision-request.md:768-785`), while implementation report
`50:80-100` records tests, typecheck, build, fitness, and diff check but omits
lint. Therefore report `50`'s validation is incomplete and the current source
cannot pass independent validation.

Required bounded correction:

- Owner: Agent Runtime posture sole writer.
- File:
  `apps/components/core-domain/agent-runtime/application/runtime-preparation-lifecycle.ts`
- Change: remove only the unused
  `RuntimeFilesystemSandboxPolicy` type import at lines `46-48`.
- Semantic effect: none.
- Do not modify the public contract, posture policy, tests, A1-A3, A4, Gateway,
  exports, dependencies, manifests, lockfiles, or boundary map.
- Re-run the full matrix below and dispatch a fresh independent validator.

### Other findings

None. No semantic strict-parity, fail-closed, ownership, scope, export,
dependency, A4, or capability defect was found.

## validation_results

| Validation                           | Result   | Evidence                                                                                                  |
| ------------------------------------ | -------- | --------------------------------------------------------------------------------------------------------- |
| Focused Agent Runtime tests          | PASS     | 2 files, 94 tests                                                                                         |
| Full Agent Runtime tests             | PASS     | 100 files, 1001 tests                                                                                     |
| Agent Runtime typecheck              | PASS     | `tsc -p tsconfig.json --noEmit`                                                                           |
| Agent Runtime build                  | PASS     | `tsc -p tsconfig.json`                                                                                    |
| Agent Runtime lint                   | **FAIL** | One unused type import at `runtime-preparation-lifecycle.ts:47`                                           |
| Root fitness                         | PASS     | Governance, strict module documentation, plugin runtime contract; Turbo reported no package fitness tasks |
| Authorized tracked diff check        | PASS     | No whitespace errors                                                                                      |
| Full worktree diff check             | PASS     | No whitespace errors                                                                                      |
| New posture file no-index diff check | PASS     | Normal no-index changed-file status; no whitespace errors                                                 |
| Manual strict/fail-closed probes     | PASS     | Enforced effective parity; not-started, unapproved-root, and extra-key blocks; no synthetic approval      |

Commands executed:

```sh
npm --prefix apps/components/core-domain/agent-runtime test -- \
  test/prepare-runtime-execution-materials.test.ts \
  test/chat-runtime-context.test.ts
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run build
npm --prefix apps/components/core-domain/agent-runtime run lint
npm run fitness
git diff --check -- <authorized-tracked-runtimeAccess-paths>
git diff --check
git diff --check --no-index /dev/null \
  apps/components/core-domain/agent-runtime/domain/decision-gate/runtime-enforcement-posture.ts
```

## compatibility_and_rollback

- Existing callers may omit `runtimeAccess`; the owner still returns the
  enforced production snapshot.
- Existing route/tool/sandbox/guardrail behavior remains effective behavior.
- The first development-open input is observation-only and cannot relax a
  decision.
- Rollback remains omission or explicit enforced posture plus process restart;
  no A1-A3 floor or public export must be removed.
- The bounded lint correction does not require rollback because it has no
  runtime or type-level effect.

## final_disposition

The owner contract is semantically ready but the implementation packet is not
validation-complete. Return only the unused-import correction to the Agent
Runtime posture writer, preserve every other byte unless formatting requires
otherwise, and rerun the required matrix. Until a fresh independent validation
passes, the runtimeAccess slice remains unaccepted, A4 must not start from this
validation result, and G2 remains deferred.
