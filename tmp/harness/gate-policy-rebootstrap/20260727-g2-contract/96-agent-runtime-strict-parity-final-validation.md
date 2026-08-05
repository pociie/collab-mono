# Agent Runtime runtimeAccess Strict-Parity Final Validation

## verdict

**PASS**

The bounded lint correction is exactly the non-semantic removal returned by
report `95`. Every other runtimeAccess source/test hash remains byte-identical
to report `95`, the corrected lifecycle hash matches report `51`, and an
in-memory reconstruction containing only the removed type import reproduces
the report-95 lifecycle hash exactly. The required focused/full tests,
typecheck, build, lint, root fitness, public-surface fitness, and diff checks
all pass.

This result accepts only the Agent Runtime `runtimeAccess` strict-parity slice.
It does not activate `development_open`, A4, a provider, tool, MCP surface,
grant, hook, credential, external action, Track B, P1-P4, G2, or G3.

## execution provenance

- Review date: `2026-07-27`
- Task / dispatch: `task_3d294b4fefd1` / `ctx_8c0696ee0fc1`
- Validator terminal:
  `term_f2ba7806-6785-4597-855b-8210c90e3881`
- Coordinator:
  `term_6fc0f0da-fd44-479b-9d2c-050360d04b6f`
- Repository:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Reviewed revision:
  `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- Review mode: independent and read-only except for this validation report
- Product source and tests edited by this validator: none

## authority and evidence chain

- Decision packet `90` authorizes the additive optional input and required
  owner-produced `runtimeAccess` result, strict omission behavior, an exactly
  empty first relaxation allowlist, fail-closed invalid material, no capability
  activation, the bounded Agent Runtime path family, and the required
  validation matrix
  (`90-public-contract-decision-request.md:177-330,607-700,768-819`).
- Decision record `93` binds the explicit approval to packet-90 SHA-256
  `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986`;
  that hash was independently reproduced. The record expressly preserves the
  no-activation, no-new-export/dependency/configuration, and A1-A3 hard-floor
  exclusions (`93-public-contract-decision-record.md:5-52`).
- Implementation report `50` identifies the seven runtimeAccess implementation
  paths and the strict-parity behavior
  (`50-agent-runtime-strict-parity-implementation-report.md:13-79`).
- Independent report `95` found the implementation semantically conformant and
  returned only the unused
  `RuntimeFilesystemSandboxPolicy` type import because lint failed
  (`95-agent-runtime-strict-parity-validation.md:5-20,258-292`).
- Correction report `51` records removal of only that import and the expected
  before/after lifecycle hashes
  (`51-agent-runtime-strict-parity-lint-correction-report.md:24-57`).

## correction identity

### Report-95 hash reconciliation

| RuntimeAccess path                                            | Report 95                                                          | Current                                                            | Result              |
| ------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ | ------------------- |
| `domain/decision-gate/runtime-enforcement-posture.ts`         | `2cae31bb08243b6263766004c65c59b122a9510210907815974619b17a5a5176` | `2cae31bb08243b6263766004c65c59b122a9510210907815974619b17a5a5176` | identical           |
| `domain/decision-gate/index.ts`                               | `34d5fc4a990762c69f5d1762b100205d681e0471f2bdc5128737d1d47300b8dd` | `34d5fc4a990762c69f5d1762b100205d681e0471f2bdc5128737d1d47300b8dd` | identical           |
| `application/ports/inbound/prepare-runtime-execution.ts`      | `819b19644796dfa030a8f75826e8b5b1230b42ee97a829053cf9aa5d7767e689` | `819b19644796dfa030a8f75826e8b5b1230b42ee97a829053cf9aa5d7767e689` | identical           |
| `application/use-cases/prepare-runtime-execution-use-case.ts` | `1bd040b81fa76e8a753c2e4935654a5999b341bfc448ce01e7830b8e89ddbfa6` | `1bd040b81fa76e8a753c2e4935654a5999b341bfc448ce01e7830b8e89ddbfa6` | identical           |
| `application/runtime-preparation-lifecycle.ts`                | `827c174e7d9c2fa0f228b9ad491a1d8e88a527c005230104a5e49bb236f145dc` | `47634be31c0717278896844b242738a02efb52ce8c253b861e874bd0840c307b` | expected correction |
| `composition/runtime-execution-preparation.ts`                | `7631411b92008f6e4b3944c5bd3ad281aa13e71b82fef3badce9ec3f2ee7b218` | `7631411b92008f6e4b3944c5bd3ad281aa13e71b82fef3badce9ec3f2ee7b218` | identical           |
| `test/prepare-runtime-execution-materials.test.ts`            | `3568fc8e07675b595baca5852f2b20f8babcc5940859eb1fbd2a87a3310bf20c` | `3568fc8e07675b595baca5852f2b20f8babcc5940859eb1fbd2a87a3310bf20c` | identical           |

Implementation report `50` also remains at its report-95 hash:
`9fda49bb9ee21d41c6d96baab7db92cb76d7e63ad5803de3085e5070b7934368`.

### Independent reconstruction

The current lifecycle file contains the used
`RuntimeFilesystemSandboxPolicyResolver` import at lines `42-45`; the unused
`RuntimeFilesystemSandboxPolicy` import is absent. Without writing any file,
the validator streamed the current file through `awk`, inserted exactly:

```diff
+import type {
+  RuntimeFilesystemSandboxPolicy,
+} from './runtime-filesystem-sandbox.js';
```

immediately after the sandbox import, and hashed the stream. The reconstructed
SHA-256 was
`827c174e7d9c2fa0f228b9ad491a1d8e88a527c005230104a5e49bb236f145dc`,
exactly report `95`'s pre-correction hash. Therefore the only byte delta in the
report-95 runtimeAccess inventory is the authorized unused-import removal; it
changes no emitted JavaScript, type contract, branch, test, or runtime
statement.

## contract revalidation

### Public API shape and owner-built omission

- `RuntimeAccessPreparationInput` remains the approved optional posture/root/
  surface input shape
  (`application/ports/inbound/prepare-runtime-execution.ts:74-85`).
- Policy evaluation retains evaluated/effective decisions, `wouldBlock`, and
  optional synthetic-approval evidence
  (`prepare-runtime-execution.ts:87-134`).
- `RuntimeAccessPreparationSnapshot` still requires posture, effective tool
  policy, sandbox, and evaluations; only the effective blocking guardrail is
  optional (`prepare-runtime-execution.ts:136-142`).
- Input `runtimeAccess` remains optional at line `180`, while owner output
  `runtimeAccess` remains required at line `205`.
- Composition still installs `DefaultRuntimeAccessPreparer`
  (`composition/runtime-execution-preparation.ts:88-90,137`).
- Preflight remains the first runner operation, settlement remains based on the
  existing guardrails, and final assembly always carries `runtimeAccess`
  (`application/use-cases/prepare-runtime-execution-use-case.ts:970-1011,1030-1083`).
- Omission still materializes `{ mode: 'enforced', environment: 'production' }`
  with stable reason `runtime_posture_omitted_enforced`
  (`domain/decision-gate/runtime-enforcement-posture.ts:158-171`).

### Development-open observability without relaxation

- The posture policy retains the stable
  `runtime.posture.development_open_empty_allowlist` rule and evidence reason
  (`runtime-enforcement-posture.ts:196-205`).
- Preflight clones the request tool policy and resolves the existing sandbox;
  there is no mode-specific tool, sandbox, grant, hook, provider, MCP, or host
  relaxation branch
  (`application/runtime-preparation-lifecycle.ts:188-253`).
- Settlement independently clones posture, policy, sandbox, evaluation, and
  blocking-guardrail material without patching effective behavior
  (`runtime-preparation-lifecycle.ts:256-292`).
- Workspace roots are canonicalized, mismatches block, and local/test open
  posture requires an approved root
  (`runtime-preparation-lifecycle.ts:295-325`).
- Focused tests assert omitted enforced ownership, local/test empty-allowlist
  parity, disabled provider-native tools, preserved hard blocking, and absence
  of `syntheticApproval`
  (`test/prepare-runtime-execution-materials.test.ts:216-340`).
- Unknown, malformed, production-open, expired, rootless, and mismatched inputs
  still block before assembly with zero assembly calls
  (`prepare-runtime-execution-materials.test.ts:342-424`).

### Evaluated/effective parity and no capability activation

- Posture, tool, and sandbox evaluations remain `allow -> allow`; blocking
  guardrails remain `block -> block`. Existing warning representation remains
  the explicit `warn -> allow_with_warning` mapping and is independent of
  posture (`runtime-preparation-lifecycle.ts:149-176,215-252`).
- The focused local/test assertions require exact parity except for that
  established warning representation
  (`prepare-runtime-execution-materials.test.ts:312-338`).
- No `RuntimeExecutionCompatibility`, `executionCompatibility`,
  `approvalSettlementRevision`, `coveredGrantRefs`, or `coveredEdges` symbol
  exists under Agent Runtime source. A4 has not started in this slice.
- RuntimeAccess symbols remain confined to the five implementation/test files
  that use the contract; the posture policy and decision-gate barrel remain the
  two additional report-50 paths.
- No runtimeAccess code constructs `syntheticApproval`, changes a tool to
  allowed, registers a provider/MCP surface, creates a grant, or invokes a host.

## public surface and changed-path audit

The following forbidden/public surface files have no diff:

- `apps/components/core-domain/agent-runtime/package.json`
- `apps/components/core-domain/agent-runtime/inbound.ts`
- `apps/components/core-domain/agent-runtime/composition/index.ts`
- `config/project-structure/module-boundary-map.mjs`
- root `package.json`
- root lockfiles

The existing inbound type-star export and composition bundle remain the only
public route. No new package subpath, named export, dependency, manifest,
lockfile, root configuration, or boundary-map edit was introduced.

The tracked runtimeAccess diff remains `667` insertions across the six tracked
report-50 files, and the new posture policy remains the seventh untracked
implementation file. This is three fewer tracked insertions than report `95`'s
`670`, exactly matching the three removed import lines. No test changed after
report `95`.

The shared worktree also contains pre-existing/concurrent A1-A3, Conversation,
Chat Gateway, and Harness changes outside this correction. They were neither
edited nor attributed to this validator or the lint correction. The
report-95-to-current hash reconciliation above is the bounded correction audit;
no unrelated dirty file was reverted or reformatted.

## validation results

| Validation                          | Result | Exact evidence                                                                                       |
| ----------------------------------- | ------ | ---------------------------------------------------------------------------------------------------- |
| Focused Agent Runtime tests         | PASS   | 2 files, 94 tests                                                                                    |
| Full Agent Runtime tests            | PASS   | 100 files, 1001 tests                                                                                |
| Agent Runtime typecheck             | PASS   | `tsc -p tsconfig.json --noEmit`                                                                      |
| Agent Runtime build                 | PASS   | `tsc -p tsconfig.json`                                                                               |
| Agent Runtime lint                  | PASS   | `eslint .`, zero errors                                                                              |
| Root fitness                        | PASS   | governance, strict module documentation, plugin runtime contract; Turbo had no package fitness tasks |
| Package export surface fitness      | PASS   | `[package export surface] ok`                                                                        |
| Root facade fitness                 | PASS   | `[root facade] ok`                                                                                   |
| Feature composition surface fitness | PASS   | `[feature composition surface] ok`                                                                   |
| Package public import fitness       | PASS   | `[package public import] ok`                                                                         |
| Authorized tracked diff check       | PASS   | exit `0`, no whitespace errors                                                                       |
| Full worktree diff check            | PASS   | exit `0`, no whitespace errors                                                                       |
| New posture no-index diff check     | PASS   | normal changed-file exit `1`, no whitespace-error output                                             |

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
node governance/public-surfaces/package-export-surface-fitness.mjs
node governance/public-surfaces/root-facade-fitness.mjs
node governance/public-surfaces/feature-composition-surface-fitness.mjs
node governance/public-surfaces/package-public-import-fitness.mjs
git diff --check -- <authorized-tracked-runtimeAccess-paths>
git diff --check
git diff --no-index --check /dev/null \
  apps/components/core-domain/agent-runtime/domain/decision-gate/runtime-enforcement-posture.ts
```

## findings and final disposition

No finding remains. Report `95`'s sole lint defect is closed without semantic
or scope change, and the independently rerun acceptance matrix is green.

The Agent Runtime `runtimeAccess` strict-parity owner contract may be accepted
as the completed bounded prerequisite described by packet `90`. G2 remains
deferred, the first relaxation allowlist remains empty, and every later A4,
Gateway, activation, or capability step still requires its separately
authorized serialized owner/validator flow.
