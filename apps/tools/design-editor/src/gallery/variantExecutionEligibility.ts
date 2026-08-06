import type { AiDesignVariant } from '../mcp/toolTypes';

export type VariantExecutionEligibility =
  | { eligible: true }
  | {
      eligible: false;
      reason:
        | 'missing-validation'
        | 'validation-mismatch'
        | 'unsupported-target'
        | 'unsupported-selector'
        | 'unsupported-control'
        | 'invalid-operation';
    };

type OperationRule = {
  names: readonly string[];
  valueIsAllowed(name: string, value: string): boolean;
};

type TargetRule = {
  selectors: ReadonlySet<string>;
  controls: Readonly<Record<string, OperationRule>>;
};

const oneOf =
  (values: readonly string[]) =>
  (_name: string, value: string): boolean =>
    values.includes(value);

const rangedNumber =
  (minimum: number, maximum: number, unit = '') =>
  (_name: string, value: string): boolean => {
    const pattern = unit === 'px' ? /^-?(?:\d+|\d*\.\d+)px$/ : /^-?(?:\d+|\d*\.\d+)$/;
    if (!pattern.test(value)) return false;
    const numeric = Number(unit ? value.slice(0, -unit.length) : value);
    return Number.isFinite(numeric) && numeric >= minimum && numeric <= maximum;
  };

const perName =
  (values: Readonly<Record<string, readonly string[]>>) =>
  (name: string, value: string): boolean =>
    values[name]?.includes(value) ?? false;

const TARGET_RULES: Readonly<Record<string, TargetRule>> = {
  'module-priority-table': {
    selectors: new Set([
      "[data-component='module-priority-table']",
      "[data-component='module-table-grid']",
      "[data-component='module-table-row'][data-selected='true']",
    ]),
    controls: {
      'module-table-density': {
        names: [
          '--module-table-row-height',
          '--module-table-header-font-size',
          '--module-table-body-font-size',
        ],
        valueIsAllowed: perName({
          '--module-table-row-height': ['25px', '29px', '34px'],
          '--module-table-header-font-size': ['7.5px', '8px', '9px'],
          '--module-table-body-font-size': ['9px', '10px', '11px'],
        }),
      },
      'module-table-min-width': {
        names: ['--module-table-min-width'],
        valueIsAllowed: rangedNumber(720, 1120, 'px'),
      },
      'module-table-cell-padding': {
        names: ['--module-table-cell-padding-x'],
        valueIsAllowed: rangedNumber(0, 18, 'px'),
      },
      'module-table-selected-row-tone': {
        names: [
          '--module-table-selected-row-bg',
          '--module-table-selected-row-hover-bg',
          '--module-table-selected-row-border-color',
        ],
        valueIsAllowed: oneOf([
          'var(--module-table-selected-row-tone-option-bg)',
          'var(--module-table-selected-row-tone-option-hover-bg)',
          'var(--module-table-selected-row-tone-option-border)',
          'var(--module-table-selected-row-tone-strong-bg)',
          'var(--module-table-selected-row-tone-strong-hover-bg)',
          'var(--module-table-selected-row-tone-strong-border)',
          'var(--module-table-selected-row-tone-quiet-bg)',
          'var(--module-table-selected-row-tone-quiet-hover-bg)',
          'var(--module-table-selected-row-tone-quiet-border)',
        ]),
      },
    },
  },
  'runtime-static-correlation': {
    selectors: new Set([
      "[data-component='runtime-static-correlation']",
      "[data-component='correlation-chart-grid']",
      "[data-component='correlation-chart-point']",
      "[data-component='correlation-chart-tooltip']",
      "[data-component='correlation-insight-grid']",
    ]),
    controls: {
      'correlation-chart-grid-opacity': {
        names: ['--correlation-chart-grid-opacity'],
        valueIsAllowed: rangedNumber(0.45, 1),
      },
      'correlation-chart-point-scale': {
        names: ['--correlation-chart-point-scale'],
        valueIsAllowed: rangedNumber(0.82, 1.22),
      },
      'correlation-chart-tooltip-density': {
        names: ['--correlation-chart-tooltip-text-size', '--correlation-chart-tooltip-title-size'],
        valueIsAllowed: perName({
          '--correlation-chart-tooltip-text-size': ['7.4px', '8px', '8.8px'],
          '--correlation-chart-tooltip-title-size': ['8.1px', '8.8px', '9.4px'],
        }),
      },
      'correlation-insight-card-density': {
        names: ['--correlation-insight-card-padding-y', '--correlation-insight-card-padding-x'],
        valueIsAllowed: perName({
          '--correlation-insight-card-padding-y': ['5px', '7px', '10px'],
          '--correlation-insight-card-padding-x': ['7px', '8px', '11px'],
        }),
      },
    },
  },
};

/**
 * Browser-side defense in depth for immutable variant artifacts.
 *
 * Legacy v1 variants remain visible, but only variants carrying the current
 * provider safety proof and matching this closed projection may reach the
 * preview host.
 */
export function variantExecutionEligibility(variant: AiDesignVariant): VariantExecutionEligibility {
  const validation = variant.validation;
  if (!validation) return { eligible: false, reason: 'missing-validation' };
  if (
    validation.profileVersion !== 'design-editor/provider-control-safety/v1' ||
    validation.targetNodeId !== variant.targetNodeId ||
    validation.targetSelector !== variant.targetSelector
  ) {
    return { eligible: false, reason: 'validation-mismatch' };
  }

  const target = TARGET_RULES[variant.targetNodeId];
  if (!target) return { eligible: false, reason: 'unsupported-target' };
  if (!target.selectors.has(variant.targetSelector)) {
    return { eligible: false, reason: 'unsupported-selector' };
  }

  const controlIds = validation.controlIds;
  if (!controlIds.length || new Set(controlIds).size !== controlIds.length) {
    return { eligible: false, reason: 'unsupported-control' };
  }

  const rules = controlIds.map(controlId => target.controls[controlId]);
  if (rules.some(rule => !rule)) {
    return { eligible: false, reason: 'unsupported-control' };
  }

  const expectedNames = new Set(rules.flatMap(rule => [...rule.names]));
  const operationsByName = new Map<string, AiDesignVariant['operations'][number]>();
  for (const operation of variant.operations) {
    if (
      operation.kind !== 'css-variable' ||
      operationsByName.has(operation.name) ||
      !expectedNames.has(operation.name)
    ) {
      return { eligible: false, reason: 'invalid-operation' };
    }
    operationsByName.set(operation.name, operation);
  }
  if (
    operationsByName.size !== expectedNames.size ||
    [...expectedNames].some(name => !operationsByName.has(name))
  ) {
    return { eligible: false, reason: 'invalid-operation' };
  }

  for (const rule of rules) {
    for (const name of rule.names) {
      const operation = operationsByName.get(name);
      if (!operation || !rule.valueIsAllowed(name, operation.value)) {
        return { eligible: false, reason: 'invalid-operation' };
      }
    }
  }

  return { eligible: true };
}
