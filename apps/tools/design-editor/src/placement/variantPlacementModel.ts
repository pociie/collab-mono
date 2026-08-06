export const PLACEMENT_CAPABILITIES = {
  styleVariant: 'style-variant',
  componentRecipe: 'component-recipe',
  imageAsset: 'image-asset',
} as const;

export type PlacementCapability =
  | (typeof PLACEMENT_CAPABILITIES)[keyof typeof PLACEMENT_CAPABILITIES]
  | (string & {});

export type PlacementMode = 'replace' | 'inside' | 'before' | 'after';

export type PlacementCandidateKind = 'executable-style' | 'component-recipe' | 'image-concept';

export type PlacementCandidate = {
  id: string;
  kind: PlacementCandidateKind;
  originalTargetId: string;
  requiredCapability: PlacementCapability;
  supportedModes: readonly PlacementMode[];
  preferredModes?: readonly PlacementMode[];
  retargetPolicy: 'registered-compatible-target' | 'original-target-only';
  executionPolicy: 'reversible-style-preview' | 'state-driven-recipe-preview' | 'proposal-only';
};

/**
 * Tool-local projection of a registered preview drop zone.
 *
 * The serializable protocol remains owned by design-preview. This projection
 * only contains the fields the editor needs for deterministic decisions.
 */
export type PlacementDropTarget = {
  zoneId: string;
  targetId: string;
  selector: string;
  targetKind: 'component' | 'container' | 'slot';
  accepts: readonly string[];
  modes: readonly PlacementMode[];
  placementPolicy: 'reversible-preview' | 'proposal-only' | 'forbidden';
  layoutContextRevision: number;
};

export type NormalizedPoint = {
  x: number;
  y: number;
};

export type PlacementIntent = {
  mode: PlacementMode;
  containerTargetId: string;
  anchorTargetId?: string;
  normalizedPoint: NormalizedPoint;
  siblingHint?: string;
  requiredCapability: string;
  layoutContextRevision: number;
};

export type PlacementIncompatibilityReason =
  | 'invalid-layout-revision'
  | 'invalid-normalized-point'
  | 'stale-layout-context'
  | 'capability-not-accepted'
  | 'image-asset-target-required'
  | 'original-target-required'
  | 'requested-mode-not-supported-by-candidate'
  | 'requested-mode-not-supported-by-target'
  | 'missing-compatible-mode'
  | 'missing-anchor-target'
  | 'target-forbidden';

export type PlacementProposalReason =
  | 'candidate-requires-structural-placement'
  | 'target-is-proposal-only';

export type PlacementCompatibility =
  | {
      compatible: true;
      disposition: 'reversible-preview';
      mode: PlacementMode;
    }
  | {
      compatible: true;
      disposition: 'proposal-only';
      mode: PlacementMode;
      reason: PlacementProposalReason;
    }
  | {
      compatible: false;
      disposition: 'rejected';
      reason: PlacementIncompatibilityReason;
    };

export type PlacementDecision =
  | {
      accepted: true;
      disposition: 'reversible-preview' | 'proposal-only';
      intent: PlacementIntent;
      proposalReason?: PlacementProposalReason;
    }
  | {
      accepted: false;
      reason: PlacementIncompatibilityReason;
    };

export type SelectPlacementModeInput = {
  candidateModes: readonly PlacementMode[];
  targetModes: readonly PlacementMode[];
  preferredModes?: readonly PlacementMode[];
  requestedMode?: PlacementMode;
};

const DEFAULT_MODE_PRIORITY: readonly PlacementMode[] = ['replace', 'inside', 'before', 'after'];

export function selectPlacementMode(input: SelectPlacementModeInput):
  | { selected: true; mode: PlacementMode }
  | {
      selected: false;
      reason:
        | 'requested-mode-not-supported-by-candidate'
        | 'requested-mode-not-supported-by-target'
        | 'missing-compatible-mode';
    } {
  const candidateModes = uniqueModes(input.candidateModes);
  const targetModes = uniqueModes(input.targetModes);

  if (input.requestedMode) {
    if (!candidateModes.includes(input.requestedMode)) {
      return { selected: false, reason: 'requested-mode-not-supported-by-candidate' };
    }
    if (!targetModes.includes(input.requestedMode)) {
      return { selected: false, reason: 'requested-mode-not-supported-by-target' };
    }
    return { selected: true, mode: input.requestedMode };
  }

  const priority = uniqueModes([...(input.preferredModes ?? []), ...DEFAULT_MODE_PRIORITY]);
  const mode = priority.find(
    candidateMode => candidateModes.includes(candidateMode) && targetModes.includes(candidateMode),
  );
  return mode ? { selected: true, mode } : { selected: false, reason: 'missing-compatible-mode' };
}

