import type {
  PlacementIntent,
  PreviewDropMode,
  PreviewDropTarget,
  PreviewDropZone,
} from '../preview-placement/index.js';

export const PREVIEW_COMPONENT_RECIPE_CANDIDATE_SCHEMA =
  'collab-design-preview/component-recipe-candidate/v1' as const;
export const PREVIEW_EXECUTABLE_COMPONENT_RECIPE_CANDIDATE_SCHEMA =
  'collab-design-preview/executable-component-recipe-candidate/v1' as const;

export type PreviewSha256 = `sha256:${string}`;

export type PreviewJsonValue =
  | null
  | boolean
  | number
  | string
  | PreviewJsonValue[]
  | { [key: string]: PreviewJsonValue };

export type PreviewComponentRecipeDescriptor = {
  kind: 'component-recipe';
  recipeId: string;
  recipeRevision: number;
  recipeHash: PreviewSha256;
  requiredCapability: string;
  allowedTargetKinds: PreviewDropZone['targetKind'][];
  allowedModes: PreviewDropMode[];
  dataBindingRefs: string[];
  proposalOnly: true;
};

export type PreviewExecutableComponentRecipeDescriptor = Omit<
  PreviewComponentRecipeDescriptor,
  'proposalOnly'
> & {
  proposalOnly: false;
  executionPolicy: 'state-driven-preview';
};

export type PreviewComponentRecipeCatalogEntry =
  | PreviewComponentRecipeDescriptor
  | PreviewExecutableComponentRecipeDescriptor;

export type PreviewComponentRecipeCandidate = {
  kind: 'component-recipe';
  candidateId: string;
  candidateHash: PreviewSha256;
  candidateCanonicalKey: string;
  recipeId: string;
  recipeRevision: number;
  recipeHash: PreviewSha256;
  props: Record<string, PreviewJsonValue>;
  dataBindingRef: string;
  requiredCapability: string;
  executionPolicy: 'proposal-only';
  sourceApplyAllowed: false;
};

export type PreviewExecutableComponentRecipeCandidate = Omit<
  PreviewComponentRecipeCandidate,
  'executionPolicy'
> & {
  executionPolicy: 'state-driven-preview';
};

export type PreviewVariantPlacement = {
  candidate: PreviewComponentRecipeCandidate;
  target: PreviewDropTarget;
  placementIntent: PlacementIntent;
};

export type PreviewExecutableVariantPlacement = Omit<PreviewVariantPlacement, 'candidate'> & {
  candidate: PreviewExecutableComponentRecipeCandidate;
  operationId: string;
  expectedRendererStateRevision: number;
};

export type PreviewPlacementBlockReason =
  | 'recipe-not-registered'
  | 'recipe-revision-mismatch'
  | 'recipe-hash-mismatch'
  | 'candidate-hash-mismatch'
  | 'data-binding-not-registered'
  | 'invalid-props'
  | 'drop-zone-not-registered'
  | 'drop-zone-not-compatible'
  | 'stale-layout-context'
  | 'runtime-data-contract-not-preserved'
  | 'accessibility-contract-not-preserved';

export type PreviewPlacementReport =
  | {
      compatible: true;
      disposition: 'proposal-only';
      candidateId: string;
      candidateHash: PreviewSha256;
      recipeId: string;
      recipeRevision: number;
      recipeHash: PreviewSha256;
      preservesRuntimeData: true;
      preservesAccessibility: true;
      mutationApplied: false;
      sourceApplyAllowed: false;
    }
  | {
      compatible: false;
      disposition: 'blocked';
      candidateId: string;
      mutationApplied: false;
      sourceApplyAllowed: false;
      reason: PreviewPlacementBlockReason;
    };

