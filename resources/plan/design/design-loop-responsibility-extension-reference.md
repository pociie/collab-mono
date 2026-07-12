---
reference:
  schema: design-loop-responsibility-reference/v1
  status: draft
  applies_to:
    - resources/plan/design/frontend-design-loop-editor-development-plan.md
    - resources/plan/observer/visual-design-loop/
    - resources/artifacts/agent-loop/design/visual-parity-remediation/
  primary_use: decide-where-new-design-tool-responsibility-belongs
---

# Design Loop Responsibility Extension Reference

## Purpose

Use this reference when the frontend design editor, design source loop, or visual parity loop needs a new responsibility.

The design editor will reveal gaps while users work on real frontend applications. A gap might be:

- a visual element is visible in the app but not declared as a component, slot, token, or layout contract;
- a component exists but the comparison tool cannot find or measure its internal parts;
- a user can describe an edit but the editor cannot expose a control for it;
- a preview can be created but cannot be translated into a safe source patch;
- a source patch can be applied but the validation loop cannot tell whether it improved or regressed the design.

This document defines how to classify those gaps and assign responsibility to the right loop or tool layer.

The main rule is:

```text
Define first.
Then measure.
Then expose for editing.
Then preview.
Then apply.
Then validate.
```

Do not add a feature directly to the design editor just because a user can see the missing capability. First identify which part of the lifecycle is missing.

## Responsibility Layers

The frontend design workflow has three primary layers.

| Layer | Role | What It Owns |
|---|---|---|
| Design Source Loop | Defines design intent and structural contracts | component taxonomy, information slots, typography roles, design tokens, layout contracts, interaction states, editable design model intent |
| Visual Parity Remediation Loop | Measures implementation against contracts and routes remediation | capture preflight, selectors, crops, scorecard, anatomy, subpart matrix, dispatch queue, remediation packets, validation synthesis |
| Design Editor Tool | Lets the user inspect, request, preview, queue, batch, and apply edits | live overlays, inspector UI, edit request queue, task decomposition, batch planner, preview adapter, source patch adapter, validation result UI |

The layers should cooperate but not absorb each other's responsibilities.

## Decision Chain

When a new gap appears, ask these questions in order.

| Order | Question | If No, Responsibility Belongs To |
|---:|---|---|
| 1 | Is the design element defined as a component, subpart, slot, token, layout rule, or interaction state? | Design Source Loop |
| 2 | Can the current app expose it through a stable selector or slot marker? | Visual Parity Remediation Loop, with source loop update if the identity is not defined |
| 3 | Can the loop measure it through anatomy, style, geometry, crop, or scorecard evidence? | Visual Parity Remediation Loop |
| 4 | Can the editor represent it as an editable property? | Design Editor Tool, editable model |
| 5 | Can the editor preview it without changing source files? | Design Editor Tool, runtime preview adapter |
| 6 | Can accepted preview changes be translated into a bounded source patch? | Design Editor Tool, source patch adapter |
| 7 | Can post-apply validation judge improvement, regression, or accepted dynamic-data difference? | Visual Parity Remediation Loop |
| 8 | Can multiple related edits be safely batched or parallelized? | Design Editor Tool, batch planner, using parity dispatch rules |

The first `No` determines the next extension target.

## Gap Classification

Use this table before changing code or documents.

| Gap Type | Meaning | Primary Owner | Typical Fix |
|---|---|---|---|
| `design-contract-gap` | The design element is visible or requested but not defined in the design contract. | Design Source Loop | Add component/subpart/slot/token/layout/interaction contract. |
| `information-slot-gap` | A component's displayed information category is not declared as a slot. | Design Source Loop | Add slot name, role, dynamic/static policy, and reading order. |
| `token-taxonomy-gap` | A repeated visual style has no token or role. | Design Source Loop | Add token category, CSS variable expectation, and ownership rule. |
| `layout-contract-gap` | Layout ratio, region, scroll policy, or responsive behavior is not declared. | Design Source Loop | Add layout contract and responsive rule. |
| `selector-gap` | The current app cannot be queried for the element. | Visual Parity Remediation Loop | Add or preserve `data-component` / `data-slot` selector. |
| `measurement-gap` | The element can be found but is not measured or scored. | Visual Parity Remediation Loop | Extend anatomy, subpart matrix, scorecard, crop, or visual contract. |
| `masking-gap` | Dynamic values are being compared as fixed design, or masks hide too much structure. | Visual Parity Remediation Loop + Design Source Loop | Update dynamic slot policy, masks, and accepted data delta rules. |
| `editable-model-gap` | The editor cannot show or edit the element as a property. | Design Editor Tool | Add editable property metadata and inspector controls. |
| `preview-gap` | The editor cannot apply a reversible live change. | Design Editor Tool | Add preview override mapping. |
| `source-apply-gap` | Previewed changes cannot become a bounded source patch. | Design Editor Tool | Add source patch adapter mapping and write scope. |
| `validation-gap` | The system cannot tell if the change improved or regressed the UI. | Visual Parity Remediation Loop | Add validation metric, score delta, or component-specific check. |
| `batching-gap` | The request cannot be safely split or grouped. | Design Editor Tool + Visual Parity Remediation Loop | Add task decomposition and dispatch classification rules. |
| `governance-gap` | The rule appears repeatedly but has no standard handling. | Design Plan Governance | Promote rule into this reference or a loop package document. |

