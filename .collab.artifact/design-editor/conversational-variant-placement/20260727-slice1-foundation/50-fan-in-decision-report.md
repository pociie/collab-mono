# Slice 1 Fan-In Decision Report

## status

- decision: `proceed-with-bounded-slice`
- selected_plan:
  `docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md`
- source_revision: `6e86d98`
- source_apply_allowed: `false`
- production_image_generation_allowed: `false`

## inputs

- `00-run-context.md`
- `01-shared-evidence.md`
- `15-prompt-strategy-finding-packet.md`
- `25-visual-system-finding-packet.md`
- `35-integration-finding-packet.md`

All three review dispatches completed with matching tracked task, dispatch, and
terminal provenance. No review worker edited product source or the selected
plan.

## accepted_decisions

### 1. Provider output is proposal data

Provider output may contain only typed `controlId` and value proposals. It does
not own selectors, CSS variable names, source paths, markup, or executable
operations. A target-specific trusted compiler expands accepted proposals into
preview operations.

Candidate validation is atomic. An unknown, unrequested, duplicate, invalid, or
out-of-range control blocks the complete candidate. Malformed JSON, timeout,
approval wait, provider failure, and unavailable transport produce an explicit
non-success generation state and never a provider-labelled local fallback.

### 2. The first executable registry is deliberately bounded

The first registry supports the current source-plan-evidenced controls for:

- `module-priority-table`
  - density
  - minimum width
  - cell padding
  - selected-row tone
- `runtime-static-correlation`
  - grid opacity
  - point scale
  - tooltip density
  - insight-card density

The correlation controls are included because the selected product scenario is
graph-focused and their trusted operation groups already exist in
`sourcePatchPlan.ts` and `previewControlPresets.ts`. Other nodes return a typed
`unsupported-target-control-registry` result. They do not receive table or
correlation fallback operations.

The request-selected node, exact declared overlay selector, and requested
property IDs are authoritative. A provider selector is optional input evidence
only; a mismatch blocks the candidate and is never copied into the result.

### 3. Ideation is tool-owned and deterministic

The Design Editor owns pure:

- `DesignIdeationBrief`
- relevant diversity-axis selection
- stable conservative/core/divergent/experimental direction planning
- adaptive concept-count policy
- image-concept reference contract
- legacy v1 gallery projection

Count policy is bounded to `4..12`, defaults to `6`, uses `4` for low
complexity, `8` for high complexity, and adds `2` for broad exploration while
remaining within the bound. Explicit requested count wins after bounding.
Slice 1 has one maximum regeneration round but does not invoke production image
generation.

Current Editor theme state is not an implicit ideation input. Theme/style words
are included only when the user explicitly requests them.

### 4. Image concepts are reference-only

`DesignImageConcept` has a discriminating `kind: "image-concept"`,
`executable: false`, and `sourceApplyAllowed: false`. It carries stable
artifact/provenance, dimensions, aspect ratio, content hash, rationale, and alt
description. It contains no preview operation, source candidate, or raw remote
URL.

Slice 1 may display explicit test fixtures for gallery validation. Fixtures:

- are labelled `테스트 픽스처 · 생성 결과 아님`;
- do not contribute to production counts or success messages;
- cannot preview, download as a provider result, or promote to source; and
- default off outside an explicit development/test gate.

Provider unavailable remains an unavailable state even when legacy executable
variants or fixtures are visible.

### 5. Legacy v1 stays readable

`design-editor/ai-design-variants/v1`, existing MCP tool names, and the
`aiDesign` result member remain additive-compatible. New concept data is a
sibling, not an in-place schema rewrite.

The new runtime artifact uses:

- filename: `design-concept-sets.json`
- schema: `design-editor/design-concept-sets/v1`
- result member: optional `conceptSets`
- read tool: `designEditor.getDesignConceptSets`

It references executable v1 variant IDs rather than copying their mutable
status. When absent, the browser may project v1 variants into legacy gallery
sets without inventing briefs, directions, counts, images, or provider success.
Legacy variants remain readable; later executable preview must revalidate them
against the current registry.

Runtime artifacts remain under the existing
`resources/artifacts/design-editor` helper. This run's review and validation
evidence remains under `.collab.artifact`. Moving runtime artifacts is a
separate structure decision; there is no dual-write.

### 6. Revision/idempotency is required before authoritative writes

The concept-set store uses a bounded cross-process lock, re-read under lock,
expected-revision check, idempotency-key replay/conflict behavior, sibling
temporary write, and atomic rename. A stale revision or conflicting replay
writes nothing.

Legacy callers without concurrency fields remain readable and serialized, but
only the new UI path may claim stale-intent and retry-deduplication guarantees.

### 7. Conversation and generation are separate actions

The UI exposes a general conversation composer that remains usable without a
selection, and a distinct `시안 만들기` action that requires a compatible
target. The transport is hidden behind a tool-local `DesignConversationPort`.