export type PreviewComponentRecipeExecutionReceipt = {
  operationId: string;
  candidateId: string;
  candidateHash: PreviewSha256;
  recipeId: string;
  recipeRevision: number;
  recipeHash: PreviewSha256;
  dataBindingRef: string;
  requiredCapability: string;
  zoneId: string;
  mode: PreviewDropMode;
  layoutContextRevision: number;
  rendererStateRevision: number;
  atomic: true;
  rollbackSupported: true;
  domMutationApplied: false;
  sourceApplyAllowed: false;
};

export type PreviewPlacementApplyBlockReason =
  | PreviewPlacementBlockReason
  | 'proposal-only-recipe'
  | 'renderer-state-conflict'
  | 'operation-conflict'
  | 'atomic-apply-failed';

export type PreviewPlacementApplyResult =
  | {
      applied: true;
      disposition: 'state-driven-preview';
      receipt: PreviewComponentRecipeExecutionReceipt;
      atomic: true;
      domMutationApplied: false;
      sourceApplyAllowed: false;
    }
  | {
      applied: false;
      disposition: 'blocked';
      operationId: string;
      reason: PreviewPlacementApplyBlockReason;
      stateChanged: false;
      rollbackPerformed: boolean;
      atomic: true;
      domMutationApplied: false;
      sourceApplyAllowed: false;
    };

export type PreviewPlacementResetInput = {
  receipt: PreviewComponentRecipeExecutionReceipt;
  expectedRendererStateRevision: number;
};

export type PreviewPlacementResetResult =
  | {
      reset: true;
      operationId: string;
      rendererStateRevision: number;
      atomic: true;
      domMutationApplied: false;
      sourceApplyAllowed: false;
    }
  | {
      reset: false;
      operationId: string;
      reason:
        | 'operation-not-found'
        | 'receipt-mismatch'
        | 'renderer-state-conflict'
        | 'atomic-reset-failed';
      stateChanged: false;
      rollbackPerformed: boolean;
      atomic: true;
      domMutationApplied: false;
      sourceApplyAllowed: false;
    };

export type PreviewComponentRecipeCandidateValidation =
  | {
      valid: true;
      canonicalKey: string;
    }
  | {
      valid: false;
      reason: 'invalid-candidate' | 'invalid-props' | 'candidate-hash-mismatch';
    };

export type PreviewExecutableComponentRecipeCandidateValidation =
  PreviewComponentRecipeCandidateValidation;

export function createPreviewComponentRecipeCandidateCanonicalKey(
  candidate: Pick<
    PreviewComponentRecipeCandidate,
    'recipeId' | 'recipeRevision' | 'recipeHash' | 'props' | 'dataBindingRef' | 'requiredCapability'
  >,
): string {
  return canonicalJson({
    schemaVersion: PREVIEW_COMPONENT_RECIPE_CANDIDATE_SCHEMA,
    recipeId: candidate.recipeId,
    recipeRevision: candidate.recipeRevision,
    recipeHash: candidate.recipeHash,
    props: candidate.props,
    dataBindingRef: candidate.dataBindingRef,
    requiredCapability: candidate.requiredCapability,
  });
}

export function createPreviewExecutableComponentRecipeCandidateCanonicalKey(
  candidate: Pick<
    PreviewExecutableComponentRecipeCandidate,
    'recipeId' | 'recipeRevision' | 'recipeHash' | 'props' | 'dataBindingRef' | 'requiredCapability'
  >,
): string {
  return canonicalJson({
    schemaVersion: PREVIEW_EXECUTABLE_COMPONENT_RECIPE_CANDIDATE_SCHEMA,
    executionPolicy: 'state-driven-preview',
    recipeId: candidate.recipeId,
    recipeRevision: candidate.recipeRevision,
    recipeHash: candidate.recipeHash,
    props: candidate.props,
    dataBindingRef: candidate.dataBindingRef,
    requiredCapability: candidate.requiredCapability,
  });
}

