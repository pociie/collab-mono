import { describe, expect, it } from 'vitest';
import { targetById, anatomyGraphForNode } from '../anatomy/modulePriorityAnatomy';
import type { VisibleControlGroup } from '../mcp/toolTypes';
import { MODULE_PRIORITY_DESIGN_PROPERTIES } from './modulePriorityPropertyRegistry';
import {
  buildDesignPropertyPreviewRequest,
  defaultDesignPropertyValues,
  designPropertiesForSelection,
  designSelectionFromGroup,
  designSelectionFromTarget,
  updateDesignPropertyValuesForChange,
} from './propertyRegistry';
import { RUNTIME_RISK_DESIGN_PROPERTIES } from './runtimeRiskPropertyRegistry';
import { sourceCandidateFromOperation } from '../source/sourceCandidateModel';

const moduleGroup = visibleGroup('module-priority-table', 'Module priority table');
const statusGroup = visibleGroup('system-status-strip', 'System status strip');

describe('Design settings property registry', () => {
  it('filters settings by selected element kind without exposing hidden source-mapping controls by default', () => {
    const graph = anatomyGraphForNode('system-status-strip');
    const valueTarget = targetById(graph, 'system-status-strip/value');
    const selection = designSelectionFromTarget(statusGroup, valueTarget, 'Status Value');

    const propertyIds = designPropertiesForSelection(selection).map(property => property.id);

    expect(selection?.kind).toBe('text');
    expect(propertyIds).toContain('status-strip-typography-value-size');
    expect(propertyIds).not.toContain('status-strip-position-height');
  });

  it('shows preview-safe aspect ratio locking in the default position controls', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');

    const defaultIds = designPropertiesForSelection(selection).map(property => property.id);
    const diagnosticIds = designPropertiesForSelection(selection, true).map(
      property => property.id,
    );

    expect(defaultIds).toContain('module-position-lock-ratio');
    expect(diagnosticIds).toContain('module-position-lock-ratio');
  });

  it('keeps module priority size edits proportional when Lock ratio is enabled', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');
    const properties = designPropertiesForSelection(selection);
    const size = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-position-size');
    const lockRatio = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-position-lock-ratio',
    );

    const values = {
      [size.id]: size.defaultValue,
      [lockRatio.id]: { type: 'boolean' as const, value: true },
    };

    const nextValues = updateDesignPropertyValuesForChange(properties, values, size, {
      type: 'pair',
      first: 1120,
      second: 560,
      unit: 'px',
      firstLabel: 'W',
      secondLabel: 'H',
    });

    expect(nextValues[size.id]).toMatchObject({
      type: 'pair',
      first: 1120,
      second: 640,
    });

    const request = buildDesignPropertyPreviewRequest(selection!, [size, lockRatio], nextValues);
    expect(request.operations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'inline-style',
          property: 'width',
          value: '1120px',
        }),
        expect.objectContaining({
          kind: 'inline-style',
          property: 'maxHeight',
          value: '640px',
        }),
        expect.objectContaining({
          kind: 'attribute-toggle',
          property: 'data-lock-ratio',
          value: 'true',
          enabled: true,
        }),
      ]),
    );
  });

  it('serializes quad spacing into compound preview operations with approval-gated source bindings', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');
    const padding = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-auto-layout-cell-padding',
    );

    const request = buildDesignPropertyPreviewRequest(selection!, [padding], {
      [padding.id]: { type: 'quad', top: 1, right: 3, bottom: 5, left: 7, unit: 'px' },
    });

    expect(request.operations).toHaveLength(2);
    expect(request.operations[0]).toMatchObject({
      kind: 'css-variable',
      property: '--module-table-cell-padding-y',
      value: '3px',
      sourceBinding: { approvalRequired: true },
    });
    expect(request.operations[1]).toMatchObject({
      kind: 'css-variable',
      property: '--module-table-cell-padding-x',
      value: '5px',
      sourceBinding: { approvalRequired: true },
    });
  });

  it('exposes Module Priority auto layout rhythm and alignment as preview operations', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');
    const properties = designPropertiesForSelection(selection);
    const rowHeight = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-auto-layout-row-height',
    );
    const padding = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-auto-layout-cell-padding',
    );
    const alignment = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-auto-layout-alignment',
    );

    expect(properties.map(property => property.id)).toEqual(
      expect.arrayContaining([
        'module-auto-layout-row-height',
        'module-auto-layout-cell-padding',
        'module-auto-layout-alignment',
      ]),
    );

    const request = buildDesignPropertyPreviewRequest(selection!, [rowHeight, padding, alignment], {
      [rowHeight.id]: { type: 'number', value: 36, unit: 'px' },
      [padding.id]: { type: 'quad', top: 2, right: 8, bottom: 4, left: 10, unit: 'px' },
      [alignment.id]: { type: 'select', value: 'right-bottom' },
    });

    expect(request.operations).toEqual([
      expect.objectContaining({
        kind: 'css-variable',
        property: '--module-table-row-height',
        value: '36px',
      }),
      expect.objectContaining({
        kind: 'css-variable',
        property: '--module-table-cell-padding-y',
        value: '3px',
      }),
      expect.objectContaining({
        kind: 'css-variable',
        property: '--module-table-cell-padding-x',
        value: '9px',
      }),
      expect.objectContaining({
        kind: 'attribute-toggle',
        property: 'data-layout-align',
        value: 'right-bottom',
      }),
    ]);
  });

  it('switches Module Priority presets to custom when manual auto layout edits would otherwise be overwritten', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');
    const properties = designPropertiesForSelection(selection);
    const values = defaultDesignPropertyValues(properties);
    const rowHeight = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-auto-layout-row-height',
    );
    const padding = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-auto-layout-cell-padding',
    );
    const alignment = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-auto-layout-alignment',
    );

    const rowHeightValues = updateDesignPropertyValuesForChange(properties, values, rowHeight, {
      type: 'number',
      value: 36,
      unit: 'px',
    });
    const nextValues = updateDesignPropertyValuesForChange(properties, rowHeightValues, padding, {
      type: 'quad',
      top: 2,
      right: 8,
      bottom: 4,
      left: 10,
      unit: 'px',
    });
    const alignedValues = updateDesignPropertyValuesForChange(properties, nextValues, alignment, {
      type: 'select',
      value: 'right-bottom',
    });
    const request = buildDesignPropertyPreviewRequest(selection!, properties, alignedValues);
    const rowHeightOperations = request.operations.filter(
      operation =>
        operation.kind === 'css-variable' && operation.property === '--module-table-row-height',
    );
    const paddingXOperations = request.operations.filter(
      operation =>
        operation.kind === 'css-variable' && operation.property === '--module-table-cell-padding-x',
    );

    expect(nextValues['module-component-density']).toEqual({ type: 'select', value: 'custom' });
    expect(alignedValues['module-component-density']).toEqual({ type: 'select', value: 'custom' });
    expect(alignedValues['module-token-cell-spacing']).toEqual({ type: 'select', value: 'custom' });
    expect(alignedValues['module-typography-text-align']).toEqual({
      type: 'select',
      value: 'custom',
    });
    expect(rowHeightOperations).toEqual([
      expect.objectContaining({
        value: '36px',
      }),
    ]);
    expect(paddingXOperations).toEqual([
      expect.objectContaining({
        value: '9px',
      }),
    ]);
    expect(request.operations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'attribute-toggle',
          property: 'data-density',
          value: 'custom',
        }),
      ]),
    );
  });

  it('normalizes percent-like effect controls for preview adapters', () => {
    const selection = designSelectionFromGroup(
      visibleGroup('runtime-risk-overview', 'Runtime risk overview'),
      'Runtime risk overview',
    );
    const opacity = requiredProperty(RUNTIME_RISK_DESIGN_PROPERTIES, 'runtime-effects-opacity');

    const request = buildDesignPropertyPreviewRequest(selection!, [opacity], {
      [opacity.id]: { type: 'number', value: 64, unit: '%' },
    });

    expect(request.operations[0]).toMatchObject({
      kind: 'css-variable',
      property: '--runtime-overview-opacity',
      value: '0.64',
    });
  });

  it('exposes richer Module Priority effects while keeping source apply approval-gated', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');
    const properties = designPropertiesForSelection(selection);
    const opacity = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-effects-opacity');
    const blend = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-effects-blend-mode');
    const blur = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-effects-backdrop-blur',
    );

    expect(properties.map(property => property.id)).toEqual(
      expect.arrayContaining([
        'module-effects-shadow',
        'module-effects-opacity',
        'module-effects-blend-mode',
        'module-effects-backdrop-blur',
      ]),
    );

    const request = buildDesignPropertyPreviewRequest(selection!, [opacity, blend, blur], {
      [opacity.id]: { type: 'number', value: 72, unit: '%' },
      [blend.id]: { type: 'select', value: 'multiply' },
      [blur.id]: { type: 'number', value: 8, unit: 'px' },
    });

    expect(request.operations).toEqual([
      expect.objectContaining({
        kind: 'css-variable',
        property: '--module-panel-opacity',
        value: '0.72',
      }),
      expect.objectContaining({
        kind: 'css-variable',
        property: '--module-panel-blend-mode',
        value: 'multiply',
      }),
      expect.objectContaining({
        kind: 'css-variable',
        property: '--module-panel-backdrop-blur',
        value: '8px',
      }),
    ]);

    const opacityCandidate = sourceCandidateFromOperation(request.operations[0]);
    expect(opacityCandidate).toMatchObject({
      property: '--module-panel-opacity',
      guardrailLevel: 'safe-css-variable',
      sourceRisk: 'low',
      status: 'approval-required',
      sourceApplyAllowed: false,
    });
    expect(opacityCandidate.guardrailChecks).toContain('source-approval-required');
  });

  it('exposes Module Priority fill layer controls with preview-only visibility', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');
    const properties = designPropertiesForSelection(selection);
    const fill = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-fill-selected-row');
    const opacity = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-fill-opacity');
    const visible = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-fill-visible');

    expect(properties.map(property => property.id)).toEqual(
      expect.arrayContaining([
        'module-fill-selected-row',
        'module-fill-opacity',
        'module-fill-visible',
      ]),
    );

    const request = buildDesignPropertyPreviewRequest(selection!, [fill, opacity, visible], {
      [fill.id]: {
        type: 'gradient',
        angle: 45,
        stops: [
          { color: '#fff2f2', position: 0 },
          { color: '#e8fff7', position: 100 },
        ],
      },
      [opacity.id]: { type: 'number', value: 56, unit: '%' },
      [visible.id]: { type: 'boolean', value: false },
    });

    expect(request.operations).toEqual([
      expect.objectContaining({
        kind: 'css-variable',
        property: '--module-table-selected-row-bg',
        value: 'linear-gradient(45deg, #fff2f2 0%, #e8fff7 100%)',
      }),
      expect.objectContaining({
        kind: 'css-variable',
        property: '--module-table-fill-opacity',
        value: '0.56',
      }),
      expect.objectContaining({
        kind: 'attribute-toggle',
        property: 'data-fill-visible',
        value: 'false',
        enabled: true,
      }),
    ]);
  });

  it('resolves token picker values while keeping token-reference source metadata', () => {
    const selection = designSelectionFromGroup(
      visibleGroup('runtime-risk-overview', 'Runtime risk overview'),
      'Runtime risk overview',
    );
    const surfaceToken = requiredProperty(RUNTIME_RISK_DESIGN_PROPERTIES, 'runtime-token-surface');

    const request = buildDesignPropertyPreviewRequest(selection!, [surfaceToken], {
      [surfaceToken.id]: { type: 'select', value: 'surface.soft-panel' },
    });

    expect(request.operations[0]).toMatchObject({
      kind: 'css-variable',
      property: '--runtime-overview-surface',
      value: '#fafbfd',
      sourceBinding: {
        kind: 'token-reference',
        tokenPath: 'surface.panel',
        approvalRequired: true,
      },
    });
  });

  it('exposes module layer order as preview-only while keeping source apply structurally blocked', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');
    const layerOrder = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-position-layer-order',
    );

    expect(designPropertiesForSelection(selection).map(property => property.id)).toContain(
      'module-position-layer-order',
    );

    const request = buildDesignPropertyPreviewRequest(selection!, [layerOrder], {
      [layerOrder.id]: { type: 'select', value: 'front' },
    });
    const operation = request.operations[0];
    const candidate = sourceCandidateFromOperation(operation);

    expect(operation).toMatchObject({
      kind: 'attribute-toggle',
      nodeId: 'module-priority-table',
      property: 'data-layer-order',
      value: 'front',
    });
    expect(candidate).toMatchObject({
      operationKind: 'attribute-toggle',
      property: 'data-layer-order',
      value: 'front',
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      status: 'blocked',
      sourceApplyAllowed: false,
    });
    expect(candidate.guardrailChecks).toContain('source-mapping-required');
    expect(candidate.guardrailChecks).toContain('coordinator-approval-required');
  });

  it('classifies module position and rotation variables as responsive layout source review candidates', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');
    const position = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-position-offset');
    const rotation = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-position-rotation',
    );

    const request = buildDesignPropertyPreviewRequest(selection!, [position, rotation], {
      [position.id]: {
        type: 'pair',
        first: 12,
        second: -8,
        unit: 'px',
        firstLabel: 'X',
        secondLabel: 'Y',
      },
      [rotation.id]: { type: 'number', value: 6, unit: 'deg' },
    });

    expect(request.operations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'css-variable',
          property: '--module-panel-offset-x',
          value: '12px',
        }),
        expect.objectContaining({
          kind: 'css-variable',
          property: '--module-panel-offset-y',
          value: '-8px',
        }),
        expect.objectContaining({
          kind: 'css-variable',
          property: '--module-panel-rotation',
          value: '6deg',
        }),
      ]),
    );

    const offsetCandidate = sourceCandidateFromOperation(
      requiredOperation(request.operations, '--module-panel-offset-x'),
    );
    const rotationCandidate = sourceCandidateFromOperation(
      requiredOperation(request.operations, '--module-panel-rotation'),
    );

    expect(offsetCandidate).toMatchObject({
      property: '--module-panel-offset-x',
      guardrailLevel: 'responsive-layout-review',
      sourceRisk: 'medium',
      status: 'approval-required',
      sourceApplyAllowed: false,
    });
    expect(offsetCandidate.guardrailChecks).toContain('responsive-layout-reviewed');
    expect(offsetCandidate.guardrailChecks).toContain('source-mapping-required');

    expect(rotationCandidate).toMatchObject({
      property: '--module-panel-rotation',
      guardrailLevel: 'responsive-layout-review',
      sourceRisk: 'medium',
      status: 'approval-required',
      sourceApplyAllowed: false,
    });
    expect(rotationCandidate.guardrailChecks).toContain('responsive-layout-reviewed');
    expect(rotationCandidate.guardrailChecks).toContain('source-mapping-required');
  });

  it('serializes stroke dash and gap into custom stroke preview geometry controls', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');
    const dashGap = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-stroke-dash-gap');

    const request = buildDesignPropertyPreviewRequest(selection!, [dashGap], {
      [dashGap.id]: {
        type: 'pair',
        first: 4,
        second: 2,
        unit: 'px',
        firstLabel: 'Dash',
        secondLabel: 'Gap',
      },
    });

    expect(request.operations).toEqual([
      expect.objectContaining({
        kind: 'css-variable',
        property: '--module-table-selected-row-dash',
        value: '4px',
      }),
      expect.objectContaining({
        kind: 'css-variable',
        property: '--module-table-selected-row-gap',
        value: '2px',
      }),
      expect.objectContaining({
        kind: 'css-variable',
        property: '--module-table-selected-row-border-style',
        value: 'dashed',
      }),
      expect.objectContaining({
        kind: 'attribute-toggle',
        property: 'data-stroke-pattern',
        value: 'custom',
      }),
    ]);
  });

  it('serializes vector-like stroke options while keeping source apply blocked', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');
    const position = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-stroke-position');
    const join = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-stroke-join');
    const cap = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-stroke-cap');

    const request = buildDesignPropertyPreviewRequest(selection!, [position, join, cap], {
      [position.id]: { type: 'select', value: 'outside' },
      [join.id]: { type: 'select', value: 'miter' },
      [cap.id]: { type: 'select', value: 'round' },
    });

    expect(request.operations).toEqual([
      expect.objectContaining({
        kind: 'attribute-toggle',
        property: 'data-stroke-position',
        value: 'outside',
      }),
      expect.objectContaining({
        kind: 'attribute-toggle',
        property: 'data-stroke-join',
        value: 'miter',
      }),
      expect.objectContaining({
        kind: 'attribute-toggle',
        property: 'data-stroke-cap',
        value: 'round',
      }),
    ]);

    const candidate = sourceCandidateFromOperation(request.operations[0]);
    expect(candidate).toMatchObject({
      property: 'data-stroke-position',
      guardrailLevel: 'blocked',
      sourceRisk: 'high',
      status: 'blocked',
      sourceApplyAllowed: false,
    });
    expect(candidate.guardrailChecks).toContain('vector-stroke-source-mapping-required');
  });

  it('serializes component properties as preview-only variant and boolean attributes', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');
    const properties = designPropertiesForSelection(selection);
    const density = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-component-density');
    const tone = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-component-tone');
    const hideRank = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-component-hide-rank',
    );

    expect(properties.map(property => property.id)).toEqual(
      expect.arrayContaining([
        'module-component-density',
        'module-component-tone',
        'module-component-hide-rank',
      ]),
    );

    const request = buildDesignPropertyPreviewRequest(selection!, [density, tone, hideRank], {
      [density.id]: { type: 'select', value: 'compact' },
      [tone.id]: { type: 'select', value: 'audit' },
      [hideRank.id]: { type: 'boolean', value: true },
    });

    expect(request.operations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'attribute-toggle',
          property: 'data-density',
          value: 'compact',
        }),
        expect.objectContaining({
          kind: 'css-variable',
          property: '--module-table-row-height',
          value: '28px',
        }),
        expect.objectContaining({
          kind: 'attribute-toggle',
          property: 'data-component-tone',
          value: 'audit',
        }),
        expect.objectContaining({
          kind: 'attribute-toggle',
          property: 'data-hide-rank',
          value: 'true',
          enabled: true,
        }),
      ]),
    );

    const toneOperation = request.operations.find(
      operation => operation.property === 'data-component-tone',
    );
    if (!toneOperation) throw new Error('Missing component tone operation');
    const candidate = sourceCandidateFromOperation(toneOperation);
    expect(candidate).toMatchObject({
      property: 'data-component-tone',
      sourceAdapter: 'component-prop',
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      status: 'blocked',
      sourceApplyAllowed: false,
    });
    expect(candidate.targetFile).toContain('ModulePriorityTable.tsx');
    expect(candidate.guardrailChecks).toContain('component-property-source-mapping-required');
    expect(candidate.guardrailChecks).toContain('coordinator-approval-required');
  });

  it('exposes interaction state preview as a preview-only state attribute', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');
    const properties = designPropertiesForSelection(selection);
    const state = requiredProperty(MODULE_PRIORITY_DESIGN_PROPERTIES, 'module-state-preview');

    expect(properties.map(property => property.id)).toContain('module-state-preview');
    expect(state.control).toMatchObject({
      kind: 'segmented',
      columns: 4,
    });
    if (state.control.kind !== 'segmented')
      throw new Error('State preview should use segmented options');
    expect(state.control.options.map(option => option.value)).toEqual([
      'default',
      'hover',
      'active',
      'selected',
      'disabled',
    ]);

    const request = buildDesignPropertyPreviewRequest(selection!, [state], {
      [state.id]: { type: 'select', value: 'active' },
    });

    expect(request.operations).toEqual([
      expect.objectContaining({
        kind: 'attribute-toggle',
        property: 'data-preview-state',
        value: 'active',
        enabled: true,
      }),
    ]);

    const candidate = sourceCandidateFromOperation(request.operations[0]);
    expect(candidate).toMatchObject({
      property: 'data-preview-state',
      sourceAdapter: 'interaction-state',
      guardrailLevel: 'blocked',
      sourceRisk: 'high',
      status: 'blocked',
      sourceApplyAllowed: false,
    });
    expect(candidate.guardrailChecks).toContain('interaction-state-source-mapping-required');
    expect(candidate.guardrailChecks).toContain('coordinator-approval-required');
  });

  it('serializes richer typography controls into safe CSS-variable preview operations', () => {
    const selection = designSelectionFromGroup(moduleGroup, 'Module priority table');
    const fontFamily = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-typography-font-family',
    );
    const letterSpacing = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-typography-letter-spacing',
    );
    const verticalAlign = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-typography-vertical-align',
    );
    const paragraphSpacing = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-typography-paragraph-spacing',
    );
    const decoration = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-typography-decoration',
    );
    const truncation = requiredProperty(
      MODULE_PRIORITY_DESIGN_PROPERTIES,
      'module-typography-truncation',
    );

    const request = buildDesignPropertyPreviewRequest(
      selection!,
      [fontFamily, letterSpacing, verticalAlign, paragraphSpacing, decoration, truncation],
      {
        [fontFamily.id]: { type: 'select', value: 'var(--font-mono)' },
        [letterSpacing.id]: { type: 'number', value: 0.35, unit: 'px' },
        [verticalAlign.id]: { type: 'select', value: 'end' },
        [paragraphSpacing.id]: { type: 'number', value: 4, unit: 'px' },
        [decoration.id]: { type: 'select', value: 'underline' },
        [truncation.id]: { type: 'select', value: 'wrap' },
      },
    );

    expect(request.operations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'css-variable',
          property: '--module-table-font-family',
          value: 'var(--font-mono)',
        }),
        expect.objectContaining({
          kind: 'css-variable',
          property: '--module-table-letter-spacing',
          value: '0.35px',
        }),
        expect.objectContaining({
          kind: 'css-variable',
          property: '--module-table-cell-align-items',
          value: 'end',
        }),
        expect.objectContaining({
          kind: 'css-variable',
          property: '--module-table-paragraph-spacing',
          value: '4px',
        }),
        expect.objectContaining({
          kind: 'css-variable',
          property: '--module-table-text-decoration',
          value: 'underline',
        }),
        expect.objectContaining({
          kind: 'css-variable',
          property: '--module-table-white-space',
          value: 'normal',
        }),
        expect.objectContaining({
          kind: 'css-variable',
          property: '--module-table-text-overflow',
          value: 'clip',
        }),
      ]),
    );

    const letterSpacingOperation = request.operations.find(
      operation => operation.property === '--module-table-letter-spacing',
    );
    if (!letterSpacingOperation) throw new Error('Missing letter spacing operation');
    const candidate = sourceCandidateFromOperation(letterSpacingOperation);
    expect(candidate).toMatchObject({
      property: '--module-table-letter-spacing',
      guardrailLevel: 'safe-css-variable',
      sourceRisk: 'low',
      status: 'approval-required',
      sourceApplyAllowed: false,
    });
    expect(candidate.guardrailChecks).toContain('css-variable-allowlisted');
  });
});

function visibleGroup(nodeId: string, label: string): VisibleControlGroup {
  return {
    nodeId,
    label,
    controlCount: 0,
    categories: [],
    controls: [],
  };
}

function requiredProperty(properties: typeof MODULE_PRIORITY_DESIGN_PROPERTIES, id: string) {
  const property = properties.find(candidate => candidate.id === id);
  if (!property) throw new Error(`Missing design property: ${id}`);
  return property;
}

function requiredOperation(
  operations: ReturnType<typeof buildDesignPropertyPreviewRequest>['operations'],
  property: string,
) {
  const operation = operations.find(candidate => candidate.property === property);
  if (!operation) throw new Error(`Missing preview operation: ${property}`);
  return operation;
}
