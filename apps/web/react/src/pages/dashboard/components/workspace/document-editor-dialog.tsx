import { useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor.js';
import { useChatSession } from '@/lib/chat-client/use-chat-session.js';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore.js';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority.js';
import { useWorkspaceDocumentUiStore } from '@/stores/workspace-document-ui-store';
import { createDocumentWorkflow } from '@/application/workflows/create-document.js';
import { buildDocumentDraftPrompt } from './document-draft-prompt.js';
import { projectDocumentMissionPresentation } from './document-mission-draft.js';
import {
  usePersonalAgentSettings,
  useTeamAgentSettings,
} from '@/application/queries/use-agent-settings.js';
import styles from '@/pages/dashboard/dashboard.module.css';

interface DocumentEditorDialogProps {
  open: boolean;
  onClose: () => void;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function cleanGeneratedMarkdown(value: string): string {
  const trimmed = value.trim();
  const match = trimmed.match(/^```(?:markdown|md)?\s*([\s\S]*?)```$/i);
  return (match?.[1] ?? trimmed).trim();
}

function cleanStreamingMarkdown(value: string): string {
  const withoutOpeningFence = value.replace(/^\s*```(?:markdown|md)?\s*/i, '');
  if (withoutOpeningFence === value) return value.trimStart();
  return withoutOpeningFence.replace(/\s*```\s*$/i, '').trimStart();
}

function MarkdownPreview({ markdown }: { markdown: string }) {
  if (!markdown.trim()) {
    return (
      <div className={styles.docEditorPreviewEmpty}>Markdown을 작성하면 미리보기가 표시됩니다.</div>
    );
  }

  const missionPresentation = projectDocumentMissionPresentation(markdown);

  return (
    <div className={styles.docEditorPreviewDoc}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
        {missionPresentation.leadingMarkdown}
      </ReactMarkdown>
      {missionPresentation.missions.length > 0 && (
        <section className={styles.docEditorMissionList} aria-label="문서 Mission 후보">
          {missionPresentation.missions.map(mission => (
            <article
              key={mission.anchorId}
              className={styles.docEditorMissionCard}
              data-mission-anchor-id={mission.anchorId}
            >
              <header>
                <span>Mission</span>
                <strong>{mission.title}</strong>
              </header>
              <dl>
                {mission.fields.map(field => (
                  <div key={field.label}>
                    <dt>{field.label}</dt>
                    <dd>{field.value}</dd>
                  </div>
                ))}
              </dl>
              {mission.goals.length > 0 && (
                <section
                  className={styles.docEditorGoalList}
                  aria-label={`${mission.title} Goal 목록`}
                >
                  <h4>Goals</h4>
                  {mission.goals.map((goal, index) => (
                    <article key={`${mission.anchorId}:goal:${index}`}>
                      <strong>{goal.title}</strong>
                      <dl>
                        {goal.fields.map(field => (
                          <div key={field.label}>
                            <dt>{field.label}</dt>
                            <dd>{field.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </article>
                  ))}
                </section>
              )}
            </article>
          ))}
        </section>
      )}
      {missionPresentation.trailingMarkdown && (
        <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
          {missionPresentation.trailingMarkdown}
        </ReactMarkdown>
      )}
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
  const { data: teamAgentSettings } = useTeamAgentSettings(activeTeamId || undefined);
  const { data: personalAgentSettings } = usePersonalAgentSettings(currentUserId || undefined);

  const [title, setTitle] = useState('새 문서');
  const [workAreaId, setWorkAreaId] = useState('');
  const [dueDate, setDueDate] = useState(today());
  const [prompt, setPrompt] = useState('');
  const [markdown, setMarkdown] = useState('# 새 문서\n\n문서 내용을 작성하세요.\n');
  const [draftRequestId, setDraftRequestId] = useState<string | undefined>();
  const [lastAppliedMessageId, setLastAppliedMessageId] = useState<string | undefined>();
  const [isDrafting, setIsDrafting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [contextResponse, setContextResponse] = useState('');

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
    { requestRunStatusOnConnect: false },
  );

  const selectedWorkArea = workAreasById[workAreaId];
  const modelSelection = useMemo(() => {
    const configuredProviders = new Set(
      (teamAgentSettings?.modelProviders ?? []).map(provider => provider.id),
    );
    const auth = (personalAgentSettings?.modelAuth ?? []).find(
      entry =>
        Boolean(entry.authenticated || entry.credentialStatus === 'ready') &&
        Boolean(entry.selectedModel) &&
        (configuredProviders.size === 0 || configuredProviders.has(entry.providerId)),
    );
    return auth
      ? {
          providerId: auth.providerId,
          model: auth.selectedModel,
          reasoningEffort: auth.reasoningEffort,
        }
      : undefined;
  }, [personalAgentSettings?.modelAuth, teamAgentSettings?.modelProviders]);
  const activeContextRequest = useMemo(
    () =>
      Object.values(chat.contextRequests).find(request => request.requestRef.id === draftRequestId),
    [chat.contextRequests, draftRequestId],
  );
  const canGenerateDraft = chat.status === 'connected' && !isDrafting && Boolean(title.trim());
  const draftConnectionMessage =
    chat.status === 'connected'
      ? 'Chat Gateway /chat → 활성 AI CLI로 전달합니다.'
      : chat.status === 'connecting'
        ? 'Chat Gateway /chat에 연결 중입니다…'
        : chat.status === 'processor_unconfigured'
          ? 'AI 실행기가 구성되지 않았습니다.'
          : chat.statusError || 'Chat Gateway /chat 연결을 기다리고 있습니다.';
  const canSave = Boolean(
    !isDrafting &&
    authority.canWrite &&
    activeTeamId &&
    activeProjectId &&
    currentUserId &&
    workAreaId &&
    title.trim() &&
    dueDate &&
    markdown.trim(),
  );
  useEffect(() => {
    if (!open) return;
    const first = workAreaOptions[0]?.workAreaId ?? '';
    setWorkAreaId(prev => (prev && workAreasById[prev] ? prev : first));
  }, [open, workAreaOptions, workAreasById]);

  useEffect(() => {
    if (!draftRequestId) return;
    const message = [...chat.messages]
      .reverse()
      .find(m => m.role === 'assistant' && m.requestRef?.id === draftRequestId);
    if (!message) return;

    if (message.streamState === 'running') {
      if (message.content) setMarkdown(cleanStreamingMarkdown(message.content));
      return;
    }

    if (message.streamState === 'failed') {
      setIsDrafting(false);
      setError(message.content || 'AI 문서 초안을 생성하지 못했습니다.');
      setLastAppliedMessageId(message.id);
      return;
    }

    if (message.streamState !== 'completed' || message.id === lastAppliedMessageId) return;
    const generatedMarkdown = cleanGeneratedMarkdown(message.content);
    setIsDrafting(false);
    if (generatedMarkdown) {
      setMarkdown(generatedMarkdown);
      setError(undefined);
    } else {
      setError('AI가 빈 문서 초안을 반환했습니다. 요청 내용을 보완한 뒤 다시 시도해 주세요.');
    }
    setLastAppliedMessageId(message.id);
  }, [chat.messages, draftRequestId, lastAppliedMessageId]);

  useEffect(() => {
    if (!draftRequestId || !isDrafting) return;
    if (chat.pendingRequests[draftRequestId]) return;

    const hasTerminalMessage = chat.messages.some(
      message =>
        message.role === 'assistant' &&
        message.requestRef?.id === draftRequestId &&
        (message.streamState === 'completed' || message.streamState === 'failed'),
    );
    if (hasTerminalMessage) return;

    setIsDrafting(false);
    setError('AI 초안 요청이 응답 없이 종료되었습니다. 모델 CLI 연결 상태를 확인해 주세요.');
  }, [chat.messages, chat.pendingRequests, draftRequestId, isDrafting]);

  if (!open || !authority.canWrite) return null;

  function handleGenerateDraft() {
    if (chat.status !== 'connected') {
      setError(chat.statusError || 'Chat Gateway /chat 연결 후 다시 시도해 주세요.');
      return;
    }
    const requestId = `doc-draft-${Date.now()}`;
    const areaLabel = selectedWorkArea?.label ?? workAreaId;
    const userPrompt = prompt.trim() || '현재 팀이 바로 사용할 수 있는 프로젝트 문서를 작성해줘.';
    setDraftRequestId(requestId);
    setLastAppliedMessageId(undefined);
    setIsDrafting(true);
    setContextResponse('');
    setError(undefined);

    chat.sendChatPrompt(
      buildDocumentDraftPrompt({
        title,
        areaLabel,
        dueDate,
        userPrompt,
      }),
      [],
      {
        providerId: modelSelection?.providerId,
        model: modelSelection?.model,
        reasoningEffort: modelSelection?.reasoningEffort,
        executionShape: {
          kind: 'bounded_task',
          primaryTaskBoundaryRef: 'request:dashboard-document-draft',
          outputContractRef: 'contract:markdown-document-draft',
        },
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

  function handleContextResponse(
    disposition: 'provided' | 'insufficient_information' | 'defer' | 'decline',
  ) {
    if (!activeContextRequest) return;
    chat.submitContextResponse(
      activeContextRequest.id,
      activeContextRequest.requestRef.id,
      disposition,
      disposition === 'provided' ? contextResponse : undefined,
    );
    setContextResponse('');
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
                disabled={!canGenerateDraft}
                aria-busy={isDrafting}
              >
                {isDrafting ? 'AI 초안 생성 중…' : 'Orchestrator로 초안 만들기'}
              </button>
              <p aria-live="polite">{draftConnectionMessage}</p>
            </div>

            {activeContextRequest && (
              <section className={styles.docEditorContextRequest} aria-live="polite">
                <div className={styles.docEditorPromptTitle}>추가 요구사항이 필요합니다</div>
                <p>{activeContextRequest.explanation}</p>
                <ol>
                  {activeContextRequest.questions.map(question => (
                    <li key={question.id}>
                      <strong>{question.question}</strong>
                      <span>{question.whyNeeded}</span>
                    </li>
                  ))}
                </ol>
                {activeContextRequest.instructionContext && (
                  <div>
                    <strong>HITL 재개 시 유지되는 계획 컨텍스트</strong>
                    <p>{activeContextRequest.instructionContext.profile}</p>
                    <ul>
                      {activeContextRequest.instructionContext.sourceRefs.map(sourceRef => (
                        <li key={sourceRef}>{sourceRef}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <textarea
                  value={contextResponse}
                  onChange={event => setContextResponse(event.target.value)}
                  placeholder="부족한 요구사항을 구체적으로 입력해 주세요."
                />
                <p>{activeContextRequest.expectedImpact}</p>
                <div className={styles.docEditorContextActions}>
                  <button
                    type="button"
                    className={styles.docEditorGenerate}
                    disabled={!contextResponse.trim()}
                    onClick={() => handleContextResponse('provided')}
                  >
                    답변하고 계속
                  </button>
                  <button
                    type="button"
                    className={styles.docEditorSecondary}
                    onClick={() => handleContextResponse('insufficient_information')}
                  >
                    정보가 부족함
                  </button>
                  <button
                    type="button"
                    className={styles.docEditorSecondary}
                    onClick={() => handleContextResponse('defer')}
                  >
                    나중에 답변
                  </button>
                  <button
                    type="button"
                    className={styles.docEditorSecondary}
                    onClick={() => handleContextResponse('decline')}
                  >
                    요청 취소
                  </button>
                </div>
              </section>
            )}

            {error && <div className={styles.docEditorError}>{error}</div>}
          </aside>

          <section className={styles.docEditorMain}>
            <div className={styles.docEditorPaneHeader}>
              <span>Markdown</span>
              <span>
                {isDrafting ? 'AI 출력 작성 중…' : `${markdown.length.toLocaleString()} chars`}
              </span>
            </div>
            <textarea
              className={styles.docEditorTextarea}
              value={markdown}
              onChange={event => setMarkdown(event.target.value)}
              spellCheck={false}
              aria-busy={isDrafting}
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