export function validatePreviewComponentRecipeCandidate(
  value: unknown,
): PreviewComponentRecipeCandidateValidation {
  if (!isPreviewComponentRecipeCandidate(value)) {
    return { valid: false, reason: 'invalid-candidate' };
  }

  let canonicalKey: string;
  try {
    canonicalKey = createPreviewComponentRecipeCandidateCanonicalKey(value);
  } catch {
    return { valid: false, reason: 'invalid-props' };
  }

  if (value.candidateCanonicalKey !== canonicalKey) {
    return { valid: false, reason: 'candidate-hash-mismatch' };
  }

  return { valid: true, canonicalKey };
}

export function validatePreviewExecutableComponentRecipeCandidate(
  value: unknown,
): PreviewExecutableComponentRecipeCandidateValidation {
  if (!isPreviewExecutableComponentRecipeCandidate(value)) {
    return { valid: false, reason: 'invalid-candidate' };
  }

  let canonicalKey: string;
  try {
    canonicalKey = createPreviewExecutableComponentRecipeCandidateCanonicalKey(value);
  } catch {
    return { valid: false, reason: 'invalid-props' };
  }

  return value.candidateCanonicalKey === canonicalKey
    ? { valid: true, canonicalKey }
    : { valid: false, reason: 'candidate-hash-mismatch' };
}

export function isPreviewComponentRecipeDescriptor(
  value: unknown,
): value is PreviewComponentRecipeDescriptor {
  if (!isRecord(value)) return false;
  return (
    value.kind === 'component-recipe' &&
    isNonEmptyString(value.recipeId) &&
    isPositiveRevision(value.recipeRevision) &&
    isPreviewSha256(value.recipeHash) &&
    isTargetSpecificRecipeCapability(value.requiredCapability) &&
    isStringArray(value.allowedTargetKinds, isPreviewDropTargetKind) &&
    value.allowedTargetKinds.length > 0 &&
    isStringArray(value.allowedModes, isPreviewDropMode) &&
    value.allowedModes.length > 0 &&
    isStringArray(value.dataBindingRefs, isNonEmptyString) &&
    value.dataBindingRefs.length > 0 &&
    value.proposalOnly === true
  );
}

export function isPreviewComponentRecipeCatalogEntry(
  value: unknown,
): value is PreviewComponentRecipeCatalogEntry {
  if (isPreviewComponentRecipeDescriptor(value)) return true;
  if (!isRecord(value)) return false;
  const proposalProjection = { ...value, proposalOnly: true };
  return (
    value.proposalOnly === false &&
    value.executionPolicy === 'state-driven-preview' &&
    isPreviewComponentRecipeDescriptor(proposalProjection)
  );
}

export function isPreviewPlacementReportForCandidate(
  value: unknown,
  candidate: PreviewComponentRecipeCandidate,
): value is PreviewPlacementReport {
  if (
    !isRecord(value) ||
    value.candidateId !== candidate.candidateId ||
    value.mutationApplied !== false ||
    value.sourceApplyAllowed !== false
  ) {
    return false;
  }

  if (value.compatible === false) {
    return value.disposition === 'blocked' && isPreviewPlacementBlockReason(value.reason);
  }

  return (
    value.compatible === true &&
    value.disposition === 'proposal-only' &&
    value.candidateHash === candidate.candidateHash &&
    value.recipeId === candidate.recipeId &&
    value.recipeRevision === candidate.recipeRevision &&
    value.recipeHash === candidate.recipeHash &&
    value.preservesRuntimeData === true &&
    value.preservesAccessibility === true
  );
}

export function createBlockedPreviewPlacementReport(
  candidateId: string,
  reason: PreviewPlacementBlockReason,
): PreviewPlacementReport {
  return {
    compatible: false,
    disposition: 'blocked',
    candidateId,
    mutationApplied: false,
    sourceApplyAllowed: false,
    reason,
  };
}

