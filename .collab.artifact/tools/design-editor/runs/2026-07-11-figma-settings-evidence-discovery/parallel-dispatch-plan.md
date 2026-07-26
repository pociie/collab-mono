# Parallel Dispatch Plan

Run: `2026-07-11-figma-settings-evidence-discovery`

## Selected Architecture

Use `fan_out_fan_in` for discovery, then dispatch bounded implementation lanes. The coordinator serializes public type changes, preview host bridge changes, MCP/source apply behavior, and final validation.

This run now explicitly follows the Harness Feature Evidence Discovery Pattern:

Current architecture packet:

- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/architecture-selection-packet.md`

| Decision Field | Value |
|---|---|
| `phaseIntent` | Continue evidence-backed design-editor implementation while protecting source-apply and preview protocol boundaries. |
| `selectedPattern` | `fan_out_fan_in` for evidence discovery and bounded implementation dispatch. |
| `nestedPattern` | `expert_pool` for UI, selection, MCP/source, validation, and live-sync review surfaces. |
| `validationPattern` | `generator_validator` after each implementation slice. |
| `parallelismLimit` | 5 read-only reviewers, 4 implementation lanes after shared contract freeze, 1 for serial gates. |
| `aggregationRule` | Reviewer outputs are evidence only; `design-editor-coordinator` synthesizes the accepted scope and serializes conflicts. |
| `runtimeBehaviorBoundary` | Local preview, generated artifacts, live design feedback evidence, and approval-gated source-candidate planning only. |

Runtime A2A and supervisor-style execution remain rejected for this run because
the work can be completed in one local execution context and no lifecycle,
budget, rollback, or runtime worker controls have been accepted.

## Evidence Fan-Out Reviewers

| Reviewer | Surface | Output | Parallel Safety |
|---|---|---|---|
| `ui-surface-reviewer` | `tools/design-editor/src/DesignEditorApp.tsx`, `panels/`, `design-system/` | UI exposure audit and metadata leak risks | parallel-readonly |
| `selection-anatomy-reviewer` | `tools/design-editor/src/anatomy/`, preview selection bridge, observer selectors | selection target inventory and promotion gates | parallel-readonly |
| `mcp-source-reviewer` | `artifacts/mcp/collab-agent-mcp/src/design-editor/`, `src/tools/design-editor-tools.ts`, source-candidate artifacts | source candidate and approval gate capability matrix | parallel-readonly |
| `live-sync-reviewer` | `apps/web/live-design-sync/`, comment overlay, build/sync scripts | design-canvas feedback bridge audit and queue-integration options | parallel-readonly |
| `validation-reviewer` | smoke scripts, schema validators, generated run artifacts | generator-validator checklist and missing proof | parallel-readonly |

Reviewer output must name a user-visible problem, affected files, owner lane,
confidence, validation hook, and stop condition. Low-confidence or ownerless
claims stay as evidence tasks instead of opening implementation.

## Current Request Architecture Application

The attached Harness Feature Evidence Discovery Pattern applies to the current
design-editor continuation as an architecture selection gate before more code is
changed. The fastest safe path is not unbounded implementation parallelism; it
is read-only fan-out across independent surfaces, coordinator synthesis, then
small implementation lanes after shared contracts freeze.

| Phase | Selected Architecture | Parallel Speed Use | Serial Gate |
|---|---|---|---|
| Current-state discovery | `fan_out_fan_in` with nested `expert_pool` | Run UI, selection, MCP/source, live-sync, and validation reviewers together. | Stop if a reviewer needs a public type, preview message, MCP schema, or source-apply contract change. |
| Dispatch synthesis | coordinator-owned `pipeline` | No parallel writes; merge evidence into one accepted slice. | Coordinator resolves conflicts and rejects ownerless tasks. |
| Implementation | bounded lane parallelism | UI controls, queue UI, live-sync evidence, and validation scaffolds can proceed when files do not overlap. | Shared contracts, source promotion, approval artifacts, and preview protocol changes remain serial. |
| Validation | `generator_validator` | Validator can run unit/schema/label-leak checks independently from the builder lane. | Final fan-in must pass before opening the next slice. |

This keeps the work fast where the evidence surfaces are independent while
protecting the design editor from accidental source mutation, raw adapter
leakage, or protocol drift.

## Current Follow-Up Selection

The coordinator should choose the next slice from the following packet list
instead of opening a broad UI/source rewrite:

| Packet | Select When | Execution Shape | Boundary |
|---|---|---|---|
| `figma-settings.post-apply-validation-hardening` | Existing source apply/revert proof needs stronger linkage to current preview/UI smoke and post-apply score evidence. | `generator_validator` after a small validation-script/artifact change. | Does not claim a live visual audit after a non-reverted source apply. |
| `figma-settings.queue-intake-bridge` | Live-sync canvas comments should become selected queue drafts. | Serial `pipeline` after bridge contract freeze. | Comment text remains external data; no direct source planning. |
| `figma-settings.source-structure-packet` | Blocked structural proposals need concrete React/source mapping. | `fan_out_fan_in` discovery, then serial coordinator approval. | No source mutation before explicit source operations and revert plan. |
| `figma-settings.control-coverage-extension` | A visible Figma settings control gap is local to registry/UI/CSS preview. | Bounded implementation lanes after shared type freeze. | Shared property, preview, source-candidate, and MCP contracts remain serial. |

Default next slice: `figma-settings.post-apply-validation-hardening`.

## Implementation Dispatch

| Lane | Status | Files | Work |
|---|---|---|---|
| `settings-panel-agent` | ready | `tools/design-editor/src/panels/DesignControlsPanel.tsx` | Hide `source-mapping-required` implementation state by default and keep UI labels user-facing. |
| `settings-model-agent` | ready | `tools/design-editor/src/settings-model/designPropertyTypes.ts` | Add structured control/value types for paired position and text formatting fields. |
| `property-registry-agent` | ready after schema | `tools/design-editor/src/settings-model/modulePriorityPropertyRegistry.ts` | Add first text formatting and position pair properties for module priority table. |
| `selection-interaction-agent` | ready | `tools/design-editor/src/preview/previewMessages.ts`, observer preview bridge | Align preview target kinds with editor selection kinds without exposing anatomy ids. |
| `preview-adapter-agent` | ready after schema | `tools/design-editor/src/settings-model/propertyRegistry.ts` | Serialize new structured values into preview operations. |
| `live-sync-agent` | evidence-first | `apps/web/live-design-sync/` | Audit comment overlay and design-canvas feedback workflow before connecting it to design-editor queue intake. |
| `validation-agent` | ready | smoke scripts and label leak script | Validate section visibility, no metadata leakage, selection-specific controls, and preview operation application. |

## Parallel Rules

- `settings-panel-agent` and `settings-model-agent` can run in parallel because their primary files differ.
- `property-registry-agent` waits for any new public value/control type names from `settings-model-agent`.
- `selection-interaction-agent` can run in parallel unless it touches the same preview message contract required by `preview-adapter-agent`.
- `live-sync-agent` remains read-only until the coordinator decides whether canvas comments should become queue requests, evidence attachments, or diagnostics-only artifacts.
- `validation-agent` can prepare checks early but final execution waits until integration.

## Stop Conditions

- Stop if a control requires exposing raw ids, CSS variables, source file paths, adapter names, or anatomy ids in default UI.
- Stop if a preview operation would directly mutate source instead of producing an approval-gated candidate.
- Stop if two lanes need incompatible changes to `DesignPropertyValue`, `PreviewOperation`, or `PreviewSelectionTarget`.
- Stop if live design comments would be treated as executable instructions instead of external review data.
- Stop if comment overlay anchors require mutating `apps/web/react` or `agent-runtime-observer` source outside an approved adapter/preview-host packet.

## Validation Commands

- `npm --prefix tools/design-editor run typecheck`
- `npm --prefix tools/design-editor run build`
- `npm --prefix tools/design-editor run smoke:shell`
- `npm --prefix tools/design-editor run smoke:figma-settings-controls`
- `npm --prefix tools/design-editor run smoke:preview-host`
- `npm --prefix tools/design-editor run smoke:post-apply-validation-bridge`
- `npm --prefix tools/design-editor run smoke:source-apply-work-execution`
- `npm --prefix tools/design-editor run smoke:structural-proposal-review`
- `.collab.artifact/tools/design-editor/skill/functional-design-editor-ui/scripts/check_design_editor_label_leaks.py tools/design-editor/src`
- `npm --prefix tools/agent-runtime-observer run typecheck`
- `node apps/web/live-design-sync/check-routes.mjs` when live-sync files change
- `npm --prefix apps/web/live-design-sync run build` when live-sync runtime behavior changes

## Current Verified Baseline

The current workspace has been checked against the architecture and
parallelization plan. These commands passed on 2026-07-12:

| Command | Result | Dispatch Implication |
|---|---|---|
| `npm --prefix apps/web/live-design-sync run check:routes` | pass | `live-sync-reviewer` can continue without route drift repair. |
| `npm --prefix apps/web/live-design-sync run typecheck` | pass | Live-sync comment bridge and preview-local type declarations are not blocking. |
| `npm --prefix apps/web/live-design-sync run build` | pass | The zero-touch preview package can be validated in future bridge packets. |
| `npm --prefix tools/design-editor run test` | pass | Queue/comment draft, selection, source, and settings helpers have a passing unit baseline. |
| `npm --prefix tools/design-editor run typecheck` | pass | The tool UI contract is currently type-safe. |
| `npm --prefix tools/design-editor run build` | pass | The standalone editor can be rebuilt before the next implementation packet. |

This baseline means the next packet should not reopen broad setup work. It
should choose one bounded continuation packet and keep schema, protocol,
approval, and source-apply gates serialized.

## Next Continuation Packets

| Packet | Pattern | Owner | Goal | Output |
|---|---|---|---|---|
| `figma-settings.live-sync-feedback-audit` | `fan_out_fan_in` reviewer | `live-sync-reviewer` | Decide whether canvas comments become design-editor queue requests, evidence attachments, or diagnostics-only notes. | `live-sync-feedback-bridge-audit.md` |
| `figma-settings.source-candidate-persistence` | `pipeline` with validator | `mcp-source-reviewer` | Verify token references and structural proposals persist through MCP export, work packets, merge proposals, and source-apply-work packet promotion without source writes. | `source-candidate-token-merge-smoke.json` and updated source-candidate validation evidence |
| `figma-settings.source-apply-work-execution` | `generator_validator` | `mcp-source-reviewer` | Verify coordinator-approved source apply work can perform bounded multi-packet CSS variable writes, preserve tokenPath provenance, and perform the matching revert while restoring app source. | `source-apply-work-execution-smoke.json` |
| `figma-settings.post-apply-validation-bridge` | `generator_validator` | `validation-agent` + `mcp-source-reviewer` | Connect source apply execution proof to existing post-apply visual audit and score movement proof without claiming the temporary revert smoke is a live visual audit. | `post-apply-validation-bridge-smoke.json` |
| `figma-settings.current-source-apply-approval-decision` | `generator_validator` | `design-editor-coordinator` + `mcp-source-reviewer` | Convert current-run source apply work packets, dry-run evidence, post-apply readiness, and completion audit state into manual coordinator approval choices without mutating approval state or writing source files. | `current-source-apply-approval-decision-packet.json`, `source-approval-update-proposal.json`, and dry-run `source-approval-update-apply-report.json` |
| `figma-settings.structural-proposal-review` | `generator_validator` | `mcp-source-reviewer` | Export blocked structural proposals as review-only artifacts without source operations or source writes. | `structural-proposal-review-smoke.json` |
| `figma-settings.queue-intake-bridge` | conditional pipeline | `queue-prompt-agent` + `live-sync-agent` | Only after audit, map selected comment anchors to prompt queue intake without exposing sink internals in the UI. | queue intake packet or explicit defer |
| `figma-settings.live-feedback-queue-draft-bridge` | `fan_out_fan_in` discovery, then `pipeline` | `live-sync-reviewer` + `queue-prompt-reviewer` + `selection-anatomy-reviewer` | Connect canvas comments to sanitized design-editor prompt drafts with explicit user submission. | bridge contract, prompt draft UI packet, validation evidence, or explicit defer |
| `figma-settings.source-structure-packet` | `generator_validator` | `source-structure-agent` + `mcp-source-reviewer` | Combine structural proposal review and source anchor map evidence into a coordinator-facing packet that names the required mapping decision while exposing zero source operations. | `source-structure-packet.json` |
| `figma-settings.source-structure-decision-packet` | `generator_validator` | `source-structure-agent` + `design-editor-coordinator` | Convert the source-structure packet into manual approve/defer/reject coordinator decisions while keeping approval limited to future operation planning. | `source-structure-decision-packet.json` |
| `figma-settings.source-structure-operation-plan` | `generator_validator` | `source-structure-agent` + `validation-agent` | Convert an approved mapping decision into draft React/source operation intent with required revert planning, dynamic-data preservation, and no source writes. | `source-structure-operation-plan.json` |
| `figma-settings.source-structure-validation` | `generator_validator` | `validation-agent` | Validate the map, packet, decision packet, and operation plan as one internally consistent source-safe workflow. | `source-structure-artifacts-schema-validation-report.json` |
| `figma-settings.validation-fan-in` | `generator_validator` | `validation-agent` | Re-run typecheck, unit, build, smoke, schema, and label-leak checks for the accepted slice. | validation command log and updated run evidence |

## Live Feedback Queue Draft Bridge Dispatch

Use this dispatch when the next slice involves `apps/web/live-design-sync`
comments, design-editor prompt drafts, queue intake, or batch planner feedback
provenance. This is a reusable operating shape for the existing queue-intake
bridge evidence and any follow-up improvements.

### Architecture

| Field | Value |
|---|---|
| `selectedPattern` | `fan_out_fan_in` for discovery; coordinator-owned `pipeline` for the bridge contract; `generator_validator` for validation. |
| `nestedPattern` | `expert_pool` across live-sync, queue prompt, selection anatomy, MCP/source, and validation surfaces. |
| `parallelismLimit` | 5 read-only reviewers; 3 implementation lanes after bridge contract freeze; 1 for queue schema, MCP schema, source-approval, preview protocol, and automatic batching gates. |
| `aggregationRule` | Evidence packets are merged by `design-editor-coordinator` into one bridge contract. Conflicts are serialized, not voted on. |
| `runtimeBehaviorBoundary` | Comment evidence and prompt drafts only. No automatic source candidates, source writes, automatic batching, MCP writes, or runtime A2A. |

### Parallel Evidence Review

| Reviewer | Scope | Required Finding |
|---|---|---|
| `live-sync-reviewer` | `apps/web/live-design-sync/src/comment-overlay/install-comment-overlay.ts`, `comment-sink`, build/sync docs. | Whether comments provide stable anchors, route/view evidence, and safe external-input semantics. |
| `queue-prompt-reviewer` | Design editor queue/request UI and prompt composer surfaces. | How a comment should appear as a selected prompt draft without exposing sink internals. |
| `selection-anatomy-reviewer` | Editable anatomy, `data-component`, `data-slot`, `data-state`, and fallback selectors. | Which anchors can map to public component/slot/state targets and which require fallback review. |
| `mcp-source-reviewer` | MCP adapter and source-candidate/export contracts. | Whether comment provenance can be exported as metadata without schema/source-apply changes. |
| `validation-reviewer` | live-sync checks, design-editor tests, label-leak checks, run artifacts. | Validation commands and artifact assertions tied to changed behavior. |

### Bridge Contract Freeze

Implementation may start only after the coordinator records:

- comment text sanitizer and maximum retained context;
- anchor priority order: `data-component`, `data-slot`, `data-state`, CSS
  module hint, fallback CSS selector;
- public prompt draft title/body and selected-component summary;
- hidden provenance fields;
- explicit user action required before queue submission;
- batch planner display semantics for comment-originated requests;
- blocked behaviors: auto-submit, auto-batch, source-candidate creation,
  source apply, MCP write, runtime A2A, or executing comment text.

### Parallel Implementation After Freeze

| Lane | Allowed Scope | Work | Stop Condition |
|---|---|---|---|
| `live-sync-read-model-agent` | live-sync comment read/sanitize helpers or generated artifact readers. | Normalize open comments into safe prompt draft input. | Stop if the lane needs target app source mutation or executes comment text. |
| `queue-ui-agent` | design-editor queue panel, prompt draft cards, selected target summary. | Show selected draft, component context, and explicit submit action. | Stop if queue payload schema or batching semantics must change. |
| `validation-agent` | tests, smoke scripts, label-leak and route/build checks. | Prove draft behavior and no internal metadata leakage. | Stop if no changed behavior can be named. |

Shared queue payloads, MCP schemas, source-candidate contracts, approval
artifacts, preview message contracts, and automatic batching remain serial
gates owned by the coordinator.

### Validation Commands

```text
npm --prefix apps/web/live-design-sync run check:routes
npm --prefix apps/web/live-design-sync run typecheck
npm --prefix apps/web/live-design-sync run build
npm --prefix tools/design-editor run test
npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run build
npm --prefix tools/design-editor run audit:design-settings-label-leaks -- 2026-07-11-figma-settings-evidence-discovery
```

## Implementation Slice Result

Completed in this run:

- Added a reusable paired numeric settings control for two-axis Figma-style editing.
- Added a `pair` design property value and renderer support.
- Added Module Priority `Size` W/H control with live preview operations for width and max height.
- Added a default-visible Module Priority `Lock ratio` control and proportional W/H update logic for Figma-like aspect-ratio resizing.
- Normalized camelCase inline style preview properties in the observer preview host so `maxHeight` operations apply as CSS `max-height` in live preview.
- Added Module Priority `Position` X/Y control using composable CSS transform variables.
- Added Module Priority `Layer order` control with preview-only front/back stacking attributes.
- Added a reusable gradient settings control with angle and two editable stops.
- Added a dedicated `SettingsAutoLayoutStack` control so Module Priority Auto Layout renders as one public card for row height, cell padding, and alignment editing.
- Added Custom preset conflict handling so manual Module Priority Auto Layout edits switch density, spacing-token, and text-align presets to Custom instead of letting later whole-panel preview requests revert row height, padding, or alignment.
- Promoted Module Priority alignment to preview-only and connected `data-layout-align` to observer table cell alignment/text alignment variables.
- Promoted selected-row fill from a preset selector to a live gradient editor.
- Expanded the gradient editor to support adding and removing stops up to five total stops.
- Added Module Priority rotation preview for bounded panel rotation checks.
- Added a dedicated `SettingsPositionSizeStack` control so Module Priority Position & Size renders as one public card for X/Y, W/H, bounds, rotation, lock ratio, and layer order editing.
- Connected Module Priority offset and rotation CSS variables to the observer panel transform so Position & Size coordinate edits visibly affect preview rendering.
- Added selected-row stroke weight/style variables and a stroke-side preview control.
- Added selected-row dash/gap controls with CSS border-style fallback.
- Added dedicated Stroke side and Dash / gap controls so Module Priority selected-row stroke editing uses compact visual controls instead of generic registry labels.
- Added a dedicated `SettingsStrokeStack` control so Module Priority Stroke renders as one public layer card for color, weight, style, side, position, join, cap, and dash/gap editing instead of disconnected generic rows.
- Connected stroke-side and dash/gap preview to observer row border mapping, including left, row, and all-side selection with a CSS-compatible dashed style fallback.
- Upgraded dash/gap preview from border-style-only fallback to a `data-stroke-pattern="custom"` repeating-gradient overlay on the selected layer/row.
- Added Stroke position, Join, and Cap controls for Module Priority, mapped to preview attributes and overlay variables for outside offset, miter/round/bevel corner treatment, and cap rounding.
- Added vector-stroke source guardrails so stroke position/join/cap preview attributes remain blocked until a coordinator-approved source mapping exists.
- Added a dedicated Component Properties variant control for component-level properties instead of rendering variant properties as generic selects.
- Added Module Priority Component Properties for density, tone, rank visibility, and selected-row emphasis.
- Serialized density as a compound variant preview operation so it applies both a public `data-density` attribute and concrete row rhythm/type-scale CSS variables.
- Connected Module Priority component property attributes to observer preview CSS so density, tone, hidden rank, and selected-row emphasis visibly affect the rendered table.
- Added component-prop source-candidate semantics for Module Priority component property attributes.
- Added `component-property-source-mapping-required` guardrails so component property previews remain blocked until coordinator-approved component contract mapping exists.
- Updated the property adapter capability matrix so component properties are recorded as `blocked-component-prop-candidate` instead of generic blocked attribute work.
- Added `interaction-state-source-mapping-required` guardrails so state preview attributes remain blocked as interaction-state candidates instead of generic blocked attribute work.
- Added a first design token registry for surface color tokens.
- Enabled the `Variables & Styles` section through a visible surface token picker.
- Connected token picker preview to a resolved CSS variable instead of exposing adapter metadata.
- Extended token registry coverage to typography size, effect shadow, and layout spacing tokens.
- Added visible Type, Effect, and Spacing token pickers for the module priority table.
- Added a dedicated `SettingsVariablesStylesStack` control so Module Priority Variables & Styles renders as one public token card for Surface, Type, Effect, and Spacing choices instead of disconnected token picker rows.
- Added a dedicated `SettingsStatePreviewStack` control so Module Priority State preview renders as one public state card for Default, Hover, Active, Selected, and Disabled choices instead of a generic segmented row.
- Added Module Priority typography controls for letter spacing, text decoration, and truncation/wrap behavior.
- Added Module Priority typography controls for font family and vertical alignment using existing font tokens and grid alignment variables.
- Added Module Priority paragraph spacing control, mapped to identity-cell and empty-state text gaps.
- Added a dedicated `SettingsTypographyStack` control so Module Priority Typography renders as one public text-style card for font, weight, type scale, spacing, alignment, case, decoration, and truncation editing.
- Added a dedicated `SettingsFillStack` control so Module Priority Fill renders as one public Fill layer card for selected-row gradient stops, angle, opacity, and visibility.
- Added a preview-only `data-fill-visible` attribute and observer CSS mapping so selected-row fill can be hidden without disabling stroke or exposing source internals.
- Updated fill visibility preview semantics so `data-fill-visible="false"` remains an enabled value attribute, matching the observer CSS contract instead of removing the attribute.
- Expanded Module Priority Effects beyond shadow with opacity, blend mode, and background blur controls.
- Connected Module Priority panel surface, shadow, opacity, blend-mode, and backdrop-blur CSS variables to observer preview rendering so Effects controls visibly affect the table panel.
- Added a dedicated `SettingsEffectStack` control so Module Priority Effects render as one public Layer effects card for drop shadow tuple, opacity, blend mode, and background blur editing instead of disconnected generic settings rows.
- Stabilized Design settings state accumulation so rapid sequential control changes are preserved in the next preview request.
- Restored module priority CSS variable consumers so token preview changes affect the rendered table and panel.
- Added approval-gated source binding metadata to preview operations.
- Preserved token reference `tokenPath` through source candidates, source candidate plans, MCP source work packets, merge proposals, and dry-run reports.
- Kept token reference candidates as source-approval-required planning artifacts instead of direct source writes.
- Added Runtime Risk Overview Design settings coverage for the currently rendered preview component.
- Added runtime overview controls for height, gap, padding, metric value size, surface, stroke, corner radius, shadow, opacity, blend mode, background blur, and surface/effect tokens.
- Connected runtime overview CSS variables to the observer stylesheet so live preview changes affect the rendered application.
- Strengthened preview-host smoke to verify a selected runtime overview target exposes real Design settings controls.
- Added Selected Module Detail Design settings coverage for panel height, tab/content rhythm, title/fact typography, panel surface, stroke, radius, shadow, and surface/spacing tokens.
- Added Evidence Timeline Design settings coverage for panel height, row height, row padding, source column width, summary typography, row surface, list stroke/radius, marker size, and typography/effect tokens.
- Connected selected-detail and evidence-timeline CSS variables to the observer stylesheet so live preview changes affect the rendered investigation panels.
- Strengthened preview-host smoke to verify selected detail and evidence timeline selections expose real Design settings controls.
- Added Runtime Static Correlation Design settings coverage for panel/chart sizing, panel rhythm, insight padding, tooltip typography, panel surface, grid opacity, radius, point scale, shadow, and surface/typography tokens.
- Added System Status Strip Design settings coverage for strip height, item width, item padding, alert chip gap, value typography, surface, divider stroke, radius, progress height, shadow, and surface/spacing tokens.
- Connected correlation and status-strip CSS variables to the observer stylesheet so live preview changes affect chart and telemetry status components.
- Strengthened preview-host smoke to verify runtime/static correlation and system status strip selections expose real Design settings controls.
- Added source candidate guardrail metadata for every preview-to-source candidate.
- Added `guardrailLevel`, `guardrailChecks`, and `sourceRisk` to candidate export and candidate plan artifacts.
- Strengthened source candidate validators so approval-required candidates must include `source-approval-required` and blocked candidates must declare high source risk.
- Carried candidate guardrail checks into source candidate work packet validation gates without enabling source writes.
- Added source candidate unit coverage for token-reference candidates and structural proposal candidates.
- Added source candidate unit coverage for preview-only module layer order so it stays blocked as a structural review candidate.
- Strengthened token-reference validation so source candidates and candidate plan operations must preserve non-empty `tokenPath`, use `sourceAdapter=token-reference`, and carry `token-reference-preserved`.
- Strengthened structural review validation so structural candidates and plan operations remain blocked until coordinator source mapping approval exists.
- Grouped mapped MCP source-candidate work packets by node, mapping bucket, and source adapter so token-reference operations cannot be silently merged into generic CSS-variable packets.
- Strengthened work packet, merge proposal, and merge apply report validation so packets containing tokenPath operations must retain `sourceAdapter=token-reference`.
- Updated the app-local source-candidate merge writer so coordinator-approved token-reference operations copy `tokenPath` into `source-apply-work-packets.json`.
- Updated source-apply-work reporting so token-reference operations carry `tokenPath` into source apply dry-run/apply/revert reports.
- Updated `source-apply-work-report.schema.json` to allow `tokenPath` on operation reports.
- Updated `design-queue-snapshot.schema.json` to accept current run assertions for MCP queue writes, source apply gating, and gateway prompt queue reset.
- Added `smoke:source-candidate-token-merge`, which creates a temporary copied run, applies a synthetic coordinator-approved token merge, verifies `tokenPath` survives into `source-apply-work-packets.json`, verifies source-apply-work apply/revert dry-run reports preserve `tokenPath`, verifies structural excluded packets stay excluded, and verifies application source files are unchanged.
- Added `smoke:source-apply-work-execution`, which creates a temporary explicitly approved run, performs real bounded CSS variable source apply across two packets, preserves tokenPath provenance for a token-reference operation, performs the matching source revert, verifies application source returns to the original content, and removes the temporary run.
- Added `smoke:post-apply-validation-bridge`, which connects source execution proof to existing pilot visual audit and score-delta proof while keeping temporary source execution and visual score evidence distinct.
- Strengthened `smoke:post-apply-validation-bridge` so it also verifies current Design settings smoke, hidden implementation metadata, typography capability completion for this run, component-property source gating, and the source apply boundary from the property adapter matrix.
- Added current-run source apply approval decision export. It produces `current-source-apply-approval-decision-packet.json`, a non-mutating `source-approval-update-proposal.json` for the selected decision, and a dry-run `source-approval-update-apply-report.json` while leaving `source-apply-approval.json` pending.
- Added `smoke:structural-proposal-review`, which exports a blocked structural proposal as a review-only artifact, verifies it exposes no source operations, and verifies application source files are unchanged.
- Added a read-only source structure map model and `smoke:source-structure-map`, which checks structural proposal selector anchors against React source text, exports `source-structure-map.json`, exposes no source operations, keeps source apply disabled, and verifies application source is unchanged.
- Added a coordinator-facing source structure packet model and `smoke:source-structure-packet`, which combines proposal review and anchor-map evidence, names the required coordinator source mapping decision, blocks write/source-apply-work/auto-approval actions, exposes no source operations, and verifies application source is unchanged.
- Added a source structure decision packet model and `smoke:source-structure-decision-packet`, which exposes approve/defer/reject choices, allows approval only as a manual operation-planning handoff, and verifies the decision packet writes no source, mutates no source-apply work, and creates no source operations.
- Added a source structure operation plan model and `smoke:source-structure-operation-plan`, which drafts a React/source structural operation with source anchors, implementation steps, dynamic-data preservation, and required revert planning while source apply and source-apply-work mutation remain blocked.
- Added `validate:source-structure-artifacts`, which validates source-structure map, packet, decision packet, and operation plan cross-references plus source-safety assertions in one report.
- Expanded editable anatomy graphs beyond the module table to runtime risk overview, selected module detail, evidence timeline, runtime/static correlation, and system status strip.
- Added internal element targets for common cells, text nodes, chart containers, state markers, icons, toolbars, status chips, and insight cards.
- Strengthened preview-host smoke to verify non-root element selections can resolve to user-facing target kinds such as `Cell`, `Container`, and `Text`.
- Expanded preview selection target kinds to align with editor selection kinds.
- Hid source-mapping-required implementation state from default Design settings.
- Added public source-candidate labels for new module table variables.
- Added a public source-candidate label for module table layer order.
- Added `smoke:figma-settings-controls`, which verifies dedicated Radius and TokenPicker controls render for a real preview target selection while hiding token/source/CSS internals.
- Strengthened `smoke:figma-settings-controls` to verify the dedicated Module Priority Stroke stack renders, hides implementation metadata, exposes public color/weight/style/side/position/join/cap/dash-gap controls, applies selected side, outside position, miter join, round cap, custom pattern, dash/gap variables, and renders a repeating-gradient overlay in the observer iframe.
- Strengthened `smoke:figma-settings-controls` to verify Component Properties render as dedicated variant/toggle controls, hide registry/data-attribute internals, and apply density, tone, rank visibility, and selected-row emphasis to the observer iframe.
- Strengthened `smoke:figma-settings-controls` to verify the dedicated Module Priority Position & Size stack renders, hides raw position ids/CSS variables, and applies width, proportional max height, X/Y offset, rotation, lock ratio, and layer order into the observer iframe.
- Strengthened `smoke:figma-settings-controls` to verify the dedicated Module Priority Auto Layout stack renders, hides raw auto-layout ids/CSS variables, and applies row height, averaged cell padding, and alignment into the observer iframe.
- Added unit coverage that proves manual Auto Layout edits preserve custom row height, padding, and alignment when density/token/text-align presets are present in the same whole-panel preview request.
- Strengthened `smoke:figma-settings-controls` to verify the dedicated Module Priority Typography stack renders, hides raw typography ids/CSS variables, and applies font family, weight, line height, paragraph spacing, letter spacing, decoration, and truncation into the observer iframe.
- Strengthened `smoke:figma-settings-controls` to verify the dedicated Module Priority Effects stack renders, hides raw effect ids/CSS variables, and applies drop shadow blur, opacity, blend mode, and background blur into the observer iframe.
- Strengthened `smoke:figma-settings-controls` to verify the dedicated Module Priority Fill stack renders, hides raw fill ids/CSS variables, and applies fill opacity plus preview-only fill visibility into the observer iframe.
- Strengthened fill visibility coverage so the smoke verifies the explicit `data-fill-visible="false"` preview attribute and fill opacity variable rather than relying on parent/row computed opacity.
- Strengthened `smoke:figma-settings-controls` to verify the dedicated Module Priority Variables & Styles stack renders public Surface, Type, Effect, and Spacing token controls while hiding token ids, token paths, source adapter details, and CSS variable metadata.
- Strengthened `smoke:figma-settings-controls` to verify the dedicated Module Priority State preview stack renders public state choices, hides raw state ids/data attributes, and applies the Active preview state to row and panel stroke previews in the observer iframe.
- Strengthened `smoke:figma-settings-controls` to export Phase 8 screenshot evidence for default, text selection, component selection, state preview, variant preview, and final dedicated-controls states.
- Added unit coverage that proves Module Priority state preview source candidates use `sourceAdapter=interaction-state`, remain blocked, and include `interaction-state-source-mapping-required`.
- Stabilized the design-editor MCP bridge by defaulting the tool UI to `agent-runtime-observer` and resetting the MCP build promise after each build attempt.
- Strengthened preview-host smoke to verify dedicated radius/token controls and the AI variant generation/preview path together.
- Classified Module Priority position offset and rotation variables as `responsive-layout-review` source candidates instead of low-risk safe CSS-variable candidates, with unit coverage for offset and rotation source planning.
- Added the first `queue-intake-bridge` implementation: a read-only live-sync comment endpoint, sanitized prompt draft model, Request Queue draft cards, and explicit user-controlled copy into the existing AI design request path without automatic queue mutation.
- Connected queue provenance into the Batch Planner read surface so queued request notes and public component targets can be reviewed before grouped execution, and so `designEditor.planBatch` records whether selected requests include live-sync evidence.
- Strengthened live-sync comment anchors and matching: the overlay now captures stable `data-component`, `data-slot`, and `data-state` selector parts when available, and Request Queue matching uses those selector anchors internally for selected component/element matching without exposing selectors in prompt text or cards.
- Added unit coverage for Module Priority richer Effects controls so opacity serializes as a normalized CSS value, blend mode and background blur generate preview operations, and source candidates remain approval-gated CSS-variable work.

Validation completed:

- `npm --prefix tools/design-editor run typecheck`
- `npm --prefix tools/design-editor run test`
- `npm --prefix tools/agent-runtime-observer run typecheck`
- `npm --prefix artifacts/mcp/collab-agent-mcp run build`
- `npm --prefix tools/design-editor run build`
- `npm --prefix tools/design-editor run smoke:shell -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/design-editor run smoke:figma-settings-controls -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/design-editor run smoke:figma-settings-controls -- 2026-07-11-figma-settings-evidence-discovery http://127.0.0.1:5180/`
- `npm --prefix tools/design-editor run smoke:preview-host -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/design-editor run validate:source-candidates -- 2026-07-09-module-priority-preview-scaffold`
- `npm --prefix tools/design-editor run validate:source-candidate-plan -- 2026-07-09-module-priority-preview-scaffold`
- `npm --prefix tools/design-editor run validate:source-candidate-work-packets -- 2026-07-09-module-priority-preview-scaffold`
- `npm --prefix tools/design-editor run validate:source-candidate-merge-proposal -- 2026-07-09-module-priority-preview-scaffold`
- `npm --prefix tools/design-editor run validate:source-candidate-merge-apply-report -- 2026-07-09-module-priority-preview-scaffold`
- `npm --prefix artifacts/mcp/collab-agent-mcp run build`
- `npm --prefix tools/design-editor run smoke:post-apply-validation-bridge`
- `npm --prefix tools/agent-runtime-observer run design-editor:export-current-source-apply-approval-decision -- 2026-07-11-figma-settings-evidence-discovery --decision approve-apply --with-proposal`
- `npm --prefix tools/agent-runtime-observer run design-editor:apply-source-approval-proposal -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/design-editor run smoke:source-candidate-token-merge`
- `npm --prefix tools/design-editor run smoke:source-apply-work-execution`
- `npm --prefix tools/design-editor run smoke:structural-proposal-review`
- `npm --prefix tools/design-editor run smoke:source-structure-map`
- `npm --prefix tools/design-editor run smoke:source-structure-packet`
- `npm --prefix tools/design-editor run smoke:source-structure-decision-packet`
- `npm --prefix tools/design-editor run smoke:source-structure-operation-plan`
- `npm --prefix tools/design-editor run validate:source-structure-artifacts`
- `npm --prefix tools/design-editor run test` includes live-sync comment draft sanitization coverage
- `npm --prefix tools/design-editor run build` verifies the live-sync comment bridge middleware and UI compile together
- `npm --prefix apps/web/live-design-sync run build` verifies stable comment-anchor capture compiles with the preview sync app
- `npm --prefix apps/web/live-design-sync run check:routes` verifies route drift after touching the live-sync package
- JSON parse check for `source-apply-work-report.schema.json`
- `npm --prefix tools/agent-runtime-observer run design-editor:validate-artifact-schemas`
- `.collab.artifact/tools/design-editor/skill/functional-design-editor-ui/scripts/check_design_editor_label_leaks.py tools/design-editor/src`

Remaining high-value lanes:

- Source-safe promotion for vector-only stroke semantics remains future work; position/join/cap now have preview controls and blocked guardrails.
- Coordinator-approved position transform source mapping remains future work; offset and rotation now have responsive-layout-review guardrails.
- Live-sync comment auto-batching and coordinate-only comment reconciliation remain future work; stable selector-based component/slot matching now exists and still requires explicit user submission through the existing queue path.
- Live visual/runtime post-apply validation directly after a non-reverted approved source apply remains separate from the bridge smoke.
- Coordinator-approved structural source mapping remains blocked until a future source-structure packet accepts concrete React/source operations; blocked proposals can now be handed off as review-only structural proposal artifacts with read-only source anchor evidence.
