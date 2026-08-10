import type {
  SessionHandoffExternalLifecycleEvidencePort,
  SessionHandoffExternalLifecycleObservation,
} from '../../../application/ports/outbound/session-handoff-runtime-ports.js';

export interface OrcaSessionHandoffTaskEvidence {
  readonly taskId: string;
  readonly status: string;
  readonly dispatchId?: string;
  readonly evidenceRef: string;
}

export interface OrcaSessionHandoffLifecycleSnapshot {
  readonly tasks: readonly OrcaSessionHandoffTaskEvidence[];
  readonly observedAt: string;
}

export interface OrcaSessionHandoffLifecycleSource {
  inspect(input: {
    readonly externalRefs: readonly string[];
    readonly targetSessionRef: string;
  }): Promise<OrcaSessionHandoffLifecycleSnapshot>;
}

/**
 * Anti-corruption adapter: Orca lifecycle is preserved as evidence only. A
 * source failure is an unavailable observation and never replaces ledger facts.
 */
export class OrcaSessionHandoffEvidenceAdapter implements SessionHandoffExternalLifecycleEvidencePort {
  constructor(private readonly source: OrcaSessionHandoffLifecycleSource) {}

  async observe(input: Parameters<SessionHandoffExternalLifecycleEvidencePort['observe']>[0]) {
    const externalRefs = input.handoff.capsule.externalControlPlaneRefs
      .filter(ref => ref.system.toLowerCase() === 'orca')
      .map(ref => ref.ref);
    if (externalRefs.length === 0) {
      return this.unavailable('orca_refs_absent', []);
    }
    try {
      const snapshot = await this.source.inspect({
        externalRefs,
        targetSessionRef: input.target.sessionRef,
      });
      if (!Number.isFinite(Date.parse(snapshot.observedAt))) {
        return this.unavailable('orca_observed_at_invalid', []);
      }
      const taskRefs = snapshot.tasks.map(task => task.taskId.trim());
      const evidenceRefs = snapshot.tasks.map(task => task.evidenceRef.trim());
      if (
        taskRefs.some(ref => !ref) ||
        evidenceRefs.some(ref => !ref) ||
        new Set(taskRefs).size !== taskRefs.length ||
        new Set(evidenceRefs).size !== evidenceRefs.length
      ) {
        return this.unavailable('orca_evidence_invalid', []);
      }
      return {
        status: 'observed',
        system: 'orca',
        lifecycleFacts: snapshot.tasks.map(task => ({
          factRef: task.taskId.trim(),
          state: task.status.trim() || 'unknown',
        })),
        evidenceRefs,
        authorityEffect: 'none',
      } as const;
    } catch (error) {
      return this.unavailable(
        error instanceof Error ? error.message : 'orca_lifecycle_observation_failed',
        [],
      );
    }
  }

  private unavailable(
    reason: string,
    evidenceRefs: readonly string[],
  ): SessionHandoffExternalLifecycleObservation {
    return {
      status: 'unavailable',
      system: 'orca',
      reason,
      evidenceRefs: [...evidenceRefs],
      authorityEffect: 'none',
    };
  }
}
