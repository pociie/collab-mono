# Design Editor Figma-Informed Settings Redesign Plan

## 1. Purpose

`tools/design-editor`의 `Design settings`를 현재의 CSS 변수 중심 패널에서 Figma Design의 레이어/컴포넌트 편집 경험에 가까운 속성 편집 모델로 전면 개편한다.

이번 계획의 기준은 "현재 구현된 속성만 보여주는 UI"가 아니다. Figma Design에서 레이어, 프레임, 텍스트, 컴포넌트, 인스턴스, 스타일, 변수에 대해 다루는 편집 축을 `tools/design-editor`가 구조적으로 표현할 수 있도록 모델과 UI를 먼저 확장하고, 실제 source 적용 가능 여부는 adapter capability로 분리한다.

## 2. Source References

Figma Help Center의 Figma Design 문서를 기준으로 속성 그룹과 편집 방식을 추출한다.

- Figma Design category: <https://help.figma.com/hc/en-us/categories/360002042553-Figma-Design>
- Alignment, rotation, position, dimensions: <https://help.figma.com/hc/en-us/articles/360039956914-Adjust-alignment-rotation-position-and-dimensions>
- Auto layout: <https://help.figma.com/hc/en-us/articles/360040451373-Guide-to-auto-layout>
- Text properties: <https://help.figma.com/hc/en-us/articles/360039956634-Explore-text-properties>
- Fills: <https://help.figma.com/hc/en-us/articles/360041003694-Guide-to-fills>
- Strokes: <https://help.figma.com/hc/en-us/articles/360049283914-Apply-and-adjust-stroke-properties>
- Corner radius and smoothing: <https://help.figma.com/hc/en-us/articles/360050986854-Adjust-corner-radius-and-smoothing>
- Effects: <https://help.figma.com/hc/en-us/articles/360041488473-Apply-effects-to-layers>
- Variables: <https://help.figma.com/hc/en-us/articles/15343107263511-Apply-variables-to-designs>
- Styles: <https://help.figma.com/hc/en-us/articles/360039238753-Styles-in-Figma-Design>
- Variants and component properties: <https://help.figma.com/hc/en-us/articles/360056440594-Create-and-use-variants>
- Instance overrides: <https://help.figma.com/hc/en-us/articles/360039150733-Apply-changes-to-instances>
- Harness Feature Evidence Discovery Pattern: user-provided architecture pattern for evidence-first `fan_out_fan_in`, nested `expert_pool`, and `generator_validator` execution.

## 3. Current State

Current files:

- `tools/design-editor/src/panels/DesignControlsPanel.tsx`
- `tools/design-editor/src/style-model/styleControlTypes.ts`
- `tools/design-editor/src/style-model/styleManifest.ts`
- `tools/design-editor/src/design-system/SettingsSelect.tsx`
- `tools/design-editor/src/design-system/SettingsRadio.tsx`
- `tools/design-editor/src/design-system/SettingsColor.tsx`
- `tools/design-editor/src/design-system/SettingsRow.tsx`
- `tools/design-editor/src/preview/PreviewFrame.tsx`
- `tools/design-editor/src/anatomy/modulePriorityAnatomy.ts`

Current limitations:

- `EditableStyleControl` assumes one control maps mostly to one CSS variable.
- `DesignControlsPanel` renders one flat `styleControlsForNode(nodeId)` result grouped by simple strings.
- Selection is component-centric, but Figma-like editing needs selected layer, sub-element, state, text node, container, repeated row, and instance target distinctions.
- UI controls exist only for select, radio, color, numeric range; missing controls include segmented icons, XY/WH paired fields, four-side padding/margin, stroke sides, opacity, shadow tuple, radius tuple, variable/style picker, layer order, lock ratio, and mixed value state.
- Current preview adapter can apply CSS variables and inline styles, but there is no full property adapter model that says which controls are preview-only, source-mappable, blocked, or component-property only.

## 4. Target Design Settings Model

### 4.1 Selection Model

Add an explicit selection model separate from public display labels.

```ts
type DesignSelectionKind =
  | 'component'
  | 'container'
  | 'row'
  | 'cell'
  | 'text'
  | 'icon'
  | 'state'
  | 'component-instance'
  | 'component-set'
  | 'unknown';

type DesignSelection = {
  id: string;
  nodeId: string;
  selector: string;
  kind: DesignSelectionKind;
  displayName: string;
  capabilities: DesignCapability[];
  editScope: 'preview-only' | 'source-mappable' | 'approval-required' | 'blocked';
  dynamicDataPolicy: 'preserve-runtime-values' | 'static-copy-editable' | 'mixed';
};
```

Selection behavior:

- Clicking inside preview selects the nearest editable target.
- The UI displays only a concise component/area name, not anatomy ids or implementation labels.
- The settings panel uses `kind` and `capabilities` to decide which sections to show.
- Unsupported sections remain hidden by default. They may be revealed only in diagnostics mode.

### 4.2 Property Sections

The new `Design settings` should support these Figma-informed sections.

#### Position & Size

Purpose:

- Represent alignment, X/Y position, W/H dimensions, min/max dimensions, rotation, lock aspect ratio, and layer order.

Controls:

- Alignment buttons: left, center, right, top, middle, bottom.
- Numeric fields: X, Y, W, H.
- Toggle: lock aspect ratio.
- Numeric field: rotation.
- Layer order actions: bring forward, send backward, bring to front, send to back.
- Canvas interaction: resize handle, drag measure, snap indicator.

Adapter mapping:

- Preview: inline style width/height/transform or CSS variables.
- Source: CSS/layout token mapping where declared.
- Blocked: absolute X/Y for responsive DOM unless adapter declares support.

#### Auto Layout

Purpose:

- Represent Figma auto layout behavior: direction, gap, padding, alignment, wrap/grid flow, resizing mode.

Controls:

- Direction segmented control: horizontal, vertical, wrap/grid.
- Gap numeric pair: row gap, column gap.
- Padding linked/unlinked box: top, right, bottom, left.
- Alignment matrix control.
- Resizing select: fixed, hug, fill.
- Toggle: include stroke in layout where applicable.

Adapter mapping:

- Preview: CSS flex/grid, gap, padding variables.
- Source: CSS module/style token operations.
- Blocked: hug/fill semantics until target adapter can map them.

#### Typography

Purpose:

- Expose text-layer editing: font family, weight, size, line height, letter spacing, paragraph spacing, alignment, decoration, case, truncation.

Controls:

- Select: font family, weight.
- Numeric: font size, line height, letter spacing, paragraph spacing.
- Segmented: horizontal/vertical alignment.
- Toggle/group: underline, strikethrough, uppercase/lowercase/title case.
- Select: overflow/truncation behavior.

Selection rule:

- Show for `text`, `cell` with text capability, or component-level typography token controls.
- Never allow direct runtime text content editing unless `dynamicDataPolicy` is `static-copy-editable`.

#### Fill

Purpose:

- Represent solid fill, gradient fill, image fill, visibility, opacity, and token/variable binding.

Controls:

- Color picker.
- Opacity numeric/range.
- Fill type select: solid, linear gradient, radial gradient, image, token.
- Gradient stop editor.
- Visibility toggle.
- Style/variable picker.

Adapter mapping:

- Preview: CSS color/background/background-image.
- Source: CSS variables or design token references.
- Blocked: image fill upload until asset pipeline exists.

#### Stroke

Purpose:

- Represent border/stroke color, weight, position, sides, dash, joins, caps.

Controls:

- Color picker.
- Opacity numeric/range.
- Weight numeric.
- Position select: inside, center, outside.
- Side selector: all, top, right, bottom, left, custom.
- Dash/gap fields.
- Join/cap select for vector-like targets.

Adapter mapping:

- Preview: CSS border, border-color, border-width, border-style.
- Source: CSS variables/source style mapping.
- Unsupported Figma-only stroke position should degrade to CSS-compatible note.

#### Radius

Purpose:

- Represent overall radius, per-corner radius, and smoothing.

Controls:

- Linked radius field.
- Independent corner fields: TL, TR, BR, BL.
- Smoothing slider.

Adapter mapping:

- Preview: CSS border-radius.
- Source: CSS variable or class mapping.
- Blocked: smoothing unless adapter provides approximation.

#### Effects

Purpose:

- Represent drop shadow, inner shadow, layer blur, background blur, blend/opacity.

Controls:

- Effect list with add/remove/reorder.
- Shadow tuple: x, y, blur, spread, color, opacity.
- Blur numeric.
- Blend mode select.
- Visibility toggle.

Adapter mapping:

- Preview: box-shadow, filter, backdrop-filter, opacity, mix-blend-mode.
- Source: token or CSS operation.

#### Variables & Styles

Purpose:

- Allow users to apply design system tokens and styles instead of editing raw implementation ids.

Controls:

- Style picker: color style, text style, effect style, layout style.
- Variable picker: color, number, string, boolean, mode.
- Mode selector: light, dark, high contrast, custom.
- Detach/relink actions.

Adapter mapping:

- Preview: resolved value applied immediately.
- Source: token reference operation, not hard-coded value, when mapping exists.

#### Component Properties

Purpose:

- Represent variant properties, boolean properties, text properties, and instance swap-like behavior.

Controls:

- Variant property selects: size, state, tone, density.
- Boolean toggles: show icon, show badge, selected, compact.
- Text property fields only for static design copy.
- Instance swap picker only when component registry supports it.

Selection rule:

- Show for `component-instance`, `component-set`, or component targets with declared properties.
- Preserve runtime data values by default.

#### Interaction & Prototype Readiness

Purpose:

- Figma Design also flows into prototype behavior. For this tool, keep interaction settings separate from visual settings but reserve model support.

Controls:

- State preview select: default, hover, active, selected, disabled.
- Transition preview: none, instant, smart-ish preview, duration.

Scope:

- Phase 1: state preview only.
- Later: integrate with runtime interaction testing.

## 5. UI Redesign Requirements

### 5.1 Design Settings Layout

New structure:

```text
Design settings
  Selection summary
    Component/area name
    Preview-only or source-mappable status
  Tabs or accordion groups
    Position & Size
    Auto Layout
    Typography
    Fill
    Stroke
    Radius
    Effects
    Variables & Styles
    Component Properties
```

Rules:

- Do not show internal ids, anatomy labels, CSS variable names, adapter names, or source file paths in default UI.
- Show only sections that are relevant to the current selection.
- Keep diagnostics-only metadata behind `diagnostics=1`.
- Use compact controls; avoid long explanatory copy inside the application.
- Use icon buttons for alignment/layer order where possible.
- Use paired/quad numeric inputs for position, size, padding, and radius.

### 5.2 Selection UX

The tool must explain how to select and manipulate components without exposing implementation details.

Default interaction:

- Click a component or element in live preview to select it.
- Selected target is highlighted in the preview.
- The right panel updates to show available sections.
- Resize handles appear only when the target supports resize.
- State selector appears when a target supports states.
- Text controls appear only when the selected target supports typography.

Component tree:

- Keep component list simple.
- Do not show category chips or control names by default.
- Add a small "select in preview" affordance only if useful.

Preview overlay:

- Show selection outline and handles.
- Show only public display name.
- Do not show operation ids.

### 5.3 Functional Element Controls

Add functional controls separate from design property controls:

- Select parent
- Select child/next editable element
- Focus in preview
- Highlight
- Resize if supported
- Reset preview changes
- Save preview as candidate
- Queue AI variants for selected target

These actions belong near the preview or selection summary, not inside the raw property sections.

Current implementation evidence:

- `DesignControlsPanel` now shows preview-safe selected-element actions near the selection summary: highlight, hide/show when visibility is supported, and a structural proposal action.
- `tools/design-editor/src/anatomy/selectionActionModel.ts` converts functional actions into preview operations without source writes.
- Structural proposals are represented as `data-design-structural-proposal` preview attributes and become blocked, high-risk source candidates until coordinator approval maps them to source work.

## 6. Data Model Refactor

### 6.1 Replace Flat Style Control Type

Current:

```ts
type EditableStyleControl = {
  id: string;
  group: StyleControlGroup;
  cssVariable: string;
  valueType: StyleValueType;
}
```

Target:

```ts
type DesignPropertySection =
  | 'position-size'
  | 'auto-layout'
  | 'typography'
  | 'fill'
  | 'stroke'
  | 'radius'
  | 'effects'
  | 'variables-styles'
  | 'component-properties'
  | 'interaction-state';

type DesignPropertyControl =
  | NumericControl
  | ToggleControl
  | SelectControl
  | SegmentedControl
  | ColorControl
  | QuadControl
  | MatrixAlignControl
  | ShadowControl
  | GradientControl
  | TokenPickerControl
  | VariantPropertyControl;

type DesignProperty = {
  id: string;
  label: string;
  section: DesignPropertySection;
  control: DesignPropertyControl;
  target: {
    nodeId: string;
    selector: string;
    selectionKinds: DesignSelectionKind[];
  };
  previewAdapter: PreviewAdapterBinding;
  sourceAdapter?: SourceAdapterBinding;
  availability: 'enabled' | 'preview-only' | 'source-mapping-required' | 'blocked';
};
```

