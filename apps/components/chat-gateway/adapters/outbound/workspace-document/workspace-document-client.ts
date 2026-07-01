// Workspace 서비스 HTTP 클라이언트 — @document 첨부 시 문서 body 요약을 조회한다.
// team-settings-client와 동일 패턴: 직접 HTTP fetch + DTO 로컬 미러링(cross-app 의존 회피).
import { Injectable } from '@nestjs/common';
import { createDaprServiceInvocationUrl } from '@collab/app-infra/dapr/invocation';
import type {
  DocumentBodySummary,
  WorkspaceDocumentReader,
} from '../../../application/ports/outbound/chat-prompt-ports.js';

// dashboard-overview의 activeDocument 일부만 미러링한다.
interface DashboardOverviewActiveDocumentDto {
  id: string;
  title: string;
  workAreaLabel?: string;
  candidateCount?: number;
  lines?: string[];
}

interface DashboardOverviewDto {
  activeDocument?: DashboardOverviewActiveDocumentDto;
}

const WORKSPACE_SERVICE_URL = createDaprServiceInvocationUrl({
  appId: process.env['WORKSPACE_APP_ID'] ?? 'workspace-api',
});
const WORKSPACE_TIMEOUT_MS = 8_000;
const MAX_BODY_CHARS = 8_000;

// docId 문서의 body 요약을 조회한다. 조회 실패/타임아웃/문서 불일치 시 null(첨부는 메타만 유지).
export async function fetchDocumentBody(
  teamId: string,
  docId: string,
): Promise<DocumentBodySummary | null> {
  if (!teamId?.trim() || !docId?.trim()) return null;

  let res: Response;
  try {
    res = await fetch(
      `${WORKSPACE_SERVICE_URL}/workspace/dashboard-overview?teamId=${encodeURIComponent(teamId)}&activeDocId=${encodeURIComponent(docId)}`,
      { signal: AbortSignal.timeout(WORKSPACE_TIMEOUT_MS) },
    );
  } catch {
    return null;
  }
  if (!res.ok) return null;

  const overview = (await res.json().catch(() => null)) as DashboardOverviewDto | null;
  const doc = overview?.activeDocument;
  // 요청한 문서가 활성 문서로 돌아오지 않으면 오탐을 막기 위해 사용하지 않는다.
  if (!doc || doc.id !== docId) return null;

  const lines = (doc.lines ?? []).filter(line => typeof line === 'string' && line.trim());
  const header = [
    doc.workAreaLabel ? `워크 영역: ${doc.workAreaLabel}` : '',
    doc.candidateCount ? `미션 후보 ${doc.candidateCount}개` : '',
  ].filter(Boolean).join(' · ');
  const bodyRaw = [header, ...lines.map(line => `- ${line}`)].filter(Boolean).join('\n');

  return {
    title: doc.title,
    body: bodyRaw.slice(0, MAX_BODY_CHARS),
    truncated: bodyRaw.length > MAX_BODY_CHARS,
  };
}

@Injectable()
export class WorkspaceDocumentClient implements WorkspaceDocumentReader {
  readDocumentBody(teamId: string, documentId: string): Promise<DocumentBodySummary | null> {
    return fetchDocumentBody(teamId, documentId);
  }
}
