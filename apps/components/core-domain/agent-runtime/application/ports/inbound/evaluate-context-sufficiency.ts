// Inbound port — Evaluate Context Sufficiency.
//
// 결정론적 inspection이 sufficient가 아닐 때만 LLM reviewer를 호출해 sufficiency를 평가한다.
// 게이팅·매핑은 context package 도메인 협력이, 모델 호출은 ContextReviewer 어댑터가 담당(상위 문서 §8).

import type {
  ContextAgentRole,
  ContextRequestIntent,
  ContextInspectionReport,
  LoadedContextItem,
} from './inspect-context.js';
import type { ContextSufficiencyVerdict } from '../outbound/context-reviewer.js';

export type { ContextSufficiencyVerdict };

export interface EvaluateContextSufficiencyInput {
  readonly userRequest: string;
  readonly agentRole: ContextAgentRole;
  readonly intent?: ContextRequestIntent;
  readonly loadedContext: readonly LoadedContextItem[];
  readonly inspection: ContextInspectionReport;
}

export interface EvaluateContextSufficiency {
  conduct(input: EvaluateContextSufficiencyInput): Promise<ContextSufficiencyVerdict>;
}
