export const DESIGN_VARIANT_CONTROL_PROPOSAL_VERSION =
  'design-editor/variant-control-proposal/v1' as const;

export type SupportedDesignVariantTargetId = 'module-priority-table' | 'runtime-static-correlation';

export type ProviderControlProposal = {
  controlId: string;
  value: string | number;
};

export type DesignVariantValueSchema =
  | {
      type: 'enum';
      values: readonly string[];
    }
  | {
      type: 'number';
      minimum: number;
      maximum: number;
    };

export type DesignVariantControlContract = {
  controlId: string;
  label: string;
  valueSchema: DesignVariantValueSchema;
};

export type PromotedDesignVariantTarget = {
  nodeId: SupportedDesignVariantTargetId;
  label: string;
  selector: string;
  requestedControlIds: readonly string[];
};

export type CompiledDesignVariantOperation = {
  kind: 'css-variable';
  name: string;
  value: string;
};

export type DesignVariantCompileBlockedCode =
  | 'schema-version-mismatch'
  | 'unsupported-target-control-registry'
  | 'unknown-selected-overlay-selector'
  | 'no-requested-controls'
  | 'duplicate-requested-control'
  | 'unknown-requested-control'
  | 'provider-selector-mismatch'
  | 'malformed-control-proposals'
  | 'malformed-control-proposal'
  | 'duplicate-control'
  | 'unknown-control'
  | 'unrequested-control'
  | 'missing-requested-control'
  | 'invalid-control-value'
  | 'operation-address-conflict';

export type DesignVariantCompileBlockedReason = {
  code: DesignVariantCompileBlockedCode;
  message: string;
  controlId?: string;
};

export type ResolvePromotedTargetResult =
  | {
      status: 'resolved';
      target: PromotedDesignVariantTarget;
    }
  | {
      status: 'blocked';
      reason: DesignVariantCompileBlockedReason;
    };

export type CompileProviderControlProposalsInput = {
  proposalSchemaVersion: unknown;
  targetNodeId: string;
  selectedOverlaySelector?: string;
  requestedControlIds: readonly string[];
  providerTargetSelector?: unknown;
  proposals: unknown;
};

export type CompileProviderControlProposalsResult =
  | {
      status: 'compiled';
      targetNodeId: SupportedDesignVariantTargetId;
      targetSelector: string;
      operations: readonly CompiledDesignVariantOperation[];
    }
  | {
      status: 'blocked';
      reason: DesignVariantCompileBlockedReason;
      operations: readonly [];
    };

type TrustedOperation = readonly [name: string, value: string];

type ControlDefinition = DesignVariantControlContract & {
  targetSelector: string;
  compile(value: unknown): readonly TrustedOperation[] | undefined;
};

type TargetDefinition = {
  nodeId: SupportedDesignVariantTargetId;
  label: string;
  selector: string;
  controls: Readonly<Record<string, ControlDefinition>>;
};

const MODULE_TABLE_ROOT = "[data-component='module-priority-table']";
const MODULE_TABLE_GRID = "[data-component='module-table-grid']";
const MODULE_TABLE_SELECTED_ROW = "[data-component='module-table-row'][data-selected='true']";
const CORRELATION_ROOT = "[data-component='runtime-static-correlation']";
const CORRELATION_GRID = "[data-component='correlation-chart-grid']";
const CORRELATION_POINT = "[data-component='correlation-chart-point']";
const CORRELATION_TOOLTIP = "[data-component='correlation-chart-tooltip']";
const CORRELATION_INSIGHT_GRID = "[data-component='correlation-insight-grid']";

const MODULE_DENSITY_OPERATIONS = {
  target: [
    ['--module-table-row-height', '29px'],
    ['--module-table-header-font-size', '8px'],
    ['--module-table-body-font-size', '10px'],
  ],
  compact: [
    ['--module-table-row-height', '25px'],
    ['--module-table-header-font-size', '7.5px'],
    ['--module-table-body-font-size', '9px'],
  ],
  comfortable: [
    ['--module-table-row-height', '34px'],
    ['--module-table-header-font-size', '9px'],
    ['--module-table-body-font-size', '11px'],
  ],
} as const satisfies Record<string, readonly TrustedOperation[]>;

