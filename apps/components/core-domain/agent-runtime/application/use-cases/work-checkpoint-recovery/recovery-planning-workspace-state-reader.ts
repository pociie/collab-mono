import type { RecoveryPlanningArtifactReader } from '../../ports/outbound/recovery-planning-artifact-reader.js';
import type { RecoveryPlanningSessionStateReader } from '../../ports/outbound/recovery-planning-session-state-reader.js';
import type { RecoveryPlanningSourceStateReader } from '../../ports/outbound/recovery-planning-source-state-reader.js';
import type {
  InspectWorkspaceRecoveryStateInput,
  WorkspaceRecoveryStateReader,
} from '../../ports/outbound/workspace-recovery-state-reader.js';
import type { WorkspaceRecoveryStateSnapshot } from '../../../domain/work-history/index.js';

export class RecoveryPlanningWorkspaceStateReader implements WorkspaceRecoveryStateReader {
  constructor(
    private readonly sessions: RecoveryPlanningSessionStateReader,
    private readonly source: RecoveryPlanningSourceStateReader,
    private readonly artifacts: RecoveryPlanningArtifactReader,
  ) {}

  async inspectRecoveryState(
    input: InspectWorkspaceRecoveryStateInput,
  ): Promise<WorkspaceRecoveryStateSnapshot> {
    const [session, source, checkpointArtifacts] = await Promise.all([
      this.sessions.inspectSessionState(input.sessionRef),
      this.source.inspectSourceState(input),
      this.artifacts.inspectCheckpointArtifacts(input.checkpoint),
    ]);
    if (session.sessionRef !== input.sessionRef) {
      throw new Error('Recovery session reader returned a different session');
    }

    const artifactsByResource = new Map(
      checkpointArtifacts.map(artifact => [artifact.resourceRef, artifact] as const),
    );
    const resourceDrift = source.resourceDrift.map(drift => {
      const artifact = artifactsByResource.get(drift.resourceRef);
      return artifact
        ? {
            ...drift,
            checkpointArtifactRef: artifact.artifactRef,
            checkpointArtifactState: artifact.state,
            contentKind: drift.contentKind ?? artifact.contentKind,
          }
        : { ...drift };
    });

    return {
      ...session,
      sourceRevisionRef: source.sourceRevisionRef,
      sourceInspectionState: source.inspectionState,
      sourceInspectionFailure: source.inspectionFailure,
      resourceDrift,
      checkpointArtifacts,
      externalEffects: session.externalEffects.map(effect => ({ ...effect })),
    };
  }
}
