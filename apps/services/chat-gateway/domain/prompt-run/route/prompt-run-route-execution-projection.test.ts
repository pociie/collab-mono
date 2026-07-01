import { describe, expect, it } from 'vitest';
import {
  PromptRunRouteExecutionGateOutcome,
  PromptRunRouteExecutionProjection,
} from '../index.js';

describe('PromptRunRouteExecutionProjection', () => {
  it('projects route model start traces with route vocabulary', () => {
    expect(PromptRunRouteExecutionProjection.modelStartedTrace({
      runId: 'sub-1',
      route: 'status_query',
    })).toMatchObject({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'model_started',
      status: 'running',
      summary: 'Status Reporter LLM이 RunStatusSnapshot을 읽는 중입니다.',
    });

    expect(PromptRunRouteExecutionProjection.modelStartedTrace({
      runId: 'sub-2',
      route: 'model_response',
      providerId: 'openai',
    })).toMatchObject({
      runId: 'sub-2',
      runKind: 'sub_agent',
      type: 'model_started',
      status: 'running',
      summary: 'openai 모델 응답 생성을 시작했습니다.',
    });
  });

  it('projects execution completion and failure traces', () => {
    expect(PromptRunRouteExecutionProjection.outputCreatedTrace({
      runId: 'sub-1',
      summary: '모델 응답을 생성했습니다.',
    })).toMatchObject({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'output_created',
      status: 'success',
      summary: '모델 응답을 생성했습니다.',
    });

    expect(PromptRunRouteExecutionProjection.failedTrace({
      runId: 'orch-1',
      runKind: 'orchestrator',
      message: '모델 호출에 실패했습니다.',
    })).toMatchObject({
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'error',
      status: 'failed',
      summary: '모델 호출에 실패했습니다.',
    });
  });

  it('projects consensus gate state into guardrail status', () => {
    expect(PromptRunRouteExecutionGateOutcome.fromDecision({
      shouldStop: true,
      summary: '중단 필요',
    }).traceStatus()).toBe('failed');
    expect(PromptRunRouteExecutionGateOutcome.fromDecision({
      shouldRequestContext: true,
      summary: '추가 컨텍스트 필요',
    }).traceStatus()).toBe('running');

    expect(PromptRunRouteExecutionProjection.consensusGateTrace({
      runId: 'sub-1',
      decision: { shouldStop: true, summary: '중단 필요' },
      summaryPrefix: '워크스페이스 파일 작성 게이트',
      detail: { reason: 'risk' },
    })).toMatchObject({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'guardrail',
      status: 'failed',
      summary: '워크스페이스 파일 작성 게이트: 중단 필요',
      detail: { reason: 'risk' },
    });

    expect(PromptRunRouteExecutionProjection.consensusGateTrace({
      runId: 'orch-1',
      runKind: 'orchestrator',
      decision: { shouldRequestContext: true, summary: '추가 컨텍스트 필요' },
    })).toMatchObject({
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'guardrail',
      status: 'running',
      summary: '추가 컨텍스트 필요',
    });
  });

  it('projects workspace edit approval waiting as a tool call trace', () => {
    const files = [{ path: 'src/app.ts', action: 'modify' }];

    expect(PromptRunRouteExecutionProjection.workspaceEditApprovalWaitingTrace({
      runId: 'sub-1',
      files,
    })).toMatchObject({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'tool_call',
      status: 'running',
      summary: '워크스페이스 파일 작성 전 사용자 권한 확인을 기다리는 중입니다.',
      detail: files,
    });
  });
});
