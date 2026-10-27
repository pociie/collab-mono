// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  chat: {
    status: 'connected',
    statusError: undefined as string | undefined,
    messages: [] as Array<Record<string, unknown>>,
    pendingRequests: {} as Record<string, unknown>,
    contextRequests: {} as Record<string, unknown>,
    sendChatPrompt: vi.fn(),
    submitContextResponse: vi.fn(),
  },
  useChatSession: vi.fn(),
  mutationRun: vi.fn(),
  setActiveDocument: vi.fn(),
}));

vi.mock('@/lib/chat-client/use-chat-session.js', () => ({
  useChatSession: (...args: unknown[]) => {
    mocks.useChatSession(...args);
    return mocks.chat;
  },
}));

vi.mock('@/application/mutations/use-mutation-executor.js', () => ({
  useMutationExecutor: () => ({ run: mocks.mutationRun }),
}));

vi.mock('@/application/queries/use-agent-settings.js', () => ({
  useTeamAgentSettings: () => ({
    data: {
      modelProviders: [{ id: 'codex', kind: 'openai', models: ['gpt-6.1-sol'] }],
    },
  }),
  usePersonalAgentSettings: () => ({
    data: {
      modelAuth: [
        {
          providerId: 'codex',
          authenticated: true,
          credentialStatus: 'ready',
          selectedModel: 'gpt-6.1-sol',
          reasoningEffort: 'medium',
        },
      ],
    },
  }),
}));

vi.mock('@/application/authorization/use-session-authority.js', () => ({
  useTeamSessionAuthority: () => ({ canWrite: true }),
}));

vi.mock('@/stores/useProjectWorkspaceStore.js', () => {
  const state = {
    activeTeamId: 'team-1',
    activeProjectId: 'project-1',
    currentUserId: 'user-1',
    projectsById: {
      'project-1': { activeWorkAreaIds: ['area-1'] },
    },
    workAreasById: {
      'area-1': { workAreaId: 'area-1', label: '기획' },
    },
    assignedWorkAreaIds: ['area-1'],
  };
  return {
    useProjectWorkspaceStore: (selector: (value: typeof state) => unknown) => selector(state),
  };
});

vi.mock('@/stores/workspace-document-ui-store', () => ({
  useWorkspaceDocumentUiStore: (
    selector: (value: { setActiveDocument: typeof mocks.setActiveDocument }) => unknown,
  ) => selector({ setActiveDocument: mocks.setActiveDocument }),
}));

vi.mock('@/application/workflows/create-document.js', () => ({
  createDocumentWorkflow: { id: 'create-document' },
}));

import { DocumentEditorDialog } from './document-editor-dialog.js';

