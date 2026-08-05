// Workspace 서비스 HTTP 클라이언트 — @document 첨부 시 문서 body 요약을 조회한다.
// team-settings-client와 동일 패턴: 직접 HTTP fetch + 응답 로컬 미러링(cross-app 의존 회피).
import { Injectable } from '@nestjs/common';
import type { WorkspaceDocumentReader } from '../../../application/ports/outbound/workspace/workspace-document-reader.js';
import type { PromptRunMissionDocumentBodySummary } from '../../../domain/prompt-run/index.js';
import {
  protectedServiceHeaders,
  type ChatGatewayServiceAuthority,
} from '../security/protected-service-request.js';

// dashboard-overview의 activeDocument 일부만 미러링한다.
interface DashboardOverviewActiveDocumentResponse {
  id: string;
  title: string;
  workAreaLabel?: string;
  candidateCount?: number;
  lines?: string[];
}

interface DashboardOverviewResponse {
  activeDocument?: DashboardOverviewActiveDocumentResponse;
}

const WORKSPACE_TIMEOUT_MS = 8_000;
const MAX_BODY_CHARS = 8_000;

// docId 문서의 body 요약을 조회한다. 조회 실패/타임아웃/문서 불일치 시 null(첨부는 메타만 유지).
export async function fetchDocumentBody(
  teamId: string,
  docId: string,
  dependencies?: {
    readonly serviceUrl: string;
    readonly authority: ChatGatewayServiceAuthority;
    readonly fetcher?: typeof fetch;
  },
): Promise<PromptRunMissionDocumentBodySummary | null> {
  if (!teamId?.trim() || !docId?.trim()) return null;
  if (!dependencies) throw new Error('internal.unavailable');
  const headers = protectedServiceHeaders({
    authority: dependencies.authority,
    audience: 'board',
    teamId,
  });

  let res: Response;
  try {
    res = await (dependencies.fetcher ?? fetch)(
      `${dependencies.serviceUrl}/workspace/dashboard-overview?teamId=${encodeURIComponent(teamId)}&activeDocId=${encodeURIComponent(docId)}`,
      {
        cache: 'no-store',
        headers,
        signal: AbortSignal.timeout(WORKSPACE_TIMEOUT_MS),
      },
    );
  } catch {
    return null;
  }
  if (!res.ok) return null;

  const overview = (await res.json().catch(() => null)) as DashboardOverviewResponse | null;
  const doc = overview?.activeDocument;
  // 요청한 문서가 활성 문서로 돌아오지 않으면 오탐을 막기 위해 사용하지 않는다.
  if (!doc || doc.id !== docId) return null;

  const lines = (doc.lines ?? []).filter(line => typeof line === 'string' && line.trim());
  const header = [
    doc.workAreaLabel ? `워크 영역: ${doc.workAreaLabel}` : '',
    doc.candidateCount ? `미션 후보 ${doc.candidateCount}개` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const bodyRaw = [header, ...lines.map(line => `- ${line}`)].filter(Boolean).join('\n');

  return {
    title: doc.title,
    body: bodyRaw.slice(0, MAX_BODY_CHARS),
    truncated: bodyRaw.length > MAX_BODY_CHARS,
  };
}

@Injectable()
export class WorkspaceDocumentClient implements WorkspaceDocumentReader {
  constructor(
    private readonly serviceUrl: string,
    private readonly authority: ChatGatewayServiceAuthority,
  ) {}

  readDocumentBody(
    teamId: string,
    documentId: string,
  ): Promise<PromptRunMissionDocumentBodySummary | null> {
    return fetchDocumentBody(teamId, documentId, {
      serviceUrl: this.serviceUrl,
      authority: this.authority,
    });
  }
}
