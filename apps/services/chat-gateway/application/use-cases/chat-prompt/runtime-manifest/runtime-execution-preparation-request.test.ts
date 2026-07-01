import type {
  CollabAgentEntry,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it } from 'vitest';
import type {
  WorkflowAIToolPolicy,
} from '@collab/feature-agent-runtime/read-model';
import type {
  PromptRunContextRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  runtimeExecutionPreparationInput,
} from './runtime-execution-preparation-request.js';

const toolPolicy: WorkflowAIToolPolicy = {
  executionProfile: 'guided',
  webSearch: 'disabled',
  browserFetch: 'disabled',
  fileRead: 'workspaceOnly',
  shellCommand: 'disabled',
  workspaceEdit: 'proposalOnly',
  providerNativeTools: 'disabled',
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Writer',
  purpose: 'write',
  instruction: 'Fallback instruction',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

const contextRef: PromptRunContextRef = {
  kind: 'chat_message',
  id: 'ctx-1',
  label: 'Context',
  excerpt: 'Evidence',
  content: 'Evidence content',
};

function agentEntry(input: {
  id: string;
  tier: 'team' | 'personal';
  name?: string;
}): CollabAgentEntry {
  return {
    agent: {
      id: input.id,
      name: input.name,
      tier: input.tier,
      scope: ['docs'],
      instructions: `${input.id} instructions`,
      skills: ['writing'],
      mcps: ['filesystem'],
      assistantHooks: ['review'],
    },
    policy: {
      allowInstructionAppend: true,
      allowModelOverride: true,
      requiresApproval: false,
      preferredModel: 'gpt-test',
    },
  };
}

describe('runtimeExecutionPreparationInput', () => {
  it('translates a gateway runtime preparation request into the agent-runtime inbound input', () => {
    const personalAgent = agentEntry({ id: 'writer', tier: 'personal', name: 'Writer' });
    const teamAgent = agentEntry({ id: 'reviewer', tier: 'team', name: 'Reviewer' });
    const ids = {
      rtprep: 'rtprep-1',
      manifest: 'manifest-1',
    };

    const input = runtimeExecutionPreparationInput(subAgentRun, {
      providerId: 'openai',
      model: 'gpt-test',
      workspacePath: '/workspace',
      toolPolicy,
      claimedAgent: personalAgent,
      agentCandidates: [personalAgent, teamAgent, agentEntry({ id: '', tier: 'team' })],
      contextRefs: [contextRef],
      requestRefId: 'req-1',
      route: 'model_response',
      workAreaIds: ['docs'],
      boundFlowIds: ['flow-1'],
      primaryFlowId: 'flow-1',
      userRequest: 'Write docs',
    }, prefix => ids[prefix]);

    expect(input).toMatchObject({
      id: 'rtprep-1',
      requestRefId: 'req-1',
      runId: 'sub-1',
      manifestId: 'manifest-1',
      route: 'model_response',
      workspacePath: '/workspace',
      content: 'Write docs',
      workAreaIds: ['docs'],
      boundFlowIds: ['flow-1'],
      primaryFlowId: 'flow-1',
      providerId: 'openai',
      model: 'gpt-test',
      agent: personalAgent.agent,
      agentSource: 'compiled-artifact',
      contextRefs: [contextRef],
      toolPolicy,
    });
    expect(input.manifestInstructions).toContain('/workspace');
    expect(input.agentCandidates).toEqual([
      {
        id: 'writer',
        name: 'Writer',
        tier: 'personal',
        scope: ['docs'],
        skills: ['writing'],
        mcps: ['filesystem'],
        assistantHooks: ['review'],
      },
      {
        id: 'reviewer',
        name: 'Reviewer',
        tier: 'team',
        scope: ['docs'],
        skills: ['writing'],
        mcps: ['filesystem'],
        assistantHooks: ['review'],
      },
    ]);
  });

  it('uses team-settings source for team agents and fallback request fields when omitted', () => {
    const teamAgent = agentEntry({ id: 'team-writer', tier: 'team' });

    const input = runtimeExecutionPreparationInput(subAgentRun, {
      toolPolicy,
      claimedAgent: teamAgent,
      route: 'workspace_edit_plan',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'flow-1',
    }, prefix => `${prefix}-fixed`);

    expect(input).toMatchObject({
      id: 'rtprep-fixed',
      manifestId: 'manifest-fixed',
      requestRefId: 'orch-1',
      content: 'Fallback instruction',
      agentSource: 'team-settings',
      route: 'workspace_edit_plan',
    });
  });

  it('uses dynamic-fallback when no claimed agent is available', () => {
    const input = runtimeExecutionPreparationInput(subAgentRun, {
      toolPolicy,
      route: 'status_query',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'flow-1',
    }, prefix => `${prefix}-fixed`);

    expect(input.agent).toBeUndefined();
    expect(input.agentSource).toBe('dynamic-fallback');
  });
});
