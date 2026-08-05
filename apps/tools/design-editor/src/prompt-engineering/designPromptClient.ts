import type {
  DesignConceptCountPlan,
  DesignDirectionPlan,
  DesignIdeationBrief,
} from '../ideation/designIdeationModel';
import { designEditorToolSessionHeaders } from '../mcp/toolSessionBinding';

export interface ProviderControlProposal {
  controlId: string;
  value: string | number;
}

export interface ProviderVariantProposal {
  directionId: string;
  title: string;
  summary: string;
  controlProposals: ProviderControlProposal[];
}

export interface ProviderVariantProposalSet {
  schemaVersion: 'design-editor/variant-control-proposal/v1';
  variants: ProviderVariantProposal[];
}

interface DesignPromptBridgeResponse {
  ok: boolean;
  summary?: string;
  profileVersion?: string;
  promptHash?: `sha256:${string}`;
  providerId?: string;
  modelId?: string;
  output?: unknown;
}

export async function planDesignDirectionsWithLocalCodex(input: {
  brief: DesignIdeationBrief;
  targetCount: number;
}) {
  const response = await callDesignPrompt({
    profile: 'direction-plan',
    brief: input.brief,
    targetCount: input.targetCount,
  });
  const output = asRecord(response.output, 'direction planning output');
  if (!Array.isArray(output.directions)) {
    throw new Error('Design Editor direction planning output has no directions array.');
  }
  return {
    status: 'completed' as const,
    directions: output.directions as DesignDirectionPlan[],
    providerId: requiredMetadata(response.providerId, 'providerId'),
    modelId: requiredMetadata(response.modelId, 'modelId'),
    promptProfileVersion: requiredPromptProfile(response.profileVersion),
    promptHash: requiredPromptHash(response.promptHash),
  };
}

export async function generateVariantProposalsWithLocalCodex(input: {
  brief: DesignIdeationBrief;
  target: {
    nodeId: string;
    label?: string;
    targetKind?: string;
  };
  requestedControlIds: string[];
  directions: DesignDirectionPlan[];
  countPlan: Pick<
    DesignConceptCountPlan,
    'targetCount' | 'batchSize' | 'maxRegenerationRounds' | 'reason'
  >;
}): Promise<ProviderVariantProposalSet> {
  const response = await callDesignPrompt({
    profile: 'variant-control-proposal',
    ...input,
  });
  const output = asRecord(response.output, 'variant proposal output');
  if (
    output.schemaVersion !== 'design-editor/variant-control-proposal/v1' ||
    !Array.isArray(output.variants)
  ) {
    throw new Error('Design Editor variant proposal output has an unsupported schema.');
  }
  return output as unknown as ProviderVariantProposalSet;
}

async function callDesignPrompt(body: Record<string, unknown>): Promise<DesignPromptBridgeResponse> {
  const response = await fetch('/api/design-prompt', {
    method: 'POST',
    headers: designEditorToolSessionHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  });
  const payload = (await response.json()) as DesignPromptBridgeResponse;
  if (!response.ok || !payload.ok) {
    throw new Error(
      payload.summary?.trim() || `Design Editor structured prompting failed: HTTP ${response.status}`,
    );
  }
  return payload;
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be an object.`);
  }
  return value as Record<string, unknown>;
}

function requiredMetadata(value: string | undefined, label: string): string {
  if (!value?.trim()) throw new Error(`Design Editor prompt response is missing ${label}.`);
  return value;
}

function requiredPromptProfile(
  value: string | undefined,
): 'design-editor/direction-planner/v2' {
  if (value !== 'design-editor/direction-planner/v2') {
    throw new Error(`Unsupported Design Editor direction prompt profile: ${value ?? '(missing)'}`);
  }
  return value;
}

function requiredPromptHash(value: `sha256:${string}` | undefined): `sha256:${string}` {
  if (!value || !/^sha256:[a-f0-9]{64}$/u.test(value)) {
    throw new Error('Design Editor prompt response is missing a valid prompt hash.');
  }
  return value;
}
