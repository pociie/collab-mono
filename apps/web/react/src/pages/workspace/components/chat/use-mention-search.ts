import { useMemo } from 'react';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { useLocalFsStore } from './local-fs-store';
import type { LocalFsEntry } from './local-fs';
import type { ChatContextRefDto } from '@/lib/chat-client/chat-session-contract';

export type MentionItemKind =
  | 'mission-doc'
  | 'workspace-file'
  | 'workspace-directory'
  | 'recent-file'
  | 'chat-context'
  | 'git-diff'
  | 'connect-prompt';

export interface ChatContextMention {
  id: string;
  label: string;
  excerpt: string;
  content: string;
  sourceId?: string;
  summary?: string;
  searchText?: string;
  contextRef?: ChatContextRefDto;
}

export interface MentionItem {
  key: string;
  kind: MentionItemKind;
  label: string;
  subtitle: string;
  badge?: string;
  sourceId?: string;
  summary?: string;
  entry?: LocalFsEntry; // only present for workspace-file items (live handle for preview)
  relPath?: string; // present for workspace-file / recent-file (used to resolve attach path)
  context?: ChatContextMention;
}

export interface MentionGroup {
  label: string;
  items: MentionItem[];
}

function matches(query: string, ...fields: string[]): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  return fields.some(f => f.toLowerCase().includes(q));
}

function isBlockedPath(path: string): boolean {
  return /(^|\/)(?:\.git|node_modules|dist|build|coverage|\.next|\.turbo|\.cache|\.env(?:\..*)?|\.ssh|secrets?)(?:\/|$)|(?:^|\/)[^/]*(?:token|secret|credential|private[_-]?key)[^/]*$/i.test(
    path,
  );
}

function isBlockedContext(context: ChatContextMention): boolean {
  const text = `${context.label}\n${context.excerpt}\n${context.content}`;
  return /(?:api[_-]?key|secret|access[_-]?token|refresh[_-]?token|private[_-]?key|-----BEGIN [A-Z ]*PRIVATE KEY-----|password\s*[=:])/i.test(
    text,
  );
}

