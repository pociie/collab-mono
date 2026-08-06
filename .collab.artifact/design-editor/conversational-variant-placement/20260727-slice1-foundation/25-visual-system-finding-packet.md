# Slice 1 Visual-System Finding Packet

## role

`visual-system-agent`

Review-only owner for display-system token consumption, responsive sizing, and
theme/accessibility consistency. This packet does not select generated-image art
direction, provider policy, preview protocol, or source-approval semantics.

## scope

- Review the current `RequestQueuePanel`, `DesignEditorApp`, Design Editor CSS,
  display-system public runtime/styles, and current UI smokes.
- Define the smallest accessible conversation plus concept-gallery/modal
  foundation for Slice 1.
- Specify shared-token reuse, responsive dimensions, production versus
  test-fixture presentation, and focused validation.
- Recommend exact leaf/integration/test files without editing source or the
  selected plan.

## execution_provenance

- `execution_mode`: `orca_orchestration`
- `executor`: `term_c4fde3eb-d5dc-406a-bd50-c3bbd2422ab8`
- `task_or_agent_ref`: `task_66bed754e18e / ctx_ff9315712718`
- `started_at`: `2026-07-27T03:03:36Z`
- `completed_at`: `2026-07-27T03:08:52Z`
- `files_written`:
  - `.collab.artifact/design-editor/conversational-variant-placement/20260727-slice1-foundation/25-visual-system-finding-packet.md`
- `provenance_check`: `orca status --json` reported runtime `ready`;
  `orca orchestration dispatch-show --task task_66bed754e18e --json` matched
  dispatch `ctx_ff9315712718`, this terminal, and `dispatched` status.

## evidence_inspected

- Repository routing and operating guidance:
  - `AGENTS.md`
  - `config/project-structure/module-boundary-map.mjs:295-299,343-347`
  - `docs/architecture/project-structure.md`
  - `docs/architecture/module-operating-model.md`
  - `docs/operations/agent-workflow.md`
- Selected execution evidence:
  - `docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md`
    sections 7.1-7.4, 9.1-9.4, 10, 11.4-11.7, Phase 0, Phase 2, Slice
    Rules, Validation Evidence Contract, and First Safe Execution Slice
  - `.collab.artifact/design-editor/conversational-variant-placement/20260727-slice1-foundation/00-run-context.md`
  - `.collab.artifact/design-editor/conversational-variant-placement/20260727-slice1-foundation/01-shared-evidence.md`
- Current Design Editor implementation:
  - `apps/tools/design-editor/src/panels/RequestQueuePanel.tsx:13-278`
  - `apps/tools/design-editor/src/DesignEditorApp.tsx:118-124,384-505,681-779`
  - `apps/tools/design-editor/src/main.tsx:1-22`
  - `apps/tools/design-editor/src/styles.css:1-100,1653-1709,1927-2349,2624-2671`
  - `apps/tools/design-editor/src/design-system/SettingsPanel.tsx`
  - `apps/tools/design-editor/src/mcp/toolTypes.ts:81-101`
- Display-system public surface and runtime:
  - `apps/components/supporting-domain/display-system/README.md`
  - `apps/components/supporting-domain/display-system/package.json`
  - `apps/components/supporting-domain/display-system/styles/design-system.css:20-165,218-260`
  - `apps/components/supporting-domain/display-system/styles/themes.css`
  - `apps/components/supporting-domain/display-system/styles/component-vars.css:45-53`
  - `apps/components/supporting-domain/display-system/composition/browser-display-runtime.ts`
  - `apps/components/supporting-domain/display-system/composition/react-display-system.tsx`
  - `apps/components/supporting-domain/display-system/adapters/outbound/document-root/document-root-display-port.ts`
- Current tests and browser smokes:
  - `apps/tools/design-editor/vitest.config.ts`
  - `apps/tools/design-editor/scripts/run-design-editor-task.mjs`
  - `apps/tools/design-editor/scripts/smoke-shell.mjs:32-181`
  - `apps/tools/design-editor/scripts/smoke-preview-host.mjs:406-436`
  - `apps/tools/design-editor/scripts/smoke-edit-mode.mjs:81-166`
  - existing model tests under `apps/tools/design-editor/src/**/*.test.ts`
  - display preference policy tests under
    `apps/components/supporting-domain/display-system/domain/display-preferences/`

## accepted_findings

### 1. The current public display-system surface is sufficient

`main.tsx` already starts the public browser runtime and imports the three
public style assets. The runtime applies `data-theme`, `data-color-theme`,
`data-font-family`, and `data-font-scale` to the document root, and the shared
CSS resolves color, typography, spacing, radius, elevation, and motion from
those attributes.

