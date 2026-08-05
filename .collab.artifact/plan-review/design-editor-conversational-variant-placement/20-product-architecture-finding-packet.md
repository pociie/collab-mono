# Design Editor Conversational Variant Placement Product-Architecture Finding Packet

## role

Product Architecture Reviewer.

## scope

Read-only architecture review for an execution roadmap covering:

- conversational design-editor chat;
- modal comparison of AI variants;
- click/drag placement;
- graph recipe variants;
- approval-gated promotion into source work.

The review covers current tool UI, MCP adapter, chat-gateway runtime boundary,
reusable design-preview protocol/DOM host, the agent-runtime-observer preview
host, and the three selected historical design-editor plans. It does not
authorize source, runtime, package-export, or `docs/plan/**` changes.

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: Product Architecture Reviewer
- task_or_agent_ref:
  `task_b2542fbd193f` / `ctx_75cbe3b8137e` /
  `term_14fe71a7-9ead-419d-a8c4-a231d78f1501`
- started_at: `2026-07-27T02:21:31Z`
- completed_at: `2026-07-27T02:30:20Z`
- files_written:
  `.collab.artifact/plan-review/design-editor-conversational-variant-placement/20-product-architecture-finding-packet.md`
- provenance_check: `orca orchestration dispatch-show` verified the active task
  and dispatch; completion is reported by dispatch-scoped `worker_done`
- source_revision: `6e86d98` on `judangs/design-editor-prompting`

## evidence_inspected

Architecture and workflow:

- `AGENTS.md`
- `config/project-structure/module-boundary-map.mjs`
- `docs/architecture/project-structure.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`

Design editor:

- `apps/tools/design-editor/src/DesignEditorApp.tsx`
- `apps/tools/design-editor/src/panels/RequestQueuePanel.tsx`
- `apps/tools/design-editor/src/preview/PreviewFrame.tsx`
- `apps/tools/design-editor/src/preview/EditOverlayLayer.tsx`
- `apps/tools/design-editor/src/preview/editElementOperations.ts`
- `apps/tools/design-editor/src/mcp/designEditorApi.ts`
- `apps/tools/design-editor/src/mcp/toolTypes.ts`
- `apps/tools/design-editor/server/mcpToolRouter.ts`
- `apps/tools/design-editor/server/mcpBridgeServer.ts`
- `apps/tools/design-editor/scripts/run-design-editor-task.mjs`
- existing shell, preview-host, edit-mode, and MCP write-flow smoke scripts

MCP and AI variant adapter:

- `apps/agent/collab-agent-mcp/src/design-editor/app-adapter.ts`
- `apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts`
- `apps/agent/collab-agent-mcp/src/tools/design-editor-tools.ts`
- `apps/agent/collab-agent-mcp/package.json`

Chat runtime boundary:

- `apps/components/generic-sub-domain/chat-gateway/README.md`
- `apps/components/generic-sub-domain/chat-gateway/package.json`
- `apps/components/generic-sub-domain/chat-gateway/composition/chat-gateway.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/chat-gateway.tokens.ts`

Reusable preview boundary and host:

- `apps/components/supporting-domain/design-preview/README.md`
- `apps/components/supporting-domain/design-preview/package.json`
- `apps/components/supporting-domain/design-preview/domain/preview-protocol/preview-protocol.ts`
- `apps/components/supporting-domain/design-preview/adapters/outbound/dom-operation-applier/dom-operation-applier.ts`
- `apps/components/supporting-domain/design-preview/composition/browser-preview-host.ts`
- `apps/tools/agent-runtime-observer/src/design-preview-host/RuntimeDesignBridge.tsx`
- `apps/tools/agent-runtime-observer/src/design-preview-host/editableComponentRegistry.ts`
- `apps/tools/agent-runtime-observer/src/design-preview-host/designPreviewConfig.ts`
- coordinator-facing source-approval, candidate-merge, and source-apply scripts
  under `apps/tools/agent-runtime-observer/scripts/`

Selected planning history:

- `docs/plan/design/design-editor-functional-ui-ai-queue-plan.md`
- `docs/plan/design/design-editor-interactive-controls-enhancement-plan.md`
- `docs/plan/design/design-editor-element-edit-mode-plan.md`