### 6.2 Adapter Binding

Each property should declare how it maps to live preview and source planning.

```ts
type PreviewAdapterBinding =
  | { kind: 'css-variable'; name: string }
  | { kind: 'inline-style'; property: string }
  | { kind: 'class-toggle'; className: string }
  | { kind: 'attribute'; name: string };

type SourceAdapterBinding = {
  kind: 'css-variable' | 'css-rule' | 'component-prop' | 'token-reference';
  targetFile?: string;
  tokenPath?: string;
  approvalRequired: true;
};
```

### 6.3 Property Values

Replace `Record<string, string>` with structured values:

```ts
type DesignPropertyValue =
  | { type: 'number'; value: number; unit?: 'px' | '%' | 'rem' | 'deg' }
  | { type: 'color'; value: string; opacity?: number; variableRef?: string }
  | { type: 'quad'; top: number; right: number; bottom: number; left: number; unit: 'px' }
  | { type: 'shadow'; x: number; y: number; blur: number; spread: number; color: string; opacity: number }
  | { type: 'select'; value: string }
  | { type: 'boolean'; value: boolean }
  | { type: 'gradient'; stops: Array<{ color: string; position: number }>; angle: number };
```

## 7. Component Implementation Plan

### Phase 1. Design Property Schema

Owner: `settings-model-agent`

Tasks:

- Replace or extend `styleControlTypes.ts` with `designPropertyTypes.ts`.
- Keep backwards compatibility adapter for existing `styleManifest.ts` controls during migration.
- Add section capability rules by `DesignSelectionKind`.
- Add public label policy: default UI shows property labels, never adapter ids.

Artifacts:

- `tools/design-editor/src/settings-model/designPropertyTypes.ts`
- `tools/design-editor/src/settings-model/designSelectionModel.ts`
- `tools/design-editor/src/settings-model/figmaPropertySections.ts`

### Phase 2. Property Registry

Owner: `property-registry-agent`

Tasks:

- Replace `styleManifest.ts` with a registry that can declare all Figma-informed sections.
- Add initial registry for `module-priority-table`.
- Add unsupported-but-declared properties as disabled or source-mapping-required where appropriate.
- Ensure properties can be filtered by selected target kind.

Artifacts:

- `tools/design-editor/src/settings-model/propertyRegistry.ts`
- `tools/design-editor/src/settings-model/modulePriorityPropertyRegistry.ts`
- `tools/design-editor/src/settings-model/runtimeRiskPropertyRegistry.ts`
- `tools/design-editor/src/settings-model/investigationPanelPropertyRegistry.ts`
- `tools/design-editor/src/settings-model/operationalPanelPropertyRegistry.ts`

Current implementation evidence:

- `module-priority-table` has broad Figma-style settings coverage for size, position, auto layout rhythm, typography, selected-row fill/stroke/radius/effects, variables, and interaction state.
- `module-priority-table` Position & Size now exposes a preview-safe `Lock ratio` control by default. When enabled, changing Size W/H keeps the panel dimensions proportional in live preview, and the observer preview host normalizes camelCase inline style properties such as `maxHeight` before applying them to CSS.
- `module-priority-table` Position & Size now renders through a dedicated `SettingsPositionSizeStack` card for X/Y, W/H, min width, max height, rotation, lock ratio, and layer order. The observer preview consumes offset and rotation variables in the panel transform so coordinate edits are visible instead of remaining source-candidate-only metadata.
- `module-priority-table` Auto Layout now renders through a dedicated `SettingsAutoLayoutStack` card for row height, cell padding, and alignment. Alignment is promoted to preview-only and observer CSS maps `data-layout-align` into vertical alignment and text alignment variables so the matrix control visibly affects table cells.
- `module-priority-table` Auto Layout manual edits now switch conflicting density, spacing-token, and text-alignment presets to `Custom`, preventing later whole-panel preview requests from overwriting manually edited row height, padding, and alignment values.
- `module-priority-table` Typography now covers font family, vertical alignment, paragraph spacing, letter spacing, text decoration, and truncation/wrap behavior in addition to size, weight, line height, horizontal alignment, and case. These controls serialize to source-approval-gated CSS variables and are verified in the observer iframe without editing runtime text content.
- `module-priority-table` Typography now renders through a dedicated `SettingsTypographyStack` card for font family, weight, type scale, line height, paragraph spacing, letter spacing, alignment, case, decoration, and truncation instead of disconnected generic rows.
- `module-priority-table` Fill now renders through a dedicated `SettingsFillStack` card for selected-row linear gradient stops, angle, opacity, and visibility. The visibility control applies a preview-only `data-fill-visible` attribute so users can hide the selected-row fill without exposing CSS variables or source mapping details.
- `module-priority-table` Fill visibility now keeps `data-fill-visible="false"` as an explicit preview attribute instead of removing the attribute, so CSS can reliably hide the fill while preserving stroke and other selected-row preview layers.
- `module-priority-table` selected-row stroke now includes side selection and dash/gap pattern preview. Dash/gap serializes to concrete dash and gap variables plus `data-stroke-pattern="custom"`, and the observer preview renders a repeating-gradient stroke overlay for the selected layer/row instead of relying only on CSS `border-style`.
- `module-priority-table` stroke now includes Figma-like position, join, and cap controls. These update preview attributes and overlay variables for outside/center/inside offset, corner treatment, and cap rounding while remaining blocked from source apply until a vector-stroke source mapping is approved.
- `module-priority-table` Effects now goes beyond shadow presets with opacity, blend mode, and background blur controls. The observer preview consumes the module panel surface, shadow, opacity, blend-mode, and backdrop-blur CSS variables so Effects changes are visible in the rendered panel while source promotion remains approval-gated CSS-variable work.
- `module-priority-table` Effects controls now render through a dedicated `SettingsEffectStack` card instead of four disconnected generic rows. The card groups drop shadow tuple editing, layer opacity, blend mode, and background blur under one public `Layer effects` surface while keeping implementation ids and CSS variable names hidden.
- `module-priority-table` now exposes Component Properties for density, tone, rank visibility, and selected-row emphasis. Density serializes as a compound variant operation so row height, padding, and type scale update in preview rather than remaining a passive attribute.
- `module-priority-table` now exposes a Figma-like State preview control for default, hover, active, selected, and disabled states. The observer preview consumes `data-preview-state` for row fill, stroke, active, and disabled cues while the default UI keeps the data attribute hidden.
- Module Priority component property attributes now produce blocked `component-prop` source candidates with `component-property-source-mapping-required` guardrails. This preserves the Figma-like component property contract without enabling source writes before coordinator-approved component mapping.
- `runtime-risk-overview` has settings coverage for panel height, gap, padding, metric value typography, surface, stroke, radius, effects, and variable tokens.
- `selected-module-detail` has settings coverage for panel height, tab/content rhythm, title/fact typography, surface, stroke, radius, effects, and variable tokens.
- `evidence-timeline` has settings coverage for panel height, row rhythm, source column sizing, summary typography, row/list styling, marker sizing, and variable tokens.
- `runtime-static-correlation` has settings coverage for panel/chart sizing, panel rhythm, insight padding, tooltip typography, surface, grid opacity, radius, point scale, shadow, and variable tokens.
- `system-status-strip` has settings coverage for strip height, item width, item padding, alert chip gap, value typography, surface, divider stroke, radius, progress height, shadow, and variable tokens.
- `module-priority-table` now includes a Figma-style `Layer order` control in Position & Size. It applies a preview-only `data-layer-order` attribute so users can test front/back stacking cues without source writes.
- Source candidates now carry explicit `guardrailLevel`, `guardrailChecks`, and `sourceRisk` metadata so approval-gated planning can distinguish CSS-variable edits, token references, responsive layout review, structural review, and blocked mappings.
- Anatomy graphs now cover the main observer surfaces beyond the module table: runtime risk overview, selected module detail, evidence timeline, runtime/static correlation, and system status strip.
- Internal preview selection can resolve common cell, text, chart, state, icon, and container targets without exposing anatomy ids in default UI.
- Design settings now exposes public-label parent/previous/next/child selection navigation, and preview-host smoke verifies moving between `Status Value`, `Status Item`, and sibling text targets without exposing anatomy ids.
- Remaining high-value work is no longer broad per-component registry coverage; it is richer layer/source mapping review, live post-apply visual audit execution after a non-reverted approved source apply, and coordinator-approved source-structure packets that convert read-only structural anchor evidence into concrete React/source operations.

### Phase 3. Settings UI Controls

Owner: `design-system-ui-agent`

Tasks:

- Expand design system controls:
  - `SettingsNumber`
  - `SettingsToggle`
  - `SettingsSegmented`
  - `SettingsQuad`
  - `SettingsAlignmentMatrix`
  - `SettingsShadow`
  - `SettingsRadius`
  - `SettingsTokenPicker`
  - `SettingsGradient`
  - `SettingsStrokeSide`
  - `SettingsStrokePattern`
  - `SettingsStrokeStack`
  - `SettingsStatePreviewStack`
  - `SettingsVariablesStylesStack`
  - `SettingsVariantProperty`
- Update `SettingsSelect`, `SettingsRadio`, `SettingsColor` to support compact layout, disabled state, help text hidden by default, and mixed values.
- Keep UI concise and avoid exposing implementation metadata.

Artifacts:

- `tools/design-editor/src/design-system/SettingsNumber.tsx`
- `tools/design-editor/src/design-system/SettingsToggle.tsx`
- `tools/design-editor/src/design-system/SettingsQuad.tsx`
- `tools/design-editor/src/design-system/SettingsAlignmentMatrix.tsx`
- `tools/design-editor/src/design-system/SettingsShadow.tsx`
- `tools/design-editor/src/design-system/SettingsRadius.tsx`
- `tools/design-editor/src/design-system/SettingsTokenPicker.tsx`
- `tools/design-editor/src/design-system/SettingsGradient.tsx`
- `tools/design-editor/src/design-system/SettingsStrokeSide.tsx`
- `tools/design-editor/src/design-system/SettingsStrokePattern.tsx`
- `tools/design-editor/src/design-system/SettingsStrokeStack.tsx`
- `tools/design-editor/src/design-system/SettingsStatePreviewStack.tsx`
- `tools/design-editor/src/design-system/SettingsVariablesStylesStack.tsx`
- `tools/design-editor/src/design-system/SettingsVariantProperty.tsx`

Current implementation evidence:

- `SettingsRadius` now renders Figma-like linked/all-corner and per-corner numeric editing for radius-section quad values, so radius controls are no longer presented as generic spacing controls.
- `SettingsTokenPicker` now renders variable/style selection with a concise token-type chip, so token-backed color/text/effect/layout controls are visually distinct from ordinary select controls while still hiding token paths and source adapter metadata.
- `SettingsPositionSizeStack` now renders Module Priority Position & Size as one coordinate, bounds, rotation, lock-ratio, and layer-order control card instead of separate generic number/pair/toggle rows.
- `SettingsAutoLayoutStack` now renders Module Priority Auto Layout as one rhythm, padding, and alignment card instead of separate row-height, quad-padding, and alignment rows.
- `SettingsTypographyStack` now renders Module Priority Typography as one text-style card with compact font, metric, alignment, case, decoration, and truncation controls.
- `SettingsFillStack` now renders Module Priority Fill as one layer card for gradient stop editing, angle, opacity, and visibility instead of separate generic gradient/number/toggle rows.
- `SettingsStrokeSide` now renders a compact visual side selector for selected-row stroke sides instead of exposing registry options as raw labels.
- `SettingsStrokePattern` now renders a dash/gap pair with a live preview swatch and maps custom dash/gap values into a preview overlay in the observer page.
- `SettingsStrokeStack` now renders Module Priority Stroke as one layer card for color, weight, style, side, position, join, cap, and dash/gap editing instead of disconnected generic rows.
- `SettingsStatePreviewStack` now renders Module Priority interaction state preview as one public state card for Default, Hover, Active, Selected, and Disabled choices instead of a generic segmented row.
- `SettingsEffectStack` now renders Module Priority Effects as a single layer-effects control surface for drop shadow tuple editing, layer opacity, blend mode, and background blur instead of a loose list of generic fields.
- `SettingsVariablesStylesStack` now renders Module Priority Variables & Styles as one public token card for Surface, Type, Effect, and Spacing choices instead of disconnected token picker rows.
- `SettingsVariantProperty` now renders component property options as compact pill controls instead of a generic select, matching the Figma idea that variant properties are component-level choices.
- `DesignControlsPanel` routes `token-picker` and radius-section `quad` controls through these dedicated components and keeps preview updates on the existing reversible design property preview path.
- `DesignControlsPanel` routes `variant-property` controls through `SettingsVariantProperty`, while boolean component properties continue to use concise toggles.

