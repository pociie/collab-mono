import { describe, expect, it, vi } from 'vitest';
import {
  projectAgentRuntimePhaseRequirementSnapshot,
} from '@collab/feature-agent-runtime/read-model';
import type {
  SubAgentRun,
} from '../../../../../domain/prompt-run/index.js';
import { PromptRunRuntimePreparation } from './prompt-run-runtime-preparation.js';

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Runtime',
  purpose: 'prepare',
  instruction: 'prepare runtime',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('PromptRunRuntimePreparation', () => {
  it('projects route-specific runtime manifest preparation input', () => {
    const prepareRuntimeManifest = vi.fn(() => ({
      manifest: { id: 'manifest-1' },
      assemblyPlan: { agentClaim: { agentId: 'agent-1' } },
    }));
    const phaseRequirement = projectAgentRuntimePhaseRequirementSnapshot({
      phaseId: 'runtime-preparation-review',
      primaryPattern: 'generator_validator',
      findings: ['runtime preparation trace should preserve phase review material'],
    });

    const result = PromptRunRuntimePreparation.from({
      client: { id: 'socket-1', emit: vi.fn() } as never,
      runs: { recordManifestSnapshot: vi.fn() } as never,
      prepareRuntimeExecution: {} as never,
      evaluateSufficiency: {} as never,
      handoffReloadRequests: {} as never,
      prepareRuntimeManifest: prepareRuntimeManifest as never,
    }).prepare({
      route: 'model_response',
      subAgentRun,
      providerId: 'openai',
      model: 'gpt-test',
      workspacePath: '/workspace',
      toolPolicy: { workspaceEdit: 'proposalOnly' } as never,
      runtimeClaim: {
        agent: { agent: { id: 'agent-1' } },
        workAreaIds: ['docs'],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'test',
      } as never,
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [{ id: 'agent-1' }],
        declarations: [],
      } as never,
      contextRefs: [],
      phaseRequirements: [phaseRequirement],
      requestRefId: 'req-1',
      primaryFlowId: 'flow-1',
      userRequest: 'Explain this',
    });

    expect(result).toEqual({
      manifest: { id: 'manifest-1' },
      assemblyPlan: { agentClaim: { agentId: 'agent-1' } },
    });
    expect(prepareRuntimeManifest).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'socket-1' }),
      expect.anything(),
      {},
      subAgentRun,
      expect.objectContaining({
        providerId: 'openai',
        model: 'gpt-test',
        route: 'model_response',
        requestRefId: 'req-1',
        workAreaIds: ['docs'],
        boundFlowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        phaseRequirements: [phaseRequirement],
        userRequest: 'Explain this',
      }),
    );
  });
});
