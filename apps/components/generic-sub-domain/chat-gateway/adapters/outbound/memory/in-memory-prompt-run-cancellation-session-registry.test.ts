import { describe, expect, it, vi } from 'vitest';
import type { RuntimeRouteSession } from '@collab/feature-agent-runtime/inbound';
import { InMemoryPromptRunCancellationSessionRegistry } from './in-memory-prompt-run-cancellation-session-registry.js';

function session(): RuntimeRouteSession {
  return Object.freeze({}) as RuntimeRouteSession;
}

describe('InMemoryPromptRunCancellationSessionRegistry', () => {
  it('aborts, deletes, and closes one registered session exactly once', () => {
    const close = vi.fn();
    const registry = new InMemoryPromptRunCancellationSessionRegistry({ close });
    const runtimeRouteSession = session();
    const registration = registry.register({
      orchestratorRunId: 'orch-1',
      runtimeRouteSession,
    });

    expect(registration.cancellationSignal.aborted).toBe(false);
    expect(registry.activeRecordCount()).toBe(1);

    registry.cancel('orch-1');
    registry.cancel('orch-1');
    registry.settle({ orchestratorRunId: 'orch-1', runtimeRouteSession });

    expect(registration.cancellationSignal.aborted).toBe(true);
    expect(close).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledWith(runtimeRouteSession);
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
      registry.register({ orchestratorRunId: 'orch-1', runtimeRouteSession });

      if (order === 'completion-first') {
        registry.settle({ orchestratorRunId: 'orch-1', runtimeRouteSession });
        registry.cancel('orch-1');
      } else {
        registry.cancel('orch-1');
        registry.settle({ orchestratorRunId: 'orch-1', runtimeRouteSession });
      }

      expect(close).toHaveBeenCalledTimes(1);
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
    const registration = registry.register({
      orchestratorRunId: 'orch-1',
      runtimeRouteSession,
    });

    expect(() => registry.cancel('orch-1')).toThrow('close failed');
    expect(registration.cancellationSignal.aborted).toBe(true);
    expect(registry.activeRecordCount()).toBe(0);
  });

  it('rejects a second active execution for the same orchestrator id', () => {
    const registry = new InMemoryPromptRunCancellationSessionRegistry({ close: vi.fn() });
    registry.register({ orchestratorRunId: 'orch-1', runtimeRouteSession: session() });

    expect(() =>
      registry.register({
        orchestratorRunId: 'orch-1',
        runtimeRouteSession: session(),
      }),
    ).toThrow('already has an active execution');
  });
});