### Phase 4. Design Settings Panel Rewrite

Owner: `settings-panel-agent`

Tasks:

- Rewrite `DesignControlsPanel.tsx` to render property sections from the new registry.
- Add selection summary without internal anatomy labels.
- Add section accordions or compact tabs.
- Show only relevant sections for current selection.
- Keep disabled controls visible only when they explain a user-relevant unavailable action; otherwise hide.

Artifacts:

- `tools/design-editor/src/panels/DesignControlsPanel.tsx`
- `tools/design-editor/src/panels/SelectionSummary.tsx`
- `tools/design-editor/src/panels/DesignPropertySection.tsx`

### Phase 5. Preview Adapter Expansion

Owner: `preview-adapter-agent`

Tasks:

- Convert structured property values to preview operations.
- Support CSS variable, inline style, class toggle, and attribute operations.
- Support compound operations for shadow, radius, quad spacing, stroke sides, and gradients.
- Ensure status messages never show operation ids or adapter names.

Artifacts:

- `tools/design-editor/src/settings-model/designPropertyPreviewAdapter.ts`
- `tools/design-editor/src/preview/previewMessages.ts`
- `tools/design-editor/src/source/sourceCandidateModel.ts`

### Phase 6. Selection and Functional Controls

Owner: `selection-interaction-agent`

Tasks:

- Extend preview click selection to distinguish component, container, text, state, and repeated item targets.
- Add select-parent/select-child actions.
- Keep component tree simple and user-facing.
- Add preview overlay handles based on capabilities.
- Add state preview selector where supported.

Artifacts:

- `tools/design-editor/src/anatomy/anatomyTypes.ts`
- `tools/design-editor/src/anatomy/modulePriorityAnatomy.ts`
- `tools/design-editor/src/preview/PreviewFrame.tsx`
- `tools/agent-runtime-observer/src/design-preview-host/RuntimeDesignBridge.tsx`

Current implementation evidence:

- `tools/design-editor/src/anatomy/modulePriorityAnatomy.ts` now exports anatomy graphs for all currently promoted observer components.
- `tools/design-editor/src/anatomy/selectionNavigationModel.ts` derives parent, first-child, and sibling navigation targets from the editable anatomy graph while returning only public display labels to the UI.
- `tools/design-editor/src/anatomy/selectionActionModel.ts` derives preview-safe selected-element actions and structural proposal preview operations from the selected target.
- `targetBySelector` maps preview host `data-component`/`data-slot` selections back to editable target kinds.
- `DesignControlsPanel` renders concise selection navigation and selected-element action controls near the selection summary; implementation ids remain hidden in default UI.
- Preview-host smoke verifies evidence timeline cell selection, runtime/static correlation container selection, system status strip text selection, parent/child/next/previous navigation across status strip element targets, and preview-safe highlight/structural proposal actions.
- The default UI still uses public labels such as `Status Value · Text` rather than raw anatomy target ids.

### Phase 7. MCP and Source Candidate Contract

Owner: `mcp-contract-agent`

Tasks:

- Extend MCP editable model to expose selection capabilities and property registry snapshots.
- Export source candidates from structured design properties.
- Preserve approval-gated source apply.
- Keep non-UI metadata in artifacts, not default panels.

Artifacts:

- `artifacts/mcp/collab-agent-mcp/src/design-editor/app-adapter.ts`
- `artifacts/mcp/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts`
- `tools/design-editor/src/mcp/toolTypes.ts`

Current implementation evidence:

