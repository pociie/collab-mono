# Option E Closed UI Gap Register

## Purpose

Track closed content, design, layout, component, data, and validation mismatches between `option-e.png` and the `Agent Runtime Observer` implementation.

This register is historical evidence for the capped five-loop improvement phase. New restart work should create `RST-*` mismatch ids in `option-e-restart-queue.md` instead of reopening these `GAP-*` ids directly.

## Status Vocabulary

Terminal states:

- `closed`
- `accepted`
- `deferred`
- `blocked`
- `needs-decision`
- `superseded`

Non-terminal states:

- `todo`
- `in-progress`
- `reviewing`

No gap should remain `in-progress` after an iteration ends.

## Gap Register

| Id | Region | Type | Option E Source | Current App | Severity | Cause | Fix Plan | Validation | Status |
|---|---|---|---|---|---|---|---|---|---|
| GAP-SHELL-001 | Sidebar | design/content | dark teal full-height grouped nav with runtime, architecture, AI, data groups | dark grouped sidebar with runtime, architecture, AI, data groups | blocker | implementation preserved simplified observer nav after initial parity pass | convert sidebar to dark grouped shell while keeping Agent Runtime Observer identity | first-viewport screenshot; sidebar color/group semantic check | closed |
| GAP-SHELL-002 | Topbar | content/component | project, environment, live state, auto refresh, search, help, alerts, user controls | project/environment/live/search/source/refresh/alert/user/operations command bar; socket/workspace/import moved behind operations disclosure | blocker | functional gateway controls were exposed as primary command bar | move developer/import controls into advanced disclosure or secondary compact area; add product command affordances | first-viewport screenshot; topbar closed-height and label review | closed |
| GAP-SHELL-003 | Product identity / board title | content | visible `Refactor Intelligence Board` board title under Agent Runtime Observer shell | H1 remains `Agent Runtime Observer`; board framing remains in eyebrow/subtitle | major | selected direction summary prioritized runtime observer identity | keep product identity primary and treat board-title difference as accepted direction split | selected direction summary requires runtime observer identity | accepted |
| GAP-TABLE-001 | Module priority | data/content | about 8 visible rows and rich columns including context, confidence, blockers, fan-in/out, cycles, hotspot, test ratio, migration debt, action | 8 visible rows with runtime risk, context, confidence, blockers, fan-in/out, cycles, hotspot, test ratio, migration debt, and action columns | blocker | app data model and first implementation simplified table for runtime import path | expand presentation/data mapping or fixture fallback to support Option E-like table density | first-viewport screenshot; table column/row semantic check | closed |
| GAP-TABLE-002 | Module priority | layout/design | module table is dominant primary surface in intelligence row | table is now the widest first-viewport work surface with dense row rhythm and secondary panels reduced to support columns | major | current grid balanced panels more evenly and data count was low | increase table dominance through grid ratio, visible row count, row density, and panel height alignment | composition invariant: module area larger than secondary panels; screenshot review | closed |
| GAP-ANALYSIS-001 | Correlation + architecture | design/layout | correlation and architecture support selected table row as secondary explanation | secondary panels now show runtime/static correlation and architecture signals keyed to the selected module beside the table | major | selected-row relationship was visually weaker than reference | align secondary panels with selected module state, compact internal rhythm, reduce competing emphasis | first-viewport screenshot and selected module linkage check | closed |
| GAP-INVEST-001 | Selected detail / evidence / recommendations | component/layout | lower row aligns as selected module -> evidence -> recommendation workflow | lower panels now share selected-module context through detail tabs, workflow bridge, evidence filters, and action queue cards | major | implementation preserved raw evidence/debug affordances prominently | tighten lower row relationship and make action flow explicit | region screenshot; selected module to evidence to recommendation review | closed |
| GAP-REC-001 | Recommendations | content/component | action cards show impact, effort, rationale, evidence refs, `작업 생성` | recommendation cards now show impact, effort, rationale, evidence refs, and `작업 생성`; inspect details remain secondary in the evidence panel | major | live coordination/evidence behavior was prioritized over action-generation parity | reframe recommendation cards as action queue with inspection as secondary affordance | visible copy review; recommendation metadata check | closed |
| GAP-STATUS-001 | System status strip | content/design | data source, ingestion rate, trace storage, inspection status, active alerts compact strip | status strip keeps compact divider rhythm and exposes source, manifests, trace storage, context inspection, and active alerts | minor | implementation already approximates status strip | validate copy and compact divider rhythm during milestone review | full/profile screenshot and label review | closed |
| GAP-VALIDATION-001 | Validation | validation | gap completion should fail/warn when claimed region lacks screenshot or terminal state | loop review guide, iteration queue, and gap register now require terminal gap states and screenshot/validation evidence before loop rollover | major | manual loop protocol was not yet explicit | add manual checklist first, script later if repeated drift occurs | queue/register review before closing each loop | closed |
| GAP-GATEWAY-001 | Real gateway validation | validation | full milestone can run deterministic real chat-gateway validation | current real-gateway script stops during `apps/components/chat-gateway` build before observer connection checks | major | external chat-gateway workspace has TypeScript/module-resolution errors unrelated to observer visual parity changes | fix chat-gateway build in a separate contract pass, then rerun real-gateway validation | `validate-agent-runtime-observer-real-gateway.cjs` | blocked |