Slice 1 needs no display-system package, export, theme, or runtime change. New
conversation/gallery CSS belongs to the Design Editor. This preserves the
supporting-domain boundary and the run-context prohibition on public
display-system changes.

### 2. The rail cannot remain the variant comparison surface

The app shell fixes the left rail to `minmax(260px, 300px)`, while
`RequestQueuePanel` currently owns the selected-only composer, comment drafts,
variant cards, and edit history in one `SettingsPanel`. It also resets the draft
whenever the selected target changes and blocks submit when there is no
selection. This is incompatible with selection-independent conversation and
with a minimum 260px concept-card grid.

The minimal change is not a rail-wide redesign:

- mount a tool-local conversation panel in the existing left rail;
- retain comment attachment and edit history as secondary rail content;
- remove the variant-card rendering responsibility from
  `RequestQueuePanel.tsx:225-275`;
- render comparison in one portal-backed modal mounted by the serial
  `DesignEditorApp.tsx` owner.

### 3. Use a native modal dialog, not a custom overlay

The smallest accessible modal is a `<dialog>` rendered to `document.body` with
`createPortal`, opened through `showModal()`. It should have:

- `aria-labelledby` and an optional `aria-describedby`;
- one `cancel`/Escape path that invokes the same close/reset callback;
- initial focus inside the dialog (the heading with `tabIndex={-1}` is suitable
  for this large-content dialog);
- return focus to the exact opener;
- one visible close button with an accessible name;
- native top-layer modality instead of hand-authored `aria-modal`, background
  inerting, and focus trapping.

The dialog must not mount a second `PreviewFrame` or iframe. Slice 1 can compare
legacy executable variants by card metadata and apply a chosen preview to the
single existing workbench preview. The preview action may close the dialog and
move focus to the workbench status; reopening preserves the selected card.
This is the smallest implementation that respects the one-live-preview
invariant. Simultaneous modal-and-iframe viewing is not required for the
foundation.

### 4. Conversation semantics must separate chat from generation

The conversation panel should contain:

- a heading and target-context chip;
- a message list with `role="log"`, `aria-live="polite"`, and
  `aria-relevant="additions text"`;
- a separate concise `role="status"` for queued/streaming/error state, rather
  than repeatedly announcing the whole transcript;
- a labelled textarea and a normal form submit button named
  `메시지 보내기`;
- a distinct `시안 만들기` action.

With no target selected, `메시지 보내기` remains enabled when transport and
content are valid. `시안 만들기` is disabled and references visible guidance
through `aria-describedby`. The context chip should read, for example,
`선택 없음 · 일반 디자인 대화 가능`, not the current instruction that a
component must be selected before any request.

The current `소스 승인 필요` badge beside the composer is rejected. Replace it
with neutral copy such as `대화와 미리보기는 소스를 변경하지 않습니다`.
Source approval belongs to the later source workflow, not the chat form.

### 5. Gallery actions must express artifact kind and must not say “승인”

Executable legacy `AiDesignVariant` cards and reference image concepts can
share a visual card shell, but must expose different actions:

- executable: `현재 선택에 미리보기`, `시안 선택`, `폐기`;
- reference image: `작업 참고로 선택`, optional detail/download actions, and
  no preview/source action;
- fixture reference: detail-only/shortlist-only in test mode, with no
  persistent selection, preview, download, or source action.

`시안 선택` is a tool-local selection/shortlist state. It must not call the
current `acceptVariant` path until the coordinator/source-safety owner proves
that the command does not mean source-plan acceptance. Current evidence at
`DesignEditorApp.tsx:465-481` explicitly describes that path as reflecting the
variant into a source plan and reports it as “approved.” The visual foundation
should not expose that semantic under a renamed button.

### 6. Production, unavailable, and fixture states need independent axes

Use two independent presentation fields rather than a single “has concepts”
boolean:

- generation lifecycle: `idle | loading | partial | completed | unavailable |
failed | cancelled`;
- item provenance: `legacy-executable | provider | test-fixture`.

Rules:

- existing `AiDesignVariant` items remain real executable results and display
  their existing `source` (`local-design-rules` or `provider`);
- `unavailable`, `failed`, and `cancelled` are status/empty states and do not
  become `completed`;
- provider unavailable may still show executable legacy variants, alongside
  the notice `참고 이미지 생성 연결 없음 · 실행 가능한 시안만 표시합니다`;
- test image concepts never contribute to production result counts or success
  announcements;
- fixture cards live in a separately labelled region,
  `UI 검증용 참고 이미지`, and every card carries
  `테스트 픽스처 · 생성 결과 아님`;