- `tools/design-editor/src/source/sourceGuardrailModel.ts` classifies preview operations into `safe-css-variable`, `token-reference`, `responsive-layout-review`, `structural-review`, or `blocked`.
- `tools/design-editor/src/source/sourceCandidateModel.ts` maps structural proposal attributes to blocked `structural-review` candidates with `sourceApplyAllowed: false`.
- `tools/design-editor/src/source/sourceCandidateModel.test.ts` verifies token-reference candidates preserve `tokenPath`, stay approval-required, and carry `token-reference-preserved` guardrails.
- `tools/design-editor/src/source/sourceCandidateModel.test.ts` verifies structural proposals remain blocked, high-risk, and coordinator-approval gated.
- `source-candidates.json` and `source-candidate-plan.json` require guardrail metadata at candidate/operation level.
- Work packet generation merges guardrail checks into validation gates while keeping `sourceApplyAllowed: false`.
- Work packet generation now groups mapped source candidates by node, mapping bucket, and source adapter so token-reference candidates do not get merged into generic CSS-variable packets.
- Source candidate validators now require token-reference candidates/operations to keep non-empty `tokenPath`, use `sourceAdapter=token-reference`, and carry `token-reference-preserved` checks.
- Work packet, merge proposal, and merge apply report validators now fail if a packet containing tokenPath operations loses the token-reference source adapter.
- `tools/agent-runtime-observer/scripts/apply-source-candidate-merge.mjs` now copies `tokenPath` into `source-apply-work-packets.json` operations when coordinator-approved source-candidate merge is explicitly applied.
- `tools/agent-runtime-observer/scripts/apply-source-apply-work-packets.mjs` now carries `tokenPath` into source apply work dry-run/apply/revert reports for token-reference operations.
- `resources/plan/design/editor-model/source-apply-work-report.schema.json` allows `tokenPath` on source apply work operation reports so token provenance can remain visible past the source-apply dry-run gate.
- `resources/plan/design/editor-model/design-queue-snapshot.schema.json` now accepts the queue snapshot assertions used by current run artifacts: `mcpQueueWrite`, `sourceApplyRemainsApprovalGated`, and `queueResetForGatewayDesignPrompt`.
- `tools/design-editor/scripts/smoke-source-candidate-token-merge.mjs` verifies a temporary coordinator-approved token merge preserves `tokenPath` into `source-apply-work-packets.json`, the subsequent source-apply-work dry-run report, and the source-apply-work revert dry-run report without changing application source files.
- `tools/design-editor/scripts/smoke-source-apply-work-execution.mjs` creates a temporary approval-gated run, performs real bounded CSS variable source apply across multiple packets, includes a token-reference operation with `tokenPath`, performs the matching revert, verifies `styles.css` returns to its original content, and removes the temporary run.
- `tools/design-editor/scripts/smoke-post-apply-validation-bridge.mjs` verifies that current source execution smoke can be paired with current preview/UI smoke, the tool shell smoke, the preview-host smoke, the property adapter capability matrix, and existing pilot post-apply visual evidence: executed visual audit, source-applied score delta, interpretable score comparison, no failed audit checks, current Design settings control evidence, default diagnostics hidden by shell evidence, preview-host implementation metadata hidden, complete typography capability coverage for this run, and approval-gated component property mapping.
- `tools/design-editor/src/source/structuralProposalReviewModel.ts` exports blocked structural candidates into a review-only artifact that exposes no source operations.
- `tools/design-editor/scripts/smoke-structural-proposal-review.mjs` verifies a structural proposal can be exported as `structural-proposal-review-smoke.json` while keeping source apply disabled and application source files unchanged.
- `tools/design-editor/src/source/sourceStructureMapModel.ts` converts structural-review candidates into read-only source structure map entries that check stable selector anchors against React source text while exposing no source operations.
- `tools/design-editor/scripts/smoke-source-structure-map.mjs` exports `source-structure-map.json` for the selected module detail structural proposal and verifies selector anchors exist in source, source operation count is zero, source apply remains disabled, and application source is unchanged.
- `resources/plan/design/editor-model/source-structure-map.schema.json` records the source structure map contract so later coordinator packets can consume anchor evidence before approving concrete React/source operations.
- `tools/design-editor/src/source/sourceStructurePacketModel.ts` combines blocked structural proposal review evidence with read-only source anchor evidence into a coordinator-facing `source-structure-packet` that requires `map-accepted-structure-to-source-operations` and still exposes zero source operations.
- `resources/plan/design/editor-model/source-structure-packet.schema.json` records the packet contract so tools can validate required coordinator action, allowed next decisions, blocked source-write actions, anchor confidence, and approval-gated source apply status.
- `tools/design-editor/scripts/smoke-source-structure-packet.mjs` exports `source-structure-packet.json` for the selected module detail proposal, verifies source anchors are found, verifies no source operations are exposed, and verifies application source remains unchanged.
- `tools/design-editor/src/source/sourceStructureDecisionPacketModel.ts` converts the coordinator-facing packet into explicit approve/defer/reject decisions for source-structure mapping while keeping approvals limited to a later operation-planning packet.
- `resources/plan/design/editor-model/source-structure-decision-packet.schema.json` records that source-structure decisions require manual coordinator action, do not write source, do not mutate source-apply work, and do not create source operations.
- `tools/design-editor/scripts/smoke-source-structure-decision-packet.mjs` exports `source-structure-decision-packet.json` and verifies approve/defer/reject options, source-operation absence, and source-apply-work safety.
- `tools/design-editor/src/source/sourceStructureOperationPlanModel.ts` turns an approved source-structure mapping decision into draft React/source operation intent with anchor checks, implementation steps, dynamic-data preservation, and a required revert strategy while keeping source apply disabled.
- `resources/plan/design/editor-model/source-structure-operation-plan.schema.json` records the operation-plan contract for draft structural operations, required revert plans, no source writes, no source-apply-work mutation, and runtime data preservation.
- `tools/design-editor/scripts/smoke-source-structure-operation-plan.mjs` exports `source-structure-operation-plan.json`, verifies the selected module detail source anchor, records a draft `remove-jsx-subtree-by-anchor` operation, and verifies application source remains unchanged.
- `tools/design-editor/src/source/sourceStructureWorkPacketModel.ts` turns reviewed structural operation plans into exact-patch-authoring packets that preserve runtime data, carry source anchors and revert requirements, and remain blocked from destructive source apply.
- `resources/plan/design/editor-model/source-structure-work-packets.schema.json` records the work-packet contract so future source-structure apply tooling can distinguish reviewed structural intent from executable patch text.
- `tools/design-editor/scripts/smoke-source-structure-work-packets.mjs` exports `source-structure-work-packets.json`, verifies the selected module detail source anchor is retained, requires exact patch authoring and revert snippets, and verifies application source remains unchanged.
- `tools/design-editor/src/source/sourceStructurePatchProposalModel.ts` captures exact before/after/revert source patch proposal text from source-structure work packets while keeping source apply blocked and requiring coordinator acknowledgement when the selected target contains runtime expressions.
- `resources/plan/design/editor-model/source-structure-patch-proposal.schema.json` records the proposal contract for exact patch text, revert snippets, source write blocking, source-apply-work blocking, and selected-target runtime expression acknowledgement.
- `tools/design-editor/scripts/smoke-source-structure-patch-proposal.mjs` exports `source-structure-patch-proposal.json`, verifies the selected module detail `proposed-action` line and revert snippet are captured, records runtime expression impact, and verifies application source remains unchanged.
- `tools/design-editor/src/source/sourceStructurePatchDecisionPacketModel.ts` converts exact structural patch proposals into manual approve/defer/reject coordinator decisions while keeping approve limited to later apply planning and creating no source apply packet.
- `resources/plan/design/editor-model/source-structure-patch-decision-packet.schema.json` records the patch decision contract, including runtime expression acknowledgement, source write blocking, source-apply-work blocking, and no source-apply-packet creation.
- `tools/design-editor/scripts/smoke-source-structure-patch-decision-packet.mjs` exports `source-structure-patch-decision-packet.json`, verifies approve/defer/reject choices, verifies runtime expression impact is acknowledged by the approve option, and verifies application source remains unchanged.
- `tools/design-editor/src/source/sourceStructureApplyPlanModel.ts` converts patch decision/proposal evidence into a non-executable apply/revert plan with blocked command shapes, required approval evidence, runtime expression acknowledgement, and no source apply packet creation.
- `resources/plan/design/editor-model/source-structure-apply-plan.schema.json` records the apply-plan contract for blocked destructive commands, required approval evidence, no source writes, no source-apply-work mutation, and no source-apply-packet creation.
- `tools/design-editor/scripts/smoke-source-structure-apply-plan.mjs` exports `source-structure-apply-plan.json`, verifies apply/revert command shapes remain blocked, verifies runtime expression evidence is retained, and verifies application source remains unchanged.
- `tools/design-editor/src/source/sourceStructureApplyGuardModel.ts` turns non-executable apply plans into a separate guard report proving blocked write-source command shapes still cannot run without a future explicit source-structure approval packet.
- `resources/plan/design/editor-model/source-structure-apply-guard-report.schema.json` records the guard-report contract for non-executing apply/revert attempts, no source writes, no source-apply-work mutation, no source-apply-packet creation, and runtime expression guard retention.
- `tools/design-editor/scripts/smoke-source-structure-apply-guard.mjs` exports `source-structure-apply-guard-report.json`, records the blocked `--write-source` apply/revert command shapes as evidence only, and verifies application source remains unchanged.
- `tools/design-editor/scripts/validate-source-structure-artifacts.mjs` validates the source-structure map, packet, decision packet, operation plan, exact-patch-authoring work packets, patch proposal, patch decision, non-executable apply plan, and apply guard report as one staged coordinator workflow, including cross-references, no source operations before the operation plan, no source writes, no source-apply-work mutation, and runtime data preservation.
- `tools/design-editor/scripts/prepare-figma-settings-source-apply-inputs.mjs` now creates the current Figma settings run's `live-queue-snapshot.json`, `source-patch-plan.json`, `source-apply-approval.json`, and `source-apply-work-packets.json` from browser-verified Design settings smoke evidence while preserving the current approval phase and writing no source files.
- `tools/agent-runtime-observer/scripts/*.mjs` now resolve the repository root from the current `tools/agent-runtime-observer` package location, so source apply dry-run and visual/score scripts read the active `collab-mono` run artifacts instead of the parent `front` directory.
- Current-run source apply dry-run now produces `source-apply-work-report.json` with `mode=dry-run`, `status=blocked-pending-approval`, `destructiveWriteAllowed=false`, and 24 planned CSS variable operations, proving the generated source inputs are readable while destructive apply remains blocked.
- `tools/agent-runtime-observer/scripts/export-current-source-apply-approval-decision.mjs` now exports a current-run `current-source-apply-approval-decision-packet.json` that gathers source patch plan, source apply work packets, source apply work evidence, post-apply readiness, and completion audit evidence into coordinator decisions or completed post-apply state without mutating approval state or writing source files.
- The same current-run approval exporter can write a non-mutating `source-approval-update-proposal.json` for `approve-apply` or another selected decision, and `tools/agent-runtime-observer/scripts/apply-source-approval-update-proposal.mjs` can dry-run that proposal into `source-approval-update-apply-report.json` while keeping `source-apply-approval.json` pending.
- `tools/agent-runtime-observer/scripts/validate-current-source-apply-approval-decision.mjs` now validates the current-run approval decision packet, approval update proposal, approval update apply report, post-apply readiness, and approval artifact as one non-mutating state chain. It accepts both the pre-approval `pending` phase and the completed `approved`/post-apply phase.
- `tools/agent-runtime-observer/scripts/validate-design-editor-artifact-schemas.mjs` now supports a `current-source-apply` validation profile. When `current-source-apply-approval-decision-packet.json` exists, it requires the current approval, source-apply work, source-structure, label-leak, live queue, post-approval, readiness, and completion artifacts while skipping older full-run artifacts that are not expected before manual source-apply approval.
- The `current-source-apply` validation profile now treats `post-approval-execution-plan-validation-report.json` as a required mapped artifact, matching the post-apply readiness and completion audit gates.
- `tools/agent-runtime-observer/scripts/refresh-design-editor-run.mjs` now detects the active current-source-apply run profile, passes the requested run id into every child step, delegates Figma-settings source input preparation to `tools/design-editor`, skips legacy `preview-patches.json`-dependent full-run steps, avoids the legacy source-apply-work exporter that would collapse current Figma settings operations to zero, runs the current approval validator, runs the post-approval execution plan validator, refreshes post-apply readiness and plan completion audits, and finishes with schema validation while keeping destructive source apply blocked unless explicit approval/apply flags are supplied.
- `resources/plan/design/editor-model/source-patch-plan.schema.json` now allows `tokenPath` on CSS variable operations so token-reference provenance remains schema-valid in current-run source patch plans.
- `resources/plan/design/editor-model/schema-validation-report.schema.json` now allows specialized boolean assertions on validation reports, enabling source-structure validation to record source-safety checks without failing the common report schema.
- `tools/agent-runtime-observer/scripts/export-post-approval-execution-plan.mjs` now includes the active run id in approval metadata dry-run/apply commands, prevents post-approval runbooks from accidentally falling back to the script's default historical run, and records `complete` plan status when approval, bounded source apply, visual audit, score movement, and validation result already exist.
- `tools/agent-runtime-observer/scripts/validate-post-approval-execution-plan.mjs` now writes `post-approval-execution-plan-validation-report.json` / `.md` and semantically checks the ordered approval runbook against current-run artifacts: stage order, gate summaries, run-scoped approval commands, blocked destructive source apply before approval or completed approved source apply after approval, current decision validation, non-mutating readiness, dynamic-data preservation, and non-mutating plan status.
- `tools/agent-runtime-observer/scripts/export-post-approval-execution-plan.mjs` now records `currentGateSummary.validation=current-approval-decision-validated` for current-source-apply runs when the current approval decision validator has passed, and `tools/agent-runtime-observer/scripts/validate-post-approval-execution-plan.mjs` rejects current-source-apply runbooks that leave validation as `not-recorded`.
- `tools/agent-runtime-observer/scripts/validate-post-approval-execution-plan.mjs` now rejects current-source-apply runbooks whose source apply work packets contain zero concrete operations, and cross-checks that `source-apply-work-report.json` covers the same operation count. This prevents the current Figma settings source apply packet from becoming an approval-ready no-op.
- `tools/design-editor/scripts/audit-post-apply-visual-validation-readiness.mjs` now consumes `post-approval-execution-plan-validation-report.json` as a first-class readiness check, so coordinator approval remains blocked unless the post-approval runbook has already proven run-scoped approval commands, blocked destructive source apply before approval or completed approved source apply after approval, and non-mutating plan status.
- `tools/design-editor/scripts/audit-figma-settings-plan-completion.mjs` now records that the post-approval execution plan validation passed, that post-apply readiness consumes it, and that the completed run has non-reverted approved source apply plus visual audit, score movement, and validation-result evidence.
- `tools/design-editor/src/source/sourceGuardrailModel.ts` classifies layer-order preview attributes as `structural-review` so stacking-order changes stay blocked until a coordinator maps them to responsive layout-safe source work.
- `tools/design-editor/src/source/sourceGuardrailModel.ts` classifies Module Priority position offset and rotation variables as `responsive-layout-review` source candidates, so transform-like Position & Size edits are not treated as ordinary low-risk CSS-variable patches before source mapping review.
- `tools/design-editor/src/source/sourceGuardrailModel.ts` classifies component property preview attributes as structural component-prop candidates with `component-property-source-mapping-required`, so variant/boolean component choices are source-trackable while remaining blocked until a component contract is approved.
- `tools/design-editor/src/source/sourceGuardrailModel.ts` classifies Module Priority state preview attributes as blocked interaction-state candidates with `interaction-state-source-mapping-required`, so temporary preview states do not become generic or executable source patches.
- `tools/design-editor/src/settings-model/modulePriorityPropertyRegistry.ts` now exposes richer Module Priority Effects controls for shadow, opacity, blend mode, and background blur; `tools/agent-runtime-observer/src/styles.css` consumes the corresponding panel surface/effect variables so preview changes are visible before any source apply packet is approved.
- `tools/design-editor/src/settings-model/propertyRegistry.test.ts` verifies `Layer order` is visible as a preview-only Position & Size control while its source candidate remains blocked, high-risk, and coordinator-gated.
- `tools/design-editor/src/settings-model/propertyRegistry.test.ts` verifies component property attributes use `sourceAdapter=component-prop`, target the component source file, and remain blocked behind coordinator approval.
- `tools/design-editor/src/settings-model/propertyRegistry.test.ts` verifies state preview attributes use `sourceAdapter=interaction-state`, remain blocked, and carry interaction-state source-mapping guardrails.
- `tools/design-editor/src/DesignEditorApp.tsx` now defaults to the `agent-runtime-observer` adapter so queue and AI variant operations do not send an empty app id when app discovery is temporarily unavailable.
- `tools/design-editor/server/spawnCollabAgentMcp.ts` resets the MCP build promise after each build attempt so deleting `artifacts/mcp/collab-agent-mcp/dist` during a local cleanup does not leave the bridge permanently connected to a missing server entry.
- `tools/design-editor/server/liveSyncCommentBridge.ts` exposes a read-only `GET /api/live-sync-comments` bridge that converts `apps/web/live-design-sync/.design-comments/comments.jsonl` entries into sanitized prompt drafts through the shared tested `liveSyncCommentDrafts` model, without exposing selector internals or mutating queue/source state.
- `tools/design-editor/src/panels/RequestQueuePanel.tsx` now renders `캔버스 코멘트` draft cards with public selection-match chips, supports a user-triggered `관련 코멘트 묶기` combined prompt for currently matched comments, and lets users explicitly copy a draft into the existing AI design request textarea before using the normal approval-gated enqueue path. Submitted requests preserve live-sync draft provenance through the existing queue `notes` field.
- `apps/web/live-design-sync/src/comment-overlay/install-comment-overlay.ts` now captures stable `data-component`, `data-slot`, and `data-state` selector parts before class/tag fallback so design review comments can be matched to component/slot targets more reliably.
- `apps/web/live-design-sync/src/file-system-access.d.ts` keeps the zero-touch live design preview typecheckable while importing the real React workspace file picker code; the preview package declares the browser File System Access API locally instead of modifying `apps/web/react`.
- `apps/web/live-design-sync/tsconfig.json` now explicitly silences TypeScript 6 `baseUrl` deprecation warnings for this preview-only package so `npm --prefix apps/web/live-design-sync run typecheck` can be used as a stable validation command.
- `tools/design-editor/src/live-sync/liveSyncCommentDrafts.ts` now uses stable selector anchors as internal matching hints while keeping selector details out of prompt text and visible cards.
- `tools/design-editor/src/panels/BatchPlannerPanel.tsx` now surfaces queued request evidence, provenance notes, and public component target labels before grouped execution is planned.
- `artifacts/mcp/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts` now includes a read-only `designEditor.planBatch` note when selected queue requests carry live-sync comment evidence, without changing source apply or automatic queue mutation behavior.
- Source writes remain unavailable from the design editor preview path.

### Phase 8. Tests and Visual Safeguards

Owner: `validation-agent`

Tasks:

- Update smoke tests to verify:
  - Design settings sections render by selection type.
  - Internal ids do not leak.
  - Selection changes property sections.
  - Preview operations apply for each major section.
  - Unsupported properties are hidden or clearly disabled.
- Add unit tests for registry filtering and preview operation generation.
- Add screenshots for default, component selection, text selection, state selection, and variant preview.

Artifacts:

- `tools/design-editor/scripts/smoke-shell.mjs`
- `tools/design-editor/scripts/smoke-preview-host.mjs`
- `tools/design-editor/src/settings-model/*.test.ts`

Current implementation evidence:

