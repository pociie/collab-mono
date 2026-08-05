export type PromptRunShadowWorkspaceState =
  | { readonly status: 'not_requested' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'present_untrusted'; readonly root: string };

export interface PromptRunShadowCapabilityRequestProjection {
  readonly capabilityId: string;
}

export interface PromptRunShadowWorkspaceProjectionSnapshot {
  readonly state: PromptRunShadowWorkspaceState;
  readonly authorityLookupExpected: boolean;
}

export class PromptRunShadowWorkspaceProjection {
  project(input: {
    readonly capabilityRequests: readonly PromptRunShadowCapabilityRequestProjection[];
    readonly candidateWorkspacePath?: string;
  }): PromptRunShadowWorkspaceProjectionSnapshot {
    const requested = input.capabilityRequests.some(
      request =>
        request.capabilityId === 'workspace.read' || request.capabilityId === 'workspace.write',
    );
    if (!requested) {
      return Object.freeze({
        state: Object.freeze({ status: 'not_requested' }),
        authorityLookupExpected: false,
      });
    }
    if (!input.candidateWorkspacePath) {
      return Object.freeze({
        state: Object.freeze({ status: 'unavailable' }),
        authorityLookupExpected: true,
      });
    }
    return Object.freeze({
      state: Object.freeze({
        status: 'present_untrusted',
        root: input.candidateWorkspacePath,
      }),
      authorityLookupExpected: true,
    });
  }
}
