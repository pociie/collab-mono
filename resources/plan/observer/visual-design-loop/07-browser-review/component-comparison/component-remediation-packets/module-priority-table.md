# Module Priority Table

- Component: `module-priority-table`
- Group: `module-priority`
- Route: Lane C: Module Priority
- Owner: Lane C: Module Priority owner
- Priority: high
- Structural score: 100%
- Masked visual similarity: 18%
- Masked pixel diff: 81.76%
- Target masks: 100
- Visual contracts: layoutRatio, tableStyle
- Primary style contract: tableStyle
- Preflight status: pass
- Mask coverage: 21.7%
- Crop boundary: pass
- Dynamic slot coverage: pass
- Advisory metrics: slotGeometryDelta=pass, densityProfile=pass, typographyRoleDelta=pass, surfaceTokenDelta=pass, overflowExposure=pass, viewportExposure=pass, interactionStateCoverage=pass, acceptedDataDeltaRatio=pass, visualRegionDelta=review
- Visual region hotspot: changedCoverage=1, changedBounds=0,0 128x68, topBands=4:85.65%, 3:84.67%, 11:84.36%
- Next action: review visual drift

## Compare

- row-density
- badge-style
- selected-state
- table-column-contract

## Style Contract

- Registered contracts: `layoutRatio`, `tableStyle`
- Style contracts: `tableStyle`
- Primary style contract: `tableStyle`

## Registered Subparts

| Subpart | Selector | Expected | Visible | Status | Sample |
|---|---|---:|---:|---|---|
| `filter-row` | `[data-component='module-filter-row']` | present | 1/1 | pass | 20개 표시위험전체 위험높음중간낮음정렬우선순위모듈Fan-inFan-out순환Hotspot테스트 비율전환 부채내림차순초기화 |
| `filter-buttons` | `[data-component='module-filter-button']` | present | 0/0 | review | n/a |
| `table-viewport` | `[data-component='module-table-viewport']` | present | 1/1 | pass | #모듈위험맥락신뢰도조율InOut순환핫스팟테스트부채작업1@collab/app-webapps/web/react심각0%68%305있음530%20cyc |
| `table-grid` | `[data-component='module-table-grid']` | present | 1/1 | pass | #모듈위험맥락신뢰도조율InOut순환핫스팟테스트부채작업1@collab/app-webapps/web/react심각0%68%305있음530%20cyc |
| `table-head` | `[data-component='module-table-head']` | present | 1/1 | pass | #모듈위험맥락신뢰도조율InOut순환핫스팟테스트부채작업 |
| `table-body` | `[data-component='module-table-body']` | present | 1/1 | pass | 1@collab/app-webapps/web/react심각0%68%305있음530%20cycle 제거 후 테스트 보강2@collab/app-te |
| `table-rows` | `[data-component='module-table-row']` | present | 12/12 | pass | 1@collab/app-webapps/web/react심각0%68%305있음530%20cycle 제거 후 테스트 보강 |
| `selected-row` | `[data-component='module-table-row'][data-selected='true']` | present | 1/1 | pass | 1@collab/app-webapps/web/react심각0%68%305있음530%20cycle 제거 후 테스트 보강 |
| `identity-cells` | `[data-component='module-identity-cell']` | present | 12/12 | pass | @collab/app-webapps/web/react |
| `mobile-card-list` | `[data-component='module-mobile-card-list']` | optional | 0/0 | pass | n/a |
| `mobile-cards` | `[data-component='module-mobile-card']` | optional | 0/0 | pass | n/a |

## Evidence

- Current crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/module-priority-table.png`
- Target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/module-priority-table.png`
- Masked target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target-masked/module-priority-table.png`
- Selector: `[data-component='module-priority-table']`
- Failing dimensions: visual:row-density, visual:badge-style, visual:selected-state, visual:table-column-contract
- Score delta: 0
- Preflight: pass

## Write Scope

- `apps/web/agent-runtime-observer/src/components/module-priority/`
- `apps/web/agent-runtime-observer/src/styles.css`

## Validation

- `npm --prefix apps/web/agent-runtime-observer run typecheck`
- `npm run --silent observer:visual-audit`

## Subagent Prompt

```text
You are working on Module Priority Table (module-priority-table) for Option E visual parity.
Route: Lane C: Module Priority. Owner: Lane C: Module Priority owner.
Allowed write scope: apps/web/agent-runtime-observer/src/components/module-priority/, apps/web/agent-runtime-observer/src/styles.css.
Compare dimensions: row-density, badge-style, selected-state, table-column-contract.
Visual contracts: layoutRatio, tableStyle.
Current crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/module-priority-table.png.
Target crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/module-priority-table.png.
Preserve the registered selector and required data-slot attributes.
Ignore exact dynamic metric values; focus on structure, density, typography, tone, and component anatomy.
Validate with: npm --prefix apps/web/agent-runtime-observer run typecheck && npm run --silent observer:visual-audit.
```

## Guardrails

- Preserve registered selectors and required slots.
- Ignore exact mock values from the target image when deciding design parity.
- Verify with `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit`.
