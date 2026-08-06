import { describe, expect, it } from 'vitest';
import type { AiDesignVariant } from '../mcp/toolTypes';
import { variantExecutionEligibility } from './variantExecutionEligibility';

const validProviderVariant: AiDesignVariant = {
  id: 'variant-provider',
  requestId: 'request-1',
  title: 'Grid focus',
  summary: 'Makes the grid more prominent.',
  targetNodeId: 'runtime-static-correlation',
  targetSelector: "[data-component='runtime-static-correlation']",
  operations: [
    {
      kind: 'css-variable',
      name: '--correlation-chart-grid-opacity',
      value: '0.8',
    },
  ],
  status: 'generated',
  source: 'provider',
  sourceApplyAllowed: false,
  approvalRequired: true,
  preservesRuntimeData: true,
  createdAt: '2026-07-27T00:00:00.000Z',
  validation: {
    profileVersion: 'design-editor/provider-control-safety/v1',
    targetNodeId: 'runtime-static-correlation',
    targetSelector: "[data-component='runtime-static-correlation']",
    controlIds: ['correlation-chart-grid-opacity'],
  },
};

describe('variant execution eligibility', () => {
  it('allows a provider variant that matches the closed validation projection', () => {
    expect(variantExecutionEligibility(validProviderVariant)).toEqual({ eligible: true });
  });

  it('keeps the correlation insight control id aligned with the provider registry', () => {
    expect(
      variantExecutionEligibility({
        ...validProviderVariant,
        operations: [
          {
            kind: 'css-variable',
            name: '--correlation-insight-card-padding-y',
            value: '10px',
          },
          {
            kind: 'css-variable',
            name: '--correlation-insight-card-padding-x',
            value: '11px',
          },
        ],
        validation: {
          ...validProviderVariant.validation!,
          controlIds: ['correlation-insight-card-density'],
        },
      }),
    ).toEqual({ eligible: true });
  });

  it('keeps a readable legacy variant out of the preview host', () => {
    expect(
      variantExecutionEligibility({
        ...validProviderVariant,
        source: 'local-design-rules',
        validation: undefined,
      }),
    ).toEqual({ eligible: false, reason: 'missing-validation' });
  });

  it('rejects selector drift and undeclared control ids', () => {
    expect(
      variantExecutionEligibility({
        ...validProviderVariant,
        targetSelector: '[data-component="unknown"]',
      }),
    ).toEqual({ eligible: false, reason: 'validation-mismatch' });

    expect(
      variantExecutionEligibility({
        ...validProviderVariant,
        validation: {
          ...validProviderVariant.validation!,
          controlIds: ['unknown-control'],
        },
      }),
    ).toEqual({ eligible: false, reason: 'unsupported-control' });
  });

  it('rejects unsafe operation kinds, duplicate addresses, and out-of-range values', () => {
    expect(
      variantExecutionEligibility({
        ...validProviderVariant,
        operations: [
          {
            kind: 'inline-style',
            name: '--correlation-chart-grid-opacity',
            value: '0.8',
          },
        ],
      }),
    ).toEqual({ eligible: false, reason: 'invalid-operation' });

    expect(
      variantExecutionEligibility({
        ...validProviderVariant,
        operations: [...validProviderVariant.operations, ...validProviderVariant.operations],
      }),
    ).toEqual({ eligible: false, reason: 'invalid-operation' });

    expect(
      variantExecutionEligibility({
        ...validProviderVariant,
        operations: [
          {
            kind: 'css-variable',
            name: '--correlation-chart-grid-opacity',
            value: '2',
          },
        ],
      }),
    ).toEqual({ eligible: false, reason: 'invalid-operation' });
  });
});
