import { describe, expect, it, vi } from 'vitest';
import type { RuntimeRouteSession } from '@collab/feature-agent-runtime/inbound';
import type { PromptRunShadowModeAttemptCancellation } from '../../../application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import { InMemoryPromptRunCancellationSessionRegistry } from './in-memory-prompt-run-cancellation-session-registry.js';

function session(): RuntimeRouteSession {
  return Object.freeze({}) as RuntimeRouteSession;
}

function attemptCancellation(input?: {
  readonly cancelAttempt?: () => void;
  readonly releaseAttempt?: () => void;
}): PromptRunShadowModeAttemptCancellation {
  return Object.freeze({
    cancelAttempt: input?.cancelAttempt ?? vi.fn(),
    releaseAttempt: input?.releaseAttempt ?? vi.fn(),
  }) as unknown as PromptRunShadowModeAttemptCancellation;
}

describe('InMemoryPromptRunCancellationSessionRegistry', () => {
  it('aborts, deletes, and closes one registered session exactly once', () => {
    const close = vi.fn();
    const registry = new InMemoryPromptRunCancellationSessionRegistry({ close });
    const runtimeRouteSession = session();
    const cancelAttempt = vi.fn();
    const releaseAttempt = vi.fn();
    const registration = registry.register({
      orchestratorRunId: 'orch-1',
      runtimeRouteSession,
      attemptCancellation: attemptCancellation({ cancelAttempt, releaseAttempt }),
    });

    expect(registration.cancellationSignal.aborted).toBe(false);
    expect(registry.activeRecordCount()).toBe(1);

    registry.cancel('orch-1');
    registry.cancel('orch-1');
    registry.settle({ orchestratorRunId: 'orch-1', runtimeRouteSession });

    expect(registration.cancellationSignal.aborted).toBe(true);
    expect(close).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledWith(runtimeRouteSession);
    expect(cancelAttempt).toHaveBeenCalledTimes(1);
    expect(releaseAttempt).not.toHaveBeenCalled();
    expect(registry.activeRecordCount()).toBe(0);
  });

  it('releases the owned attempt only after completion closes its Runtime session', () => {
    const order: string[] = [];
    const registry = new InMemoryPromptRunCancellationSessionRegistry({
      close: vi.fn(() => order.push('close')),
    });
    const runtimeRouteSession = session();
    const registration = registry.register({
      orchestratorRunId: 'orch-1',
      runtimeRouteSession,
      attemptCancellation: attemptCancellation({
        cancelAttempt: vi.fn(() => order.push('cancel-attempt')),
        releaseAttempt: vi.fn(() => order.push('release-attempt')),
      }),
    });
    registration.cancellationSignal.addEventListener('abort', () => order.push('abort'));

    registry.settle({ orchestratorRunId: 'orch-1', runtimeRouteSession });

    expect(order).toEqual(['abort', 'close', 'release-attempt']);
    expect(registry.activeRecordCount()).toBe(0);
  });

  it('does not let a stale session settle a different active record', () => {
    const close = vi.fn();
    const registry = new InMemoryPromptRunCancellationSessionRegistry({ close });
    const activeSession = session();
    registry.register({ orchestratorRunId: 'orch-1', runtimeRouteSession: activeSession });

    registry.settle({ orchestratorRunId: 'orch-1', runtimeRouteSession: session() });

    expect(close).not.toHaveBeenCalled();
    expect(registry.activeRecordCount()).toBe(1);
    registry.settle({ orchestratorRunId: 'orch-1', runtimeRouteSession: activeSession });
    expect(close).toHaveBeenCalledTimes(1);
    expect(registry.activeRecordCount()).toBe(0);
  });

  it.each(['completion-first', 'cancel-first'] as const)(
    'keeps close exactly once in a %s settlement race',
    order => {
      const close = vi.fn();
      const registry = new InMemoryPromptRunCancellationSessionRegistry({ close });
      const runtimeRouteSession = session();
      const cancelAttempt = vi.fn();
      const releaseAttempt = vi.fn();
      registry.register({
        orchestratorRunId: 'orch-1',
        runtimeRouteSession,
        attemptCancellation: attemptCancellation({ cancelAttempt, releaseAttempt }),
      });

      if (order === 'completion-first') {
        registry.settle({ orchestratorRunId: 'orch-1', runtimeRouteSession });
        registry.cancel('orch-1');
      } else {
        registry.cancel('orch-1');
        registry.settle({ orchestratorRunId: 'orch-1', runtimeRouteSession });
      }

      expect(close).toHaveBeenCalledTimes(1);
      expect(cancelAttempt).toHaveBeenCalledTimes(order === 'cancel-first' ? 1 : 0);
      expect(releaseAttempt).toHaveBeenCalledTimes(order === 'completion-first' ? 1 : 0);
      expect(registry.activeRecordCount()).toBe(0);
    },
  );

  it('deletes the record even when close reports a cleanup failure', () => {
    const registry = new InMemoryPromptRunCancellationSessionRegistry({
      close: vi.fn(() => {
        throw new Error('close failed');
      }),
    });
    const runtimeRouteSession = session();
    const cancelAttempt = vi.fn();
    const registration = registry.register({
      orchestratorRunId: 'orch-1',
      runtimeRouteSession,
      attemptCancellation: attemptCancellation({ cancelAttempt }),
    });

    expect(() => registry.cancel('orch-1')).toThrow('close failed');
    expect(registration.cancellationSignal.aborted).toBe(true);
    expect(cancelAttempt).toHaveBeenCalledTimes(1);
    expect(registry.activeRecordCount()).toBe(0);
  });

  it.each(['release', 'cancel'] as const)(
    'swallows a private %s cleanup failure without changing Runtime close behavior',
    disposition => {
      const close = vi.fn();
      const registry = new InMemoryPromptRunCancellationSessionRegistry({ close });
      const runtimeRouteSession = session();
      registry.register({
        orchestratorRunId: 'orch-1',
        runtimeRouteSession,
        attemptCancellation: attemptCancellation({
          cancelAttempt: vi.fn(() => {
            throw new Error('cancel cleanup failed');
          }),
          releaseAttempt: vi.fn(() => {
            throw new Error('release cleanup failed');
          }),
        }),
      });

      expect(() => {
        if (disposition === 'release') {
          registry.settle({ orchestratorRunId: 'orch-1', runtimeRouteSession });
        } else {
          registry.cancel('orch-1');
        }
      }).not.toThrow();
      expect(close).toHaveBeenCalledTimes(1);
      expect(registry.activeRecordCount()).toBe(0);
    },
  );

  it('preserves the Runtime close failure when private cancellation cleanup also throws', () => {
    const registry = new InMemoryPromptRunCancellationSessionRegistry({
      close: vi.fn(() => {
        throw new Error('close failed');
      }),
    });
    const runtimeRouteSession = session();
    registry.register({
      orchestratorRunId: 'orch-1',
      runtimeRouteSession,
      attemptCancellation: attemptCancellation({
        cancelAttempt: vi.fn(() => {
          throw new Error('cancel cleanup failed');
        }),
      }),
    });

    expect(() => registry.cancel('orch-1')).toThrow('close failed');
    expect(registry.activeRecordCount()).toBe(0);
  });

  it('rejects a second active execution for the same orchestrator id', () => {
    const registry = new InMemoryPromptRunCancellationSessionRegistry({ close: vi.fn() });
    const firstCancelAttempt = vi.fn();
    const duplicateCancelAttempt = vi.fn();
    registry.register({
      orchestratorRunId: 'orch-1',
      runtimeRouteSession: session(),
      attemptCancellation: attemptCancellation({ cancelAttempt: firstCancelAttempt }),
    });

    expect(() =>
      registry.register({
        orchestratorRunId: 'orch-1',
        runtimeRouteSession: session(),
        attemptCancellation: attemptCancellation({ cancelAttempt: duplicateCancelAttempt }),
      }),
    ).toThrow('already has an active execution');

    registry.cancel('orch-1');

    expect(firstCancelAttempt).toHaveBeenCalledTimes(1);
    expect(duplicateCancelAttempt).not.toHaveBeenCalled();
  });
});