## current_findings

### Capability and gap inventory

| Product concern        | Current capability                                                                                                                                                                                                         | Material gap                                                                                                                                                                                                                                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chat intake            | The queue has a selected-target prompt composer and live-sync comment drafts. Submission persists a request and immediately invokes variant generation.                                                                    | It is a one-shot form, not a conversation: there is no transcript, turn model, assistant message, retry/resume state, thread projection, or durable relation from a conversational turn to one variant set.                                                                                                            |
| AI execution           | The MCP adapter opens a Socket.IO chat-gateway session, emits `send_chat_prompt`, consumes delta/final/error/approval events, and parses 1–3 variants.                                                                     | Gateway event and payload details are embedded in a large app adapter. There is no design-specific outbound port, contract test, cancellation surface, explicit provider-unavailable result, or concurrent-turn protection.                                                                                            |
| AI variant persistence | `ai-design-variants.json` v1 persists requests, variants, status, source, approval flags, and runtime-data preservation. Existing variants are reused by request id.                                                       | It has no conversation/thread/turn ids, variant-set aggregate, baseline, recipe graph, revision, idempotency key, causal provenance, error state, or transition validation. Read-modify-write has no optimistic concurrency control.                                                                                   |
| Variant safety         | Provider output is constrained to JSON and `css-variable` operations, with count limits and `sourceApplyAllowed: false`.                                                                                                   | Provider-authored `targetSelector`, any `--*` variable name, and arbitrary CSS values are accepted. The preview registry honors an explicit selector, so model output can escape the selected target/control allowlist. This must be fixed before graph recipes broaden the operation vocabulary.                      |
| Variant review UI      | Variant cards can preview, accept, or discard. A new preview resets the preceding variant operation group.                                                                                                                 | There is no modal, baseline/alternative comparison, keyboard/focus contract, comparison transaction, visual diff, or explicit “keep preview versus reset on close” decision. “승인/accept” is easily confused with source approval.                                                                                    |
| Preview application    | The editor converts variants to reusable `PreviewOperation[]`; the host applies reversible CSS/class/attribute/text operations and can reset by operation id.                                                              | Multi-operation application is sequential and non-atomic. A mid-sequence failure can leave a partial variant. Variant operations can stack with edit-mode operations, so comparisons may use a dirty baseline. Reset bookkeeping also assumes the original DOM nodes remain mounted.                                   |
| Selection              | The host emits hover/click selection for stable component, slot, or semantic targets. The editor resolves promoted anatomy and measurements.                                                                               | In `edit-elements`, the host is synchronized to `select` but an outer event shield blocks iframe interaction; the user normally selects first and edits second. There is no placement-target or drop-zone event.                                                                                                       |
| Drag/resize            | The overlay supports moving the selected existing element with `transform`, resizing with width/height, hide, delete proposal, image replacement, reset, history, layout-context strategy metadata, and source candidates. | This is visual offset/resize, not placement. It cannot express insertion, before/after/inside anchors, sibling order, component creation, constrained drop zones, or a durable placement intent. Some metadata proposes `position`, `flex-order`, or `grid-placement`, but the built operation still uses `transform`. |
| Graph recipe variants  | None found in the reviewed design-editor, MCP, preview, or plan contracts.                                                                                                                                                 | The term needs a frozen product contract. A provider must not be allowed to invent arbitrary graph nodes, selectors, or executable operations.                                                                                                                                                                         |
| DOM structural preview | The reusable host can only change styles, attributes, classes, or text on existing elements.                                                                                                                               | It cannot insert, clone, reorder, replace, or remove DOM nodes as reversible structural transactions. Click/drop placement of new components therefore cannot honestly be called a live structural preview today.                                                                                                      |
| Source candidates      | Live preview operations map to source candidates. Diagnostics can export candidate plans, bounded work-packet drafts, merge proposals, and dry-run merge reports. Unsafe source mappings remain blocked.                   | Accepting an AI variant does not itself create a reviewed preview patch or preserve the selected recipe/placement provenance through the source-candidate chain.                                                                                                                                                       |
| Approval and apply     | Candidate merge approval is explicit; dry runs do not mutate source work packets; confirmed scripts are outside ordinary UI; source file apply requires explicit confirmation.                                             | The UI and status vocabulary do not clearly distinguish visual selection, preview review acceptance, merge approval, source-work-packet mutation, and source-file apply. Approval artifacts also need stale-input checks when recipe/variant revisions are introduced.                                                 |
| Validation             | Package tests and dedicated shell/preview/edit-mode/MCP/source-artifact smokes exist.                                                                                                                                      | No conversational transcript smoke, variant-modal accessibility/rollback smoke, graph compiler property tests, placement-intent smoke, provider-output allowlist test, or cross-client lost-update test exists.                                                                                                        |

