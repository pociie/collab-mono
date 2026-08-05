import type { AiDesignVariant, ComponentRecipeVariant } from '../mcp/toolTypes';
import { variantExecutionEligibility } from '../gallery/variantExecutionEligibility';
import { sha256CanonicalKey } from './componentRecipePreviewCandidate';
import type {
  PlacementCandidate,
  PlacementDecision,
  PlacementDropTarget,
} from './variantPlacementModel';

export const PLACEMENT_PROVENANCE_VERSION = 'design-editor/placement-provenance/v1' as const;

export type PlacementPreviewSemantics =
  | 'registered-style-retarget'
  | 'state-driven-recipe-preview'
  | 'proposal-only';

export interface PlacementVariantSetRef {
  conceptSetId?: string;
  artifactRevision: number;
  planFingerprint?: string;
  requestId: string;
}

export interface PlacementProvenance {
  schemaVersion: typeof PLACEMENT_PROVENANCE_VERSION;
  sessionId: string;
  inputMethod: 'pointer' | 'keyboard';
  candidate: {
    id: string;
    kind: PlacementCandidate['kind'];
    originalTargetId: string;
    originalTargetSelector: string;
    requiredCapability: string;
    executionPolicy: PlacementCandidate['executionPolicy'];
  };
  variantSet: PlacementVariantSetRef;
  dropTarget: {
    zoneId: string;
    targetId: string;
    selector: string;
    targetKind: PlacementDropTarget['targetKind'];
    layoutContextRevision: number;
  };
  placementIntent: Extract<PlacementDecision, { accepted: true }>['intent'];
  disposition: Extract<PlacementDecision, { accepted: true }>['disposition'];
  previewSemantics: PlacementPreviewSemantics;
  proposalReason?: Extract<PlacementDecision, { accepted: true }>['proposalReason'];
  acceptedPreviewEvidence: {
    state: 'accepted' | 'not-applied-proposal';
    operationIds: string[];
    atomic: boolean;
    rollbackSupported: boolean;
    writesSource: false;
  };
  recipeIdentity?: {
    registryId: string;
    registryVersion: string;
    manifestHash: `sha256:${string}`;
    recipeId: string;
    recipeRevision: number;
    recipeHash: `sha256:${string}`;
    rendererId: string;
  };
  createdAt: string;
  integrityHash: `sha256:${string}`;
}

export async function createPlacementProvenance(input: {
  sessionId: string;
  inputMethod: 'pointer' | 'keyboard';
  candidate: PlacementCandidate;
  originalTargetSelector: string;
  variantSet: PlacementVariantSetRef;
  target: PlacementDropTarget;
  decision: Extract<PlacementDecision, { accepted: true }>;
  operationIds?: readonly string[];
  recipe?: ComponentRecipeVariant;
  now?: string;
  hash?: (canonical: string) => Promise<`sha256:${string}`>;
}): Promise<PlacementProvenance> {
  validatePlacementProvenanceInput(input);
  const previewSemantics = semanticsFor(input.candidate, input.decision);
  const proposal = input.decision.disposition === 'proposal-only';
  const material = {
    schemaVersion: PLACEMENT_PROVENANCE_VERSION,
    sessionId: input.sessionId,
    inputMethod: input.inputMethod,
    candidate: {
      id: input.candidate.id,
      kind: input.candidate.kind,
      originalTargetId: input.candidate.originalTargetId,
      originalTargetSelector: input.originalTargetSelector,
      requiredCapability: input.candidate.requiredCapability,
      executionPolicy: input.candidate.executionPolicy,
    },
    variantSet: { ...input.variantSet },
    dropTarget: {
      zoneId: input.target.zoneId,
      targetId: input.target.targetId,
      selector: input.target.selector,
      targetKind: input.target.targetKind,
      layoutContextRevision: input.target.layoutContextRevision,
    },
    placementIntent: { ...input.decision.intent },
    disposition: input.decision.disposition,
    previewSemantics,
    ...(input.decision.proposalReason ? { proposalReason: input.decision.proposalReason } : {}),
    acceptedPreviewEvidence: {
      state: proposal ? ('not-applied-proposal' as const) : ('accepted' as const),
      operationIds: proposal ? [] : [...new Set(input.operationIds ?? [])].sort(),
      atomic: !proposal,
      rollbackSupported: !proposal,
      writesSource: false as const,
    },
    ...(input.recipe
      ? {
          recipeIdentity: {
            registryId: input.recipe.recipeRef.registryId,
            registryVersion: input.recipe.recipeRef.registryVersion,
            manifestHash: input.recipe.recipeRef.manifestHash,
            recipeId: input.recipe.recipeRef.recipeId,
            recipeRevision: input.recipe.recipeRef.recipeRevision,
            recipeHash: input.recipe.recipeRef.recipeHash,
            rendererId: input.recipe.recipeRef.rendererId,
          },
        }
      : {}),
    createdAt: input.now ?? new Date().toISOString(),
  };
  const integrityHash = await (input.hash ?? sha256CanonicalKey)(canonicalJson(material));
  return { ...material, integrityHash };
}

