# Phase 20 Prompt And Follow-Up Contract

- Current profile: `design-editor/image-concept-prompt/v2`
- v1 provenance remains readable for persisted parent concepts.
- A selected image follow-up explicitly requires the supplied reference pixels
  to condition the result and repeats the preservation contract.
- A candidate without a selected image explicitly states that no reference
  pixels are supplied.
- The prompt continues to seal request, preservation, changes, avoid-list,
  usage context, target, direction, variation, and follow-up lineage inside
  `INPUT_AS_DATA`.
- Parent identity and selected image/direction equality are checked before
  candidate hydration.
