# Phase 21 Accessibility and Interaction Audit

## Result

`current_local_gaps_and_evidence_gaps_remain`

This is a review of the current worktree after Phases 18–20. It does not reopen
behavior that is already implemented and supported by current evidence:

- The gallery uses a native modal, moves initial focus to its title, implements
  roving option focus, and has the planned mobile full-screen/one-column/sticky
  action layout
  (`apps/tools/design-editor/src/gallery/DesignConceptGalleryModal.tsx:184-198`,
  `apps/tools/design-editor/src/gallery/DesignConceptGalleryModal.tsx:248-270`,
  `apps/tools/design-editor/src/gallery/DesignConceptGalleryModal.tsx:300-332`,
  `apps/tools/design-editor/src/visual-system/designEditorConversationGallery.css:852-916`).
- Keyboard placement is not a coordinate bypass. It constructs candidates only
  from registered zones matching the pinned selector, required capability, and
  `replace` mode, then refreshes and revalidates the layout revision, zone,
  selector, capability, and mode immediately before commit
  (`apps/tools/design-editor/src/DesignEditorApp.tsx:2577-2601`,
  `apps/tools/design-editor/src/DesignEditorApp.tsx:1466-1483`).
- The placement layer has keyboard focus, arrow-key target cycling,
  Enter/Space confirmation, Escape cancellation, a polite status region, and an
  exactly-once guard shared by local and window capture-phase pointer completion
  (`apps/tools/design-editor/src/placement/VariantPlacementDragLayer.tsx:43-66`,
  `apps/tools/design-editor/src/placement/VariantPlacementDragLayer.tsx:74-123`,
  `apps/tools/design-editor/src/placement/VariantPlacementDragLayer.tsx:144-160`;
  duplicate-delivery coverage is at
  `apps/tools/design-editor/src/placement/VariantPlacementDragLayer.test.tsx:89-131`).
- Reduced-motion implementation and browser evidence are current: the CSS
  disables placement descendant animation/transition duration and removes the
  moving ghost transform
  (`apps/tools/design-editor/src/visual-system/designEditorConversationGallery.css:918-937`),
  while the smoke requests reduced motion and inspects computed durations and
  transform
  (`apps/tools/design-editor/scripts/smoke-variant-placement.mjs:1018-1037`,
  `apps/tools/design-editor/scripts/smoke-variant-placement.mjs:1354-1365`).
  The latest Phase 20 repeat records all corresponding fields as passing
  (`resources/artifacts/design-editor/runs/20260727-phase20-pointer-capture-repeat-3/tools-design-editor-variant-placement-smoke.json:26-35`).

These behaviors preserve the plan's registered-zone requirement
(`docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md:609-625`).
The findings below are limited to behavior that is still missing or evidence
that remains weaker than the plan's keyboard/focus/screen-reader/touch validation
requirement
(`docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md:591-594`,
`docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md:1792-1799`).

## Ranked current findings

### P0 — initiating pointer ownership still begins too late

**Missing implementation.** The gallery starts placement on `pointerdown`, but
passes only coordinates and modality
(`apps/tools/design-editor/src/gallery/DesignConceptGalleryModal.tsx:709-723`).
Style placement then awaits reset and a fresh placement snapshot before it
creates `activePlacement` and closes the gallery
(`apps/tools/design-editor/src/DesignEditorApp.tsx:1256-1269`,
`apps/tools/design-editor/src/DesignEditorApp.tsx:1291-1324`); recipe placement
has the same gap
(`apps/tools/design-editor/src/DesignEditorApp.tsx:1342-1362`,
`apps/tools/design-editor/src/DesignEditorApp.tsx:1395-1430`). The window
capture-phase listeners exist only after `VariantPlacementDragLayer` mounts
(`apps/tools/design-editor/src/placement/VariantPlacementDragLayer.tsx:48-66`).
Consequently, a quick mouse/touch release or cancellation during either await is
not observed and can leave a placement layer active after the gesture has
already ended.

The active gesture also has no initiating `pointerId`, `pointerType`, or
`isPrimary`. Any window `pointerup` calls finish and any window `pointercancel`
calls cancel
(`apps/tools/design-editor/src/placement/VariantPlacementDragLayer.tsx:50-59`);
the callback contract strips pointer identity
(`apps/tools/design-editor/src/placement/VariantPlacementDragLayer.tsx:3-17`).
A second finger, pen, or unrelated pointer can therefore finish or cancel the
first pointer's placement. `touch-action: none` prevents native panning on the
mounted overlay but does not resolve either pre-mount delivery or pointer
identity
(`apps/tools/design-editor/src/visual-system/designEditorConversationGallery.css:939-947`).

