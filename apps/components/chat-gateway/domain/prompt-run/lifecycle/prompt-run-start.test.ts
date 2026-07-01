import { describe, expect, it } from 'vitest';
import { PromptRunStart } from './prompt-run-start.js';

describe('PromptRunStart', () => {
  it('starts an orchestrator run from a received instruction', () => {
    const start = PromptRunStart.receiveInstruction({
      runId: 'orch-1',
      requestRefId: 'req-1',
      taskRef: { id: 'task-1' },
      instruction: '상태를 알려줘',
      contextRefs: [{ kind: 'chat_message', id: 'msg-1' }],
      now: 100,
    });

    expect(start.run).toMatchObject({
      id: 'orch-1',
      requestRefId: 'req-1',
      userInstruction: '상태를 알려줘',
      status: 'running',
      subAgentRunIds: [],
      createdAt: 100,
      startedAt: 100,
    });
    expect(start.traces.map(trace => trace.type)).toEqual(['instruction_created', 'context_resolved']);
  });

  it('starts a sub-agent run as an orchestrator delegation', () => {
    const start = PromptRunStart.delegateSubAgent({
      runId: 'sub-1',
      orchestratorRunId: 'orch-1',
      existingSubAgentRunIds: ['sub-0'],
      label: 'Reviewer',
      purpose: '검토',
      instruction: '검토해줘',
      now: 200,
    });

    expect(start.orchestratorSubAgentRunIds).toEqual(['sub-0', 'sub-1']);
    expect(start.run).toMatchObject({
      id: 'sub-1',
      orchestratorRunId: 'orch-1',
      label: 'Reviewer',
      purpose: '검토',
      status: 'running',
    });
    expect(start.traces.map(trace => trace.type)).toEqual(['handoff', 'instruction_created']);
  });

  it('rejects an empty run id', () => {
    expect(() => PromptRunStart.receiveInstruction({
      runId: ' ',
      requestRefId: 'req-1',
      instruction: 'hello',
      now: 1,
    })).toThrow('Prompt run start requires a run id.');
  });
});