- `tools/design-editor` now has a `test` script backed by Vitest.
- `tools/design-editor/src/settings-model/propertyRegistry.test.ts` verifies selection-kind filtering, hidden `source-mapping-required` controls, compound quad spacing preview operations, percent normalization, and token-picker preview values with approval-gated token-reference metadata.
- `tools/design-editor/src/anatomy/selectionNavigationModel.test.ts` verifies public-label parent/sibling/child navigation derived from editable anatomy graphs.
- `tools/design-editor/src/anatomy/selectionActionModel.test.ts` verifies preview-safe selected-element actions and blocked structural proposal source candidates.
- `tools/design-editor/scripts/smoke-figma-settings-controls.mjs` now verifies the dedicated Module Priority Position & Size stack renders with public labels, hides raw position ids/CSS variables, and applies W/H, lock ratio, X/Y, rotation, and layer order into the observer iframe.
- `tools/design-editor/scripts/smoke-figma-settings-controls.mjs` now verifies the dedicated Module Priority Auto Layout stack renders with public labels, hides raw auto-layout ids/CSS variables, and applies row height, averaged cell padding, and alignment into the observer iframe.
- `tools/design-editor/src/settings-model/propertyRegistry.test.ts` verifies manual Module Priority Auto Layout edits switch conflicting density, spacing-token, and text-align presets to `Custom`, so whole-panel preview requests preserve the user's direct row height, padding, and alignment edits.
- `tools/design-editor/scripts/smoke-figma-settings-controls.mjs` now verifies the dedicated Module Priority Typography stack renders with public labels, hides raw typography ids/CSS variables, and applies font family, weight, line height, paragraph spacing, letter spacing, decoration, and truncation into the observer iframe.
- `tools/design-editor/scripts/smoke-figma-settings-controls.mjs` verifies a real preview target selection renders dedicated Radius and TokenPicker controls while hiding token paths, source adapters, CSS variables, and raw property ids.
- `tools/design-editor/scripts/smoke-figma-settings-controls.mjs` now verifies the dedicated Module Priority Fill stack renders with public labels, hides raw fill ids/CSS variables, and applies fill opacity plus preview-only fill visibility in the observer iframe.
- `tools/design-editor/src/settings-model/propertyRegistry.test.ts` verifies `data-fill-visible="false"` remains an enabled attribute operation, matching the observer CSS contract for hiding selected-row fill without dropping the preview state.
- `tools/design-editor/scripts/smoke-figma-settings-controls.mjs` also verifies Module Priority Stroke renders through a dedicated `SettingsStrokeStack` public layer card, hides implementation metadata, applies `data-stroke-side`, `data-stroke-position`, `data-stroke-join`, `data-stroke-cap`, `data-stroke-pattern`, dash/gap variables, and renders a repeating-gradient stroke overlay in the observer iframe.
- `tools/design-editor/scripts/smoke-figma-settings-controls.mjs` now verifies the dedicated Module Priority Effects stack renders with public labels, hides raw effect ids/CSS variables, and applies drop shadow blur, opacity, blend mode, and background blur into the observer iframe.
- `tools/design-editor/scripts/smoke-figma-settings-controls.mjs` now verifies the dedicated Module Priority Variables & Styles stack renders public Surface, Type, Effect, and Spacing token controls while hiding token ids, token paths, and CSS variable/source metadata.
- `tools/design-editor/scripts/smoke-figma-settings-controls.mjs` now verifies the dedicated Module Priority State preview stack renders public state choices, hides raw `module-state-preview` and `data-preview-state` internals, and applies the Active state into the observer iframe.
- `tools/design-editor/scripts/smoke-figma-settings-controls.mjs` now verifies Module Priority Component Properties render as dedicated variant/toggle controls, hide registry/data-attribute internals, and apply density, tone, rank visibility, and selected-row emphasis into the observer iframe.
- `tools/design-editor/scripts/smoke-figma-settings-controls.mjs` now exports Phase 8 screenshot evidence for default, text selection, component selection, state preview, variant preview, and final dedicated-controls states through `result.screenshotPaths`.
- `tools/design-editor/scripts/audit-design-settings-label-leaks.mjs` now fans in shell, preview-host, dedicated-control, and post-apply bridge smoke reports to provide a fast label-leak gate for hidden implementation metadata without reopening Playwright.
- `tools-design-editor-preview-host-smoke.json` now records `runtimeOverviewDedicatedControlsVisible`, `aiVariantsGenerated`, and `aiVariantPreviewApplied` as passing evidence for the combined preview selection, dedicated settings controls, and AI queue path.
- `tools/design-editor/scripts/smoke-source-structure-packet.mjs` verifies structural proposals can be promoted from review/map evidence into a coordinator-facing source-structure packet without exposing source operations or changing application source.
- `tools/design-editor/scripts/smoke-source-structure-decision-packet.mjs` verifies source-structure packets can produce manual approve/defer/reject coordinator choices without writing source, mutating source-apply work, or generating source operations.
- `tools/design-editor/scripts/smoke-source-structure-operation-plan.mjs` verifies approved source-structure mapping evidence can produce a review-only draft source operation with a required revert plan while preserving runtime data and leaving application source unchanged.
- `tools/design-editor/scripts/smoke-source-structure-work-packets.mjs` verifies reviewed structural operations can become exact-patch-authoring work packets while preserving runtime data, requiring revert snippets, and leaving destructive source apply blocked.
- `tools/design-editor/scripts/smoke-source-structure-patch-proposal.mjs` verifies exact before/after/revert patch proposal text can be captured from source anchors without changing application source or mutating source-apply work.
- `tools/design-editor/scripts/smoke-source-structure-patch-decision-packet.mjs` verifies exact patch proposals can produce manual approve/defer/reject coordinator choices without writing source, mutating source-apply work, or creating source apply packets.
- `tools/design-editor/scripts/smoke-source-structure-apply-plan.mjs` verifies patch decision/proposal evidence can produce a non-executable apply plan while all destructive apply/revert command shapes remain blocked.
- `tools/design-editor/scripts/smoke-source-structure-apply-guard.mjs` verifies blocked structural apply/revert command shapes remain non-executing evidence and cannot become source writes without a future explicit source-structure approval packet.
- `tools/design-editor/scripts/validate-source-structure-artifacts.mjs` verifies the full source-structure artifact chain is internally consistent and remains source-safe before a later source-apply path can consume it.
- Unit tests complement shell/preview smoke by checking registry and adapter behavior without browser timing or MCP bridge dependencies.

## 8. Evidence-First Parallel Agent Architecture

Use the Harness Feature Evidence Discovery Pattern before implementation. The selected architecture for this plan is `fan_out_fan_in` for discovery, nested `expert_pool` for bounded specialist review, and `generator_validator` for post-synthesis validation. Runtime A2A is rejected for this phase because the work can be collected, synthesized, and validated inside one local development context.

### 8.1 Architecture Decision Packet

Every implementation loop must start by recording a short architecture decision packet. This prevents the design editor work from becoming either a broad UI rewrite without evidence or an unbounded parallel task split.

| Field | Required Meaning For This Plan |
|---|---|
| `phaseIntent` | Evidence discovery, feature planning, implementation, validation, or hardening for the design editor settings work. |
| `candidatePatterns` | At minimum compare `pipeline`, `fan_out_fan_in`, `expert_pool`, `generator_validator`, and `supervisor`. |
| `selectedPattern` | Use `fan_out_fan_in` for discovery, `pipeline` for dependent migration steps, and `generator_validator` for final verification. |
| `selectionRationale` | Explain why the selected pattern fits the current evidence, owner boundary, workflow shape, and UI/source risk. |
| `subagentUse` | Allowed for discovery and independent implementation lanes; limited when files or contracts overlap. |
| `parallelismLimit` | Maximum 5 discovery reviewers or 4 implementation lanes unless the coordinator reduces the cap because of file overlap. |
| `qualitySpeedTokenTradeoff` | Parallel discovery is worth the overhead when UI, adapter, selection, source, and validation evidence can be collected independently. |
| `aggregationRule` | Reviewers produce evidence packets; the coordinator merges them into one accepted scope and rejects conflicting or ownerless work. |
| `synthesisOwner` | `design-editor-coordinator` owns synthesis, conflict resolution, and final implementation dispatch. |
| `runtimeBehaviorBoundary` | Planning and local design editor behavior only; MCP source apply remains approval-gated. |
| `missingDecision` | The exact user/project decision still blocking implementation, or `none` when the next packet can proceed. |
| `nextPacket` | The next packet is either an implementation lane brief, a validation repair packet, or a targeted missing-evidence question. |

The packet is operational evidence, not runtime permission. A plan may reference
skills, artifacts, or loop profiles, but those references do not authorize MCP
source writes, lifecycle behavior, A2A execution, or public contract changes
unless a later owner-approved packet explicitly promotes that behavior.

### 8.2 Discovery Fan-Out

Before changing code in a new loop, run bounded evidence discovery in parallel. Each reviewer inspects a different surface and returns evidence only; reviewers do not edit source files.

| Reviewer | Evidence Surface | Required Output |
|---|---|---|
| `figma-property-reviewer` | Figma Design references and this plan's property sections. | Property axis gaps, unsupported controls, and priority for the next settings section. |
| `current-ui-reviewer` | `tools/design-editor/src/panels`, `design-system`, and current browser behavior. | Visible UI mismatch, metadata leakage risk, and user-facing panel changes. |
| `selection-model-reviewer` | `anatomy`, `PreviewFrame`, preview host bridge, and pointer selection behavior. | Selection target inventory and missing component/element/state distinctions. |
| `adapter-capability-reviewer` | preview operation, source candidate, MCP adapter, and approval-gated source apply contracts. | Capability matrix for preview-only, source-mappable, blocked, and approval-required properties. |
| `validation-reviewer` | smoke scripts, typecheck, label leak checks, and screenshot expectations. | Validation checklist tied to changed behavior and no-test rationale for proposal-only work. |

Discovery artifacts should be written under the active run directory:

- `resources/artifacts/design-editor/runs/<run-id>/figma-settings-evidence-ledger.md`
- `resources/artifacts/design-editor/runs/<run-id>/figma-settings-evidence-ledger.json`
- `resources/artifacts/design-editor/runs/<run-id>/selection-target-inventory.json`
- `resources/artifacts/design-editor/runs/<run-id>/property-adapter-capability-matrix.json`
- `resources/artifacts/design-editor/runs/<run-id>/parallel-dispatch-plan.md`

### 8.3 Evidence Packet Contract

Each reviewer output must be compact and machine-checkable enough for a custom tool or coordinator to consume.

| Field | Required Meaning |
|---|---|
| `claim` | The design editor fact or gap being asserted. |
| `source` | File path, browser observation, plan section, or Figma reference that supports the claim. |
| `targetComponent` | The user-facing component or element affected by the claim. |
| `targetFiles` | Files likely to change, or `none` for planning-only evidence. |
| `ownerLane` | One of the implementation agents below, or `coordinator` if the claim crosses lanes. |
| `confidence` | `high`, `medium`, or `low`; low confidence cannot open implementation without coordinator approval. |
| `validationHook` | Typecheck, smoke, label leak, unit, screenshot, or manual browser check that proves the change. |
| `userVisibleOutcome` | What the user can see or do after the change. |

The synthesis gate opens implementation only when evidence can name the selected component or element, the visible problem, the owner lane, and the validation hook. If the evidence only says a feature is plausible, open another discovery task instead of editing code.

### 8.4 Implementation Lanes

After synthesis, the coordinator may dispatch parallel implementation lanes only when file ownership is separated.

| Lane | Owner | Editable Surfaces | Parallel Rule |
|---|---|---|---|
| Schema lane | `settings-model-agent` | `settings-model` types, sections, property value contracts. | Can run with registry and UI lanes after publishing a minimal interface. |
| Registry lane | `property-registry-agent` | component registries and capability mapping. | Can run with schema lane if it does not alter shared types without coordination. |
| Control UI lane | `design-system-ui-agent` | reusable settings controls only. | Can run independently from concrete registry content. |
| Panel lane | `settings-panel-agent` | `DesignControlsPanel`, section rendering, selection summary. | Waits for stable schema names; owns final panel composition. |
| Preview lane | `preview-adapter-agent` | preview operation conversion and messages. | Can run after property value contracts are known. |
| Selection lane | `selection-interaction-agent` | anatomy model, preview click selection, overlay handles. | Can run in parallel if output conforms to `DesignSelection`. |
| MCP/source lane | `mcp-contract-agent` | MCP adapter and source candidate contracts. | Runs after registry shape stabilizes; source apply remains approval-gated. |
| Validation lane | `validation-agent` | smoke scripts, unit tests, label leak checks, screenshot checks. | Starts early with expected behavior tests and finalizes after all lanes integrate. |

Parallel implementation must stop and return to synthesis when two lanes need the same file, public type, preview message contract, source apply behavior, or MCP contract. Do not resolve those conflicts by majority vote; the coordinator narrows the scope or serializes the work.

### 8.5 Generator-Validator Gate

After implementation lanes merge locally, validation must be independent from the lane that generated the change.

Validation minimum:

- `npm --prefix tools/design-editor run typecheck`
- `npm --prefix tools/design-editor run test`
- `npm --prefix tools/design-editor run build`
- `npm --prefix tools/design-editor run smoke:shell`
- `npm --prefix tools/design-editor run smoke:figma-settings-controls`
- `npm --prefix tools/design-editor run smoke:preview-host`
- `npm --prefix tools/design-editor run audit:design-settings-label-leaks -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/design-editor run prepare:figma-settings-source-apply-inputs -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/design-editor run audit:figma-settings-plan-completion -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/design-editor run audit:post-apply-visual-validation-readiness -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/agent-runtime-observer run typecheck` when preview host or observer bridge files change

The validator must check both behavior and absence of unwanted UI exposure:

- Design settings exposes user-facing sections, not registry ids, adapter names, source file paths, or anatomy labels.
- Selection changes the available sections for component, container, text, state, and repeated-item targets.
- Preview operations update the rendered screen without changing source files.
- Source candidates are generated only behind approval-gated flows.

### 8.6 Parallelization Rules