### Product invariant

The roadmap should preserve one explicit promotion chain:

```text
conversation turn
  -> immutable variant set
  -> selected variant (product decision, not source approval)
  -> reversible preview session
  -> accepted preview evidence
  -> source candidates
  -> bounded source work packets
  -> merge approval
  -> explicit source-work-packet mutation
  -> explicit confirmed source-file apply
```

No earlier state implies a later approval. In particular:

- “selected variant” is not “source approved”;
- “preview accepted” is not “merge approved”;
- “merge approved” is not “source applied.”

### Module ownership and non-ownership

| Boundary                                      | Owns for this roadmap                                                                                                                                                                                                                        | Must not own                                                                                                                                    |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `@collab/feature-conversation`                | Reusable conversation, exchange, turn, and execution language if a new durable conversation concept is needed across products.                                                                                                               | Design variant, placement, preview DOM, or source-promotion policy.                                                                             |
| `@collab/app-chat-gateway`                    | Runtime WebSocket/CLI/RSC ingress and composition of conversation and agent-runtime use cases. Its current Socket.IO interface is a runtime transport.                                                                                       | A new reusable design-editor public facade. The package intentionally has no `exports` map; the editor and MCP package must not deep-import it. |
| `@collab/artifact-collab-agent-mcp`           | MCP tool contract, a design-prompt outbound port, concrete Socket.IO chat-gateway adapter, provider-response validation, application-adapter mapping, and run-artifact persistence.                                                          | Chat product domain policy, design-editor React UI, generic DOM preview semantics, or source-file mutation.                                     |
| `@collab/tool-design-editor`                  | Conversation projection UI, prompt composer/transcript, comparison modal, selected variant state, click/drag overlay, placement intent capture, recipe inspection, preview-session coordination, and proposal-only source-promotion actions. | Model execution, arbitrary gateway wiring, generic host protocol rules, or confirmed source apply.                                              |
| `@collab/app-design-preview`                  | Generic versioned preview messages, capabilities, measurement/layout context, stable target selection, reversible preview operations, and DOM adapter behavior.                                                                              | Conversational chat, modal UX, AI recipe policy, source candidates, approval, or app-specific selectors.                                        |
| `@collab/tool-agent-runtime-observer`         | App-specific editable target registry, selector resolution, source mapping, run artifacts/scripts, and explicit confirmed apply/revert commands.                                                                                             | Generic editor UX or generic design-preview protocol vocabulary.                                                                                |
| `agent-runtime-observer` preview host adapter | Install the reusable host with the observer’s allowed origins and stable target registry.                                                                                                                                                    | Variant generation, graph recipe decisions, or approval policy.                                                                                 |

### Recommended contract placement

1. Keep a `DesignConversationThread`, `DesignConversationTurn`,
   `DesignVariantSet`, `DesignRecipeGraph`, `PlacementIntent`, and
   `VariantSelectionDecision` contract inside the design-editor MCP/application
   collaboration first. Do not export them from chat-gateway.
2. Persist them additively in a new versioned artifact or separate artifacts;
   keep a reader/projection for `design-editor/ai-design-variants/v1`.
3. Keep graph recipes above the preview protocol. A deterministic compiler
   converts allowlisted recipe leaves to existing `PreviewOperation[]`.
   Proposal-only structural leaves remain non-executable.
