export type ConsensusDecision =
  | 'proceed'
  | 'proceed_with_approval'
  | 'request_context'
  | 'stop';

export type ConsensusQuorumStatus = 'met' | 'not_met';

export interface ConsensusReport {
  readonly agreementScore: number;
  readonly quorumStatus: ConsensusQuorumStatus;
  readonly dissentCount: number;
  readonly unresolvedRisks: readonly string[];
  readonly decision: ConsensusDecision;
  readonly recommendations: readonly string[];
}

export interface ConsensusCandidateOutput {
  readonly agentId: string;
  readonly label?: string;
  readonly content: string;
  readonly risks?: readonly string[];
  readonly requiresApproval?: boolean;
}

export interface ConsensusEvaluationInput {
  readonly outputs: readonly ConsensusCandidateOutput[];
  readonly quorumSize?: number;
  readonly minAgreementScore?: number;
  readonly riskyAction?: boolean;
}

export type ConsensusEvaluationOutcomeSnapshot = ConsensusReport;

export interface ConsensusMergeInput {
  readonly baseAnswer?: string;
  readonly consensus?: ConsensusReport;
}

export interface ConsensusMergeDecision {
  readonly action: ConsensusDecision;
  readonly finalAnswer?: string;
  readonly summary: string;
  readonly requiresApproval: boolean;
  readonly shouldStop: boolean;
  readonly shouldRequestContext: boolean;
}

export type ConsensusMergeOutcomeSnapshot = ConsensusMergeDecision;

export interface ConsensusCandidateSourceRunOutput {
  readonly kind: string;
  readonly summary: string;
  readonly content?: string;
  readonly data?: unknown;
}

export interface ConsensusCandidateSourceRun {
  readonly id: string;
  readonly label?: string;
  readonly output?: ConsensusCandidateSourceRunOutput;
}

function cloneConsensusOutput(output: ConsensusCandidateOutput): ConsensusCandidateOutput {
  return {
    agentId: output.agentId,
    label: output.label,
    content: output.content,
    risks: output.risks ? [...output.risks] : undefined,
    requiresApproval: output.requiresApproval,
  };
}

function hasFlag(data: unknown, flag: string): boolean {
  return Boolean(data && typeof data === 'object' && flag in data && data[flag as keyof typeof data] === true);
}

function cloneCandidateRun(run: ConsensusCandidateSourceRun): ConsensusCandidateSourceRun {
  return {
    id: run.id,
    label: run.label,
    output: run.output
      ? {
          kind: run.output.kind,
          summary: run.output.summary,
          content: run.output.content,
          data: cloneUnknown(run.output.data),
        }
      : undefined,
  };
}

function cloneUnknown(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(cloneUnknown);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, cloneUnknown(item)]),
    );
  }
  return value;
}

export interface ConsensusCandidateProfileSnapshot {
  readonly scaffoldOnly: boolean;
  readonly requiresApproval: boolean;
  readonly content?: string;
  readonly risks?: readonly string[];
}

export class ConsensusCandidateProfile {
  private constructor(
    private readonly scaffoldOnlyValue: boolean,
    private readonly requiresApprovalValue: boolean,
    private readonly contentValue: string | undefined,
    private readonly risksValue: readonly string[] | undefined,
  ) {}

  static fromRun(run: ConsensusCandidateSourceRun): ConsensusCandidateProfile {
    const content = run.output?.content?.trim() || run.output?.summary?.trim() || undefined;
    return new ConsensusCandidateProfile(
      hasFlag(run.output?.data, 'scaffoldOnly'),
      run.output?.kind === 'workspace_edit' || hasFlag(run.output?.data, 'requiresApproval'),
      content,
      run.output?.kind === 'error' && run.output.summary ? [run.output.summary] : undefined,
    );
  }

  isScaffoldOnly(): boolean {
    return this.scaffoldOnlyValue;
  }

  requiresApproval(): boolean {
    return this.requiresApprovalValue;
  }

  content(): string | undefined {
    return this.contentValue;
  }

  risks(): readonly string[] | undefined {
    return this.risksValue ? [...this.risksValue] : undefined;
  }

  snapshot(): ConsensusCandidateProfileSnapshot {
    return {
      scaffoldOnly: this.scaffoldOnlyValue,
      requiresApproval: this.requiresApprovalValue,
      content: this.contentValue,
      risks: this.risks(),
    };
  }
}

export class ConsensusCandidate {
  private constructor(private readonly run: ConsensusCandidateSourceRun) {}

  static fromRun(run: ConsensusCandidateSourceRun): ConsensusCandidate {
    return new ConsensusCandidate(run);
  }

