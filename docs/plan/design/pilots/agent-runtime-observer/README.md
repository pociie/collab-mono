# Agent Runtime Observer Design Editor Pilot

This pilot applies the frontend design editor loop to `tools/agent-runtime-observer/`.

The purpose is to prove that a rendered application can expose structured design information, accept live preview edits, queue design changes, batch work safely, and validate source-applied changes without replacing real runtime data with mock values.

## References

| Reference | Path |
|---|---|
| development plan | `resources/plan/design/frontend-design-loop-editor-development-plan.md` |
| responsibility reference | `resources/plan/design/design-loop-responsibility-extension-reference.md` |
| editable model map | `resources/plan/design/editor-model/agent-runtime-observer-editable-map.md` |
| promoted component contracts | `resources/plan/design/frontend-design-source-loop/contracts/agent-runtime-observer-option-e-component-contracts.json` |
| source app | `tools/agent-runtime-observer/` |
| visual parity loop | `resources/artifacts/agent-loop/design/visual-parity-remediation/` |
| Option E comparison artifacts | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/` |

## Pilot Scope

| Component | Priority | Reason |
|---|---:|---|
| `module-priority-table` | 1 | Highest density and clipping risk; useful pilot for layout and scroll controls |
| `runtime-static-correlation` | 2 | Exercises chart, tooltip, plot, and insight card editing |
| `selected-module-detail` | 3 | Exercises tabs, facts, related issues, and information slot editing |
| `evidence-timeline` | 4 | Exercises row density, event hierarchy, and dynamic text masking |
| `runtime-risk-overview` | 5 | Exercises repeated metric card editing and sparkline style |
| `system-status-strip` | 6 | Exercises horizontal status layout and bar/chip styling |

## Pilot Exit Criteria

- At least six components expose editable design nodes.
- Each editable node has stable selector coverage.
- Preview mode can apply reversible visual changes without source mutation.
- Selected repeated overlay targets can be grouped into design edit requests without replacing live values.
- Accepted preview changes can produce a source patch plan.
- Validation can report pass/fail/partial with score delta evidence.
- Dynamic metric values remain live and are not overwritten to match `option-e.png`.
- The first six pilot components have promoted source-loop component contracts with explicit dynamic-data masking policy.
