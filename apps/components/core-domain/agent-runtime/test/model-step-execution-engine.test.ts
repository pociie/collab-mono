import { describe, expect, it } from 'vitest';
import { MastraBoundedModelStepExecutionEngine } from '../adapters/outbound/model-execution/mastra-bounded-model-step-execution-engine.js';
import { configuredModelStepExecutionEngine } from '../composition/model-step-execution-engine.js';
import {
  defaultScopedAgentConfigurationChain,
  resolveScopedAgentConfiguration,
} from '../domain/agent-configuration/index.js';

describe('model step execution engine composition', () => {
  it('selects Mastra by default and keeps the native engine explicitly replaceable', () => {
    expect(configuredModelStepExecutionEngine().mechanism).toBe('mastra');
    expect(configuredModelStepExecutionEngine('mastra').mechanism).toBe('mastra');
    expect(configuredModelStepExecutionEngine('native').mechanism).toBe('native');
  });

  it('fails closed for an unknown mechanism', () => {
    expect(() => configuredModelStepExecutionEngine('automatic')).toThrow(
      'COLLAB_MODEL_STEP_ENGINE must be "mastra" or "native"',
    );
  });

  it('preserves a delegated runtime failure across the Mastra boundary', async () => {
    const expected = new Error('driver unavailable');
    const engine = configuredModelStepExecutionEngine('mastra');

    await expect(
      engine.execute({
        context: {
          loopRef: 'loop:failure',
          stepCount: 1,
          agentConfiguration: resolveScopedAgentConfiguration(
            defaultScopedAgentConfigurationChain(1),
          ),
        },
        delegate: async () => {
          throw expected;
        },
      }),
    ).rejects.toBe(expected);
  });

  it('returns the selected runtime driver result through a request-scoped Mastra agent', async () => {
    const engine = configuredModelStepExecutionEngine('mastra');
    const delegated = {
      candidateRef: 'candidate:one',
      candidateDigest: `sha256:${'a'.repeat(64)}`,
      effectStatus: 'settled' as const,
      output: 'actual provider response',
    };

    await expect(
      engine.execute({
        context: {
          loopRef: 'loop:success',
          stepCount: 1,
          agentConfiguration: resolveScopedAgentConfiguration(
            defaultScopedAgentConfigurationChain(1),
          ),
        },
        delegate: async () => delegated,
      }),
    ).resolves.toBe(delegated);
  });

  it('creates a distinct dynamic Mastra agent for each workflow request', async () => {
    const agentRefs: string[] = [];
    const engine = new MastraBoundedModelStepExecutionEngine({
      create: input => {
        agentRefs.push(input.id);
        return {
          generate: async () => {
            const model = input.model as {
              doGenerate(): Promise<{
                readonly content: readonly { readonly type: string; readonly text: string }[];
              }>;
            };
            const generated = await model.doGenerate();
            return { text: generated.content[0]?.text ?? '' };
          },
        };
      },
    });
    const agentConfiguration = resolveScopedAgentConfiguration(
      defaultScopedAgentConfigurationChain(1),
    );
    const execute = (loopRef: string) =>
      engine.execute({
        context: { loopRef, stepCount: 1, agentConfiguration },
        delegate: async () => ({
          candidateRef: `candidate:${loopRef}`,
          effectStatus: 'settled' as const,
        }),
      });

    await execute('loop:first');
    await execute('loop:second');

    expect(agentRefs).toHaveLength(2);
    expect(agentRefs[0]).toMatch(/^bounded-model-agent-[0-9a-f]{24}$/);
    expect(agentRefs[1]).toMatch(/^bounded-model-agent-[0-9a-f]{24}$/);
    expect(agentRefs[0]).not.toBe(agentRefs[1]);
  });
});