- fixture injection is allowed only through test/component props, or through an
  explicit `import.meta.env.DEV` plus `?galleryFixture=1` smoke gate. It must
  default off and be unreachable in a production build;
- a fixture image uses descriptive alt text, but the visual badge and section
  label communicate provenance independently of alt text.

### 7. Reuse canonical shared tokens; add only layout aliases locally

New CSS should consume the canonical variables directly:

| UI role                     | Shared token                                                                                                                                          |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| page/backdrop               | `--bg`, `--bg-overlay`                                                                                                                                |
| dialog/card/detail surfaces | `--bg-elev-1`, `--bg-elev-2`, `--bg-inset`                                                                                                            |
| text                        | `--fg-strong`, `--fg`, `--fg-muted`, `--fg-disabled`                                                                                                  |
| border/focus                | `--border`, `--border-strong`, `--border-focus`                                                                                                       |
| selected/primary            | `--primary`, `--primary-hover`, `--primary-soft`, `--primary-soft-fg`, `--fg-on-primary`                                                              |
| lifecycle states            | `--info[-soft]`, `--success[-soft]`, `--warn[-soft]`, `--danger[-soft]`                                                                               |
| type                        | `--text-overline`, `--text-caption`, `--text-body-sm`, `--text-body`, `--text-title-sm`, `--text-title-md`; shared line-height/weight/tracking tokens |
| spacing                     | `--space-2` through `--space-8`                                                                                                                       |
| shape/elevation             | `--radius-sm/md/lg/pill`, `--shadow-sm/md/lg`                                                                                                         |
| motion                      | `--ease`, `--dur-fast/base/slow`                                                                                                                      |
| stacking                    | `--z-modal`                                                                                                                                           |

Do not build new UI on the legacy `--teal`, `--surface`, and `--line` aliases
defined at the top of `styles.css`; they can remain for current code. Do not
refactor the existing 3,085-line stylesheet as part of this slice.

Only these tool-local layout aliases are justified:

```css
--design-editor-dialog-max-inline: 1440px;
--design-editor-dialog-max-block: 920px;
--design-editor-dialog-edge-gap: calc(var(--space-7) + var(--space-7)); /* 48px */
--design-editor-concept-card-min: 260px;
--design-editor-mobile-breakpoint: 768px; /* documentation value; use in @media */
```

These values express product layout, not a reusable display-system theme.

### 8. Responsive layout contract

Desktop/tablet:

- dialog inline size:
  `min(1440px, calc(100vw - var(--design-editor-dialog-edge-gap)))`;
- dialog block size:
  `min(920px, calc(100dvh - var(--design-editor-dialog-edge-gap)))`;
- dialog uses a fixed header, scrollable content area, and fixed/sticky action
  row inside the dialog;
- grid uses explicit 2/3/4-column media or container-query steps, with each
  card at least 260px; cap at four columns instead of unconstrained
  `auto-fit`;
- detail images use `inline-size: 100%`, `block-size: 100%`,
  `object-fit: contain`, and an inset shared-token surface.

Below 768px:

- dialog fills `100vw × 100dvh`, has no outer border/radius, and accounts for
  safe-area insets;
- gallery is one column;
- action bar is sticky at the bottom;
- the close control remains in the sticky header;
- filter controls can horizontally scroll but remain native buttons;
- no horizontal page scroll is permitted.

Conversation content should scroll internally with a bounded block size in the
rail, while the composer remains visible. Do not set fixed pixel text heights;
comfortable font scale must increase content and scrolling rather than clip it.

### 9. Accessibility behavior beyond the native dialog

- Gallery cards form one labelled list or grid. Use roving `tabIndex` for card
  selection and Arrow Left/Right/Up/Down navigation; expose the active item
  with `aria-selected`, not color alone.
- Filter controls use a labelled toolbar with `aria-pressed`, unless the
  implementation is a true one-of-many tab interface with matching tabpanels.
  The smaller Slice 1 choice is buttons with `aria-pressed`.
- Shortlisted and selected states require icon/text plus token-based border and
  surface changes.
- Loading containers set `aria-busy`; partial results remain navigable while a
  separate polite status announces additions.
- Generated/reference images require an alt description. Decorative
  placeholders use empty alt text.
- Add `@media (prefers-reduced-motion: reduce)` to remove dialog/card transform
  animation and set transition/animation duration to zero; do not suppress
  state changes.
- `Escape` has one owner while the dialog is open. It closes/resets the modal
  before the existing edit-overlay global Escape handler acts.

## rejected_findings