  profile(): ConsensusCandidateProfile {
    return ConsensusCandidateProfile.fromRun(this.run);
  }

  isScaffoldOnly(): boolean {
    return this.profile().isScaffoldOnly();
  }

  content(): string | undefined {
    return this.profile().content();
  }

  risks(): readonly string[] | undefined {
    return this.profile().risks();
  }

  requiresApproval(): boolean {
    return this.profile().requiresApproval();
  }

  toOutput(): ConsensusCandidateOutput | undefined {
    const profile = this.profile();
    if (profile.isScaffoldOnly()) return undefined;
    const content = profile.content();
    if (!content) return undefined;
    return {
      agentId: this.run.id,
      label: this.run.label,
      content,
      risks: profile.risks(),
      requiresApproval: profile.requiresApproval(),
    };
  }
}

export class ConsensusCandidateCollection {
  private constructor(private readonly runs: readonly ConsensusCandidateSourceRun[]) {}

  static fromRuns(runs: readonly ConsensusCandidateSourceRun[]): ConsensusCandidateCollection {
    return new ConsensusCandidateCollection(runs.map(cloneCandidateRun));
  }

  outputs(): readonly ConsensusCandidateOutput[] {
    return this.runs.flatMap(run => {
      const output = ConsensusCandidate.fromRun(run).toOutput();
      return output ? [output] : [];
    });
  }
}

export class ConsensusEvaluationOutcome {
  private constructor(private readonly value: ConsensusEvaluationOutcomeSnapshot) {}

  static from(report: ConsensusReport): ConsensusEvaluationOutcome {
    return new ConsensusEvaluationOutcome({
      agreementScore: report.agreementScore,
      quorumStatus: report.quorumStatus,
      dissentCount: report.dissentCount,
      unresolvedRisks: [...report.unresolvedRisks],
      decision: report.decision,
      recommendations: [...report.recommendations],
    });
  }

  decision(): ConsensusDecision {
    return this.value.decision;
  }

  quorumStatus(): ConsensusQuorumStatus {
    return this.value.quorumStatus;
  }

  agreementScore(): number {
    return this.value.agreementScore;
  }

  unresolvedRisks(): readonly string[] {
    return [...this.value.unresolvedRisks];
  }

  recommendations(): readonly string[] {
    return [...this.value.recommendations];
  }

  requiresApprovalGate(): boolean {
    return this.value.decision === 'proceed_with_approval';
  }

  requestsMoreContext(): boolean {
    return this.value.decision === 'request_context';
  }

  stopsExecution(): boolean {
    return this.value.decision === 'stop';
  }

  report(): ConsensusReport {
    return {
      agreementScore: this.value.agreementScore,
      quorumStatus: this.value.quorumStatus,
      dissentCount: this.value.dissentCount,
      unresolvedRisks: [...this.value.unresolvedRisks],
      decision: this.value.decision,
      recommendations: [...this.value.recommendations],
    };
  }
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into',
  '그리고', '하지만', '또는', '으로', '에서', '입니다', '합니다',
]);

function tokenize(content: string): Set<string> {
  return new Set(
    content
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, ' ')
      .split(/\s+/)
      .map(token => token.trim())
      .filter(token => token.length > 2 && !STOP_WORDS.has(token)),
  );
}

export class ConsensusEvaluation {
  private constructor(
    private readonly input: ConsensusEvaluationInput,
    private readonly outputSet: ConsensusOutputSet,
  ) {}

  static from(input: ConsensusEvaluationInput): ConsensusEvaluation {
    return new ConsensusEvaluation(
      {
        quorumSize: input.quorumSize,
        minAgreementScore: input.minAgreementScore,
        riskyAction: input.riskyAction,
        outputs: input.outputs.map(cloneConsensusOutput),
      },
      ConsensusOutputSet.from(input.outputs),
    );
  }

  outcome(): ConsensusEvaluationOutcome {
    const quorumSize = this.input.quorumSize ?? 2;
    const agreementScore = this.averagePairAgreement();
    const reportDecision = this.decision(agreementScore);
    return ConsensusEvaluationOutcome.from({
      agreementScore,
      quorumStatus: this.outputSet.quorumStatus(quorumSize),
      dissentCount: this.dissentCount(),
      unresolvedRisks: this.outputSet.unresolvedRisks(),
      decision: reportDecision,
      recommendations: this.recommendations(reportDecision),
    });
  }

  report(): ConsensusReport {
    return this.outcome().report();
  }

