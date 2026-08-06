# Preview Placement Finding Packet

## role

`preview-placement-agent`

## scope

Registered-zone compatibility, pointer/keyboard initiation, hit testing,
revision pinning, exactly-once completion, recipe placement, and rollback.

## execution_provenance

- execution_mode: `orca_orchestration_review_synthesis`
- executor: `term_2662405a-6008-4aba-9b65-b3338d55f95a`
- task_or_agent_ref: `task_b9a75f642724 / ctx_6df9bfdd0981`
- started_at: `2026-07-27T13:29:19Z`
- completed_at: `2026-07-27T13:36:49Z`
- files_written:
  - `20-accessibility-and-interaction-audit.md`
  - coordinator-synthesized `30-preview-placement-finding-packet.md`
- provenance_check: task and dispatch completed; matching `worker_done` received

## evidence_inspected

- placement state model and drag layer
- Design Editor placement orchestration
- observer drop-zone projection
- Phase 18 and Phase 20 browser reports

## accepted_findings

- Final commit revalidates exact layout revision, zone, selector, capability, and
  mode.
- Window capture plus an exactly-once guard covers post-mount pointer release.
- Pointer identity and an early release before asynchronous preparation are not
  yet modeled.
- Keyboard smoke does not prove cycling between two distinct compatible zones.

## rejected_findings

- Rejected raw DOM discovery or coordinate-only keyboard placement.
- Rejected weakening final registered-zone validation for touch.

## unresolved_decisions

- Initiating gesture record and pending-start cancellation contract.
- Human-readable registered target name in the preview protocol.

## validation_refs

- `variantPlacementModel.test.ts`
- `VariantPlacementDragLayer.test.tsx`
- Phase 18/20 placement smoke reports

## residual_risk

Pre-mount release and multi-pointer ambiguity.
