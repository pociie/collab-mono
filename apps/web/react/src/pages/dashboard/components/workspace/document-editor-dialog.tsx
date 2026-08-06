import { useEffect, useMemo, useState } from 'react';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor.js';
import { useChatSession } from '@/lib/chat-client/use-chat-session.js';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore.js';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority.js';
import { useWorkspaceDocumentUiStore } from '@/stores/workspace-document-ui-store';
import { createDocumentWorkflow } from '@/application/workflows/create-document.js';
import styles from '@/pages/dashboard/dashboard.module.css';

interface DocumentEditorDialogProps {
  open: boolean;
  onClose: () => void;
}

type PreviewBlock =
  | { kind: 'heading'; depth: 1 | 2 | 3; text: string }
  | { kind: 'bullet'; text: string }
  | { kind: 'quote'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'paragraph'; text: string };

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function cleanGeneratedMarkdown(value: string): string {
  const trimmed = value.trim();
  const match = trimmed.match(/^```(?:markdown|md)?\s*([\s\S]*?)```$/i);
  return (match?.[1] ?? trimmed).trim();
}

function parsePreview(markdown: string): PreviewBlock[] {
  const blocks: PreviewBlock[] = [];
  const lines = markdown.split('\n');
  let code: string[] | null = null;
  let paragraph: string[] = [];

  function flushParagraph() {
    if (paragraph.length === 0) return;
    blocks.push({ kind: 'paragraph', text: paragraph.join(' ') });
    paragraph = [];
  }

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (code) {
        blocks.push({ kind: 'code', text: code.join('\n') });
        code = null;
      } else {
        flushParagraph();
        code = [];
      }
      continue;
    }
    if (code) {
      code.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      continue;
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      blocks.push({
        kind: 'heading',
        depth: heading[1].length as 1 | 2 | 3,
        text: heading[2],
      });
      continue;
    }

    const bullet = trimmed.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      flushParagraph();
      blocks.push({ kind: 'bullet', text: bullet[1] });
      continue;
    }

    const quote = trimmed.match(/^>\s?(.+)$/);
    if (quote) {
      flushParagraph();
      blocks.push({ kind: 'quote', text: quote[1] });
      continue;
    }

    paragraph.push(trimmed);
  }

  flushParagraph();
  if (code) blocks.push({ kind: 'code', text: code.join('\n') });
  return blocks;
}

function MarkdownPreview({ markdown }: { markdown: string }) {
  const blocks = useMemo(() => parsePreview(markdown), [markdown]);
  if (blocks.length === 0) {
    return (
      <div className={styles.docEditorPreviewEmpty}>Markdown을 작성하면 미리보기가 표시됩니다.</div>
    );
  }

  return (
    <div className={styles.docEditorPreviewDoc}>
      {blocks.map((block, index) => {
        if (block.kind === 'heading') {
          const Heading = block.depth === 1 ? 'h1' : block.depth === 2 ? 'h2' : 'h3';
          return <Heading key={index}>{block.text}</Heading>;
        }
        if (block.kind === 'bullet') {
          return (
            <div key={index} className={styles.docEditorPreviewBullet}>
              <span>•</span>
              <p>{block.text}</p>
            </div>
          );
        }
        if (block.kind === 'quote') {
          return <blockquote key={index}>{block.text}</blockquote>;
        }
        if (block.kind === 'code') {
          return <pre key={index}>{block.text}</pre>;
        }
        return <p key={index}>{block.text}</p>;
      })}
    </div>
  );
}

