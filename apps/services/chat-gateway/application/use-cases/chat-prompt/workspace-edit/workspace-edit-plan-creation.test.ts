import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditPlan,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditPlanCreation,
} from './workspace-edit-plan-creation.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Edit files',
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Workspace edit',
  purpose: 'plan edit',
  instruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

const plan: WorkspaceEditPlan = {
  summary: 'README 수정',
  files: [{
    path: 'README.md',
    action: 'update',
    content: '# Updated',
  }],
};

describe('WorkspaceEditPlanCreation', () => {
  it('creates a workspace edit plan through the shared planner collaboration', async () => {
    const client = { emit: vi.fn() };
    const clientPublisher = {
      traceEvent: vi.fn(),
      reasoningDelta: vi.fn(),
    };
    const runs = {
      emitRunTrace: vi.fn(),
      appendSubAgentReasoning: vi.fn(),
    };
    const generateStructuredOutput = { conduct: vi.fn() };
    const generatePlan = vi.fn(async () => ({
      plan,
      subAgentRun,
    }));

    const result = await WorkspaceEditPlanCreation.from({
      client,
      clientPublisher: clientPublisher as never,
      runs: runs as never,
      generateStructuredOutput: generateStructuredOutput as never,
      generatePlan,
    }).create({
      subAgentRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      content: 'README를 업데이트해줘',
      workspacePath: '/workspace',
      history: [{ role: 'user', content: '안녕' }],
      contextRefs: [{
        kind: 'workspace_file',
        path: 'README.md',
        name: 'README.md',
      }],
      attachments: [{
        path: 'notes.md',
        name: 'notes.md',
        content: 'Use concise docs',
      }],
      promptRunLookup: (() => undefined) as never,
      claimedAgentInstructions: 'Edit files safely',
      model: 'gpt-test',
      providerId: 'openai',
      runtimeSandbox: {
        filesystem: {
          workspacePath: '/workspace',
          writableRoots: [],
          readableRoots: ['/workspace'],
        },
      } as never,
      routeExecutionAuthority: {
        authority: 'approval_before_write',
        requiresWorkspaceApproval: true,
        requiresHumanDecision: true,
        expectedArtifacts: [],
        requiredCapabilities: ['agent.writer'],
        missingContextKinds: [],
        coordinationSurfaceIds: ['permission'],
        reasons: ['route requires write approval'],
      },
    });

    expect(result).toEqual({ plan, subAgentRun });
    expect(generatePlan).toHaveBeenCalledWith(expect.objectContaining({
      client,
      clientPublisher,
      runs,
      generateStructuredOutput,
      subAgentRun,
      requestRef,
      content: 'README를 업데이트해줘',
      workspacePath: '/workspace',
      claimedAgentInstructions: 'Edit files safely',
      model: 'gpt-test',
      providerId: 'openai',
      routeExecutionAuthority: expect.objectContaining({
        authority: 'approval_before_write',
      }),
    }));
  });
});
