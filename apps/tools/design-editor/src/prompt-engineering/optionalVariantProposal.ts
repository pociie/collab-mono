import {
  generateVariantProposalsWithLocalCodex,
  type ProviderVariantProposalSet,
} from './designPromptClient';

export type VariantProposalAttempt =
  | { status: 'available'; proposal: ProviderVariantProposalSet }
  | { status: 'unavailable'; reason: string };

/**
 * Executable control proposals improve the live-preview channel, but they are
 * not a prerequisite for reference-image generation. Keep the failure local so
 * the MCP can still create the durable concept set and dispatch an independently
 * configured image provider.
 */
export async function attemptOptionalVariantProposal(
  input: Parameters<typeof generateVariantProposalsWithLocalCodex>[0],
  runner: typeof generateVariantProposalsWithLocalCodex = generateVariantProposalsWithLocalCodex,
): Promise<VariantProposalAttempt> {
  try {
    return { status: 'available', proposal: await runner(input) };
  } catch (error) {
    return {
      status: 'unavailable',
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}
