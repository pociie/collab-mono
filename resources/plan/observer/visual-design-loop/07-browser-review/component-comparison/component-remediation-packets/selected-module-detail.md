# Selected Module Detail

- Component: `selected-module-detail`
- Group: `investigation`
- Route: Lane E: Investigation
- Owner: Lane E: Investigation owner
- Priority: high
- Structural score: 100%
- Masked visual similarity: 19%
- Masked pixel diff: 80.92%
- Target masks: 13
- Visual contracts: layoutRatio, detailStyle
- Primary style contract: detailStyle
- Preflight status: pass
- Mask coverage: 32.4%
- Crop boundary: pass
- Dynamic slot coverage: pass
- Advisory metrics: slotGeometryDelta=pass, densityProfile=pass, typographyRoleDelta=pass, surfaceTokenDelta=pass, overflowExposure=pass, viewportExposure=pass, interactionStateCoverage=pass, acceptedDataDeltaRatio=pass, visualRegionDelta=review
- Visual region hotspot: changedCoverage=0.988, changedBounds=0,0 128x113, topBands=11:85.04%, 0:84.68%, 1:84.35%
- Next action: review visual drift

## Compare

- identity-header
- tab-density
- fact-grid
- issue-stack

## Style Contract

- Registered contracts: `layoutRatio`, `detailStyle`
- Style contracts: `detailStyle`
- Primary style contract: `detailStyle`

## Registered Subparts

| Subpart | Selector | Expected | Visible | Status | Sample |
|---|---|---:|---:|---|---|
| `identity-block` | `[data-component='selected-detail-identity']` | present | 1/1 | pass | 선택 모듈 상세@collab/app-web심각react · warn |
| `overflow-action` | `[data-component='selected-detail-overflow-action']` | present | 1/1 | pass | n/a |
| `tabs` | `[data-component='selected-detail-tabs']` | present | 1/1 | pass | 개요의존성코드 메트릭변경 이력관련 이슈 |
| `fact-grid` | `[data-component='selected-detail-fact-grid']` | present | 1/1 | pass | 경로apps/web/reactwrapper / alias210 / 0최근 판단warn소스 상태combined workspace reports의존 |
| `facts` | `[data-component='selected-detail-fact']` | present | 6/6 | pass | 경로apps/web/react |
| `issue-list` | `[data-component='selected-detail-issue-list']` | present | 1/1 | pass | 순환 의존cycle을 먼저 제거해야 영향 범위를 통제할 수 있습니다. |
| `issue-rows` | `[data-component='selected-detail-issue-row']` | present | 1/1 | pass | 순환 의존cycle을 먼저 제거해야 영향 범위를 통제할 수 있습니다. |

## Evidence

- Current crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/selected-module-detail.png`
- Target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/selected-module-detail.png`
- Masked target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target-masked/selected-module-detail.png`
- Selector: `[data-component='selected-module-detail']`
- Failing dimensions: visual:identity-header, visual:tab-density, visual:fact-grid, visual:issue-stack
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
You are working on Selected Module Detail (selected-module-detail) for Option E visual parity.
Route: Lane E: Investigation. Owner: Lane E: Investigation owner.
Allowed write scope: apps/web/agent-runtime-observer/src/components/investigation/, apps/web/agent-runtime-observer/src/styles.css.
Compare dimensions: identity-header, tab-density, fact-grid, issue-stack.
Visual contracts: layoutRatio, detailStyle.
Current crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/selected-module-detail.png.
Target crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/selected-module-detail.png.
Preserve the registered selector and required data-slot attributes.
Ignore exact dynamic metric values; focus on structure, density, typography, tone, and component anatomy.
Validate with: npm --prefix apps/web/agent-runtime-observer run typecheck && npm run --silent observer:visual-audit.
```

## Guardrails

- Preserve registered selectors and required slots.
- Ignore exact mock values from the target image when deciding design parity.
- Verify with `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit`.
