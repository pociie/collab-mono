import type {
  WorkspaceEditApprovalResolutionCommand,
} from '../../../../domain/prompt-run/index.js';

export class ResolveWorkspaceApprovalCommand {
  constructor(readonly input: WorkspaceEditApprovalResolutionCommand) {}
}
