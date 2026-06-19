import { useMemo } from 'react';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useLocalFsStore } from './local-fs-store';
import type { LocalFsEntry } from './local-fs';
import type { ChatContextRefDto } from '@/lib/chat-client/chat-session-contract';

export type MentionItemKind =
  | 'mission-doc'
  | 'workspace-file'
  | 'workspace-directory'
  | 'recent-file'
  | 'chat-context'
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
  key:      string;
  kind:     MentionItemKind;
  label:    string;
  subtitle: string;
  badge?:   string;
  sourceId?: string;
  summary?: string;
  entry?:   LocalFsEntry; // only present for workspace-file items (live handle for preview)
  relPath?: string;       // present for workspace-file / recent-file (used to resolve attach path)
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
  return /(^|\/)(?:\.git|node_modules|dist|build|coverage|\.next|\.turbo|\.cache|\.env(?:\..*)?|\.ssh|secrets?)(?:\/|$)|(?:^|\/)[^/]*(?:token|secret|credential|private[_-]?key)[^/]*$/i.test(path);
}

function isBlockedContext(context: ChatContextMention): boolean {
  const text = `${context.label}\n${context.excerpt}\n${context.content}`;
  return /(?:api[_-]?key|secret|access[_-]?token|refresh[_-]?token|private[_-]?key|-----BEGIN [A-Z ]*PRIVATE KEY-----|password\s*[=:])/i.test(text);
}

export function useMentionSearch(
  query: string | null,
  chatContexts: readonly ChatContextMention[] = [],
) {
  const selectedMissionId = useProjectWorkspaceStore(s => s.selectedMissionId);
  const missionsById  = useProjectWorkspaceStore(s => s.missionsById);
  const documentsById = useProjectWorkspaceStore(s => s.documentsById);
  const rootHandle  = useLocalFsStore(s => s.rootHandle);
  const index       = useLocalFsStore(s => s.index);
  const indexing    = useLocalFsStore(s => s.indexing);
  const recentFiles = useLocalFsStore(s => s.recentFiles);

  return useMemo(() => {
    const q = (query ?? '').trim();
    const groups: MentionGroup[] = [];

    if (selectedMissionId) {
      const mission = missionsById[selectedMissionId];
      const doc = mission?.fromDocId ? documentsById[mission.fromDocId] : undefined;
      if (doc && matches(q, doc.title)) {
        groups.push({
          label: '현재 미션 문서',
          items: [{
            key: `doc-${doc.id}`,
            kind: 'mission-doc',
            label: doc.title,
            subtitle: doc.source === 'obsidian' ? 'Obsidian' : 'Notion',
          }],
        });
      }
    }

    const contextMatches = chatContexts
      .filter(context => !isBlockedContext(context))
      .filter(context => matches(
        q,
        context.label,
        context.excerpt,
        context.summary ?? '',
        context.sourceId ?? '',
        context.searchText ?? '',
      ))
      .slice(0, 5)
      .map((context): MentionItem => ({
        key: `chat-${context.id}`,
        kind: 'chat-context',
        label: context.label,
        subtitle: context.excerpt,
        badge: context.sourceId ? `#${context.sourceId.slice(-6)}` : 'CHAT',
        sourceId: context.sourceId,
        summary: context.summary,
        context,
      }));
    if (contextMatches.length > 0) {
      groups.push({ label: '대화 컨텍스트', items: contextMatches });
    }

    if (!rootHandle) {
      groups.push({
        label: '워크스페이스 파일',
        items: [{
          key: 'connect',
          kind: 'connect-prompt',
          label: '워크스페이스 폴더가 연결되지 않았습니다',
          subtitle: '클릭해서 로컬 폴더 연결하기',
        }],
      });
    } else {
      const workspaceItems = index
        .filter(e => !isBlockedPath(e.relPath))
        .filter(e => matches(q, e.name, e.relPath))
        .slice(0, 10)
        .map((e): MentionItem => ({
          key: `ws-${e.relPath}`,
          kind: e.kind === 'directory' ? 'workspace-directory' : 'workspace-file',
          label: e.name,
          subtitle: `/${e.relPath}`,
          badge: e.kind === 'directory' ? 'DIR' : e.ext?.toUpperCase(),
          entry: e,
          relPath: e.relPath,
        }));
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
      .map((r): MentionItem => ({
        key: `recent-${r.relPath}`,
        kind: 'recent-file',
        label: r.name,
        subtitle: `/${r.relPath}`,
        relPath: r.relPath,
      }));
    if (recentMatches.length > 0) groups.push({ label: '최근 참조 파일', items: recentMatches });

    const flatItems = groups.flatMap(g => g.items);
    return { groups, flatItems };
  }, [query, chatContexts, selectedMissionId, missionsById, documentsById, rootHandle, index, indexing, recentFiles]);
}
