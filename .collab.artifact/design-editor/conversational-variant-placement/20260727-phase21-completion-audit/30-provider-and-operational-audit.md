# Phase 21 Provider And Operational Audit

## decision

`local_provider_slice_incomplete; paid_and_manual_evidence_deferred`

Phases 19-20 closed the previously reported local structured-planning,
actual-Socket.IO, transactional-ledger happy-path, and selected-image pixel
conditioning gaps. The remaining completion blocker in the active plan is still
the real-provider end-to-end criterion at
`docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md:2328-2329`,
but three cost/governance correctness gaps and one configuration/diagnostic gap
can and should be closed locally before any credentialed operation.

No paid endpoint was contacted during this audit. Targeted tests ran with the
OpenAI and Design Editor image-provider environment removed.

## Current local capability evidence

| Area                            | Current evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Audit result                                                                                      |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Structured direction planning   | The port seals a versioned prompt and preserves provider/fallback provenance (`apps/agent/collab-agent-mcp/src/design-editor/design-direction-planning-port.ts:8-62`, `:76-177`); strict allowlists, exact 4-12 allocation, and semantic duplicate rejection are enforced at `:179-271`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Locally closed.                                                                                   |
| Actual Chat Gateway integration | Production code opens `/chat` over Socket.IO, emits `open_session` and `send_chat_prompt`, and consumes delta/completion/error events (`apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts:667-704`, `:754-813`). The integration test uses a real local Socket.IO server rather than an in-memory emitter (`apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-direction-planning.integration.test.ts:16-56`, `:59-120`), and the no-selection error/new-turn retry bridge is similarly exercised (`apps/tools/design-editor/server/designConversationBridge.test.ts:124-213`, `:270-307`).                                                                                                                                                                                                                                                                 | Locally closed; deployed endpoint/provider smoke remains external.                                |
| Generator port and HTTP adapter | The port has explicit partial/failure/cancel events and capability metadata (`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-port.ts:9-98`). The adapter retries only transient HTTP responses, stops on abort, and emits per-candidate failures (`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/openai-images-http-adapter.ts:150-216`, `:218-299`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Locally closed for fake HTTP behavior.                                                            |
| Pixel-conditioned follow-up     | Durable selected-image identity is hydrated onto every candidate (`apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts:176-229`). Capability advertises reference conditioning only with an artifact resolver (`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/openai-images-http-adapter.ts:124-147`); realpath, bytes, SHA-256, and dimensions are rechecked (`:36-67`) before multipart `/v1/images/edits` dispatch (`:218-272`, `:429-457`). Stale-hash and symlink-escape tests prove zero provider calls (`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/openai-images-http-adapter.test.ts:115-220`), and the composed follow-up test proves the selected bytes reach every edit request (`apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-image-generation.test.ts:326-390`). | Locally closed; real output quality remains external.                                             |
| Cost/quota happy path           | The orchestrator reserves the full bounded candidate ceiling before provider start (`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-orchestrator.ts:98-173`). Production composition selects the run-local file ledger (`apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts:232-261`), whose lock and atomic replacement serialize instances (`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/file-image-generation-governance.ts:179-249`). Cross-instance oversubscription, settlement, release, and exact replay are covered (`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/file-image-generation-governance.test.ts:13-72`).                                                                                                                                                  | Happy path locally closed; recovery and actual-consumption gaps remain below.                     |
| Partial/error/cancel/retry      | Durable terminal states and retry predecessor/fingerprint guards are explicit (`apps/agent/collab-agent-mcp/src/design-editor/design-image-operation-contracts.ts:8-60`, `apps/agent/collab-agent-mcp/src/design-editor/design-image-operation-store.ts:85-165`). Partial materialization, one bounded regeneration round, critic failure, and critic-time cancellation are covered by fake ports (`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-orchestrator.test.ts:251-301`, `:369-443`, `:554-687`); adapter 429 and non-retryable 400 behavior are covered at `apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/openai-images-http-adapter.test.ts:43-113`.                                                                                                                                                                                   | Locally covered at the state-machine/adapter level; metered settlement under interruption is not. |

Phase 19 and 20 correctly classified these local slices as passed while
deferring deployment and paid evidence
(`.collab.artifact/design-editor/conversational-variant-placement/20260727-phase19-structured-direction-chat-integration/80-validation-report.md:7-19`,
`.collab.artifact/design-editor/conversational-variant-placement/20260727-phase20-pixel-conditioned-follow-up/80-validation-report.md:7-18`).

## Ranked local gaps

### P0 — Runtime-restart reconciliation leaks the transactional reservation

`reconcileInterruptedDesignImageOperations` changes the durable operation's
governance projection to `released`
(`apps/agent/collab-agent-mcp/src/design-editor/design-image-operation-store.ts:350-395`),
but the runtime wrapper only calls that operation-store function
(`apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts:306-318`).
It never calls `FileTransactionalImageGenerationGovernance.release`, whose
record is the source used to recompute reserved totals
(`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/file-image-generation-governance.ts:156-176`,
`:305-325`). A process death after authorization can therefore leave cost and
quota reserved in `image-generation-governance-ledger.json` even though the
operation is later shown as cancelled/released. The current restart test creates
an ungoverned stale operation and asserts only the operation projection
(`apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-image-generation.test.ts:393-484`),
so it cannot detect this split-brain state.

Bounded no-paid slice: reconcile stale authorized operations against the same
file ledger before terminalizing them, make release idempotent across a second
runtime, and add a cross-instance test that proves reserved cost/quota returns
to zero and a predecessor-pinned retry can reserve again. Include crash-window
tests for repeated reconciliation so the two durable artifacts converge rather
than merely agreeing in memory.

### P0 — Settlement records planned candidates, not actual provider starts

The event reducer already tracks exact `candidate-started` IDs
(`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-port.ts:301-325`).
The orchestrator instead settles
`initial request candidate count + planned regeneration count`
(`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-orchestrator.ts:444-506`).
If cancellation, transport failure, or an early-ended provider stream occurs
after only part of a sequential batch starts, the ledger and durable operation
overstate consumed image units and settled cost. This is conservative for the
ceiling, but it contradicts the plan's “actual consumed unit” claim at
`docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md:2170-2176`
and can prematurely exhaust quota.

Bounded no-paid slice: define a billed-unit observation in the provider event
contract (at minimum, count `candidate-started` per initial/regeneration
dispatch), settle from those observed units, and preserve the existing full
`maxCandidates` reservation until terminalization. Add fake-provider matrices
for cancel before first start, cancel after one of several starts, partial
success plus stream error, retryable regeneration, and replay; assert both
operation governance and file-ledger totals.

### P1 — Vision critic dispatch is outside cost/quota governance

The critic capability exposes provider/model/abort support but no billing or
quota quote
(`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/openai-responses-image-quality-critic.ts:57-64`).
Its composition requires an explicit key/model but no cost estimate or ceiling
(`:160-183`). The orchestrator authorizes only the image generator at
`apps/agent/collab-agent-mcp/src/design-editor/design-image-generation-orchestrator.ts:123-173`,
then may issue one paid critic request per materialized candidate and again
after regeneration (`:223-239`, `:327-415`). Consequently, enabling the critic
can add metered calls that are neither projected, reserved, settled, nor visible
in the durable governance record (`apps/agent/collab-agent-mcp/src/design-editor/design-image-operation-contracts.ts:25-46`).

Bounded no-paid slice: add an operator-supplied critic unit estimate and bounded
critic quota; reserve the worst-case generation plus critique/regeneration
envelope transactionally before either provider starts; settle generation and
critique units separately. Use fake generator/critic ports to prove denial makes
both provider start counts zero, critic unavailability is explicit, and
cancel/error/retry cannot exceed the combined authorization.

### P1 — Explicit configuration and operational diagnostics are incomplete

Image generation is truthfully opt-in and fails unavailable without provider,
key, model, and unit estimate
(`apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/openai-images-http-adapter.ts:390-426`);
the image variables are documented in `.env.example:61-72` and
`apps/agent/collab-agent-mcp/README.md:40-68`. However:

- Direction planning and conversation silently default to `codex` and
  `runtime-default`/no model
  (`apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts:754-765`,
  `:815-827`; `apps/tools/design-editor/server/designConversationBridge.ts:293-315`).
  `COLLAB_DESIGN_EDITOR_AI_PROVIDER`, `COLLAB_DESIGN_EDITOR_AI_MODEL`, and
  `COLLAB_DESIGN_EDITOR_AI_TIMEOUT_MS` are absent from `.env.example:61-72`.
- Root Turbo uses strict environment filtering, but only `OPENAI_API_KEY` is
  passed; none of the Design Editor AI/image, cost, quota, critic, or timeout
  variables appear in `turbo.json:3-40`. Thus root `turbo run dev/test/build`
  does not provide a reproducible configuration path even though direct
  workspace/deploy invocation may inherit the shell.
- Provider capabilities and ledger snapshots remain internal. The app adapter
  advertises generation/cancel operations but no provider-readiness capability
  (`apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts:2306-2337`),
  and the safe bridge has no read-only provider diagnostic tool
  (`apps/tools/design-editor/server/mcpToolRouter.ts:1-39`). Operators learn
  missing configuration only after creating an unavailable image operation and
  cannot inspect redacted provider/model, conditioning mode, cost quote,
  remaining reserved/settled budget, quota, critic readiness, or Chat Gateway
  endpoint readiness before dispatch.

Bounded no-paid slice: make direction provider/model/timeout explicit (or
document a deliberate Chat Gateway runtime-default policy), add every referenced
variable to the canonical env and Turbo pass-through contract, and add config
fitness tests. Expose a read-only, credential-redacted provider diagnostic that
calls capability methods and the ledger snapshot only—never provider
`start`/`critique`—and surface it in the existing diagnostics drawer. Test
disabled, incomplete, ready-with-fake-provider, conditioning-disabled,
governance-denied, ledger-config-mismatch, and Chat Gateway-unreachable states
with provider call count fixed at zero.

## Evidence that remains external

These are not current local implementation gaps:

1. A deployment-operator smoke against the configured production Chat Gateway
   endpoint, proving network/auth/routing beyond the local real-Socket.IO
   protocol server.
2. A separately approved, strictly capped credentialed image generation and
   image edit run proving provider-account quota/cost receipts, real
   partial/error/cancel/retry behavior, and output/conditioning quality. This is
   explicitly deferred by
   `docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md:2267-2286`.
3. A separately approved credentialed vision-critic run proving the production
   model's schema adherence and visual judgments. Local mock Responses coverage
   does not establish real model quality.
4. Manual screen-reader and physical-touch evidence, which the plan keeps
   separate from provider implementation
   (`docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md:2295-2303`).

No external run should begin until the two P0 ledger/accounting slices and the
combined critic-governance gate pass with local fake providers. After that, one
operator-owned capped smoke can collect the external evidence without weakening
the default-unavailable or no-paid-call safety boundary.

## Audit validation

- MCP provider/direction/governance targeted suite: 8 files / 42 tests passed.
- Design Editor Chat/config/planning/gallery targeted suite: 5 files / 30 tests
  passed with the package-scoped Vitest configuration.
- An initial workspace-root `npm exec vitest` invocation used the wrong test
  environment and produced `document is not defined` for the DOM suite; the
  correctly package-scoped rerun above passed. This was command configuration,
  not product evidence.
- Source files were not edited and no provider credential or paid request was
  used.