The Phase 20 hardening correctly fixed local/window duplicate delivery, but its
own evidence describes the overlay as mounting after pointer-down
(`.collab.artifact/design-editor/conversational-variant-placement/20260727-phase20-pixel-conditioned-follow-up/80-validation-report.md:20-30`).
The component regression uses identity-free `MouseEvent("pointerup")` events and
does not cover early release, secondary pointers, or touch
(`apps/tools/design-editor/src/placement/VariantPlacementDragLayer.test.tsx:89-131`).
Registered-zone revalidation limits _where_ an unintended release can commit,
but does not make committing the wrong gesture acceptable.

### P1 — placement has no deterministic focus and outcome-announcement handoff

**Missing implementation and browser evidence.** The layer focuses itself when
mounted
(`apps/tools/design-editor/src/placement/VariantPlacementDragLayer.tsx:43-46`),
but cancellation removes it and reopens the gallery without preserving the
origin action
(`apps/tools/design-editor/src/DesignEditorApp.tsx:1442-1450`). Reopening always
focuses the gallery title
(`apps/tools/design-editor/src/gallery/DesignConceptGalleryModal.tsx:184-198`).
Successful placement removes the focused layer and leaves the gallery closed,
with no explicit next focus target
(`apps/tools/design-editor/src/DesignEditorApp.tsx:1492-1537`). The resulting
focus can fall to the document body after success; after cancellation the user
must traverse the modal again instead of returning to the placement action.

The layer's live region disappears with the layer. The completion/cancellation
message is written to `.top-status > p`, which is not a live region
(`apps/tools/design-editor/src/DesignEditorApp.tsx:2242-2249`). Current browser
smoke waits for visible completion text but does not assert focus or an
accessible announcement
(`apps/tools/design-editor/scripts/smoke-variant-placement.mjs:1061-1071`).
The isolated layer test proves initial layer focus only
(`apps/tools/design-editor/src/placement/VariantPlacementDragLayer.test.tsx:46-60`).

### P1 — keyboard target selection exposes ordinals, not target identity

**Missing accessible semantics.** Keyboard feedback announces only
`등록 위치 N/M`; the visual indicator and minimized tray are hidden from the
accessibility tree
(`apps/tools/design-editor/src/placement/VariantPlacementDragLayer.tsx:125-155`).
The registered drop-zone contract has no accessible name
(`apps/components/supporting-domain/design-preview/domain/preview-placement/preview-placement.ts:5-11`),
and the live observer projection supplies only id, selector, kind, capabilities,
and modes
(`apps/tools/agent-runtime-observer/src/design-preview-host/previewDropZoneProjection.ts:19-25`,
`apps/tools/agent-runtime-observer/src/design-preview-host/previewDropZoneProjection.ts:74-101`).
A screen-reader user can cycle safely registered zones but cannot distinguish
their purpose or location. The gallery action name is also
`드래그해 배치` for the keyboard activation path
(`apps/tools/design-editor/src/gallery/DesignConceptGalleryModal.tsx:724-737`),
which describes a pointer-only technique rather than the action's result.

### P1 — pointer-free keyboard browser evidence is narrower than its result name

**Weak automated evidence.** The placement smoke genuinely focuses the style
button, presses Enter, and confirms with the keyboard
(`apps/tools/design-editor/scripts/smoke-variant-placement.mjs:1002-1017`,
`apps/tools/design-editor/scripts/smoke-variant-placement.mjs:1061-1071`).
However:

- `keyboardPlacementWithoutPointer` is calculated from the presence of
  instruction text, not from a recorded input-modality/focus assertion
  (`apps/tools/design-editor/scripts/smoke-variant-placement.mjs:1255-1262`).
- Only style placement is keyboard-driven. Recipe keyboard placement exists in
  source
  (`apps/tools/design-editor/src/DesignEditorApp.tsx:1395-1429`), but the browser
  recipe lane is pointer-driven
  (`apps/tools/design-editor/scripts/smoke-variant-placement.mjs:1424-1428`).
- The live registry declares two zones, but style capabilities are target
  specific and the recipe capability belongs only to the static-correlation
  zone
  (`apps/tools/agent-runtime-observer/src/design-preview-host/previewDropZoneProjection.ts:33-39`,
  `apps/tools/agent-runtime-observer/src/design-preview-host/previewDropZoneProjection.ts:59-71`).
  Thus ArrowRight in the smoke does not prove movement between two distinct
  compatible registered targets. The filtering/cycling helpers have no direct
  orchestration test; only the generic layer callbacks and pure gallery index
  model are tested
  (`apps/tools/design-editor/src/placement/VariantPlacementDragLayer.test.tsx:20-61`,
  `apps/tools/design-editor/src/gallery/designConceptGalleryModel.test.ts:340-349`).