- Phases 1 and 2 can begin together if the coordinator publishes a minimal property interface first.
- Phase 3 can proceed independently from concrete registry content.
- Phases 4 and 5 should integrate after Phase 1 interface stabilizes.
- Phase 6 can run in parallel as long as selection output follows `DesignSelection`.
- Phase 7 should run after the registry shape is stable.
- Phase 8 starts early with expected behavior tests and finalizes after implementation.
- Parallel review is allowed only when reviewers inspect different evidence surfaces.
- Parallel implementation is allowed only when lanes edit different files or explicitly agreed non-overlapping exports.
- Public payload, MCP source apply, approval behavior, and preview host bridge contracts remain serialized behind coordinator approval.
- Each parallel phase must name `parallelismLimit`, `aggregationRule`, `synthesisOwner`, and a stop condition before work starts.

### 8.7 Phase-To-Workflow Generation Gate

Before the next implementation loop starts, convert the current request into a
bounded workflow decision. This gate prevents the design settings plan from
silently becoming an unbounded multi-agent run.

Required sequence:

```text
prompt or plan request
  -> architecture selection evidence
  -> quality/speed/token trade-off
  -> collaboration topology
  -> workflow generation decision
  -> anti-pattern guardrail check
  -> bounded workflow plan
```

| Field | Required Meaning For This Design Editor Loop |
|---|---|
| `promptIntent` | The user-facing design-editor task, such as settings redesign, source candidate planning, preview selection repair, or validation hardening. |
| `inferredPhase` | Evidence discovery, feature planning, implementation, validation, or hardening. |
| `selectedArchitecturePattern` | `fan_out_fan_in` for independent review, `pipeline` for dependent migration, `generator_validator` for validation, or `supervisor` only after lifecycle/budget controls are accepted. |
| `selectionEvidence` | Concrete surfaces that justify the pattern: Figma property refs, current UI behavior, preview bridge behavior, MCP/source candidate contract, run artifacts, or validation gaps. |
| `collaborationTopology` | Sequential, bounded parallel, generator/validator, delegated, or hierarchical. |
| `parallelismLimit` | Maximum reviewer/worker count, or `1` for serial work. |
| `aggregationRule` | How reviewer or worker outputs become one accepted implementation slice. |
| `synthesisOwner` | The coordinator that resolves conflicts and writes the final dispatch decision. |
| `antiPatternGuardrails` | Block document-only progress, raw id leakage, ownerless source mutation, lifecycle/A2A promotion without controls, and tests that do not prove changed behavior. |
| `runtimeBehaviorBoundary` | `local-preview-only`, `planning-artifact-only`, `approval-gated-source-candidate`, or a later explicitly approved stronger boundary. |
| `nextPacket` | Implementation lane brief, validation repair packet, evidence task, hardening proposal, or targeted user question. |

Pattern selection rules:

- Use `fan_out_fan_in` when UI, selection, adapter, MCP/source, and validation
  evidence can be reviewed independently.
- Use `pipeline` when a step depends on a public type, schema, or preview
  message contract from an earlier step.
- Use `generator_validator` when a generated artifact, schema, smoke test, or
  source candidate packet must be independently checked.
- Use `supervisor` only when the work becomes long-running or runtime-managed
  and includes budget, stop condition, rollback, aggregation, and tool-boundary
  controls.
- Keep `expert_pool` nested under an allowed top-level pattern; expert outputs
  are evidence and cannot approve source writes or non-owned module behavior.

Parallel work is allowed only when outputs are independent and the packet names
the worker cap, aggregation rule, synthesis owner, stop condition, and conflict
rule. Shared public types, preview protocol messages, MCP tool schemas, source
apply behavior, approval state, global tokens, and validation gates must be
serialized.

### 8.8 Current Next-Loop Architecture Decision

For the next design-editor settings loop, select this default architecture until
new evidence changes it:

| Decision | Value |
|---|---|
| `phaseIntent` | Implementation and validation continuation for Figma-informed Design settings. |
| `selectedPattern` | `pipeline` for shared contracts, with bounded parallel lanes after type/schema freeze. |
| `nestedPattern` | `expert_pool` for read-only evidence review across UI, selection, adapter, source, and validation surfaces. |
| `validationPattern` | `generator_validator` after each local implementation slice. |
| `parallelismLimit` | 4 implementation lanes after contract freeze; 5 read-only reviewers during discovery. |
| `qualitySpeedTokenTradeoff` | Parallelism improves speed only after shared contracts are frozen; before that, serial contract work avoids rework. |
| `aggregationRule` | The coordinator accepts only evidence-backed lane outputs and serializes any conflict over public types, preview messages, MCP schemas, source apply gates, or design token contracts. |
| `runtimeBehaviorBoundary` | Local preview and approval-gated planning artifacts only. Source writes remain blocked unless a coordinator-approved source apply packet is produced in a later loop. |
| `missingDecision` | `none` for preview/source-candidate metadata; token persistence writer still requires a separate approval/apply decision. |

### 8.9 Harness Evidence Discovery Pattern Applied To This Loop

The user-provided Harness Feature Evidence Discovery Pattern should be treated
as the operating pattern for the next design-editor loop. It is especially
useful here because the requested feature crosses four surfaces:

- `tools/design-editor` owns the interactive editor shell, selection UX,
  settings controls, prompt queue, and local preview operations.
- `tools/agent-runtime-observer` owns the rendered preview host, stable
  selectors, runtime data preservation, and app-specific component anatomy.
- `artifacts/mcp/collab-agent-mcp` owns adapter-backed artifact reads/writes,
  queue/export tools, and source-candidate promotion contracts.
- `apps/web/live-design-sync` owns the external design-canvas feedback bridge,
  comment overlay anchors, build/push workflow, and zero-touch preview sync for
  design review surfaces.

Use this phase architecture decision before the next code slice starts:

| Decision Field | Selected Value |
|---|---|
| `phaseIntent` | Evidence-backed implementation continuation for design settings, selection, prompt queue, source-candidate export, and live design feedback integration. |
| `candidatePatterns` | `pipeline`, `fan_out_fan_in`, `expert_pool`, `generator_validator`, and `supervisor` were considered. |
| `selectedPattern` | `fan_out_fan_in` for evidence discovery; `pipeline` for contract-dependent implementation; `generator_validator` for validation and artifact checks. |
| `nestedPattern` | `expert_pool` for bounded reviewers with separate evidence surfaces. |
| `rejectedPattern` | Runtime A2A and `supervisor` are rejected for this phase because lifecycle, budget, rollback, and runtime worker controls are not needed for local evidence and implementation. |
| `parallelismLimit` | 5 read-only reviewers; 4 implementation lanes after shared contracts freeze; 1 for protocol/schema/source-approval gates. |
| `qualitySpeedTokenTradeoff` | Parallel review reduces elapsed time only when reviewers inspect different surfaces. Shared contracts are serialized to avoid rework and source-safety regressions. |
| `aggregationRule` | Reviewer outputs become one coordinator-owned dispatch packet. Conflicts over ownership, schema, preview protocol, MCP payload, dynamic-data policy, or source apply are serialized. |
| `synthesisOwner` | `design-editor-coordinator`. |
| `runtimeBehaviorBoundary` | Local preview, generated artifacts, and approval-gated source-candidate planning. No source file mutation from ordinary design controls. |
| `nextPacket` | Create or update a run-level `parallel-dispatch-plan.md`, then execute the smallest implementation slice with independent generator/validator checks. |

### 8.10 Parallel Speed Improvement Matrix

The following work can be parallelized because each lane has a different input
surface and can return evidence without mutating another lane's contract.

| Parallel Lane | Read/Write Scope | Output | Can Run With | Stop Condition |
|---|---|---|---|---|
| `ui-surface-reviewer` | `tools/design-editor/src/DesignEditorApp.tsx`, `panels/`, `design-system/` | default UI exposure gaps, leaked technical labels, Design settings control gaps | selection, MCP, validation, live-sync reviewers | stops if a shared public prop/type must change |
| `selection-anatomy-reviewer` | `tools/design-editor/src/anatomy/`, observer preview selectors | target inventory, missing stable selectors, dynamic-data policy gaps | UI, MCP, validation reviewers | stops if target promotion needs app source edits |
| `mcp-source-reviewer` | `artifacts/mcp/collab-agent-mcp/src/design-editor/`, `src/tools/design-editor-tools.ts`, source-candidate artifacts | adapter capability matrix, source-candidate promotion status, approval gate risks | UI, selection, validation reviewers | stops if MCP input/output schema changes |
| `live-sync-reviewer` | `apps/web/live-design-sync/`, comment overlay, build-and-sync flow | canvas feedback workflow evidence, comment anchor compatibility, design review integration gaps | UI and validation reviewers | stops if sync workflow requires app source mutation |
| `validation-reviewer` | smoke scripts, schema validators, generated run artifacts | generator/validator checklist and missing proof | all read-only reviewers | stops if no changed behavior can be named |

Implementation can be parallelized only after the coordinator freezes the shared
payloads. Use this dispatch table:

| Implementation Lane | Parallel Safety | Allowed Files | Serial Dependency |
|---|---|---|---|
| settings control UI | parallel-safe | `tools/design-editor/src/design-system/`, section renderer helpers | waits for `DesignProperty` names if adding new control types |
| prompt queue UI | parallel-safe | `tools/design-editor/src/panels/RequestQueuePanel.tsx`, queue store helpers | waits if MCP queue payload changes |
| selection actions | conditional | `tools/design-editor/src/anatomy/`, `PreviewFrame.tsx` | waits if preview message protocol changes |
| MCP artifact export | conditional | `artifacts/mcp/collab-agent-mcp/src/design-editor/`, `src/tools/design-editor-tools.ts` | waits for schema/payload freeze |
| live design feedback bridge | parallel-readonly first, then conditional | `apps/web/live-design-sync/` | waits if it must share design-editor request or queue schemas |
| validation | parallel-readonly first, final serial fan-in | smoke scripts, schema validators, run evidence | final fan-in after all changed surfaces are known |

### 8.11 Current Continuation Packets

Use these packets to continue work without re-reading the full design history.
The coordinator may run the read-only packets in parallel, then synthesize one
implementation scope.

| Packet | Pattern | Owner | Goal | Evidence Output |
|---|---|---|---|---|
| `figma-settings.current-ui-audit` | `fan_out_fan_in` reviewer | `ui-surface-reviewer` | Verify that Design settings shows only user-facing property controls and no implementation labels. | `ui-exposure-audit.md` plus label-leak assertions. |
| `figma-settings.selection-target-audit` | `fan_out_fan_in` reviewer | `selection-anatomy-reviewer` | Confirm pointer-selected components/elements map to stable anatomy targets and safe actions. | `selection-target-inventory.json`. |
| `figma-settings.source-candidate-audit` | `fan_out_fan_in` reviewer | `mcp-source-reviewer` | Verify token, structural, layout, and CSS-variable candidates remain approval-gated through MCP export and dry-run promotion. | `property-adapter-capability-matrix.json`, source-candidate validation report, `source-candidate-token-merge-smoke.json`, and `source-apply-work-execution-smoke.json`. Completed for token/structural guardrail validation, token persistence writer smoke, and bounded multi-packet source apply/revert execution with tokenPath provenance. |
| `figma-settings.live-sync-audit` | `fan_out_fan_in` reviewer | `live-sync-reviewer` | Decide how canvas comments and external design review should feed the design-editor queue without coupling to app source. | `live-sync-feedback-bridge-audit.md`. |
| `figma-settings.dispatch-synthesis` | synthesis | `design-editor-coordinator` | Merge reviewer outputs into one bounded implementation packet and serial gates. | `parallel-dispatch-plan.md`. |
| `figma-settings.implementation-slice` | `pipeline` | selected lane owners | Implement only the accepted scope after shared payloads freeze. | changed source files and updated run artifacts. |
| `figma-settings.validation-fan-in` | `generator_validator` | `validation-agent` | Independently verify the generated code/artifacts. | test, smoke, build, schema, and label-leak evidence. |

For the current continuation request, treat the attached Harness Feature
Evidence Discovery Pattern as the active phase selector:

1. Run `ui-surface-reviewer`, `selection-anatomy-reviewer`,
   `mcp-source-reviewer`, `live-sync-reviewer`, and `validation-reviewer` as
   read-only reviewers when the surfaces are independent.
2. Let `design-editor-coordinator` synthesize one accepted implementation
   slice and name any blocked serial gates.
3. Dispatch implementation in parallel only when the lane owns separate files
   and does not change shared contracts such as `DesignProperty`,
   `DesignSelection`, preview messages, MCP schemas, source-candidate payloads,
   or source-apply approval artifacts.
4. Use `generator_validator` after each slice so the builder lane and validator
   lane remain separate. Validation must include user-facing UI checks and
   source-safety checks, not only TypeScript compilation.

This means speed improvement comes primarily from parallel evidence collection
and independent UI/control work. Schema, protocol, source-approval, and live
queue mutation decisions stay serial until an explicit coordinator packet
accepts them.

Minimum validation for the next continuation slice:

