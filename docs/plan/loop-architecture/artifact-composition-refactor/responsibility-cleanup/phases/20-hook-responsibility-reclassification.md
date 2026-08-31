# Phase 20: Hook Responsibility Reclassification

## Owner And Goal

The Hook contract owner separates actual timing protocols from Workflow
activities, Gates/checks, nested lifecycle Loops, reconciliation use cases, and
improvement use cases.

## Outputs

- a machine-readable Hook responsibility catalog with exact current path,
  category, semantic owner, compatibility disposition, and timing status;
- a checker and adversarial tests for exact catalog coverage;
- `hooks/README.md` reduced to Hook identity, selection, binding, and router
  rules without a universal ordered checklist;
- only actual lifecycle timing protocols remain reusable Hook units.

## Validation And Exit

Every current `hooks/*.md` path must occur exactly once in the catalog. Every
non-Hook entry must identify a live semantic owner and remain a compatibility
path until its consumers migrate. No path deletion is admitted in this phase.
