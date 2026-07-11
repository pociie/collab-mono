# Evidence Timeline

- Component: `evidence-timeline`
- Group: `investigation`
- Route: Lane E: Investigation
- Owner: Lane E: Investigation owner
- Priority: high
- Structural score: 100%
- Masked visual similarity: 21%
- Masked pixel diff: 79.2%
- Target masks: 10
- Visual contracts: layoutRatio, timelineStyle
- Primary style contract: timelineStyle
- Preflight status: pass
- Mask coverage: 47.3%
- Crop boundary: pass
- Dynamic slot coverage: pass
- Advisory metrics: slotGeometryDelta=pass, densityProfile=pass, typographyRoleDelta=pass, surfaceTokenDelta=pass, overflowExposure=pass, viewportExposure=pass, interactionStateCoverage=pass, acceptedDataDeltaRatio=pass, visualRegionDelta=review
- Visual region hotspot: changedCoverage=1, changedBounds=0,0 128x110, topBands=10:87.2%, 11:87.08%, 1:82.08%
- Next action: review visual drift

## Compare

- toolbar-controls
- timeline-row-density
- source-label-style
- time-placement

## Style Contract

- Registered contracts: `layoutRatio`, `timelineStyle`
- Style contracts: `timelineStyle`
- Primary style contract: `timelineStyle`

## Registered Subparts

| Subpart | Selector | Expected | Visible | Status | Sample |
|---|---|---:|---:|---|---|
| `timeline-header` | `[data-component='evidence-timeline-header']` | present | 1/1 | pass | 근거 타임라인@collab/app-web 관련 근거전체 신호 Runtime Static Inspection |
| `toolbar` | `[data-component='evidence-toolbar']` | present | 1/1 | pass | 전체 신호 Runtime Static Inspection |
| `filter-button` | `[data-component='evidence-filter-button']` | present | 1/1 | pass | 전체 신호 |
| `filter-toggles` | `[data-component='evidence-filter-toggle']` | present | 3/3 | pass | Runtime |
| `evidence-list` | `[data-component='evidence-list']` | present | 1/1 | pass | Coordination열린 조율 요청오후 06:08Route model_response / chain selected 3 agents.JSONT |
| `evidence-rows` | `[data-component='evidence-row']` | present | 5/5 | pass | Coordination열린 조율 요청오후 06:08Route model_response / chain selected 3 agents.JSON |
| `row-markers` | `[data-component='evidence-row-marker']` | present | 5/5 | pass | n/a |
| `row-main` | `[data-component='evidence-row-main']` | present | 5/5 | pass | 열린 조율 요청오후 06:08Route model_response / chain selected 3 agents. |
| `row-title-line` | `[data-component='evidence-row-title-line']` | present | 5/5 | pass | 열린 조율 요청오후 06:08 |

## Evidence

- Current crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/evidence-timeline.png`
- Target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/evidence-timeline.png`
- Masked target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target-masked/evidence-timeline.png`
- Selector: `[data-component='evidence-timeline']`
- Failing dimensions: visual:toolbar-controls, visual:timeline-row-density, visual:source-label-style, visual:time-placement
- Score delta: 0
- Preflight: pass

## Write Scope

- `apps/web/agent-runtime-observer/src/components/investigation/`
- `apps/web/agent-runtime-observer/src/styles.css`

## Validation

- `npm --prefix apps/web/agent-runtime-observer run typecheck`
- `npm run --silent observer:visual-audit`

## Subagent Prompt

```text
You are working on Evidence Timeline (evidence-timeline) for Option E visual parity.
Route: Lane E: Investigation. Owner: Lane E: Investigation owner.
Allowed write scope: apps/web/agent-runtime-observer/src/components/investigation/, apps/web/agent-runtime-observer/src/styles.css.
Compare dimensions: toolbar-controls, timeline-row-density, source-label-style, time-placement.
Visual contracts: layoutRatio, timelineStyle.
Current crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/evidence-timeline.png.
Target crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/evidence-timeline.png.
Preserve the registered selector and required data-slot attributes.
Ignore exact dynamic metric values; focus on structure, density, typography, tone, and component anatomy.
Validate with: npm --prefix apps/web/agent-runtime-observer run typecheck && npm run --silent observer:visual-audit.
```

## Guardrails

- Preserve registered selectors and required slots.
- Ignore exact mock values from the target image when deciding design parity.
- Verify with `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit`.