  private averagePairAgreement(): number {
    return ConsensusAgreementMatrix.from(this.outputSet.outputs()).averagePairAgreement();
  }

  private dissentCount(): number {
    return ConsensusAgreementMatrix.from(this.outputSet.outputs()).dissentCount();
  }

  private decision(agreementScore: number): ConsensusDecision {
    const minAgreement = this.input.minAgreementScore ?? 0.55;
    if (!this.outputSet.meetsQuorum(this.input.quorumSize ?? 2)) return 'request_context';
    if (this.outputSet.hasUnresolvedRisks() || this.outputSet.requiresApprovalGate()) {
      return 'proceed_with_approval';
    }
    if (this.input.riskyAction && agreementScore < 0.85) return 'proceed_with_approval';
    if (agreementScore >= minAgreement) return 'proceed';
    if (agreementScore < 0.25) return 'stop';
    return 'request_context';
  }

  private recommendations(reportDecision: ConsensusDecision): string[] {
    const items: string[] = [];
    if (!this.outputSet.meetsQuorum(this.input.quorumSize ?? 2)) {
      items.push('합의 판단에 필요한 agent output 수가 부족합니다.');
    }
    if (reportDecision === 'request_context') {
      items.push('불일치 원인을 줄이기 위해 추가 컨텍스트 또는 명시적인 성공 기준이 필요합니다.');
    }
    if (reportDecision === 'proceed_with_approval') {
      items.push('위험 또는 승인 조건이 남아 있어 사용자 승인 게이트를 거쳐야 합니다.');
    }
    if (reportDecision === 'stop') {
      items.push('agent output 간 합의가 낮아 실행을 중단하고 작업 범위를 재정의해야 합니다.');
    }
    return items;
  }
}

class ConsensusAgreementMatrix {
  private constructor(private readonly outputsValue: readonly ConsensusCandidateOutput[]) {}

  static from(outputs: readonly ConsensusCandidateOutput[]): ConsensusAgreementMatrix {
    return new ConsensusAgreementMatrix(outputs.map(cloneConsensusOutput));
  }

  averagePairAgreement(): number {
    const scores = this.pairAgreementScores();
    if (this.outputsValue.length <= 1) {
      return this.outputsValue.length === 1 ? 1 : 0;
    }
    const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    return Math.round(average * 100) / 100;
  }

  dissentCount(): number {
    if (this.outputsValue.length <= 1) return 0;
    return this.outputsValue.filter(output => this.dissentsFromAny(output)).length;
  }

  private pairAgreementScores(): readonly number[] {
    const scores: number[] = [];
    for (let i = 0; i < this.outputsValue.length; i += 1) {
      for (let j = i + 1; j < this.outputsValue.length; j += 1) {
        scores.push(this.pairAgreement(
          this.outputsValue[i]!.content,
          this.outputsValue[j]!.content,
        ));
      }
    }
    return scores;
  }

  private dissentsFromAny(output: ConsensusCandidateOutput): boolean {
    return this.outputsValue.some(other => (
      other !== output &&
      this.pairAgreement(output.content, other.content) < 0.35
    ));
  }

  private pairAgreement(left: string, right: string): number {
    const a = tokenize(left);
    const b = tokenize(right);
    if (a.size === 0 && b.size === 0) return 1;
    if (a.size === 0 || b.size === 0) return 0;
    const intersection = [...a].filter(token => b.has(token)).length;
    const union = new Set([...a, ...b]).size;
    return union === 0 ? 0 : intersection / union;
  }
}

class ConsensusOutputSet {
  private constructor(private readonly outputsValue: readonly ConsensusCandidateOutput[]) {}

  static from(outputs: readonly ConsensusCandidateOutput[]): ConsensusOutputSet {
    return new ConsensusOutputSet(outputs.map(cloneConsensusOutput));
  }

  outputs(): readonly ConsensusCandidateOutput[] {
    return this.outputsValue.map(cloneConsensusOutput);
  }

  meetsQuorum(quorumSize: number): boolean {
    return this.outputsValue.length >= quorumSize;
  }

  quorumStatus(quorumSize: number): ConsensusQuorumStatus {
    return this.meetsQuorum(quorumSize) ? 'met' : 'not_met';
  }

  unresolvedRisks(): readonly string[] {
    return [...new Set(this.outputsValue.flatMap(output => output.risks ?? []))];
  }

  hasUnresolvedRisks(): boolean {
    return this.unresolvedRisks().length > 0;
  }

  requiresApprovalGate(): boolean {
    return this.outputsValue.some(output => output.requiresApproval === true);
  }
}

export class ConsensusMerge {
  private constructor(private readonly input: ConsensusMergeInput) {}

