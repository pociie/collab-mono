# A4 Cancellation Session Lifecycle Implementation Final Review

## Verdict

**PASS.** The implementation satisfies exact packet `106`: one
composition-private record per active `OrchestratorRun.id`, synchronous
registration before execution start, identity-checked exactly-once settlement,
bounded cancellation of a pending stream advancement, and concrete provider or
process cancellation propagation. It retains the previously approved A4
route/full session contract and adds no capability or policy activation.

This PASS covers only the cancellation/session-lifecycle implementation bound
below. It does not approve provider, tool, MCP, skill, hook, workspace-write,
transport, persistence, `development_open`, G2, or G3 activation.

## Bound materials

| Material                              | SHA-256                                                            |
| ------------------------------------- | ------------------------------------------------------------------ |
| Audit `105`                           | `84185034a0443862d3fa1c1ac35eff9d738f6d3802441669c2e8a6dccc250cd0` |
| Decision packet `106`                 | `07e0f9ca6d09e21ac892c46f76d94d999722049e201b8b1822154372f76b5f00` |
| Independent decision review `107`     | `da7cbb26e19b25c87d71e6a4f128d0f540e7ee049c26e788395d284dc3a645a8` |
| Conditional approval record `108`     | `d22051a81e619afbb246b30f95aeb98fa93515354098e4d73ed677c8eaac1a61` |
| Ordered production-source fingerprint | `a008bf610954d31a46a2dd4dd1e1fdebc8ec16aebb27d43adef6aa2c8f81aa8c` |
| Ordered focused-test fingerprint      | `bdc7b5302c74f2d7cd9024e813c2161f783bfb2810afb06b0308af7c29df1151` |

Each implementation fingerprint is the SHA-256 of the `shasum -a 256`
output for the ordered paths in the appendix. It binds tracked and untracked
files by current content rather than relying on a partial Git diff.

## Ownership and settlement verification

- `PROMPT_RUN_CANCELLATION_SESSION_REGISTRY` is constructed once by the Nest
  composition provider and the same injection token is supplied to submission
  and cancellation. The adapter owns a private instance `Map`; it has no
  static, ambient, persistence, or public lookup state. See
  `prompt-run-workflow.providers.ts:35-45,81-103` and
  `in-memory-prompt-run-cancellation-session-registry.ts:9-18`.
- `register` rejects a second active execution for the same orchestrator id and
  synchronously stores the exact opaque session with one `AbortController`.
  `claim` compares the exact session identity for completion, changes the
  record to settling, and deletes it before abort/close. Duplicate cancel,
  completion/cancel races, and stale completion are therefore no-ops after one
  claimant. See the registry adapter at `:20-79`.
- Submission receives the prepared `OrchestratorRun`, calls `register`, and
  calls `start` with the returned signal without an intervening `await`.
  Its finalizer uses the registry only after successful registration and falls
  back to the original direct close for all pre-registration failures. See
  `prompt-run-submission-workflow.ts:80-124`.
- Cancellation first applies the existing orchestrator/sub-agent projections,
  maps a sub-agent target back to its parent orchestrator id, then settles that
  one active record before publishing the cancellation reply. Cleanup failure
  is contained and cannot suppress the reply or a later cancel. See
  `run-cancellation-workflow.service.ts:82-132`.
- The registry tests exercise exact close count, stale identity, both
  completion/cancel orderings, duplicate registration, zero leftover record,
  and close failure. Cancellation workflow tests exercise parent/sub-agent
  targeting, ordering, unknown ids, and cleanup failure. These tests call the
  actual adapter and use-case classes rather than label-only terminal cases.

## Bounded cancellation and event admission

- Gateway stream consumption races the pending `iterator.next()` against the
  signal. Abort observes a later rejection, requests best-effort iterator
  return without awaiting it, and returns a cancelled result. Signal and run
  state are checked before every reasoning, trace, stream, delta, and completed
  reply projection. See `unified-runtime-text-stream.ts:31-133` and the same
  helper used by `legacy-model-reply-stream.ts:42-100`.
