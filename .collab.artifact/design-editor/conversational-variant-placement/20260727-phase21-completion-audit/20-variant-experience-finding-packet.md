# Variant Experience Finding Packet

## role

`variant-experience-agent`

## scope

Gallery/modal comparison, keyboard actions, focus handoff, placement outcome
announcements, touch initiation, and mobile interaction evidence.

## execution_provenance

- execution_mode: `orca_orchestration_review_synthesis`
- executor: `term_2662405a-6008-4aba-9b65-b3338d55f95a`
- task_or_agent_ref: `task_b9a75f642724 / ctx_6df9bfdd0981`
- started_at: `2026-07-27T13:29:19Z`
- completed_at: `2026-07-27T13:36:49Z`
- files_written:
  - `20-accessibility-and-interaction-audit.md`
  - coordinator-synthesized `20-variant-experience-finding-packet.md`
- provenance_check: task and dispatch completed; matching `worker_done` received

## evidence_inspected

- gallery modal component/tests
- placement layer and app orchestration
- Phase 17–20 browser reports

## accepted_findings

- Native modal, roving focus, pagination, shortlist, filters, mobile layout, and
  keyboard placement exist.
- The placement action label remains pointer-specific.
- Initiating pointer identity is not preserved across asynchronous preparation.
- Cancel/success focus destination and browser evidence are incomplete.

## rejected_findings

- Rejected that keyboard placement bypasses registered-zone validation.
- Rejected that reduced-motion implementation needs redesign.

## unresolved_decisions

- Stable focus key and modality-neutral action wording.
- Human screen-reader and physical-device touch results.

## validation_refs

- `DesignConceptGalleryModal.test.tsx`
- `VariantPlacementDragLayer.test.tsx`
- `tools-design-editor-conversation-gallery-smoke.json`
- `tools-design-editor-variant-placement-smoke.json`

## residual_risk

Early release or secondary pointer ambiguity and incomplete assistive-technology
handoff evidence.
