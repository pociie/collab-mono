# Design Planning Index

This directory is the source-managed planning space for frontend design loops and the live design editor workflow.

Use this README as the first navigation document when working on:

- frontend design loop extraction;
- editable design model contracts;
- live preview and source apply planning;
- pilot integration for `tools/agent-runtime-observer/`;
- generated design-editor run outputs under `resources/artifacts/design-editor/`.

Runtime run outputs should not be stored in this directory. Generated edit queues, preview patches, validation reports, score deltas, and completion reports belong under `resources/artifacts/design-editor/`.

## Quick Navigation

Use this section as the shortest path into the design editor loop.

| Need | Open First | Then Check |
|---|---|---|
| Understand the full frontend design editor workflow | [frontend-design-loop-editor-development-plan.md](frontend-design-loop-editor-development-plan.md) | [design-loop-responsibility-extension-reference.md](design-loop-responsibility-extension-reference.md) |
| Split the design editor UI into `tools/design-editor` and use MCP to edit observer previews | [tools-design-editor-mcp-integration-plan.md](tools-design-editor-mcp-integration-plan.md) | [pilots/agent-runtime-observer/README.md](pilots/agent-runtime-observer/README.md) and `resources/plan/observer/design-editor-patch-loop/` |
| Turn the editor into an interactive design-control surface | [design-editor-interactive-controls-enhancement-plan.md](design-editor-interactive-controls-enhancement-plan.md) | [tools-design-editor-mcp-integration-plan.md](tools-design-editor-mcp-integration-plan.md) and [editor-model/agent-runtime-observer-editable-map.md](editor-model/agent-runtime-observer-editable-map.md) |
| Redesign `Design settings` around Figma-like editable properties | [design-editor-figma-settings-redesign-plan.md](design-editor-figma-settings-redesign-plan.md) | [design-editor-interactive-controls-enhancement-plan.md](design-editor-interactive-controls-enhancement-plan.md) and `tools/design-editor/src/style-model/` |
| Continue canvas-comment feedback into design-editor queue drafts | [design-editor-figma-settings-redesign-plan.md](design-editor-figma-settings-redesign-plan.md#814-live-design-sync-feedback-continuation) | `apps/web/live-design-sync/README.md` and `resources/artifacts/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/queue-intake-bridge-implementation.md` |
| Make React preset tools interface-aware instead of hardcoded to one app pairing | [preset-tool-interface-adapter-architecture-plan.md](preset-tool-interface-adapter-architecture-plan.md) | [tools-design-editor-mcp-integration-plan.md](tools-design-editor-mcp-integration-plan.md) and [pilots/agent-runtime-observer/preview-adapter-map.md](pilots/agent-runtime-observer/preview-adapter-map.md) |
| Let any app install a design preview host SDK | [design-preview-host-sdk-plan.md](design-preview-host-sdk-plan.md) | [preset-tool-interface-adapter-architecture-plan.md](preset-tool-interface-adapter-architecture-plan.md) and `apps/components/design-preview/` |
| Decide which loop should own a new capability | [design-loop-responsibility-extension-reference.md](design-loop-responsibility-extension-reference.md) | the affected source loop, parity loop, or editor model document |
| Confirm the active design source contracts | [frontend-design-source-loop/active-contract-index.md](frontend-design-source-loop/active-contract-index.md) | [frontend-design-source-loop/contracts/](frontend-design-source-loop/contracts/) and [frontend-design-source-loop/references/](frontend-design-source-loop/references/) |
| Check what was promoted from the old observer visual archive | [frontend-design-source-loop/migration-map.md](frontend-design-source-loop/migration-map.md) | `resources/artifacts/design-editor/runs/<run-id>/visual-loop-migration-audit.json` |
| Add or inspect editable model schemas | [editor-model/](editor-model/) | [editor-model/agent-runtime-observer-editable-map.md](editor-model/agent-runtime-observer-editable-map.md) |
| Work on the first pilot app | [pilots/agent-runtime-observer/README.md](pilots/agent-runtime-observer/README.md) | editability, selector, preview, source apply, and validation maps in the same directory |
| Inspect generated run state | `resources/artifacts/design-editor/run-index.json` | `resources/artifacts/design-editor/runs/<run-id>/run-manifest.json` |
| Continue after preview acceptance | `resources/artifacts/design-editor/runs/<run-id>/next-action-report.json` | source approval, source apply, guard, and validation artifacts in the same run directory |

## Document Map

| Area | Documents | Summary |
|---|---|---|
| root plan | [frontend-design-loop-editor-development-plan.md](frontend-design-loop-editor-development-plan.md) | Defines the end-to-end loop: source compression, editable model, live editor, batch planner, preview, source apply, and validation |
| tools editor split | [tools-design-editor-mcp-integration-plan.md](tools-design-editor-mcp-integration-plan.md) | Defines the target repository shape where `tools/design-editor` owns the browser editor UI, `collab-agent-mcp` owns MCP operations, and `agent-runtime-observer` exposes only a thin preview host |
| interactive controls | [design-editor-interactive-controls-enhancement-plan.md](design-editor-interactive-controls-enhancement-plan.md) | Defines the next tool UX: prompt-centered queue, granular design settings, component anatomy editing, and layout drag/resize planning |
| Figma-informed settings redesign | [design-editor-figma-settings-redesign-plan.md](design-editor-figma-settings-redesign-plan.md) | Defines the full `Design settings` refactor around selection, Figma-like property sections, property registry, settings controls, preview adapters, MCP contracts, and validation |
| live design sync feedback bridge | [design-editor-figma-settings-redesign-plan.md#814-live-design-sync-feedback-continuation](design-editor-figma-settings-redesign-plan.md#814-live-design-sync-feedback-continuation) | Defines how `apps/web/live-design-sync` canvas comments can become sanitized, user-selected queue prompt drafts while staying evidence-first and source-safe |
| preset tool interface architecture | [preset-tool-interface-adapter-architecture-plan.md](preset-tool-interface-adapter-architecture-plan.md) | Defines the hexagonal module plan for interface-aware tool discovery, readiness, compatible surfaces, and launch resolution from React preset |
| design preview host SDK | [design-preview-host-sdk-plan.md](design-preview-host-sdk-plan.md) | Defines the plan to turn `apps/components/design-preview` into an installable host SDK for apps that want to connect to design tools |
| governance reference | [design-loop-responsibility-extension-reference.md](design-loop-responsibility-extension-reference.md) | Classifies missing capability gaps and decides whether source loop, parity loop, editor tool, or coordinator owns the next change |
| compressed source loop | [frontend-design-source-loop/](frontend-design-source-loop/) | Stores compact design intent, active contracts, migration rules, source schemas, templates, and stable taxonomies |
| editor model | [editor-model/](editor-model/) | Stores schemas for design nodes, edit requests, tasks, batches, preview patches, source approval, source apply, validation, run indexes, and action reports |
| pilot integration | [pilots/agent-runtime-observer/](pilots/agent-runtime-observer/) | Maps the first app into editable components, selectors, preview adapters, source write scopes, and validation gates |
| runtime artifacts | `resources/artifacts/design-editor/` | Stores generated run evidence, active run index, comparison reports, source approval state, validation evidence, and next actions |

## Output Summary

When the plan is executed as intended, it should leave four linked output layers:

| Layer | Output Shape | Why It Matters |
|---|---|---|
| design source | active contracts, promoted component anatomy, slot taxonomy, token taxonomy, layout/state rules | Tells tools what the intended design system is without relying on mock values from a reference image |
| editor model | schemas, editable node map, queue/task/batch model, preview/source/validation contracts | Tells tools what can be inspected, edited, previewed, applied, and validated |
| pilot implementation | component metadata, preview controls, source patch adapters, validation scripts, dev-only editor UI | Proves the model can operate against a real rendered app |
| run evidence | requests, tasks, batches, preview patches, approval gates, dry-run reports, validation, score deltas, next actions | Lets another agent or tool continue the loop without reconstructing context from prose |

## Primary Plan

| Document | Role | Open When |
|---|---|---|
| [frontend-design-loop-editor-development-plan.md](frontend-design-loop-editor-development-plan.md) | Main implementation plan for the frontend design editor loop | You need the end-to-end workflow, phases, lanes, gates, and expected outputs |
| [tools-design-editor-mcp-integration-plan.md](tools-design-editor-mcp-integration-plan.md) | Tool UI split and MCP integration plan | You need to move the embedded observer editor UI into `tools/design-editor` and control the observer through MCP plus a preview host |
| [design-editor-interactive-controls-enhancement-plan.md](design-editor-interactive-controls-enhancement-plan.md) | Interactive control enhancement plan | You need to remove artifact-heavy panels from the default editor, improve queue prompts, add granular style controls, expose component anatomy, or plan layout drag/resize editing |
| [design-editor-figma-settings-redesign-plan.md](design-editor-figma-settings-redesign-plan.md) | Figma-informed `Design settings` refactor plan | You need to replace CSS-variable-only settings with a full selection-aware property model covering position, auto layout, typography, fill, stroke, radius, effects, variables/styles, and component properties |
| [design-loop-responsibility-extension-reference.md](design-loop-responsibility-extension-reference.md) | Responsibility and gap-classification reference | A new design capability is missing and you need to decide whether to update the source loop, parity loop, or editor tool |

The primary plan should be operated together with the responsibility reference. New capabilities should be classified before code or contract changes are made.

## Loop Responsibilities

| Layer | Owns | Does Not Own | Location |
|---|---|---|---|
| Design Source Loop | Design intent, component contracts, slots, token taxonomy, layout rules, interaction states | Browser comparison, runtime preview state, source patch execution | [frontend-design-source-loop/](frontend-design-source-loop/) |
| Visual Parity Remediation Loop | Capture, comparison, scorecard, subpart matrix, dispatch queue, validation synthesis | Authoritative design intent or editor UI state | `resources/artifacts/agent-loop/design/visual-parity-remediation/` |
| Design Editor Tool | Inspect, queue, decompose, batch, preview, accept/reject, source patch planning | Permanent design truth or visual audit scoring rules | Plan here; generated runs under `resources/artifacts/design-editor/` |

The decision order is:

```text
Define first.
Then measure.
Then expose for editing.
Then preview.
Then apply.
Then validate.
```

## Predicted Loop Outputs

If [frontend-design-loop-editor-development-plan.md](frontend-design-loop-editor-development-plan.md) is executed fully, the loop should produce five categories of output.

The important distinction is that this directory keeps source-managed planning and contract artifacts, while each execution run writes evidence and generated outputs under `resources/artifacts/design-editor/runs/<run-id>/`. A completed loop should leave enough artifacts for another tool or agent to answer four questions without re-reading the whole history:

1. What design intent and component contract was active?
2. What edit request was decomposed, batched, previewed, and accepted?
3. What source changes were planned or blocked by approval gates?
4. What validation evidence proves the result is acceptable?

### Output Lifecycle Overview

| Phase | Required Outputs | Optional Outputs | Managed In |
|---|---|---|---|
| source loop compression | design source loop profile, active contract index, migration map, schemas, templates, taxonomies | app-specific promoted contracts | [frontend-design-source-loop/](frontend-design-source-loop/) |
| editable model definition | editable model schema, request/task/batch schemas, preview/source/validation schemas, pilot editable map | extra adapter schemas when new capabilities are added | [editor-model/](editor-model/) |
| pilot mapping | pilot overview, component editability map, selector coverage, preview adapter map, source apply map, validation gate map | per-component extension notes | [pilots/agent-runtime-observer/](pilots/agent-runtime-observer/) |
| edit run intake | edit requests, responsibility extension log, run manifest seed | issue links, user review notes | `resources/artifacts/design-editor/runs/<run-id>/` |
| decomposition and batching | edit tasks, batches, queue/batch scaffold | conflict matrix, subagent assignment packets | `resources/artifacts/design-editor/runs/<run-id>/` |
| live preview | preview patches, preview review | screenshots, component crop references | `resources/artifacts/design-editor/runs/<run-id>/` |
| source planning and approval | source patch plan, approval packet, dry-run apply/revert reports | destructive apply report after approval | `resources/artifacts/design-editor/runs/<run-id>/` |
| validation and completion | validation result, visual audit run, score delta baseline/summary/comparison, completion report | residual-risk follow-up queue | `resources/artifacts/design-editor/runs/<run-id>/` |

### Artifact Requirement Levels

| Level | Meaning | Examples |
|---|---|---|
| Required source contract | Must exist before a design editor capability is treated as supported | component contract schema, editable model schema, pilot editability map |
| Required run evidence | Must exist before a loop run is considered reviewable | edit requests, tasks, batches, preview patches, source patch plan, validation result, run manifest |
| Required safety gate | Must exist before any destructive source apply or revert is allowed | source apply approval, source apply dry-run report, source revert dry-run report, source apply guard report |
| Required validation proof | Must exist before a run can be considered complete | visual audit run, score delta comparison, test/typecheck/build evidence in validation result |
| Optional diagnostic | Useful for debugging or future automation, but not required for every run | screenshots, crop images, per-subagent notes, residual-risk queue |

### 1. Source-Managed Design Outputs

These artifacts define the reusable design source of truth.

| Output | Expected Path | Purpose |
|---|---|---|
| compressed design source loop | [frontend-design-source-loop/](frontend-design-source-loop/) | Keeps the useful parts of the broader observer visual archive in an operational format |
| active contract index | [frontend-design-source-loop/active-contract-index.md](frontend-design-source-loop/active-contract-index.md) | Lists which contracts are authoritative for current work |
| migration map | [frontend-design-source-loop/migration-map.md](frontend-design-source-loop/migration-map.md) | Classifies old `visual-design-loop` files as active, reference, archive, or generated |
| source loop profile | [frontend-design-source-loop/design-source-loop.yaml](frontend-design-source-loop/design-source-loop.yaml) | Machine-readable loop ownership, gates, and allowed inputs |
| source schemas | [frontend-design-source-loop/contracts/](frontend-design-source-loop/contracts/) | Define compact design briefs, component design contracts, and editable model intent |
| agent runtime observer component contracts | [frontend-design-source-loop/contracts/agent-runtime-observer-option-e-component-contracts.json](frontend-design-source-loop/contracts/agent-runtime-observer-option-e-component-contracts.json) | Promotes the first six pilot components into stable anatomy, slot, layout, state, token, validation, and dynamic-data contracts |
| source templates | [frontend-design-source-loop/templates/](frontend-design-source-loop/templates/) | Standard starting points for future design briefs, component contracts, and editable maps |
| design references | [frontend-design-source-loop/references/](frontend-design-source-loop/references/) | Stable taxonomies for tokens, slots, and interaction states |

### 2. Editor Model Outputs

These artifacts describe what the design editor and automation tools can read and write.

| Output | Expected Path | Purpose |
|---|---|---|
| editable model schema | [editor-model/editable-design-model.schema.json](editor-model/editable-design-model.schema.json) | Defines components, subparts, slots, tokens, layout contracts, states, and validation hooks |
| visual loop migration audit schema | [editor-model/visual-loop-migration-audit.schema.json](editor-model/visual-loop-migration-audit.schema.json) | Defines generated evidence that every observer visual archive file is classified as active, reference, archive, or generated |
| component contract promotion audit schema | [editor-model/component-contract-promotion-audit.schema.json](editor-model/component-contract-promotion-audit.schema.json) | Defines evidence that promoted component contracts match editable nodes and preserve dynamic runtime data |
| responsibility extension report schema | [editor-model/responsibility-extension-report.schema.json](editor-model/responsibility-extension-report.schema.json) | Defines per-run gap classification, responsible loop assignment, approval gate, and dynamic-data policy evidence |
| lifecycle support report schema | [editor-model/lifecycle-support-report.schema.json](editor-model/lifecycle-support-report.schema.json) | Defines declared/selectable/measurable/editable/previewable/patchable/validatable/batchable support evidence per editable node |
| edit request schema | [editor-model/design-edit-request.schema.json](editor-model/design-edit-request.schema.json) | Defines user requests entering the queue |
| edit task schema | [editor-model/design-edit-task.schema.json](editor-model/design-edit-task.schema.json) | Defines decomposed component, slot, token, layout, adapter, or validation tasks |
| edit batch schema | [editor-model/design-edit-batch.schema.json](editor-model/design-edit-batch.schema.json) | Defines serial, parallel-safe, monitor, read-only, and blocked batches |
| dispatch integration schema | [editor-model/design-dispatch-integration.schema.json](editor-model/design-dispatch-integration.schema.json) | Defines advisory visual parity dispatch queue intake, task matching, serial override, and batch decision evidence |
| dispatch execution report schema | [editor-model/design-dispatch-execution-report.schema.json](editor-model/design-dispatch-execution-report.schema.json) | Defines dry-run or future execution stages for dispatch batches, validation scheduling, and non-mutating execution proof |
| refresh report schema | [editor-model/design-editor-refresh-report.schema.json](editor-model/design-editor-refresh-report.schema.json) | Defines artifact refresh orchestration mode, step status, duration, and failure evidence |
| next action report schema | [editor-model/next-action-report.schema.json](editor-model/next-action-report.schema.json) | Defines prioritized manual approval, source apply, and post-apply validation follow-up actions |
| post approval execution plan schema | [editor-model/post-approval-execution-plan.schema.json](editor-model/post-approval-execution-plan.schema.json) | Defines the non-mutating ordered plan for manual approval, approval metadata apply, bounded source apply, and post-apply validation |
| plan completion audit schema | [editor-model/plan-completion-audit.schema.json](editor-model/plan-completion-audit.schema.json) | Defines requirement-by-requirement evidence mapping for the plan Completion Criteria, including post-approval runbook validation and non-reverted post-apply visual evidence gates |
| live queue snapshot schema | [editor-model/design-queue-snapshot.schema.json](editor-model/design-queue-snapshot.schema.json) | Defines browser-captured queue snapshots with requests, tasks, batches, and selected-target group assertions |
| live preview review snapshot schema | [editor-model/live-preview-review-snapshot.schema.json](editor-model/live-preview-review-snapshot.schema.json) | Defines browser-captured preview review interactions, transition assertions, and dynamic-data/source-approval gate evidence |
| preview patch schema | [editor-model/preview-patch.schema.json](editor-model/preview-patch.schema.json) | Defines reversible runtime preview overrides |
| preview review report schema | [editor-model/preview-review-report.schema.json](editor-model/preview-review-report.schema.json) | Defines accepted, pending, or rejected preview decisions before source patch planning is treated as reviewable |
| source patch plan schema | [editor-model/source-patch-plan.schema.json](editor-model/source-patch-plan.schema.json) | Defines accepted preview changes that can become bounded source edits, including optional token provenance on CSS variable operations |
| source apply approval schema | [editor-model/source-apply-approval.schema.json](editor-model/source-apply-approval.schema.json) | Defines coordinator approval state before destructive source apply or revert is allowed |
| source approval readiness report schema | [editor-model/source-approval-readiness-report.schema.json](editor-model/source-approval-readiness-report.schema.json) | Defines coordinator review readiness, required evidence status, and destructive write gate assertions |
| source approval decision packet schema | [editor-model/source-approval-decision-packet.schema.json](editor-model/source-approval-decision-packet.schema.json) | Defines manual coordinator decision options without mutating approval state or writing source files |
| current source apply approval decision packet schema | [editor-model/current-source-apply-approval-decision-packet.schema.json](editor-model/current-source-apply-approval-decision-packet.schema.json) | Defines current-run pre-apply decision evidence when source apply approval must happen before non-reverted post-apply visual evidence can be captured |
| source approval update proposal schema | [editor-model/source-approval-update-proposal.schema.json](editor-model/source-approval-update-proposal.schema.json) | Defines the proposed `source-apply-approval.json` update for a selected decision without applying it |
| source approval update apply report schema | [editor-model/source-approval-update-apply-report.schema.json](editor-model/source-approval-update-apply-report.schema.json) | Defines dry-run or explicit apply evidence for an approval update proposal |
| source apply report schema | [editor-model/source-apply-report.schema.json](editor-model/source-apply-report.schema.json) | Defines dry-run or apply evidence before source changes are treated as loop output |
| source apply guard report schema | [editor-model/source-apply-guard-report.schema.json](editor-model/source-apply-guard-report.schema.json) | Defines proof that pending approval blocks destructive apply and revert command shapes |
| source apply work packet schema | [editor-model/source-apply-work-packets.schema.json](editor-model/source-apply-work-packets.schema.json) | Defines queue-promoted source apply work packets, selected target group scope, source operations, approval state, and dynamic data policy |
| source apply work report schema | [editor-model/source-apply-work-report.schema.json](editor-model/source-apply-work-report.schema.json) | Defines packet-level dry-run, apply, and revert evidence for queue-promoted source work while preserving dynamic runtime data |
| source structure map schema | [editor-model/source-structure-map.schema.json](editor-model/source-structure-map.schema.json) | Defines read-only source anchor evidence for structural proposals before any React/source operation is exposed |
| source structure packet schema | [editor-model/source-structure-packet.schema.json](editor-model/source-structure-packet.schema.json) | Defines coordinator-facing structural mapping decisions, blocked write actions, anchor confidence, and source-apply gate state |
| source structure decision packet schema | [editor-model/source-structure-decision-packet.schema.json](editor-model/source-structure-decision-packet.schema.json) | Defines approve, defer, and reject decisions for structural source mapping without mutating source or source-apply work |
| source structure operation plan schema | [editor-model/source-structure-operation-plan.schema.json](editor-model/source-structure-operation-plan.schema.json) | Defines review-only draft React/source operation intent, source anchors, implementation steps, revert requirements, and dynamic-data preservation |
| source structure work packet schema | [editor-model/source-structure-work-packets.schema.json](editor-model/source-structure-work-packets.schema.json) | Defines exact-patch-authoring work packets for reviewed structural operations while keeping destructive source apply blocked |
| source structure patch proposal schema | [editor-model/source-structure-patch-proposal.schema.json](editor-model/source-structure-patch-proposal.schema.json) | Defines exact before/after/revert source patch proposal text for structural operations without allowing source writes |
| source structure patch decision packet schema | [editor-model/source-structure-patch-decision-packet.schema.json](editor-model/source-structure-patch-decision-packet.schema.json) | Defines manual approve, defer, and reject decisions for exact structural patch text without creating source apply packets |
| source structure apply plan schema | [editor-model/source-structure-apply-plan.schema.json](editor-model/source-structure-apply-plan.schema.json) | Defines non-executable apply/revert planning with blocked command shapes and required approval evidence for structural patches |
| source structure apply guard report schema | [editor-model/source-structure-apply-guard-report.schema.json](editor-model/source-structure-apply-guard-report.schema.json) | Defines non-executing proof that blocked structural apply and revert command shapes still cannot write source without explicit approval |
| design settings label leak audit schema | [editor-model/design-settings-label-leak-audit.schema.json](editor-model/design-settings-label-leak-audit.schema.json) | Defines fan-in evidence that Design settings, shell, preview host, and post-apply bridge smokes hide implementation labels and raw ids |
| post apply visual validation readiness schema | [editor-model/post-apply-visual-validation-readiness.schema.json](editor-model/post-apply-visual-validation-readiness.schema.json) | Defines read-only readiness evidence for the remaining non-reverted source apply, visual audit, score movement, and validation-result completion gate |
| design editor overlay smoke schema | [editor-model/design-editor-overlay-smoke.schema.json](editor-model/design-editor-overlay-smoke.schema.json) | Defines browser smoke proof that selected-component overlay and inspector tabs render on the live app |
| schema validation report schema | [editor-model/schema-validation-report.schema.json](editor-model/schema-validation-report.schema.json) | Defines local JSON schema validation evidence for generated design editor artifacts and artifact-root reports, including specialized boolean safety assertions |
| validation result schema | [editor-model/validation-result.schema.json](editor-model/validation-result.schema.json) | Defines post-apply validation and score movement |
| visual audit run schema | [editor-model/visual-audit-run.schema.json](editor-model/visual-audit-run.schema.json) | Defines whether the visual audit was read from existing artifacts or executed for the current run |
| score delta baseline schema | [editor-model/score-delta-baseline.schema.json](editor-model/score-delta-baseline.schema.json) | Defines the score baseline captured before approved source apply |
| score delta summary schema | [editor-model/score-delta-summary.schema.json](editor-model/score-delta-summary.schema.json) | Defines machine-readable scorecard baseline and post-apply score movement for run artifacts |
| score delta comparison schema | [editor-model/score-delta-comparison.schema.json](editor-model/score-delta-comparison.schema.json) | Defines baseline-to-current score movement by component |
| run manifest schema | [editor-model/design-editor-run-manifest.schema.json](editor-model/design-editor-run-manifest.schema.json) | Defines exported run summary counts, node coverage, status, validation, and cross-reference checks |
| run index schema | [editor-model/design-editor-run-index.schema.json](editor-model/design-editor-run-index.schema.json) | Defines the generated artifact-root index, active run pointer, gate summary, evidence links, missing artifact checks, stale manifest checks, and multi-run comparison selection policy |
| run comparison report schema | [editor-model/design-editor-run-comparison-report.schema.json](editor-model/design-editor-run-comparison-report.schema.json) | Defines active-run to selected-run score, gate, count, preview review, live preview review, lifecycle, responsibility, and blocker comparison output |
| pilot editable map | [editor-model/agent-runtime-observer-editable-map.md](editor-model/agent-runtime-observer-editable-map.md) | Maps `agent-runtime-observer` components into editable nodes |

### 3. Pilot Integration Outputs

These artifacts track how the first target app is being made editable.

| Output | Expected Path | Purpose |
|---|---|---|
| pilot overview | [pilots/agent-runtime-observer/README.md](pilots/agent-runtime-observer/README.md) | Scope, references, component priority, and exit criteria |
| editability map | [pilots/agent-runtime-observer/component-editability-map.md](pilots/agent-runtime-observer/component-editability-map.md) | Tracks inspectable, editable, previewable, source-apply, and validation status per component |
| selector coverage | [pilots/agent-runtime-observer/selector-coverage.md](pilots/agent-runtime-observer/selector-coverage.md) | Confirms stable `data-component` and `data-slot` coverage |
| preview adapter map | [pilots/agent-runtime-observer/preview-adapter-map.md](pilots/agent-runtime-observer/preview-adapter-map.md) | Maps editable properties to runtime preview mechanisms |
| source apply map | [pilots/agent-runtime-observer/source-apply-map.md](pilots/agent-runtime-observer/source-apply-map.md) | Maps accepted preview changes to bounded source write scopes |
| validation gate map | [pilots/agent-runtime-observer/validation-gate-map.md](pilots/agent-runtime-observer/validation-gate-map.md) | Maps components to typecheck, audit, scorecard, and run-report checks |

### 4. Runtime Run Outputs

These artifacts are generated per loop run and should be written outside this source plan directory.

Expected path:

```text
resources/artifacts/design-editor/runs/<run-id>/
```

| Output | Purpose |
|---|---|
| `../run-index.json` | Artifact-root index that points tools to active runs, run manifests, major gate states, and evidence categories |
| `../run-comparison-report.json` | Artifact-root machine-readable report that executes run comparison policy or records why comparison is blocked |
| `../run-comparison-report.md` | Human-readable run comparison or blocker report |
| `refresh-report.json` | Machine-readable report for the latest artifact refresh orchestration command |
| `refresh-report.md` | Human-readable refresh orchestration summary and step status |
| `next-action-report.json` | Machine-readable prioritized next-action queue for approval, source apply, and post-apply validation |
| `next-action-report.md` | Human-readable next-action summary and evidence list |
| `post-approval-execution-plan.json` | Machine-readable ordered execution plan for approval decision, approval metadata apply, bounded source apply, and post-apply validation |
| `post-approval-execution-plan.md` | Human-readable post-approval runbook with required evidence, commands, and blocked destructive commands |
| `post-approval-execution-plan-validation-report.json` | Machine-readable semantic validation report proving the post-approval runbook is scoped to the active run, ordered correctly, non-mutating before approval, and still blocking destructive source apply; consumed by post-apply readiness |
| `post-approval-execution-plan-validation-report.md` | Human-readable post-approval runbook semantic validation summary |
| `plan-completion-audit.json` | Machine-readable Completion Criteria audit with achieved, pending, and blocked statuses |
| `plan-completion-audit.md` | Human-readable completion audit and remaining work summary |
| `edit-requests.json` | Raw and normalized user design edit requests |
| `run-manifest.json` | Exported run summary and cross-reference proof for requests, tasks, batches, previews, and validation |
| `editable-design-model.json` | Generated schema-shaped export of app editable nodes enriched with promoted component contract anatomy and slots |
| `editable-design-model.md` | Human-readable editable node/property/subpart/slot coverage |
| `visual-loop-migration-audit.json` | Generated full-file classification evidence for the observer visual archive |
| `visual-loop-migration-audit.md` | Human-readable migration audit summary with active entries and reference normalization candidates |
| `component-contract-promotion-audit.json` | Evidence that promoted pilot component contracts match editable nodes and dynamic-data policy |
| `component-contract-promotion-audit.md` | Human-readable component contract promotion coverage |
| `responsibility-extension-report.json` | Machine-readable gap classification and loop responsibility assignment for current run requests |
| `responsibility-extension-log.md` | Human-readable responsibility extension log using the required change record format |
| `lifecycle-support-report.json` | Machine-readable lifecycle support state coverage per editable node |
| `lifecycle-support-report.md` | Human-readable lifecycle support state matrix |
| `edit-tasks.json` | Decomposed component, slot, token, layout, adapter, or validation tasks |
| `batches.json` | Serial and parallel-safe task grouping from the batch planner |
| `design-dispatch-integration.json` | Advisory visual parity dispatch queue intake mapped to editor tasks and effective batch decisions |
| `design-dispatch-integration.md` | Human-readable dispatch integration summary for task matching and serial override decisions |
| `design-dispatch-execution-report.json` | Dry-run execution stages for dispatch batches with validation scheduling and source-mutation guard evidence |
| `design-dispatch-execution-report.md` | Human-readable dispatch execution stage summary |
| `live-queue-snapshot.json` | Browser-captured request/task/batch snapshot after live editor interactions, including selected overlay target group assertions |
| `live-preview-review-snapshot.json` | Browser-captured accepted/pending/rejected preview review transition snapshot |
| `queue-batch-scaffold.md` | Human-readable queue and batch planner scaffold summary when the runtime tool layer changes |
| `preview-patches.json` | Reversible preview overrides for the running app |
| `preview-review-report.json` | Machine-readable preview accept/pending/reject decisions, source-plan linkage, approval gate state, and dynamic-data policy |
| `preview-review.md` | User review notes for accepted, rejected, or revised previews |
| `source-patch-plan.json` | Machine-readable accepted preview to bounded source patch plan |
| `source-patch-plan.md` | Planned source edits after preview acceptance |
| `source-apply-approval.json` | Coordinator approval packet that keeps destructive apply/revert blocked until reviewed artifacts are approved |
| `source-approval-readiness-report.json` | Machine-readable approval review readiness evidence, including required artifacts, current approval status, and destructive write gate state |
| `source-approval-readiness-report.md` | Human-readable coordinator review readiness summary |
| `source-approval-decision-packet.json` | Machine-readable manual decision options such as keep pending, approve apply, approve apply/revert, reject, or block |
| `source-approval-decision-packet.md` | Human-readable coordinator decision packet summary |
| `source-approval-update-proposal.json` | Machine-readable proposed approval update for a selected decision; default keeps approval pending |
| `source-approval-update-proposal.md` | Human-readable approval update proposal summary |
| `source-approval-update-apply-report.json` | Dry-run or explicit apply report for the approval update proposal; default does not write approval |
| `current-source-apply-approval-decision-packet.json` | Machine-readable current-run pre-apply decision packet for the Figma settings source apply path |
| `current-source-apply-approval-decision-validation-report.json` | Schema-shaped validation report proving the current decision, proposal, dry-run approval update report, readiness, and approval artifacts are cross-referenced and non-mutating |
| `source-apply-report.json` | Dry-run or apply report that proves write scopes, current values, planned values, and changed operations before code edits are trusted |
| `source-revert-report.json` | Dry-run or revert report that proves accepted source changes can return to previously captured values |
| `source-apply-guard-report.json` | Guard proof that pending coordinator approval blocks destructive apply and revert invocations before source writes happen |
| `source-apply-work-packets.json` | Queue-promoted source apply work packets that map live queue tasks to bounded source operations while preserving dynamic data |
| `source-apply-work-report.json` | Packet-level dry-run or apply evidence that checks current source values, planned values, changed operations, and pending approval blocks |
| `source-apply-work-revert-report.json` | Packet-level dry-run or revert evidence that checks queue-promoted source work can restore values captured by `source-apply-work-report.json` |
| `source-structure-map.json` | Read-only structural proposal to source-anchor map that verifies selector/source evidence before concrete React/source operations are considered |
| `source-structure-packet.json` | Coordinator-facing source-structure mapping packet that names required decisions and blocked source-write actions while exposing no source operations |
| `source-structure-decision-packet.json` | Manual approve/defer/reject decision options for source-structure mapping without mutating source, approval artifacts, or source-apply work |
| `source-structure-operation-plan.json` | Review-only draft structural operation plan with anchors, implementation steps, dynamic-data preservation, and required revert strategy |
| `source-structure-work-packets.json` | Exact-patch-authoring packets generated from reviewed structural operations; they preserve dynamic data and remain blocked from source apply until exact patch and revert snippets exist |
| `source-structure-patch-proposal.json` | Draft exact before/after/revert source patch proposal text generated from source-structure work packets; source apply remains blocked and runtime expression impact requires coordinator acknowledgement |
| `source-structure-patch-decision-packet.json` | Manual coordinator approve/defer/reject choices for exact structural patch text; approval only opens later apply planning and still creates no source apply packet |
| `source-structure-apply-plan.json` | Non-executable apply/revert plan for structural patch text; command shapes are recorded as blocked and source apply remains disabled |
| `source-structure-apply-guard-report.json` | Non-executing guard proof that the blocked source-structure apply/revert command shapes still cannot write source without a later explicit approval packet |
| `design-settings-label-leak-audit.json` | Fast fan-in audit report proving current Design settings smoke evidence hides implementation metadata, raw ids, CSS variables, source adapters, token paths, and diagnostics by default |
| `design-settings-label-leak-audit.md` | Human-readable summary of the label-leak fan-in audit |
| `source-structure-artifacts-schema-validation-report.json` | Machine-readable validation report for the full source-structure artifact chain, including cross-reference and source-safety assertions |
| `source-structure-artifacts-schema-validation-report.md` | Human-readable validation summary for the full source-structure artifact chain |
| `design-editor-overlay-smoke.json` | Browser smoke report proving the selected component overlay and inspector tabs render against the live app |
| `schema-validation-report.json` | Machine-readable local schema validation report for mapped run artifacts, run index, and run comparison report |
| `schema-validation-report.md` | Human-readable schema validation summary and failure list |
| `validation-result.json` | Validation commands, results, and dynamic-value exceptions |
| `validation-ui-scaffold.md` | Human-readable summary when validation result display is added to the editor tool |
| `visual-audit-run.json` | Machine-readable record of the visual audit command, scorecard/preflight freshness, and failed audit checks |
| `score-delta-baseline.json` | Baseline score snapshot used for later post-apply comparison |
| `score-delta-summary.json` | Machine-readable scorecard baseline or post-apply score movement for the editable component set |
| `score-delta-comparison.json` | Machine-readable baseline-to-current score movement |
| `score-delta-comparison.md` | Human-readable baseline-to-current score movement |
| `score-delta.md` | Human-readable score or evidence movement |
| `completion-report.md` | Final run summary, residual risks, and follow-up tasks |

Current example run:

- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/`

### 5. App Implementation Outputs

These outputs are not owned by `resources/plan/design/`, but the plan and pilot documents should link to them.

| Output | Likely Location | Expected Result |
|---|---|---|
| editable component registry | `tools/agent-runtime-observer/src/contracts/` | Components expose editable node metadata, write scopes, preview adapters, and validation gates |
| editable model export script | `tools/agent-runtime-observer/scripts/export-editable-design-model.mjs` | Exports `editable-design-model.json` / `.md` from `editableDesignModel.ts` and promoted component contracts |
| runtime preview provider | `tools/agent-runtime-observer/src/components/design-editor/` | Preview overrides can be applied and cleared without mutating source files |
| design editor panel | `tools/agent-runtime-observer/src/components/design-editor/` | Dev-only UI for component selection, live selected-component overlay, repeated editable property target overlays, multi-target overlay selection, selected target inspector feedback, selected-target group queueing, registry-backed inspector tabs, controls, preview accept/reset, accepted/pending/rejected preview review controls, source patch review, request queue, batch summary, and validation summary |
| preview-backed CSS variables | `tools/agent-runtime-observer/src/styles.css` | Component design controls map to bounded token-like variables |
| source patch plan generator | `tools/agent-runtime-observer/src/components/design-editor/sourcePatchPlan.ts` | Accepted preview settings become auditable source patch plans |
| refresh orchestration script | `tools/agent-runtime-observer/scripts/refresh-design-editor-run.mjs` | Runs the artifact refresh sequence in dependency order, passes the requested run id into child steps, and switches to the shorter current-source-apply profile when current approval evidence exists; the current profile prepares Figma-settings source inputs, preserves current source apply operations, validates current approval and post-approval runbooks, refreshes readiness/completion audits, and keeps destructive source apply gated |
| next action report script | `tools/agent-runtime-observer/scripts/export-next-action-report.mjs` | Writes `next-action-report.json` / `.md` so tools can select approval, source apply, and post-apply validation follow-ups without parsing prose |
| post approval execution plan script | `tools/agent-runtime-observer/scripts/export-post-approval-execution-plan.mjs` | Writes `post-approval-execution-plan.json` / `.md` so tools can execute approval, bounded source apply, and post-apply validation in the intended order without mutating source, with approval metadata commands scoped to the active run id |
| post approval execution plan validator | `tools/agent-runtime-observer/scripts/validate-post-approval-execution-plan.mjs` | Writes `post-approval-execution-plan-validation-report.json` / `.md` proving the runbook stage order, gate summaries, run-scoped approval commands, blocked destructive source apply, current decision validation summary, nonzero source apply operation coverage, readiness, and dynamic-data assertions |
| plan completion audit script | `tools/agent-runtime-observer/scripts/export-plan-completion-audit.mjs` | Writes `plan-completion-audit.json` / `.md` by mapping the plan Completion Criteria to current run evidence and remaining work |
| Figma settings completion audit script | `tools/design-editor/scripts/audit-figma-settings-plan-completion.mjs` | Writes the current `design-editor-figma-settings-redesign-plan.md` completion audit for the Figma settings run, keeping the run `partial` while post-apply visual evidence is still pending |
| Figma settings source apply input script | `tools/design-editor/scripts/prepare-figma-settings-source-apply-inputs.mjs` | Creates current-run `live-queue-snapshot.json`, `source-patch-plan.json`, `source-apply-approval.json`, and `source-apply-work-packets.json` from verified preview evidence while leaving approval pending and source files unchanged |
| post apply visual validation readiness script | `tools/design-editor/scripts/audit-post-apply-visual-validation-readiness.mjs` | Writes `post-apply-visual-validation-readiness.json` / `.md` so the next loop can see which source apply, approval, visual audit, score movement, and validation artifacts are still missing before completion can be claimed |
| source patch plan export script | `tools/agent-runtime-observer/scripts/export-source-patch-plan.mjs` | Writes `source-patch-plan.json` and verifies CSS variable write-scope coverage |
| source apply report script | `tools/agent-runtime-observer/scripts/apply-source-patch-plan.mjs` | Writes `source-apply-report.json` in dry-run mode by default, writes `source-revert-report.json` with `--revert`, and requires confirmation flags before source files are modified |
| source approval check script | `tools/agent-runtime-observer/scripts/check-source-apply-approval.mjs` | Reads `source-apply-approval.json` and reports whether destructive apply or revert is currently allowed |
| source approval readiness script | `tools/agent-runtime-observer/scripts/export-source-approval-readiness-report.mjs` | Writes `source-approval-readiness-report.json` / `.md` and proves review artifacts, dry-runs, guard reports, dispatch dry-run, visual audit, score delta, and destructive write gates are ready for coordinator review |
| source approval decision script | `tools/agent-runtime-observer/scripts/export-source-approval-decision-packet.mjs` | Writes `source-approval-decision-packet.json` / `.md` with manual coordinator decision options while proving it does not mutate approval state or write source |
| current source apply approval decision script | `tools/agent-runtime-observer/scripts/export-current-source-apply-approval-decision.mjs` | Writes `current-source-apply-approval-decision-packet.json` / `.md` from current-run source apply work packets and post-apply readiness, and can also write a non-mutating `source-approval-update-proposal.json` for a selected decision |
| current source apply approval decision validator | `tools/agent-runtime-observer/scripts/validate-current-source-apply-approval-decision.mjs` | Writes `current-source-apply-approval-decision-validation-report.json` / `.md` proving the current-run decision packet, proposal, dry-run apply report, post-apply readiness, and approval packet are cross-referenced and still non-mutating |
| source approval proposal script | `tools/agent-runtime-observer/scripts/export-source-approval-update-proposal.mjs` | Writes `source-approval-update-proposal.json` / `.md` for a selected decision while keeping `source-apply-approval.json` unchanged; use `-- --decision <id>` or `-- --decision=<id>` to preview `keep-pending`, `approve-apply`, `approve-apply-and-revert`, `reject`, or `block` |
| source approval proposal apply script | `tools/agent-runtime-observer/scripts/apply-source-approval-update-proposal.mjs` | Writes a dry-run `source-approval-update-apply-report.json` by default and requires explicit confirmation before mutating `source-apply-approval.json` |
| source guard assertion script | `tools/agent-runtime-observer/scripts/assert-source-apply-guard.mjs` | Invokes destructive apply/revert command shapes and writes `source-apply-guard-report.json` when both are blocked by pending approval |
| source apply work packet export script | `tools/agent-runtime-observer/scripts/export-source-apply-work-packets.mjs` | Reads `live-queue-snapshot.json`, `source-patch-plan.json`, and `source-apply-approval.json` to generate queue-promoted source apply work packets |
| source apply work report script | `tools/agent-runtime-observer/scripts/apply-source-apply-work-packets.mjs` | Writes packet-level `source-apply-work-report.json` and `source-apply-work-revert-report.json` in dry-run mode by default, with destructive writes gated by coordinator approval and explicit confirmation flags |
| dispatch integration export script | `tools/agent-runtime-observer/scripts/export-design-dispatch-integration.mjs` | Reads `component-dispatch-queue.json`, `edit-tasks.json`, and `batches.json` to prove dispatch item matching and editor write-scope serial override decisions |
| dispatch execution report script | `tools/agent-runtime-observer/scripts/export-design-dispatch-execution-report.mjs` | Converts dispatch integration batches into dry-run execution stages, keeps serial batches serial, and schedules post-stage validation without mutating source |
| visual loop migration audit script | `tools/agent-runtime-observer/scripts/export-visual-loop-migration-audit.mjs` | Walks `resources/plan/observer/visual-design-loop/`, classifies every file, and writes migration audit evidence without promoting generated artifacts as source truth |
| component contract promotion audit script | `tools/agent-runtime-observer/scripts/export-component-contract-promotion-audit.mjs` | Checks promoted component contracts against editable nodes, selectors, source files, validation gates, and dynamic-data policy |
| responsibility extension report script | `tools/agent-runtime-observer/scripts/export-responsibility-extension-report.mjs` | Reads edit requests and live queue snapshots to export `responsibility-extension-report.json` / `responsibility-extension-log.md` |
| lifecycle support report script | `tools/agent-runtime-observer/scripts/export-lifecycle-support-report.mjs` | Combines editable model, contract audit, preview, source plan, validation, and batch evidence into `lifecycle-support-report.json` / `.md` |
| preview review report script | `tools/agent-runtime-observer/scripts/export-preview-review-report.mjs` | Writes `preview-review-report.json` / `preview-review.md` so tools can inspect accepted preview state without reverse-engineering `source-patch-plan.json` |
| overlay smoke script | `tools/agent-runtime-observer/scripts/smoke-design-editor-overlay.mjs` | Uses Playwright against `?designEditor=1` to write `design-editor-overlay-smoke.json`, `live-queue-snapshot.json`, and `live-preview-review-snapshot.json` when overlay, inspector tabs, selected target group queueing, preview review transitions, and browser snapshot exports render correctly |
| artifact schema validation script | `tools/agent-runtime-observer/scripts/validate-design-editor-artifact-schemas.mjs` | Validates mapped generated artifacts and artifact-root reports against local design editor JSON schemas, including the current-source-apply profile and required post-approval execution plan validation used before manual source-apply approval, without adding an external runtime dependency |
| source structure artifact validation command | `npm --prefix tools/agent-runtime-observer run design-editor:validate-source-structure-artifacts -- <run-id>` | Delegates to `tools/design-editor` to validate source-structure map, packet, decision packet, operation plan, exact-patch-authoring work packets, patch proposals, patch decisions, non-executable apply plans, and apply guard reports as one source-safe coordinator workflow |
| visual audit run export script | `tools/agent-runtime-observer/scripts/export-visual-audit-run.mjs` | Writes `visual-audit-run.json` from existing audit artifacts or executes `observer:visual-audit` with `--run` |
| score delta export script | `tools/agent-runtime-observer/scripts/export-score-delta-summary.mjs` | Reads `component-scorecard.json` and writes `score-delta-summary.json` plus `score-delta.md` for the current run |
| score delta comparison script | `tools/agent-runtime-observer/scripts/export-score-delta-comparison.mjs` | Captures `score-delta-baseline.json` when missing and writes baseline-to-current `score-delta-comparison.json` / `.md` |
| source patch tests | `tools/agent-runtime-observer/src/components/design-editor/sourcePatchPlan.test.ts` | Bounded operations are verified for supported pilot components |
| run artifact export script | `tools/agent-runtime-observer/scripts/export-design-editor-run.mjs` | Generates `run-manifest.json` and verifies cross-references between run artifacts |
| run artifact index export script | `tools/agent-runtime-observer/scripts/export-design-editor-run-index.mjs` | Generates `resources/artifacts/design-editor/run-index.json` from available run manifests for tool navigation, missing artifact detection, stale manifest detection, and compatible run comparison selection |
| run comparison report export script | `tools/agent-runtime-observer/scripts/export-design-editor-run-comparison-report.mjs` | Generates `resources/artifacts/design-editor/run-comparison-report.json` / `.md` by executing the comparison policy from `run-index.json`; count deltas include preview review acceptance, live preview review snapshots, responsibility records, lifecycle support, source operations, and validation checks |
| validation integration | app scripts and `resources/artifacts/design-editor/` | Typecheck, tests, build, visual audit, score delta, and completion evidence are recorded |

## Current Scaffold Status

| Area | Status | Notes |
|---|---|---|
| [frontend-design-source-loop/](frontend-design-source-loop/) | draft scaffold created | Loop profile, migration map, active contract index, schemas, templates, taxonomies, and full-file visual archive migration audit evidence exist |
| [editor-model/](editor-model/) | draft scaffold created | Request, task, batch, live queue snapshot, preview, source apply, source apply work packet, source guard, source-structure map/packet/decision/operation-plan/work-packets/patch-proposal/patch-decision/apply-plan/apply-guard, design-settings label-leak audit, validation, editable model schemas, and generated editable model export evidence exist |
| [pilots/agent-runtime-observer/](pilots/agent-runtime-observer/) | draft scaffold created | Pilot scope, editability, selector, preview, source apply, and validation maps exist |
| `resources/artifacts/design-editor/` | started | First scaffold run exists at `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/` |
| `resources/artifacts/design-editor/run-index.json` | started | Artifact-root index points tools to the active run, pass/pending gates, preview review state, key counts, responsibility governance category, lifecycle support category, evidence categories, missing/stale artifact health, multi-run comparison readiness, and next actions |
| `resources/artifacts/design-editor/run-comparison-report.json` | started | Artifact-root comparison execution report records the active baseline run, current blocker when no compatible comparison run exists, and the count/gate policy used for future preview review, live preview review, responsibility, lifecycle, source operation, and validation deltas |
| `tools/agent-runtime-observer` editable metadata | started | `module-priority-table`, `runtime-static-correlation`, `selected-module-detail`, `evidence-timeline`, `runtime-risk-overview`, and `system-status-strip` have initial editable node metadata, live selected-component overlay, repeated editable property target overlays, multi-target overlay selection, selected target inspector feedback, selected-target group queueing, registry-backed inspector tabs, dev-only preview controls, and source patch plan generation |
| queue and batch planner UI | started | Dev-only editor can queue selected-component requests and selected overlay target group requests, persist requests in localStorage, decompose tasks with target property ids / overlay ids / selectors, display serial batch conflicts, expose a browser live queue snapshot, export `live-queue-snapshot.json` through smoke, import visual parity dispatch queue advice into `design-dispatch-integration.json`, dry-run dispatch execution stages in `design-dispatch-execution-report.json`, promote live queue tasks into `source-apply-work-packets.json`, generate packet-level apply/revert reports, and include persistence/source-apply/dispatch assertions in `run-manifest.json`; the current pilot run has an approved apply-mode source apply report |
| validation result UI | started | Dev-only editor can show current run validation checks, score delta path, approval/audit run gates, source approval readiness, manual approval decision packet state, approval update proposal state, approval update dry-run apply report, destructive apply/revert gate state, schema validation evidence, and score comparison summary; live audit execution is recorded in `visual-audit-run.json` |
| source apply dry-run / approved apply | started | `design-editor:apply-source-plan` exports `source-apply-report.json`; `design-editor:revert-source-plan` exports `source-revert-report.json`; `design-editor:check-source-approval` confirms current approval state; `design-editor:export-source-approval-readiness` exports coordinator review readiness with 10 required evidence checks for older approval flows; `design-editor:export-source-approval-decision` exports 5 manual coordinator decision options for readiness-report-backed runs; `design-editor:export-current-source-apply-approval-decision -- <run-id> --decision approve-apply --with-proposal` exports current-run pre-apply decision evidence and a non-mutating approval update proposal; `design-editor:validate-current-source-apply-approval-decision -- <run-id>` validates that current-run approval decision artifacts are cross-referenced and still non-mutating; `design-editor:apply-source-approval-proposal` dry-runs or explicitly applies approval metadata; `design-editor:export-post-approval-plan` exports the ordered post-approval execution plan; `design-editor:assert-source-guard` exports `source-apply-guard-report.json` proving pending approval blocks destructive apply/revert; `design-editor:export-source-apply-work` promotes live queue tasks into reviewable source apply work packets; `design-editor:apply-source-apply-work` and `design-editor:revert-source-apply-work` export packet-level reports; the current Figma settings run remains pending approval until the coordinator explicitly applies approval metadata |
| visual audit run summary | started | `design-editor:export-visual-audit` reads existing audit artifacts; `design-editor:run-visual-audit` executes `observer:visual-audit` and writes `visual-audit-run.json` |
| score delta summary | started | `design-editor:export-score-delta` exports scorecard-backed `score-delta-summary.json` and refreshes `score-delta.md`; the current active run reports `source-applied` |
| score delta comparison | started | `design-editor:export-score-comparison` captures baseline and exports baseline-to-current score movement; the current active run status is `unchanged` after approved source apply |

## Linking Rules

- Root plans must link to [design-loop-responsibility-extension-reference.md](design-loop-responsibility-extension-reference.md).
- Compressed source loop documents must link back to [frontend-design-loop-editor-development-plan.md](frontend-design-loop-editor-development-plan.md).
- Pilot documents must link to the app path, the editable model map, and validation artifacts they expect.
- Runtime run directories should record the plan version, responsibility reference, and relevant source contracts.
- Runtime artifacts may link back to source contracts, but source contracts should not depend on one run output as permanent truth.
- When an app implementation output is created, update the related pilot map and this README status table in the same loop.

## Document Management

Use this section when adding, changing, or reviewing design-loop documents.

| Change Type | Update First | Also Update | Do Not Update |
|---|---|---|---|
| new loop responsibility | [design-loop-responsibility-extension-reference.md](design-loop-responsibility-extension-reference.md) | primary plan, affected source loop or pilot document | generated run artifacts as permanent source truth |
| new design contract or taxonomy | [frontend-design-source-loop/active-contract-index.md](frontend-design-source-loop/active-contract-index.md) | matching schema/template/reference document | visual parity remediation governance unless measurement rules change |
| new editable component | [editor-model/agent-runtime-observer-editable-map.md](editor-model/agent-runtime-observer-editable-map.md) | pilot editability, selector, preview, source apply, and validation maps | unrelated app components |
| new preview capability | [pilots/agent-runtime-observer/preview-adapter-map.md](pilots/agent-runtime-observer/preview-adapter-map.md) | editable model schema if a new property type is introduced | design source contracts unless design intent changes |
| new source apply capability | [pilots/agent-runtime-observer/source-apply-map.md](pilots/agent-runtime-observer/source-apply-map.md) | source patch schema, approval/report schemas, validation gates | preview-only docs as final proof |
| new validation signal | [pilots/agent-runtime-observer/validation-gate-map.md](pilots/agent-runtime-observer/validation-gate-map.md) | run manifest schema, validation result schema, README output lists | design source loop unless it changes design acceptance criteria |
| new runtime artifact type | [editor-model/](editor-model/) schema for the artifact | runtime output list in this README, run manifest schema, generator script docs | existing historical runs unless migration is required |

### Review Checklist

Before treating a loop run as complete, check that:

- the source-managed contract or pilot document that enabled the work is linked from this README;
- the runtime run directory contains a manifest that references the relevant request, tasks, batches, preview patches, source plan, and validation result;
- dynamic runtime values are not frozen just to match a reference image;
- destructive source apply or revert remains approval-gated;
- visual parity validation records whether it used existing artifacts or executed a fresh audit;
- score delta output distinguishes true design movement from `no-source-apply` or unchanged baseline state.

## Gap Handling Rule

When a requested editor capability is missing, classify the first missing lifecycle step before writing code.

| First Missing Step | Gap Type | Primary Owner |
|---|---|---|
| design element is not defined | `design-contract-gap`, `information-slot-gap`, `token-taxonomy-gap`, `layout-contract-gap` | Design Source Loop |
| element cannot be selected or measured | `selector-gap`, `measurement-gap`, `masking-gap`, `validation-gap` | Visual Parity Remediation Loop |
| element cannot be edited, previewed, applied, or batched | `editable-model-gap`, `preview-gap`, `source-apply-gap`, `batching-gap` | Design Editor Tool |
| ownership or review policy is unclear | `governance-gap` | Coordinator / plan owner |

Use [design-loop-responsibility-extension-reference.md](design-loop-responsibility-extension-reference.md) for the detailed decision chain.

## Recommended Next Steps

1. Validate current preview controls in a browser with `?designEditor=1`.
2. Persist accepted source patch plans from the preview panel into `resources/artifacts/design-editor/runs/<run-id>/`.
3. Review `design-dispatch-integration.json`, `source-apply-report.json`, `source-revert-report.json`, `source-apply-approval.json`, `source-apply-guard-report.json`, `source-apply-work-packets.json`, `source-apply-work-report.json`, and `source-apply-work-revert-report.json` before applying accepted source patch plans to bounded source scopes.
4. Use `design-editor:run-visual-audit` after source apply, refresh `score-delta-summary.json`, and compare against `score-delta-baseline.json`.
5. Add coordinator-approved destructive source apply/revert execution for reviewed `source-apply-work-packets.json` after packet-level apply/revert reports pass, then refresh score delta after source apply.
6. Keep this README updated whenever a new source-managed document family, runtime artifact type, or pilot component is added.
