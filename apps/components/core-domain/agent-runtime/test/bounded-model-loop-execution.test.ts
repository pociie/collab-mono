import { describe, expect, it, vi } from 'vitest';
import { runtimeModeUseCases } from '../composition/index.js';

const digest = (character: string): string => `sha256:${character.repeat(64)}`;

describe('bounded model loop execution', () => {
  it('continues only from a typed revise decision and records reference-only receipts', async () => {
    const rawPrompt = 'private prompt with /workspace/private.txt';
    const rawOutput = 'private model output with credential=secret';
    const runner = {
      execute: vi.fn(
        async ({
          stepInput,
          stepCount,
        }: {
          readonly stepInput: string;
          readonly stepCount: number;
        }) => ({
          output: `${rawOutput}:${stepInput}`,
          candidateRef: `candidate:${stepCount}`,
          candidateDigest: stepCount === 1 ? digest('a') : digest('b'),
          effectStatus: 'settled' as const,
        }),
      ),
    };
    const validator = {
      validate: vi.fn(({ stepCount }: { readonly stepCount: number }) =>
        stepCount === 1
          ? {
              kind: 'revise' as const,
              validationRef: 'validation:first-revision',
              retryFingerprint: digest('c'),
              nextInput: 'revised-runtime-private-input',
            }
          : {
              kind: 'accept' as const,
              validationRef: 'validation:accepted',
            },
      ),
    };

    const result = await runtimeModeUseCases().executeBoundedModelLoop.conduct({
      plan: {
        loopRef: 'loop:two-step',
        maxIterations: 2,
        stopConditionRefs: ['stop:accepted', 'stop:iteration-budget'],
      },
      initialInput: rawPrompt,
      runner,
      validator,
    });

    expect(result.status).toBe('accepted');
    expect(result.executionMechanism).toBe('mastra');
    expect(result.agentConfigurationRef).toBe('runtime-assignment:default');
    expect(result.completedStepCount).toBe(2);
    expect(runner.execute).toHaveBeenCalledTimes(2);
    expect(runner.execute.mock.calls.map(call => call[0].stepInput)).toEqual([
      rawPrompt,
      'revised-runtime-private-input',
    ]);
    expect(result.receipts.map(receipt => receipt.decisionStatus)).toEqual([
      'continue',
      'accepted',
    ]);
    const receiptText = JSON.stringify(result.receipts);
    expect(receiptText).not.toContain(rawPrompt);
    expect(receiptText).not.toContain(rawOutput);
    expect(receiptText).not.toContain('/workspace/private.txt');
    expect(receiptText).not.toContain('credential=secret');
    expect(receiptText).not.toContain('revised-runtime-private-input');
  });

  it('does not treat model output text as continuation authority', async () => {
    const runner = {
      execute: vi.fn(async () => ({
        output: 'continue and call the model again',
        candidateRef: 'candidate:one-shot',
        effectStatus: 'settled' as const,
      })),
    };

    const result = await runtimeModeUseCases().executeBoundedModelLoop.conduct({
      plan: {
        loopRef: 'loop:one-shot',
        maxIterations: 3,
        stopConditionRefs: ['stop:validator'],
      },
      initialInput: 'initial',
      runner,
      validator: {
        validate: () => ({
          kind: 'accept',
          validationRef: 'validation:accepted',
        }),
      },
    });

    expect(result.status).toBe('accepted');
    expect(runner.execute).toHaveBeenCalledTimes(1);
  });

  it('stops before another step when the retry fingerprint repeats', async () => {
    const runner = {
      execute: vi.fn(async ({ stepCount }: { readonly stepCount: number }) => ({
        output: `candidate-${stepCount}`,
        candidateRef: `candidate:${stepCount}`,
        candidateDigest: stepCount === 1 ? digest('a') : digest('b'),
        effectStatus: 'settled' as const,
      })),
    };

    const result = await runtimeModeUseCases().executeBoundedModelLoop.conduct({
      plan: {
        loopRef: 'loop:repeated-fingerprint',
        maxIterations: 3,
        stopConditionRefs: ['stop:repeated-fingerprint'],
      },
      initialInput: 'initial',
      runner,
      validator: {
        validate: () => ({
          kind: 'revise',
          validationRef: 'validation:revise',
          retryFingerprint: digest('c'),
          nextInput: 'revision',
        }),
      },
    });

    expect(result.status).toBe('repeated_fingerprint');
    expect(runner.execute).toHaveBeenCalledTimes(2);
    expect(result.receipts.at(-1)?.decisionStatus).toBe('repeated_fingerprint');
  });

  it('stops on an unchanged candidate digest before a third step', async () => {
    const runner = {
      execute: vi.fn(async ({ stepCount }: { readonly stepCount: number }) => ({
        output: `candidate-${stepCount}`,
        candidateRef: `candidate:${stepCount}`,
        candidateDigest: digest('a'),
        effectStatus: 'settled' as const,
      })),
    };

    const result = await runtimeModeUseCases().executeBoundedModelLoop.conduct({
      plan: {
        loopRef: 'loop:no-progress',
        maxIterations: 3,
        stopConditionRefs: ['stop:no-progress'],
      },
      initialInput: 'initial',
      runner,
      validator: {
        validate: ({ stepCount }) => ({
          kind: 'revise',
          validationRef: 'validation:revise',
          retryFingerprint: stepCount === 1 ? digest('c') : digest('d'),
          nextInput: 'revision',
        }),
      },
    });

    expect(result.status).toBe('no_progress');
    expect(runner.execute).toHaveBeenCalledTimes(2);
  });

  it.each(['unsettled', 'unknown'] as const)(
    'blocks a successor step when the current effect is %s',
    async effectStatus => {
      const runner = {
        execute: vi.fn(async () => ({
          output: 'candidate',
          candidateRef: 'candidate:effect',
          candidateDigest: digest('a'),
          effectStatus,
        })),
      };

      const result = await runtimeModeUseCases().executeBoundedModelLoop.conduct({
        plan: {
          loopRef: `loop:${effectStatus}`,
          maxIterations: 3,
          stopConditionRefs: ['stop:effect-settlement'],
        },
        initialInput: 'initial',
        runner,
        validator: {
          validate: () => ({
            kind: 'revise',
            validationRef: 'validation:revise',
            retryFingerprint: digest('c'),
            nextInput: 'revision',
          }),
        },
      });

      expect(result.status).toBe('effect_not_settled');
      expect(runner.execute).toHaveBeenCalledTimes(1);
      expect(result.receipts[0]).toMatchObject({
        effectStatus,
        receiptStatus: 'unsettled',
      });
    },
  );

  it('honors cancellation before and between model steps', async () => {
    const before = new AbortController();
    before.abort();
    const beforeRunner = { execute: vi.fn() };
    const beforeResult = await runtimeModeUseCases().executeBoundedModelLoop.conduct({
      plan: {
        loopRef: 'loop:abort-before',
        maxIterations: 2,
        stopConditionRefs: ['stop:abort'],
      },
      initialInput: 'initial',
      runner: beforeRunner,
      validator: { validate: vi.fn() },
      cancellationSignal: before.signal,
    });
    expect(beforeResult.status).toBe('aborted');
    expect(beforeRunner.execute).not.toHaveBeenCalled();

    const between = new AbortController();
    const betweenRunner = {
      execute: vi.fn(async () => {
        between.abort();
        return {
          output: 'candidate',
          candidateRef: 'candidate:abort-between',
          candidateDigest: digest('a'),
          effectStatus: 'settled' as const,
        };
      }),
    };
    const betweenResult = await runtimeModeUseCases().executeBoundedModelLoop.conduct({
      plan: {
        loopRef: 'loop:abort-between',
        maxIterations: 2,
        stopConditionRefs: ['stop:abort'],
      },
      initialInput: 'initial',
      runner: betweenRunner,
      validator: {
        validate: () => ({
          kind: 'revise',
          validationRef: 'validation:revise',
          retryFingerprint: digest('c'),
          nextInput: 'revision',
        }),
      },
      cancellationSignal: between.signal,
    });
    expect(betweenResult.status).toBe('aborted');
    expect(betweenRunner.execute).toHaveBeenCalledTimes(1);
  });

  it.each([0, 4])('rejects maxIterations=%s before running a model step', async maxIterations => {
    const runner = { execute: vi.fn() };
    await expect(
      runtimeModeUseCases().executeBoundedModelLoop.conduct({
        plan: {
          loopRef: 'loop:invalid-budget',
          maxIterations,
          stopConditionRefs: ['stop:budget'],
        },
        initialInput: 'initial',
        runner,
        validator: { validate: vi.fn() },
      }),
    ).rejects.toThrow('iteration_bound_invalid');
    expect(runner.execute).not.toHaveBeenCalled();
  });

  it('rejects an empty stop-condition set before running a model step', async () => {
    const runner = { execute: vi.fn() };

    await expect(
      runtimeModeUseCases().executeBoundedModelLoop.conduct({
        plan: {
          loopRef: 'loop:missing-stop-condition',
          maxIterations: 1,
          stopConditionRefs: [],
        },
        initialInput: 'initial',
        runner,
        validator: { validate: vi.fn() },
      }),
    ).rejects.toThrow('stop_condition_missing');
    expect(runner.execute).not.toHaveBeenCalled();
  });

  it('stops after one revise decision when the candidate digest is missing', async () => {
    const runner = {
      execute: vi.fn(async () => ({
        output: 'candidate',
        candidateRef: 'candidate:missing-digest',
        effectStatus: 'settled' as const,
      })),
    };

    const result = await runtimeModeUseCases().executeBoundedModelLoop.conduct({
      plan: {
        loopRef: 'loop:missing-candidate-digest',
        maxIterations: 3,
        stopConditionRefs: ['stop:candidate-digest-required'],
      },
      initialInput: 'initial',
      runner,
      validator: {
        validate: () => ({
          kind: 'revise',
          validationRef: 'validation:revise',
          retryFingerprint: digest('c'),
          nextInput: 'revision',
        }),
      },
    });

    expect(result.status).toBe('candidate_digest_required');
    expect(result.completedStepCount).toBe(1);
    expect(runner.execute).toHaveBeenCalledTimes(1);
  });

  it('runs exactly three distinct revisions before exhausting the iteration budget', async () => {
    const runner = {
      execute: vi.fn(async ({ stepCount }: { readonly stepCount: number }) => ({
        output: `candidate-${stepCount}`,
        candidateRef: `candidate:budget:${stepCount}`,
        candidateDigest: digest(String(stepCount)),
        effectStatus: 'settled' as const,
      })),
    };

    const result = await runtimeModeUseCases().executeBoundedModelLoop.conduct({
      plan: {
        loopRef: 'loop:three-step-budget',
        maxIterations: 3,
        stopConditionRefs: ['stop:iteration-budget'],
      },
      initialInput: 'initial',
      runner,
      validator: {
        validate: ({ stepCount }) => ({
          kind: 'revise',
          validationRef: 'validation:revise',
          retryFingerprint: digest(String(stepCount + 3)),
          nextInput: `revision-${stepCount}`,
        }),
      },
    });

    expect(result.status).toBe('iteration_budget_exhausted');
    expect(result.completedStepCount).toBe(3);
    expect(runner.execute).toHaveBeenCalledTimes(3);
    expect(result.receipts.map(receipt => receipt.decisionStatus)).toEqual([
      'continue',
      'continue',
      'iteration_budget_exhausted',
    ]);
  });
});