- Gallery “keyboard roving” browser evidence first mouse-clicks an option and
  only then presses ArrowRight
  (`apps/tools/design-editor/scripts/smoke-conversation-gallery.mjs:235-238`).
  It does not prove pointer-free entry into the listbox, Tab containment, or
  focus return. The latest gallery report records the resulting boolean but no
  focus sequence
  (`resources/artifacts/design-editor/runs/20260727-phase17-image-integrity-cancel-convergence/tools-design-editor-conversation-gallery-smoke.json:9-24`).

This is an evidence gap, not evidence that registered-zone filtering is absent.

### P2 — mobile and touch evidence remains geometry-only

**Weak automated evidence plus deferred manual evidence.** The mobile smoke
checks only full-screen bounds, one column, and sticky footer position, then
closes the page
(`apps/tools/design-editor/scripts/smoke-conversation-gallery.mjs:247-280`).
It does not exercise touch placement, a quick tap/release, cancellation,
secondary touch, scrolling to actions, focus containment, large text, landscape,
or virtual-keyboard/safe-area reachability. The CSS does include safe-area
padding
(`apps/tools/design-editor/src/visual-system/designEditorConversationGallery.css:861-915`),
but no browser interaction demonstrates it.

Phase 20 still explicitly records screen-reader and physical-touch validation as
not run
(`.collab.artifact/design-editor/conversational-variant-placement/20260727-phase20-pixel-conditioned-follow-up/80-validation-report.md:15-18`,
`.collab.artifact/design-editor/conversational-variant-placement/20260727-phase20-pixel-conditioned-follow-up/90-completion-report.md:15-18`).
Those are operational/manual evidence gaps; they should not be represented as a
local automated pass.

## Smallest coherent local slice

Implement one **initiating-pointer lifecycle** slice before broader UI changes:

1. Carry an immutable initiating gesture record (`pointerId`, `pointerType`,
   `isPrimary`, start point) from the gallery action into placement state. Arm
   capture-phase `pointerup`/`pointercancel` observation synchronously at the
   initiating `pointerdown`, before reset or snapshot awaits.
2. Ignore moves, releases, and cancellations from every non-initiating pointer.
   If the initiating pointer ends while placement preparation is pending, abort
   the pending start and do not mount a stale layer. Retain the existing
   exactly-once guard for matching local/window delivery.
3. Do not relax the registered-zone boundary: an accepted matching release must
   still pass the current exact selector/capability/mode filter and final
   refreshed revision/zone/selector/capability/mode checks at
   `apps/tools/design-editor/src/DesignEditorApp.tsx:1466-1483`.
4. Add component/integration regressions for release before a delayed snapshot,
   matching release outside the overlay, secondary-pointer release/cancel
   ignored, matching cancel with no preview, and exactly one matching commit.
   Add an emulated-touch browser lane; retain physical-device touch as explicit
   manual evidence.

This slice is the smallest safety-preserving correction because it closes both
the pre-mount race and multi-pointer ambiguity at their common boundary without
changing drop-zone registration or commit authorization.

Immediately after that slice, the smallest accessibility follow-up is local to
the Design Editor: retain the originating placement-action focus key, focus it
again after cancellation, focus a stable preview/status target after success,
make the final status live, and rename the action to modality-neutral language.
Browser assertions should record active element and accessible completion/cancel
text. Meaningful keyboard target names require a separate, explicit addition to
the `PreviewDropZone` read model and observer projection; do not substitute
unregistered DOM discovery.

## Evidence needed to close the audit

- Pointer-free desktop browser flow from gallery opener through listbox,
  placement action, distinct registered target cycling, commit, and deterministic
  post-commit focus; repeat for recipe and for Escape/cancel focus return.
- Reduced-motion browser assertions retained in those keyboard flows. Current
  reduced-motion CSS and evidence are sufficient; no animation implementation
  rewrite is indicated.
- Emulated primary-touch drag, early release, matching cancel, and foreign
  secondary pointer cases, followed by a manual physical-touch pass on the
  mobile full-screen modal.
- Manual screen-reader traversal covering modal entry/exit, target identity,
  compatible/incompatible feedback, commit/cancel announcement, and focus
  destination. The plan itself records operational screen-reader traversal as
  remaining
  (`docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md:2295-2303`).
