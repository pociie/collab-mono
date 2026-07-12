# Component Editability Map

This map tracks whether each pilot component can be inspected, previewed, source-applied, and validated.

| Component | Inspectable | Editable Model | Preview | Source Apply | Validation | Notes |
|---|---|---|---|---|---|---|
| `module-priority-table` | group queue overlays | scaffolded | scaffolded | approved apply validated | typecheck + unit + artifact gates | Editable node metadata, live root overlay, repeated property target overlays, multi-target overlay selection, selected target inspector feedback, registry-backed inspector tabs, preview controls, selected-target group queue requests, local queue persistence, live queue snapshot export, preview review export, source patch plan generation, source apply work packet promotion, approval readiness, decision packet, proposal, and approval apply evidence exist; source file application remains approval-gated by requested mode |
| `runtime-static-correlation` | group queue overlays | scaffolded | scaffolded | approved apply validated | typecheck + unit + artifact gates | Editable node metadata, live root overlay, repeated property target overlays, multi-target overlay selection, selected target inspector feedback, registry-backed inspector tabs, chart preview controls, selected-target group queue requests, local queue persistence, live queue snapshot export, preview review export, source patch plan generation, source apply work packet promotion, approval readiness, decision packet, proposal, and approval apply evidence exist; source file application remains approval-gated by requested mode |
| `selected-module-detail` | group queue overlays | scaffolded | scaffolded | approved apply validated | typecheck + unit + artifact gates | Editable node metadata, live root overlay, repeated property target overlays, multi-target overlay selection, selected target inspector feedback, registry-backed inspector tabs, tab/fact/issue preview controls, selected-target group queue requests, local queue persistence, live queue snapshot export, preview review export, source patch plan generation, source apply work packet promotion, approval readiness, decision packet, proposal, and approval apply evidence exist; source file application remains approval-gated by requested mode |
| `evidence-timeline` | group queue overlays | scaffolded | scaffolded | approved apply validated | typecheck + unit + artifact gates | Editable node metadata, live root overlay, repeated property target overlays, multi-target overlay selection, selected target inspector feedback, registry-backed inspector tabs, row/marker/source/summary preview controls, selected-target group queue requests, local queue persistence, live queue snapshot export, preview review export, source patch plan generation, source apply work packet promotion, approval readiness, decision packet, proposal, and approval apply evidence exist; source file application remains approval-gated by requested mode |
| `runtime-risk-overview` | group queue overlays | scaffolded | scaffolded | approved apply validated | typecheck + unit + artifact gates | Editable node metadata, live root overlay, repeated property target overlays, multi-target overlay selection, selected target inspector feedback, registry-backed inspector tabs, card/value/sparkline preview controls, selected-target group queue requests, local queue persistence, live queue snapshot export, preview review export, source patch plan generation, source apply work packet promotion, approval readiness, decision packet, proposal, and approval apply evidence exist; source file application remains approval-gated by requested mode |
| `system-status-strip` | group queue overlays | scaffolded | scaffolded | approved apply validated | typecheck + unit + artifact gates | Editable node metadata, live root overlay, repeated property target overlays, multi-target overlay selection, selected target inspector feedback, registry-backed inspector tabs, strip/item/progress/chip preview controls, selected-target group queue requests, local queue persistence, live queue snapshot export, preview review export, source patch plan generation, source apply work packet promotion, approval readiness, decision packet, proposal, and approval apply evidence exist; source file application remains approval-gated by requested mode |
| `architecture-signals` | yes | later | later | later | later | Candidate after core pilot |
| `refactor-recommendations` | yes | later | later | later | later | Candidate after core pilot |
| `shell-sidebar` | yes | later | later | later | later | Candidate for navigation editing |
| `shell-command-bar` | yes | later | later | later | later | Candidate for toolbar and control editing |

## Status Values

| Status | Meaning |
|---|---|
| yes | Current app already exposes enough information for this lane |
| inspector tabs | Current app exposes registry-backed overview, property, source, and validation tabs for this component |
| overlay + inspector tabs | Current app can draw a live outline around the selected root component and expose registry-backed inspector tabs |
| root + property overlays | Current app can draw a live outline around the selected root component plus editable property target overlays |
| clickable property overlays | Current app can select editable property target overlays and show selected target feedback in the inspector |
| multi-target overlays | Current app can render repeated editable target overlays and select more than one target with modifier-click |
| group queue overlays | Current app can queue selected overlay target groups as design edit requests, persist them in dev-only localStorage, export `live-queue-snapshot.json`, and preserve target property ids, overlay ids, and overlay selectors for source-apply-aware task decomposition |
| approved apply validated | Accepted preview work is linked to source patch plans, source apply work packets, approval readiness, decision packet, update proposal, approval apply evidence, approved apply-mode source apply, and post-apply validation |
| artifact gates | Validation depends on generated run artifacts such as preview review, source apply work, approval readiness, guard, visual audit, score delta, run manifest, run index, and run comparison reports |
| planned | Required by the pilot, but not implemented yet |
| scaffolded | Initial code or contract exists, but full source apply and validation integration are not complete |
| later | Out of the first pilot batch |
| blocked | Cannot proceed until the recorded gap is fixed |