const MODULE_SELECTED_TONE_OPERATIONS = {
  'option-e': [
    ['--module-table-selected-row-bg', 'var(--module-table-selected-row-tone-option-bg)'],
    [
      '--module-table-selected-row-hover-bg',
      'var(--module-table-selected-row-tone-option-hover-bg)',
    ],
    [
      '--module-table-selected-row-border-color',
      'var(--module-table-selected-row-tone-option-border)',
    ],
  ],
  strong: [
    ['--module-table-selected-row-bg', 'var(--module-table-selected-row-tone-strong-bg)'],
    [
      '--module-table-selected-row-hover-bg',
      'var(--module-table-selected-row-tone-strong-hover-bg)',
    ],
    [
      '--module-table-selected-row-border-color',
      'var(--module-table-selected-row-tone-strong-border)',
    ],
  ],
  quiet: [
    ['--module-table-selected-row-bg', 'var(--module-table-selected-row-tone-quiet-bg)'],
    [
      '--module-table-selected-row-hover-bg',
      'var(--module-table-selected-row-tone-quiet-hover-bg)',
    ],
    [
      '--module-table-selected-row-border-color',
      'var(--module-table-selected-row-tone-quiet-border)',
    ],
  ],
} as const satisfies Record<string, readonly TrustedOperation[]>;

const CORRELATION_TOOLTIP_OPERATIONS = {
  target: [
    ['--correlation-chart-tooltip-text-size', '8px'],
    ['--correlation-chart-tooltip-title-size', '8.8px'],
  ],
  compact: [
    ['--correlation-chart-tooltip-text-size', '7.4px'],
    ['--correlation-chart-tooltip-title-size', '8.1px'],
  ],
  comfortable: [
    ['--correlation-chart-tooltip-text-size', '8.8px'],
    ['--correlation-chart-tooltip-title-size', '9.4px'],
  ],
} as const satisfies Record<string, readonly TrustedOperation[]>;

const CORRELATION_INSIGHT_OPERATIONS = {
  target: [
    ['--correlation-insight-card-padding-y', '7px'],
    ['--correlation-insight-card-padding-x', '8px'],
  ],
  compact: [
    ['--correlation-insight-card-padding-y', '5px'],
    ['--correlation-insight-card-padding-x', '7px'],
  ],
  comfortable: [
    ['--correlation-insight-card-padding-y', '10px'],
    ['--correlation-insight-card-padding-x', '11px'],
  ],
} as const satisfies Record<string, readonly TrustedOperation[]>;

const DESIGN_VARIANT_TARGETS: Readonly<Record<SupportedDesignVariantTargetId, TargetDefinition>> = {
  'module-priority-table': {
    nodeId: 'module-priority-table',
    label: 'Module Priority Table',
    selector: MODULE_TABLE_ROOT,
    controls: {
      'module-table-density': enumControl({
        controlId: 'module-table-density',
        label: 'Table density',
        targetSelector: MODULE_TABLE_GRID,
        operations: MODULE_DENSITY_OPERATIONS,
      }),
      'module-table-min-width': numberControl({
        controlId: 'module-table-min-width',
        label: 'Table minimum width',
        targetSelector: MODULE_TABLE_GRID,
        minimum: 720,
        maximum: 1120,
        operationName: '--module-table-min-width',
        format: value => `${value}px`,
      }),
      'module-table-cell-padding': numberControl({
        controlId: 'module-table-cell-padding',
        label: 'Cell horizontal padding',
        targetSelector: MODULE_TABLE_GRID,
        minimum: 0,
        maximum: 18,
        operationName: '--module-table-cell-padding-x',
        format: value => `${value}px`,
      }),
      'module-table-selected-row-tone': enumControl({
        controlId: 'module-table-selected-row-tone',
        label: 'Selected row tone',
        targetSelector: MODULE_TABLE_SELECTED_ROW,
        operations: MODULE_SELECTED_TONE_OPERATIONS,
      }),
    },
  },
  'runtime-static-correlation': {
    nodeId: 'runtime-static-correlation',
    label: 'Runtime + Static Correlation',
    selector: CORRELATION_ROOT,
    controls: {
      'correlation-chart-grid-opacity': numberControl({
        controlId: 'correlation-chart-grid-opacity',
        label: 'Grid opacity',
        targetSelector: CORRELATION_GRID,
        minimum: 0.45,
        maximum: 1,
        operationName: '--correlation-chart-grid-opacity',
        format: String,
      }),
      'correlation-chart-point-scale': numberControl({
        controlId: 'correlation-chart-point-scale',
        label: 'Point scale',
        targetSelector: CORRELATION_POINT,
        minimum: 0.82,
        maximum: 1.22,
        operationName: '--correlation-chart-point-scale',
        format: String,
      }),
      'correlation-chart-tooltip-density': enumControl({
        controlId: 'correlation-chart-tooltip-density',
        label: 'Tooltip density',
        targetSelector: CORRELATION_TOOLTIP,
        operations: CORRELATION_TOOLTIP_OPERATIONS,
      }),
      'correlation-insight-card-density': enumControl({
        controlId: 'correlation-insight-card-density',
        label: 'Insight card density',
        targetSelector: CORRELATION_INSIGHT_GRID,
        operations: CORRELATION_INSIGHT_OPERATIONS,
      }),
    },
  },
};

