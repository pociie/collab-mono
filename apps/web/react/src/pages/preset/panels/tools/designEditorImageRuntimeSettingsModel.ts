import {
  DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
  type DesignEditorImageLaunchPolicy,
} from '@collab/app-tool-runtime';

export const DESIGN_EDITOR_GENERATOR_QUOTA = 12;
export const DESIGN_EDITOR_CRITIC_QUOTA = 12;
export const DESIGN_EDITOR_IMAGE_TIMEOUT_MS = 180_000;

export type DesignEditorCriticDraft =
  | { enabled: false }
  | {
      enabled: true;
      modelId: string;
      unitCostMinor: number;
      quoteRevision: string;
    };

export function requiredDesignEditorRuntimeCostMinor(input: {
  generatorUnitCostMinor: number;
  critic: DesignEditorCriticDraft;
}): number {
  return (
    input.generatorUnitCostMinor * DESIGN_EDITOR_GENERATOR_QUOTA +
    (input.critic.enabled ? input.critic.unitCostMinor * DESIGN_EDITOR_CRITIC_QUOTA : 0)
  );
}

export function createDesignEditorImageRuntimePolicy(input: {
  connectionRef: string;
  generatorModelId: string;
  generatorUnitCostMinor: number;
  generatorQuoteRevision: string;
  critic: DesignEditorCriticDraft;
  maxCostMinor: number;
  now: string;
}): DesignEditorImageLaunchPolicy {
  return {
    schemaVersion: DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
    expectedPolicyRevision: input.now,
    generator: {
      connectionRef: input.connectionRef,
      providerId: 'openai',
      modelId: input.generatorModelId.trim(),
      quote: {
        currency: 'USD',
        unit: 'generator-candidate',
        unitCostMinor: input.generatorUnitCostMinor,
        revision: input.generatorQuoteRevision.trim(),
      },
      quotaUnits: DESIGN_EDITOR_GENERATOR_QUOTA,
    },
    critic: input.critic.enabled
      ? {
          enabled: true,
          connectionRef: input.connectionRef,
          providerId: 'openai',
          modelId: input.critic.modelId.trim(),
          quote: {
            currency: 'USD',
            unit: 'vision-critic-evaluation',
            unitCostMinor: input.critic.unitCostMinor,
            revision: input.critic.quoteRevision.trim(),
          },
          quotaUnits: DESIGN_EDITOR_CRITIC_QUOTA,
        }
      : { enabled: false },
    maxCostMinor: input.maxCostMinor,
    timeoutMs: DESIGN_EDITOR_IMAGE_TIMEOUT_MS,
    updatedAt: input.now,
  };
}
