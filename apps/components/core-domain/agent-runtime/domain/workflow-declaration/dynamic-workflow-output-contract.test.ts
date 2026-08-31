import { describe, expect, it } from 'vitest';
import { dynamicWorkflowExpectedOutputOf } from './dynamic-workflow-output-contract.js';
import { WorkflowRoutingDecision } from './workflow-routing.js';

describe('dynamic workflow expected output contract', () => {
  it('provides a specialized companion instruction for every output kind', () => {
    const cases = [
      ['risk_review', '리스크 리뷰'],
      ['test_plan', '테스트 계획'],
      ['design_feedback', '디자인 피드백'],
      ['context_request', '추가 컨텍스트 요청'],
      ['workspace_edit_plan', '워크스페이스 수정 계획'],
      ['implementation_plan', '구현 계획'],
      ['final_answer', '최종 답변'],
    ] as const;

    for (const [kind, expectedPhrase] of cases) {
      const output = dynamicWorkflowExpectedOutputOf(kind);
      expect(output.kind).toBe(kind);
      expect(output.companionInstruction()).toContain(expectedPhrase);
    }
    expect(dynamicWorkflowExpectedOutputOf(undefined).kind).toBe('final_answer');
  });

  it('preserves explicit sequential and dynamic routing decisions', () => {
    const sequential = WorkflowRoutingDecision.from({
      strategy: 'sequential',
      entryAgentId: 'agent:entry',
    });
    expect(sequential.requiresSequentialRouting()).toBe(true);
    expect(sequential.usesDynamicRouting()).toBe(false);
    expect(sequential.snapshot()).toEqual({
      strategy: 'sequential',
      entryAgentId: 'agent:entry',
    });

    const dynamic = WorkflowRoutingDecision.from({ strategy: 'dynamic' });
    expect(dynamic.requiresSequentialRouting()).toBe(false);
    expect(dynamic.usesDynamicRouting()).toBe(true);
    expect(dynamic.entryAgentId()).toBeUndefined();
  });
});
