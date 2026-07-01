import { describe, expect, it } from 'vitest';
import {
  PROMPT_RUN_RUNTIME_ARTIFACT_OVERRIDE_SOURCE,
  PromptRunRuntimeArtifactSettlement,
} from '../index.js';

type Entry = {
  readonly agent: {
    readonly id: string;
    readonly instructions?: string;
    readonly scope: readonly string[];
    readonly mcpRefs?: readonly {
      readonly name: string;
      readonly serverName?: string;
      readonly capabilitySnapshot?: {
        readonly tools?: readonly string[];
        readonly resources?: readonly string[];
        readonly prompts?: readonly string[];
        readonly descriptorHash?: string;
        readonly approvedDescriptorHash?: string;
        readonly source?: string;
        readonly approvedSource?: string;
        readonly version?: string;
        readonly approvedVersion?: string;
      };
    }[];
  };
};

describe('PromptRunRuntimeArtifactSettlement', () => {
  it('settles approved runtime artifacts before overlaying team settings', () => {
    const artifactBundle = {
      source: 'compiled-artifact' as const,
      scope: 'personal' as const,
      generatedAt: '2026-06-30T00:00:00.000Z',
      entries: [
        entry('writer', {
          instructions: 'artifact',
          scope: ['docs'],
          mcpRefs: [{
            name: 'filesystem',
            capabilitySnapshot: {
              tools: ['read'],
              resources: [],
              prompts: [],
              descriptorHash: 'hash-1',
              source: 'local',
              version: '1.0.0',
            },
          }],
        }),
      ],
    };
    const teamSettings = {
      entries: [
        entry('writer', {
          instructions: 'team',
          scope: ['docs'],
        }),
        entry('reviewer', {
          instructions: 'review',
          scope: ['quality'],
        }),
      ],
    };

    const settlement = PromptRunRuntimeArtifactSettlement.from({
      artifactBundle,
      approvalPins: [{
        agentId: 'writer',
        serverName: 'filesystem',
        descriptorHash: 'hash-1',
        source: 'local',
        version: '1.0.0',
        approvedAt: 12345,
        approvalId: 'approval-1',
      }],
      teamSettings,
    });

    const snapshot = settlement.snapshot();

    expect(snapshot.teamSettings.entries.map(item => item.agent.instructions)).toEqual([
      'artifact',
      'review',
    ]);
    expect(snapshot.artifactBundle?.entries[0]?.agent.mcpRefs?.[0]?.capabilitySnapshot).toMatchObject({
      approvedDescriptorHash: 'hash-1',
      approvedSource: 'local',
      approvedVersion: '1.0.0',
    });
    expect(snapshot.diagnostics).toEqual([{
      agentId: 'writer',
      fields: ['instructions'],
      source: PROMPT_RUN_RUNTIME_ARTIFACT_OVERRIDE_SOURCE,
    }]);
    expect(settlement.artifactOverrideTraceInput()).toMatchObject({
      overrideSource: PROMPT_RUN_RUNTIME_ARTIFACT_OVERRIDE_SOURCE,
      artifactBundle: {
        source: 'compiled-artifact',
        scope: 'personal',
        generatedAt: '2026-06-30T00:00:00.000Z',
      },
      diagnostics: snapshot.diagnostics,
    });
  });
});

function entry(
  id: string,
  agent: Omit<Entry['agent'], 'id'>,
): Entry {
  return {
    agent: {
      id,
      ...agent,
    },
  };
}
