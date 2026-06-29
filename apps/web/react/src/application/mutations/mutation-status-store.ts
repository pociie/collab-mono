import { create } from 'zustand';
import { toAppError, type AppError } from '@/application/errors/app-error.js';

export type MutationFailurePhase = 'execute' | 'afterCommit' | 'onError';

export interface MutationFailureRecord {
  id: string;
  phase: MutationFailurePhase;
  message: string;
  error: AppError;
  occurredAt: string;
}

interface MutationStatusStore {
  failures: MutationFailureRecord[];
  lastFailure?: MutationFailureRecord;
  recordFailure(phase: MutationFailurePhase, error: unknown): MutationFailureRecord;
  clearFailures(): void;
}

export const useMutationStatusStore = create<MutationStatusStore>()((set) => ({
  failures: [],
  lastFailure: undefined,

  recordFailure(phase, error) {
    const appError = toAppError(error);
    const failure: MutationFailureRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      phase,
      message: appError.message,
      error: appError,
      occurredAt: new Date().toISOString(),
    };

    set(state => ({
      failures: [...state.failures.slice(-19), failure],
      lastFailure: failure,
    }));

    return failure;
  },

  clearFailures() {
    set({ failures: [], lastFailure: undefined });
  },
}));