## Loop 1 Selected Gaps

Loop 1 selected these gaps:

- `GAP-SHELL-001`
- `GAP-SHELL-002`
- `GAP-SHELL-003`

`GAP-SHELL-003` is now `accepted`; the implementation keeps `Agent Runtime Observer` primary because the selected direction summary explicitly requires runtime observer identity.

## Loop 1 Result

Status: `closed`

Closed gaps:

- `GAP-SHELL-001`
- `GAP-SHELL-002`
- `GAP-SHELL-003`

Validation evidence:

- typecheck: pass
- build: pass
- app browser validation: pass
- first viewport screenshot refreshed: `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`

Remaining note:

- The shell now follows the Option E dark grouped sidebar and product command bar direction.
- The H1 remains `Agent Runtime Observer` as an accepted deviation because `../02-direction-synthesis/selected-direction-summary.md` says the app should still read as `Agent Runtime Observer`.

## Loop 2 Selected Gaps

Loop 2 selected these gaps:

- `GAP-TABLE-001`
- `GAP-TABLE-002`
- `GAP-ANALYSIS-001`

## Loop 2 Result

Status: `closed`

Closed gaps:

- `GAP-TABLE-001`
- `GAP-TABLE-002`
- `GAP-ANALYSIS-001`

Validation evidence:

- typecheck: pass
- build: pass
- app browser validation: pass
- first viewport screenshot refreshed: `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`

Remaining note:

- The table now satisfies the Loop 2 target through 8 visible rows, richer decision columns, dense row rhythm, and a wider primary grid share.
- Secondary correlation and architecture panels now support the selected `runtime-gateway` row instead of competing as equal primary cards.

## Loop 3 Selected Gaps

Loop 3 selected these gaps:

- `GAP-INVEST-001`
- `GAP-REC-001`

## Loop 3 Result

Status: `closed`

Closed gaps:

- `GAP-INVEST-001`
- `GAP-REC-001`

Validation evidence:

- typecheck: pass
- build: pass
- app browser validation: pass
- first viewport screenshot refreshed: `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`

Remaining note:

- The lower workflow now reads as selected module detail -> evidence timeline -> recommendation action queue.
- Recommendation cards now use action-generation language and include impact, effort, rationale, and evidence references.

## Loop 4 Selected Gaps

Loop 4 selected these gaps:

- `GAP-STATUS-001`
- `GAP-VALIDATION-001`

Additional full-profile blocker found:

- `GAP-GATEWAY-001`

## Loop 4 Result

Status: `closed-with-blocked-external-gateway`

Closed gaps:

- `GAP-STATUS-001`
- `GAP-VALIDATION-001`

Blocked external validation:

- `GAP-GATEWAY-001`

Validation evidence:

- typecheck: pass
- build: pass
- app browser validation: pass
- Option E browser validation: pass
- loop package check: pass with 4 existing `00-brief.md` warnings
- loop link check: pass
- real-gateway validation: blocked by `apps/components/chat-gateway` build errors before observer checks

Remaining note:

- No blocker visual-parity gaps remain open.
- `GAP-GATEWAY-001` is terminally recorded as an external contract/build blocker and should be handled outside this five-loop visual parity phase.