export function resolvePromotedTarget(input: {
  targetNodeId: string;
  selectedOverlaySelector?: string;
  requestedControlIds: readonly string[];
}): ResolvePromotedTargetResult {
  const definition = targetDefinition(input.targetNodeId);
  if (!definition) {
    return blockedTarget(
      'unsupported-target-control-registry',
      `No trusted control registry is declared for target "${input.targetNodeId}".`,
    );
  }

  if (input.requestedControlIds.length === 0) {
    return blockedTarget('no-requested-controls', 'At least one requested control is required.');
  }

  const duplicateRequested = firstDuplicate(input.requestedControlIds);
  if (duplicateRequested) {
    return blockedTarget(
      'duplicate-requested-control',
      `Requested control "${duplicateRequested}" occurs more than once.`,
      duplicateRequested,
    );
  }

  const unknownRequested = input.requestedControlIds.find(
    controlId => !definition.controls[controlId],
  );
  if (unknownRequested) {
    return blockedTarget(
      'unknown-requested-control',
      `Control "${unknownRequested}" is not declared for target "${definition.nodeId}".`,
      unknownRequested,
    );
  }

  const selectedSelector = input.selectedOverlaySelector ?? definition.selector;
  const declaredSelectors = new Set([
    definition.selector,
    ...Object.values(definition.controls).map(control => control.targetSelector),
  ]);
  if (!declaredSelectors.has(selectedSelector)) {
    return blockedTarget(
      'unknown-selected-overlay-selector',
      `Overlay selector is not declared for target "${definition.nodeId}".`,
    );
  }

  const pinnedSelector = [...declaredSelectors].find(selector => selector === selectedSelector);
  if (!pinnedSelector) {
    return blockedTarget(
      'unknown-selected-overlay-selector',
      `Overlay selector is not declared for target "${definition.nodeId}".`,
    );
  }

  return {
    status: 'resolved',
    target: {
      nodeId: definition.nodeId,
      label: definition.label,
      selector: pinnedSelector,
      requestedControlIds: [...input.requestedControlIds],
    },
  };
}

export function compileProviderControlProposals(
  input: CompileProviderControlProposalsInput,
): CompileProviderControlProposalsResult {
  if (input.proposalSchemaVersion !== DESIGN_VARIANT_CONTROL_PROPOSAL_VERSION) {
    return blockedCompile(
      'schema-version-mismatch',
      `Expected proposal schema "${DESIGN_VARIANT_CONTROL_PROPOSAL_VERSION}".`,
    );
  }

  const resolution = resolvePromotedTarget(input);
  if (resolution.status === 'blocked') {
    return { ...resolution, operations: [] };
  }

  const { target } = resolution;
  if (
    input.providerTargetSelector !== undefined &&
    input.providerTargetSelector !== target.selector
  ) {
    return blockedCompile(
      'provider-selector-mismatch',
      'Provider selector evidence does not match the request-pinned selector.',
    );
  }

  if (!Array.isArray(input.proposals)) {
    return blockedCompile('malformed-control-proposals', 'Control proposals must be an array.');
  }

  const definition = DESIGN_VARIANT_TARGETS[target.nodeId];
  const requested = new Set(target.requestedControlIds);
  const parsed = new Map<string, readonly TrustedOperation[]>();

  for (const value of input.proposals) {
    if (!isExactControlProposal(value)) {
      return blockedCompile(
        'malformed-control-proposal',
        'Each proposal must contain only a string controlId and a string or number value.',
      );
    }

    if (parsed.has(value.controlId)) {
      return blockedCompile(
        'duplicate-control',
        `Control "${value.controlId}" occurs more than once in the candidate.`,
        value.controlId,
      );
    }

    const control = definition.controls[value.controlId];
    if (!control) {
      return blockedCompile(
        'unknown-control',
        `Control "${value.controlId}" is not declared for target "${target.nodeId}".`,
        value.controlId,
      );
    }
    if (!requested.has(value.controlId)) {
      return blockedCompile(
        'unrequested-control',
        `Control "${value.controlId}" was not requested.`,
        value.controlId,
      );
    }

    const operations = control.compile(value.value);
    if (!operations) {
      return blockedCompile(
        'invalid-control-value',
        `Value for control "${value.controlId}" does not match its declared value schema.`,
        value.controlId,
      );
    }
    parsed.set(value.controlId, operations);
  }

  const missing = target.requestedControlIds.find(controlId => !parsed.has(controlId));
  if (missing) {
    return blockedCompile(
      'missing-requested-control',
      `Requested control "${missing}" is missing from the candidate.`,
      missing,
    );
  }

  const operations: CompiledDesignVariantOperation[] = [];
  const operationNames = new Set<string>();
  for (const controlId of target.requestedControlIds) {
    const compiled = parsed.get(controlId);
    if (!compiled) {
      return blockedCompile(
        'missing-requested-control',
        `Requested control "${controlId}" is missing from the candidate.`,
        controlId,
      );
    }
    for (const [name, value] of compiled) {
      if (operationNames.has(name)) {
        return blockedCompile(
          'operation-address-conflict',
          `Trusted controls resolve to duplicate operation "${name}".`,
          controlId,
        );
      }
      operationNames.add(name);
      operations.push({ kind: 'css-variable', name, value });
    }
  }

  return {
    status: 'compiled',
    targetNodeId: target.nodeId,
    targetSelector: target.selector,
    operations,
  };
}