export function isPreviewPlacementApplyResultForInput(
  value: unknown,
  input: PreviewExecutableVariantPlacement,
): value is PreviewPlacementApplyResult {
  if (
    !isRecord(value) ||
    value.atomic !== true ||
    value.domMutationApplied !== false ||
    value.sourceApplyAllowed !== false
  ) {
    return false;
  }
  if (value.applied === false) {
    return (
      value.disposition === 'blocked' &&
      value.operationId === input.operationId &&
      value.stateChanged === false &&
      typeof value.rollbackPerformed === 'boolean' &&
      isPreviewPlacementApplyBlockReason(value.reason)
    );
  }
  if (value.applied !== true || value.disposition !== 'state-driven-preview') {
    return false;
  }
  return (
    isPreviewComponentRecipeExecutionReceipt(value.receipt, input) &&
    value.receipt.rendererStateRevision === input.expectedRendererStateRevision + 1
  );
}

export function isPreviewPlacementResetResultForInput(
  value: unknown,
  input: PreviewPlacementResetInput,
): value is PreviewPlacementResetResult {
  if (
    !isRecord(value) ||
    value.operationId !== input.receipt.operationId ||
    value.atomic !== true ||
    value.domMutationApplied !== false ||
    value.sourceApplyAllowed !== false
  ) {
    return false;
  }
  if (value.reset === false) {
    return (
      value.stateChanged === false &&
      typeof value.rollbackPerformed === 'boolean' &&
      (value.reason === 'operation-not-found' ||
        value.reason === 'receipt-mismatch' ||
        value.reason === 'renderer-state-conflict' ||
        value.reason === 'atomic-reset-failed')
    );
  }
  return (
    value.reset === true && value.rendererStateRevision === input.expectedRendererStateRevision + 1
  );
}

export function isPreviewPlacementResetInput(value: unknown): value is PreviewPlacementResetInput {
  if (
    !isRecord(value) ||
    !isNonNegativeRevision(value.expectedRendererStateRevision) ||
    !isRecord(value.receipt)
  ) {
    return false;
  }
  const receipt = value.receipt;
  return (
    isNonEmptyString(receipt.operationId) &&
    isNonEmptyString(receipt.candidateId) &&
    isPreviewSha256(receipt.candidateHash) &&
    isNonEmptyString(receipt.recipeId) &&
    isPositiveRevision(receipt.recipeRevision) &&
    isPreviewSha256(receipt.recipeHash) &&
    isNonEmptyString(receipt.dataBindingRef) &&
    isTargetSpecificRecipeCapability(receipt.requiredCapability) &&
    isNonEmptyString(receipt.zoneId) &&
    isPreviewDropMode(receipt.mode) &&
    isNonNegativeRevision(receipt.layoutContextRevision) &&
    isNonNegativeRevision(receipt.rendererStateRevision) &&
    receipt.rendererStateRevision === value.expectedRendererStateRevision &&
    receipt.atomic === true &&
    receipt.rollbackSupported === true &&
    receipt.domMutationApplied === false &&
    receipt.sourceApplyAllowed === false
  );
}

function isPreviewComponentRecipeCandidate(
  value: unknown,
): value is PreviewComponentRecipeCandidate {
  return (
    isRecord(value) &&
    value.kind === 'component-recipe' &&
    isNonEmptyString(value.candidateId) &&
    isPreviewSha256(value.candidateHash) &&
    isNonEmptyString(value.candidateCanonicalKey) &&
    isNonEmptyString(value.recipeId) &&
    isPositiveRevision(value.recipeRevision) &&
    isPreviewSha256(value.recipeHash) &&
    isRecord(value.props) &&
    isNonEmptyString(value.dataBindingRef) &&
    isTargetSpecificRecipeCapability(value.requiredCapability) &&
    value.executionPolicy === 'proposal-only' &&
    value.sourceApplyAllowed === false
  );
}

function isPreviewExecutableComponentRecipeCandidate(
  value: unknown,
): value is PreviewExecutableComponentRecipeCandidate {
  return (
    isRecord(value) &&
    value.kind === 'component-recipe' &&
    isNonEmptyString(value.candidateId) &&
    isPreviewSha256(value.candidateHash) &&
    isNonEmptyString(value.candidateCanonicalKey) &&
    isNonEmptyString(value.recipeId) &&
    isPositiveRevision(value.recipeRevision) &&
    isPreviewSha256(value.recipeHash) &&
    isRecord(value.props) &&
    isNonEmptyString(value.dataBindingRef) &&
    isTargetSpecificRecipeCapability(value.requiredCapability) &&
    value.executionPolicy === 'state-driven-preview' &&
    value.sourceApplyAllowed === false
  );
}

