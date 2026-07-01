import { Agent, run } from '@openai/agents';
import type { InstructionProcessor } from '../../../application/ports/outbound/instruction-processor.js';
import type {
  SingleExecution,
} from '../../../domain/execution/execution.js';
import type {
  Memory,
} from '../../../domain/memory/memory.js';
import type {
  AdjustmentResponse,
} from '../../../domain/execution/adjustment-surface.js';
import {
  adjustmentSurfaceFromSnapshot,
} from '../../../domain/execution/adjustment-surface.js';

// InstructionProcessor 인터페이스 확장 — 조정 응답 해결용
// composition root(openai.ts)에서 submitAdjustment use case와 연결한다.
// D2 고민(InstructionProcessor ↔ agent compiled runtime 연결) 해결 전 임시 확장.
export type ResumableInstructionProcessor = InstructionProcessor & {
  resolveAdjustment(adjustmentId: string, response: AdjustmentResponse): void;
};

export type OpenAIProcessorConfig = {
  model?: string;
};

export const createOpenAIInstructionProcessor = (
  config: OpenAIProcessorConfig = {},
): ResumableInstructionProcessor => {
  const model = config.model ?? 'gpt-4o-mini';

  // 실행 중단 제어
  const abortControllers = new Map<string, AbortController>();
  // 조정 응답 대기 Promise resolver
  const pendingAdjustments = new Map<string, (response: AdjustmentResponse) => void>();

  const waitForAdjustment = (adjustmentId: string): Promise<AdjustmentResponse> =>
    new Promise(resolve => { pendingAdjustments.set(adjustmentId, resolve); });

  const memoryToMessages = (memory: Memory) =>
    memory.turns.map(t => ({
      role: t.role === 'participant' ? 'user' as const : 'assistant' as const,
      content: t.content,
    }));

  return {
    conductSingle(execution, memory, handle) {
      const controller = new AbortController();
      abortControllers.set(execution.id, controller);

      const lastTurn = [...memory.turns].reverse().find(t => t.role === 'participant');
      const instruction = lastTurn?.content ?? '';

      // 이전 대화 기록을 시스템 프롬프트에 포함
      const history = memoryToMessages(memory).slice(0, -1);
      const contextSection = history.length > 0
        ? `\n\n이전 대화:\n${history.map(h => `${h.role === 'user' ? '사용자' : 'AI'}: ${h.content}`).join('\n')}`
        : '';

      const agent = new Agent({
        name: 'collab-assistant',
        instructions: `당신은 Collab 프로젝트 협업 AI 어시스턴트입니다. 명확하고 간결하게 답변하세요.${contextSection}`,
        model,
      });

      (async () => {
        try {
          const result = await run(agent, instruction);
          if (controller.signal.aborted) return;

          handle({
            kind: 'reply_delivered',
            exchange: {
              id: execution.exchangeId,
              channelId: execution.channelId,
              instruction: {
                id: `${execution.exchangeId}-instr`,
                content: instruction,
                authorId: 'user',
                context: {},
                sentAt: new Date(),
              },
              reply: {
                content: typeof result.finalOutput === 'string'
                  ? result.finalOutput
                  : JSON.stringify(result.finalOutput),
                executionId: execution.id,
                receivedAt: new Date(),
              },
              status: 'completed',
            },
          });
        } catch (err) {
          if (controller.signal.aborted) return;
          handle({
            kind: 'execution_failed',
            executionId: execution.id,
            reason: err instanceof Error ? err.message : String(err),
          });
        } finally {
          abortControllers.delete(execution.id);
        }
      })();
    },

    conductPlan(execution, recipe, memory, handle) {
      // recipe 없으면 single 실행으로 폴백
      if (!recipe) {
        const single: SingleExecution = {
          kind: 'single',
          id: execution.id,
          channelId: execution.channelId,
          exchangeId: execution.exchangeId,
          status: 'conducting',
          conductedAt: execution.conductedAt,
        };
        this.conductSingle(single, memory, handle);
        return;
      }

      const controller = new AbortController();
      abortControllers.set(execution.id, controller);

      const lastTurn = [...memory.turns].reverse().find(t => t.role === 'participant');
      const userGoal = lastTurn?.content ?? '';

      // 즉시: plan_proposed 이벤트 emit
      const planSteps = recipe.steps.map(step => ({
        id: step.id,
        label: step.instructions.slice(0, 50) || step.id,
        agent: step.agentKind as any,
        complexity: 2 as const,
        status: 'pending' as const,
        requiredApproval: step.requiredApproval,
        dependsOn: step.dependsOn,
      }));

      handle({
        kind: 'plan_proposed',
        plan: {
          kind: 'plan',
          id: execution.id,
          channelId: execution.channelId,
          exchangeId: execution.exchangeId,
          title: recipe.title,
          description: recipe.description,
          steps: planSteps,
          progress: { concluded: 0, total: planSteps.length },
          status: 'awaiting-approval',
          conductedAt: new Date(),
        },
      });

      // 단계별 순차 실행 (async)
      (async () => {
        for (const step of recipe.steps) {
          if (controller.signal.aborted) break;

          // requiredApproval 단계: 조정 요청 emit → 응답 대기
          if (step.requiredApproval) {
            const adjustmentId = `adj-${execution.id}-${step.id}`;
            handle({
              kind: 'coordination_requested',
              adjustment: adjustmentSurfaceFromSnapshot({
                id: adjustmentId,
                executionId: execution.id,
                stepId: step.id,
                question: `"${step.instructions.slice(0, 60)}" — 진행 방향을 선택해주세요`,
                kind: 'single_select',
                blocking: true,
                options: [
                  { id: 'proceed', label: '현재 방향으로 진행', description: '에이전트가 이 단계를 계속 진행합니다' },
                  { id: 'revise', label: '수정 요청', description: '에이전트에게 방향 재검토를 요청합니다' },
                ],
                requestedAt: new Date(),
              }),
            });

            // resolveAdjustment 호출을 기다림
            await waitForAdjustment(adjustmentId);
            if (controller.signal.aborted) break;
          }

          // 해당 step AI 실행
          try {
            const stepAgent = new Agent({
              name: `${step.agentKind}-agent`,
              instructions: [
                `당신은 ${step.agentKind} 에이전트입니다.`,
                `현재 작업: ${step.instructions}`,
                `사용자 목표: ${userGoal}`,
                '작업을 수행하고 결과를 간결하게(2-3 문장) 설명하세요.',
              ].join('\n'),
              model,
            });

            await run(stepAgent, `작업을 수행하세요: ${step.instructions}`);
          } catch (_) {
            // 단계 실패는 무시하고 계속 진행 (프로토타입 단계)
          }

          if (!controller.signal.aborted) {
            handle({ kind: 'step_concluded', executionId: execution.id, stepId: step.id });
          }
        }

        abortControllers.delete(execution.id);
      })();
    },

    halt(executionId) {
      abortControllers.get(executionId)?.abort();
      abortControllers.delete(executionId);
    },

    // composition root에서 submitAdjustment use case와 연결
    resolveAdjustment(adjustmentId: string, response: AdjustmentResponse) {
      pendingAdjustments.get(adjustmentId)?.(response);
      pendingAdjustments.delete(adjustmentId);
    },
  };
};
