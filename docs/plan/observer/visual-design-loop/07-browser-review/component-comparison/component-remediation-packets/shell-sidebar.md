# Sidebar Navigation

- Component: `shell-sidebar`
- Group: `shell`
- Route: Lane A: Shell
- Owner: Lane A: Shell owner
- Priority: low
- Structural score: 100%
- Masked visual similarity: 93%
- Masked pixel diff: 7.08%
- Target masks: 0
- Visual contracts: layoutRatio, navigationStyle
- Primary style contract: navigationStyle
- Preflight status: pass
- Mask coverage: 0%
- Crop boundary: pass
- Dynamic slot coverage: pass
- Advisory metrics: slotGeometryDelta=pass, densityProfile=pass, typographyRoleDelta=pass, surfaceTokenDelta=pass, overflowExposure=pass, viewportExposure=pass, interactionStateCoverage=pass, acceptedDataDeltaRatio=pass, visualRegionDelta=review
- Visual region hotspot: changedCoverage=0.142, changedBounds=4,0 124x636, topBands=0:9.73%, 4:9.57%, 3:8.4%
- Next action: monitor

## Compare

- navigation-density
- brand-lockup
- active-state
- sidebar-width

## Style Contract

- Registered contracts: `layoutRatio`, `navigationStyle`
- Style contracts: `navigationStyle`
- Primary style contract: `navigationStyle`

## Registered Subparts

| Subpart | Selector | Expected | Visible | Status | Sample |
|---|---|---:|---:|---|---|
| `brand` | `[data-component='sidebar-brand']` | present | 1/1 | pass | 에이전트 런타임 Observer |
| `brand-mark` | `[data-component='sidebar-brand-mark']` | present | 1/1 | pass | n/a |
| `brand-copy` | `[data-component='sidebar-brand-copy']` | present | 1/1 | pass | 에이전트 런타임 Observer |
| `nav` | `[data-component='sidebar-nav']` | present | 1/1 | pass | 개요전체 상태런타임 품질하네스 모니터컨텍스트 준비도실행 신뢰도조율 상태워크플로 상태런타임 Trace아키텍처 상태리팩터링 인텔리전스의존성 그래프순 |
| `nav-groups` | `[data-component='sidebar-nav-group']` | present | 5/5 | pass | 개요전체 상태 |
| `nav-group-labels` | `[data-component='sidebar-nav-group-label']` | present | 4/4 | pass | 런타임 품질 |
| `nav-links` | `[data-component='sidebar-nav-link']` | present | 13/13 | pass | 개요전체 상태 |
| `active-nav-link` | `[data-component='sidebar-nav-link'][data-active='true']` | present | 1/1 | pass | 개요전체 상태 |
| `nav-icons` | `[data-component='sidebar-nav-icon']` | present | 13/13 | pass | n/a |
| `nav-children` | `[data-component='sidebar-nav-children']` | present | 1/1 | pass | 의존성 그래프순환 감지핫스팟테스트 커버리지마이그레이션 부채 |
| `nav-child-links` | `[data-component='sidebar-nav-child']` | present | 5/5 | pass | 의존성 그래프 |
| `settings-note` | `[data-component='sidebar-settings-note']` | present | 1/1 | pass | 설정Settings |
| `settings-icon` | `[data-component='sidebar-settings-icon']` | present | 1/1 | pass | n/a |
| `settings-copy` | `[data-component='sidebar-settings-copy']` | present | 1/1 | pass | 설정Settings |

## Evidence

- Current crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/shell-sidebar.png`
- Target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/shell-sidebar.png`
- Masked target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target-masked/shell-sidebar.png`
- Selector: `[data-component='shell-sidebar']`
- Failing dimensions: none
- Score delta: 0
- Preflight: pass

## Write Scope

- `apps/web/agent-runtime-observer/src/components/shell/`
- `apps/web/agent-runtime-observer/src/styles.css`

## Validation

- `npm --prefix apps/web/agent-runtime-observer run typecheck`
- `npm run --silent observer:visual-audit`

## Subagent Prompt

```text
You are working on Sidebar Navigation (shell-sidebar) for Option E visual parity.
Route: Lane A: Shell. Owner: Lane A: Shell owner.
Allowed write scope: apps/web/agent-runtime-observer/src/components/shell/, apps/web/agent-runtime-observer/src/styles.css.
Compare dimensions: navigation-density, brand-lockup, active-state, sidebar-width.
Visual contracts: layoutRatio, navigationStyle.
Current crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/shell-sidebar.png.
Target crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/shell-sidebar.png.
Preserve the registered selector and required data-slot attributes.
Ignore exact dynamic metric values; focus on structure, density, typography, tone, and component anatomy.
Validate with: npm --prefix apps/web/agent-runtime-observer run typecheck && npm run --silent observer:visual-audit.
```

## Guardrails

- Preserve registered selectors and required slots.
- Ignore exact mock values from the target image when deciding design parity.
- Verify with `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit`.
