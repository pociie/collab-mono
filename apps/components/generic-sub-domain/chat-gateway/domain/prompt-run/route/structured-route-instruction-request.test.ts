import { describe, expect, it } from 'vitest';
import type {
  LlmRouteJudgement,
} from '@collab/feature-conversation/read-model';
import type {
  PromptRunRoutingContext,
} from '../context/prompt-run-routing-context.js';
import {
  StructuredRouteInstructionRequest,
} from './structured-route-instruction-request.js';

const routingContext: PromptRunRoutingContext = {
  request: {
    content: 'Edit files',
    attachments: [],
    contextRefKinds: ['workspace_file'],
  },
  workspace: {
    path: '/workspace',
    hasWriteAccess: true,
  },
  availableAgents: [{
    agentId: 'writer',
    label: 'Writer',
    role: 'writer',
    capabilities: ['workspace.edit'],
    preferredTopologies: ['orchestrator_worker'],
    toolPolicyHints: [],
    contextRequirements: ['workspace_file'],
  }],
  availableWorkflowTopologies: [],
  availableTools: [],
  qualitySignals: [],
};

const judgement: LlmRouteJudgement = {
  primaryIntent: 'edit_workspace',
  workflowTopology: 'orchestrator_worker',
  actionAuthority: 'write_after_approval',
  complexity: 'compound',
  risk: 'medium',
  needsHumanDecision: true,
  needsMoreContext: false,
  selectedAgentIds: ['writer'],
  requiredCapabilities: ['workspace.edit'],
  requiredContextKinds: ['workspace_file'],
  recommendedModelTier: 'strong',
  confidence: 0.82,
  reasoning: 'workspace edit',
};

describe('StructuredRouteInstructionRequest', () => {
  it('builds the conversation route request input from routing context and structured judgement', () => {
    const input = StructuredRouteInstructionRequest.from({
      content: 'Edit files',
      workspacePath: '/workspace',
      requestRef: {
        id: 'req-1',
        label: 'Request',
        excerpt: 'Edit files',
      },
      routingContext,
      providerId: 'openai',
      model: 'gpt-test',
      judgement,
    }).routeRequestInput();

    expect(input).toEqual({
      content: 'Edit files',
      workspacePath: '/workspace',
      requestRefId: 'req-1',
      requestRef: {
        id: 'req-1',
        label: 'Request',
        excerpt: 'Edit files',
      },
      contextRefKinds: ['workspace_file'],
      availableAgents: [{
        agentId: 'writer',
        label: 'Writer',
        role: 'writer',
        capabilities: ['workspace.edit'],
        preferredTopologies: ['orchestrator_worker'],
        toolPolicyHints: [],
        contextRequirements: ['workspace_file'],
      }],
      providerId: 'openai',
      modelId: 'gpt-test',
      structuredJudgement: judgement,
    });
  });
});