export function useMentionSearch(
  query: string | null,
  chatContexts: readonly ChatContextMention[] = [],
  sessionMentions: readonly ChatContextMention[] = [],
) {
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);
  const missionsById = useProjectWorkspaceStore(s => s.missionsById);
  const documentsById = useProjectWorkspaceStore(s => s.documentsById);
  const rootHandle = useLocalFsStore(s => s.rootHandle);
  const index = useLocalFsStore(s => s.index);
  const indexing = useLocalFsStore(s => s.indexing);
  const recentFiles = useLocalFsStore(s => s.recentFiles);

  return useMemo(() => {
    const q = (query ?? '').trim();
    const groups: MentionGroup[] = [];

    // @document / @mission — 파일/디렉터리와 동일한 멘션·필터 재사용.
    // 선택 시 mission_doc contextRef를 만들어 첨부한다(서버 hydration 없이 title+메타).
    const currentDocId = selectedMissionId ? missionsById[selectedMissionId]?.fromDocId : undefined;
    const docRank = (id: string) => (id === currentDocId ? 0 : 1);
    const documentItems = Object.values(documentsById)
      .filter(doc => matches(q, doc.title, doc.workAreaId ?? ''))
      .sort((a, b) => docRank(a.id) - docRank(b.id) || a.title.localeCompare(b.title))
      .slice(0, 6)
      .map((doc): MentionItem => {
        const sourceLabel =
          doc.source === 'obsidian'
            ? 'Obsidian'
            : doc.source === 'notion'
              ? 'Notion'
              : (doc.source ?? '문서');
        const metaParts = [
          sourceLabel,
          doc.dueDate ? `~${doc.dueDate}` : '',
          doc.candidateCount ? `미션 후보 ${doc.candidateCount}` : '',
        ].filter(Boolean);
        const excerpt = metaParts.join(' · ');
        return {
          key: `doc-${doc.id}`,
          kind: 'mission-doc',
          label: doc.title,
          subtitle: excerpt || sourceLabel,
          badge: 'DOC',
          context: {
            id: `doc-${doc.id}`,
            label: doc.title,
            excerpt,
            content: `문서: ${doc.title}\n${excerpt}`,
            contextRef: { kind: 'mission_doc', id: doc.id, label: doc.title, excerpt },
          },
        };
      });
    if (documentItems.length > 0) {
      groups.push({ label: '미션 문서', items: documentItems });
    }

    const contextMatches = chatContexts
      .filter(context => !isBlockedContext(context))
      .filter(context =>
        matches(
          q,
          context.label,
          context.excerpt,
          context.summary ?? '',
          context.sourceId ?? '',
          context.searchText ?? '',
        ),
      )
      .slice(0, 5)
      .map(
        (context): MentionItem => ({
          key: `chat-${context.id}`,
          kind: 'chat-context',
          label: context.label,
          subtitle: context.excerpt,
          badge: context.sourceId ? `#${context.sourceId.slice(-6)}` : 'CHAT',
          sourceId: context.sourceId,
          summary: context.summary,
          context,
        }),
      );
    if (contextMatches.length > 0) {
      groups.push({ label: '대화 컨텍스트', items: contextMatches });
    }

    // @session — 서버 세션 저장소(FTS)에서 검색된 과거 이력. 인메모리 대화 컨텍스트와
    // 중복되는 run은 제외한다. FTS가 이미 query로 매칭했으므로 여기서 재필터하지 않는다.
    const shownContextSourceIds = new Set(
      contextMatches.map(item => item.sourceId).filter(Boolean),
    );
    const sessionItems = sessionMentions
      .filter(context => !isBlockedContext(context))
      .filter(context => !context.sourceId || !shownContextSourceIds.has(context.sourceId))
      .slice(0, 6)
      .map(
        (context): MentionItem => ({
          key: `session-${context.id}`,
          kind: 'chat-context',
          label: context.label,
          subtitle: context.excerpt,
          badge: 'SESSION',
          sourceId: context.sourceId,
          summary: context.summary,
          context,
        }),
      );
    if (sessionItems.length > 0) {
      groups.push({ label: '세션 검색', items: sessionItems });
    }

    if (!rootHandle) {
      groups.push({
        label: '워크스페이스 파일',
        items: [
          {
            key: 'connect',
            kind: 'connect-prompt',
            label: '워크스페이스 폴더가 연결되지 않았습니다',
            subtitle: '클릭해서 로컬 폴더 연결하기',
          },
        ],
      });
    } else {
      if (matches(q, 'diff', 'git diff', '변경', '워크스페이스 변경')) {
        groups.push({
          label: '변경 컨텍스트',
          items: [
            {
              key: 'git-diff-workspace',
              kind: 'git-diff',
              label: '워크스페이스 변경',
              subtitle: '현재 git diff와 변경 파일을 컨텍스트로 첨부',
              badge: 'DIFF',
              context: {
                id: 'git-diff-workspace',
                label: '워크스페이스 변경',
                excerpt: '현재 git diff와 변경 파일',
                content: '현재 워크스페이스의 git diff를 서버에서 수집합니다.',
                contextRef: {
                  kind: 'git_diff',
                  id: 'workspace-diff',
                  label: '워크스페이스 변경',
                  excerpt: '현재 git diff와 변경 파일',
                },
              },
            },
          ],
        });
      }
      const workspaceItems = index
        .filter(e => !isBlockedPath(e.relPath))
        .filter(e => matches(q, e.name, e.relPath))
        .slice(0, 10)
        .map(
          (e): MentionItem => ({
            key: `ws-${e.relPath}`,
            kind: e.kind === 'directory' ? 'workspace-directory' : 'workspace-file',
            label: e.name,
            subtitle: `/${e.relPath}`,
            badge: e.kind === 'directory' ? 'DIR' : e.ext?.toUpperCase(),
            entry: e,
            relPath: e.relPath,
          }),
        );
      groups.push({
        label: indexing ? '워크스페이스 파일 (인덱싱 중…)' : '워크스페이스 파일',
        items: workspaceItems,
      });
    }

    const shownRelPaths = new Set(groups.flatMap(g => g.items.map(i => i.relPath)).filter(Boolean));
    const recentMatches = recentFiles
      .filter(r => !isBlockedPath(r.relPath))
      .filter(r => !shownRelPaths.has(r.relPath) && matches(q, r.name, r.relPath))
      .slice(0, 4)
      .map(
        (r): MentionItem => ({
          key: `recent-${r.relPath}`,
          kind: 'recent-file',
          label: r.name,
          subtitle: `/${r.relPath}`,
          relPath: r.relPath,
        }),
      );
    if (recentMatches.length > 0) groups.push({ label: '최근 참조 파일', items: recentMatches });

    const flatItems = groups.flatMap(g => g.items);
    return { groups, flatItems };
  }, [
    query,
    chatContexts,
    sessionMentions,
    selectedMissionId,
    missionsById,
    documentsById,
    rootHandle,
    index,
    indexing,
    recentFiles,
  ]);
}