export function evaluatePlacementCompatibility(input: {
  candidate: PlacementCandidate;
  target: PlacementDropTarget;
  frozenLayoutContextRevision: number;
  currentLayoutContextRevision: number;
  requestedMode?: PlacementMode;
}): PlacementCompatibility {
  const {
    candidate,
    target,
    frozenLayoutContextRevision,
    currentLayoutContextRevision,
    requestedMode,
  } = input;

  if (
    !validLayoutRevision(frozenLayoutContextRevision) ||
    !validLayoutRevision(currentLayoutContextRevision) ||
    !validLayoutRevision(target.layoutContextRevision)
  ) {
    return {
      compatible: false,
      disposition: 'rejected',
      reason: 'invalid-layout-revision',
    };
  }

  if (
    currentLayoutContextRevision !== frozenLayoutContextRevision ||
    target.layoutContextRevision !== frozenLayoutContextRevision
  ) {
    return {
      compatible: false,
      disposition: 'rejected',
      reason: 'stale-layout-context',
    };
  }

  if (target.placementPolicy === 'forbidden') {
    return { compatible: false, disposition: 'rejected', reason: 'target-forbidden' };
  }

  if (!target.accepts.includes(candidate.requiredCapability)) {
    return {
      compatible: false,
      disposition: 'rejected',
      reason:
        candidate.kind === 'image-concept'
          ? 'image-asset-target-required'
          : 'capability-not-accepted',
    };
  }

  if (
    candidate.retargetPolicy === 'original-target-only' &&
    target.targetId !== candidate.originalTargetId
  ) {
    return {
      compatible: false,
      disposition: 'rejected',
      reason: 'original-target-required',
    };
  }

  const modeSelection = selectPlacementMode({
    candidateModes: candidate.supportedModes,
    targetModes: target.modes,
    preferredModes: candidate.preferredModes,
    requestedMode,
  });
  if (!modeSelection.selected) {
    return {
      compatible: false,
      disposition: 'rejected',
      reason: modeSelection.reason,
    };
  }

  if (candidate.executionPolicy === 'proposal-only') {
    return {
      compatible: true,
      disposition: 'proposal-only',
      mode: modeSelection.mode,
      reason: 'candidate-requires-structural-placement',
    };
  }

  if (target.placementPolicy === 'proposal-only') {
    return {
      compatible: true,
      disposition: 'proposal-only',
      mode: modeSelection.mode,
      reason: 'target-is-proposal-only',
    };
  }

  return {
    compatible: true,
    disposition: 'reversible-preview',
    mode: modeSelection.mode,
  };
}

export function createPlacementDecision(input: {
  candidate: PlacementCandidate;
  target: PlacementDropTarget;
  frozenLayoutContextRevision: number;
  currentLayoutContextRevision: number;
  normalizedPoint: NormalizedPoint;
  requestedMode?: PlacementMode;
  anchorTargetId?: string;
  siblingHint?: string;
}): PlacementDecision {
  if (!Number.isFinite(input.normalizedPoint.x) || !Number.isFinite(input.normalizedPoint.y)) {
    return { accepted: false, reason: 'invalid-normalized-point' };
  }

  const compatibility = evaluatePlacementCompatibility(input);
  if (!compatibility.compatible) {
    return { accepted: false, reason: compatibility.reason };
  }

  const anchorTargetId =
    input.anchorTargetId ?? (compatibility.mode === 'replace' ? input.target.targetId : undefined);
  if ((compatibility.mode === 'before' || compatibility.mode === 'after') && !anchorTargetId) {
    return { accepted: false, reason: 'missing-anchor-target' };
  }

  const intent: PlacementIntent = {
    mode: compatibility.mode,
    containerTargetId: input.target.targetId,
    normalizedPoint: clampNormalizedPoint(input.normalizedPoint),
    requiredCapability: input.candidate.requiredCapability,
    layoutContextRevision: input.frozenLayoutContextRevision,
    ...(anchorTargetId ? { anchorTargetId } : {}),
    ...(input.siblingHint ? { siblingHint: input.siblingHint } : {}),
  };

  return compatibility.disposition === 'proposal-only'
    ? {
        accepted: true,
        disposition: 'proposal-only',
        intent,
        proposalReason: compatibility.reason,
      }
    : {
        accepted: true,
        disposition: 'reversible-preview',
        intent,
      };
}

export function placementReasonMessage(
  reason: PlacementIncompatibilityReason | PlacementProposalReason,
): string {
  switch (reason) {
    case 'invalid-layout-revision':
      return '배치 레이아웃 정보가 올바르지 않습니다.';
    case 'invalid-normalized-point':
      return '배치 좌표가 올바르지 않습니다.';
    case 'stale-layout-context':
      return '드래그 중 레이아웃이 변경되었습니다. 대상을 다시 확인해 주세요.';
    case 'capability-not-accepted':
      return '이 대상은 선택한 시안 유형을 받지 않습니다.';
    case 'image-asset-target-required':
      return '이미지 시안은 이미지 에셋을 받도록 등록된 대상에만 배치할 수 있습니다.';
    case 'original-target-required':
      return '이 시안은 원래 대상에서만 사용할 수 있습니다.';
    case 'requested-mode-not-supported-by-candidate':
      return '선택한 배치 방식은 이 시안에서 지원되지 않습니다.';
    case 'requested-mode-not-supported-by-target':
      return '선택한 배치 방식은 이 대상에서 지원되지 않습니다.';
    case 'missing-compatible-mode':
      return '시안과 대상이 함께 지원하는 배치 방식이 없습니다.';
    case 'missing-anchor-target':
      return '앞/뒤 배치에 필요한 기준 요소를 찾지 못했습니다.';
    case 'target-forbidden':
      return '이 대상에는 시안을 배치할 수 없습니다.';
    case 'candidate-requires-structural-placement':
      return '구조 변경이 필요한 시안이므로 제안으로만 보관됩니다.';
    case 'target-is-proposal-only':
      return '이 대상은 배치 미리보기를 지원하지 않아 제안으로만 보관됩니다.';
  }
}

function validLayoutRevision(revision: number): boolean {
  return Number.isSafeInteger(revision) && revision >= 0;
}

function uniqueModes(modes: readonly PlacementMode[]): PlacementMode[] {
  return [...new Set(modes)];
}

function clampNormalizedPoint(point: NormalizedPoint): NormalizedPoint {
  return {
    x: clampUnit(point.x),
    y: clampUnit(point.y),
  };
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}