- The signal is carried through the actual prepared-route and route-answering
  path into both status and model response contexts. Unified execution places
  it only on `AgentRuntimeDriverExecutionInput`, while route-client creation
  deliberately does not receive it. Legacy model calls add it only to the
  process-local invocation object. See
  `prompt-run-prepared-route-execution.ts:22-52`,
  `prompt-run-route-answering.ts:20-89`, and
  `runtime-text-execution-context.ts:72-124`.
- Agent Runtime repeats the pending-next race at the material-admission
  boundary and checks the signal before yielding an admitted event and before
  admitting a completed result. Thus a provider event that settles after
  abort cannot cross the shared Agent Runtime boundary. See
  `runtime-driver-event-admission.ts:39-89,403-442`.
- The integrated Gateway test starts the actual submission workflow with the
  actual private registry and actual unified consumer over a never-resolving
  iterator. It proves the cancellation reply, submission promise, iterator
  return, one close, and zero record all settle within the bound, then proves a
  late event produces no trace, stream event, or reply delta.

## Concrete execution edges

| Surface            | Verified propagation                                                                                                                                                                                                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| OpenAI Agents SDK  | Both the full driver and legacy workflow client pass the exact signal as `Runner.run(..., { signal })`; stream advancement is cancellation-raced and no output is yielded after abort. The focused test exercises the real driver class and SDK invocation method while replacing only the network request result. |
| Strands Agents SDK | The real driver calls `agent.stream(..., { cancelSignal })`, races each generator advancement, and suppresses final output after abort. The focused test exercises the real driver class and exact SDK method/options.                                                                                             |
| Local CLI          | Full and legacy paths preserve the signal through the real local driver, workflow client, CLI adapter, and `CliCommandRunner`. `NodeCliCommandRunner` abort clears queued output, terminates the child with `SIGTERM`, and rejects as `AbortError`.                                                                |
| CLI attestation    | The version probe receives the same signal; its catch path rechecks cancellation and preserves `AbortError` rather than translating it to provider-host unavailable.                                                                                                                                               |

The reviewer also ran a real OS-process check against the built
`NodeCliCommandRunner`: `/bin/sleep 30` was spawned, the signal was aborted,
the pending iterator rejected with `AbortError`, and the child close event
reported `SIGTERM` within one second. This supplements the injected-child unit
test and proves that the process edge is not merely a mock label.

## Public and architecture boundary verification

- The only packet-`106` public TypeScript contract addition is optional
  `cancellationSignal?: AbortSignal` on
  `AgentRuntimeDriverExecutionInput`. The type is already exposed through the
  approved runtime-orchestration/read-model surfaces; no new export-map entry
  or dependency was added.
- The helper used to read a signal from legacy workflow input remains an
  internal application file and is not re-exported by a package entry.
  Gateway's registry port, adapter, and token are private to an application
  package that has no public export map.
- Searches of socket/CLI request contracts, trace/event projections,
  persistence paths, and package manifests found no session or signal field.
  `RuntimeTextExecutionContext.driverRequest()` also has an explicit test that
  it does not contain `cancellationSignal`; only the non-serializable driver
  execution input contains it.
- Gateway imports Agent Runtime only through the approved `inbound`,
  `read-model`, `runtime-orchestration`, and `composition` subpaths. The new
  cancellation adapter imports the opaque session from `inbound`; no deep or
  root-facade import was introduced. Root fitness and typecheck pass.
- No provider selection, native-tool/MCP allowlist, policy posture, workspace
  authority, transport DTO, trace schema, or persistence behavior is activated
  by this slice.

## Timing-race disposition

The review examined the interval between run creation and registry
registration. In the approved design, `routeExecutionPreparation.prepare()`
returns the run and submission immediately assigns it, registers the session,
and invokes `start` with no `await` between those operations. A socket-originated
cancel is a later event-loop task and therefore observes the record. The current
production publishers do not synchronously re-enter the cancellation use case
from inside `orchestratorRunStarted`.

A future collaborator that synchronously calls cancellation from inside that
publisher callback would be a new re-entrant composition behavior outside
packet `106`; it must not be introduced without moving registration into the
run-opening transaction or adding equivalent focused evidence. It is not a
current production path or a blocker for this exact implementation.

