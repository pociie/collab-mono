import { describe, expect, it } from 'vitest';
import type { PromptRunLifecycleStatus } from './prompt-run-lifecycle.js';
import { PromptRunTransition } from './prompt-run-transition.js';

describe('PromptRunTransition', () => {
  it('updates an orchestrator run and exposes persistence intents', () => {
    type TestOrchestratorRun = {
      readonly id: string;
      readonly status: PromptRunLifecycleStatus;
      readonly userInstruction: string;
      readonly finalAnswer?: string;
    };
    const run: TestOrchestratorRun = {
      id: 'orch-1',
      status: 'running',
      userInstruction: '작업해줘',
    };
    const transition = PromptRunTransition.updateOrchestrator(
      run,
      {
        status: 'completed',
        finalAnswer: '완료',
      },
    );

    expect(transition.run).toMatchObject({
      id: 'orch-1',
      status: 'completed',
      finalAnswer: '완료',
    });
    expect(transition.persistence).toEqual({
      status: 'completed',
      assistantMessage: '완료',
    });
    expect(transition.qualityObservation.captureStep()).toEqual({
      kind: 'capture',
      status: 'completed',
    });
    expect(transition.qualityObservation.capture()).toEqual({ status: 'completed' });
  });

  it('updates a sub-agent run and exposes output persistence intent', () => {
    type TestSubAgentOutput = { readonly kind: 'text'; readonly summary: string; readonly content: string };
    type TestSubAgentRun = {
      readonly id: string;
      readonly status: PromptRunLifecycleStatus;
      readonly output?: TestSubAgentOutput;
    };
    const output = { kind: 'text' as const, summary: '요약', content: '결과' };
    const run: TestSubAgentRun = {
      id: 'sub-1',
      status: 'running',
    };
    const transition = PromptRunTransition.updateSubAgent(
      run,
      {
        status: 'waiting_approval',
        output,
      },
    );

    expect(transition.run.output).toEqual(output);
    expect(transition.persistence).toEqual({
      status: 'waiting_approval',
      runOutput: output,
    });
    expect(transition.qualityObservation.captureStep()).toEqual({
      kind: 'capture',
      status: 'waiting_approval',
    });
    expect(transition.qualityObservation.capture()).toEqual({ status: 'waiting_approval' });
  });

  it('does not request quality observation for a patch without status', () => {
    const transition = PromptRunTransition.updateOrchestrator(
      { id: 'orch-1', status: 'running' as const, reasoningStream: '' },
      { reasoningStream: 'thinking' },
    );

    expect(transition.run.reasoningStream).toBe('thinking');
    expect(transition.qualityObservation.captureStep()).toEqual({ kind: 'skip' });
    expect(transition.qualityObservation.capture()).toBeUndefined();
  });
});
