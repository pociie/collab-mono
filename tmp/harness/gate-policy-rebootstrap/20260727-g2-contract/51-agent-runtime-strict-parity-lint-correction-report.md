# Agent Runtime strict-parity lint correction report

## disposition

`CORRECTED`

The single lint defect returned by independent validation report `95` is
closed. This report records no runtime-access semantic, type-contract, test,
policy, capability, or adjacent-owner change. Fresh independent revalidation
is still required before the strict-parity slice can advance.

## provenance

- Task: `task_9167df248555`
- Dispatch: `ctx_7491dd1c1300`
- Correction authority:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/95-agent-runtime-strict-parity-validation.md`
- Sole writer: Agent Runtime posture owner
- Product path changed:
  `apps/components/core-domain/agent-runtime/application/runtime-preparation-lifecycle.ts`
- Report path:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/51-agent-runtime-strict-parity-lint-correction-report.md`

## exact correction

Removed only this unused type import:

```diff
-import type {
-  RuntimeFilesystemSandboxPolicy,
-} from './runtime-filesystem-sandbox.js';
```

No other import, declaration, expression, branch, type contract, test, or
runtime statement was changed. The imported symbol had no use and no emitted
JavaScript, so the correction has no semantic or runtime effect.

The source hash recorded by report `95` before correction was:

```text
827c174e7d9c2fa0f228b9ad491a1d8e88a527c005230104a5e49bb236f145dc
```

The source hash after removing the import is:

```text
47634be31c0717278896844b242738a02efb52ce8c253b861e874bd0840c307b
```

A symbol scan now finds only the used
`RuntimeFilesystemSandboxPolicyResolver`; the unused
`RuntimeFilesystemSandboxPolicy` identifier is absent.

## validation evidence

All requested checks ran from the repository root.

| Check                       | Result | Evidence                                                                                      |
| --------------------------- | ------ | --------------------------------------------------------------------------------------------- |
| Focused Agent Runtime tests | PASS   | 2 files, 94 tests                                                                             |
| Full Agent Runtime tests    | PASS   | 100 files, 1001 tests                                                                         |
| Agent Runtime typecheck     | PASS   | `tsc -p tsconfig.json --noEmit`                                                               |
| Agent Runtime build         | PASS   | `tsc -p tsconfig.json`                                                                        |
| Agent Runtime lint          | PASS   | `eslint .`, zero errors                                                                       |
| Root fitness                | PASS   | governance, strict module documentation, plugin runtime contract, and root fitness entrypoint |
| Scoped diff check           | PASS   | no whitespace errors                                                                          |
| Full worktree diff check    | PASS   | no whitespace errors                                                                          |

Commands:

```sh
npm --prefix apps/components/core-domain/agent-runtime test -- \
  test/prepare-runtime-execution-materials.test.ts \
  test/chat-runtime-context.test.ts
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run build
npm --prefix apps/components/core-domain/agent-runtime run lint
npm run fitness
git diff --check -- \
  apps/components/core-domain/agent-runtime/application/runtime-preparation-lifecycle.ts
git diff --check
```

The root fitness command passed its governance, strict module documentation,
and plugin runtime-contract checks. Turbo reported that no package-local
fitness tasks were configured, matching the prior validation behavior.

## compatibility and scope

- The focused strict-parity behavior remains green for omitted enforced,
  local/test development-open empty-allowlist, exact omission, and fail-closed
  cases.
- Full Agent Runtime behavior remains green.
- No test file was edited.
- No A1-A3, A4, Chat Gateway, Conversation, public export, dependency,
  manifest, lockfile, boundary map, plan, or configuration path was edited.
- The dirty shared worktree and all pre-existing changes were preserved.
- G2 remains deferred and no capability or `development_open` behavior was
  activated.

## remaining work

The implementation now satisfies the lint gate that caused report `95` to
return. A different validator must independently re-run the acceptance matrix
and issue the next validation disposition; this correction report does not
self-approve the runtime-access slice or authorize A4.
