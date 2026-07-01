import type {
  ConsensusReport,
  WorkflowAIToolPolicy,
} from '../runtime/prompt-run-runtime-snapshots.js';

export class WorkspaceEditApprovalReason {
  private constructor(
    private readonly toolPolicy: WorkflowAIToolPolicy,
    private readonly consensus: ConsensusReport | undefined,
    private readonly gateSummary: string,
  ) {}

  static forRequest(input: {
    readonly toolPolicy: WorkflowAIToolPolicy;
    readonly consensus?: ConsensusReport;
    readonly gateSummary: string;
  }): WorkspaceEditApprovalReason {
    return new WorkspaceEditApprovalReason(input.toolPolicy, input.consensus, input.gateSummary);
  }

  text(): string {
    return [
      this.toolPolicy.workspaceEdit === 'proposalOnly'
        ? '현재 모델 권한이 제안 모드이므로, 파일 적용 전 사용자 승인이 필요합니다.'
        : '워크스페이스 수정 권한이 허용되어 있지만, 로컬 파일 쓰기 전 사용자 확인을 거칩니다.',
      this.consensusGateReason(),
    ].filter(Boolean).join('\n\n');
  }

  private consensusGateReason(): string | undefined {
    if (!this.consensus) return undefined;
    return [
      this.gateSummary,
      `agreement=${Math.round(this.consensus.agreementScore * 100)}%, quorum=${this.consensus.quorumStatus}`,
      this.consensus.unresolvedRisks.length ? `남은 리스크: ${this.consensus.unresolvedRisks.join(', ')}` : '',
      this.consensus.recommendations.length ? `권장 조치: ${this.consensus.recommendations.join(' ')}` : '',
    ].filter(Boolean).join('\n');
  }
}