The final transport direction is a same-origin Design Editor server adapter
over the existing Chat Gateway Socket.IO namespace, using `COLLAB_CHAT_API` as
the source of truth. This adapter is a later serial integration item in Slice
1; React must not deep-import Chat Gateway internals or hardcode port `3001` or
`3301`.

### 8. Gallery/modal and labels are product-local

The gallery uses a portal-backed native `<dialog>` with no second preview
iframe. The modal compares:

- executable variants;
- reference image concepts;
- independently labelled test fixtures.

Actions are distinct:

- executable: `현재 선택에 미리보기`, `시안 선택`, `폐기`;
- image reference: `작업 참고로 선택`;
- fixture: detail/shortlist only.

`시안 선택` is local selection state and does not call the legacy
`acceptDesignVariant` path during the foundation. `승인` is removed from the
gallery. Source approval remains a later, explicit workflow.

### 9. Display System owns theme; Design Editor owns layout

No Display System public surface changes are needed. The new UI consumes the
already imported public runtime and CSS tokens. Product-specific modal/grid
layout stays inside Design Editor.

Desktop/tablet uses a 2–4 column grid with a 260px minimum card width. The
dialog is bounded to 1440×920 with a 48px viewport gutter. Below 768px it
becomes full-screen and one-column. Images use `object-fit: contain`.
Keyboard, focus return, Escape, live status, alt text, and reduced-motion
behavior are required.

Generated/fixture image pixels do not inherit or get post-processed with the
Editor theme. Only the gallery chrome follows display preferences.

### 10. Preview transaction work remains serial

Existing preview applies multiple operations non-atomically and records MCP
preview status before the iframe proves success. The UI foundation may expose
the preview action only through the current bounded path, but Slice 1 cannot be
declared complete until a tool-local awaited preview session:

1. freezes unrelated operations as baseline;
2. resets only the prior modal group;
3. validates unique operation addresses;
4. applies serially and records successful IDs;
5. compensates successful IDs in reverse on any failure; and
6. resets on switch, close, Escape, target change, or explicit reset.

No public design-preview transaction protocol is added unless existing
apply/reset semantics prove insufficient and a new decision gate is opened.

## rejected_decisions

- raw provider CSS variables or generic CSS sanitization as the primary safety
  boundary
- partial candidate filtering
- provider-authored selectors
- provider-error fallback displayed as provider success
- in-place replacement of the v1 artifact
- image concepts with executable/source operations
- implicit Editor-theme injection into ideation prompts
- production image-provider enablement in Slice 1
- a second preview iframe inside the modal
- `시안 선택` calling source acceptance
- public Display System changes for the product-specific gallery
- direct React connection to a hardcoded Chat Gateway URL

## implementation_waves

### Wave A: disjoint leaves

May run in parallel after this report:

1. `apps/tools/design-editor/src/ideation/**`
   - pure contracts, planner, count policy, compatibility projection, tests
2. new MCP pure modules only
   - trusted control registry/compiler
   - versioned provider prompt profile
   - focused tests
3. `apps/tools/design-editor/src/{chat,gallery,visual-system}/**`
   - presentational conversation panel
   - gallery view model/modal
   - explicit fixtures
   - token-clean responsive CSS and pure tests

### Wave B: serial safety/storage integration

- concept-set store with revision/idempotency/lock tests
- MCP adapter/tool schemas/read tool and bridge allowlist
- browser DTO/API projection
- provider fallback removal and explicit generation states

### Wave C: serial app/preview integration

- `PreviewFrame` awaited atomic modal session
- `DesignEditorApp` state and target-reset wiring
- `RequestQueuePanel` compatibility reduction
- `main.tsx` style import and final shared CSS integration
- label separation and fixture gate

### Wave D: validation

- focused unit and adversarial tests
- package typecheck/build/tests
- shell, preview-host, and variant-foundation smokes
- root typecheck and architecture fitness
- validation packet with fixture/provider-unavailable/live-provider distinction

## stop_conditions

Stop the affected wave if:

- provider target/control/value cannot be pinned to trusted current evidence;
- one invalid proposal can still yield a partial executable candidate;
- provider failure can still look successful;
- concept writes cannot prove cross-process revision/idempotency behavior;
- a modal-owned preview operation can survive failure, close, or target change;
- reset requires removing unrelated editor operations;
- image reference selection can reach preview/source callbacks;
- fixtures can appear as production generation;
- the same shared integration file has more than one writer; or
- a public Chat Gateway, Display System, or design-preview contract change is
  required without a new bounded decision.

## baseline

- root dependency install completed from the lockfile.
- Design Editor: typecheck passed; 17 test files / 57 tests passed.
- MCP: build passed after prerequisite supporting-domain builds.
- Display System: typecheck passed; 2 test files / 6 tests passed.
