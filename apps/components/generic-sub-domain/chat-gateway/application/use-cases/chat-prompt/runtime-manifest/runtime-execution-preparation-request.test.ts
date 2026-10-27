import type { CollabAgentEntry } from '../../../../domain/prompt-run/index.js';
import { describe, expect, it } from 'vitest';
import type {
  RuntimeFilesystemSandboxPolicy,
  WorkflowAIToolPolicy,
} from '@collab/feature-agent-runtime/read-model';
import { projectAgentRuntimePhaseRequirementSnapshot } from '@collab/feature-agent-runtime/read-model';
import type { PromptRunContextRef } from '../../../../domain/prompt-run/index.js';
import type { SubAgentRun } from '../../../../domain/prompt-run/index.js';
import { runtimeExecutionPreparationInput } from './runtime-execution-preparation-request.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';

const toolPolicy: WorkflowAIToolPolicy = {
  executionProfile: 'guided',
  webSearch: 'disabled',
  browserFetch: 'disabled',
  fileRead: 'workspaceOnly',
  shellCommand: 'disabled',
  workspaceEdit: 'proposalOnly',
  providerNativeTools: 'disabled',
};

const runtimeSandbox: RuntimeFilesystemSandboxPolicy = {
  kind: 'runtime-filesystem-sandbox',
  mode: 'workspace_write',
  workspaceRoot: '/workspace',
  artifactRoot: '/runtime/artifacts',
  sessionRoot: '/runtime/memory',
  tempRoot: '/runtime/tmp',
  readRoots: ['/workspace', '/runtime/artifacts', '/runtime/memory', '/runtime/tmp'],
  writeRoots: ['/workspace', '/runtime/memory', '/runtime/tmp'],
  mounts: [],
  blockedPatterns: ['**/.env'],
  allowSymlink: false,
  maxReadBytes: 200_000,
  maxWriteBytes: 1_000_000,
  execution: {
    surface: 'local_cli',
    cwd: '/workspace',
    allowedExecutables: ['codex'],
    inheritEnvironment: true,
    providerNativeTools: 'allowed',
  },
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
  skillRefs?: CollabAgentEntry['agent']['skillRefs'];
  mcpRefs?: CollabAgentEntry['agent']['mcpRefs'];
  assistantHookRefs?: CollabAgentEntry['agent']['assistantHookRefs'];
  policies?: CollabAgentEntry['agent']['policies'];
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
      ...(input.skillRefs ? { skillRefs: input.skillRefs } : {}),
      ...(input.mcpRefs ? { mcpRefs: input.mcpRefs } : {}),
      ...(input.assistantHookRefs ? { assistantHookRefs: input.assistantHookRefs } : {}),
      policies: input.policies,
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
    const personalAgent = agentEntry({
      id: 'writer',
      tier: 'personal',
      name: 'Writer',
      policies: {
        context: {
          requireFreshWorkspaceFiles: true,
        },
        tools: {
          shellCommand: 'readOnly',
        },
      },
    });
    const teamAgent = agentEntry({ id: 'reviewer', tier: 'team', name: 'Reviewer' });
    const ids = {
      rtprep: 'rtprep-1',
      manifest: 'manifest-1',
    };
    const runtimeRouteSession = {} as RuntimeRouteSession;

    const input = runtimeExecutionPreparationInput(
      subAgentRun,
      {
        providerId: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace',
        toolPolicy,
        runtimeSandbox,
        claimedAgent: personalAgent,
        agentCandidates: [personalAgent, teamAgent, agentEntry({ id: '', tier: 'team' })],
        contextRefs: [contextRef],
        requestRefId: 'req-1',
        route: 'model_response',
        workAreaIds: ['docs'],
        boundFlowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        userRequest: 'Write docs',
        runtimeRouteSession,
      },
      prefix => ids[prefix],
    );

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
      runtimeAccess: {
        workspaceRoot: '/workspace',
        artifactRoot: '/runtime/artifacts',
        sessionRoot: '/runtime/memory',
        tempRoot: '/runtime/tmp',
        surface: 'local_cli',
      },
      runtimeRouteSession,
    });
    expect(input.manifestInstructions).toContain('/workspace');
    expect(input.agent?.policies).toEqual({
      context: {
        requireFreshWorkspaceFiles: true,
      },
      tools: {
        shellCommand: 'readOnly',
      },
    });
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

  it('preserves artifact capability references on dynamic workflow candidates for runtime planning', () => {
    const personalAgent = agentEntry({
      id: 'front',
      tier: 'personal',
      name: 'Front Engineer',
      skillRefs: [
        {
          name: 'react',
          source: 'compiled-artifact',
          packageRef:
            'file://artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation',
          descriptorPath:
            'artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation/SKILL.md',
          selection: {
            workAreas: ['ui'],
            loadMode: 'descriptor',
          },
        },
      ],
      mcpRefs: [
        {
          name: 'docs',
          source: 'compiled-artifact',
          args: ['--readonly'],
          capabilitySnapshot: {
            tools: ['search_docs'],
            resources: [],
            prompts: [],
          },
        },
      ],
      assistantHookRefs: [
        {
          name: 'review',
          source: 'compiled-artifact',
          path: 'artifacts/agent-loop/assessment/engineering-evaluation/engineering-evaluation-governance.md',
          trigger: 'workflow_event',
        },
      ],
    });

    const input = runtimeExecutionPreparationInput(
      subAgentRun,
      {
        toolPolicy,
        agentCandidates: [personalAgent],
        route: 'model_response',
        workAreaIds: ['ui'],
        boundFlowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
      },
      prefix => `${prefix}-fixed`,
    );

    expect(input.agentCandidates).toEqual([
      expect.objectContaining({
        id: 'front',
        name: 'Front Engineer',
        tier: 'personal',
        skillRefs: [
          {
            name: 'react',
            source: 'compiled-artifact',
            packageRef:
              'file://artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation',
            descriptorPath:
              'artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation/SKILL.md',
            selection: {
              workAreas: ['ui'],
              loadMode: 'descriptor',
            },
          },
        ],
        mcpRefs: [
          {
            name: 'docs',
            source: 'compiled-artifact',
            args: ['--readonly'],
            capabilitySnapshot: {
              tools: ['search_docs'],
              resources: [],
              prompts: [],
            },
          },
        ],
        assistantHookRefs: [
          {
            name: 'review',
            source: 'compiled-artifact',
            path: 'artifacts/agent-loop/assessment/engineering-evaluation/engineering-evaluation-governance.md',
            trigger: 'workflow_event',
          },
        ],
      }),
    ]);
  });

  it('uses team-settings source for team agents and fallback request fields when omitted', () => {
    const teamAgent = agentEntry({ id: 'team-writer', tier: 'team' });

    const input = runtimeExecutionPreparationInput(
      subAgentRun,
      {
        toolPolicy,
        claimedAgent: teamAgent,
        route: 'workspace_edit_plan',
        workAreaIds: [],
        boundFlowIds: [],
        primaryFlowId: 'flow-1',
      },
      prefix => `${prefix}-fixed`,
    );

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
    const input = runtimeExecutionPreparationInput(
      subAgentRun,
      {
        toolPolicy,
        route: 'status_query',
        workAreaIds: [],
        boundFlowIds: [],
        primaryFlowId: 'flow-1',
      },
      prefix => `${prefix}-fixed`,
    );

    expect(input.agent).toBeUndefined();
    expect(input.agentSource).toBe('dynamic-fallback');
  });

  it('preserves agent-runtime phase requirements without constructing gateway-owned material', () => {
    const phaseRequirement = projectAgentRuntimePhaseRequirementSnapshot({
      phaseId: 'agent-runtime-preparation-review',
      phaseName: 'Runtime preparation review',
      primaryPattern: 'generator_validator',
      findings: ['operator cannot diagnose phase requirement during runtime preparation'],
      validationRefs: ['runtime-phase-requirement-output-gap-evidence-task'],
    });

    const input = runtimeExecutionPreparationInput(
      subAgentRun,
      {
        toolPolicy,
        phaseRequirements: [phaseRequirement],
        route: 'model_response',
        workAreaIds: [],
        boundFlowIds: [],
        primaryFlowId: 'flow-1',
      },
      prefix => `${prefix}-fixed`,
    );

    expect(input.phaseRequirements).toEqual([phaseRequirement]);
    expect(input.phaseRequirements?.[0]).toMatchObject({
      phaseId: 'agent-runtime-preparation-review',
      decision: 'review_required',
      source: 'report_only',
    });
  });
});
