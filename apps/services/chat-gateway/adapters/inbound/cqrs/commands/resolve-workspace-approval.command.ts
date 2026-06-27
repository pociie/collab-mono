export class ResolveWorkspaceApprovalCommand {
  constructor(readonly input: {
    approvalId: string;
    approved: boolean;
    resolvedAt: number;
  }) {}
}