export function DocumentEditorDialog({ open, onClose }: DocumentEditorDialogProps) {
  const executor = useMutationExecutor();
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const authority = useTeamSessionAuthority(activeTeamId || undefined);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);
  const projectsById = useProjectWorkspaceStore(s => s.projectsById);
  const workAreasById = useProjectWorkspaceStore(s => s.workAreasById);
  const assignedWorkAreaIds = useProjectWorkspaceStore(s => s.assignedWorkAreaIds);
  const setActiveDocument = useWorkspaceDocumentUiStore(s => s.setActiveDocument);

  const [title, setTitle] = useState('새 문서');
  const [workAreaId, setWorkAreaId] = useState('');
  const [dueDate, setDueDate] = useState(today());
  const [prompt, setPrompt] = useState('');
  const [markdown, setMarkdown] = useState('# 새 문서\n\n문서 내용을 작성하세요.\n');
  const [draftRequestId, setDraftRequestId] = useState<string | undefined>();
  const [lastAppliedMessageId, setLastAppliedMessageId] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const workAreaOptions = useMemo(() => {
    const activeWorkAreaIds = projectsById[activeProjectId]?.activeWorkAreaIds ?? [];
    const effectiveIds =
      assignedWorkAreaIds.length > 0
        ? activeWorkAreaIds.filter(id => assignedWorkAreaIds.includes(id))
        : activeWorkAreaIds;
    const ids = effectiveIds.length > 0 ? effectiveIds : Object.keys(workAreasById);

    return ids
      .map(id => workAreasById[id])
      .filter((area): area is NonNullable<typeof area> => Boolean(area));
  }, [activeProjectId, assignedWorkAreaIds, projectsById, workAreasById]);

  const chat = useChatSession(
    open && authority.canWrite && currentUserId
      ? `document-editor:${activeTeamId}:${activeProjectId}`
      : undefined,
    '/chat',
  );

  const selectedWorkArea = workAreasById[workAreaId];
  const canSave = Boolean(
    authority.canWrite &&
    activeTeamId &&
    activeProjectId &&
    currentUserId &&
    workAreaId &&
    title.trim() &&
    dueDate &&
    markdown.trim(),
  );
  const isDrafting = draftRequestId ? Boolean(chat.pendingRequests[draftRequestId]) : false;

  useEffect(() => {
    if (!open) return;
    const first = workAreaOptions[0]?.workAreaId ?? '';
    setWorkAreaId(prev => (prev && workAreasById[prev] ? prev : first));
  }, [open, workAreaOptions, workAreasById]);

  useEffect(() => {
    if (!draftRequestId) return;
    const message = [...chat.messages]
      .reverse()
      .find(
        m =>
          m.role === 'assistant' &&
          m.requestRef?.id === draftRequestId &&
          m.streamState === 'completed',
      );
    if (!message || message.id === lastAppliedMessageId) return;
    setMarkdown(cleanGeneratedMarkdown(message.content));
    setLastAppliedMessageId(message.id);
  }, [chat.messages, draftRequestId, lastAppliedMessageId]);

  if (!open || !authority.canWrite) return null;

  function handleGenerateDraft() {
    const requestId = `doc-draft-${Date.now()}`;
    const areaLabel = selectedWorkArea?.label ?? workAreaId;
    const userPrompt = prompt.trim() || '현재 팀이 바로 사용할 수 있는 프로젝트 문서를 작성해줘.';
    setDraftRequestId(requestId);
    setLastAppliedMessageId(undefined);
    setError(undefined);

    chat.sendChatPrompt(
      [
        '대시보드 문서 에디터에서 사용할 Markdown 문서 초안을 작성해 주세요.',
        '응답은 Markdown 원문만 제공하고, YAML frontmatter나 .collab.yaml 내용은 작성하지 마세요.',
        `문서 제목: ${title}`,
        `작업 범주: ${areaLabel}`,
        `마감일: ${dueDate}`,
        '',
        '사용자 요청:',
        userPrompt,
      ].join('\n'),
      [],
      {
        requestRef: {
          id: requestId,
          label: '문서 초안',
          excerpt: userPrompt.slice(0, 64),
        },
        taskRef: {
          id: requestId,
          label: 'Markdown 문서 초안 생성',
          status: 'running',
        },
      },
    );
  }

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    setError(undefined);
    try {
      const result = await executor.run(createDocumentWorkflow, {
        teamId: activeTeamId,
        projectId: activeProjectId,
        userId: currentUserId,
        workAreaId,
        title: title.trim(),
        dueDate,
        markdown,
      });
      setActiveDocument(result.documentId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.docEditorOverlay} role="presentation" onMouseDown={onClose}>
      <div
        className={styles.docEditorModal}
        role="dialog"
        aria-modal="true"
        aria-label="문서 에디터"
        onMouseDown={event => event.stopPropagation()}
      >
        <header className={styles.docEditorHeader}>
          <div>
            <div className={styles.docEditorEyebrow}>Document Editor</div>
            <h2>문서 작성</h2>
            <p>Markdown 문서를 작성하고 저장소 메타데이터는 자동으로 생성합니다.</p>
          </div>
          <button type="button" className={styles.docEditorClose} onClick={onClose}>
            ×
          </button>
        </header>

        <div className={styles.docEditorGrid}>
          <aside className={styles.docEditorSide}>
            <label className={styles.docEditorField}>
              <span>문서 제목</span>
              <input value={title} onChange={event => setTitle(event.target.value)} />
            </label>
            <label className={styles.docEditorField}>
              <span>작업 범주</span>
              <select value={workAreaId} onChange={event => setWorkAreaId(event.target.value)}>
                {workAreaOptions.map(area => (
                  <option key={area.workAreaId} value={area.workAreaId}>
                    {area.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.docEditorField}>
              <span>마감일</span>
              <input
                type="date"
                value={dueDate}
                onChange={event => setDueDate(event.target.value)}
              />
            </label>

            <div className={styles.docEditorPrompt}>
              <div className={styles.docEditorPromptTitle}>AI 초안 생성</div>
              <textarea
                value={prompt}
                onChange={event => setPrompt(event.target.value)}
                placeholder="예: 결제 모듈 PRD 초안을 사용자 문제, 요구사항, 성공 기준 중심으로 작성해줘."
              />
              <button
                type="button"
                className={styles.docEditorGenerate}
                onClick={handleGenerateDraft}
                disabled={isDrafting || !title.trim()}
              >
                {isDrafting ? '초안 생성 중…' : 'Orchestrator로 초안 만들기'}
              </button>
              <p>워크스페이스 Orchestrator와 같은 채팅 경로를 사용합니다.</p>
            </div>

            {error && <div className={styles.docEditorError}>{error}</div>}
          </aside>

          <section className={styles.docEditorMain}>
            <div className={styles.docEditorPaneHeader}>
              <span>Markdown</span>
              <span>{markdown.length.toLocaleString()} chars</span>
            </div>
            <textarea
              className={styles.docEditorTextarea}
              value={markdown}
              onChange={event => setMarkdown(event.target.value)}
              spellCheck={false}
            />
          </section>

          <section className={styles.docEditorPreview}>
            <div className={styles.docEditorPaneHeader}>
              <span>Preview</span>
              <span>.collab.yaml 자동 생성</span>
            </div>
            <MarkdownPreview markdown={markdown} />
          </section>
        </div>

        <footer className={styles.docEditorFooter}>
          <button type="button" className={styles.docEditorSecondary} onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className={styles.docEditorPrimary}
            onClick={handleSave}
            disabled={!canSave || saving}
          >
            {saving ? '저장 중…' : '저장소에 문서 저장'}
          </button>
        </footer>
      </div>
    </div>
  );
}
