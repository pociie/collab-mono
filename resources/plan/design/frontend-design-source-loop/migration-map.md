# Visual Design Loop Migration Map

Use this map to classify material from `resources/plan/observer/visual-design-loop/` before it is used by the design editor.

## Classification

| Status | Meaning | Allowed Use |
|---|---|---|
| active | Stable contract input | May be referenced by source loop contracts and editor schemas |
| reference | Useful evidence or history | May inform a new contract, but must be normalized first |
| archive | Project history or obsolete exploration | Do not use during normal execution |
| generated | Run-specific output | Keep in artifacts; do not promote as source truth |

## Initial Migration

| Source | Status | Target Use |
|---|---|---|
| `01-style-directions/option-e.png` | reference | Visual target for anatomy, density, rhythm, and component tone only |
| `01-style-directions/option-e.md` | reference | Direction rationale and vocabulary |
| `02-design-system/component-foundation/option-e-information-and-typography-contract.md` | active | Typography and information hierarchy seed |
| `02-design-system/component-foundation/option-e-component-information-audit.md` | reference | Slot discovery and missing information review |
| `03-option-e-component-extraction/option-e-component-registry.md` | active | Component taxonomy seed |
| `03-option-e-component-extraction/option-e-component-tree.md` | active | Layout and hierarchy seed |
| `03-option-e-component-extraction/option-e-data-contract.md` | active | Dynamic/static information policy seed |
| `03-option-e-component-extraction/option-e-design-token-map.md` | active | Token taxonomy seed |
| `04-components/option-e-component-contracts.md` | active | Component contract seed |
| `04-components/option-e-state-interaction-contract.md` | active | Interaction state seed |
| `07-browser-review/component-comparison/component-scorecard.json` | generated | Validation evidence only |
| `07-browser-review/component-comparison/component-subpart-matrix.json` | generated | Measurement coverage evidence only |
| `07-browser-review/component-comparison/component-dispatch-queue.json` | generated | Remediation routing evidence only |
| `08-loop-quality-improvement/option-e-component-subagent-remediation-plan.md` | reference | Subagent lane and remediation loop pattern |
| `08-loop-quality-improvement/option-e-tool-managed-component-comparison-plan.md` | reference | Tool-managed comparison pattern |

## Generated Audit Evidence

The full-file audit for the current pilot run is generated at:

- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/visual-loop-migration-audit.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/visual-loop-migration-audit.md`

Current audit summary:

| Status | Count | Meaning |
|---|---:|---|
| active | 12 | Stable contract or handoff markdown candidates |
| reference | 68 | Useful Option E rationale, taxonomy, review, or remediation material needing normalization |
| archive | 22 | Prompt history, discarded direction, legacy helper, or historical context |
| generated | 143 | Rendered boards, screenshots, workbench outputs, or browser review evidence |

This generated audit is evidence only. This `migration-map.md` remains the source-managed contract for promotion rules and curated active/reference decisions.

## Promotion Rule

When a reference item becomes active, record:

- source path;
- promoted contract path;
- gap type from `design-loop-responsibility-extension-reference.md`;
- dynamic data policy;
- validation evidence;
- owner.
