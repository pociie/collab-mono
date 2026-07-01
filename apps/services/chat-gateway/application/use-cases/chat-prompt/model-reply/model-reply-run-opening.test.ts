import type {
  CollabAgentEntry,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  ChatRuntimeAgentClaim,
} from '@collab/feature-agent-runtime/read-model';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  ModelReplyRunOpening,
  modelReplyRunInstruction,
} from './model-reply-run-opening.js';

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'hello',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: [],
  createdAt: 1,
};

const openedRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Responder',
  purpose: 'Responder가 general 범주의 요청을 처리합니다.',
  instruction: '[Agent Instructions]\nAnswer carefully.\n\nhello',
  status: 'running',
  contextRefs: [],
  createdAt: 2,
};

const runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry> = {
  agent: {
    agent: {
      id: 'responder',
      name: 'Responder',
      tier: 'personal',
      scope: ['chat'],
      instructions: 'Answer carefully.',
    },
    policy: {
      allowModelOverride: true,
      allowInstructionAppend: true,
      requiresApproval: false,
      preferredModel: 'gpt-test',
    },
  },
  workAreaIds: ['general'],
  flowIds: ['flow-1'],
  primaryFlowId: 'flow-1',
  reason: 'model reply',
};

describe('ModelReplyRunOpening', () => {
  it('opens a model reply run with claimed agent collaboration language', () => {
    const client = { emit: vi.fn() };
    const runs = {
      createSubAgentRun: vi.fn(() => openedRun),
    };
    const promptRunLookup = (() => undefined) as never;

    const result = ModelReplyRunOpening.from({
      client,
      runs,
    }).open({
      orchestratorRun,
      runtimeClaim,
      content: 'hello',
      contextRefs: [],
      promptRunLookup,
      providerId: 'openai',
      model: 'gpt-test',
      flowId: 'flow-1',
    });

    expect(result).toBe(openedRun);
    expect(modelReplyRunInstruction({
      runtimeClaim,
      content: 'hello',
      contextRefs: [],
      promptRunLookup,
    })).toBe('[Agent Instructions]\nAnswer carefully.\n\nhello');
    expect(runs.createSubAgentRun).toHaveBeenCalledWith(client, orchestratorRun, {
      label: 'Responder',
      purpose: 'Responder가 general 범주의 요청을 처리합니다.',
      instruction: '[Agent Instructions]\nAnswer carefully.\n\nhello',
      contextRefs: [],
      providerId: 'openai',
      model: 'gpt-test',
      flowId: 'flow-1',
    });
  });
});
