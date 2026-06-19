/**
 * chat · agent · goal 통합 데모 런타임
 * S1 시나리오: agent 선언 → chat 실행 → goal 상태 조회
 *
 * 번들러 없는 브라우저 환경에서 동작하도록 TypeScript 소스와 동일한 도메인 로직을
 * 순수 JS IIFE로 재구현한다.
 */
(function exposeCollabAgentChatGoalDemo(root, factory) {
  const demo = factory();
  if (typeof module === 'object' && module.exports) module.exports = demo;
  if (root) root.CollabAgentChatGoalDemo = demo;
}(typeof globalThis === 'object' ? globalThis : this, function createDemo() {
  'use strict';

  // ── helpers ─────────────────────────────────────────────────────────────────
  let _seq = 0;
  const uid = (p = 'id') => `${p}-${++_seq}-${Date.now().toString(36)}`;

  // ── A. Agent 도메인 ──────────────────────────────────────────────────────────

  const defaultWorkflowSpec    = { trigger: 'approved_event_only', context: 'recent_outputs', autoRoute: true };
  const defaultExecutionPolicy = { maxSessionWait: '4h', maxCoordination: 3 };

  const artifactsFor = (decl) => {
    const spec   = decl.spec;
    const policy = decl.policy;
    const script = [
      `workflow "${decl.id}" {`,
      `  from "${decl.fromAgentId}"`,
      `  to   "${decl.toAgentId}"`,
      ``,
      `  trigger    ${spec.trigger}`,
      `  context    ${spec.context}`,
      `  auto_route ${spec.autoRoute}`,
      ``,
      `  execution_policy {`,
      `    max_session_wait "${policy.maxSessionWait}"`,
      `    max_coordination ${policy.maxCoordination}`,
      `  }`,
      `}`,
    ].join('\n');
    return { workflowScript: script, markdownDoc: `# Workflow: ${decl.id}\n> ${decl.fromAgentId} → ${decl.toAgentId}` };
  };

  const agentDefined = (id, tier, name, role, baseAgentId) => ({
    id, tier, name, role, baseAgentId,
    scope: [], instructions: '', skills: [], mcps: [], initScript: '',
  });

  const flowDeclared = (id, fromAgentId, toAgentId, handoff, spec, policy) => {
    const decl = {
      id, fromAgentId, toAgentId, handoff,
      spec:   { ...defaultWorkflowSpec,    ...(spec   ?? {}) },
      policy: { ...defaultExecutionPolicy, ...(policy ?? {}) },
      artifacts: { workflowScript: '', markdownDoc: '' },
    };
    return { ...decl, artifacts: artifactsFor(decl) };
  };

  // ── A. Agent In-Memory Repos ─────────────────────────────────────────────────

  const createAgentRepo = () => {
    const store = new Map();
    return {
      findById:         (id)    => store.get(id),
      findAll:          ()      => [...store.values()],
      findByTier:       (tier)  => [...store.values()].filter(a => a.tier === tier),
      findByBaseAgent:  (base)  => [...store.values()].filter(a => a.baseAgentId === base),
      save:             (agent) => { store.set(agent.id, agent); return agent; },
    };
  };

  const createDeclRepo = () => {
    const store = new Map();
    return {
      findById:  (id)   => store.get(id),
      findAll:   ()     => [...store.values()],
      save:      (decl) => { store.set(decl.id, decl); return decl; },
    };
  };

  // ── B. Chat 도메인 ────────────────────────────────────────────────────────────

  const policyOf = (mode) => ({
    realtime: 'none', comment: 'none', sequential: 'block', concurrent: 'fork',
  }[mode] ?? 'none');

  const openedChannel = (id, mode, options = {}) => ({
    id, mode, policy: policyOf(mode), status: 'open',
    purpose: options.purpose ?? null,
    workflowRef: options.workflowRef ?? null,
    parentChannelId: options.parentChannelId ?? null,
    openedAt: new Date(),
  });

  const canAccept = (ch) => ch.policy !== 'none' && ch.status === 'open';

  const createConversation = (channelId) => ({ channelId, messages: [], exchanges: [] });
  const createMemory       = (channelId) => ({ kind: 'sequential', channelId, turns: [] });

  const instructionReceived = (id, channelId, instruction) => ({
    id, channelId, instruction, reply: null, status: 'awaiting',
  });

  const replyDelivered = (exchange, reply) => ({ ...exchange, reply, status: 'completed' });

  const createSingleExecution = (id, channelId, exchangeId) => ({
    kind: 'single', id, channelId, exchangeId, status: 'conducting', conductedAt: new Date(),
  });

  const createPlanExecution = (id, channelId, exchangeId, options = {}) => ({
    kind: 'plan', id, channelId, exchangeId,
    title: '', description: '', status: 'pending',
    steps: [], progress: { concluded: 0, total: 0 },
    workflowRef: options.workflowRef ?? null,
    conductedAt: new Date(),
  });

  const planProposed = (execution, draft) => ({
    ...execution,
    status: 'conducting',
    title: draft.title ?? '',
    description: draft.description ?? '',
    steps: (draft.steps ?? []).map(s => ({
      id: s.id, label: s.label ?? s.id,
      agent: s.agentKind ?? s.agent ?? 'spec',
      complexity: s.complexity ?? 2,
      status: 'pending',
      requiredApproval: s.requiredApproval ?? false,
      dependsOn: s.dependsOn ?? [],
    })),
    progress: { concluded: 0, total: (draft.steps ?? []).length },
  });

  const coordinationRequested = (execution, stepId) => ({
    ...execution,
    status: 'awaiting-approval',
    steps: execution.steps.map(s =>
      s.id === stepId ? { ...s, status: 'awaiting-approval' } : s
    ),
  });

  const coordinationResolvedAt = (execution, stepId) => ({
    ...execution,
    status: 'conducting',
    steps: execution.steps.map(s =>
      s.id === stepId ? { ...s, status: 'conducting' } : s
    ),
  });

  const stepConcluded = (execution, stepId) => {
    const steps = execution.steps.map(s =>
      s.id === stepId ? { ...s, status: 'concluded' } : s
    );
    const concluded = steps.filter(s => s.status === 'concluded').length;
    return {
      ...execution,
      steps,
      progress: { concluded, total: steps.length },
      status: concluded === steps.length ? 'concluded' : 'conducting',
    };
  };

  // Message factories
  const instructionPosted = (id, channelId, authorId, content, exchangeId) => ({
    id, channelId, authorId, role: 'participant', kind: 'instruction',
    content, exchangeId, postedAt: new Date(),
  });
  const thinkingPosted = (id, channelId, exchangeId) => ({
    id, channelId, authorId: 'system', role: 'assistant', kind: 'thinking',
    content: '', exchangeId, postedAt: new Date(),
  });
  const replyPosted = (thinking, content) => ({
    ...thinking, kind: 'reply', content, postedAt: new Date(),
  });
  const planCardPosted = (id, channelId, executionId, exchangeId) => ({
    id, channelId, authorId: 'system', role: 'assistant', kind: 'plan-card',
    content: '', executionId, exchangeId, postedAt: new Date(),
  });
  const coordinationCardPosted = (id, channelId, adjustmentId, exchangeId) => ({
    id, channelId, authorId: 'system', role: 'assistant', kind: 'coordination-card',
    content: '', adjustmentId, exchangeId, postedAt: new Date(),
  });
  const noticePosted = (id, channelId, content) => ({
    id, channelId, authorId: 'system', role: 'system', kind: 'notice',
    content, postedAt: new Date(),
  });

  const forkContextFor = (memory, childId) => ({
    kind: 'snapshot', channelId: childId, inheritedFrom: memory.channelId,
    capturedAt: new Date(), turns: [...(memory.turns ?? [])],
  });

  // ── B. Chat In-Memory Repos ──────────────────────────────────────────────────

  const createChannelRepo = () => {
    const store = new Map();
    return {
      save:               (ch)          => { store.set(ch.id, ch); },
      update:             (id, patch)   => { const ch = store.get(id); if (ch) store.set(id, { ...ch, ...patch }); },
      findById:           (id)          => store.get(id),
      findAll:            ()            => [...store.values()],
      findForkedChannels: (parentId)    => [...store.values()].filter(c => c.parentChannelId === parentId),
    };
  };

  const createConvRepo = () => {
    const store = new Map();
    return {
      save:             (conv)                       => { store.set(conv.channelId, conv); },
      findByChannel:    (id)                         => store.get(id) ?? createConversation(id),
      addMessage:       (channelId, msg)             => {
        const c = store.get(channelId) ?? createConversation(channelId);
        store.set(channelId, { ...c, messages: [...c.messages, msg] });
      },
      substituteMessage: (channelId, msgId, repl)   => {
        const c = store.get(channelId); if (!c) return;
        store.set(channelId, { ...c, messages: c.messages.map(m => m.id === msgId ? repl : m) });
      },
      addExchange:      (channelId, exch)            => {
        const c = store.get(channelId) ?? createConversation(channelId);
        store.set(channelId, { ...c, exchanges: [...c.exchanges, exch] });
      },
      settleExchange:   (channelId, exchId, patch)   => {
        const c = store.get(channelId); if (!c) return;
        store.set(channelId, { ...c, exchanges: c.exchanges.map(e => e.id === exchId ? { ...e, ...patch } : e) });
      },
    };
  };

  const createMemoryRepo = () => {
    const store = new Map();
    return {
      save:          (mem)          => { store.set(mem.channelId, mem); },
      findByChannel: (id)           => store.get(id) ?? createMemory(id),
      recordTurn:    (channelId, t) => {
        const m = store.get(channelId) ?? createMemory(channelId);
        store.set(channelId, { ...m, turns: [...m.turns, t] });
      },
    };
  };

  const createExecutionRepo = () => {
    const store = new Map();
    return {
      save:          (exec)        => { store.set(exec.id, exec); },
      update:        (id, patch)   => { const e = store.get(id); if (e) store.set(id, { ...e, ...patch }); },
      findById:      (id)          => store.get(id),
      findByChannel: (channelId)   => [...store.values()].filter(e => e.channelId === channelId),
    };
  };

  // D4 파이프라인 — InMemoryShareSessionStore
  const createShareSessionStore = () => {
    const sessions = new Map();
    return {
      recordFeedback({ adjustmentRequestId, responderId, response }) {
        const existing = sessions.get(adjustmentRequestId) ?? [];
        sessions.set(adjustmentRequestId, [...existing,
          { adjustmentRequestId, responderId, response, recordedAt: new Date() },
        ]);
      },
      getFeedback:   (id)  => sessions.get(id) ?? [],
      isResolved:    (id)  => (sessions.get(id) ?? []).length > 0,
      getAllResolved: ()    => new Map(sessions),
    };
  };

  // ── C. Demo WorkflowRegistry (Goal ACL) ──────────────────────────────────────
  //
  // S1 시나리오 고정 워크플로우: spec-agent (분석) → code-agent (구현) → code-agent (검증)
  // Phase 3(SDK 연동) 시 agent.WorkflowDeclaration 기반으로 교체한다.

  const DEMO_WORKFLOW_DEF = {
    id: 'wf-error-policy',
    title: '에러 정책 수립 워크플로우',
    description: 'spec 에이전트가 분석 → code 에이전트가 구현 → 검증',
    steps: [
      { id: 'step-analysis',      agentKind: 'spec', instructions: '에러 케이스를 분석하고 정책 후보를 도출한다.',    tools: [], requiredApproval: false, dependsOn: [] },
      { id: 'step-code-direction',agentKind: 'code', instructions: '선택된 정책으로 코드 구현 방향을 결정한다.',      tools: [], requiredApproval: true,  dependsOn: ['step-analysis'] },
      { id: 'step-validation',    agentKind: 'code', instructions: '구현 결과를 검증하고 에러 처리 커버리지를 확인한다.', tools: [], requiredApproval: false, dependsOn: ['step-code-direction'] },
    ],
  };

  const createDemoRegistry = () => ({
    findDefinition: (workflowId) => workflowId === DEMO_WORKFLOW_DEF.id ? DEMO_WORKFLOW_DEF : undefined,
  });

  // ── D. Demo GoalState Tracker ────────────────────────────────────────────────
  //
  // PreparedDocumentGraph 없이 demo 시나리오 상태를 직접 추적한다.
  // SubmitAdjustment → sessionStore → goalState 반영 (D4 파이프라인)

  const DEMO_ADJUSTMENT = {
    id: 'adj-code-direction',
    stepId: 'step-code-direction',
    blocking: true,
    question: '에러 처리 코드 구현 전략을 선택해주세요',
    options: [
      { id: 'server-side', label: 'Server-side 처리',    description: '보안 우수, 구현 복잡도 높음' },
      { id: 'hybrid',      label: '하이브리드 (권장)',    description: '클라이언트 검증 + 서버 확인 병행' },
      { id: 'client-side', label: 'Client-side 우선',    description: '응답성 좋음, 서버 부하 최소' },
    ],
  };

  const createGoalTracker = (sessionStore) => {
    const stepStatuses = {
      'step-analysis':       'planned',
      'step-code-direction': 'planned',
      'step-validation':     'planned',
    };

    const setStepStatus = (stepId, status) => { stepStatuses[stepId] = status; };

    const getGoalState = () => {
      const resolved = sessionStore.isResolved(DEMO_ADJUSTMENT.id);
      const feedback  = sessionStore.getFeedback(DEMO_ADJUSTMENT.id);

      const effectiveStatuses = { ...stepStatuses };
      if (resolved && effectiveStatuses['step-code-direction'] === 'waiting_feedback') {
        effectiveStatuses['step-code-direction'] = 'executing';
      }

      const allDone        = Object.values(effectiveStatuses).every(s => s === 'done' || s === 'fulfilled');
      const anyWaiting     = Object.values(effectiveStatuses).some(s => s === 'waiting_feedback') && !resolved;
      const anyExecuting   = Object.values(effectiveStatuses).some(s => s === 'executing' || s === 'running');

      let status = 'planned';
      if (allDone) status = 'fulfilled';
      else if (anyWaiting) status = 'decision_pending';
      else if (anyExecuting || Object.values(effectiveStatuses).some(s => s === 'done')) status = 'executing';

      return {
        status,
        steps: DEMO_WORKFLOW_DEF.steps.map(s => ({
          id: s.id,
          agentKind: s.agentKind,
          label: s.instructions.slice(0, 28) + '…',
          status: effectiveStatuses[s.id] ?? 'planned',
        })),
        pendingAdjustment: (!resolved && effectiveStatuses['step-code-direction'] === 'waiting_feedback')
          ? { ...DEMO_ADJUSTMENT, feedback } : null,
        feedback: resolved ? feedback : [],
      };
    };

    return { setStepStatus, getGoalState };
  };

  // ── E. Demo InstructionProcessor ────────────────────────────────────────────
  //
  // 실제 AI SDK 없이 타이머 기반으로 S1 시나리오를 시뮬레이션한다.
  //
  // conductPlan 흐름:
  //   즉시      → plan_proposed (3 steps)
  //   +1200ms  → step_concluded(step-analysis) → goal: executing
  //   +800ms   → coordination_requested(step-code-direction) → goal: decision_pending
  //   resumeAfterAdjustment() 호출 시:
  //   +1000ms  → step_concluded(step-code-direction) → goal: executing
  //   +1200ms  → step_concluded(step-validation)     → goal: fulfilled

  const createDemoInstructionProcessor = (goalTracker, onStateChange) => {
    let currentHandle   = null;
    let currentExecId   = null;
    const timers        = [];

    const clearTimers = () => { timers.forEach(clearTimeout); timers.length = 0; };

    const conductSingle = (execution, memory, handle) => {
      currentHandle  = handle;
      currentExecId  = execution.id;
      goalTracker.setStepStatus('step-analysis', 'executing');
      onStateChange();
      const t = setTimeout(() => {
        goalTracker.setStepStatus('step-analysis', 'done');
        handle({ kind: 'reply_delivered', exchange: {
          id: execution.exchangeId, channelId: execution.channelId,
          status: 'completed',
          reply: { content: '분석이 완료되었습니다. 에러 케이스 목록을 정리했습니다.', executionId: execution.id, receivedAt: new Date() },
        }});
        onStateChange();
      }, 1800);
      timers.push(t);
    };

    const conductPlan = (execution, recipe, memory, handle) => {
      currentHandle = handle;
      currentExecId = execution.id;
      const steps   = (recipe ?? DEMO_WORKFLOW_DEF).steps;

      // 즉시: plan_proposed
      handle({
        kind: 'plan_proposed',
        plan: {
          title:       'AI 에러 정책 수립 계획',
          description: 'spec → code 에이전트 협업 플로우',
          steps:       steps.map((s, i) => ({
            id:              s.id,
            label:           s.instructions?.slice(0, 24) + '…' ?? s.id,
            agent:           s.agentKind ?? 'spec',
            agentKind:       s.agentKind ?? 'spec',
            complexity:      2,
            status:          i === 0 ? 'conducting' : 'pending',
            requiredApproval: s.requiredApproval ?? false,
            dependsOn:       s.dependsOn ?? (i > 0 ? [steps[i - 1].id] : []),
          })),
        },
      });
      goalTracker.setStepStatus('step-analysis', 'executing');
      onStateChange();

      // +1200ms: step-analysis 완료
      const t1 = setTimeout(() => {
        goalTracker.setStepStatus('step-analysis', 'done');
        handle({ kind: 'step_concluded', executionId: execution.id, stepId: steps[0].id });
        goalTracker.setStepStatus('step-code-direction', 'executing');
        onStateChange();

        // +800ms: coordination_requested (blocking)
        const t2 = setTimeout(() => {
          goalTracker.setStepStatus('step-code-direction', 'waiting_feedback');
          handle({
            kind:       'coordination_requested',
            adjustment: {
              id:          DEMO_ADJUSTMENT.id,
              executionId: execution.id,
              stepId:      steps[1].id,
              question:    DEMO_ADJUSTMENT.question,
              kind:        'single_select',
              blocking:    true,
              options:     DEMO_ADJUSTMENT.options,
              requestedAt: new Date(),
            },
          });
          onStateChange();
        }, 800);
        timers.push(t2);
      }, 1200);
      timers.push(t1);
    };

    const resumeAfterAdjustment = () => {
      if (!currentHandle || !currentExecId) return;
      const handle  = currentHandle;
      const execId  = currentExecId;
      const steps   = DEMO_WORKFLOW_DEF.steps;

      goalTracker.setStepStatus('step-code-direction', 'executing');
      onStateChange();

      const t1 = setTimeout(() => {
        goalTracker.setStepStatus('step-code-direction', 'done');
        handle({ kind: 'step_concluded', executionId: execId, stepId: steps[1].id });
        goalTracker.setStepStatus('step-validation', 'executing');
        onStateChange();

        const t2 = setTimeout(() => {
          goalTracker.setStepStatus('step-validation', 'done');
          handle({ kind: 'step_concluded', executionId: execId, stepId: steps[2].id });
          onStateChange();
        }, 1200);
        timers.push(t2);
      }, 1000);
      timers.push(t1);
    };

    const halt = (executionId) => {
      clearTimers();
      currentHandle  = null;
      currentExecId  = null;
    };

    return { conductSingle, conductPlan, resumeAfterAdjustment, halt };
  };

  // ── F. createDemoSession ─────────────────────────────────────────────────────

  const createDemoSession = () => {
    // Repositories
    const agentRepo   = createAgentRepo();
    const declRepo    = createDeclRepo();
    const channelRepo = createChannelRepo();
    const convRepo    = createConvRepo();
    const memRepo     = createMemoryRepo();
    const execRepo    = createExecutionRepo();
    const sessionStore = createShareSessionStore();

    // Goal tracker + processor
    const subscribers = [];
    const notify      = () => subscribers.forEach(fn => fn(getState()));

    const goalTracker  = createGoalTracker(sessionStore);
    const processor    = createDemoInstructionProcessor(goalTracker, notify);
    const registry     = createDemoRegistry();

    // ── Step 1: 에이전트 정의 ──────────────────────────────────────────────────
    const defineAgents = () => {
      const spec = agentDefined('spec-agent', 'team', 'Spec Agent', '요구사항 분석·명세 작성');
      const code = agentDefined('code-agent', 'personal', 'Code Agent', '코드 구현·리팩토링', 'spec-agent');
      agentRepo.save(spec);
      agentRepo.save(code);
      notify();
      return { spec, code };
    };

    // ── Step 2: 워크플로우 선언 ────────────────────────────────────────────────
    const declareWorkflow = (fromId = 'spec-agent', toId = 'code-agent') => {
      if (!agentRepo.findById(fromId) || !agentRepo.findById(toId)) {
        throw new Error('에이전트를 먼저 정의해주세요 (Step 1)');
      }
      const decl = flowDeclared('wf-error-policy', fromId, toId, {
        trigger:    '사용자 조정 완료 후',
        content:    '분석 결과 + 결정 사항',
        reviewGate: '코드 생성 전 확인',
        conflictRule: '명세 우선',
      });
      declRepo.save(decl);
      notify();
      return decl;
    };

    // ── Step 3: 채널 개설 ──────────────────────────────────────────────────────
    const openChannel = () => {
      const channel = openedChannel(uid('ch'), 'concurrent', {
        purpose:     '에러 정책 수립 AI 협업',
        workflowRef: 'wf-error-policy',
      });
      channelRepo.save(channel);
      convRepo.save(createConversation(channel.id));
      memRepo.save(createMemory(channel.id));
      notify();
      return channel;
    };

    // ── Step 4: 지시 수신 → concurrent fork → PlanExecution ──────────────────
    const sendInstruction = (channelId, content) => {
      const channel = channelRepo.findById(channelId);
      if (!channel) throw new Error(`채널을 찾을 수 없습니다: ${channelId}`);
      if (!canAccept(channel)) throw new Error('채널이 지시를 받을 수 없는 상태입니다');

      const ids = {
        childChannelId: uid('ch-child'),
        exchangeId:     uid('exch'),
        executionId:    uid('exec'),
      };

      // 자식 채널 + 대화 + 메모리 생성
      const parentMemory  = memRepo.findByChannel(channelId);
      const childSnapshot = forkContextFor(parentMemory, ids.childChannelId);
      const childChannel  = openedChannel(ids.childChannelId, 'concurrent', {
        parentChannelId: channelId,
        workflowRef:     channel.workflowRef,
      });
      channelRepo.save(childChannel);
      memRepo.save(childSnapshot);
      convRepo.save(createConversation(ids.childChannelId));

      // Exchange + 지시 메시지
      const instruction = { id: uid('instr'), content, authorId: 'user-1', sentAt: new Date(), context: { workflowRef: channel.workflowRef } };
      const exchange    = instructionReceived(ids.exchangeId, ids.childChannelId, instruction);
      convRepo.addExchange(ids.childChannelId, exchange);
      convRepo.addMessage(ids.childChannelId, instructionPosted(uid('msg'), ids.childChannelId, 'user-1', content, ids.exchangeId));

      // PlanExecution 생성
      const execution = createPlanExecution(ids.executionId, ids.childChannelId, ids.exchangeId, { workflowRef: channel.workflowRef });
      execRepo.save(execution);

      const recipe = registry.findDefinition(channel.workflowRef ?? '');

      // Processor 시작 — 이벤트 콜백
      processor.conductPlan(execution, recipe, childSnapshot, (event) => {
        if (event.kind === 'plan_proposed') {
          const proposed = planProposed(execution, event.plan);
          execRepo.update(execution.id, proposed);
          convRepo.addMessage(ids.childChannelId,
            planCardPosted(uid('msg'), ids.childChannelId, execution.id, exchange.id));
        } else if (event.kind === 'coordination_requested') {
          const current = execRepo.findById(execution.id);
          if (current?.kind === 'plan') {
            execRepo.update(execution.id, coordinationRequested(current, event.adjustment.stepId));
          }
          convRepo.addMessage(ids.childChannelId,
            coordinationCardPosted(uid('msg'), ids.childChannelId, event.adjustment.id, exchange.id));
        } else if (event.kind === 'step_concluded') {
          const current = execRepo.findById(execution.id);
          if (current?.kind === 'plan') {
            execRepo.update(execution.id, stepConcluded(current, event.stepId));
          }
        } else if (event.kind === 'reply_delivered') {
          // single 실행용
          convRepo.settleExchange(ids.childChannelId, exchange.id, replyDelivered(exchange, event.exchange.reply));
        }
        notify();
      });

      notify();
      return { outcome: 'forked', parentChannelId: channelId, childChannelId: ids.childChannelId, exchangeId: ids.exchangeId, executionId: ids.executionId };
    };

    // ── Step 5: 조정 응답 제출 → D4 파이프라인 → goal 상태 갱신 ─────────────────
    const submitAdjustment = (adjustmentId, optionId, responderId = 'user-1') => {
      // D4: InMemoryShareSessionStore에 feedback 기록
      sessionStore.recordFeedback({
        adjustmentRequestId: adjustmentId,
        responderId,
        response: { kind: 'option_selected', optionId },
      });

      // Execution 상태 갱신 (coordination resolved)
      const allExecs = channelRepo.findAll()
        .flatMap(ch => execRepo.findByChannel(ch.id))
        .filter(e => e.kind === 'plan');

      for (const exec of allExecs) {
        const awaitingStep = (exec.steps ?? []).find(s => s.status === 'awaiting-approval');
        if (awaitingStep) {
          execRepo.update(exec.id, coordinationResolvedAt(exec, awaitingStep.id));
          break;
        }
      }

      // Processor 재개
      processor.resumeAfterAdjustment();
      notify();
    };

    // ── State snapshot ────────────────────────────────────────────────────────
    const getState = () => ({
      agents:       agentRepo.findAll(),
      declarations: declRepo.findAll(),
      channels:     channelRepo.findAll(),
      conversations: channelRepo.findAll().reduce((acc, ch) => {
        acc[ch.id] = convRepo.findByChannel(ch.id);
        return acc;
      }, {}),
      executions: channelRepo.findAll().reduce((acc, ch) => {
        acc[ch.id] = execRepo.findByChannel(ch.id);
        return acc;
      }, {}),
      goalState: goalTracker.getGoalState(),
    });

    // ── Reactive subscription ─────────────────────────────────────────────────
    const subscribe = (fn) => {
      subscribers.push(fn);
      fn(getState());
      return () => { const i = subscribers.indexOf(fn); if (i >= 0) subscribers.splice(i, 1); };
    };

    // ── Scenario helpers ──────────────────────────────────────────────────────
    const runFullScenario = async (onStep) => {
      onStep?.('agents');     const { spec, code } = defineAgents();
      await delay(400);
      onStep?.('workflow');   declareWorkflow(spec.id, code.id);
      await delay(400);
      onStep?.('channel');    const ch = openChannel();
      await delay(400);
      onStep?.('instruction'); sendInstruction(ch.id, '결제 모듈 에러 처리 정책을 수립해줘');
    };

    const delay = (ms) => new Promise(r => setTimeout(r, ms));

    return {
      defineAgents,
      declareWorkflow,
      openChannel,
      sendInstruction,
      submitAdjustment,
      getState,
      subscribe,
      runFullScenario,
      // 상수 노출 (UI에서 참조)
      DEMO_WORKFLOW_DEF,
      DEMO_ADJUSTMENT,
    };
  };

  return { createDemoSession };
}));
