# Global Command Bar

- Component: `shell-command-bar`
- Group: `shell`
- Route: Lane A: Shell
- Owner: Lane A: Shell owner
- Priority: high
- Structural score: 100%
- Masked visual similarity: 20%
- Masked pixel diff: 80.09%
- Target masks: 4
- Visual contracts: layoutRatio, commandStyle
- Primary style contract: commandStyle
- Preflight status: pass
- Mask coverage: 46%
- Crop boundary: pass
- Dynamic slot coverage: pass
- Advisory metrics: slotGeometryDelta=pass, densityProfile=pass, typographyRoleDelta=pass, surfaceTokenDelta=pass, overflowExposure=pass, viewportExposure=pass, interactionStateCoverage=pass, acceptedDataDeltaRatio=pass, visualRegionDelta=review
- Visual region hotspot: changedCoverage=1, changedBounds=0,0 128x4, topBands=9:85.87%, 0:85.75%, 6:74.69%
- Next action: review visual drift

## Compare

- control-density
- search-affordance
- settings-entry
- topbar-height

## Style Contract

- Registered contracts: `layoutRatio`, `commandStyle`
- Style contracts: `commandStyle`
- Primary style contract: `commandStyle`

## Registered Subparts

| Subpart | Selector | Expected | Visible | Status | Sample |
|---|---|---:|---:|---|---|
| `project-control` | `[data-component='command-project-control']` | present | 1/1 | pass | 프로젝트front/collab-mono |
| `environment-control` | `[data-component='command-environment-control']` | present | 1/1 | pass | 환경Local Analysis |
| `live-state` | `[data-component='command-live-state']` | present | 1/1 | pass | Local07:43:22idle |
| `refresh-control` | `[data-component='command-refresh-control']` | present | 1/1 | pass | Auto refresh |
| `refresh-toggle` | `[data-component='command-refresh-toggle']` | present | 1/1 | pass | n/a |
| `search` | `[data-component='command-search']` | present | 1/1 | pass | ⌕/ |
| `action-cluster` | `[data-component='command-action-cluster']` | present | 1/1 | pass | Local combined workspace reportsLoaded 2 workspace reports · front/collab-mono?! |
| `help-action` | `[data-component='command-help-action']` | present | 1/1 | pass | ? |
| `notification-action` | `[data-component='command-notification-action']` | present | 1/1 | pass | !5 |
| `user-avatar` | `[data-component='command-user-avatar']` | present | 1/1 | pass | LO |
| `advanced-drawer` | `[data-component='command-advanced-drawer']` | present | 1/1 | pass | ⚙Gateway ConnectionSocket runtime streamDisconnectedSocket URLLoaded 2 workspace |

## Evidence

- Current crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/shell-command-bar.png`
- Target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/shell-command-bar.png`
- Masked target crop: `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target-masked/shell-command-bar.png`
- Selector: `[data-component='shell-command-bar']`
- Failing dimensions: visual:control-density, visual:search-affordance, visual:settings-entry, visual:topbar-height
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
You are working on Global Command Bar (shell-command-bar) for Option E visual parity.
Route: Lane A: Shell. Owner: Lane A: Shell owner.
Allowed write scope: apps/web/agent-runtime-observer/src/components/shell/, apps/web/agent-runtime-observer/src/styles.css.
Compare dimensions: control-density, search-affordance, settings-entry, topbar-height.
Visual contracts: layoutRatio, commandStyle.
Current crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/shell-command-bar.png.
Target crop: resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/shell-command-bar.png.
Preserve the registered selector and required data-slot attributes.
Ignore exact dynamic metric values; focus on structure, density, typography, tone, and component anatomy.
Validate with: npm --prefix apps/web/agent-runtime-observer run typecheck && npm run --silent observer:visual-audit.
```

## Guardrails

- Preserve registered selectors and required slots.
- Ignore exact mock values from the target image when deciding design parity.
- Verify with `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit`.
