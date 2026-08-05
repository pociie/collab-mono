# Slice 1 Integration Finding Packet

## role

- role: `integration-review-agent`
- status: `completed`
- review_mode: `read-only`
- purpose: define the serial integration order, shared-file ownership, additive
  compatibility transition, focused validation additions, and stop conditions
  for Slice 1.

## scope

Reviewed the Slice 1 integration seam across:

- `DesignEditorApp` orchestration and selected-target lifecycle
- `RequestQueuePanel` prompt, canvas-comment, variant, and edit-history coupling
- tool-local MCP DTOs and API calls
- the Vite MCP bridge, safe-tool router, and MCP process environment
- MCP tool schemas and the agent-runtime-observer Design Editor adapter
- current AI variant artifact generation and state writes
- current preview apply/reset behavior in `PreviewFrame` and
  `@collab/app-design-preview`
- Design Editor package scripts, unit-test configuration, and shell/preview-host
  smokes
- display-system consumption and the final shared stylesheet seam

This lane did not edit source, package manifests, tests, smoke scripts, or the
selected plan. Drag/drop, structural placement, recipe rendering, production
image generation, and source apply remain out of scope.

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `Codex integration review worker`
- task_or_agent_ref:
  - task: `task_180b616fcb27`
  - dispatch: `ctx_99547cad7807`
  - terminal: `term_f3db512e-62af-49cc-a1e9-f35754026167`
- source_revision: `6e86d98`
- started_at: `2026-07-27T03:03:37Z`
- completed_at: `2026-07-27T03:12:32Z`
- files_written:
  - `.collab.artifact/design-editor/conversational-variant-placement/20260727-slice1-foundation/35-integration-finding-packet.md`
- provenance_check: `dispatch-show matched task, dispatch, and worker terminal;
source revision matched 00-run-context.md`
- source_mutation_check: `no source or plan file written by this worker`

## evidence_inspected

Repository and selected-run evidence:

