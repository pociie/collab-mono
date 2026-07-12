# Runtime + Static Correlation

- Component: `runtime-static-correlation`
- Group: `analysis`
- Route: Lane D: Analysis
- Owner: Lane D: Analysis owner
- Priority: high
- Structural score: 100%
- Masked visual similarity: 17%
- Masked pixel diff: 83.19%
- Target masks: 3
- Visual contracts: layoutRatio, chartStyle
- Primary style contract: chartStyle
- Preflight status: pass
- Mask coverage: 17.7%
- Crop boundary: pass
- Dynamic slot coverage: pass
- Advisory metrics: slotGeometryDelta=pass, densityProfile=pass, typographyRoleDelta=pass, surfaceTokenDelta=pass, overflowExposure=pass, viewportExposure=pass, interactionStateCoverage=pass, acceptedDataDeltaRatio=pass, visualRegionDelta=review
- Visual region hotspot: changedCoverage=1, changedBounds=0,0 128x149, topBands=1:87.27%, 6:86.76%, 7:85.65%
- Next action: review visual drift

## Compare

- chart-grid
- axis-labels
- point-density
- insight-card-layout

## Style Contract

- Registered contracts: `layoutRatio`, `chartStyle`
- Style contracts: `chartStyle`
- Primary style contract: `chartStyle`

## Registered Subparts

| Subpart | Selector | Expected | Visible | Status | Sample |
|---|---|---:|---:|---|---|
| `chart-viewport` | `[data-component='runtime-static-correlation-chart']` | present | 1/1 | pass | 런타임과 정적 위험 산점도각 점은 선택 가능한 모듈입니다. 위로 갈수록 런타임 우선순위가 높고, 오른쪽으로 갈수록 정적 구조 위험이 높습니다.모 |
| `chart-grid-layer` | `[data-component='correlation-chart-grid']` | present | 1/1 | pass | n/a |
| `chart-axis-layer` | `[data-component='correlation-chart-axis-labels']` | present | 1/1 | pass | 모듈 위험 (복잡도 + 테스트 + 마이그레이션)런타임 위험심각높음중간낮음낮음중간높음심각 |
| `chart-point-layer` | `[data-component='correlation-chart-points']` | present | 1/1 | pass | @collab/app-web |
| `chart-points` | `[data-component='correlation-chart-point']` | present | 14/14 | pass | @collab/app-web |
| `selected-point` | `[data-component='correlation-chart-point'][data-selected='true']` | present | 1/1 | pass | @collab/app-web |
| `selected-label` | `[data-slot='selected-label']` | optional | 1/1 | pass | @collab/app-web |
| `chart-tooltip` | `[data-component='correlation-chart-tooltip']` | present | 1/1 | pass | @collab/app-web런타임: 심각모듈: 심각신뢰도: 68%맥락: 0% |
| `insight-grid` | `[data-component='correlation-insight-grid']` | present | 1/1 | pass | 높은 상관 (0.79)Runtime 위험과 정적 위험이 같은 방향으로 상승합니다.우상단 (위험 중첩)@collab/app-web은 심각 런타임 |
| `insight-cards` | `[data-component='correlation-insight-card']` | present | 2/2 | pass | 높은 상관 (0.79)Runtime 위험과 정적 위험이 같은 방향으로 상승합니다. |

## Evidence

- Current crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/runtime-static-correlation.png`
- Target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/runtime-static-correlation.png`
- Masked target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target-masked/runtime-static-correlation.png`
- Selector: `[data-component='runtime-static-correlation']`
- Failing dimensions: visual:chart-grid, visual:axis-labels, visual:point-density, visual:insight-card-layout
- Score delta: 0
- Preflight: pass

## Write Scope

- `apps/web/agent-runtime-observer/src/components/analysis/`
- `apps/web/agent-runtime-observer/src/styles.css`

## Validation

- `npm --prefix apps/web/agent-runtime-observer run typecheck`
- `npm run --silent observer:visual-audit`

## Subagent Prompt

```text
You are working on Runtime + Static Correlation (runtime-static-correlation) for Option E visual parity.
Route: Lane D: Analysis. Owner: Lane D: Analysis owner.
Allowed write scope: apps/web/agent-runtime-observer/src/components/analysis/, apps/web/agent-runtime-observer/src/styles.css.
Compare dimensions: chart-grid, axis-labels, point-density, insight-card-layout.
Visual contracts: layoutRatio, chartStyle.
Current crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/runtime-static-correlation.png.
Target crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/runtime-static-correlation.png.
Preserve the registered selector and required data-slot attributes.
Ignore exact dynamic metric values; focus on structure, density, typography, tone, and component anatomy.
Validate with: npm --prefix apps/web/agent-runtime-observer run typecheck && npm run --silent observer:visual-audit.
```

## Guardrails

- Preserve registered selectors and required slots.
- Ignore exact mock values from the target image when deciding design parity.
- Verify with `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit`.
