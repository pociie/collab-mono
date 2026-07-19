import { Injectable } from '@nestjs/common';
import type { WorkflowAIClient } from '../../../application/ports/outbound/runtime/runtime-read-model.js';
import type {
  WorkflowModificationParser,
} from '../../../application/ports/outbound/workflow/workflow-modification-parser.js';
import type {
  WorkflowModification,
  WorkflowModificationStepContext,
} from '../../../domain/workflow-modification/index.js';

// ── JSON Schema for structured output ─────────────────────────────────────────

const WORKFLOW_MODIFICATION_SCHEMA = {
  type: 'object',
  properties: {
    kind: {
      type: 'string',
      enum: ['reorder', 'set_parallel', 'unset_parallel', 'toggle_approval',
             'change_agent', 'append_instruction', 'change_model', 'remove_step', 'none'],
    },
    goalId:          { type: 'string' },
    goalId1:         { type: 'string' },
    goalId2:         { type: 'string' },
    newIndex:        { type: 'number' },
    requiresApproval:{ type: 'boolean' },
    newAgentId:      { type: 'string' },
    text:            { type: 'string' },
    model:           { type: 'string' },
    provider:        { type: 'string' },
  },
  required: ['kind'],
  additionalProperties: false,
};

// ── Parser ────────────────────────────────────────────────────────────────────

export async function parseWorkflowModification(
  text: string,
  stepContext: readonly WorkflowModificationStepContext[],
  aiClient: WorkflowAIClient,
): Promise<WorkflowModification | null> {
  const stepsDesc = stepContext
    .map(s => `- [${s.index}] goalId: ${s.goalId}  title: "${s.goalTitle}"  agent: ${s.agentId} (${s.agentRole})`)
    .join('\n');

  const system = `당신은 워크플로 수정 요청 파서입니다.
사용자 요청 텍스트를 분석하여 아래 WorkflowModification JSON으로 변환하세요.
수정 의도를 파악할 수 없으면 kind를 "none"으로 반환하세요.

현재 워크플로 단계:
${stepsDesc}

반환 형식:
- reorder:            { kind, goalId, newIndex }           — 단계 순서 변경
- set_parallel:       { kind, goalId1, goalId2 }           — 두 단계 병렬 실행
- unset_parallel:     { kind, goalId }                     — 병렬 해제
- toggle_approval:    { kind, goalId, requiresApproval }   — 승인 요구 토글
- change_agent:       { kind, goalId, newAgentId }         — 담당 에이전트 변경
- append_instruction: { kind, goalId, text }               — 지시 추가
- change_model:       { kind, goalId, model, provider? }   — 모델 변경
- remove_step:        { kind, goalId }                     — 단계 제거
- none:               { kind: "none" }                     — 파악 불가`;

  const result = await aiClient.generateStructured<{ kind: string } & Record<string, unknown>>({
    system,
    user: text,
    schema: WORKFLOW_MODIFICATION_SCHEMA,
  });

  if (!result || result.kind === 'none') return null;
  return result as unknown as WorkflowModification;
}

@Injectable()
export class WorkflowModificationParserService implements WorkflowModificationParser {
  parse(input: {
    text: string;
    stepContext: readonly WorkflowModificationStepContext[];
    aiClient: WorkflowAIClient;
  }): Promise<WorkflowModification | null> {
    return parseWorkflowModification(input.text, input.stepContext, input.aiClient);
  }
}
