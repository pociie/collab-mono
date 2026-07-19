import type {
  TeamModelSettings,
} from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  RuntimeArtifactBundle,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunRuntimeArtifactReadiness,
} from './prompt-run-runtime-artifact-readiness.js';

const teamSettings: TeamModelSettings = {
  modelProviders: [],
  modelAuth: [],
  entries: [{
    agent: {
      id: 'writer',
      name: 'Writer',
      tier: 'team',
      scope: ['front'],
      mcpRefs: [{
        name: 'fs',
        serverName: 'fs',
        capabilitySnapshot: {
          tools: ['read_file'],
          resources: [],
          prompts: [],
          descriptorHash: 'hash-1',
        },
      }],
    },
    policy: {
      allowModelOverride: true,
      allowInstructionAppend: true,
      requiresApproval: false,
      preferredModel: 'gpt-test',
    },
  }],
  declarations: [],
};

const artifactBundle: RuntimeArtifactBundle = {
  source: 'compiled-artifact',
  scope: 'personal',
  entries: teamSettings.entries,
  mcpServers: [{
    name: 'fs',
    capabilitySnapshot: {
      tools: ['read_file'],
      resources: [],
      prompts: [],
      descriptorHash: 'hash-1',
    },
  }],
};

describe('PromptRunRuntimeArtifactReadiness', () => {
  it('settles approved runtime artifacts into team settings', async () => {
    const runtimeArtifactReader = {
      read: vi.fn(async () => artifactBundle),
    };
    const mcpDescriptorApprovalCache = {
      read: vi.fn(async () => [{
        agentId: 'writer',
        serverName: 'fs',
        descriptorHash: 'hash-1',
        approvedAt: 123,
      }]),
      write: vi.fn(),
    };

    const readiness = await PromptRunRuntimeArtifactReadiness.from({
      runtimeArtifactReader,
      mcpDescriptorApprovalCache,
    }).prepare({
      workspacePath: '/workspace/project',
      userId: 'user-1',
      teamId: 'team-1',
      teamSettings,
    });

    expect(runtimeArtifactReader.read).toHaveBeenCalledWith({
      workspacePath: '/workspace/project',
      userId: 'user-1',
      teamId: 'team-1',
      tierPreference: 'personal',
    });
    expect(mcpDescriptorApprovalCache.read).toHaveBeenCalledWith({
      workspacePath: '/workspace/project',
      userId: 'user-1',
      teamId: 'team-1',
    });
    expect(readiness.approvedArtifactBundle?.entries[0]?.agent.mcpRefs?.[0]?.capabilitySnapshot).toMatchObject({
      approvedDescriptorHash: 'hash-1',
    });
    expect(readiness.teamSettings.entries[0]?.agent.mcpRefs?.[0]?.capabilitySnapshot).toMatchObject({
      approvedDescriptorHash: 'hash-1',
    });
  });
});
