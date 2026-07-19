# Runtime Risk Overview

- Component: `runtime-risk-overview`
- Group: `runtime`
- Route: Lane B: Runtime
- Owner: Lane B: Runtime owner
- Priority: high
- Structural score: 100%
- Masked visual similarity: 20%
- Masked pixel diff: 79.56%
- Target masks: 7
- Visual contracts: layoutRatio, barStyle
- Primary style contract: barStyle
- Preflight status: pass
- Mask coverage: 41.4%
- Crop boundary: pass
- Dynamic slot coverage: pass
- Advisory metrics: slotGeometryDelta=pass, densityProfile=pass, typographyRoleDelta=pass, surfaceTokenDelta=pass, overflowExposure=pass, viewportExposure=pass, interactionStateCoverage=pass, acceptedDataDeltaRatio=pass, visualRegionDelta=review
- Visual region hotspot: changedCoverage=1, changedBounds=0,0 128x12, topBands=0:87.3%, 2:86.74%, 1:85.56%
- Next action: review visual drift

## Compare

- card-count
- card-density
- tone-border
- sparkline-placement

## Style Contract

- Registered contracts: `layoutRatio`, `barStyle`
- Style contracts: `barStyle`
- Primary style contract: `barStyle`

## Registered Subparts

| Subpart | Selector | Expected | Visible | Status | Sample |
|---|---|---:|---:|---|---|
| `card-grid` | `.runtime-card-grid` | present | 1/1 | pass | 전체 런타임 위험높음3 missing · 0 risky · 0 misplaced부족/위험 context 정리컨텍스트 준비도16%insuffici |
| `metric-cards` | `[data-component='runtime-metric-card']` | present | 7/7 | pass | 전체 런타임 위험높음3 missing · 0 risky · 0 misplaced부족/위험 context 정리 |
| `card-copy` | `[data-component='runtime-card-copy']` | present | 7/7 | pass | 전체 런타임 위험높음3 missing · 0 risky · 0 misplaced |
| `card-support` | `[data-component='runtime-card-support']` | present | 7/7 | pass | 부족/위험 context 정리 |
| `sparklines` | `[data-component='metric-sparkline-svg']` | optional | 5/5 | pass | n/a |
| `sparkline-paths` | `[data-component='metric-sparkline-polyline']` | optional | 5/5 | pass | n/a |

## Evidence

- Current crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/runtime-risk-overview.png`
- Target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/runtime-risk-overview.png`
- Masked target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target-masked/runtime-risk-overview.png`
- Selector: `[data-component='runtime-risk-overview']`
- Failing dimensions: visual:card-count, visual:card-density, visual:tone-border, visual:sparkline-placement
- Score delta: 0
- Preflight: pass

## Write Scope

- `apps/web/agent-runtime-observer/src/components/runtime/`
- `apps/web/agent-runtime-observer/src/styles.css`

## Validation

- `npm --prefix apps/web/agent-runtime-observer run typecheck`
- `npm run --silent observer:visual-audit`

## Subagent Prompt

```text
You are working on Runtime Risk Overview (runtime-risk-overview) for Option E visual parity.
Route: Lane B: Runtime. Owner: Lane B: Runtime owner.
Allowed write scope: apps/web/agent-runtime-observer/src/components/runtime/, apps/web/agent-runtime-observer/src/styles.css.
Compare dimensions: card-count, card-density, tone-border, sparkline-placement.
Visual contracts: layoutRatio, barStyle.
Current crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/runtime-risk-overview.png.
Target crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/runtime-risk-overview.png.
Preserve the registered selector and required data-slot attributes.
Ignore exact dynamic metric values; focus on structure, density, typography, tone, and component anatomy.
Validate with: npm --prefix apps/web/agent-runtime-observer run typecheck && npm run --silent observer:visual-audit.
```

## Guardrails

- Preserve registered selectors and required slots.
- Ignore exact mock values from the target image when deciding design parity.
- Verify with `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit`.
