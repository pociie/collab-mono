import { describe, expect, it } from 'vitest';
import {
  resolveScopedAgentConfiguration,
  ScopedAgentConfigurationInvariantError,
  type ScopedAgentConfigurationChain,
} from '../domain/agent-configuration/index.js';

const chain = (): ScopedAgentConfigurationChain => ({
  framework: {
    scope: 'framework',
    ref: 'framework:collab',
    allowedModelIds: ['*'],
    allowedCapabilityIds: ['model.generate'],
    allowedEffectIds: ['model.read-only'],
    maxTurns: 3,
    retention: 'session',
    instructionRefs: ['instruction:framework'],
    instructionAppend: 'allow',
  },
  team: {
    scope: 'team',
    ref: 'team:abc',
    parentRef: 'framework:collab',
    allowedModelIds: ['gpt-5'],
    allowedCapabilityIds: ['model.generate'],
    allowedEffectIds: ['model.read-only'],
    maxTurns: 3,
    retention: 'turn',
    instructionRefs: ['instruction:team'],
    instructionAppend: 'allow',
  },
  personalTemplate: {
    scope: 'personal_template',
    ref: 'personal-template:active',
    parentRef: 'team:abc',
    allowedModelIds: ['gpt-5'],
    allowedCapabilityIds: ['model.generate'],
    allowedEffectIds: ['model.read-only'],
    maxTurns: 2,
    retention: 'turn',
    instructionRefs: [],
    instructionAppend: 'deny',
    identityBoundary: 'identity_free',
  },
  runtimeAssignment: {
    scope: 'runtime_assignment',
    ref: 'runtime-assignment:req-1',
    parentRef: 'personal-template:active',
    allowedModelIds: ['gpt-5'],
    allowedCapabilityIds: ['model.generate'],
    allowedEffectIds: ['model.read-only'],
    maxTurns: 2,
    retention: 'none',
    instructionRefs: [],
    instructionAppend: 'deny',
    identityBoundary: 'private_runtime',
  },
});

describe('scoped agent configuration', () => {
  it('resolves framework, team, personal template, and private individual assignment', () => {
    expect(resolveScopedAgentConfiguration(chain())).toEqual({
      configurationRef: 'runtime-assignment:req-1',
      scopeRefs: {
        framework: 'framework:collab',
        team: 'team:abc',
        personalTemplate: 'personal-template:active',
        runtimeAssignment: 'runtime-assignment:req-1',
      },
      allowedModelIds: ['gpt-5'],
      allowedCapabilityIds: ['model.generate'],
      allowedEffectIds: ['model.read-only'],
      maxTurns: 2,
      retention: 'none',
      instructionRefs: ['instruction:framework', 'instruction:team'],
    });
  });

  it('fails closed when a child widens policy', () => {
    const input = chain();
    expect(() =>
      resolveScopedAgentConfiguration({
        ...input,
        runtimeAssignment: {
          ...input.runtimeAssignment,
          allowedModelIds: ['another-model'],
        },
      }),
    ).toThrowError(new ScopedAgentConfigurationInvariantError('policy_widening'));
  });

  it('keeps personal templates identity-free and runtime instructions private', () => {
    const input = chain();
    expect(() =>
      resolveScopedAgentConfiguration({
        ...input,
        personalTemplate: {
          ...input.personalTemplate,
          identityBoundary: 'private_runtime',
        },
      }),
    ).toThrowError(
      new ScopedAgentConfigurationInvariantError('personal_template_not_identity_free'),
    );
    expect(() =>
      resolveScopedAgentConfiguration({
        ...input,
        personalTemplate: {
          ...input.personalTemplate,
          instructionAppend: 'allow',
        },
        runtimeAssignment: {
          ...input.runtimeAssignment,
          instructionRefs: ['instruction:private-body'],
        },
      }),
    ).toThrowError(new ScopedAgentConfigurationInvariantError('runtime_instruction_forbidden'));
  });
});
