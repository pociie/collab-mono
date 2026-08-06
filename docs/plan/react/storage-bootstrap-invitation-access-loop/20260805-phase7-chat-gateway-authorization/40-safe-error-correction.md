# Phase 7 Chat Gateway Safe-Error Correction

## Decision

- Owner: Root Coordinator
- Finding addressed: `F-07` in `30-security-audit.md`
- Result: corrected and independently revalidated locally
- Production scope: Chat Gateway prompt-run failure message only

## Correction

`PromptRunFailureMessage.fromError` no longer uses an arbitrary `Error.message`
as its fallback. The two existing exact Ollama guidance mappings remain, while
every other failure is reduced to the bounded message `응답 생성 실패`.

`PromptRunFailureResponse` already uses this value for the run output, final
answer, run trace, socket error, and returned response. The correction therefore
closes the shared raw-error path before each of those projections. A canary test
now proves that a provider body containing a token, local path, and stack text is
not returned.

## Files

- `domain/prompt-run/lifecycle/prompt-run-failure-message.ts`
- `domain/prompt-run/lifecycle/prompt-run-failure-message.test.ts`
- `application/use-cases/chat-prompt/prompt-run/failure/prompt-run-failure-response.test.ts`

All paths above are relative to
`apps/components/generic-sub-domain/chat-gateway/`.

## Validation

```text
focused Vitest: 4 files, 9 tests passed
package typecheck: passed
package lint: passed
package test: 260 files, 680 tests passed
```

The Chat Gateway slice is not yet a Phase 7 completion claim. The Reporting
authority finding `F-08` remains an independent gate.
