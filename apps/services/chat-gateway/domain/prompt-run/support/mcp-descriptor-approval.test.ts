import { describe, expect, it } from 'vitest';
import {
  McpDescriptorApproval,
} from '../index.js';

describe('McpDescriptorApproval', () => {
  it('creates approval pins from manifest descriptor metadata', () => {
    const pins = McpDescriptorApproval.pinsFromManifest({
      manifest: {
        mcps: [
          {
            name: 'filesystem',
            capabilitySnapshot: {
              descriptorHash: 'hash-1',
              source: 'local',
              version: '1.0.0',
            },
          },
          {
            name: 'empty',
            capabilitySnapshot: {},
          },
        ],
      },
      agentId: 'agent-1',
      approvalId: 'approval-1',
      approvedAt: 123,
    });

    expect(pins).toEqual([{
      agentId: 'agent-1',
      serverName: 'filesystem',
      descriptorHash: 'hash-1',
      source: 'local',
      version: '1.0.0',
      approvedAt: 123,
      approvalId: 'approval-1',
    }]);
  });

  it('applies approved descriptor metadata to matching artifact MCP references', () => {
    const approval = McpDescriptorApproval.fromPins([{
      agentId: 'agent-1',
      serverName: 'filesystem',
      descriptorHash: 'hash-1',
      source: 'local',
      version: '1.0.0',
      approvedAt: 123,
      approvalId: 'approval-1',
    }]);
    const bundle = {
      source: 'compiled-artifact' as const,
      entries: [{
        agent: {
          id: 'agent-1',
          mcpRefs: [{
            name: 'fs',
            serverName: 'filesystem',
            capabilitySnapshot: {
              tools: ['read'],
              resources: [],
              prompts: [],
            },
          }],
        },
      }],
    };

    const approved = approval.applyTo(bundle);

    expect(approved?.entries[0]?.agent.mcpRefs?.[0]?.capabilitySnapshot).toMatchObject({
      approvedDescriptorHash: 'hash-1',
      approvedSource: 'local',
      approvedVersion: '1.0.0',
    });
  });
});