4. Promote only host-generic placement/hit-test or structural-operation
   semantics into `@collab/app-design-preview`, and only after at least one
   safe consumer contract is proven. If new request kinds or structural
   operations are required, negotiate a v2 capability; do not silently expand
   `collab-design-preview/v1`.
5. Encapsulate Socket.IO event details in a dedicated MCP outbound adapter
   behind a `DesignVariantPromptPort`. Do not add chat-gateway exports merely
   for implementation convenience.

### Safest phased execution slices

#### Slice 0 — Contract freeze and current-path safety repair

Freeze:

- thread, turn, variant-set, recipe-graph, placement-intent, decision, revision,
  and idempotency shapes;
- the state transition table;
- provider output allowlists;
- compatibility projection from `ai-design-variants/v1`;
- source-promotion vocabulary.

Repair the current provider boundary before adding recipe power:

- pin target identity/selector to the selected promoted target;
- accept only declared control/property ids and operation kinds;
- parse values through control-specific validators;
- reject unknown graph nodes, selectors, properties, and source bindings;
- return explicit `unavailable`, `blocked`, `failed`, `cancelled`, and
  `completed` generation states.

Stop condition: do not start modal or placement writes if untrusted provider
output can still address arbitrary selectors/properties.

#### Slice 1 — Durable conversational turn flow

- Introduce an additive send-turn operation rather than changing existing
  enqueue/generate behavior in place.
- Put transport details behind the MCP outbound port/adapter.
- Persist user turn, generation state, assistant summary/error, and produced
  variant-set id atomically or with an expected revision.
- Project legacy requests/variants as read-only historical turns.
- Render a transcript and retry/cancel/resume affordances without source
  promotion.

This slice should not change the design-preview protocol.

#### Slice 2 — Transactional variant comparison modal

- Add a modal owned by the design-editor UI.
- Compare a frozen baseline and 1–3 alternatives from one immutable variant
  set.
- Start with one live iframe and explicit A/B switching; do not open multiple
  preview hosts until performance and isolation evidence justify it.
- Give comparison a preview session id and operation-group id.
- Reset the preceding alternative before applying the next; on any apply
  failure, roll back the entire group.
- On close, either restore baseline or require an explicit “keep this preview”
  action.
- Replace user-facing “approve” with “select variant” or “send to preview
  review.” Retain the legacy `acceptDesignVariant` adapter method as a
  compatibility alias until callers migrate.

#### Slice 3 — Placement intent and graph recipes, proposal-only

- Define placement as intent, not raw pixels:
  `inside | before | after | replace`, stable container/anchor target ids,
  normalized point, sibling hints, layout context, and required capability.
- Distinguish current `transform` movement as `visual-offset-preview`; do not
  claim it is reorder or persisted placement.
- Let click/drag create a ghost overlay and a `PlacementIntent`.
- Generate 1–3 `DesignRecipeGraph` alternatives referencing allowlisted target,
  control, and capability ids.
- Require deterministic ids, acyclic executable dependencies, explicit
  proposal-only nodes, dynamic-data policy, and rollback ordering.
- Compile only style/attribute/text leaves supported by the existing host.
  Insertion/reorder/component-creation leaves remain preview-unavailable with a
  visible reason.

This slice proves the product model without prematurely adding structural DOM
mutation.

#### Slice 4 — Optional reusable placement capability

Open only if Slice 3 proves that proposal-only placement is insufficient.

- Add negotiated host capabilities for placement hit-testing/drop zones.
- Add a v2 request/event contract or an explicitly negotiated compatible
  extension.
- Add a reversible structural transaction model before implementing insert,
  reorder, clone, or replace in the DOM applier.
- Preserve old-host fallback: v1 hosts still support selection, measurement,
  current style operations, and reset; placement controls become disabled with
  a reason.
- Implement observer-specific eligible containers and component factories in
  the observer host adapter, not the generic SDK.

#### Slice 5 — Approval-gated recipe promotion

- Persist selected variant and recipe revision through preview evidence and
  source candidates.
- Require accepted preview evidence before candidate work packets.
- Continue using merge proposal, explicit merge approval, dry run, confirmed
  work-packet mutation, and confirmed source-file apply as separate gates.