- **Rejected: change or extend display-system public exports.** Existing public
  runtime/styles already cover the slice.
- **Rejected: create a reusable gallery/modal inside display-system.** The
  information architecture is product-specific and the package explicitly does
  not own Design Editor UI.
- **Rejected: keep variants in the 260-300px request rail.** It cannot meet the
  comparison/card-width contract.
- **Rejected: mount another preview iframe inside the modal.** It violates the
  one-live-preview direction and expands preview session/reset risk.
- **Rejected: use the current `승인` button label or silently rename it while
  calling `acceptDesignVariant`.** Current code associates that command with a
  source plan.
- **Rejected: show image fixtures as fallback production results.** Provider
  unavailable remains unavailable.
- **Rejected: inherit the Editor theme into concept pixels or post-process
  images with theme CSS.** Only the Editor chrome responds to display
  preferences.
- **Rejected: opportunistically normalize all hardcoded spacing/type values in
  `styles.css`.** New code can be token-clean without destabilizing unrelated
  settings and preview surfaces.
- **Rejected: hand-build focus trapping with document-level Tab interception.**
  Native modal dialog behavior is smaller and more robust.

## unresolved_decisions

1. The coordinator/source-safety owner must freeze whether
   `acceptDesignVariant` is a preview decision or a source-plan promotion.
   Until then, `시안 선택` stays local and the modal does not call it.
2. The chat-workflow owner must choose the transport and exact streaming/error
   DTO. The visual contract only requires the lifecycle states and accessible
   announcements above.
3. The preview owner must define atomic baseline reset. The modal should accept
   `onPreview`, `onCloseAndReset`, and `onKeepPreview` callbacks; it must not
   implement preview protocol logic.
4. If simultaneous modal and live iframe comparison becomes mandatory in
   Slice 1, it requires a coordinator decision about safely relocating/reusing
   the existing `PreviewFrame`; a second iframe is not an acceptable shortcut.
5. Decide whether Playwright fixture coverage uses a development-only query
   gate or remains component/model-only. Production behavior is the same:
   fixture mode defaults off and cannot signal provider success.

## implementation_recommendations

### Exact smallest source shape

1. Add `apps/tools/design-editor/src/chat/DesignConversationPanel.tsx`.
   Keep it presentational: message log, target chip, status, composer,
   `메시지 보내기`, and `시안 만들기`. Receive transport state and callbacks as
   props; do not import chat-gateway private files.
2. Add `apps/tools/design-editor/src/gallery/designConceptGalleryModel.ts`.
   Own only view-model concerns: artifact-kind/provenance projection, filters,
   active/shortlisted IDs, roving-grid next-index calculation, and action
   availability. Reuse `AiDesignVariant` as an input; do not replace its
   contract.
3. Add `apps/tools/design-editor/src/gallery/DesignConceptGalleryModal.tsx`.
   Keep the Slice 1 shell in one leaf file rather than prematurely creating
   five gallery components. Use a portal plus native `<dialog>`, one grid/detail
   view, filters, provenance badges, status/empty states, and typed callbacks.
4. Add
   `apps/tools/design-editor/src/gallery/__fixtures__/designConceptGalleryFixtures.ts`.
   Export only explicitly marked `test-fixture` reference concepts. Import this
   file from tests or the development-only smoke gate, never the default app
   composition.
5. Add
   `apps/tools/design-editor/src/visual-system/designEditorConversationGallery.css`.
   Put all new component rules, responsive steps, dialog backdrop, sticky
   regions, canonical token use, and reduced-motion handling here.
6. Update `apps/tools/design-editor/src/main.tsx` to import the tool-local CSS
   after `styles.css`. Do not alter display-system imports.
7. Serial coordinator update in
   `apps/tools/design-editor/src/DesignEditorApp.tsx`:
   - preserve `aiVariants` and `variantBusy`;
   - add only modal open/active/shortlist and conversation projection state;
   - open the gallery after executable variants are returned;
   - pass the existing preview callback, but do not add a second iframe;
   - keep `시안 선택` local until the semantic decision is frozen;
   - never expose source-export/apply callbacks to the conversation or gallery.
8. Reduce `apps/tools/design-editor/src/panels/RequestQueuePanel.tsx` to a
   compatibility/secondary-content wrapper or extract its comment and edit
   history sections. Remove the embedded variant cards and selected-only
   composer after the new smoke passes. Do not delete comment attachment or edit
   history in this slice.
9. Leave `apps/tools/design-editor/src/styles.css` structurally unchanged.
   Obsolete `.ai-variant-*` rules may remain temporarily; removal is cleanup,
   not a Slice 1 completion condition.

