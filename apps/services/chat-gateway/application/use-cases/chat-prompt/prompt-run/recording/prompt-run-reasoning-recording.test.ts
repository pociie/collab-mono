import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunReasoningRecording,
} from './prompt-run-reasoning-recording.js';

const client = { emit: vi.fn() };

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Work',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: [],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Worker',
  purpose: 'work',
  instruction: 'Work',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('PromptRunReasoningRecording', () => {
  it('appends orchestrator reasoning to the latest stored run snapshot', () => {
    const storedRun = { ...orchestratorRun, reasoningStream: 'before ' };
    const store = {
      getOrchestratorRun: vi.fn(() => storedRun),
      saveOrchestratorRun: vi.fn(),
      saveSubAgentRun: vi.fn(),
    };
    const publisher = {
      orchestratorRunUpdated: vi.fn(),
      subAgentRunUpdated: vi.fn(),
    };

    const next = PromptRunReasoningRecording.from({
      store: store as never,
      publisher: publisher as never,
    }).appendOrchestrator(client as never, orchestratorRun, 'after');

    expect(next.reasoningStream).toBe('before after');
    expect(store.saveOrchestratorRun).toHaveBeenCalledWith(next);
    expect(publisher.orchestratorRunUpdated).toHaveBeenCalledWith(client, next);
  });

  it('appends sub-agent reasoning to the provided run snapshot', () => {
    const store = {
      getOrchestratorRun: vi.fn(),
      saveOrchestratorRun: vi.fn(),
      saveSubAgentRun: vi.fn(),
    };
    const publisher = {
      orchestratorRunUpdated: vi.fn(),
      subAgentRunUpdated: vi.fn(),
    };

    const next = PromptRunReasoningRecording.from({
      store: store as never,
      publisher: publisher as never,
    }).appendSubAgent(client as never, {
      ...subAgentRun,
      reasoningStream: 'before ',
    }, 'after');

    expect(next.reasoningStream).toBe('before after');
    expect(store.saveSubAgentRun).toHaveBeenCalledWith(next);
    expect(publisher.subAgentRunUpdated).toHaveBeenCalledWith(client, next);
  });
});