- Bind approval to proposal id, recipe revision/hash, packet ids, write scopes,
  approved modes, and validation gates.
- Mark approval stale after any relevant variant, recipe, mapping, or write
  scope change.
- Keep ordinary design-editor actions limited to proposal/export/dry-run.

### Acceptance criteria by slice

Slice 0:

- Provider output cannot change a selector, property, operation kind, or value
  outside the selected target’s declared capability set.
- Unknown or malformed output is rejected as blocked/failed; it is not replaced
  by a variant presented as successful AI work.
- Existing `ai-design-variants/v1` artifacts still load.
- Two writes with the same idempotency key do not duplicate a turn/variant set.
- A stale expected revision fails without overwriting newer artifact state.

Slice 1:

- A user can see persisted user/assistant/status turns after reload.
- Every generated set references exactly one originating turn and target
  snapshot.
- Failure, timeout, provider unavailable, approval requested, cancel, and retry
  are explicit states.
- No design-editor or MCP source imports chat-gateway private files.
- Sending a turn cannot mutate source candidates, source work packets, or
  source files.

Slice 2:

- The modal presents baseline and all alternatives with title, rationale,
  affected groups, safety, and unavailable reasons.
- Keyboard focus is trapped; Escape/close has deterministic reset behavior;
  labels and status are accessible.
- Switching alternatives never leaves operations from the preceding
  alternative.
- Partial application rolls back the whole comparison group.
- Selecting a variant persists a product decision but leaves every source
  approval/apply flag false.

Slice 3:

- Click/drag creates a typed placement intent using stable target ids and
  normalized geometry.
- Unsupported containers or operations are blocked with a user-visible reason.
- Every executable graph is deterministic, validates, and compiles only to
  allowlisted existing preview operations.
- Structural recipe leaves remain proposal-only and never invoke DOM or source
  mutation.
- Current drag-move remains reversible and is labeled as a visual offset, not a
  source-safe placement.

Slice 4:

- Capability negotiation prevents placement requests from reaching old hosts.
- Structural apply/reset is transactionally reversible across insert/reorder/
  replace operations and DOM rerenders, or the feature remains disabled.
- Host-specific component factories and eligible drop containers do not leak
  into the generic design-preview domain.
- Select and use-product behavior remains compatible with v1.

Slice 5:

- Selected variant id, recipe id/revision/hash, placement intent, accepted
  preview evidence, and source mapping remain traceable through each artifact.
- Stale approval cannot promote changed packets or write scopes.
- Dry run changes neither `source-apply-work-packets.json` nor source files.
- Only a separately approved and explicitly confirmed command can mutate
  bounded work packets or source files.
- Runtime data, labels, metric values, chart points, and user content remain
  excluded unless explicitly classified as static design copy.

### Compatibility risks

1. **Artifact breakage:** changing `ai-design-variants.json` v1 in place will
   break current UI/MCP/run artifacts. Use additive artifacts or a new schema
   with a legacy reader.
2. **Protocol drift:** adding request kinds under the literal v1 protocol can
   make old hosts appear compatible when they are not. Use handshake
   capabilities and a versioned contract for structural placement.
3. **Runtime-app coupling:** importing chat-gateway internals would violate its
   process-only boundary. Keep transport compatibility in an adapter and
   contract tests.
4. **Lost updates:** current run artifacts use unguarded read-modify-write.
   Conversational turns and modal decisions need idempotency and revision
   checks before concurrent clients are supported.
5. **Dirty comparison baseline:** variant, settings-control, layout, and
   edit-mode operations have separate local bookkeeping and can stack.
   Comparison requires an explicit preview session/layer policy.
6. **Non-atomic preview:** sequential operation apply can leave partial state.
   Modal comparison requires group rollback.
7. **DOM lifecycle:** reset stores original element references; rerenders can
   orphan them. Structural operations need a stronger transaction/re-resolution
   model.
8. **Responsive layout mismatch:** `transform` is not flex/grid/table placement.
   Persisting it as source placement would encode the wrong semantic intent.
9. **Approval ambiguity:** current “accept/approve” copy can be mistaken for
   source authorization. Freeze distinct terms and statuses before UI work.
