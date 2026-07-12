# Frontend Design Source Loop

This loop is the compact source of design intent for frontend surfaces.

It exists because `resources/plan/observer/visual-design-loop/` contains useful history, but the active design editor needs a smaller, stable set of contracts: briefs, component anatomy, information slots, design tokens, layout rules, interaction states, and editable model intent.

## Responsibilities

| Responsibility | Owner |
|---|---|
| design direction brief | this source loop |
| component design contract | this source loop |
| slot and data display policy | this source loop |
| token taxonomy | this source loop |
| layout and responsive contract | this source loop |
| editable model intent | this source loop |
| rendered UI measurement | `resources/artifacts/agent-loop/design/visual-parity-remediation/` |
| live preview and source apply | design editor tool |

## Required References

- `resources/plan/design/frontend-design-loop-editor-development-plan.md`
- `resources/plan/design/design-loop-responsibility-extension-reference.md`
- `resources/artifacts/agent-loop/design/visual-parity-remediation/`
- `resources/plan/observer/visual-design-loop/`

## Operating Rules

- Promote only stable information from the observer visual archive.
- Do not promote exact mock values from `option-e.png`.
- Do promote component structure, information roles, layout proportions, density expectations, typography roles, visual states, and validation intent.
- Every promoted contract must identify whether dynamic values may differ from the target.
- Every component contract should map to stable `data-component` or `data-slot` selectors before it can be edited.

## First Pilot

The first pilot surface is `tools/agent-runtime-observer/`.

The pilot should start with:

1. `module-priority-table`
2. `runtime-risk-overview`
3. `runtime-static-correlation`
4. `selected-module-detail`
5. `evidence-timeline`
6. `system-status-strip`

