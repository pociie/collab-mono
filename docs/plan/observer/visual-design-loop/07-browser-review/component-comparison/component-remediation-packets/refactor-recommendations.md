# Refactor Recommendations

- Component: `refactor-recommendations`
- Group: `investigation`
- Route: Lane E: Investigation
- Owner: Lane E: Investigation owner
- Priority: high
- Structural score: 100%
- Masked visual similarity: 18%
- Masked pixel diff: 81.75%
- Target masks: 6
- Visual contracts: layoutRatio, recommendationStyle
- Primary style contract: recommendationStyle
- Preflight status: pass
- Mask coverage: 19.2%
- Crop boundary: pass
- Dynamic slot coverage: pass
- Advisory metrics: slotGeometryDelta=pass, densityProfile=pass, typographyRoleDelta=pass, surfaceTokenDelta=pass, overflowExposure=pass, viewportExposure=pass, interactionStateCoverage=pass, acceptedDataDeltaRatio=pass, visualRegionDelta=review
- Visual region hotspot: changedCoverage=1, changedBounds=0,0 128x86, topBands=11:86.79%, 10:84.84%, 7:84.7%
- Next action: review visual drift

## Compare

- recommendation-card-density
- impact-effort-pills
- action-button
- evidence-count-placement

## Style Contract

- Registered contracts: `layoutRatio`, `recommendationStyle`
- Style contracts: `recommendationStyle`
- Primary style contract: `recommendationStyle`

## Registered Subparts

| Subpart | Selector | Expected | Visible | Status | Sample |
|---|---|---:|---:|---|---|
| `panel-header` | `[data-component='recommendation-panel-header']` | present | 1/1 | pass | 리팩터링 추천다음 행동 후보AI 제안 |
| `recommendation-list` | `[data-component='recommendation-list']` | present | 1/1 | pass | 선택 모듈cycle 제거 후 테스트 보강큐 등록영향도 높음작업량 큼@collab/app-web has priority 100 with 0% te |
| `recommendation-cards` | `[data-component='recommendation-card']` | present | 3/3 | pass | 선택 모듈cycle 제거 후 테스트 보강큐 등록영향도 높음작업량 큼@collab/app-web has priority 100 with 0% te |
| `card-head` | `[data-component='recommendation-card-head']` | present | 3/3 | pass | 선택 모듈cycle 제거 후 테스트 보강큐 등록 |
| `card-icon` | `[data-component='recommendation-icon']` | present | 3/3 | pass | n/a |
| `title-block` | `[data-component='recommendation-title-block']` | present | 3/3 | pass | 선택 모듈cycle 제거 후 테스트 보강 |
| `card-body` | `[data-component='recommendation-card-body']` | present | 3/3 | pass | 영향도 높음작업량 큼@collab/app-web has priority 100 with 0% test ratio.2개 근거 |
| `impact-effort-meta` | `[data-component='recommendation-meta']` | present | 3/3 | pass | 영향도 높음작업량 큼 |

## Evidence

- Current crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/refactor-recommendations.png`
- Target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/refactor-recommendations.png`
- Masked target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target-masked/refactor-recommendations.png`
- Selector: `[data-component='refactor-recommendations']`
- Failing dimensions: visual:recommendation-card-density, visual:impact-effort-pills, visual:action-button, visual:evidence-count-placement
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
You are working on Refactor Recommendations (refactor-recommendations) for Option E visual parity.
Route: Lane E: Investigation. Owner: Lane E: Investigation owner.
Allowed write scope: apps/web/agent-runtime-observer/src/components/investigation/, apps/web/agent-runtime-observer/src/styles.css.
Compare dimensions: recommendation-card-density, impact-effort-pills, action-button, evidence-count-placement.
Visual contracts: layoutRatio, recommendationStyle.
Current crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/refactor-recommendations.png.
Target crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/refactor-recommendations.png.
Preserve the registered selector and required data-slot attributes.
Ignore exact dynamic metric values; focus on structure, density, typography, tone, and component anatomy.
Validate with: npm --prefix apps/web/agent-runtime-observer run typecheck && npm run --silent observer:visual-audit.
```

## Guardrails

- Preserve registered selectors and required slots.
- Ignore exact mock values from the target image when deciding design parity.
- Verify with `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit`.