```text
npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run test
npm --prefix tools/design-editor run build
npm --prefix tools/design-editor run smoke:shell
npm --prefix tools/design-editor run smoke:figma-settings-controls
npm --prefix tools/design-editor run audit:design-settings-label-leaks -- 2026-07-11-figma-settings-evidence-discovery
npm --prefix tools/design-editor run smoke:preview-host
npm --prefix tools/design-editor run smoke:source-structure-work-packets
npm --prefix tools/design-editor run smoke:source-structure-patch-proposal
npm --prefix tools/design-editor run smoke:source-structure-patch-decision-packet
npm --prefix tools/design-editor run smoke:source-structure-apply-plan
npm --prefix tools/design-editor run smoke:source-structure-apply-guard
npm --prefix tools/design-editor run validate:source-structure-artifacts
npm --prefix tools/agent-runtime-observer run design-editor:refresh-run -- 2026-07-11-figma-settings-evidence-discovery
npm --prefix tools/design-editor run prepare:figma-settings-source-apply-inputs -- 2026-07-11-figma-settings-evidence-discovery
npm --prefix tools/agent-runtime-observer run design-editor:export-current-source-apply-approval-decision -- 2026-07-11-figma-settings-evidence-discovery --decision approve-apply --with-proposal
npm --prefix tools/agent-runtime-observer run design-editor:apply-source-approval-proposal -- 2026-07-11-figma-settings-evidence-discovery
npm --prefix tools/agent-runtime-observer run design-editor:validate-current-source-apply-approval-decision -- 2026-07-11-figma-settings-evidence-discovery
npm --prefix tools/agent-runtime-observer run design-editor:validate-post-approval-plan -- 2026-07-11-figma-settings-evidence-discovery
npm --prefix tools/agent-runtime-observer run design-editor:validate-artifact-schemas -- 2026-07-11-figma-settings-evidence-discovery
npm --prefix tools/design-editor run audit:figma-settings-plan-completion -- 2026-07-11-figma-settings-evidence-discovery
npm --prefix tools/design-editor run audit:post-apply-visual-validation-readiness -- 2026-07-11-figma-settings-evidence-discovery
npm --prefix tools/agent-runtime-observer run design-editor:validate-source-structure-artifacts -- 2026-07-11-figma-settings-evidence-discovery
npm --prefix artifacts/mcp/collab-agent-mcp run build
```

Add `apps/web/live-design-sync` validation only when a slice changes the
live-sync package:

```text
npm --prefix apps/web/live-design-sync run build
node apps/web/live-design-sync/check-routes.mjs
```

### 8.12 Serial Gate Rules For This Continuation

The following decisions must stay serial even when analysis runs in parallel:

- Changing `DesignProperty`, `DesignSelection`, source-candidate, MCP tool, or
  preview message payload shapes.
- Promoting DOM-discovered or source-discovered element candidates into the
  default editable anatomy graph.
- Connecting live-sync comments directly to queue mutation or source planning.
- Persisting token references or structural proposals into source-facing work
  packets.
- Any operation that mutates `agent-runtime-observer` source files, source apply
  work packets, or approval artifacts.

If a parallel reviewer finds one of these gates, it should not continue into
implementation. It should record the gate, affected files, missing decision,
and proposed next packet for coordinator synthesis.

### 8.13 Current Follow-Up Execution Plan

The current continuation should use the attached Harness Feature Evidence
Discovery Pattern as the phase selector, but it should not become a broad
multi-agent rewrite. The requested surfaces are independent enough for
read-only review, while their write paths still share contracts that must stay
serialized.

| Phase | Selected Architecture | Parallelization Decision | Required Output |
|---|---|---|---|
| Architecture selection | `pipeline` | Serial, because it chooses the worker boundary and conflict rule. | `architecture-selection-packet.md` in the active run directory. |
| Evidence discovery | `fan_out_fan_in` with nested `expert_pool` | Parallel across UI, selection, MCP/source, live-sync, and validation reviewers. | Updated ledger claims and reviewer artifacts. |
| Dispatch synthesis | coordinator-owned `pipeline` | Serial fan-in, because conflicts over schemas or source apply must be resolved once. | Updated `parallel-dispatch-plan.md`. |
| Implementation slice | bounded lane parallelism | Parallel only when lanes own different files and no public type or protocol changes are needed. | A smallest accepted code or artifact slice. |
| Post-slice validation | `generator_validator` | Validator runs independently from the builder lane. | Typecheck, unit, smoke, schema, label-leak, and artifact parse evidence. |

For this follow-up, speed improvement should come from running these reviewers
in parallel:

- `ui-surface-reviewer`: checks whether `tools/design-editor` exposes only
  user-facing controls and hides diagnostics/source metadata.
- `selection-anatomy-reviewer`: checks whether pointer-selected elements map to
  stable public selection labels and editable capabilities.
- `mcp-source-reviewer`: checks source-candidate, work-packet, tokenPath,
  structural proposal, and approval-gated source apply evidence.
- `live-sync-reviewer`: checks `apps/web/live-design-sync` as an evidence
  bridge for canvas comments, without mutating app source or queue state.
- `validation-reviewer`: checks whether each accepted claim has a real command,
  smoke, schema, screenshot, or label-leak proof.

The coordinator may then open only one of these next implementation packets:

| Packet | When To Select | Architecture | Serial Gates |
|---|---|---|---|
| `figma-settings.post-apply-validation-hardening` | Select when source apply/revert evidence exists but the loop still needs stronger post-apply validation linkage. | `generator_validator` after a small validation-script change. | Live visual audit after a non-reverted approved source apply remains separate. |
| `figma-settings.queue-intake-bridge` | Select when live-sync comments should become queue drafts or Batch Planner evidence. | `pipeline` with `live-sync-reviewer` and `mcp-contract-agent` support. | Comment sanitization, anchor mapping, queue payload shape, provenance notes, prompt batching, and batch-plan read behavior must be frozen first. |
| `figma-settings.source-structure-packet` | Select when blocked structural proposals need concrete React/source operations. | `fan_out_fan_in` discovery, then serial source-structure approval. | No source mutation until coordinator-approved source operations and revert plan exist. |
| `figma-settings.control-coverage-extension` | Select when the next visible editor gap is a local control or registry gap. | Bounded implementation lane parallelism. | Shared `DesignProperty`, preview message, and source-candidate contracts remain serial. |

Default choice for the immediate next slice is
`figma-settings.post-apply-validation-hardening` when no new product UI request
is specified, because it improves loop quality without changing queue,
preview-protocol, MCP schema, or application runtime behavior.

### 8.14 Live Design Sync Feedback Continuation

`apps/web/live-design-sync` can improve the design-editor loop by carrying
canvas comments back into the local tool workflow, but it must stay
evidence-first. A canvas comment is external review data. It is not a command,
not an automatic queue mutation, and not a source-planning instruction until a
coordinator packet accepts the bridge contract.

Selected architecture for this continuation:

| Phase | Pattern | Parallel Speed Use | Output |
|---|---|---|---|
| Comment evidence audit | `fan_out_fan_in` with nested `expert_pool` | Run live-sync, queue, selection, and validation reviewers together because they inspect separate surfaces. | `live-sync-feedback-bridge-audit.md` or an updated evidence ledger row. |
| Bridge contract freeze | coordinator-owned `pipeline` | Serial; freezes sanitized prompt shape, anchor matching, provenance notes, and UI exposure rules. | Queue intake bridge contract and stop conditions. |
| UI/request implementation | bounded lane parallelism | Queue UI, comment draft model, and validation tests can run in parallel after the bridge contract is stable. | User-selected prompt drafts and provenance-aware request cards. |
| Validation | `generator_validator` | Validator independently checks build/typecheck/unit/route drift and label exposure. | Test/build/check-route evidence. |

Parallel-safe reviewer split:

- `live-sync-reviewer`: inspects `apps/web/live-design-sync`, comment overlay
  anchoring, sink route, static preview build, and route drift guard.
- `queue-prompt-agent`: inspects the Request Queue surface and decides how
  comment drafts appear without exposing sink internals.
- `selection-anatomy-reviewer`: verifies whether comment anchors can match
  public component/slot targets rather than unstable DOM paths.
- `mcp-contract-agent`: verifies that queue provenance can remain ordinary
  request metadata and does not require new source-apply behavior.
- `validation-agent`: prepares unit, build, route, typecheck, and label-leak
  checks.

Serial gates:

- Do not automatically enqueue every canvas comment.
- Do not treat comment text as an executable instruction.
- Do not expose raw selectors, sink file paths, or internal adapter ids in the
  default UI.
- Do not create source candidates from comments directly.
- Do not mutate `apps/web/react`, `tools/agent-runtime-observer`, queue schemas,
  MCP schemas, or approval artifacts from the live-sync bridge lane.

Current accepted first bridge behavior:

- New comments should prefer stable `data-component`, `data-slot`, and
  `data-state` anchors before falling back to class/tag paths.
- `tools/design-editor` may read open live-sync comments as sanitized prompt
  drafts.
- The user must explicitly copy a draft into the prompt composer and submit it
  through the existing queue path.
- Batch Planner may surface live-sync provenance as review evidence, but it
  must not change batch semantics or source planning.

Continuation validation when live-sync or queue intake changes:

```text
npm --prefix tools/design-editor run test
npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run build
npm --prefix apps/web/live-design-sync run typecheck
npm --prefix apps/web/live-design-sync run build
npm --prefix apps/web/live-design-sync run check:routes
```

### 8.15 Current Architecture Selection And Verified Continuation State

The current continuation has enough evidence to proceed through the selected
architecture without opening a broader redesign. Treat the user-provided
Harness Feature Evidence Discovery Pattern as the operating selector for the
next loop, but keep it scoped to design-editor and live-design-sync evidence.

Current selected architecture:

| Decision Field | Selected Value |
|---|---|
| `phaseIntent` | Continue the design-editor loop with architecture-backed evidence, live design feedback intake, and post-slice validation. |
| `selectedPattern` | `fan_out_fan_in` for evidence discovery, coordinator-owned `pipeline` for synthesis, and `generator_validator` for validation. |
| `nestedPattern` | `expert_pool` for UI surface, selection anatomy, MCP/source, live-sync, and validation perspectives. |
| `parallelismLimit` | 5 read-only reviewers; 4 implementation lanes after shared contract freeze; 1 for schema, preview protocol, queue payload, MCP schema, or source-approval gates. |
| `aggregationRule` | Parallel reviewer outputs are evidence only. The coordinator accepts one implementation packet and serializes conflicts. |
| `runtimeBehaviorBoundary` | Local preview, sanitized queue draft evidence, generated artifacts, and approval-gated source-candidate planning. No automatic source writes. |
| `nextPacketPolicy` | Select one bounded packet from `post-apply-validation-hardening`, `queue-intake-bridge`, `source-structure-packet`, or `control-coverage-extension`; do not run a broad mixed rewrite. |

Parallel speed improvement is allowed in these cases:

- Read-only evidence review across independent surfaces.
- UI/control implementation that edits only `tools/design-editor/src/design-system/`.
- Queue prompt UI work that does not change MCP queue schemas.
- Live-sync comment bridge work that reads comments as external review data and
  requires explicit user submission before queue mutation.
- Validation scaffolding that can run before final integration.

Parallel work is not allowed for these gates:

- `DesignProperty`, `DesignSelection`, preview message, MCP tool, source
  candidate, source-apply, or queue payload shape changes.
- Automatic promotion from live-sync comments to queue requests.
- Automatic promotion from queue requests or comments to source candidates.
- Any mutation of `apps/web/react`, `tools/agent-runtime-observer`, approval
  artifacts, or source apply work packets from comment intake.

Current verification snapshot, recorded on 2026-07-12:

