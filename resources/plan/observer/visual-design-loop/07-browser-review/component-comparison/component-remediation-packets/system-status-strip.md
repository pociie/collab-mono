# System Status Strip

- Component: `system-status-strip`
- Group: `status`
- Route: Lane F: Status
- Owner: Lane F: Status owner
- Priority: high
- Structural score: 100%
- Masked visual similarity: 17%
- Masked pixel diff: 83.18%
- Target masks: 5
- Visual contracts: layoutRatio, barStyle
- Primary style contract: barStyle
- Preflight status: pass
- Mask coverage: 44.2%
- Crop boundary: pass
- Dynamic slot coverage: pass
- Advisory metrics: slotGeometryDelta=pass, densityProfile=pass, typographyRoleDelta=pass, surfaceTokenDelta=pass, overflowExposure=pass, viewportExposure=pass, interactionStateCoverage=pass, acceptedDataDeltaRatio=pass, visualRegionDelta=review
- Visual region hotspot: changedCoverage=1, changedBounds=0,0 128x6, topBands=0:87.31%, 10:86.77%, 2:83.59%
- Next action: review visual drift

## Compare

- strip-height
- item-count
- progress-bar
- alert-chip-group

## Style Contract

- Registered contracts: `layoutRatio`, `barStyle`
- Style contracts: `barStyle`
- Primary style contract: `barStyle`

## Registered Subparts

| Subpart | Selector | Expected | Visible | Status | Sample |
|---|---|---:|---:|---|---|
| `status-items` | `[data-component='status-strip-item']` | present | 5/5 | pass | 데이터 소스워크스페이스 리포트2개 리포트 · 소켓 대기 |
| `status-body` | `[data-component='status-strip-item'][data-slot='status-item-body']` | present | 5/5 | pass | 데이터 소스워크스페이스 리포트2개 리포트 · 소켓 대기 |
| `trace-progress` | `[data-component='trace-storage-progress']` | present | 1/1 | pass | 11 traces67% 완성도 |
| `progress-track` | `[data-component='trace-storage-progress-track']` | present | 1/1 | pass | n/a |
| `progress-fill` | `[data-component='trace-storage-progress-fill']` | present | 1/1 | pass | n/a |
| `alert-copy` | `[data-component='status-alert-copy']` | present | 1/1 | pass | 4개4 risk · review queue |
| `alert-chip-group` | `[data-component='alert-chip-group']` | present | 1/1 | pass | 0경고4주의1정보 |
| `alert-chips` | `[data-component='alert-chip']` | present | 3/3 | pass | 0경고 |

## Evidence

- Current crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/system-status-strip.png`
- Target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/system-status-strip.png`
- Masked target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target-masked/system-status-strip.png`
- Selector: `[data-component='system-status-strip']`
- Failing dimensions: visual:strip-height, visual:item-count, visual:progress-bar, visual:alert-chip-group
- Score delta: 0
- Preflight: pass

## Write Scope

- `apps/web/agent-runtime-observer/src/components/status/`
- `apps/web/agent-runtime-observer/src/styles.css`

## Validation

- `npm --prefix apps/web/agent-runtime-observer run typecheck`
- `npm run --silent observer:visual-audit`

## Subagent Prompt

```text
You are working on System Status Strip (system-status-strip) for Option E visual parity.
Route: Lane F: Status. Owner: Lane F: Status owner.
Allowed write scope: apps/web/agent-runtime-observer/src/components/status/, apps/web/agent-runtime-observer/src/styles.css.
Compare dimensions: strip-height, item-count, progress-bar, alert-chip-group.
Visual contracts: layoutRatio, barStyle.
Current crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/system-status-strip.png.
Target crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/system-status-strip.png.
Preserve the registered selector and required data-slot attributes.
Ignore exact dynamic metric values; focus on structure, density, typography, tone, and component anatomy.
Validate with: npm --prefix apps/web/agent-runtime-observer run typecheck && npm run --silent observer:visual-audit.
```

## Guardrails

- Preserve registered selectors and required slots.
- Ignore exact mock values from the target image when deciding design parity.
- Verify with `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit`.
