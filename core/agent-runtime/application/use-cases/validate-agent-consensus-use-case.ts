import type {
  ConsensusDecision,
  ConsensusReport,
} from '../../domain/confidence/consensus-report.js';
import type {
  ConsensusAgentOutput,
  ValidateAgentConsensus,
  ValidateAgentConsensusInput,
} from '../ports/inbound/validate-agent-consensus.js';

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

function pairAgreement(left: string, right: string): number {
  const a = tokenize(left);
  const b = tokenize(right);
  if (a.size === 0 && b.size === 0) return 1;
  if (a.size === 0 || b.size === 0) return 0;
  const intersection = [...a].filter(token => b.has(token)).length;
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : intersection / union;
}

function averagePairAgreement(outputs: readonly ConsensusAgentOutput[]): number {
  if (outputs.length <= 1) return outputs.length === 1 ? 1 : 0;
  const scores: number[] = [];
  for (let i = 0; i < outputs.length; i += 1) {
    for (let j = i + 1; j < outputs.length; j += 1) {
      scores.push(pairAgreement(outputs[i].content, outputs[j].content));
    }
  }
  const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  return Math.round(average * 100) / 100;
}

function unresolvedRisks(outputs: readonly ConsensusAgentOutput[]): string[] {
  return [...new Set(outputs.flatMap(output => output.risks ?? []))];
}

function decision(input: ValidateAgentConsensusInput, agreementScore: number): ConsensusDecision {
  const minAgreement = input.minAgreementScore ?? 0.55;
  const risks = unresolvedRisks(input.outputs);
  if (input.outputs.length < (input.quorumSize ?? 2)) return 'request_context';
  if (risks.length > 0 || input.outputs.some(output => output.requiresApproval)) return 'proceed_with_approval';
  if (input.riskyAction && agreementScore < 0.85) return 'proceed_with_approval';
  if (agreementScore >= minAgreement) return 'proceed';
  if (agreementScore < 0.25) return 'stop';
  return 'request_context';
}

function recommendations(input: ValidateAgentConsensusInput, reportDecision: ConsensusDecision): string[] {
  const items: string[] = [];
  if (input.outputs.length < (input.quorumSize ?? 2)) {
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

export function createValidateAgentConsensusUseCase(): ValidateAgentConsensus {
  return {
    conduct(input: ValidateAgentConsensusInput): ConsensusReport {
      const quorumSize = input.quorumSize ?? 2;
      const agreementScore = averagePairAgreement(input.outputs);
      const quorumStatus = input.outputs.length >= quorumSize ? 'met' : 'not_met';
      const dissentCount = input.outputs.length <= 1
        ? 0
        : input.outputs.filter(output => (
          input.outputs.some(other => other !== output && pairAgreement(output.content, other.content) < 0.35)
        )).length;
      const unresolved = unresolvedRisks(input.outputs);
      const reportDecision = decision(input, agreementScore);
      return {
        agreementScore,
        quorumStatus,
        dissentCount,
        unresolvedRisks: unresolved,
        decision: reportDecision,
        recommendations: recommendations(input, reportDecision),
      };
    },
  };
}