### Exact focused test recommendations

1. Add
   `apps/tools/design-editor/src/gallery/designConceptGalleryModel.test.ts`:
   - maps legacy `AiDesignVariant` to executable cards;
   - keeps provider-unavailable separate from completed;
   - excludes test fixtures from production counts;
   - gives fixture/reference items no preview or source action;
   - filters executable/reference/all deterministically;
   - covers roving movement for 1, 2, 3, and 4-column grids.
2. Add
   `apps/tools/design-editor/src/chat/designConversationViewModel.test.ts` if a
   pure conversation projection model is introduced:
   - no selection allows chat but blocks generation;
   - streaming/unavailable/failed/cancelled copy and retry scope;
   - selection changes update only the context for the next generation.
3. Add
   `apps/tools/design-editor/scripts/smoke-conversation-gallery.mjs` and register
   `smoke:conversation-gallery` in
   `apps/tools/design-editor/scripts/run-design-editor-task.mjs`. It should:
   - verify no-selection message submission remains enabled;
   - generate/reuse legacy executable variants and open the dialog;
   - assert dialog name, initial focus, Tab/Shift+Tab containment, roving arrow
     navigation, visible selected state, and focus return;
   - assert there is no `승인` action and no reachable source-write action;
   - assert provider unavailable does not render a successful image result;
   - when the explicit development fixture gate is enabled, assert the
     `테스트 픽스처 · 생성 결과 아님` label and reference-only actions;
   - at 1600×1000, assert dialog is within the 48px gutter, no higher than
     920px, grid has 2-4 columns, and cards are at least 260px;
   - at 767×900, assert full-screen dialog, one-column grid, sticky bottom
     actions, and no horizontal overflow;
   - send display preference messages for dark/midnight and light/rose with
     comfortable font scale, then assert the conversation/modal root inherits
     the root datasets and canonical computed colors;
   - emulate reduced motion and assert transform animation is removed;
   - close with Escape and verify the baseline/reset callback and focus return.
4. Update `apps/tools/design-editor/scripts/smoke-shell.mjs:75-80,137-138` to
   expect the conversation heading, `메시지 보내기`, `시안 만들기`, and the
   explicit gallery empty/unavailable state instead of the old queue/variant
   copy.
5. Update
   `apps/tools/design-editor/scripts/smoke-preview-host.mjs:406-436` to locate
   the executable card inside the dialog and click
   `현재 선택에 미리보기`. Remove the assertion that success UI contains
   `Accept|승인`; replace it with an assertion that preview selection and source
   approval labels are distinct.
6. Reuse the display-preference message pattern already proven in
   `smoke-edit-mode.mjs:126-166`; do not create a second theme test harness.

## validation_refs

Recommended gates for the implementation owner:

```sh
npm --prefix apps/tools/design-editor run typecheck
npm --prefix apps/tools/design-editor run test
npm --prefix apps/tools/design-editor run build
npm --prefix apps/components/supporting-domain/display-system run typecheck
npm --prefix apps/components/supporting-domain/display-system run test
node apps/tools/design-editor/scripts/run-design-editor-task.mjs smoke:shell
node apps/tools/design-editor/scripts/run-design-editor-task.mjs smoke:preview-host
node apps/tools/design-editor/scripts/run-design-editor-task.mjs smoke:conversation-gallery
npm run typecheck
npm run fitness
```

This was a review-only lane. No source checks were run because no source was
modified; the packet shape and repository evidence were inspected directly.

## residual_risk

- Native `<dialog>` browser behavior is appropriate for the current Chromium
  Playwright smoke, but cross-browser confirmation remains a later validation
  concern.
- Metadata comparison plus close-to-preview is intentionally smaller than a
  simultaneous modal/live-iframe viewer. If user testing requires continuous
  side-by-side preview, a safe single-iframe relocation design is still needed.
- The current global Escape handler in `EditOverlayLayer` may race modal cancel
  unless the coordinator establishes dialog-first event ownership.
- The existing app has extensive pixel-valued legacy CSS and no global
  responsive app-shell breakpoint. New surfaces can be token-clean and
  responsive, but full shell behavior below 768px may still expose unrelated
  rail/workbench overflow.
- Comfortable font scale can reveal fixed-height assumptions in existing
  settings/preview chrome outside this packet's scope.
- Accessibility claims remain provisional until the focused browser smoke
  proves focus return, keyboard navigation, live announcements, mobile layout,
  and reduced motion against the integrated app.
- Preview reset/rollback and `acceptDesignVariant` semantics are hard blockers
  for claiming the full Slice 1 flow complete, even if the visual shell passes.