export function compileStylePlacementRetarget(input: {
  variant: AiDesignVariant;
  candidate: PlacementCandidate;
  target: PlacementDropTarget;
  decision: Extract<PlacementDecision, { accepted: true }>;
}): AiDesignVariant {
  const { variant, candidate, target, decision } = input;
  if (
    candidate.id !== variant.id ||
    candidate.kind !== 'executable-style' ||
    candidate.executionPolicy !== 'reversible-style-preview' ||
    candidate.originalTargetId !== variant.targetNodeId ||
    decision.disposition !== 'reversible-preview' ||
    decision.intent.containerTargetId !== target.targetId ||
    decision.intent.requiredCapability !== candidate.requiredCapability ||
    decision.intent.layoutContextRevision !== target.layoutContextRevision ||
    !target.accepts.includes(candidate.requiredCapability) ||
    !target.modes.includes(decision.intent.mode) ||
    target.placementPolicy !== 'reversible-preview'
  ) {
    throw new Error('style placement retarget does not match the committed placement');
  }
  const originalEligibility = variantExecutionEligibility(variant);
  if (!originalEligibility.eligible || !variant.validation) {
    throw new Error('style placement retarget requires a validated executable variant');
  }
  const retargeted: AiDesignVariant = {
    ...variant,
    targetNodeId: target.targetId,
    targetSelector: target.selector,
    operations: variant.operations.map(operation => ({ ...operation })),
    validation: {
      ...variant.validation,
      targetNodeId: target.targetId,
      targetSelector: target.selector,
      controlIds: [...variant.validation.controlIds],
    },
  };
  const retargetedEligibility = variantExecutionEligibility(retargeted);
  if (!retargetedEligibility.eligible) {
    throw new Error(`style placement retarget is not allowed: ${retargetedEligibility.reason}`);
  }
  return retargeted;
}

function validatePlacementProvenanceInput(input: {
  sessionId: string;
  candidate: PlacementCandidate;
  originalTargetSelector: string;
  variantSet: PlacementVariantSetRef;
  target: PlacementDropTarget;
  decision: Extract<PlacementDecision, { accepted: true }>;
  operationIds?: readonly string[];
  recipe?: ComponentRecipeVariant;
}) {
  if (
    !input.sessionId.trim() ||
    !input.originalTargetSelector.trim() ||
    !input.variantSet.requestId.trim() ||
    !Number.isSafeInteger(input.variantSet.artifactRevision) ||
    input.variantSet.artifactRevision < 0 ||
    input.decision.intent.containerTargetId !== input.target.targetId ||
    input.decision.intent.requiredCapability !== input.candidate.requiredCapability ||
    input.decision.intent.layoutContextRevision !== input.target.layoutContextRevision
  ) {
    throw new Error('placement provenance input is incomplete or inconsistent');
  }
  if (input.decision.disposition === 'proposal-only' && (input.operationIds?.length ?? 0) > 0) {
    throw new Error('proposal-only placement cannot claim applied preview operations');
  }
  if (input.candidate.kind === 'component-recipe' && !input.recipe) {
    throw new Error('component recipe placement requires pinned recipe identity');
  }
  if (input.recipe && input.recipe.id !== input.candidate.id) {
    throw new Error('component recipe placement candidate identity mismatch');
  }
}

function semanticsFor(
  candidate: PlacementCandidate,
  decision: Extract<PlacementDecision, { accepted: true }>,
): PlacementPreviewSemantics {
  if (decision.disposition === 'proposal-only') return 'proposal-only';
  return candidate.kind === 'component-recipe'
    ? 'state-driven-recipe-preview'
    : 'registered-style-retarget';
}

function canonicalJson(value: unknown): string {
  return JSON.stringify(sortJson(value));
}

function sortJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJson);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, item]) => [key, sortJson(item)]),
    );
  }
  return value;
}
