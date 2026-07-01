import { describe, expect, it } from 'vitest';
import {
  DefaultAgentExecutionSelector,
  selectAgentExecution,
  type AgentExecutionSurfaceSelectionInputAssembly,
  type SelectAgentExecutionInput,
} from '../application/model-execution/index.js';

const baseInput = (overrides: Partial<SelectAgentExecutionInput> = {}): SelectAgentExecutionInput => ({
  config: {
    providerId: 'openai-main',
    providerKind: 'openai',
    model: 'gpt-test',
    reasoningEffort: 'medium',
    connection: {
      method: 'apiKey',
      apiKey: 'test-key',
    },
  },
  ...overrides,
});

describe('AgentExecutionSelector', () => {
  it('keeps explicit preferred surface as the execution selection', () => {
    const selection = new DefaultAgentExecutionSelector().select(baseInput({
      preferredSurface: 'strands_agents_sdk',
      reasoningEffort: 'high',
    }));

    expect(selection).toMatchObject({
      surface: 'strands_agents_sdk',
      framework: 'strands',
      modelProviderId: 'openai-main',
      model: 'gpt-test',
      reasoningEffort: 'high',
      fallbackSurfaces: ['openai_agents_sdk', 'local_cli'],
      reason: 'requested execution surface: strands_agents_sdk',
    });
  });

  it('selects local CLI for CLI authenticated providers', () => {
    expect(selectAgentExecution(baseInput({
      config: {
        providerId: 'codex-cli',
        providerKind: 'openai',
        model: 'gpt-test',
        connection: { method: 'cloudSignin', authenticated: true },
      },
    }))).toMatchObject({
      surface: 'local_cli',
      fallbackSurfaces: [],
      reason: 'selected from openai/cloudSignin',
    });
  });

  it('selects framework surfaces from runtime evidence', () => {
    expect(selectAgentExecution(baseInput({
      dynamicWorkflowPlan: {
        id: 'dyn-1',
        status: 'planned',
        trigger: 'low_confidence',
        decision: 'create_dynamic_agents',
        rationale: 'dynamic agents are required by evidence.',
        nodes: [],
        edges: [],
        rejectedOptions: [],
        policy: {
          spawnBudget: 2,
          requiresApproval: false,
          maxParallelism: 2,
        },
      },
    })).surface).toBe('strands_agents_sdk');

    expect(selectAgentExecution(baseInput({
      requiresNativeHandoff: true,
    })).surface).toBe('openai_agents_sdk');
  });

  it('selects execution surface through an injected surface selection input assembler', () => {
    const received: unknown[] = [];
    const inputAssembler: AgentExecutionSurfaceSelectionInputAssembly = {
      assemble(input) {
        received.push(input);
        return {
          preferredSurface: 'local_cli',
          providerId: input.config.providerId,
          providerKind: input.config.providerKind,
          model: input.config.model,
          connectionMethod: 'cli',
          requestedReasoningEffort: 'high',
        };
      },
    };

    const selection = new DefaultAgentExecutionSelector(inputAssembler).select(baseInput({
      preferredSurface: 'strands_agents_sdk',
    }));

    expect(received).toEqual([expect.objectContaining({
      preferredSurface: 'strands_agents_sdk',
    })]);
    expect(selection).toMatchObject({
      surface: 'local_cli',
      modelProviderId: 'openai-main',
      model: 'gpt-test',
      reasoningEffort: 'high',
    });
  });
});