10. **Prompt-output authority:** raw provider selectors and CSS variable names
    are currently too trusted. Graph recipes would magnify this risk unless the
    compiler is allowlist-based.

### Write parallelism

Parallel-safe after Slice 0 contracts are frozen:

- new conversation UI components/tests that do not touch
  `DesignEditorApp.tsx` or `RequestQueuePanel.tsx`;
- new modal components/accessibility tests that do not touch shared app state;
- graph model/compiler and property tests in new files;
- placement overlay prototypes against frozen fixtures;
- chat-gateway socket contract tests and design-preview tests in separate
  packages;
- validation script preparation while selectors and expected text remain
  fixtures, not final assertions;
- read-only audits across all boundaries.

Must be serialized or have one explicit integration owner:

- `DesignEditorApp.tsx` state composition;
- `RequestQueuePanel.tsx` migration from form/cards to transcript;
- `app-adapter.ts`, `toolTypes.ts`, and MCP tool schemas;
- `agent-runtime-observer-adapter.ts` artifact read-modify-write and prompt
  execution;
- artifact schema migration and compatibility reader;
- provider allowlist/compiler contract;
- design-preview protocol/request-kind changes;
- DOM applier changes and observer host consumption of those changes;
- variant preview-session/layer/reset semantics;
- source-candidate, merge-proposal, approval, and source-work-packet promotion;
- any two writes to the same run artifact or source write scope.

Safe execution wave:

```text
contract/safety owner (serial)
  -> parallel UI component, model/compiler, adapter-test, validation lanes
  -> single DesignEditorApp/MCP integration owner
  -> package validations in parallel
  -> cross-module typecheck + fitness + end-to-end smokes (serial fan-in)
  -> source-promotion work only after explicit approval
```

## accepted_candidates

- Preserve the existing preview-first and source-approval-gated architecture.
- Treat current drag movement as reversible visual offset, not complete
  placement.
- Add conversation and variant-set contracts additively.
- Encapsulate chat-gateway transport behind an MCP outbound port/adapter.
- Use an editor-owned comparison modal with one isolated live preview first.
- Keep graph recipes in the design workflow layer and compile them to the
  generic preview protocol.
- Keep unsupported structural recipes proposal-only until a reversible,
  capability-negotiated host contract exists.
- Preserve chat-gateway as a private runtime app with no new public export.
- Preserve confirmed source mutation in coordinator-facing observer scripts,
  outside ordinary design-editor UI.

## rejected_candidates

- Do not rename existing packages or edit root workspace/TypeScript references
  for this feature.
- Do not import chat-gateway composition, providers, or tokens into the editor
  or MCP package.
- Do not make the generic design-preview package own chat, modal, AI, recipe
  selection, source candidates, or approval policy.
- Do not let model output directly choose CSS selectors, CSS variable names,
  source files, source bindings, graph node kinds, or executable placement
  operations.
- Do not represent multiple simultaneous iframes as the first comparison
  implementation.
- Do not call current `transform` drag a flex/grid reorder or source-safe
  placement.
- Do not add insert/reorder/remove DOM operations without group rollback,
  rerender behavior, capability negotiation, and host tests.
- Do not make variant acceptance imply source approval.
- Do not allow ordinary modal/chat controls to invoke confirmed source apply.

## deferred_candidates

- Multi-iframe side-by-side visual comparison after performance, display-sync,
  and preview-session isolation evidence.
- Generic structural DOM operation support after proposal-only graph recipes
  prove a product need.
- Component registry placement and component creation after observer-specific
  factory/source-mapping contracts exist.
- Reusable conversation-domain additions if design-editor thread concepts prove
  useful beyond this tool.
- Streaming assistant prose in the UI; durable final/status turns can ship
  first.
- Reorder for repeated groups until sibling identity and source mapping are
  stable.

## unresolved_decisions

- Product definition of “graph recipe”: operation dependency DAG, layout
  alternative graph, component-composition graph, or a combination. Slice 0
  must choose one canonical meaning.
- Whether closing comparison always restores baseline or allows a persisted
  preview selection by default.
- Whether placement MVP covers existing-element relocation only or also
  component creation. Creation should remain deferred unless explicitly
  selected.
