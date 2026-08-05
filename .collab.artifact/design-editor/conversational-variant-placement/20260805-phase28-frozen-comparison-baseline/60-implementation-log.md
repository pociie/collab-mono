# Phase 28 Implementation Log

- Added a typed comparison-baseline descriptor for target label, ID, selector,
  kind, and artifact revision.
- Added closed-to-open baseline capture inside the gallery modal so parent
  rerenders cannot replace the active comparison baseline.
- Added terminal concept-set freezing across style, recipe, image, fixture, and
  direction inputs.
- Kept progressive results live while generation is planned or generating and
  start a new immutable snapshot only after the next explicit generation action
  terminalizes.
- Added a visible baseline-to-preview comparison strip and active preview title.
- Added `비교 기준선 복원`, which resets the preview host and edit-history
  tracking without closing the modal.
- Reused the same reset boundary for modal close while preserving fail-closed
  behavior.
- Added display-system-token-based desktop and mobile styling.
