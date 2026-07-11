# Option E Restart Queue

## Active Phase

- phase name: `Option E Restart`
- phase cap: four loops, `RST-01` through `RST-04`
- phase status: `ready`
- current loop: `RST-01`
- current loop name: target/current parity reset
- working guide: `visual-parity-loop-quality-plan.md`
- design routing guide: `design-difference-step-routing-guide.md`
- target artifact: `../01-style-directions/option-e.png`
- current artifact: `../07-browser-review/agent-runtime-observer-desktop.png`

## Phase Purpose

Restart the Option E quality loop from durable evidence instead of continuing a closed queue.

This phase should use the four-step flow:

1. confirm target UI/output parity;
2. route design differences to the correct loop stage;
3. use subagents or implementation only after ownership is clear;
4. review completed work and update this queue before continuing.

## Inputs To Load

Required:

- `visual-parity-loop-quality-plan.md`
- `design-difference-step-routing-guide.md`
- `option-e-information-parity-register.md`
- `option-e-region-map.md`
- `option-e-density-baseline.md`
- `option-e-color-roles.md`
- `option-e-visible-copy.md`
- latest screenshots in `../07-browser-review/`
- current app files in `../../../../../apps/web/agent-runtime-observer/`

Historical evidence only:

- `option-e-post-information-visual-refresh-queue.md`
- `option-e-ui-gap-register.md`
- `visual-parity-audit.md`

Do not treat historical evidence as the active queue.

## Loop Plan

| Loop | Focus | Validation Profile | Required Artifact | Status |
|---|---|---|---|---|
| RST-01 | target/current parity reset | `micro` | current mismatch intake and routing table | `complete` |
| RST-02 | first bounded implementation or accepted-deviation pass | `visual` | refreshed screenshot or accepted-deviation note | `complete` |
| RST-03 | second bounded implementation or design-system reconciliation pass | `visual` | screenshot and tuning/audit note | `planned` |
| RST-04 | milestone review and handoff | `full` | final validation and next-phase decision | `planned` |

Do not start `RST-05` without explicit approval and a revised cap.

## Current Step Packet

```text
step id: RST-01
stage: quality improvement restart
objective: compare option-e.png and the latest rendered app, then route remaining differences before implementation
source artifact: ../01-style-directions/option-e.png
current artifact: ../07-browser-review/agent-runtime-observer-desktop.png
information parity status: must re-check from option-e-information-parity-register.md
design-system status: route through design-difference-step-routing-guide.md
target files: this queue; visual-parity-audit.md only if new evidence is produced
expected output: mismatch intake table with routed stage, durable artifact, fix type, owner, write scope, and validation profile
validation profile: micro
terminal states: closed, accepted, equivalent, deferred, data-blocked, blocked, needs-decision, superseded
```

## RST-01 Intake Template

Use one row per selected mismatch.

| Mismatch Id | Region | Observed Difference | Step 1 State | Design Classification | Routed Stage | Durable Artifact | Fix Type | Owner / Write Scope | Validation | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| RST-HEADER-001 | page header | Current H1 is `Agent Runtime Observer` and the right side is a large verdict card; target uses `Refactor Intelligence Board` as board title with compact last-updated utility controls. | accepted/equivalent information state; visual hierarchy should follow current user request for Option E composition | page composition / component anatomy / validation invariant | layout + components + browser review | `03-layout/option-e-responsive-layout-contract.md`, `04-components/option-e-component-contracts.md`, `07-browser-review/scripts/validate-agent-runtime-observer-app.cjs` | implementation patch + validation update | main / `AgentRuntimeObserverApp.tsx`, `styles.css`, validation script | visual | `routed` |
| RST-TOPBAR-001 | top control bar | Closed topbar is close, but command/control sizing and refresh placement make the header feel less like the target compact command layer. | equivalent | shell density / component anatomy | layout + components | `03-layout/option-e-responsive-layout-contract.md`, `04-components/option-e-component-contracts.md` | implementation patch | main / `styles.css` and topbar JSX only if labels/structure are required | visual | `routed` |
| RST-STATUS-001 | system status strip | Status strip is visually louder/too attached to viewport bottom compared with target's compact secondary strip at the dashboard end. | data-blocked/equivalent information state from `IP-STATUS-001` | density / status component anatomy | components | `04-components/option-e-component-contracts.md` | implementation patch | main / `styles.css` | visual | `routed` |

## RST-01 Result

- target artifact: `../01-style-directions/option-e.png`
- current artifact: `../07-browser-review/agent-runtime-observer-desktop.png`
- information parity: terminal per `option-e-information-parity-register.md`; exact fixture values and unavailable ingestion-rate fields remain equivalent/data-blocked.
- routed implementation packet for `RST-02`: compact shell/header/status visual parity refresh.
- owner: main agent.
- write scope: `apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`, `apps/web/agent-runtime-observer/src/styles.css`, `../07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`, and this queue.
- validation profile: `visual`, using `validate-agent-runtime-observer-app.cjs` plus refreshed desktop/mobile screenshots.

## RST-02 Result

- implemented bounded shell/header/status visual refresh in `apps/web/agent-runtime-observer/`.
- changes:
  - initial sidebar selection now matches the Option E overview entry while preserving workspace section navigation;
  - page header now uses `Refactor Intelligence Board` as the primary board title with compact last-updated and `Refresh` controls;
  - topbar closed state is tighter and no longer carries the primary refresh action;
  - runtime risk overview uses a single-line section label so the first-viewport density is closer to the target;
  - lower investigation panels and status strip were tuned toward the Option E compact workflow rhythm.
- validation:
  - `npm run typecheck` in `apps/web/agent-runtime-observer/`: pass.
  - `npm run build` in `apps/web/agent-runtime-observer/`: pass.
  - `node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`: pass.
- refreshed artifacts:
  - `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
  - `../07-browser-review/agent-runtime-observer-desktop.png`
  - `../07-browser-review/agent-runtime-observer-first-viewport-mobile.png`
  - `../07-browser-review/agent-runtime-observer-mobile.png`
  - `../07-browser-review/agent-runtime-observer-live.png`
- remaining likely RST-03 focus: fine-grained density/column proportion tuning for the module table, correlation panel, and status strip if stricter pixel parity is required.

## Guardrails

- Do not modify app code during `RST-01`.
- Do not reopen closed `IP-*`, `GAP-*`, `RP-*`, or `PIV-*` ids directly; create `RST-*` ids that reference them only as evidence.
- Do not change labels, values, or product intent unless Step 1 finds a non-terminal information/output mismatch.
- Do not start implementation until Step 2 names routed stage, durable artifact, owner, write scope, and validation profile.
- Prefer one bounded region/component slice per implementation loop.
- Keep screenshot generation tied to a validation command or explicit browser-review step.

## RST-01 Exit Criteria

- current target and current rendered artifact are named;
- every selected mismatch has a Step 1 state;
- every design mismatch has a routed stage;
- no implementation files are edited;
- this queue contains the next loop handoff.
