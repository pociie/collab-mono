/**
 * Collab 전체 통합 데모 런타임
 *
 * 포함 모듈:
 *   A. features/agent-runtime   — AgentDefinition, WorkflowDeclaration
 *   B. features/mission — 미션 배포 (fixture 기반)
 *   C. features/conversation    — 채팅 채널 + AI 실행 (실제 OpenAI API)
 *   D. features/goal    — GoalWorkspace 상태 투영
 *   E. services/reporting  — 이벤트 소싱 보고서 (append-only)
 *   F. services/provenance — 보고서 → provenance 추적
 *   G. 이력 트레이스     — history.jsx 형태의 Doc→Mission→Goal 연결
 *
 * 번들러 없는 브라우저 환경:
 *   실제 OpenAI API 호출은 fetch() 직접 사용
 *   TypeScript 모듈의 도메인 로직은 순수 JS로 재현
 */
(function exposeCollabFullDemo(root, factory) {
  const demo = factory();
  if (typeof module === 'object' && module.exports) module.exports = demo;
  if (root) root.CollabFullDemo = demo;
}(typeof globalThis === 'object' ? globalThis : this, function createDemo() {
  'use strict';

  // ── 유틸리티 ────────────────────────────────────────────────────────────────
  let _seq = 0;
  const uid = (prefix = 'id') => `${prefix}-${++_seq}-${Date.now().toString(36)}`;
  const delay = (ms) => new Promise(r => setTimeout(r, ms));

  // ── A. 에이전트 도메인 ────────────────────────────────────────────────────────

  // preset.jsx의 TEAM_AGENTS_INIT 구조와 동일
  const TEAM_AGENTS = [
    {
      id: 'spec', name: 'Spec Agent', color: '#6366f1', icon: 'file',
      role: '요구사항 분석 · PRD 작성',
      scope: ['plan', 'doc'],
      instructions: '사용자 스토리는 반드시 Given/When/Then 형식을 따릅니다.\nPRD 작성 시 팀 유비쿼터스 언어 파일을 참조하고, 도메인 용어를 일관되게 사용하세요.\n비기능 요구사항(성능, 보안)은 별도 섹션으로 분리합니다.',
      skills: ['prd-template', 'user-story', 'gap-analysis'],
      mcps: ['Notion API', 'Linear'],
    },
    {
      id: 'arch', name: 'Architect Agent', color: '#0ea5e9', icon: 'branch',
      role: '시스템 설계 · 기술 의사결정',
      scope: ['design', 'review', 'plan'],
      instructions: 'ADR(Architecture Decision Record)을 모든 주요 기술 결정 시 작성합니다.\nC4 모델 다이어그램 형식을 사용합니다.',
      skills: ['diagram-gen', 'adr-template', 'complexity-check'],
      mcps: ['Mermaid', 'GitHub'],
    },
    {
      id: 'code', name: 'Code Agent', color: '#10b981', icon: 'code',
      role: '기능 구현 · 코드 작성',
      scope: ['front', 'back'],
      instructions: 'TypeScript strict 모드를 기본으로 합니다.\n함수는 40줄을 넘지 않도록 하며, 테스트 코드를 반드시 함께 작성합니다.',
      skills: ['code-review', 'test-gen', 'lint-fix'],
      mcps: ['GitHub', 'Filesystem'],
    },
    {
      id: 'review', name: 'Review Agent', color: '#f59e0b', icon: 'check',
      role: '코드 리뷰 · 품질 검사',
      scope: ['review'],
      instructions: '리뷰는 정확성 → 성능 → 보안 → 가독성 순으로 우선순위를 둡니다.\n치명적 이슈는 blocking으로, 스타일 이슈는 suggestion으로 분류합니다.',
      skills: ['code-review', 'security-scan', 'perf-check'],
      mcps: ['GitHub', 'SonarQube'],
    },
  ];

  // preset.jsx의 HARNESS_COLLAB_INIT 구조와 동일
  const TEAM_WORKFLOWS = [
    {
      id: 'spec-code',
      fromAgentId: 'spec', toAgentId: 'code',
      trigger: 'PRD 섹션 승인 시',
      handoff: '요구사항 + API 계약 + 보류 결정',
      reviewGate: '코드 생성 전 확인',
    },
    {
      id: 'code-review',
      fromAgentId: 'code', toAgentId: 'review',
      trigger: 'diff 생성 시',
      handoff: '변경 요약 + 테스트 결과 + 위험 항목',
      reviewGate: 'PR 생성 전 필수',
    },
  ];

  // ── A. 에이전트 In-Memory 저장소 ─────────────────────────────────────────────
  const createAgentRepo = () => {
    const store = new Map();
    return {
      findById: (id) => store.get(id),
      findAll: () => [...store.values()],
      save: (agent) => { store.set(agent.id, { ...agent }); return agent; },
    };
  };

  const createWorkflowDeclRepo = () => {
    const store = new Map();
    return {
      findById: (id) => store.get(id),
      findAll: () => [...store.values()],
      save: (decl) => { store.set(decl.id, { ...decl }); return decl; },
    };
  };

  // ── B. 미션/문서 ──────────────────────────────────────────────────────────────

  // fixtures/*.collab.yaml 기반 미션 데이터 (데모용 인라인)
  const FIXTURE_MISSIONS = {
    'doc-payment-prd': {
      docId: 'doc-payment-prd',
      docTitle: '결제 모듈 PRD v2.1',
      missions: [
        {
          id: 'mission-payment-error-policy',
          title: '결제 에러 처리 정책 수립 및 구현',
          status: 'deployed',
          goals: [
            { id: 'goal-error-classification', title: '에러 코드 분류 체계 정의', category: 'Spec', agent: 'spec', order: 1 },
            { id: 'goal-error-ux-design', title: '에러 UX 화면 설계', category: 'Design', agent: 'spec', order: 2 },
            { id: 'goal-error-implementation', title: '에러 처리 로직 구현', category: 'Code', agent: 'code', order: 3 },
          ],
        },
        {
          id: 'mission-toss-integration',
          title: '토스페이먼츠 이중화 통합',
          status: 'active',
          goals: [
            { id: 'goal-pg-routing', title: 'PG 라우팅 로직 설계', category: 'Spec', agent: 'spec', order: 1 },
            { id: 'goal-toss-adapter', title: '토스페이먼츠 어댑터 구현', category: 'Code', agent: 'code', order: 2 },
            { id: 'goal-fallback-logic', title: 'Stripe Fallback 로직 구현', category: 'Code', agent: 'code', order: 3 },
          ],
        },
      ],
    },
    'doc-auth-redesign': {
      docId: 'doc-auth-redesign',
      docTitle: '인증 시스템 재설계',
      missions: [
        {
          id: 'mission-oauth-upgrade',
          title: 'OAuth 2.0 PKCE 업그레이드',
          status: 'active',
          goals: [
            { id: 'goal-pkce-design', title: 'PKCE 플로우 설계', category: 'Spec', agent: 'spec', order: 1 },
            { id: 'goal-oauth-implementation', title: 'OAuth PKCE 구현', category: 'Code', agent: 'code', order: 2 },
          ],
        },
        {
          id: 'mission-mfa-rollout',
          title: 'MFA 도입 및 롤아웃',
          status: 'active',
          goals: [
            { id: 'goal-totp-impl', title: 'TOTP 구현', category: 'Code', agent: 'code', order: 1 },
            { id: 'goal-webauthn-impl', title: 'WebAuthn (Passkey) 구현', category: 'Code', agent: 'code', order: 2 },
          ],
        },
      ],
    },
  };

  // ── C. 채팅 도메인 ────────────────────────────────────────────────────────────

  const policyOf = (mode) => ({ realtime: 'none', comment: 'none', sequential: 'block', concurrent: 'fork' }[mode] ?? 'none');

  const openedChannel = (id, mode, options = {}) => ({
    id, mode, policy: policyOf(mode), status: 'open',
    purpose: options.purpose ?? null,
    workflowRef: options.workflowRef ?? null,
    openedAt: new Date(),
  });

  const createConversation = (channelId) => ({ channelId, messages: [], exchanges: [] });
  const createMemory = (channelId) => ({ kind: 'sequential', channelId, turns: [] });

  const forkContextFor = (memory, childId) => ({
    kind: 'snapshot', channelId: childId,
    inheritedFrom: memory.channelId,
    capturedAt: new Date(),
    turns: [...(memory.turns ?? [])],
  });

  // 채팅 In-Memory 저장소
  const createChannelRepo = () => {
    const store = new Map();
    return {
      save: (ch) => { store.set(ch.id, ch); },
      update: (id, patch) => { const ch = store.get(id); if (ch) store.set(id, { ...ch, ...patch }); },
      findById: (id) => store.get(id),
      findAll: () => [...store.values()],
    };
  };

  const createConvRepo = () => {
    const store = new Map();
    return {
      save: (conv) => { store.set(conv.channelId, conv); },
      findByChannel: (id) => store.get(id) ?? createConversation(id),
      addMessage: (channelId, msg) => {
        const c = store.get(channelId) ?? createConversation(channelId);
        store.set(channelId, { ...c, messages: [...c.messages, msg] });
      },
      substituteMessage: (channelId, msgId, repl) => {
        const c = store.get(channelId); if (!c) return;
        store.set(channelId, { ...c, messages: c.messages.map(m => m.id === msgId ? repl : m) });
      },
      addExchange: (channelId, exch) => {
        const c = store.get(channelId) ?? createConversation(channelId);
        store.set(channelId, { ...c, exchanges: [...c.exchanges, exch] });
      },
      settleExchange: (channelId, exchId, patch) => {
        const c = store.get(channelId); if (!c) return;
        store.set(channelId, { ...c, exchanges: c.exchanges.map(e => e.id === exchId ? { ...e, ...patch } : e) });
      },
    };
  };

  const createMemoryRepo = () => {
    const store = new Map();
    return {
      save: (mem) => { store.set(mem.channelId, mem); },
      findByChannel: (id) => store.get(id) ?? createMemory(id),
      recordTurn: (channelId, turn) => {
        const m = store.get(channelId) ?? createMemory(channelId);
        store.set(channelId, { ...m, turns: [...m.turns, turn] });
      },
    };
  };

  const createExecutionRepo = () => {
    const store = new Map();
    return {
      save: (exec) => { store.set(exec.id, exec); },
      update: (id, patch) => { const e = store.get(id); if (e) store.set(id, { ...e, ...patch }); },
      findById: (id) => store.get(id),
      findByChannel: (channelId) => [...store.values()].filter(e => e.channelId === channelId),
    };
  };

  // D4: ShareSession 저장소
  const createShareSessionStore = () => {
    const sessions = new Map();
    return {
      recordFeedback({ adjustmentRequestId, responderId, response }) {
        const existing = sessions.get(adjustmentRequestId) ?? [];
        sessions.set(adjustmentRequestId, [...existing, { adjustmentRequestId, responderId, response, recordedAt: new Date() }]);
      },
      getFeedback: (id) => sessions.get(id) ?? [],
      isResolved: (id) => (sessions.get(id) ?? []).length > 0,
    };
  };

  // ── D. Goal 상태 ──────────────────────────────────────────────────────────────

  const createGoalTracker = (missionGoals, sessionStore) => {
    const stepStatuses = {};
    missionGoals.forEach(g => { stepStatuses[g.id] = 'planned'; });

    const setGoalStatus = (goalId, status) => { stepStatuses[goalId] = status; };

    const getGoalWorkspace = () => {
      const goals = missionGoals.map(g => ({
        ...g,
        status: stepStatuses[g.id] ?? 'planned',
        isDecisionPending: stepStatuses[g.id] === 'decision_pending',
        isFulfilled: stepStatuses[g.id] === 'fulfilled',
      }));
      const allFulfilled = goals.every(g => g.isFulfilled);
      const anyDecisionPending = goals.some(g => g.isDecisionPending);
      const anyExecuting = goals.some(g => ['executing', 'conducting'].includes(stepStatuses[g.id]));

      let missionStatus = 'planned';
      if (allFulfilled) missionStatus = 'fulfilled';
      else if (anyDecisionPending) missionStatus = 'decision_pending';
      else if (anyExecuting) missionStatus = 'executing';

      return { goals, missionStatus };
    };

    return { setGoalStatus, getGoalWorkspace };
  };

  // ── E. Report 서비스 ──────────────────────────────────────────────────────────

  const createReportService = () => {
    const events = [];
    const state = { initialized: false, sections: [], snapshots: [], reviewSessions: [] };

    const appendEvent = (type, data) => {
      events.push({ id: uid('evt'), type, data, occurredAt: new Date() });
    };

    return {
      initialize({ reportId, missionId, title }) {
        appendEvent('report.initialized', { reportId, missionId, title });
        state.initialized = true;
        state.reportId = reportId;
        state.missionId = missionId;
        state.title = title;
      },

      captureOutline({ sections }) {
        if (!state.initialized) throw new Error('Report not initialized');
        appendEvent('report.outline_captured', { sections });
        state.sections = sections;
      },

      captureWorkflowSnapshot({ goalId, goalTitle, agentId, stepResults }) {
        const snapshot = { id: uid('snap'), goalId, goalTitle, agentId, stepResults, capturedAt: new Date() };
        appendEvent('report.workflow_snapshot_captured', snapshot);
        state.snapshots.push(snapshot);
        return snapshot;
      },

      openReviewSession({ sessionId, adjustmentId, question }) {
        appendEvent('report.review_session_opened', { sessionId, adjustmentId, question });
        const session = { id: sessionId, adjustmentId, question, feedbacks: [], decision: null, openedAt: new Date() };
        state.reviewSessions.push(session);
        return session;
      },

      recordFeedback({ sessionId, feedback }) {
        const session = state.reviewSessions.find(s => s.id === sessionId);
        if (session) {
          session.feedbacks.push({ ...feedback, recordedAt: new Date() });
          appendEvent('report.feedback_recorded', { sessionId, feedback });
        }
      },

      acceptDecision({ sessionId, decision }) {
        const session = state.reviewSessions.find(s => s.id === sessionId);
        if (session) {
          session.decision = { ...decision, decidedAt: new Date() };
          appendEvent('report.decision_accepted', { sessionId, decision });
        }
      },

      submitWorkspaceResult() {
        appendEvent('report.workspace_result_submitted', { submittedAt: new Date() });
        state.completed = true;
      },

      getEvents: () => [...events],
      getState: () => ({ ...state }),
    };
  };

  // ── F. Tracker 서비스 ─────────────────────────────────────────────────────────

  const createTrackerService = (reportService) => {
    return {
      getProvenancePath({ goalId }) {
        const state = reportService.getState();
        const snapshot = state.snapshots.find(s => s.goalId === goalId);
        if (!snapshot) return null;

        return {
          reportId: state.reportId,
          missionId: state.missionId,
          goalId,
          goalTitle: snapshot.goalTitle,
          agentId: snapshot.agentId,
          stepResults: snapshot.stepResults,
          capturedAt: snapshot.capturedAt,
          evidence: snapshot.stepResults?.map(sr => ({
            stepId: sr.stepId,
            content: sr.result?.slice(0, 100) + '...',
          })) ?? [],
        };
      },

      getMissionTimeline() {
        const events = reportService.getEvents();
        return events.map(e => ({
          id: e.id,
          type: e.type,
          summary: getEventSummary(e),
          occurredAt: e.occurredAt,
        }));
      },

      getReviewHistory() {
        const state = reportService.getState();
        return state.reviewSessions.map(session => ({
          sessionId: session.id,
          adjustmentId: session.adjustmentId,
          question: session.question,
          feedbacks: session.feedbacks,
          decision: session.decision,
          resolved: session.decision !== null,
          openedAt: session.openedAt,
        }));
      },
    };
  };

  const getEventSummary = (event) => {
    switch (event.type) {
      case 'report.initialized': return `보고서 초기화: "${event.data.title}"`;
      case 'report.outline_captured': return `목차 확정: ${event.data.sections?.length ?? 0}개 섹션`;
      case 'report.workflow_snapshot_captured': return `워크플로우 스냅샷: ${event.data.goalTitle}`;
      case 'report.review_session_opened': return `검토 세션 시작: ${event.data.question?.slice(0, 40)}...`;
      case 'report.feedback_recorded': return `피드백 기록`;
      case 'report.decision_accepted': return `결정 확정`;
      case 'report.workspace_result_submitted': return `작업 결과 제출 완료`;
      default: return event.type;
    }
  };

  // ── G. 이력 트레이스 ─────────────────────────────────────────────────────────

  const createHistoryTracer = (docFixtures, reportService, trackerService) => {
    const traces = [];

    const addTrace = (trace) => { traces.push({ ...trace, id: uid('trace'), addedAt: new Date() }); };

    return {
      recordMissionDeployment({ docId, missionId, missionTitle }) {
        addTrace({
          kind: 'mission',
          docId, missionId,
          title: `미션 배포: ${missionTitle}`,
          summary: `문서에서 미션이 배포되었습니다.`,
          status: 'deployed',
        });
      },

      recordGoalExecution({ docId, missionId, goalId, goalTitle, agentId }) {
        addTrace({
          kind: 'goal',
          docId, missionId, goalId,
          title: `목표 실행: ${goalTitle}`,
          summary: `${agentId} 에이전트가 작업을 수행했습니다.`,
          status: 'executing',
          agentId,
        });
      },

      recordWorkflowOutput({ docId, missionId, goalId, goalTitle, output }) {
        const provenance = trackerService.getProvenancePath({ goalId });
        addTrace({
          kind: 'output',
          docId, missionId, goalId,
          title: `산출물 생성: ${goalTitle}`,
          summary: output?.slice(0, 120) ?? '',
          status: 'output',
          provenance,
        });
      },

      recordFeedback({ docId, missionId, goalId, question, decision }) {
        addTrace({
          kind: 'feedback',
          docId, missionId, goalId,
          title: `조정 결정: ${decision}`,
          summary: `질문: ${question}`,
          status: 'resolved',
        });
      },

      getTraces: () => [...traces],
      getTracesForMission: (missionId) => traces.filter(t => t.missionId === missionId),
      getTracesForDoc: (docId) => traces.filter(t => t.docId === docId),
    };
  };

  // ── OpenAI API 직접 호출 (브라우저 fetch) ────────────────────────────────────

  const createOpenAIClient = (apiKey, model = 'gpt-4o-mini') => {
    const chat = async (messages, options = {}) => {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          max_tokens: options.maxTokens ?? 600,
          temperature: options.temperature ?? 0.7,
          stream: false,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`OpenAI API error: ${error.error?.message ?? response.statusText}`);
      }

      const data = await response.json();
      return data.choices[0]?.message?.content ?? '';
    };

    const streamChat = async (messages, onDelta, options = {}) => {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          max_tokens: options.maxTokens ?? 800,
          temperature: options.temperature ?? 0.7,
          stream: true,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`OpenAI API error: ${error.error?.message ?? response.statusText}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter(line => line.startsWith('data: '));

        for (const line of lines) {
          const data = line.slice(6);
          if (data === '[DONE]') break;
          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content ?? '';
            if (delta) {
              fullContent += delta;
              onDelta(delta, fullContent);
            }
          } catch (_) { /* ignore parse errors */ }
        }
      }

      return fullContent;
    };

    return { chat, streamChat };
  };

  // ── AI 실행 (InstructionProcessor 역할) ──────────────────────────────────────

  const createAIProcessor = (apiKey, model, reportService, goalTracker, historyTracer, selectedMission, selectedDoc, getStreamObserver) => {
    let pendingAdjustments = new Map();
    let currentExecRef = null;

    const buildSystemPrompt = (agentDef, goal) => [
      `당신은 "${agentDef.name}" 에이전트입니다.`,
      `역할: ${agentDef.role}`,
      `현재 작업 목표: ${goal?.title ?? '사용자 지시 처리'}`,
      `지침:\n${agentDef.instructions}`,
      '작업 결과를 한국어로 명확하고 구체적으로 작성하세요.',
      '응답은 마크다운 형식으로 구성하세요.',
    ].join('\n\n');

    const conductSingle = async (execution, memory, handle, agentDef) => {
      const client = createOpenAIClient(apiKey, model);
      const lastTurn = [...memory.turns].reverse().find(t => t.role === 'participant');
      const instruction = lastTurn?.content ?? '';

      const messages = [
        { role: 'system', content: buildSystemPrompt(agentDef ?? TEAM_AGENTS[0], null) },
        ...memory.turns.slice(-6).map(t => ({
          role: t.role === 'participant' ? 'user' : 'assistant',
          content: t.content,
        })),
      ];

      try {
        const content = await client.chat(messages);
        handle({
          kind: 'reply_delivered',
          exchange: {
            id: execution.exchangeId,
            channelId: execution.channelId,
            instruction: { id: execution.exchangeId + '-instr', content: instruction, authorId: 'user', context: {}, sentAt: new Date() },
            reply: { content, executionId: execution.id, receivedAt: new Date() },
            status: 'completed',
          },
        });
      } catch (err) {
        handle({ kind: 'execution_failed', executionId: execution.id, reason: err.message });
      }
    };

    const conductPlan = async (execution, recipe, memory, handle) => {
      if (!recipe) {
        const agentDef = TEAM_AGENTS[0];
        await conductSingle(execution, memory, handle, agentDef);
        return;
      }

      currentExecRef = { execution, handle };
      const client = createOpenAIClient(apiKey, model);
      const lastTurn = [...memory.turns].reverse().find(t => t.role === 'participant');
      const userGoal = lastTurn?.content ?? '';

      // 즉시: plan_proposed
      const planSteps = recipe.steps.map((step, i) => ({
        id: step.id, label: step.instructions?.slice(0, 50) ?? step.id,
        agent: step.agentKind ?? 'spec',
        complexity: 2, status: 'pending',
        requiredApproval: step.requiredApproval ?? false,
        dependsOn: step.dependsOn ?? (i > 0 ? [recipe.steps[i - 1].id] : []),
      }));

      handle({
        kind: 'plan_proposed',
        plan: {
          kind: 'plan', id: execution.id,
          channelId: execution.channelId, exchangeId: execution.exchangeId,
          title: recipe.title, description: recipe.description,
          steps: planSteps, progress: { concluded: 0, total: planSteps.length },
          status: 'awaiting-approval', conductedAt: new Date(),
        },
      });

      goalTracker.setGoalStatus(recipe.steps[0]?.id, 'executing');

      // 단계별 실행
      const stepResults = [];
      for (const step of recipe.steps) {
        const agentDef = TEAM_AGENTS.find(a => a.id === step.agentKind) ?? TEAM_AGENTS[0];

        // requiredApproval 단계: 조정 요청
        if (step.requiredApproval) {
          const adjustmentId = `adj-${execution.id}-${step.id}`;

          // Report: 검토 세션 열기
          const sessionId = uid('sess');
          reportService.openReviewSession({
            sessionId,
            adjustmentId,
            question: `"${step.instructions?.slice(0, 60)}" — 진행 방향을 선택해주세요`,
          });
          historyTracer.recordGoalExecution({
            docId: selectedDoc.docId,
            missionId: selectedMission.id,
            goalId: step.id,
            goalTitle: step.instructions?.slice(0, 40) ?? step.id,
            agentId: agentDef.id,
          });

          handle({
            kind: 'coordination_requested',
            adjustment: {
              id: adjustmentId, executionId: execution.id, stepId: step.id,
              question: `"${step.instructions?.slice(0, 60)}" — 진행 방향을 선택해주세요`,
              kind: 'single_select', blocking: true,
              options: [
                { id: 'proceed', label: '현재 방향으로 진행', description: '에이전트가 계획대로 진행합니다' },
                { id: 'revise', label: '방향 재검토 요청', description: '에이전트에게 재검토를 요청합니다' },
              ],
              requestedAt: new Date(),
            },
          });

          goalTracker.setGoalStatus(step.id, 'decision_pending');

          // 조정 응답 대기
          await new Promise(resolve => { pendingAdjustments.set(adjustmentId, resolve); });

          // 피드백 기록
          const feedback = { authorId: 'user-1', body: '승인합니다', status: 'decision' };
          reportService.recordFeedback({ sessionId, feedback });
          reportService.acceptDecision({ sessionId, decision: { selectedOptionId: 'proceed', rationale: '사용자 승인' } });
          historyTracer.recordFeedback({
            docId: selectedDoc.docId,
            missionId: selectedMission.id,
            goalId: step.id,
            question: `${step.instructions?.slice(0, 40)}...`,
            decision: '진행 승인',
          });

          goalTracker.setGoalStatus(step.id, 'executing');
        }

        // AI 실행
        handle({ kind: 'step_executing', executionId: execution.id, stepId: step.id, agentId: agentDef.id });
        const obs = getStreamObserver?.();
        if (obs) obs({ type: 'start', stepId: step.id, agentId: agentDef.id });

        try {
          const messages = [
            {
              role: 'system',
              content: buildSystemPrompt(agentDef, { title: step.instructions }),
            },
            {
              role: 'user',
              content: `다음 작업을 수행해주세요:\n\n${step.instructions}\n\n사용자 목표: ${userGoal}`,
            },
          ];

          let result;
          if (obs) {
            result = await client.streamChat(messages, (delta, full) => {
              obs({ type: 'delta', stepId: step.id, agentId: agentDef.id, delta, full });
            }, { maxTokens: 500 });
            obs({ type: 'done', stepId: step.id, agentId: agentDef.id, result });
          } else {
            result = await client.chat(messages, { maxTokens: 500 });
          }
          stepResults.push({ stepId: step.id, result });

          // Report: 워크플로우 스냅샷 기록
          reportService.captureWorkflowSnapshot({
            goalId: step.id,
            goalTitle: step.instructions?.slice(0, 40) ?? step.id,
            agentId: agentDef.id,
            stepResults: [{ stepId: step.id, result }],
          });

          historyTracer.recordWorkflowOutput({
            docId: selectedDoc.docId,
            missionId: selectedMission.id,
            goalId: step.id,
            goalTitle: step.instructions?.slice(0, 40) ?? step.id,
            output: result,
          });
        } catch (_) { /* 단계 실패 무시 */ }

        goalTracker.setGoalStatus(step.id, 'fulfilled');
        handle({ kind: 'step_concluded', executionId: execution.id, stepId: step.id });
      }

      // Report: 작업 완료
      reportService.submitWorkspaceResult();
      currentExecRef = null;
    };

    const resolveAdjustment = (adjustmentId) => {
      const resolver = pendingAdjustments.get(adjustmentId);
      if (resolver) {
        resolver();
        pendingAdjustments.delete(adjustmentId);
      }
    };

    return { conductSingle, conductPlan, resolveAdjustment };
  };

  // ── 메인 세션 팩토리 ──────────────────────────────────────────────────────────

  const createDemoSession = (apiKey, model = 'gpt-4o-mini') => {
    // 저장소 초기화
    const agentRepo = createAgentRepo();
    const declRepo = createWorkflowDeclRepo();
    const channelRepo = createChannelRepo();
    const convRepo = createConvRepo();
    const memRepo = createMemoryRepo();
    const execRepo = createExecutionRepo();
    const sessionStore = createShareSessionStore();
    const reportService = createReportService();

    // 선택된 미션/문서 (데모 기본값)
    let selectedDoc = FIXTURE_MISSIONS['doc-payment-prd'];
    let selectedMission = selectedDoc.missions[0];

    const goalTracker = createGoalTracker(selectedMission.goals, sessionStore);
    const trackerService = createTrackerService(reportService);
    const historyTracer = createHistoryTracer(FIXTURE_MISSIONS, reportService, trackerService);

    let aiProcessor = null;

    const getProcessor = () => {
      if (!aiProcessor) {
        aiProcessor = createAIProcessor(
          apiKey, model, reportService, goalTracker,
          historyTracer, selectedMission, selectedDoc,
          () => sessionStreamObserver,
        );
      }
      return aiProcessor;
    };

    // 스트리밍 옵저버 (미션 변경 시에도 유지)
    let sessionStreamObserver = null;

    // 구독자 관리
    const subscribers = [];
    const notify = () => subscribers.forEach(fn => fn(getState()));

    // ── Step 1: 에이전트 설정 ──
    const setupAgents = () => {
      TEAM_AGENTS.forEach(a => agentRepo.save(a));
      TEAM_WORKFLOWS.forEach(w => declRepo.save(w));
      notify();
      return { agents: agentRepo.findAll(), workflows: declRepo.findAll() };
    };

    // ── Step 2: 문서 및 미션 선택 ──
    const selectMission = (docId, missionId) => {
      const fixture = FIXTURE_MISSIONS[docId];
      if (!fixture) throw new Error(`Document not found: ${docId}`);
      const mission = fixture.missions.find(m => m.id === missionId);
      if (!mission) throw new Error(`Mission not found: ${missionId}`);

      selectedDoc = fixture;
      selectedMission = mission;
      aiProcessor = null; // 미션 변경 시 프로세서 재생성

      notify();
      return { doc: fixture, mission };
    };

    // ── Step 3: 미션 배포 → Report 초기화 ──
    const deployMission = () => {
      const reportId = uid('report');

      // Report 초기화 (Q2 답변: 미션 배포 시 자동)
      reportService.initialize({
        reportId,
        missionId: selectedMission.id,
        title: `${selectedMission.title} — 실행 보고서`,
      });

      // Report 목차 (Goals → Sections)
      reportService.captureOutline({
        sections: selectedMission.goals.map(g => ({
          id: g.id,
          goalId: g.id,
          title: g.title,
          category: g.category,
        })),
      });

      // History 트레이스 기록
      historyTracer.recordMissionDeployment({
        docId: selectedDoc.docId,
        missionId: selectedMission.id,
        missionTitle: selectedMission.title,
      });

      notify();
      return { reportId, missionId: selectedMission.id };
    };

    // ── Step 4: 채팅 채널 개설 ──
    const openChannel = (workflowRef) => {
      const ch = openedChannel(uid('ch'), 'concurrent', {
        purpose: `${selectedMission.title} — AI 협업 채널`,
        workflowRef: workflowRef ?? TEAM_WORKFLOWS[0]?.id,
      });
      channelRepo.save(ch);
      convRepo.save(createConversation(ch.id));
      memRepo.save(createMemory(ch.id));
      notify();
      return ch;
    };

    // ── Step 5: 지시 전송 (real AI) ──
    const sendInstruction = async (channelId, content) => {
      const channel = channelRepo.findById(channelId);
      if (!channel) throw new Error(`Channel not found: ${channelId}`);

      const processor = getProcessor();
      const ids = {
        childChannelId: uid('ch-child'),
        exchangeId: uid('exch'),
        executionId: uid('exec'),
      };

      const parentMemory = memRepo.findByChannel(channelId);
      const childSnapshot = forkContextFor(parentMemory, ids.childChannelId);
      const childChannel = openedChannel(ids.childChannelId, 'concurrent', {
        parentChannelId: channelId,
        workflowRef: channel.workflowRef,
      });
      channelRepo.save(childChannel);
      memRepo.save(childSnapshot);
      convRepo.save(createConversation(ids.childChannelId));

      const instruction = { id: uid('instr'), content, authorId: 'user-1', sentAt: new Date(), context: { workflowRef: channel.workflowRef } };
      const exchange = { id: ids.exchangeId, channelId: ids.childChannelId, instruction, status: 'awaiting' };
      convRepo.addExchange(ids.childChannelId, exchange);
      convRepo.addMessage(ids.childChannelId, {
        id: uid('msg'), channelId: ids.childChannelId, authorId: 'user-1',
        role: 'participant', kind: 'instruction', content,
        exchangeId: ids.exchangeId, postedAt: new Date(),
      });

      memRepo.recordTurn(ids.childChannelId, { role: 'participant', content, exchangeId: ids.exchangeId, recordedAt: new Date() });

      const execution = {
        kind: 'plan', id: ids.executionId,
        channelId: ids.childChannelId, exchangeId: exchange.id,
        title: '', description: '', status: 'pending',
        steps: [], progress: { concluded: 0, total: 0 },
        workflowRef: channel.workflowRef, conductedAt: new Date(),
      };
      execRepo.save(execution);

      // WorkflowRegistry: 선택된 미션의 목표들로 레시피 구성
      const recipe = {
        id: channel.workflowRef,
        title: selectedMission.title,
        description: `${selectedMission.goals.length}개 목표 실행`,
        steps: selectedMission.goals.map(g => ({
          id: g.id,
          agentKind: g.agent ?? 'spec',
          instructions: g.title,
          tools: [],
          requiredApproval: g.order === 2, // 2번째 목표마다 조정 요청
          dependsOn: [],
        })),
      };

      const memory = memRepo.findByChannel(ids.childChannelId);

      // 비동기 AI 실행
      processor.conductPlan(execution, recipe, memory, (event) => {
        if (event.kind === 'plan_proposed') {
          const proposed = { ...execution, ...event.plan, status: 'conducting' };
          execRepo.update(execution.id, proposed);
          convRepo.addMessage(ids.childChannelId, {
            id: uid('msg'), channelId: ids.childChannelId, authorId: 'system',
            role: 'assistant', kind: 'plan-card', content: '',
            executionId: execution.id, exchangeId: exchange.id, postedAt: new Date(),
          });
        } else if (event.kind === 'coordination_requested') {
          const current = execRepo.findById(execution.id);
          if (current?.kind === 'plan') {
            execRepo.update(execution.id, {
              ...current,
              steps: current.steps.map(s =>
                s.id === event.adjustment.stepId ? { ...s, status: 'awaiting-approval' } : s
              ),
            });
          }
          convRepo.addMessage(ids.childChannelId, {
            id: uid('msg'), channelId: ids.childChannelId, authorId: 'system',
            role: 'assistant', kind: 'coordination-card', content: '',
            adjustmentId: event.adjustment.id, exchangeId: exchange.id, postedAt: new Date(),
          });
        } else if (event.kind === 'step_executing') {
          const current = execRepo.findById(execution.id);
          if (current?.kind === 'plan') {
            execRepo.update(execution.id, {
              ...current,
              steps: current.steps.map(s =>
                s.id === event.stepId ? { ...s, status: 'executing', currentAgentId: event.agentId } : s
              ),
            });
          }
        } else if (event.kind === 'step_concluded') {
          const current = execRepo.findById(execution.id);
          if (current?.kind === 'plan') {
            const steps = current.steps.map(s =>
              s.id === event.stepId ? { ...s, status: 'concluded' } : s
            );
            const concluded = steps.filter(s => s.status === 'concluded').length;
            execRepo.update(execution.id, {
              ...current, steps,
              progress: { concluded, total: steps.length },
              status: concluded === steps.length ? 'concluded' : 'conducting',
            });
          }
        } else if (event.kind === 'reply_delivered') {
          const replied = { ...exchange, reply: event.exchange.reply, status: 'completed' };
          convRepo.settleExchange(ids.childChannelId, exchange.id, replied);
          memRepo.recordTurn(ids.childChannelId, {
            role: 'assistant', content: event.exchange.reply?.content ?? '',
            exchangeId: exchange.id, recordedAt: new Date(),
          });
        }
        notify();
      });

      notify();
      return { outcome: 'forked', childChannelId: ids.childChannelId, executionId: ids.executionId };
    };

    // ── Step 6: 조정 응답 제출 ──
    const submitAdjustment = (adjustmentId, optionId, responderId = 'user-1') => {
      sessionStore.recordFeedback({
        adjustmentRequestId: adjustmentId,
        responderId,
        response: { kind: 'option_selected', optionId },
      });
      getProcessor().resolveAdjustment(adjustmentId);
      notify();
    };

    // ── 상태 스냅샷 ──
    const getState = () => ({
      agents: agentRepo.findAll(),
      workflows: declRepo.findAll(),
      selectedDoc,
      selectedMission,
      availableDocs: Object.values(FIXTURE_MISSIONS).map(f => ({
        docId: f.docId,
        docTitle: f.docTitle,
        missions: f.missions,
      })),
      channels: channelRepo.findAll(),
      conversations: channelRepo.findAll().reduce((acc, ch) => {
        acc[ch.id] = convRepo.findByChannel(ch.id);
        return acc;
      }, {}),
      executions: channelRepo.findAll().reduce((acc, ch) => {
        acc[ch.id] = execRepo.findByChannel(ch.id);
        return acc;
      }, {}),
      goalWorkspace: goalTracker.getGoalWorkspace(),
      report: reportService.getState(),
      reportEvents: reportService.getEvents(),
      tracker: {
        timeline: trackerService.getMissionTimeline(),
        reviewHistory: trackerService.getReviewHistory(),
      },
      history: {
        traces: historyTracer.getTraces(),
        tracesByMission: historyTracer.getTracesForMission(selectedMission.id),
      },
    });

    const subscribe = (fn) => {
      subscribers.push(fn);
      fn(getState());
      return () => {
        const i = subscribers.indexOf(fn);
        if (i >= 0) subscribers.splice(i, 1);
      };
    };

    // 전체 시나리오 자동 실행
    const runFullScenario = async (onStep) => {
      onStep?.('agents');
      setupAgents();
      await delay(300);

      onStep?.('deploy');
      deployMission();
      await delay(400);

      onStep?.('channel');
      const ch = openChannel();
      await delay(300);

      onStep?.('instruction');
      const instrResult = await sendInstruction(ch.id, `${selectedMission.title}에 대한 작업을 진행해주세요. 각 목표를 순서대로 달성하고 결과물을 정리해주세요.`);
      onStep?.('executing', { childChannelId: instrResult.childChannelId });
    };

    return {
      // 단계별 액션
      setupAgents,
      selectMission,
      deployMission,
      openChannel,
      sendInstruction,
      submitAdjustment,
      // 상태 관련
      getState,
      subscribe,
      runFullScenario,
      // 스트리밍
      onStream: (fn) => { sessionStreamObserver = fn; },
      // 메타
      FIXTURE_MISSIONS,
      TEAM_AGENTS,
      TEAM_WORKFLOWS,
    };
  };

  return { createDemoSession, FIXTURE_MISSIONS, TEAM_AGENTS, TEAM_WORKFLOWS };
}));
