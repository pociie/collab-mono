import { describe, expect, it } from 'vitest';
import type { OrchestratorRunDto, RunTraceEventDto, SubAgentRunDto } from './chat-session-contract';
import {
  isUserVisibleChatTrace,
  isUserVisibleRuntimeTrace,
  runtimeSectionsForRequest,
} from './runtime-activity';

const orchestrator: OrchestratorRunDto = {
  id: 'orchestrator-1',
  requestRefId: 'request-1',
  userInstruction: 'hello',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-agent-1'],
  createdAt: 1,
  reasoningStream: 'legacy static orchestrator reasoning',
};

const subAgent: SubAgentRunDto = {
  id: 'sub-agent-1',
  orchestratorRunId: orchestrator.id,
  label: 'Model response',
  purpose: 'Answer the user',
  instruction: 'hello',
  status: 'completed',
  contextRefs: [],
  createdAt: 1,
  reasoningStream: 'Greeting intent detected.',
};

function trace(type: RunTraceEventDto['type'], summary: string): RunTraceEventDto {
  return {
    id: `${type}-1`,
    runId: subAgent.id,
    runKind: 'sub_agent',
    ts: 1,
    type,
    summary,
    status: 'success',
  };
}

describe('runtime activity chat projection', () => {
  it('projects actual runtime events into the reasoning execution path', () => {
    const sections = runtimeSectionsForRequest({
      orchestratorRuns: { [orchestrator.id]: orchestrator },
      subAgentRuns: { [subAgent.id]: subAgent },
      runTraceEvents: {
        [orchestrator.id]: [
          {
            ...trace('routing_decision', 'route selected'),
            detail: {
              displayMessages: ['이 정적 표시 문구는 실행 경로로 사용하지 않습니다.'],
            },
          },
        ],
        [subAgent.id]: [
          trace('context_assembly', 'context assembled'),
          trace('confidence', '0.73 / 0.75'),
          trace('model_started', 'model started'),
          trace('tool_call', 'search_weather'),
          trace('tool_result', 'weather returned'),
          trace('output_created', 'response generated'),
        ],
      },
    });

    expect(sections['request-1']?.[0]).toMatchObject({
      executionSteps: [
        expect.objectContaining({
          label: '라우팅 결정',
          detail: 'route selected',
        }),
      ],
      events: [],
    });
    expect(sections['request-1']?.[0]?.reasoning).toBeUndefined();
    expect(sections['request-1']?.[1]).toMatchObject({
      reasoning: 'Greeting intent detected.',
      executionSteps: [
        expect.objectContaining({ label: '모델 실행', detail: 'model started' }),
        expect.objectContaining({ label: '산출물 생성', detail: 'response generated' }),
      ],
      events: [
        expect.objectContaining({ type: 'tool', summary: 'search_weather' }),
        expect.objectContaining({ type: 'tool', summary: 'weather returned' }),
      ],
    });
    expect(sections['request-1']?.[0]?.executionSteps.map(step => step.detail)).not.toContain(
      '이 정적 표시 문구는 실행 경로로 사용하지 않습니다.',
    );
  });

  it('keeps all non-step chat traces and hides generic lifecycle steps', () => {
    expect(isUserVisibleRuntimeTrace(trace('guardrail', 'allowed'))).toBe(false);
    expect(isUserVisibleRuntimeTrace(trace('verification', 'tests passed'))).toBe(true);
    expect(isUserVisibleChatTrace({ type: 'step', label: 'Context', content: 'loaded' })).toBe(
      false,
    );
    expect(
      isUserVisibleChatTrace({
        type: 'tool',
        toolName: 'read_file',
        status: 'success',
      }),
    ).toBe(true);
  });
});