- Whether one run may host multiple concurrent conversation threads. Current
  artifact writes are not safe for this without revisions/locking.
- Which control-specific CSS value validators are authoritative for provider
  output.
- Whether an accepted recipe must first materialize a normal preview patch or a
  new recipe-preview evidence artifact. Reusing preview-patch review is safer
  unless graph provenance cannot fit additively.
- Who is authorized to create `source-candidate-merge-approval.json` in the
  future product UI. The current coordinator-facing script boundary should
  remain until this is explicitly decided.

## proposed_changes

For the coordinator’s execution-roadmap plan:

1. Add Slice 0 as a mandatory safety and contract gate.
2. Name the module owner and non-owner for every new contract.
3. Make conversation, modal, placement intent, graph compilation, optional host
   structural capability, and source promotion separate slices.
4. Include the state/promotion chain and distinct user-facing vocabulary.
5. Include the write-parallelism matrix above; do not parallelize shared
   contracts or shared run artifacts.
6. Require additive compatibility for current variant artifacts and v1 preview
   hosts.
7. Require provider allowlisting and transactional preview rollback before
   broadening AI operations.
8. Keep source promotion as a final, separately approved slice.

## validation_refs

Exact existing gates for implementation slices:

```sh
npm --prefix apps/tools/design-editor run typecheck
npm --prefix apps/tools/design-editor run test
npm --prefix apps/tools/design-editor run build

npm --prefix apps/agent/collab-agent-mcp run build

npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint

npm --prefix apps/components/supporting-domain/design-preview run typecheck
npm --prefix apps/components/supporting-domain/design-preview run test
npm --prefix apps/components/supporting-domain/design-preview run build

npm --prefix apps/tools/agent-runtime-observer run typecheck
npm --prefix apps/tools/agent-runtime-observer run test
npm --prefix apps/tools/agent-runtime-observer run build

node apps/tools/design-editor/scripts/run-design-editor-task.mjs smoke:shell
node apps/tools/design-editor/scripts/run-design-editor-task.mjs smoke:preview-host
node apps/tools/design-editor/scripts/run-design-editor-task.mjs smoke:edit-mode
node apps/tools/design-editor/scripts/run-design-editor-task.mjs smoke:mcp-write-flow

node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs
node governance/public-surfaces/package-export-surface-fitness.mjs --strict
node governance/public-surfaces/package-public-import-fitness.mjs --strict
node governance/public-surfaces/root-facade-fitness.mjs --strict

npm run typecheck
npm run fitness
```

Required new focused gates before roadmap completion:

- unit tests for provider target/control/value allowlisting;
- legacy v1 artifact projection and new artifact schema tests;
- idempotent turn append and stale-revision rejection tests;
- Socket.IO design-prompt adapter contract tests for complete, error, timeout,
  unavailable, approval-requested, cancel, and retry;
- modal focus/keyboard/reset/keep-preview tests;
- preview group apply rollback test on operation N failure;
- clean-baseline test when manual edit/settings operations already exist;
- recipe graph schema, acyclicity, deterministic compilation, allowlist, and
  proposal-only node property tests;
- placement intent normalization and unsupported-container tests;
- old-host capability fallback tests;
- source promotion provenance and stale-approval tests;
- browser smoke for transcript reload, modal A/B switching, drag placement
  ghost/proposal, reset, and confirmation that source artifacts are unchanged.

This review did not execute build/test/smoke commands because it changed only
the requested generated review artifact. Implementation owners must run the
focused package gates first and the cross-module gates after fan-in.

## residual_risk

- The current provider response boundary can address selectors and CSS
  variables beyond the selected declared control set; this is the highest
  near-term product-safety risk.
- Existing artifact persistence is not safe for concurrent chat clients or
  overlapping status writes.
- Existing preview reset is reversible for stable mounted nodes but is not a
  general transaction system across rerenders or structural operations.
- Product language around graph recipes and placement is not yet canonical;
  implementation before the Slice 0 decision would create incompatible models.
- Source approval is materially safer than the new conversational/variant
  surfaces, but UI wording can still imply stronger authorization than the
  underlying state provides.