## Independent checks

| Check                                                  | Result                                                  |
| ------------------------------------------------------ | ------------------------------------------------------- |
| Gateway focused lifecycle tests                        | **PASS — 6 files / 26 tests**                           |
| Agent Runtime focused cancellation tests               | **PASS — 3 files / 6 selected tests**                   |
| Real local child termination test                      | **PASS — `AbortError`, `SIGTERM`, bounded child close** |
| Gateway complete test suite                            | **PASS — 262 files / 713 tests**                        |
| Agent Runtime package typecheck, build, lint           | **PASS**                                                |
| Chat Gateway package typecheck, build, lint            | **PASS**                                                |
| Root `npm run typecheck`                               | **PASS**                                                |
| Root `npm run fitness` with sandbox-local Python cache | **PASS**                                                |
| `git diff --check`                                     | **PASS**                                                |

The unmodified Agent Runtime full suite produced **100 passing files / 1001
passing tests** and **13 failures in one loopback/proxy test file**. Every
failure was accompanied by `listen EPERM 127.0.0.1` or its resulting timeout
because this sandbox forbids loopback listeners. Those rows are not accepted
as cancellation proof. The affected cancellation row was rerun alone without
a listener and passed, and the exact packet scope is independently covered by
the focused tests plus the real child-process check above.

The first root fitness attempt similarly failed only because system Python
tried to write bytecode under the host user cache. Re-running the same command
with `PYTHONPYCACHEPREFIX=/tmp/codex-a4-final-review-pycache` completed all
governance and documentation fitness checks successfully.

## Disposition

Packet `106` implementation is accepted for A4 fan-in. This report authorizes
no additional source expansion. Any new long-running substream, public
cancellation field, persistent/global registry, or provider/capability
activation requires its own owner and decision boundary.

## Fingerprint appendix

The production fingerprint uses these repository-relative paths in this exact
order:

```text
apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/prompt-run-cancellation-session-registry.ts
apps/components/generic-sub-domain/chat-gateway/adapters/outbound/memory/in-memory-prompt-run-cancellation-session-registry.ts
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.ts
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/run/run-cancellation-workflow.service.ts
apps/components/generic-sub-domain/chat-gateway/composition/prompt-run-workflow.providers.ts
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/prepared/prompt-run-prepared-route-execution.ts
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-answering.ts
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.ts
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.ts
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/model-reply/legacy-model-reply-stream.ts
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/model-reply/model-reply-answer-generation.ts
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/status-report/status-report-answer-generation.ts
apps/components/core-domain/agent-runtime/application/ports/outbound/agent-runtime-driver.ts
apps/components/core-domain/agent-runtime/application/ports/outbound/workflow-ai-client.ts
apps/components/core-domain/agent-runtime/application/runtime-driver-event-admission.ts
apps/components/core-domain/agent-runtime/composition/runtime-model-adapters.ts
apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/openai-agents-runtime-driver.ts
apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/openai-agents-workflow-ai-client.ts
apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/strands-agents-runtime-driver.ts
apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/local-cli-agent-runtime-driver.ts
apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/cli-workflow-ai-client.ts
apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/cli-command-runner.ts
apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/provider-host-mechanism-attestation.ts
```

The focused-test fingerprint uses these paths in this exact order:

```text
apps/components/generic-sub-domain/chat-gateway/adapters/outbound/memory/in-memory-prompt-run-cancellation-session-registry.test.ts
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.test.ts
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/run/run-cancellation-workflow.service.test.ts
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts
apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.test.ts
apps/components/generic-sub-domain/chat-gateway/composition/prompt-run.providers.test.ts
apps/components/core-domain/agent-runtime/test/agent-runtime-driver.test.ts
apps/components/core-domain/agent-runtime/test/runtime-host-invocation-admission.test.ts
apps/components/core-domain/agent-runtime/test/provider-host-enforcement.test.ts
apps/components/core-domain/agent-runtime/test/cli-workflow-ai-client-dip.test.ts
```