describe('DocumentEditorDialog AI draft', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    mocks.chat.status = 'connected';
    mocks.chat.statusError = undefined;
    mocks.chat.messages = [];
    mocks.chat.pendingRequests = {};
    mocks.chat.contextRequests = {};
    mocks.chat.sendChatPrompt.mockReset();
    mocks.chat.submitContextResponse.mockReset();
    mocks.useChatSession.mockReset();
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('sends the button prompt to /chat and renders the AI result in the right preview', async () => {
    await act(async () => {
      root.render(<DocumentEditorDialog open onClose={vi.fn()} />);
    });

    expect(mocks.useChatSession).toHaveBeenCalledWith('document-editor:team-1:project-1', '/chat', {
      requestRunStatusOnConnect: false,
    });

    const generateButton = Array.from(container.querySelectorAll('button')).find(button =>
      button.textContent?.includes('Orchestrator로 초안 만들기'),
    );
    expect(generateButton).toBeDefined();
    expect(generateButton?.disabled).toBe(false);

    const promptTextarea = Array.from(container.querySelectorAll('textarea')).find(textarea =>
      textarea.placeholder.includes('결제 모듈 PRD'),
    );
    expect(promptTextarea).toBeDefined();
    await act(async () => {
      if (!promptTextarea) return;
      const valueSetter = Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        'value',
      )?.set;
      valueSetter?.call(
        promptTextarea,
        '서울시 날씨 정보를 조사하고 싶어. 이러한 작업을 진행할 수 있도록 문서를 생성해줘.',
      );
      promptTextarea.dispatchEvent(new Event('input', { bubbles: true }));
    });

    await act(async () => generateButton?.click());

    expect(mocks.chat.sendChatPrompt).toHaveBeenCalledTimes(1);
    const [prompt, history, options] = mocks.chat.sendChatPrompt.mock.calls[0] as [
      string,
      unknown[],
      {
        executionShape: {
          kind: string;
          primaryTaskBoundaryRef: string;
          outputContractRef: string;
        };
        requestRef: { id: string };
        taskRef: { id: string };
        providerId?: string;
        model?: string;
      },
    ];
    expect(prompt).toContain(
      '대시보드 문서 에디터에서 바로 편집하고 렌더링할 수 있는 Markdown 문서 초안',
    );
    expect(prompt).toContain('문서 제목: 새 문서');
    expect(prompt).toContain(
      '서울시 날씨 정보를 조사하고 싶어. 이러한 작업을 진행할 수 있도록 문서를 생성해줘.',
    );
    expect(prompt).toContain(
      'artifacts/agent-loop/document/plan-execution-readiness/skill/loop-plan-generation/SKILL.md',
    );
    expect(prompt).toContain('[계획 문서 계약]');
    expect(history).toEqual([]);
    expect(options.executionShape).toEqual({
      kind: 'bounded_task',
      primaryTaskBoundaryRef: 'request:dashboard-document-draft',
      outputContractRef: 'contract:markdown-document-draft',
    });
    expect(options.taskRef.id).toBe(options.requestRef.id);
    expect(options).toMatchObject({ providerId: 'codex', model: 'gpt-6.1-sol' });

    mocks.chat.pendingRequests = { [options.requestRef.id]: options.requestRef };
    mocks.chat.messages = [
      {
        id: 'stream-draft-1',
        role: 'assistant',
        content: '## AI 생성 중',
        requestRef: { id: options.requestRef.id },
        streamState: 'running',
        timestamp: Date.now(),
      },
    ];

    await act(async () => {
      root.render(<DocumentEditorDialog open onClose={vi.fn()} />);
    });

    expect(container.textContent).toContain('AI 생성 중');

    mocks.chat.pendingRequests = {};
    mocks.chat.messages = [
      {
        id: 'assistant-draft-1',
        role: 'assistant',
        content: [
          '## AI 생성 문서',
          '',
          '우측 미리보기 내용',
          '',
          '| 상태 | 담당자 |',
          '| --- | --- |',
          '| 준비 | 조사 후 기입 |',
          '',
          '## Missions',
          '<!-- collab:anchor id="mission-confirm-scope" -->',
          'Mission: 조사 범위 확정',
          '목적: 지역과 기간을 확정한다.',
          '완료 기준: 범위가 명시되어 있다.',
        ].join('\n'),
        requestRef: { id: options.requestRef.id },
        streamState: 'completed',
        timestamp: Date.now(),
      },
    ];

    await act(async () => {
      root.render(<DocumentEditorDialog open onClose={vi.fn()} />);
    });

    const textareas = container.querySelectorAll('textarea');
    expect(textareas[1]?.value).toContain('## AI 생성 문서');
    const preview = Array.from(container.querySelectorAll('section')).find(section =>
      section.textContent?.includes('Preview'),
    );
    expect(preview?.textContent).toContain('AI 생성 문서');
    expect(preview?.textContent).toContain('우측 미리보기 내용');
    expect(preview?.querySelector('table')).not.toBeNull();
    const missionCard = preview?.querySelector('[data-mission-anchor-id="mission-confirm-scope"]');
    expect(missionCard?.textContent).toContain('조사 범위 확정');
    expect(missionCard?.textContent).toContain('지역과 기간을 확정한다');
  });

  it('renders GFM tables and preserves authored line breaks', async () => {
    const markdown = [
      '| 자치구 | 관측 지점 | 관측 시각 | 기온(°C) | 강수량(mm)·집계 기간 | 풍속(m/s) | 습도(%) | 출처 |',
      '| --- | --- | --- | --- | --- | --- | --- | --- |',
      '| 조사 후 기입 | — | — | — | — | — | — | — |',
      '',
      '첫 번째 줄',
      '두 번째 줄',
    ].join('\n');

    await act(async () => {
      root.render(<DocumentEditorDialog open onClose={vi.fn()} />);
    });
    const markdownTextarea = Array.from(container.querySelectorAll('textarea')).find(textarea =>
      textarea.value.startsWith('# 새 문서'),
    );
    expect(markdownTextarea).toBeDefined();

    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
      setter?.call(markdownTextarea, markdown);
      markdownTextarea?.dispatchEvent(new Event('input', { bubbles: true }));
    });

    const table = container.querySelector('table');
    expect(table).not.toBeNull();
    expect(Array.from(table?.querySelectorAll('th') ?? []).map(cell => cell.textContent)).toEqual([
      '자치구',
      '관측 지점',
      '관측 시각',
      '기온(°C)',
      '강수량(mm)·집계 기간',
      '풍속(m/s)',
      '습도(%)',
      '출처',
    ]);
    expect(table?.querySelector('tbody td')?.textContent).toBe('조사 후 기입');

    const paragraph = Array.from(container.querySelectorAll('p')).find(element =>
      element.textContent?.includes('첫 번째 줄'),
    );
    expect(paragraph?.querySelector('br')).not.toBeNull();
    expect(paragraph?.textContent).toContain('두 번째 줄');
  });

  it('keeps generation disabled until the /chat connection is ready', async () => {
    mocks.chat.status = 'connecting';

    await act(async () => {
      root.render(<DocumentEditorDialog open onClose={vi.fn()} />);
    });

    const generateButton = Array.from(container.querySelectorAll('button')).find(button =>
      button.textContent?.includes('Orchestrator로 초안 만들기'),
    );
    expect(generateButton?.disabled).toBe(true);
    expect(container.textContent).toContain('Chat Gateway /chat에 연결 중입니다');
  });

  it('shows concrete HITL gaps and submits the response to resume the same request', async () => {
    await act(async () => {
      root.render(<DocumentEditorDialog open onClose={vi.fn()} />);
    });
    const generateButton = Array.from(container.querySelectorAll('button')).find(button =>
      button.textContent?.includes('Orchestrator로 초안 만들기'),
    );
    await act(async () => generateButton?.click());
    const options = mocks.chat.sendChatPrompt.mock.calls[0]?.[2] as {
      requestRef: { id: string; label: string; excerpt: string };
    };
    mocks.chat.pendingRequests = { [options.requestRef.id]: options.requestRef };
    mocks.chat.contextRequests = {
      'context-1': {
        id: 'context-1',
        workflowRunId: 'hitl-1',
        requestRef: options.requestRef,
        status: 'presented',
        purpose: 'clarification',
        informationClass: 'acceptance_criteria',
        question: '1. 완료 기준을 알려 주세요.',
        questions: [
          {
            id: 'context-gap-1',
            informationClass: 'acceptance_criteria',
            sourceGap: '조사 계획의 완료 기준',
            question: '조사 계획에서 어떤 상태가 완료로 인정되는지 알려 주세요.',
            whyNeeded: '완료 기준은 사용자 의도이므로 추측할 수 없습니다.',
            answerShape: 'free_text',
          },
        ],
        explanation: '실행 신뢰도가 기준보다 낮아 모델 실행을 잠시 보류했습니다.',
        expectedImpact: '답변 후 원 실행 소유자가 재평가합니다.',
        noAnswerDisposition: 'defer',
        resumeTarget: 'prompt_run_pre_execution_re_evaluation',
        gapFingerprint: 'a'.repeat(64),
        authorityEffect: 'none',
        feedbackUse: 'request_re_evaluation_only',
        retention: 'runtime_private',
        missingContext: ['조사 계획의 완료 기준'],
        instructionContext: {
          kind: 'plan_document_generation',
          profile: 'plan-document-generation/v1',
          sourceRefs: [
            'artifacts/agent-loop/document/plan-execution-readiness/skill/loop-plan-generation/SKILL.md',
            'artifacts/agent-loop/document/plan-execution-readiness/skill/plan-execution-readiness-review/SKILL.md',
          ],
          outputContractRefs: [
            'contract:markdown-document-draft',
            'contract:collab-mission-anchor/v1',
          ],
          retainedAcrossResume: true,
        },
        allowedDispositions: ['provided', 'insufficient_information', 'defer', 'decline'],
        createdAt: 1,
        expiresAt: 2,
      },
    };

    await act(async () => {
      root.render(<DocumentEditorDialog open onClose={vi.fn()} />);
    });
    expect(container.textContent).toContain('추가 요구사항이 필요합니다');
    expect(container.textContent).toContain('조사 계획에서 어떤 상태가 완료');
    expect(container.textContent).toContain('사용자 의도이므로 추측할 수 없습니다');
    expect(container.textContent).toContain('HITL 재개 시 유지되는 계획 컨텍스트');
    expect(container.textContent).toContain('plan-document-generation/v1');
    expect(container.textContent).toContain('plan-execution-readiness-review/SKILL.md');

    const responseTextarea = Array.from(container.querySelectorAll('textarea')).find(textarea =>
      textarea.placeholder.includes('부족한 요구사항'),
    );
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
      setter?.call(responseTextarea, '기상청 출처와 30일 조사 범위를 포함하면 완료입니다.');
      responseTextarea?.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const continueButton = Array.from(container.querySelectorAll('button')).find(button =>
      button.textContent?.includes('답변하고 계속'),
    );
    await act(async () => continueButton?.click());

    expect(mocks.chat.submitContextResponse).toHaveBeenCalledWith(
      'context-1',
      options.requestRef.id,
      'provided',
      '기상청 출처와 30일 조사 범위를 포함하면 완료입니다.',
    );
  });
});