- `AGENTS.md`
- `config/project-structure/module-boundary-map.mjs`
- `docs/architecture/project-structure.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- `docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md`
- `.collab.artifact/design-editor/conversational-variant-placement/20260727-slice1-foundation/00-run-context.md`
- `.collab.artifact/design-editor/conversational-variant-placement/20260727-slice1-foundation/01-shared-evidence.md`

Design Editor application and bridge:

- `apps/tools/design-editor/src/DesignEditorApp.tsx`
- `apps/tools/design-editor/src/panels/RequestQueuePanel.tsx`
- `apps/tools/design-editor/src/mcp/designEditorApi.ts`
- `apps/tools/design-editor/src/mcp/toolTypes.ts`
- `apps/tools/design-editor/src/mcp/mcpBridgeClient.ts`
- `apps/tools/design-editor/server/mcpBridgeServer.ts`
- `apps/tools/design-editor/server/mcpToolRouter.ts`
- `apps/tools/design-editor/server/spawnCollabAgentMcp.ts`
- `apps/tools/design-editor/vite.config.ts`
- `apps/tools/design-editor/src/main.tsx`
- `apps/tools/design-editor/src/styles.css`

MCP adapter and tool contract:

- `apps/agent/collab-agent-mcp/src/tools/design-editor-tools.ts`
- `apps/agent/collab-agent-mcp/src/design-editor/app-adapter.ts`
- `apps/agent/collab-agent-mcp/src/design-editor/adapter-registry.ts`
- `apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts`
- `apps/agent/collab-agent-mcp/src/context/env.ts`
- `apps/agent/collab-agent-mcp/mcp-config.json`

Preview and control evidence:

- `apps/tools/design-editor/src/preview/PreviewFrame.tsx`
- `apps/tools/design-editor/src/preview/previewMessages.ts`
- `apps/tools/design-editor/src/preview/previewRuntimeClient.ts`
- `apps/tools/design-editor/src/state/previewStore.ts`
- `apps/tools/design-editor/src/state/queueStore.ts`
- `apps/tools/design-editor/src/style-model/styleManifest.ts`
- `apps/tools/design-editor/src/settings-model/designPropertyTypes.ts`
- `apps/tools/design-editor/src/settings-model/modulePriorityPropertyRegistry.ts`
- `apps/tools/agent-runtime-observer/src/contracts/editableDesignModel.ts`
- `apps/components/supporting-domain/design-preview/domain/preview-protocol/preview-protocol.ts`
- `apps/components/supporting-domain/design-preview/adapters/outbound/dom-operation-applier/dom-operation-applier.ts`

Scripts and configuration:

- `apps/tools/design-editor/package.json`
- `apps/agent/collab-agent-mcp/package.json`
- `apps/tools/design-editor/scripts/run-design-editor-task.mjs`
- `apps/tools/design-editor/scripts/smoke-shell.mjs`
- `apps/tools/design-editor/scripts/smoke-preview-host.mjs`
- `apps/tools/design-editor/vitest.config.ts`
- `config/deploy/targets/macbook-local.json`
- display-system public CSS assets already imported from `main.tsx`

## accepted_findings

### 1. Provider output is currently an unsafe proposal, not an executable contract

Accepted as a Slice 1 blocker.

- `providerVariantsFromJson` accepts a provider-authored `targetSelector` when it
  is non-empty.
- `providerOperation` only checks that the operation is `css-variable`, the name
  starts with `--`, and the value is a non-empty string.
- It does not prove that the selector is the promoted selected target, that the
  variable belongs to a selected editable control, or that the value satisfies
  the control's type/range/options.
- `fallbackProviderVariants` converts malformed provider output into a
  provider-labelled local variant, and the caller records this as a prepared
  result. This directly conflicts with the explicit failure-state invariant.

The first safe validator must pin target identity to the request snapshot,
ignore provider selector authority, use a closed node/property/binding
allowlist, reject duplicate operation addresses, and parse values by control
contract. A malformed, unavailable, blocked, failed, or cancelled provider
result must yield zero successful production concepts for that attempt.

### 2. The current artifact write path cannot prove revision or idempotency safety

Accepted as a Slice 1 blocker.

- `ai-design-variants.json` is read, copied, mutated, and written with plain
  `writeFile`.
- It has no aggregate revision, command idempotency key, causal turn reference,
  or stale-write rejection.
- The browser bridge creates a new stdio MCP client for each tool call. A
  module-local promise or in-memory mutex in one MCP process would therefore
  not serialize concurrent browser calls across spawned processes.
- `generateDesignVariants` reuses any existing variants for the request, but
  this is not equivalent to command idempotency and does not protect other
  transitions.

The new concept-set store must be authoritative and additive, use a
cross-process lock or equivalent compare-and-swap mechanism, re-read under that
lock, reject mismatched `expectedRevision`, deduplicate `idempotencyKey`, and
publish the legacy v1 view from the committed aggregate.

### 3. Existing preview status is recorded before the iframe proves the preview

Accepted.

`DesignEditorApp.previewVariant` calls `designEditor.previewDesignVariant`
before dispatching a window event. The `PreviewFrame` event handler starts an
async apply but does not return a promise to the app. A timed-out or partially
failed host apply can therefore leave the artifact at `previewed`.

Slice 1 needs an awaited preview-session controller from `PreviewFrame` to the
app integration. The MCP preview-decision command is recorded only after the
controller reports a clean successful group apply. A failure records preview
failure evidence without projecting the legacy variant to `previewed`.

### 4. Current multi-operation preview is reversible per operation but not atomic

Accepted as a Slice 1 blocker.

- `applyPreviewOperations` sends one `apply` request at a time.
- If a later request throws, earlier operations can remain applied while the
  active ID list is never committed.
- If a response has `ok: false`, later operations still run and all requested
  IDs are stored as active.
- There is no compensating reset of only the successfully applied IDs.
- `@collab/app-design-preview` can reset known operation IDs, so the first
  atomic session can be implemented in the Design Editor without changing the
  public protocol.

The safe tool-local algorithm is:

1. keep non-modal operations as the frozen baseline;
2. reset the prior modal-owned group and verify the response;
3. validate that each new operation has a unique target address;
4. apply operations serially while recording only successful IDs;
5. on any error or negative response, reset successful IDs in reverse order;
6. declare success only when all operations succeed;
7. reset the modal group on switch, close, Escape, target change, or explicit
   reset.

If this cannot be proven using existing v1 apply/reset semantics, Slice 1 must
stop instead of extending the public preview protocol opportunistically.

### 5. Selected-target changes currently clear cards but not their live preview

Accepted.

Both preview-target and anatomy-target selection clear `aiVariants`, but they
do not first reset an active variant preview. This can leave an operation on a
previous selector while the UI shows no variants. Target change must await
variant-session reset before adopting the new immutable target snapshot.

### 6. `accepted` currently conflates direction selection with source-planning intent

Accepted.

- The legacy type has only `generated`, `previewed`, `accepted`, and
  `discarded`.
- The current UI action is labelled `승인`.
- `acceptVariant` announces that the variant is being reflected in the source
  plan, even though source apply remains gated.

The new UI and aggregate must use distinct `selectedVariant`,
`acceptedPreviewEvidence`, and `sourceApproval` concepts. The existing
`acceptDesignVariant` tool can remain as a compatibility command whose
successful new-state projection maps `selectedVariant` to legacy `accepted`.
No new-state transition in Slice 1 may create source approval or source apply.

### 7. Reload cannot restore the current AI variant view

Accepted.

`loadDesignEditorSnapshot` does not read AI variant state, and
`DesignEditorApp` stores variants only in component state. A reload or target
selection loses the view until another write call happens. Add a read-only MCP
tool for the authoritative concept set (with the legacy projection in the same
result), add it to the safe router, and load it as part of the app snapshot or
an adjacent bounded query.

### 8. The current component seams require serial integration

Accepted.

`RequestQueuePanel` owns prompt composition, comment attachment, variant cards,
and edit history. `DesignEditorApp` owns all AI lifecycle calls and local
variant state. `PreviewFrame` owns the only iframe request channel and operation
ID bookkeeping. These three files cannot be assigned to independent workers at
the same time without conflicting state models.

Leaf conversation, ideation, gallery, compatibility, and preview-session models
can be built independently only after the contract freeze. Their mounting and
callback wiring must be serial.

### 9. Same-origin conversation streaming is the safest local transport boundary

Accepted as the preferred Slice 1 direction.

The browser UI should consume a tool-local `DesignConversationPort`, not socket
event names or a gateway URL. A Design Editor server adapter can connect to the
existing `/chat` Socket.IO namespace and expose a same-origin streaming
response to the browser while mapping only the needed events into local DTOs.
This avoids a chat-gateway public contract change and keeps reconnect/session
details out of React.

`COLLAB_CHAT_API` is the configuration source of truth. A tool-local resolver
may use `CHAT_PORT`/the gateway's current default only when the environment is
absent; it must not hardcode the macbook deploy value `3301`. The existing
`spawnCollabAgentMcp.ts`, MCP env resolution, and new conversation adapter must
share the same precedence. An unavailable endpoint becomes an explicit
conversation state, not a successful mock reply.

### 10. Themed gallery CSS can remain tool-local

Accepted.

Design Editor already imports display-system composition and all three public
CSS assets. The stylesheet already aliases shared colors, surfaces, radius,
shadow, spacing, typography, and motion tokens. Slice 1 does not need a
display-system public change.

The gallery/modal should use shared variables directly or a small tool-local
semantic alias layer. The final `styles.css` merge must also replace new raw
pixel rhythm with shared space/radius/type tokens where an existing token fits,
add responsive dialog rules, focus-visible treatment, and reduced-motion
handling. These rules affect editor chrome only; fixture/image pixels must not
inherit the editor theme as art direction.

## rejected_findings

- Rejected: mutate `design-editor/ai-design-variants/v1` into the new aggregate
  in place. It would make legacy compatibility and concurrency recovery
  ambiguous.
- Rejected: trust a model-returned selector when it happens to look like CSS.
  The request's promoted target is authoritative.
- Rejected: accept every custom property beginning with `--`. The initial
  allowlist must be closed and target/control-specific.
- Rejected: keep malformed provider output usable by relabelling a deterministic
  local variant as provider output.
- Rejected: treat `sourceApplyAllowed: false` alone as proof that `accepted`
  cannot be mistaken for source approval. UI and aggregate vocabulary must also
  separate the decisions.
- Rejected: implement atomic preview by resetting every host operation. Modal
  reset must own only its group and preserve unrelated edit/layout state.
- Rejected: add a public design-preview transaction request during Slice 1.
  Existing apply/reset is sufficient for a compensating tool-local session
  unless validation disproves it.
- Rejected: deep-import Design Editor's `styleManifest` into the MCP runtime.
  The target adapter must own its execution allowlist; the UI registry is not an
  MCP public contract.
- Rejected: deep-import chat-gateway or web-app private client code.
- Rejected: connect React directly to a hardcoded `3001` or `3301` endpoint.
- Rejected: show test-only image concepts as completed production generation.
- Rejected: allow image-direction selection to dispatch a preview operation or
  source candidate.
- Rejected: add new display-system tokens or change its public surface for this
  one tool consumer.
- Rejected: rewrite `DesignEditorApp`, `RequestQueuePanel`, and `PreviewFrame` in
  parallel.

## unresolved_decisions

These decisions must be frozen by the coordinator before implementation fan-out:

1. **New aggregate and read-tool name.** Recommended:
   `design-editor/design-concept-set/v1` and
   `designEditor.getDesignConceptSet`. Tool naming is a coordinator-owned public
   schema decision.
2. **Cross-process store primitive.** Recommended: a bounded lock file acquired
   with exclusive creation, re-read and revision check under the lock, write to
   a sibling temporary file, then atomic rename. The lock timeout and stale-lock
   recovery need explicit limits.
3. **First adapter allowlist.** Recommended: support only the already evidenced
   module-priority CSS variables and parsers in the target-specific MCP adapter.
   Other selected targets return `blocked` with the unsupported control IDs.
   If acceptable coverage requires changing the out-of-scope observer editable
   model, stop and request a new slice.
4. **Legacy calls without concurrency fields.** Recommended: keep optional
   inputs for compatibility, serialize them under the same store lock, and
   generate a command ID. The new UI must always send `expectedRevision` and
   `idempotencyKey`; legacy callers cannot claim retry deduplication.
5. **Conversation bridge shape.** Recommended: one same-origin streaming POST
   endpoint whose response is SSE-formatted and whose server adapter owns the
   Socket.IO connection. Confirm this against current authentication and
   reconnect behavior before coding.
6. **Fixture enablement.** Recommended: an explicit test-only launch/config flag
   with a visible `test fixture` origin badge and `reference-only` capability.
   Production builds may include the rendering path but must not enable the
   fixture by default.
7. **Planner placement.** Recommended: pure brief normalization, direction
   planning, and count policy live in
   `apps/tools/design-editor/src/ideation/`; MCP receives the frozen plan as
   data, validates its bounds, and compiles it with a versioned provider prompt.
8. **Modal baseline policy.** Recommended: preserve already-active non-modal
   preview operations as the baseline, block conflicting controls while the
   modal session is open, and reset only modal-owned IDs on close.

## implementation_recommendations

### Integration dependency order

Use this order; do not mount UI ahead of safety/storage contracts.

| Order | Gate and output                                                                                                                       | Depends on                               | May fan out after             |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ----------------------------- |
| 1     | Freeze target snapshot, generation/decision states, concept-set aggregate, legacy projection, command result, and optional MCP fields | current evidence                         | nothing                       |
| 2     | Implement and test pure direction/count planner plus prompt-profile version contract                                                  | order 1                                  | ideation leaf tests           |
| 3     | Implement target/control/value validator and remove malformed-output success fallback                                                 | orders 1-2                               | MCP pure validator tests      |
| 4     | Implement locked revision/idempotency store and v1 compatibility projector                                                            | orders 1 and 3                           | store/compat tests            |
| 5     | Integrate MCP handlers/tool schemas and add the read-only concept-set tool                                                            | orders 2-4                               | browser API DTO updates       |
| 6     | Freeze one chat URL resolver and implement the same-origin `DesignConversationPort` adapter                                           | order 1; gateway connection evidence     | chat leaf UI                  |
| 7     | Implement the tool-local preview variant session with compensating rollback                                                           | order 1; existing preview protocol tests | gallery live-preview leaf     |
| 8     | Build conversation, gallery, modal, fixture, filter, and a11y leaf components against frozen ports                                    | orders 2, 5-7                            | disjoint chat/gallery workers |
| 9     | Serially integrate `RequestQueuePanel`, `DesignEditorApp`, `PreviewFrame`, snapshot loading, target-change reset, and labels          | all earlier orders                       | no shared-file fan-out        |
| 10    | Serially merge `styles.css`, Vite/server composition, manifest/scripts, and smoke updates                                             | order 9                                  | independent validation        |
| 11    | Run focused unit/contract tests, shell/preview-host smokes, package builds, root typecheck, and fitness                               | order 10                                 | bounded revision only         |

Orders 1-5 are the critical path. Orders 6 and 7 may proceed in parallel only
after order 1. Chat and gallery components may proceed in parallel only after
their ports are frozen.

### Shared-file ownership map

| File or surface                                                                   | Single owner              | Allowed contributors                | Ownership rule                                               |
| --------------------------------------------------------------------------------- | ------------------------- | ----------------------------------- | ------------------------------------------------------------ |
| `apps/tools/design-editor/src/mcp/toolTypes.ts`                                   | contract integrator       | review only                         | freeze before UI/MCP fan-out                                 |
| `apps/tools/design-editor/src/mcp/designEditorApi.ts`                             | contract integrator       | review only                         | keep legacy functions; add optional aggregate/read DTOs      |
| `apps/agent/collab-agent-mcp/src/design-editor/app-adapter.ts`                    | contract integrator       | review only                         | authoritative MCP types/store ports                          |
| `apps/agent/collab-agent-mcp/src/tools/design-editor-tools.ts`                    | MCP integration owner     | review only                         | public tool schema and result compatibility                  |
| `apps/tools/design-editor/server/mcpToolRouter.ts`                                | bridge integration owner  | review only                         | additive safe read tool only                                 |
| `apps/tools/design-editor/server/mcpBridgeServer.ts`                              | bridge integration owner  | review only                         | retain source-unsafe denylist behavior                       |
| `apps/tools/design-editor/server/spawnCollabAgentMcp.ts`                          | bridge integration owner  | review only                         | shared chat URL precedence                                   |
| `apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts` | MCP integration owner     | pure-module workers                 | one serial merge for handler/store/validator calls           |
| `apps/tools/design-editor/src/DesignEditorApp.tsx`                                | app integration owner     | leaf authors review only            | all state/port mounting is serial                            |
| `apps/tools/design-editor/src/panels/RequestQueuePanel.tsx`                       | app integration owner     | chat/gallery authors review only    | reduce to compatibility composition; do not dual-edit        |
| `apps/tools/design-editor/src/preview/PreviewFrame.tsx`                           | preview integration owner | preview-session leaf author         | expose one awaited controller; serial merge                  |
| `apps/tools/design-editor/src/styles.css`                                         | visual integration owner  | leaf authors submit class inventory | final composition only after component markup freezes        |
| `apps/tools/design-editor/vite.config.ts`                                         | bridge integration owner  | none                                | compose same-origin conversation route once                  |
| both affected `package.json` files                                                | package integration owner | none                                | scripts/dependencies only after implementation shape freezes |
| `run-design-editor-task.mjs`, `smoke-shell.mjs`, `smoke-preview-host.mjs`         | validation owner          | feature owners review only          | update after stable selectors/labels                         |

Disjoint leaf scopes suitable for implementation workers:

- `src/ideation/**` and pure planner tests
- new MCP prompt/validator/store modules and their isolated contract fixtures,
  excluding the adapter integration file
- `src/chat/**`
- `src/gallery/**`
- `src/variants/**` pure compatibility/session models
- tool-local visual alias/layout files if the final owner imports them from
  `styles.css`

If two workers need any row in the shared table, stop the fan-out and assign a
single owner.

### Backward-compatible API and state transition

Recommended authoritative aggregate:

```ts
type DesignConceptSetArtifact = {
  schemaVersion: 'design-editor/design-concept-set/v1';
  id: string;
  appId: string;
  runId: string;
  requestId: string;
  threadId: string;
  turnId: string;
  targetSnapshot: {
    nodeId: string;
    targetId?: string;
    selector: string;
    targetKind?: string;
    propertyIds: string[];
  };
  revision: number;
  appliedCommandKeys: string[];
  generation: {
    state:
      | 'planned'
      | 'generating'
      | 'completed'
      | 'partial'
      | 'unavailable'
      | 'blocked'
      | 'failed'
      | 'cancelled';
    reason?: string;
    requestedCount: number;
    producedCount: number;
    promptProfileVersion: string;
  };
  plan: DesignConceptGenerationPlan;
  concepts: Array<ExecutableStyleConcept | ReferenceImageConcept>;
  decisions: DesignConceptDecision[];
  createdAt: string;
  updatedAt: string;
};
```

Compatibility rules:

- Keep `AiDesignVariant`, `AiDesignVariantData`, existing tool names, and the
  `aiDesign` result member readable.
- Add optional `conceptSet` and `commandResult` members to tool results.
- Add optional `threadId`, `turnId`, `targetSnapshot`, `ideationBrief`,
  `generationPlan`, `expectedRevision`, and `idempotencyKey` inputs. The new UI
  always supplies concurrency fields.
- Add one read-only tool for reload/recovery.
- Publish a v1 projection only from committed executable style concepts:
  - no decision -> `generated`
  - successful preview decision -> `previewed`
  - selected variant decision -> `accepted`
  - discard decision -> `discarded`
- Exclude image concepts and test fixtures from `AiDesignVariant[]`.
- Never project shortlist, image direction selection, accepted preview evidence,
  or source approval onto each other.
- Preserve `sourceApplyAllowed: false`, `approvalRequired: true`, and
  `preservesRuntimeData: true` in every executable legacy projection.

Required transition:

```text
conversation queued
  -> streaming
  -> completed | unavailable | blocked | failed | cancelled

generation planned
  -> generating
  -> completed | partial | unavailable | blocked | failed | cancelled

executable concept generated
  -> previewing
  -> previewed | preview-failed
  -> selected | discarded

reference image concept available/test-fixture
  -> shortlisted | direction-selected | discarded

selected executable concept
  -> accepted-preview-evidence (separate later action)
  -> source-candidate (out of Slice 1)
  -> source-approval (out of Slice 1)
```

`preview-failed` returns the executable concept to a retryable generated view;
it must not leave the v1 projection at `previewed`. Repeating a command with the
same idempotency key returns the original command result and does not increment
revision. A different command with stale `expectedRevision` returns a typed
`blocked` conflict containing current revision and no write.

### Smoke and test additions

Focused Design Editor unit tests:

- planner determinism, relevant axes only, default six, clamped 4-12, and
  explicit requested-count handling
- concept-set-to-v1 projection for all executable decisions
- image concepts and fixtures excluded from the v1 projection
- state reducer rejects illegal `direction-selected -> previewed` and
  `selected -> source-approved` shortcuts
- target compatibility rejects changed node/selector/property snapshot
- preview session switches A to B, resets on close/Escape/target change, and
  compensates partial apply in reverse order
- preview session preserves unrelated operation IDs
- duplicate selector/kind/property addresses are rejected before apply
- fixture origin remains visibly `test-only` and `reference-only`

Focused MCP contract/store tests:

- provider selector is ignored and replaced by the promoted target selector
- unknown property, malformed value, out-of-range value, duplicate operation,
  and unsupported target are `blocked`
- malformed JSON, timeout, provider error, and approval wait produce no
  successful provider concept and no fallback variant
- duplicate idempotency key returns the same result
- stale revision writes nothing
- two concurrent spawned processes do not lose either committed command
- v1 artifact projection stays readable by the old shape
- prompt artifact records profile version/hash while excluding credentials
- editor theme preference is absent from the provider prompt unless explicitly
  present in the brief

Update `smoke:shell` to assert:

- general conversation composer is enabled without a selected target
- generation remains disabled or guided without a compatible selected target
- target context chip updates after selection
- gallery modal uses dialog semantics and separates `참고 이미지`, `미리보기`,
  `이 방향 선택`, and `소스 승인 필요`
- test fixture has a visible test/reference-only badge
- provider unavailable is not presented as completed generation
- old internal IDs/source internals remain hidden
- modal has deterministic initial focus, focus containment, Escape close, and
  mobile full-screen fallback
- computed gallery chrome colors change with display preferences while fixture
  image metadata/art direction does not

Update `smoke:preview-host` to assert:

- an existing executable variant opens in the modal
- preview A applies to the current promoted selector
- switching to B removes A first
- close/Escape restores the frozen baseline
- an injected second-operation failure leaves neither operation applied
- target change clears cards only after reset
- selecting a direction does not call a source export/apply tool

Recommended script additions:

- Design Editor task runner entry: `smoke:variant-foundation`
- MCP package script: `test:design-editor` or
  `smoke:design-editor-contract`, implemented against built pure modules and a
  temporary artifact root
- keep existing `smoke:shell` and `smoke:preview-host` as required regression
  gates; do not replace them with the new smoke

### Stop conditions for the integration owner

Stop and return to the coordinator decision gate if any of the following occurs:

- the promoted target cannot be pinned independently of provider output
- the initial allowlist requires an out-of-scope observer contract change
- a value type cannot be parsed/range-checked from current owned evidence
- malformed or unavailable provider output still creates a successful variant
- cross-process writes cannot prove lock, revision, and idempotency behavior
- the v1 compatibility projection cannot be generated without changing the
  legacy required fields
- preview failure can leave any modal-owned operation applied
- reset must clear unrelated edit/layout operations to restore the baseline
- atomic behavior requires a non-additive public design-preview change
- target change cannot await modal preview reset
- `selected`, accepted preview evidence, and source approval cannot be kept
  separate in both UI and artifact state
- the new conversation adapter requires a chat-gateway event/payload change or
  private deep import
- no owner can establish the `COLLAB_CHAT_API` precedence
- a fixture can appear without a test-only/reference-only origin
- gallery chrome requires a display-system public contract change
- image concepts become executable or source-mappable
- any new UI path reaches a source export/apply function
- two implementation workers require the same shared file
- the existing shell or preview-host smoke can pass only by restoring the
  provider fallback
- the same validation root cause survives two bounded revision cycles

## validation_refs

No validation command was run in this review-only lane; the evidence above is
static source and configuration inspection.

Required focused implementation validation:

```sh
npm --prefix apps/tools/design-editor run typecheck
npm --prefix apps/tools/design-editor run test
npm --prefix apps/tools/design-editor run build
npm --prefix apps/agent/collab-agent-mcp run build
npm --prefix apps/agent/collab-agent-mcp run test:design-editor
npm --prefix apps/components/supporting-domain/display-system run typecheck
npm --prefix apps/components/supporting-domain/display-system run test
node apps/tools/design-editor/scripts/run-design-editor-task.mjs smoke:shell
node apps/tools/design-editor/scripts/run-design-editor-task.mjs smoke:preview-host
node apps/tools/design-editor/scripts/run-design-editor-task.mjs smoke:variant-foundation
npm run typecheck
npm run fitness
```

If the MCP script is named `smoke:design-editor-contract` instead of
`test:design-editor`, the validation report must use the chosen package script
consistently and record the exact command.

## residual_risk

- The first safe adapter allowlist may support only the module-priority target.
  Broader coverage should be reported as blocked, not approximated.
- The target app's editable artifact exposes property IDs, target selectors, and
  string adapter kinds, while the Design Editor owns richer binding/range
  registries. The two representations can drift until an explicitly owned
  adapter contract is approved.
- A lock-file store is safe only with bounded acquisition and a documented
  stale-lock policy. Process termination during projection still needs recovery
  tests.
- Legacy callers without `expectedRevision` and `idempotencyKey` remain
  compatible but cannot claim client-level stale intent detection or retry
  deduplication.
- The v1 preview protocol has no native transaction/group primitive. Slice 1
  can prove compensation for its own modal group but cannot claim a general
  cross-client transaction.
- Overlapping operation IDs or addresses from other preview clients can still
  affect baseline semantics; the modal should block conflicting local controls
  and document that its transaction ownership is tool-local.
- The current runtime artifact root remains
  `resources/artifacts/design-editor`, while this run's generated review
  evidence belongs under `.collab.artifact`. Moving runtime artifacts is a
  separate structure decision and should not be folded into Slice 1.
- Same-origin SSE over a Socket.IO server adapter still needs live evidence for
  authentication, disconnect, reconnect, cancellation, and backpressure.
- Current smokes depend on separately running services and write reports under
  runtime artifact directories. The validation report must distinguish fixture
  mode, provider-unavailable mode, and live-provider mode.
- `styles.css` is large and contains historical raw spacing/radius values.
  Slice 1 should validate the new gallery/modal surface without opportunistically
  reformatting the entire stylesheet.
- Production image-provider readiness remains intentionally unproven in Slice
  1. A partial plan plus explicit unavailable state is acceptable; a successful
     production image claim is not.