| Command | Result | Scope |
|---|---|---|
| `npm --prefix apps/web/live-design-sync run check:routes` | pass | Confirms 13 route proxy entries match the live React app route table. |
| `npm --prefix apps/web/live-design-sync run typecheck` | pass | Confirms live-sync comment bridge and local type shims remain type-safe. |
| `npm --prefix apps/web/live-design-sync run build` | pass | Confirms the zero-touch static preview still builds. |
| `npm --prefix tools/design-editor run test` | pass | Confirms 17 files and 57 tests for design-editor model, queue, source, and selection helpers. |
| `npm --prefix tools/design-editor run typecheck` | pass | Confirms editor UI and helper contracts typecheck. |
| `npm --prefix tools/design-editor run build` | pass | Confirms the standalone tool UI builds. |
| `npm --prefix tools/design-editor run smoke:shell` | pass | Confirms the default shell hides obsolete anatomy/editable-model/diagnostic surfaces. |
| `npm --prefix tools/design-editor run smoke:figma-settings-controls` | pass | Confirms dedicated Figma-informed Design settings controls render and update preview state. |
| `npm --prefix tools/design-editor run smoke:preview-host` | pass | Confirms preview-host selection, component settings, and AI variant path remain functional. |
| `npm --prefix tools/design-editor run audit:design-settings-label-leaks -- 2026-07-11-figma-settings-evidence-discovery` | pass | Confirms public UI hides raw ids, adapter names, CSS variables, token paths, and source internals. |
| `npm --prefix tools/design-editor run validate:source-structure-artifacts` | pass | Confirms the source-structure packet/proposal/apply-plan/guard chain remains source-safe. |
| `npm --prefix tools/agent-runtime-observer run design-editor:validate-source-structure-artifacts -- 2026-07-11-figma-settings-evidence-discovery` | pass | Confirms observer-facing source-structure validation uses the active run id. |
| `npm --prefix tools/agent-runtime-observer run design-editor:validate-current-source-apply-approval-decision -- 2026-07-11-figma-settings-evidence-discovery` | pass | Confirms current approval decision evidence validates in the completed post-apply phase. |
| `npm --prefix tools/agent-runtime-observer run design-editor:validate-post-approval-plan -- 2026-07-11-figma-settings-evidence-discovery` | pass | Confirms the post-approval execution plan validates as `complete` and non-mutating. |
| `npm --prefix tools/design-editor run audit:figma-settings-plan-completion -- 2026-07-11-figma-settings-evidence-discovery` | complete | Confirms 13/13 Figma settings completion criteria are achieved. |
| `npm --prefix tools/design-editor run audit:post-apply-visual-validation-readiness -- 2026-07-11-figma-settings-evidence-discovery` | ready | Confirms missing artifacts = 0 and next actions = 0 after completed post-apply evidence. |
| `npm --prefix tools/agent-runtime-observer run design-editor:validate-artifact-schemas -- 2026-07-11-figma-settings-evidence-discovery` | pass | Confirms 37 mapped artifact validations pass with 0 failures. |

This verification allows the next loop to continue from the current completed
Figma settings artifact state. It proves the current run's approval, bounded
source apply, visual audit, score movement, completion audit, readiness audit,
and schema validation chain. It does not approve automatic batching, live-sync
comment execution, source candidates from comments, or runtime A2A behavior.

### 8.16 Live Design Feedback Evidence Discovery Packet

Use this packet when the next request involves `apps/web/live-design-sync`,
canvas comments, prompt queue intake, design-editor request batching, or
real-time preview feedback. The user-provided Harness Feature Evidence
Discovery Pattern applies directly because this work is plausible but crosses
multiple owners before a safe implementation target can be selected.

Current evidence:

- `apps/web/live-design-sync/src/comment-overlay/install-comment-overlay.ts`
  collects route, view, stable selector, CSS module hint, text, and element rect
  for a clicked preview element.
- The overlay already prefers stable `data-component`, `data-slot`, and
  `data-state` anchors before falling back to CSS path details.
- `apps/web/live-design-sync/README.md` states that comment text is external
  input data and must not be treated as executable instruction text.
- Existing validation has passed for live-sync route drift, typecheck, and
  static preview build, so the next loop can start from evidence discovery
  rather than setup repair.

Selected phase architecture:

| Decision Field | Selected Value |
|---|---|
| `phaseIntent` | Decide how live design feedback should become design-editor queue drafts, evidence attachments, or diagnostics-only notes. |
| `candidatePatterns` | `pipeline`, `fan_out_fan_in`, `expert_pool`, `generator_validator`, `supervisor`, and runtime A2A. |
| `selectedPattern` | `fan_out_fan_in` for evidence discovery, then coordinator-owned `pipeline` for bridge contract freeze. |
| `nestedPattern` | `expert_pool` for live-sync, queue prompt, selection anatomy, MCP/source, and validation reviewers. |
| `validationPattern` | `generator_validator` after a bridge or UI implementation slice. |
| `parallelismLimit` | 5 read-only reviewers; 3 implementation lanes after bridge contract freeze; 1 for queue schema, MCP schema, source-approval, and automatic batching gates. |
| `aggregationRule` | Reviewer outputs become one bridge decision. The coordinator rejects ownerless comments, unsafe queue mutation, and any source-candidate promotion without an approved source packet. |
| `synthesisOwner` | `design-editor-coordinator`. |
| `runtimeBehaviorBoundary` | External feedback evidence, sanitized prompt drafts, queue UI, and generated artifacts only. No automatic source writes or runtime A2A behavior. |
| `nextPacket` | `figma-settings.live-feedback-queue-draft-bridge` unless validation evidence shows live-sync itself is broken. |

Parallel reviewer split:

| Reviewer | Evidence Surface | Output | Stop Condition |
|---|---|---|---|
| `live-sync-reviewer` | `apps/web/live-design-sync`, comment overlay, sink route, static build flow. | Comment capture capability, anchor quality, route/build drift status. | Stop if fixing capture requires mutating the target app outside the preview package. |
| `queue-prompt-reviewer` | `tools/design-editor` queue UI, request model, batch planner UI. | How sanitized comments should appear as user-selected prompt drafts. | Stop if comments would auto-submit, auto-batch, or become source candidates. |
| `selection-anatomy-reviewer` | editable anatomy, preview target mapping, observer selectors. | Whether comment anchors can map to public component/slot/state targets. | Stop if mapping needs new public selection contracts. |
| `mcp-source-reviewer` | MCP design-editor adapter, source candidates, approval artifacts. | Whether feedback provenance can be exported without changing source apply behavior. | Stop if MCP schema or source-candidate schema must change. |
| `validation-reviewer` | live-sync checks, design-editor tests, label-leak checks, generated artifacts. | Generator-validator checklist for bridge behavior and no metadata leakage. | Stop if no changed behavior can be validated. |

Bridge contract freeze must happen before implementation. The contract must
record:

- sanitized comment text shape;
- accepted anchor priority: `data-component` -> `data-slot` -> `data-state`
  -> CSS module hint -> fallback CSS path;
- user-visible prompt draft fields;
- hidden provenance fields;
- explicit user action required before queue submission;
- batch planner behavior for comment-originated requests;
- forbidden promotions: direct source candidate, source apply, MCP write, or
  automatic batching.

Parallel implementation is allowed only after the bridge contract is frozen:

| Lane | Allowed Scope | Can Run In Parallel With | Serial Gate |
|---|---|---|---|
| `queue-ui-agent` | Prompt draft cards, selected component request composer, provenance summary. | validation scaffolding, live-sync read model. | Cannot change queue payload schema without coordinator approval. |
| `live-sync-read-model-agent` | Comment file reader, sanitizer, anchor normalization, status mapping. | queue UI and validation scaffolding. | Cannot mutate target app source or execute comment text. |
| `validation-agent` | Unit tests, route/build/typecheck commands, label-leak checks. | queue UI and read-model lanes. | Final validator runs after integration. |

Recommended next execution sequence:

1. Run the five read-only reviewers in parallel and write a short evidence
   ledger entry under the active run directory.
2. Synthesize one bridge contract for comment-to-queue draft behavior.
3. Implement only the frozen bridge slice: readable comment drafts, selected
   component context, explicit submit to queue, and provenance-hidden UI.
4. Validate with generator-validator checks:
   - `npm --prefix apps/web/live-design-sync run check:routes`
   - `npm --prefix apps/web/live-design-sync run typecheck`
   - `npm --prefix apps/web/live-design-sync run build`
   - `npm --prefix tools/design-editor run test`
   - `npm --prefix tools/design-editor run typecheck`
   - `npm --prefix tools/design-editor run build`
   - design-settings label leak audit for the active run
5. Defer automatic batching, source-candidate creation, source apply, and
   runtime A2A to separate owner-approved packets.

## 9. Migration Strategy

### Step 1. Compatibility Layer

Keep existing controls working by translating current `EditableStyleControl` to `DesignProperty`.

### Step 2. New Registry for Module Priority

Promote current properties into Figma-informed sections:

- Row height -> Auto Layout or Position & Size depending on target.
- Cell padding -> Auto Layout.
- Minimum table width -> Position & Size.
- Header/body font -> Typography.
- Selected border -> Stroke.
- Selected row fill -> Fill.

Then add missing declared properties:

- Position & Size: width, height, min width, max height, lock ratio.
- Auto Layout: direction, gap, padding top/right/bottom/left, alignment.
- Fill: color, opacity, gradient stops.
- Stroke: color, weight, sides.
- Radius: linked and per-corner radius.
- Effects: shadow and opacity.
- Variables & Styles: token picker placeholder.
- Component Properties: density/state/tone preview controls.

### Step 3. Replace Panel Renderer

Switch `DesignControlsPanel` from hard-coded `StyleControlField` rendering to `DesignPropertySection` rendering.

### Step 4. Source Candidate Integration

Ensure every preview operation can produce a source candidate or a clear blocked reason.

## 10. Acceptance Criteria

Functional:

- Users can click a component/element in preview and see relevant design sections.
- Users can edit Position & Size, Auto Layout, Typography, Fill, Stroke, Radius, Effects, Variables & Styles, and Component Properties where supported.
- Unsupported but planned properties are represented in the model and either hidden or disabled with a user-facing reason.
- Live preview applies changes without modifying source files.
- Source candidates remain approval-gated.

UX:

- Default UI does not expose raw ids, CSS variable names, source file paths, adapter names, or anatomy implementation names.
- The component tree remains simple.
- Design settings uses compact, Figma-like controls.
- Functional actions are separate from visual property controls.

Validation:

- `npm --prefix tools/design-editor run typecheck`
- `npm --prefix tools/design-editor run build`
- `npm --prefix tools/design-editor run smoke:shell`
- `npm --prefix tools/design-editor run smoke:figma-settings-controls`
- `npm --prefix tools/design-editor run audit:design-settings-label-leaks -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/design-editor run smoke:preview-host`
- `npm --prefix tools/design-editor run smoke:source-structure-work-packets`
- `npm --prefix tools/design-editor run smoke:source-structure-patch-proposal`
- `npm --prefix tools/design-editor run smoke:source-structure-patch-decision-packet`
- `npm --prefix tools/design-editor run smoke:source-structure-apply-plan`
- `npm --prefix tools/design-editor run smoke:source-structure-apply-guard`
- `npm --prefix tools/design-editor run validate:source-structure-artifacts`
- `npm --prefix tools/design-editor run prepare:figma-settings-source-apply-inputs -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/agent-runtime-observer run design-editor:validate-source-structure-artifacts -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/design-editor run audit:figma-settings-plan-completion -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/design-editor run audit:post-apply-visual-validation-readiness -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/design-editor run audit:design-settings-label-leaks -- 2026-07-11-figma-settings-evidence-discovery` passes.
- `npm --prefix tools/agent-runtime-observer run typecheck`

Architecture and evidence:

- A run-level architecture decision packet records selected pattern, parallelism limit, aggregation rule, synthesis owner, and stop condition before implementation starts.
- Discovery reviewers produce evidence packets for Figma property gaps, current UI mismatch, selection target inventory, adapter capability, and validation scope.
- A `parallel-dispatch-plan.md` names which lanes can run in parallel and which files or contracts must remain serialized.
- Implementation does not start from low-confidence evidence unless the coordinator records the missing decision or narrows the slice.

## 11. Risks

- CSS/DOM cannot represent every Figma property exactly, especially outside/center stroke, corner smoothing, vector caps, and component instance swaps.
- Full token/variable mapping requires a design token registry that may not exist yet.
- Text editing must not mutate runtime metric data.
- Over-exposing disabled controls can make the UI feel noisy; hide unsupported controls by default and expose diagnostics separately.

## 12. Recommended First Implementation Slice

First slice should be narrow but structural:

1. Create the first run's architecture decision packet and evidence ledger.
2. Collect parallel discovery evidence for:
   - Figma-informed property gaps.
   - current Design settings UI mismatch and label leakage risk.
   - selection target inventory for component, container, text, state, row, and cell.
   - preview/source/MCP adapter capability matrix.
   - validation hooks and screenshot expectations.
3. Synthesize `parallel-dispatch-plan.md` with owner lanes, file boundaries, stop conditions, and validation commands.
4. Add `DesignSelection` and `DesignProperty` types.
5. Add property registry with all Figma-informed sections for `module-priority-table`.
6. Add `SettingsNumber`, `SettingsToggle`, `SettingsQuad`, and `SettingsSegmented`.
7. Rewrite `DesignControlsPanel` to section-based rendering.
8. Support preview operations for:
   - width/min-width
   - padding
   - font size
   - fill color/gradient select
   - stroke color/weight
   - radius
   - shadow
9. Update smoke tests to verify section visibility, selection-specific controls, preview behavior, and no metadata leakage.

This gives the tool a real Figma-informed design settings foundation before expanding to additional observer components.
