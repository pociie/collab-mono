import type {
  DesignDirectionPlan,
  DesignIdeationBrief,
  DesignImageConcept,
  DesignPromptTargetSnapshot,
} from './design-concept-contracts.js';

export const DESIGN_IMAGE_QUALITY_CRITIC_PROFILE_VERSION =
  'design-editor/image-quality-critic/v1' as const;

export type DesignImageQualityScores = {
  requestFit: number;
  visualDistinctiveness: number;
  legibility: number;
  accessibility: number;
  dataFidelity: number;
  implementationFeasibility: number;
};

export type DesignImageQualityObservation = {
  providerId: string;
  modelId: string;
  scores: DesignImageQualityScores;
  findings: string[];
  regenerationGuidance: string;
};

export type DesignImageQualityCritique = DesignImageQualityObservation & {
  profileVersion: typeof DESIGN_IMAGE_QUALITY_CRITIC_PROFILE_VERSION;
  overallScore: number;
  disposition: 'accepted' | 'regenerate';
  rejectedCriteria: Array<keyof DesignImageQualityScores | 'overallScore'>;
  evaluatedAt: string;
};

export type DesignImageQualityCriticCapability =
  | {
      status: 'available';
      providerId: string;
      modelId: string;
      supportsAbort: boolean;
      billing?: {
        mode: 'free' | 'metered';
        currency?: string;
        estimatedMinorUnitsPerEvaluation?: number;
      };
    }
  | {
      status: 'unavailable';
      readiness: 'disabled' | 'incomplete';
      code: 'provider-not-selected' | 'credential-missing' | 'model-missing' | 'quote-missing';
      reason: string;
    };

export interface DesignImageQualityCriticPort {
  capability(): Promise<DesignImageQualityCriticCapability>;
  critique(
    input: {
      brief: DesignIdeationBrief;
      direction: DesignDirectionPlan;
      targetSnapshot?: DesignPromptTargetSnapshot;
      concept: DesignImageConcept;
    },
    signal: AbortSignal,
    onEvaluationStarted?: () => Promise<void>,
  ): Promise<DesignImageQualityObservation>;
}

export class UnavailableDesignImageQualityCriticAdapter implements DesignImageQualityCriticPort {
  constructor(
    private readonly reason = 'image-quality-critic-not-configured: generated concepts remain explicitly unevaluated by vision.',
    private readonly readiness: Extract<
      DesignImageQualityCriticCapability,
      { status: 'unavailable' }
    >['readiness'] = 'disabled',
    private readonly code: Extract<
      DesignImageQualityCriticCapability,
      { status: 'unavailable' }
    >['code'] = 'provider-not-selected',
  ) {}

  async capability(): Promise<DesignImageQualityCriticCapability> {
    return {
      status: 'unavailable',
      readiness: this.readiness,
      code: this.code,
      reason: this.reason,
    };
  }

  async critique(): Promise<DesignImageQualityObservation> {
    throw new Error(this.reason);
  }
}

const MINIMUM_SCORES: DesignImageQualityScores = {
  requestFit: 65,
  visualDistinctiveness: 55,
  legibility: 60,
  accessibility: 60,
  dataFidelity: 70,
  implementationFeasibility: 50,
};
const SCORE_KEYS = Object.keys(MINIMUM_SCORES) as Array<keyof DesignImageQualityScores>;
const MINIMUM_OVERALL_SCORE = 65;

export function evaluateDesignImageQualityObservation(input: {
  observation: DesignImageQualityObservation;
  evaluatedAt?: string;
}): DesignImageQualityCritique {
  const scores = validateScores(input.observation.scores);
  if (input.observation.findings.length < 1 || input.observation.findings.length > 8) {
    throw new Error('image quality critic must return 1-8 findings');
  }
  const overallScore = Math.round(
    scores.requestFit * 0.25 +
      scores.visualDistinctiveness * 0.15 +
      scores.legibility * 0.15 +
      scores.accessibility * 0.15 +
      scores.dataFidelity * 0.2 +
      scores.implementationFeasibility * 0.1,
  );
  const rejectedCriteria: Array<keyof DesignImageQualityScores | 'overallScore'> = (
    Object.entries(MINIMUM_SCORES) as Array<[keyof DesignImageQualityScores, number]>
  )
    .filter(([criterion, minimum]) => scores[criterion] < minimum)
    .map(([criterion]) => criterion);
  if (overallScore < MINIMUM_OVERALL_SCORE) rejectedCriteria.push('overallScore');

  return {
    profileVersion: DESIGN_IMAGE_QUALITY_CRITIC_PROFILE_VERSION,
    providerId: boundedString(input.observation.providerId, 'quality critic providerId', 128),
    modelId: boundedString(input.observation.modelId, 'quality critic modelId', 128),
    scores,
    overallScore,
    disposition: rejectedCriteria.length ? 'regenerate' : 'accepted',
    rejectedCriteria,
    findings: input.observation.findings
      .slice(0, 8)
      .map((finding, index) => boundedString(finding, `quality finding ${index}`, 320)),
    regenerationGuidance: boundedString(
      input.observation.regenerationGuidance,
      'quality regeneration guidance',
      600,
    ),
    evaluatedAt: input.evaluatedAt ?? new Date().toISOString(),
  };
}

function validateScores(scores: DesignImageQualityScores): DesignImageQualityScores {
  const record = scores as unknown as Record<string, unknown>;
  const keys = Object.keys(record);
  if (
    keys.length !== SCORE_KEYS.length ||
    !SCORE_KEYS.every(key => Object.hasOwn(record, key)) ||
    keys.some(key => !SCORE_KEYS.includes(key as keyof DesignImageQualityScores)) ||
    SCORE_KEYS.some(key => {
      const score = record[key];
      return !Number.isInteger(score) || (score as number) < 0 || (score as number) > 100;
    })
  ) {
    throw new Error('image quality critic scores must be closed integer values from 0 to 100');
  }
  return { ...scores };
}

function boundedString(value: string, label: string, maxLength: number): string {
  const normalized = value.trim();
  if (!normalized || normalized.length > maxLength) {
    throw new Error(`${label} must contain 1-${maxLength} characters`);
  }
  return normalized;
}