export function designVariantControlContracts(input: {
  targetNodeId: string;
  requestedControlIds: readonly string[];
}): readonly DesignVariantControlContract[] {
  const definition = targetDefinition(input.targetNodeId);
  if (!definition) {
    throw new Error(`Unsupported design variant target: ${input.targetNodeId}`);
  }

  const duplicate = firstDuplicate(input.requestedControlIds);
  if (duplicate) {
    throw new Error(`Duplicate requested design variant control: ${duplicate}`);
  }
  if (input.requestedControlIds.length === 0) {
    throw new Error('At least one requested design variant control is required.');
  }

  return input.requestedControlIds.map(controlId => {
    const control = definition.controls[controlId];
    if (!control) {
      throw new Error(
        `Unknown design variant control "${controlId}" for target "${definition.nodeId}".`,
      );
    }
    return {
      controlId: control.controlId,
      label: control.label,
      valueSchema:
        control.valueSchema.type === 'enum'
          ? { type: 'enum', values: [...control.valueSchema.values] }
          : { ...control.valueSchema },
    };
  });
}

function enumControl<
  const Operations extends Readonly<Record<string, readonly TrustedOperation[]>>,
>(input: {
  controlId: string;
  label: string;
  targetSelector: string;
  operations: Operations;
}): ControlDefinition {
  const values = Object.keys(input.operations);
  return {
    controlId: input.controlId,
    label: input.label,
    targetSelector: input.targetSelector,
    valueSchema: { type: 'enum', values },
    compile(value) {
      if (typeof value !== 'string' || !Object.hasOwn(input.operations, value)) {
        return undefined;
      }
      return input.operations[value];
    },
  };
}

function numberControl(input: {
  controlId: string;
  label: string;
  targetSelector: string;
  minimum: number;
  maximum: number;
  operationName: string;
  format(value: number): string;
}): ControlDefinition {
  return {
    controlId: input.controlId,
    label: input.label,
    targetSelector: input.targetSelector,
    valueSchema: {
      type: 'number',
      minimum: input.minimum,
      maximum: input.maximum,
    },
    compile(value) {
      if (
        typeof value !== 'number' ||
        !Number.isFinite(value) ||
        value < input.minimum ||
        value > input.maximum
      ) {
        return undefined;
      }
      return [[input.operationName, input.format(value)]];
    },
  };
}

function targetDefinition(targetNodeId: string): TargetDefinition | undefined {
  if (!Object.hasOwn(DESIGN_VARIANT_TARGETS, targetNodeId)) return undefined;
  return DESIGN_VARIANT_TARGETS[targetNodeId as SupportedDesignVariantTargetId];
}

function isExactControlProposal(value: unknown): value is ProviderControlProposal {
  if (!isRecord(value)) return false;
  const keys = Object.keys(value);
  return (
    keys.length === 2 &&
    keys.includes('controlId') &&
    keys.includes('value') &&
    typeof value.controlId === 'string' &&
    (typeof value.value === 'string' || typeof value.value === 'number')
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function firstDuplicate(values: readonly string[]): string | undefined {
  const seen = new Set<string>();
  return values.find(value => {
    if (seen.has(value)) return true;
    seen.add(value);
    return false;
  });
}

function blockedTarget(
  code: DesignVariantCompileBlockedCode,
  message: string,
  controlId?: string,
): Extract<ResolvePromotedTargetResult, { status: 'blocked' }> {
  return {
    status: 'blocked',
    reason: { code, message, ...(controlId ? { controlId } : {}) },
  };
}

function blockedCompile(
  code: DesignVariantCompileBlockedCode,
  message: string,
  controlId?: string,
): Extract<CompileProviderControlProposalsResult, { status: 'blocked' }> {
  return {
    status: 'blocked',
    reason: { code, message, ...(controlId ? { controlId } : {}) },
    operations: [],
  };
}