## Extension Workflow

When adding support for a new design element or editor feature, follow this workflow.

```text
1. Capture the gap.
2. Classify the gap type.
3. Identify the first missing lifecycle step.
4. Assign the responsible layer.
5. Update source contracts if identity or design intent is missing.
6. Update selectors and measurement if the parity loop cannot inspect it.
7. Update editable model if the editor cannot expose it.
8. Update preview adapter if live editing is missing.
9. Update source patch adapter if persistent application is missing.
10. Update validation if improvement/regression cannot be judged.
11. Add or update queue/batch rules if the edit can be decomposed.
12. Record the decision and validation result.
```

Do not skip from step 1 to source patching.

## Responsibility Decision Matrix

| User Or Tool Observation | Classify As | Extend |
|---|---|---|
| "The chart tooltip is visible but the editor cannot select it." | `selector-gap` or `editable-model-gap` | Add selector in parity contract, then expose editor property. |
| "The graph grid style is not represented anywhere." | `design-contract-gap` | Add chart subpart and style contract in source loop. |
| "The table row height can be previewed but not saved." | `source-apply-gap` | Add source patch adapter mapping. |
| "The score gets worse because live percentages changed." | `masking-gap` | Update dynamic slots and value masks. |
| "The editor can modify a token but many components regress." | `validation-gap` or `batching-gap` | Add regression budget and serialize shared token edits. |
| "A user asks for a broad visual polish request." | `batching-gap` | Decompose into component tasks using dispatch queue. |
| "The app has a design element that appears in multiple components but no shared token." | `token-taxonomy-gap` | Add token taxonomy and source ownership. |
| "The component exists but no scorecard field checks the relevant visual grammar." | `measurement-gap` | Add scorecard/advisory metric. |
| "Preview applies a layout change that cannot be validated in responsive viewports." | `validation-gap` | Add responsive validation. |
| "Two queued edits want to change the same CSS section." | `batching-gap` | Serialize batch or split write scopes. |

## Example: Chart Editing Capability

### Gap

The app renders a `Runtime Static Correlation` chart, but the editor cannot independently edit grid lines, axis labels, points, selected point, tooltip, or insight cards.

### Correct Expansion Order

1. Design Source Loop:
   - declare chart subparts;
   - define chart style contract;
   - classify editable properties.

2. Visual Parity Remediation Loop:
   - add `detailSelectors` for chart layers;
   - emit chart subpart rows in the subpart matrix;
   - add or refine `chartStyleContract`;
   - confirm dynamic chart point positions are not treated as exact mock-value parity.

3. Design Editor Tool:
   - expose chart inspector controls;
   - add preview overrides for grid opacity, point size, selected outline, tooltip density;
   - add source patch mapping;
   - queue chart edits as `editKind: "chart"`;
   - validate after apply.

### Do Not

- Do not hardcode target point positions into the app.
- Do not patch chart CSS before the chart subparts are declared.
- Do not let chart edits share a batch with global layout edits unless serialized.

## Example: Timeline Row Density

### Gap

The evidence timeline visually differs from the target because row density, marker prominence, source label width, and summary clipping are not independently editable.

### Correct Expansion Order

1. Design Source Loop:
   - define timeline row anatomy;
   - declare marker/source/title/summary/time slots;
   - define row density token.

2. Visual Parity Remediation Loop:
   - confirm selectors for row marker, row main, title line, time;
   - emit density and overflow advisory metrics;
   - preserve dynamic masks for event text and time.

3. Design Editor Tool:
   - expose timeline row density controls;
   - preview row height, marker size, source column width, summary max lines;
   - source apply through timeline CSS section;
   - validate visible row count and overflow exposure.

## Promotion Rules

Promote a gap or feature into a stable contract when all of these are true:

- it appears in at least two design requests or affects more than one component;
- the design element has a clear user-visible purpose;
- it can be named as a component, subpart, slot, token, layout rule, or state;
- dynamic data can be separated from visual structure;
- it can be selected or measured through stable selectors;
- preview behavior can be expressed without mutating source;
- source apply has a bounded write scope;
- validation can detect improvement or regression.

Promoted items should be added to one of:

- design source contract;
- editable design model schema;
- visual parity registry or scorecard contract;
- design editor adapter contract;
- this reference document if the rule is general.

## Do Not Promote Rules

Do not promote these into stable loop responsibility:

- one-off screenshot differences with no repeatable component identity;
- exact mock values from a target image;
- live timestamps, percentages, module names, counts, or workspace-specific data;
- visual preferences that cannot be tied to a component or token;
- selector hacks that are not stable across app states;
- validation thresholds chosen to pass one current screenshot;
- user-specific local workspace accidents;
- broad "make it prettier" requests before decomposition.

