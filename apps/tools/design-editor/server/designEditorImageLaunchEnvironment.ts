import { createHash } from 'node:crypto';
import {
  normalizeDesignEditorImageLaunchPolicy,
  type DesignEditorImageLaunchPolicy,
} from '@collab/app-tool-runtime';
import type { DesignEditorMcpLaunchEnvironment } from './spawnCollabAgentMcp';

export type ResolvedDesignEditorImageCredential = {
  providerId: 'openai';
  secret: string;
};

export type DesignEditorImageLaunchDiagnostics = {
  providerId: 'openai';
  modelId: string;
  policyRevision: string;
  configHash: string;
  generatorQuota: number;
  criticEnabled: boolean;
  timeoutMs: number;
  credentialStatus: 'resolved';
};

export function createDesignEditorImageLaunchEnvironment(input: {
  policy: DesignEditorImageLaunchPolicy;
  credential: ResolvedDesignEditorImageCredential;
}): {
  environment: DesignEditorMcpLaunchEnvironment;
  diagnostics: DesignEditorImageLaunchDiagnostics;
} {
  const policy = normalizeDesignEditorImageLaunchPolicy(input.policy);
  if (!policy) throw new Error('Invalid Design Editor image launch policy.');
  const secret = input.credential.secret.trim();
  if (!secret) throw new Error('Resolved image credential is empty.');
  if (input.credential.providerId !== policy.generator.providerId) {
    throw new Error('Resolved credential provider does not match the generator policy.');
  }

  const environment: DesignEditorMcpLaunchEnvironment = {
    COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER: policy.generator.providerId,
    COLLAB_DESIGN_EDITOR_IMAGE_MODEL: policy.generator.modelId,
    COLLAB_DESIGN_EDITOR_IMAGE_COST_PER_CANDIDATE_MINOR: String(
      policy.generator.quote.unitCostMinor,
    ),
    COLLAB_DESIGN_EDITOR_IMAGE_MAX_COST_MINOR: String(policy.maxCostMinor),
    COLLAB_DESIGN_EDITOR_IMAGE_QUOTA: String(policy.generator.quotaUnits),
    COLLAB_DESIGN_EDITOR_IMAGE_TIMEOUT_MS: String(policy.timeoutMs),
    OPENAI_API_KEY: secret,
    ...(policy.critic.enabled
      ? {
          COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_PROVIDER: policy.critic.providerId,
          COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_MODEL: policy.critic.modelId,
          COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_COST_PER_EVALUATION_MINOR: String(
            policy.critic.quote.unitCostMinor,
          ),
          COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_QUOTA: String(policy.critic.quotaUnits),
        }
      : {}),
  };
  const configHash = launchConfigHash(policy);
  return {
    environment,
    diagnostics: {
      providerId: policy.generator.providerId,
      modelId: policy.generator.modelId,
      policyRevision: policy.expectedPolicyRevision ?? policy.generator.quote.revision,
      configHash,
      generatorQuota: policy.generator.quotaUnits,
      criticEnabled: policy.critic.enabled,
      timeoutMs: policy.timeoutMs,
      credentialStatus: 'resolved',
    },
  };
}

function launchConfigHash(policy: DesignEditorImageLaunchPolicy): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        schemaVersion: policy.schemaVersion,
        expectedPolicyRevision: policy.expectedPolicyRevision,
        generator: policy.generator,
        critic: policy.critic,
        maxCostMinor: policy.maxCostMinor,
        timeoutMs: policy.timeoutMs,
      }),
    )
    .digest('hex');
}
