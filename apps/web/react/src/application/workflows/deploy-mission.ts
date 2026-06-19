/**
 * deployMissionWorkflow — 미션 배포 워크플로
 *
 * 배포 버튼 클릭 시 실행된다:
 *   1. Report 서비스에 Initialize + CaptureOutline (HTTP POST /report/deploy)
 *   2. 원문 문서 스냅샷을 함께 전송 (문서 추적용)
 *   3. 반환된 reportId를 store에 저장 → 미리보기 패널이 열린다
 */

import { defineMutation } from '../mutations/application-mutation.js';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore.js';

const REPORT_SERVICE_URL = '/report-api' as const;

export interface DeployMissionSectionInput {
  id: string;
  goalId?: string;
  title: string;
  summary: string;
  order: number;
}

export interface DeployMissionInput {
  missionId: string;
  missionTitle: string;
  sections: DeployMissionSectionInput[];
  userId: string;
  sourceDocumentId?: string;
}

export interface DeployMissionOutput {
  reportId:  string;
  missionId: string;
  revision:  number;
}

function generateReportId(missionId: string): string {
  return `report-${missionId}-${Date.now()}`;
}

export const deployMissionWorkflow = defineMutation<DeployMissionInput, DeployMissionOutput>({
  async execute({ missionId, missionTitle, sections, userId, sourceDocumentId }) {
    const store = useProjectWorkspaceStore.getState();

    const reportId = generateReportId(missionId);

    const activeDocId   = sourceDocumentId ?? store.activeDocumentId;
    const documentsById = store.documentsById;
    const activeDoc     = activeDocId ? documentsById[activeDocId] : undefined;

    const body = {
      reportId,
      missionId,
      title:    missionTitle,
      userId,
      sections: sections.map((section, idx) => ({
        id:      `${reportId}:${section.id}`,
        goalId:  section.goalId ?? section.id,
        title:   section.title,
        summary: section.summary,
        order:   section.order ?? idx,
      })),
      documentSnapshot: activeDoc
        ? {
            documentId:         activeDoc.id,
            documentTitle:      activeDoc.title,
            source:             activeDoc.source ?? 'workspace',
            blocks:             [],
            candidateAnchorIds: activeDoc.candidateAnchorIds ?? [],
          }
        : undefined,
    };

    const res = await fetch(`${REPORT_SERVICE_URL}/report/deploy`, {
      method:  'POST',
      headers: { 'content-type': 'application/json' },
      body:    JSON.stringify(body),
      cache:   'no-store',
    });

    if (!res.ok) {
      throw new Error(`deployMission failed: ${res.status}`);
    }

    return res.json() as Promise<DeployMissionOutput>;
  },

  afterCommit: [],
});
