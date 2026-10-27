import type { WorkspaceGoalArtifactSnapshotDto } from '@collab/app-board';
import type { SubAgentRunDto } from '@/lib/chat-client/chat-session-contract';

export interface MissionGoalRunResultProjection {
  readonly missionId?: string;
  readonly goalId: string;
  readonly artifacts: readonly WorkspaceGoalArtifactSnapshotDto[];
}

const ARTIFACT_KINDS = new Set<WorkspaceGoalArtifactSnapshotDto['kind']>([
  'document',
  'image',
  'code',
  'link',
  'diff',
  'test_case',
  'text',
]);

export function projectMissionGoalRunResult(
  run: SubAgentRunDto,
): MissionGoalRunResultProjection | undefined {
  if (run.status !== 'completed') return undefined;
  const outputData = record(run.output?.data);
  const result = record(outputData?.missionGoalResult);
  if (
    result?.schema !== 'collab.mission-goal-result.v1' ||
    result.outcome !== 'completed' ||
    typeof result.goalId !== 'string' ||
    !result.goalId.trim() ||
    !Array.isArray(result.evidence) ||
    !Array.isArray(result.artifacts)
  ) {
    return undefined;
  }
  const evidence = result.evidence
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map(item => item.trim())
    .slice(0, 20);
  if (evidence.length === 0) return undefined;
  const artifacts = result.artifacts.flatMap((artifact, index) =>
    projectArtifact(artifact, run, evidence, index),
  );
  if (artifacts.length === 0) return undefined;
  return {
    ...(typeof result.missionId === 'string' && result.missionId.trim()
      ? { missionId: result.missionId.trim() }
      : {}),
    goalId: result.goalId.trim(),
    artifacts,
  };
}

function projectArtifact(
  value: unknown,
  run: SubAgentRunDto,
  evidence: readonly string[],
  index: number,
): WorkspaceGoalArtifactSnapshotDto[] {
  const artifact = record(value);
  if (!artifact) return [];
  const kind = artifact.kind;
  const label = artifact.label;
  if (
    typeof kind !== 'string' ||
    !ARTIFACT_KINDS.has(kind as WorkspaceGoalArtifactSnapshotDto['kind']) ||
    typeof label !== 'string' ||
    !label.trim()
  ) {
    return [];
  }
  const preview = text(artifact.preview, 500);
  const content = text(artifact.content, 100_000);
  const ref = text(artifact.ref, 2_000);
  return [
    {
      id: text(artifact.id, 256) ?? `mission-goal-artifact:${run.id}:${index + 1}`,
      kind: kind as WorkspaceGoalArtifactSnapshotDto['kind'],
      label: label.trim().slice(0, 256),
      ...(preview ? { preview } : {}),
      ...(content ? { content } : {}),
      ...(ref ? { ref } : {}),
      source: 'mission_goal_agent',
      runId: run.id,
      evidence: [...evidence],
      createdAt: run.completedAt ?? run.createdAt,
    },
  ];
}

function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function text(value: unknown, maximumLength: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maximumLength) : undefined;
}
