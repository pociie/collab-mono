# Phase 24 Validation Report

## result

`passed`

| Scenario                                   | Result                           |
| ------------------------------------------ | -------------------------------- |
| non-primary gallery pointer                | ignored                          |
| release before placement-layer mount       | cancelled, no preview            |
| pre-mount release focus                    | reopened gallery                 |
| initiating cancel after layer mount        | cancelled, gallery focus         |
| secondary touch pointerup                  | ignored                          |
| different primary pen pointerup            | ignored                          |
| initiating pointerup                       | exactly one compatible preview   |
| successful placement focus                 | final live status                |
| reset revision changes once                | converges on next equal revision |
| revision changes through all bounded reads | fail-closed                      |
| iframe scroll hit-test and recipe reset    | preserved                        |
| source mutation/approval action            | absent                           |

Validation commands:

- focused pointer/gallery/stability: 4 files / 16 tests passed;
- full Design Editor: 42 files / 175 tests passed;
- Design Editor typecheck and build passed;
- repository `npm run typecheck` passed;
- repository `npm run fitness` passed with the existing zero-task Turbo warning;
- `git diff --check` passed.

Browser evidence:

- `resources/artifacts/design-editor/runs/20260727-phase24-pointer-lifecycle-stable-2/`
- `resources/artifacts/design-editor/runs/20260727-phase24-pointer-lifecycle-stable-3/`
- `resources/artifacts/design-editor/runs/20260727-phase24-pointer-lifecycle-stable-4/`

All three consecutive runs passed every new pointer/focus assertion, existing
keyboard/reduced-motion/iframe-scroll assertion, recipe preview/reset, and
no-source-mutation assertion with zero unexpected console errors.

## preserved failures

- The first attempt used occupied default ports and received HTML from an
  unrelated Vite server; validation was moved to isolated ports 5276/5280.
- Before the stability gate, repeated cancel/reset reproduced a stale layout
  rejection. This fail-closed result motivated consecutive revision reads.
- The first post-gate repeated run exposed a smoke-only race where refresh was
  clicked before asynchronous dialog close completed. The script now waits for
  the dialog to become hidden.
