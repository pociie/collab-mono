import { defineMutation } from '../mutations/application-mutation.js';
import { synchronize } from '../mutations/effects/synchronize.js';
import { refresh } from '../mutations/effects/refresh.js';
import {
  projectWorkspaceResource,
  type ProjectWorkspaceScope,
} from '../resources/project-workspace-resource.js';
import { httpJson } from '@/application/http/http-client.js';

export interface ConfirmDeployGoal {
  id: string;
  title: string;
  category: string;
  agentKind: string | null;
  status?: string;
  progress?: number;
}

export interface ConfirmDeployInput {
  missionId: string;
  reportId: string;
  title: string;
  confirmedAt: string;
  sourceDocumentId?: string;
  sourceDocumentTitle?: string;
  teamName: string;
  assigneeId?: string;
  collaboratorIds: string[];
  reviewerIds: string[];
  goals: ConfirmDeployGoal[];
  scope: ProjectWorkspaceScope;
}

export interface ConfirmDeployOutput {
  ok: boolean;
  confirmedAt: string;
}

export const confirmDeployMissionWorkflow = defineMutation<ConfirmDeployInput, ConfirmDeployOutput>(
  {
    async execute({
      missionId,
      reportId,
      title,
      confirmedAt,
      sourceDocumentId,
      sourceDocumentTitle,
      teamName,
      assigneeId,
      collaboratorIds,
      reviewerIds,
      goals,
    }) {
      const body = {
        missionId,
        reportId,
        title,
        confirmedAt,
        metadata: {
          document: sourceDocumentId
            ? { id: sourceDocumentId, title: sourceDocumentTitle ?? '' }
            : undefined,
          mission: {
            id: missionId,
            title,
            teamName,
            assigneeId,
            collaboratorIds,
            reviewerIds,
          },
          goals,
        },
      };

      return httpJson<ConfirmDeployOutput>('/workspace-admin/mission/confirm-deploy', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
        errorMessage: '배포 확정에 실패했습니다.',
      });
    },

    afterCommit: [
      synchronize('workspace', () => ({})),
      refresh(projectWorkspaceResource, ({ input }) => input.scope),
    ],
  },
);