function isPreviewComponentRecipeExecutionReceipt(
  value: unknown,
  input: PreviewExecutableVariantPlacement,
): value is PreviewComponentRecipeExecutionReceipt {
  if (!isRecord(value)) return false;
  return (
    value.operationId === input.operationId &&
    value.candidateId === input.candidate.candidateId &&
    value.candidateHash === input.candidate.candidateHash &&
    value.recipeId === input.candidate.recipeId &&
    value.recipeRevision === input.candidate.recipeRevision &&
    value.recipeHash === input.candidate.recipeHash &&
    value.dataBindingRef === input.candidate.dataBindingRef &&
    value.requiredCapability === input.candidate.requiredCapability &&
    value.zoneId === input.target.zoneId &&
    value.mode === input.target.mode &&
    value.layoutContextRevision === input.placementIntent.layoutContextRevision &&
    isNonNegativeRevision(value.rendererStateRevision) &&
    value.atomic === true &&
    value.rollbackSupported === true &&
    value.domMutationApplied === false &&
    value.sourceApplyAllowed === false
  );
}

function isPreviewPlacementApplyBlockReason(
  value: unknown,
): value is PreviewPlacementApplyBlockReason {
  return (
    isPreviewPlacementBlockReason(value) ||
    value === 'proposal-only-recipe' ||
    value === 'renderer-state-conflict' ||
    value === 'operation-conflict' ||
    value === 'atomic-apply-failed'
  );
}

function canonicalJson(value: PreviewJsonValue): string {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Preview JSON numbers must be finite.');
    return JSON.stringify(Object.is(value, -0) ? 0 : value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(item => canonicalJson(item)).join(',')}]`;
  }
  if (!isRecord(value)) {
    throw new Error('Preview recipe props must contain JSON values only.');
  }
  const keys = Object.keys(value).sort();
  return `{${keys.map(key => `${JSON.stringify(key)}:${canonicalJson(value[key] as PreviewJsonValue)}`).join(',')}}`;
}

function isPreviewSha256(value: unknown): value is PreviewSha256 {
  return typeof value === 'string' && /^sha256:[a-f0-9]{64}$/.test(value);
}

function isPositiveRevision(value: unknown) {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isNonNegativeRevision(value: unknown) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isTargetSpecificRecipeCapability(value: unknown) {
  return typeof value === 'string' && /^component-recipe:[a-z0-9][a-z0-9._-]*$/.test(value);
}

function isStringArray<T extends string>(
  value: unknown,
  guard: (item: unknown) => item is T,
): value is T[] {
  return Array.isArray(value) && value.every(guard);
}

function isPreviewDropTargetKind(value: unknown): value is PreviewDropZone['targetKind'] {
  return value === 'component' || value === 'container' || value === 'slot';
}

function isPreviewDropMode(value: unknown): value is PreviewDropMode {
  return value === 'replace' || value === 'inside' || value === 'before' || value === 'after';
}

function isPreviewPlacementBlockReason(value: unknown): value is PreviewPlacementBlockReason {
  return (
    value === 'recipe-not-registered' ||
    value === 'recipe-revision-mismatch' ||
    value === 'recipe-hash-mismatch' ||
    value === 'candidate-hash-mismatch' ||
    value === 'data-binding-not-registered' ||
    value === 'invalid-props' ||
    value === 'drop-zone-not-registered' ||
    value === 'drop-zone-not-compatible' ||
    value === 'stale-layout-context' ||
    value === 'runtime-data-contract-not-preserved' ||
    value === 'accessibility-contract-not-preserved'
  );
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
