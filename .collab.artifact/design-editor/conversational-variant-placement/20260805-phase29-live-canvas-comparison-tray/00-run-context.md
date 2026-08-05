# Phase 29 Run Context

- Scope: direct inspection of an active reversible style, recipe, or image
  preview in the actual preview iframe without accepting the preview or changing
  source.
- Owner: `apps/tools/design-editor/`.
- Execution mode: `local_coordinator_only`.
- Parallel workers: none; state ownership, focus transfer, and preview reset are
  one serial UI transaction.
- Paid provider calls: none.
- Source apply: none.
- Stop condition: do not hide the modal unless the preview apply succeeds; do not
  close the tray as accepted state when baseline reset fails.
