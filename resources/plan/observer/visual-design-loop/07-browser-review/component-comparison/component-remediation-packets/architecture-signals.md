# Architecture Signals

- Component: `architecture-signals`
- Group: `analysis`
- Route: Lane D: Analysis
- Owner: Lane D: Analysis owner
- Priority: high
- Structural score: 100%
- Masked visual similarity: 20%
- Masked pixel diff: 80.03%
- Target masks: 10
- Visual contracts: layoutRatio, signalStyle
- Primary style contract: signalStyle
- Preflight status: pass
- Mask coverage: 15.8%
- Crop boundary: pass
- Dynamic slot coverage: pass
- Advisory metrics: slotGeometryDelta=pass, densityProfile=pass, typographyRoleDelta=pass, surfaceTokenDelta=pass, overflowExposure=pass, viewportExposure=pass, interactionStateCoverage=pass, acceptedDataDeltaRatio=pass, visualRegionDelta=review
- Visual region hotspot: changedCoverage=0.997, changedBounds=0,0 128x196, topBands=0:83.27%, 10:82.96%, 8:81.77%
- Next action: review visual drift

## Compare

- signal-card-stack
- tone-border
- metric-hierarchy
- action-affordance

## Style Contract

- Registered contracts: `layoutRatio`, `signalStyle`
- Style contracts: `signalStyle`
- Primary style contract: `signalStyle`

## Registered Subparts

| Subpart | Selector | Expected | Visible | Status | Sample |
|---|---|---:|---:|---|---|
| `signal-rows` | `[data-component='architecture-signal']` | present | 5/5 | pass | 순환 의존1순환 의존 1개 포함 |
| `signal-labels` | `[data-slot='signal-label']` | present | 5/5 | pass | 순환 의존 |
| `signal-values` | `[data-slot='signal-value']` | present | 5/5 | pass | 1 |
| `signal-helpers` | `[data-slot='signal-helper']` | present | 5/5 | pass | 순환 의존 1개 포함 |

## Evidence

- Current crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/architecture-signals.png`
- Target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/architecture-signals.png`
- Masked target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target-masked/architecture-signals.png`
- Selector: `[data-component='architecture-signals']`
- Failing dimensions: visual:signal-card-stack, visual:tone-border, visual:metric-hierarchy, visual:action-affordance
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
You are working on Architecture Signals (architecture-signals) for Option E visual parity.
Route: Lane D: Analysis. Owner: Lane D: Analysis owner.
Allowed write scope: apps/web/agent-runtime-observer/src/components/analysis/, apps/web/agent-runtime-observer/src/styles.css.
Compare dimensions: signal-card-stack, tone-border, metric-hierarchy, action-affordance.
Visual contracts: layoutRatio, signalStyle.
Current crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/architecture-signals.png.
Target crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/architecture-signals.png.
Preserve the registered selector and required data-slot attributes.
Ignore exact dynamic metric values; focus on structure, density, typography, tone, and component anatomy.
Validate with: npm --prefix apps/web/agent-runtime-observer run typecheck && npm run --silent observer:visual-audit.
```

## Guardrails

- Preserve registered selectors and required slots.
- Ignore exact mock values from the target image when deciding design parity.
- Verify with `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit`.
