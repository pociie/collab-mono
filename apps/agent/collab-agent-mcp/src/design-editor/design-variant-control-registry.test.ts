import { describe, expect, it } from 'vitest';
import {
  DESIGN_VARIANT_CONTROL_PROPOSAL_VERSION,
  compileProviderControlProposals,
  resolvePromotedTarget,
} from './design-variant-control-registry.js';

const TABLE_CONTROLS = [
  'module-table-density',
  'module-table-min-width',
  'module-table-cell-padding',
  'module-table-selected-row-tone',
] as const;

const CORRELATION_CONTROLS = [
  'correlation-chart-grid-opacity',
  'correlation-chart-point-scale',
  'correlation-chart-tooltip-density',
  'correlation-insight-card-density',
] as const;

function compileTable(overrides: Record<string, unknown> = {}) {
  return compileProviderControlProposals({
    proposalSchemaVersion: DESIGN_VARIANT_CONTROL_PROPOSAL_VERSION,
    targetNodeId: 'module-priority-table',
    requestedControlIds: TABLE_CONTROLS,
    proposals: [
      { controlId: 'module-table-density', value: 'compact' },
      { controlId: 'module-table-min-width', value: 920 },
      { controlId: 'module-table-cell-padding', value: 6 },
      { controlId: 'module-table-selected-row-tone', value: 'strong' },
    ],
    ...overrides,
  });
}

