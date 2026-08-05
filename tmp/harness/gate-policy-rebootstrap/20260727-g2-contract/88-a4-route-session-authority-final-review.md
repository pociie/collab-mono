# A4 Route-Session Authority Final Review

## Verdict

**RETURN.** Packet `87` selects a viable per-submission ownership direction
but is not implementation-safe. Its route-snapshot invalidation rule blocks the
same existing model client that the Gateway uses to generate the final answer,
and its exact carrier path list omits required production files.

The standing conditional `yes` does not apply. No A4 writer, Gateway mapper,
capability activation, or decision record may start from packet `87`.

## Exact packet

| Material                 | SHA-256                                                            |
| ------------------------ | ------------------------------------------------------------------ |
| Packet `87`              | `ded7bcc4b653b77dc32ec73ae640b356aab470a64d78006c15ae97db65c5af1a` |
| Reconciliation `85`      | `cac6020fb89ea47b7212d22dec92066dccb57e73903effe1b72b671410854421` |
| Route-session audit `86` | `79c3224ef25020ebdcae90fc539da955f08c9d586e7bef8953c6ca3d5e9b6a57` |

This was a fresh, read-only review independent of packet authorship.

## R1 — full binding would break the answer path

Packet `87` requires full preparation to bind the session and invalidate its
route-stage snapshot. That is incompatible with the actual submission
lifecycle:

```text
route client creation -> structured route -> full preparation
  -> model/status answer generation -> existing generateAgentReply client
```

The client created during route readiness is retained as
`generateAgentReply`/`generateStructuredOutput` and passed through the route
handoff. After runtime preparation, the legacy answer branches still invoke
that exact client:

- `model-reply-answer-generation.ts:167-177` calls
  `generateAgentReply.conduct(...)` after preparation; and
- `status-report-answer-generation.ts:137-146` does the same.

Consequently a route-only snapshot that becomes invalid at full bind causes a
normal legacy or test-runtime reply to fail after successful routing. The
proposal cannot preserve the existing developer-ready CLI/Socket behavior in
that state.

A replacement must choose one explicit lifetime rule:

1. retain the session's zero-grant route/model surface snapshot until that
   submission completes, while independently issuing and enforcing a later
   full-execution snapshot for driver/grant-backed edges; or
2. give the already-created model client an owner-controlled same-session
   rebind whose precise identity and no-bypass semantics are proved before its
   next call.

It may not merely invalidate the route snapshot and assume later execution
will use another client.

## R2 — exact carrier authority is incomplete

Packet `87` names only a generic “runtime-manifest preparation path” while
the actual private carrier must cross all of these production surfaces:

- `runtime-manifest/runtime-execution-preparation-request.ts`:
  `RuntimePreparationRequest -> runtimeExecutionPreparationInput`;
- `prompt-run/route/prompt-run-route-execution-handoff-types.ts`;
- `prompt-run/route/prompt-run-route-execution-base-handoff.ts`;
- `prompt-run/route/prompt-run-route-execution-handoff.ts`;
- `model-reply/model-reply-execution-context.ts` and
  `model-reply/model-reply-runtime-preparation.ts`;
- `status-report/status-report-execution-context.ts` and
  `status-report/status-report-runtime-preparation.ts`; and
- the corresponding workspace-edit planning/execution contexts and runtime
  preparation path if that branch can consume the same retained client.

Without these paths, an implementer must either add unapproved semantic edits
or drop the session identity before full preparation. Either is forbidden by
the plan's exact bounded-slice requirement.

## Findings retained

The review confirms that the per-submission factory/session direction is
owner-correct in principle, does not require a public Socket/CLI transport
field, and avoids packet `83`'s application-singleton invalidation problem.
The existing Agent Runtime `./composition` and `./inbound` entries can
support additive source-level types; no new export-map key is inherently
required. Those positives do not remedy R1 or R2.

## Next allowed move

Create a replacement decision packet that binds the route-model client lifetime
through submission completion, separately enforces later full-execution
snapshots, and enumerates every real carrier/branch path. It needs another
fresh independent review before any conditional approval may be recorded.