  static from(input: ConsensusMergeInput): ConsensusMerge {
    return new ConsensusMerge(input);
  }

  outcome(): ConsensusMergeOutcome {
    const consensus = this.input.consensus;
    if (!consensus) {
      return ConsensusMergeOutcome.from({
        action: 'proceed',
        finalAnswer: this.input.baseAnswer,
        summary: 'consensus 결과가 없어 primary output으로 진행합니다.',
        requiresApproval: false,
        shouldStop: false,
        shouldRequestContext: false,
      });
    }

    if (consensus.decision === 'stop') {
      return ConsensusMergeOutcome.from({
        action: 'stop',
        finalAnswer: this.stopAnswer(),
        summary: 'consensus가 stop을 결정했습니다.',
        requiresApproval: false,
        shouldStop: true,
        shouldRequestContext: false,
      });
    }

    if (consensus.decision === 'request_context') {
      return ConsensusMergeOutcome.from({
        action: 'request_context',
        finalAnswer: this.requestContextAnswer(),
        summary: 'consensus가 추가 컨텍스트를 요청했습니다.',
        requiresApproval: false,
        shouldStop: false,
        shouldRequestContext: true,
      });
    }

    const note = this.consensusNote();
    return ConsensusMergeOutcome.from({
      action: consensus.decision,
      finalAnswer: [this.input.baseAnswer, note].filter(Boolean).join(''),
      summary: consensus.decision === 'proceed_with_approval'
        ? 'consensus가 승인 게이트를 포함한 진행을 결정했습니다.'
        : 'consensus가 진행 가능하다고 판단했습니다.',
      requiresApproval: consensus.decision === 'proceed_with_approval',
      shouldStop: false,
      shouldRequestContext: false,
    });
  }

  decision(): ConsensusMergeDecision {
    return this.outcome().decision();
  }

  private consensusNote(): string | undefined {
    const consensus = this.input.consensus;
    if (!consensus) return undefined;
    const risks = consensus.unresolvedRisks.length
      ? `\n남은 리스크: ${consensus.unresolvedRisks.join(', ')}`
      : '';
    const recommendations = consensus.recommendations.length
      ? `\n권장 조치: ${consensus.recommendations.join(' ')}`
      : '';
    return [
      `\n\n[Dynamic Workflow Consensus]`,
      `decision=${consensus.decision}, agreement=${Math.round(consensus.agreementScore * 100)}%, quorum=${consensus.quorumStatus}`,
      risks,
      recommendations,
    ].filter(Boolean).join('\n');
  }

  private requestContextAnswer(): string {
    const note = this.consensusNote();
    return [
      '동적 워크플로의 agent 결과를 합의하기에 컨텍스트가 부족합니다.',
      '작업 대상 파일, 변경 기준, 성공 조건, 또는 관련 이전 실행 결과를 추가로 제공해 주세요.',
      note,
    ].filter(Boolean).join('\n');
  }

  private stopAnswer(): string {
    const note = this.consensusNote();
    return [
      '동적 워크플로의 agent 결과 간 합의가 낮아 작업을 중단합니다.',
      '작업 범위나 성공 기준을 좁힌 뒤 다시 요청해 주세요.',
      note,
    ].filter(Boolean).join('\n');
  }
}

export class ConsensusMergeOutcome {
  private constructor(private readonly value: ConsensusMergeOutcomeSnapshot) {}

  static from(decision: ConsensusMergeDecision): ConsensusMergeOutcome {
    return new ConsensusMergeOutcome({
      action: decision.action,
      finalAnswer: decision.finalAnswer,
      summary: decision.summary,
      requiresApproval: decision.requiresApproval,
      shouldStop: decision.shouldStop,
      shouldRequestContext: decision.shouldRequestContext,
    });
  }

  action(): ConsensusDecision {
    return this.value.action;
  }

  finalAnswer(): string | undefined {
    return this.value.finalAnswer;
  }

  summary(): string {
    return this.value.summary;
  }

  requiresApprovalGate(): boolean {
    return this.value.requiresApproval;
  }

  stopsExecution(): boolean {
    return this.value.shouldStop;
  }

  requestsMoreContext(): boolean {
    return this.value.shouldRequestContext;
  }

  decision(): ConsensusMergeDecision {
    return {
      action: this.value.action,
      finalAnswer: this.value.finalAnswer,
      summary: this.value.summary,
      requiresApproval: this.value.requiresApproval,
      shouldStop: this.value.shouldStop,
      shouldRequestContext: this.value.shouldRequestContext,
    };
  }
}