describe('design variant control registry', () => {
  it('expands table proposals using only trusted operation groups', () => {
    const result = compileTable();

    expect(result).toEqual({
      status: 'compiled',
      targetNodeId: 'module-priority-table',
      targetSelector: "[data-component='module-priority-table']",
      operations: [
        { kind: 'css-variable', name: '--module-table-row-height', value: '25px' },
        { kind: 'css-variable', name: '--module-table-header-font-size', value: '7.5px' },
        { kind: 'css-variable', name: '--module-table-body-font-size', value: '9px' },
        { kind: 'css-variable', name: '--module-table-min-width', value: '920px' },
        { kind: 'css-variable', name: '--module-table-cell-padding-x', value: '6px' },
        {
          kind: 'css-variable',
          name: '--module-table-selected-row-bg',
          value: 'var(--module-table-selected-row-tone-strong-bg)',
        },
        {
          kind: 'css-variable',
          name: '--module-table-selected-row-hover-bg',
          value: 'var(--module-table-selected-row-tone-strong-hover-bg)',
        },
        {
          kind: 'css-variable',
          name: '--module-table-selected-row-border-color',
          value: 'var(--module-table-selected-row-tone-strong-border)',
        },
      ],
    });
  });

  it('expands the fan-in-approved correlation controls', () => {
    const result = compileProviderControlProposals({
      proposalSchemaVersion: DESIGN_VARIANT_CONTROL_PROPOSAL_VERSION,
      targetNodeId: 'runtime-static-correlation',
      selectedOverlaySelector: "[data-component='correlation-chart-grid']",
      providerTargetSelector: "[data-component='correlation-chart-grid']",
      requestedControlIds: CORRELATION_CONTROLS,
      proposals: [
        { controlId: 'correlation-chart-grid-opacity', value: 0.6 },
        { controlId: 'correlation-chart-point-scale', value: 1.1 },
        { controlId: 'correlation-chart-tooltip-density', value: 'comfortable' },
        { controlId: 'correlation-insight-card-density', value: 'compact' },
      ],
    });

    expect(result).toEqual({
      status: 'compiled',
      targetNodeId: 'runtime-static-correlation',
      targetSelector: "[data-component='correlation-chart-grid']",
      operations: [
        { kind: 'css-variable', name: '--correlation-chart-grid-opacity', value: '0.6' },
        { kind: 'css-variable', name: '--correlation-chart-point-scale', value: '1.1' },
        {
          kind: 'css-variable',
          name: '--correlation-chart-tooltip-text-size',
          value: '8.8px',
        },
        {
          kind: 'css-variable',
          name: '--correlation-chart-tooltip-title-size',
          value: '9.4px',
        },
        {
          kind: 'css-variable',
          name: '--correlation-insight-card-padding-y',
          value: '5px',
        },
        {
          kind: 'css-variable',
          name: '--correlation-insight-card-padding-x',
          value: '7px',
        },
      ],
    });
  });

  it('pins a declared overlay and never copies mismatched provider selector evidence', () => {
    const selectedOverlaySelector = "[data-component='module-table-row'][data-selected='true']";
    const resolved = resolvePromotedTarget({
      targetNodeId: 'module-priority-table',
      selectedOverlaySelector,
      requestedControlIds: ['module-table-selected-row-tone'],
    });
    expect(resolved).toMatchObject({
      status: 'resolved',
      target: { selector: selectedOverlaySelector },
    });

    const result = compileProviderControlProposals({
      proposalSchemaVersion: DESIGN_VARIANT_CONTROL_PROPOSAL_VERSION,
      targetNodeId: 'module-priority-table',
      selectedOverlaySelector,
      providerTargetSelector: "[data-component='attacker-selector']",
      requestedControlIds: ['module-table-selected-row-tone'],
      proposals: [{ controlId: 'module-table-selected-row-tone', value: 'quiet' }],
    });
    expectBlocked(result, 'provider-selector-mismatch');
  });

  it.each([
    [
      'unsupported target',
      { targetNodeId: 'selected-module-detail' },
      'unsupported-target-control-registry',
    ],
    [
      'unknown overlay',
      { selectedOverlaySelector: "[data-component='unknown']" },
      'unknown-selected-overlay-selector',
    ],
    [
      'wrong schema',
      { proposalSchemaVersion: 'design-editor/variant-control-proposal/v0' },
      'schema-version-mismatch',
    ],
    ['no requested controls', { requestedControlIds: [], proposals: [] }, 'no-requested-controls'],
    [
      'duplicate requested control',
      {
        requestedControlIds: ['module-table-density', 'module-table-density'],
        proposals: [{ controlId: 'module-table-density', value: 'target' }],
      },
      'duplicate-requested-control',
    ],
    [
      'unknown requested control',
      {
        requestedControlIds: ['not-a-control'],
        proposals: [{ controlId: 'not-a-control', value: 'target' }],
      },
      'unknown-requested-control',
    ],
    [
      'non-array proposal collection',
      { proposals: { controlId: 'module-table-density', value: 'target' } },
      'malformed-control-proposals',
    ],
    [
      'extra raw operation field',
      {
        proposals: [
          {
            controlId: 'module-table-density',
            value: 'compact',
            name: '--provider-authored-name',
          },
        ],
        requestedControlIds: ['module-table-density'],
      },
      'malformed-control-proposal',
    ],
    [
      'duplicate candidate control',
      {
        requestedControlIds: ['module-table-density'],
        proposals: [
          { controlId: 'module-table-density', value: 'target' },
          { controlId: 'module-table-density', value: 'compact' },
        ],
      },
      'duplicate-control',
    ],
    [
      'unknown candidate control',
      {
        requestedControlIds: ['module-table-density'],
        proposals: [{ controlId: 'not-a-control', value: 'target' }],
      },
      'unknown-control',
    ],
    [
      'unrequested candidate control',
      {
        requestedControlIds: ['module-table-density'],
        proposals: [
          { controlId: 'module-table-density', value: 'target' },
          { controlId: 'module-table-min-width', value: 920 },
        ],
      },
      'unrequested-control',
    ],
    [
      'missing requested control',
      {
        requestedControlIds: ['module-table-density', 'module-table-min-width'],
        proposals: [{ controlId: 'module-table-density', value: 'target' }],
      },
      'missing-requested-control',
    ],
    [
      'invalid enum',
      {
        requestedControlIds: ['module-table-density'],
        proposals: [{ controlId: 'module-table-density', value: 'dense' }],
      },
      'invalid-control-value',
    ],
    [
      'numeric CSS text',
      {
        requestedControlIds: ['module-table-min-width'],
        proposals: [{ controlId: 'module-table-min-width', value: '920px' }],
      },
      'invalid-control-value',
    ],
    [
      'out-of-range number',
      {
        requestedControlIds: ['module-table-min-width'],
        proposals: [{ controlId: 'module-table-min-width', value: 1121 }],
      },
      'invalid-control-value',
    ],
    [
      'non-finite number',
      {
        requestedControlIds: ['module-table-cell-padding'],
        proposals: [{ controlId: 'module-table-cell-padding', value: Number.NaN }],
      },
      'invalid-control-value',
    ],
  ])('blocks %s atomically', (_label, overrides, expectedCode) => {
    expectBlocked(compileTable(overrides), expectedCode);
  });

  it('emits no partial operations when a later proposal is invalid', () => {
    const result = compileProviderControlProposals({
      proposalSchemaVersion: DESIGN_VARIANT_CONTROL_PROPOSAL_VERSION,
      targetNodeId: 'runtime-static-correlation',
      requestedControlIds: ['correlation-chart-grid-opacity', 'correlation-chart-point-scale'],
      proposals: [
        { controlId: 'correlation-chart-grid-opacity', value: 0.8 },
        { controlId: 'correlation-chart-point-scale', value: 99 },
      ],
    });

    expectBlocked(result, 'invalid-control-value');
  });
});

function expectBlocked(
  result: ReturnType<typeof compileProviderControlProposals>,
  expectedCode: string,
) {
  expect(result.status).toBe('blocked');
  if (result.status === 'blocked') {
    expect(result.reason.code).toBe(expectedCode);
    expect(result.operations).toEqual([]);
  }
}
