import { describe, expect, it } from 'vitest';
import { projectRuntimeTextAgentConfiguration } from './runtime-text-agent-configuration.js';

describe('runtime text agent configuration', () => {
  it('projects references and policy without prompt bodies or user identity', () => {
    const privateInstructions = 'Do not expose this user-specific prompt body.';
    const result = projectRuntimeTextAgentConfiguration({
      executionScope: {
        schema: 'conversation-execution-scope-binding/v1',
        frameworkRef: 'framework:collab',
        teamRef: 'team:aabbcc',
        personalTemplateRef: 'personal-template:active',
        runtimeAssignmentRef: 'runtime-assignment:req-1',
        personalTemplateBoundary: 'identity_free',
        runtimeAssignmentBoundary: 'private_runtime',
      },
      teamSettings: {
        defaultModel: 'team-default',
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      runtimeClaim: {
        agent: {
          agent: {
            id: 'writer agent',
            tier: 'personal',
            scope: ['document'],
            instructions: privateInstructions,
          },
          policy: {
            allowModelOverride: true,
            allowInstructionAppend: true,
            requiresApproval: false,
            preferredModel: 'team-preferred',
          },
        },
        workAreaIds: [],
        flowIds: [],
        primaryFlowId: 'flow-1',
        reason: 'selected',
      },
      requestedModel: 'request-model',
      maxTurns: 3,
    });

    expect(result.runtimeAssignment).toMatchObject({
      allowedModelIds: ['request-model'],
      maxTurns: 3,
      retention: 'none',
      instructionRefs: [],
      identityBoundary: 'private_runtime',
    });
    expect(result.team.instructionRefs).toEqual(['instruction:team-agent:writer_agent']);
    expect(JSON.stringify(result)).not.toContain(privateInstructions);
    expect(JSON.stringify(result)).not.toContain('userId');
  });
});