If the request is real but not yet promotable, classify it as `read-only-review` or keep it in the edit queue as blocked with a missing-contract reason.

## Change Record Format

Every responsibility extension should leave a short record.

```text
Date:
Request / Gap:
Gap Type:
First Missing Lifecycle Step:
Responsible Layer:
Changed Contracts:
Changed Tooling:
Changed Validation:
Write Scope:
Preview Support:
Source Apply Support:
Validation Result:
Follow-up:
```

Recommended location:

```text
resources/artifacts/design-editor/runs/<run-id>/responsibility-extension-log.md
```

For stable, cross-run decisions, summarize the result in this reference or the relevant loop package document.

## Required Documentation Updates By Gap Type

| Gap Type | Must Update |
|---|---|
| `design-contract-gap` | active design contract index and component contract |
| `information-slot-gap` | slot taxonomy and component slot contract |
| `token-taxonomy-gap` | token taxonomy and CSS/source ownership map |
| `layout-contract-gap` | layout contract and responsive behavior notes |
| `selector-gap` | component registry, DOM selector contract, validation script if needed |
| `measurement-gap` | anatomy schema, scorecard, subpart matrix, or advisory metrics |
| `masking-gap` | dynamic slots, target value masks, accepted data delta policy |
| `editable-model-gap` | editable model schema and component editable map |
| `preview-gap` | preview adapter contract and preview patch schema |
| `source-apply-gap` | source patch adapter contract and write-scope map |
| `validation-gap` | validation gate and score delta report |
| `batching-gap` | task decomposition rules and batch planner policy |

## File Ownership Guidance

| File Or Artifact | Owner |
|---|---|
| `resources/plan/design/frontend-design-loop-editor-development-plan.md` | Design editor development plan |
| `resources/plan/design/design-loop-responsibility-extension-reference.md` | Responsibility extension governance |
| `resources/plan/design/frontend-design-source-loop/*` | Compressed design source loop |
| `resources/plan/design/editor-model/*` | Editable model and queue schema |
| `resources/artifacts/agent-loop/design/visual-parity-remediation/*` | Reusable parity/remediation loop package |
| `resources/plan/observer/visual-design-loop/*` | Observer visual archive and current generated artifacts |
| `tools/agent-runtime-observer/src/contracts/*` | App-local component registry and design contracts |
| `tools/agent-runtime-observer/src/components/*` | App component implementation |
| `tools/agent-runtime-observer/src/styles.css` | Current app style implementation until styles are split |

## Tool Behavior Requirements

The design editor should use this reference at three points.

### On User Request Intake

Before creating tasks, classify the request:

- target component;
- target subpart;
- edit kind;
- suspected gap type;
- missing lifecycle step;
- responsible layer.

If the request needs a source-loop or parity-loop extension first, do not create a source patch task.

### On Batch Planning

Before grouping tasks:

- detect shared registry, token, validation, layout, and CSS write scopes;
- serialize shared global edits;
- keep read-only review tasks separate from write tasks;
- attach the responsible loop to blocked tasks.

### On Validation

After preview or source apply:

- rerun the appropriate validation;
- compare score delta;
- classify dynamic-data differences separately;
- record whether the extension was successful;
- update the queue status.

## Minimum Lifecycle States For Tool Support

Every editable design element should eventually support these states:

| State | Meaning |
|---|---|
| `declared` | exists in source design contract |
| `selectable` | has stable selector or slot marker |
| `measurable` | appears in anatomy, matrix, scorecard, or advisory metrics |
| `editable` | appears in editor model with allowed properties |
| `previewable` | can be changed through runtime preview adapter |
| `patchable` | can be translated into bounded source patch |
| `validatable` | post-change result can be judged |
| `batchable` | can be classified as serial or parallel-safe |

The editor should expose missing states as reasons, not hide them.

Example:

```text
Chart tooltip density
declared: yes
selectable: yes
measurable: yes
editable: no
previewable: no
patchable: no
validatable: partial
batchable: no

Next responsibility: Design Editor Tool / editable model gap
```

## Regression Rules

- Do not let the design editor become the source of design truth.
- Do not let the visual parity loop define new design intent.
- Do not let the source loop own runtime validation.
- Do not treat mock data parity as design parity.
- Do not apply patches for elements that are not declared, selectable, and previewable.
- Do not promote broad requests into permanent rules without repeat evidence.
- Do not parallelize global-token, layout-grid, registry, mask, or validation changes.

## Recommended Next Documents

Create these after this reference is accepted:

```text
resources/plan/design/frontend-design-source-loop/active-contract-index.md
resources/plan/design/frontend-design-source-loop/migration-map.md
resources/plan/design/editor-model/editable-design-model.schema.json
resources/plan/design/editor-model/design-edit-request.schema.json
resources/plan/design/editor-model/design-edit-task.schema.json
resources/plan/design/editor-model/design-edit-batch.schema.json
resources/plan/design/editor-model/agent-runtime-observer-editable-map.md
```

These documents should use this reference when deciding which information belongs in source contracts, parity tooling, or the editor itself.

