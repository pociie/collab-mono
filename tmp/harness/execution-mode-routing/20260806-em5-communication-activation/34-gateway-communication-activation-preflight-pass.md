# Gateway Communication Activation Preflight Fan-In

## Result

`PASS-READY`

Three independent read-only traces over exact clean commit `a70b2f1` found a safe internal path to
activate workspace-independent `communication`. The implementation must be split into three
bounded checkpoints so provider mapping, direct execution, and effective routing are not activated
in one broad change.

This record does not make `communication` effective. It authorizes only the first dormant Gateway
foundation described below.

## Independent Preflights

| Concern                                              | Task ID             | Result       |
| ---------------------------------------------------- | ------------------- | ------------ |
| Credential-free provider-slot bijection              | `task_844ec6828f4b` | `PASS-READY` |
| Pre-opening direct-lane and lifecycle seam           | `task_b82bf7b6cbe0` | `PASS-READY` |
| Security, compatibility, and final acceptance matrix | `task_846958fe8a5a` | `PASS-READY` |

All three workers inspected the clean committed source without editing files or invoking a live
model.

## Confirmed Seam

The existing opening path resolves workspace material before purpose and mode evidence. Therefore
the effective decision cannot be inserted inside `PromptRunOpeningReadiness.prepare`.

The only accepted activation point is the start of `PromptRunSubmissionWorkflow.sendInLane`, before
opening readiness and before any await:

1. If the private flag is not exactly enabled, use the existing path without calling any new
   collaborator.
2. Synchronously derive purpose and the exact canonical communication profile.
3. Require high confidence, no explicit workspace path, no attachments, no context references,
   empty workstreams, empty capability requests, workspace `not_requested`, and enforced zero-grant
   posture.
4. Once these facts commit the direct lane, every later failure is terminal and fail-closed; the
   request must never replay through legacy routing.
5. Preserve existing run registry, binding, cancellation, continuation, event, and settlement
   ownership rather than inventing a second lifecycle.

The flag is `COLLAB_PROMPT_RUN_COMMUNICATION_MODE=enabled`, default off. Disabling or removing it is
the rollback and requires no state migration.

## Provider Mapping Contract

The Gateway-private producer must:

- snapshot only exact plain provider and auth records;
- reject duplicate provider IDs, duplicate per-provider model IDs, malformed descriptors,
  unsupported kinds, and the Agent Runtime 32-provider/64-model-per-provider/256-total bounds;
- sort providers by kind and configured ID with code-point comparison, independent of request
  order, defaults, aliases, and request provider/model/reasoning preferences;
- assign request-local `provider:slot:1` through `provider:slot:N` references;
- send Agent Runtime only slot, provider kind, sorted model IDs, and connection availability;
- retain configured IDs, base URLs, auth, credentials, paths, and adapter errors only in one frozen
  private reverse map;
- verify the returned slot, kind, and model against the exact snapshotted entry before conduct;
- create the final client from a singleton selected provider and exact owner model so the ordinary
  resolver cannot fall back to another provider or model.

Initial production readiness is narrower than the model catalog. Only a mechanism that proves no
tool, MCP, shell, filesystem, skill discovery, or implicit fallback may set
`connectionAvailable: true`. At current source this means the OpenAI API-key client; Anthropic CLI,
OpenAI CLI/cloud-signin, Ollama/local, and other mechanisms remain unavailable in this activation.
Test-only injected clients may be marked available only inside focused tests.

## Transcript And Conduct Contract

- Build the exact system/history/current-user transcript before credential-bearing adapter work.
- Measure UTF-8 bytes with `TextEncoder`; 8,000 passes and 8,001 fails, including multibyte
  boundaries.
- Call the Agent Runtime preparation port exactly once.
- Open one capability-free runtime route session only after a ready result is reverse-validated.
- Build only the selected workflow client and the `generateAgentReply` facet; do not build a
  context reviewer, structured-output collaborator, or runtime driver.
- Burn the one-shot allowance immediately before conduct with no intervening await.
- Execute one stream, with no retry, fallback, refund, worker, loop, agent, flow, or alternate
  provider/model selection.
- Cancellation before charge performs zero model calls. Cancellation after charge cannot publish
  success, retry, refund, or replay legacy execution.
- Every terminal path closes the exact runtime session and binding once and uses the existing
  started/delta/completed/error/cancelled envelopes.

## Forbidden Edges

The direct lane must call none of the following:

- workspace root/read/write resolution;
- document or context evidence readers;
- artifact, session-persistence, MCP, skill, or temporary-root materialization;
- structured routing or output, context reviewers, sufficiency review, or runtime drivers;
- tools, approvals, specialists, sub-agents, workers, declaration flows, shell, browser, or
  filesystem adapters;
- request/default provider, model, reasoning, team auto-route, or work-area selectors;
- public Socket/CLI DTO, event schema, Conversation, Agent Runtime owner/catalog, React, package,
  root export, boundary-map, governance, positive-authority, D2-D5, or other-mode changes.

## Bounded Implementation Checkpoints

### EM5-G1. Dormant Model Preparation Foundation

Implement the strict provider snapshot, private slot bijection and reverse validation, transcript
UTF-8 admission, Agent Runtime port alias, and focused composition tests. Do not call it from
submission and do not add/read the activation flag.

### EM5-G2. Dormant Direct Execution Collaboration

Implement an isolated communication collaboration that consumes an already committed canonical
profile, the G1 result, existing lifecycle collaborators, one-shot allowance, and exactly one
model stream. Keep it unwired from production submission while proving success, failure,
cancellation, continuation, zero-forbidden-call, and exactly-once cleanup cases.

### EM5-G3. Atomic Flag Activation

At the top of `sendInLane`, add the synchronous commitment and wire G2 under the exact private flag.
Prove flag-off legacy parity, effective no-workspace CLI and Socket behavior, built-process smoke,
temporary-root byte stability, and the full matrix. Obtain independent
`PASS-COMMUNICATION-ACTIVATION` before describing the mode as effective.

## Validation Baseline

The preflights passed these read-only focused checks:

- Agent Runtime owner/model resolution: 29 focused tests;
- Gateway provider/model composition: 20 focused tests;
- Gateway lifecycle and activation-adjacent seams: 125 focused tests;
- Gateway typecheck and clean diff checks.

Every implementation checkpoint must add its focused tests, then run the full Gateway package
suite, typecheck, lint, build, root typecheck, root fitness, touched-file formatting, and diff
checks. EM5-G3 additionally requires the built live no-workspace smoke; listener-free tests cannot
replace it.

## Next Executable Slice

Only EM5-G1 is executable now. Effective communication, model conduct through the new path, flag
activation, other modes, workspace-less `development_open`, and workflow observation UI remain
inactive.
