import { describe, expect, it, vi } from 'vitest';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunDynamicWorkflowCompanionContractSnapshot,
} from '../../../../domain/prompt-run/index.js';
import {
  DynamicWorkflowCompanionMaterializationRecording,
} from './dynamic-workflow-companion-materialization-recording.js';

const companionRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Companion',
  purpose: 'assist',
  instruction: 'Check docs',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

const contract: PromptRunDynamicWorkflowCompanionContractSnapshot = {
  label: 'Companion',
  purpose: 'assist',
  instruction: 'Check docs',
  contextRefs: [],
  manifest: {
    providerId: 'openai',
    model: 'gpt-test',
    skills: [],
    mcps: [],
    assistantHooks: [],
    initScripts: [],
    handoffPackage: {
      id: 'handoff-1',
      status: 'ready',
      selectedCapabilities: {
        skills: [],
        mcps: [],
        assistantHooks: [],
        runtimePolicyHooks: [],
      },
    },
    assembly: {
      planId: 'prep-1',
      handoffPackageId: 'handoff-1',
      handoffStatus: 'ready',
      selectedSkillNames: [],
      selectedMcpNames: [],
      selectedAssistantHookNames: [],
      selectedRuntimePolicyHookNames: [],
      blockedToolCapabilities: [],
      requiredApprovals: [],
    },
  },
  handoffTrace: {
    runKind: 'sub_agent',
    type: 'handoff',
    status: 'success',
    summary: 'handoff ready',
  },
  contextAssemblyTrace: {
    runKind: 'sub_agent',
    type: 'context_assembly',
    status: 'success',
    summary: 'context ready',
  },
  outputPatch: {
    status: 'completed',
    output: {
      kind: 'text',
      summary: 'prepared',
      content: 'prepared content',
      data: { expected: 'json' },
    },
  },
  outputTrace: {
    runKind: 'sub_agent',
    type: 'output_created',
    status: 'success',
    summary: 'contract created',
  },
};

describe('DynamicWorkflowCompanionMaterializationRecording', () => {
  it('records materialization traces, manifest, and prepared output', () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const materializedRun = {
      ...companionRun,
      status: 'completed' as const,
      completedAt: 1234,
      output: contract.outputPatch.output,
    };
    const runs = {
      emitRunTrace: vi.fn(),
      recordManifestSnapshot: vi.fn(),
      updateSubAgentRun: vi.fn(() => materializedRun),
    };

    const result = DynamicWorkflowCompanionMaterializationRecording.from({
      client,
      runs: runs as never,
      now: () => 1234,
    }).record({
      companionRun,
      contract,
    });

    expect(result).toBe(materializedRun);
    expect(runs.emitRunTrace).toHaveBeenNthCalledWith(1, client, expect.objectContaining({
      runId: 'sub-1',
      type: 'handoff',
      summary: 'handoff ready',
    }));
    expect(runs.recordManifestSnapshot).toHaveBeenCalledWith(client, expect.objectContaining({
      id: 'manifest-sub-1',
      runId: 'sub-1',
      providerId: 'openai',
      model: 'gpt-test',
    }));
    expect(runs.emitRunTrace).toHaveBeenNthCalledWith(2, client, expect.objectContaining({
      runId: 'sub-1',
      type: 'context_assembly',
      summary: 'context ready',
    }));
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, companionRun, expect.objectContaining({
      status: 'completed',
      completedAt: 1234,
      output: contract.outputPatch.output,
    }));
    expect(runs.emitRunTrace).toHaveBeenNthCalledWith(3, client, expect.objectContaining({
      runId: 'sub-1',
      type: 'output_created',
      summary: 'contract created',
    }));
  });
});
