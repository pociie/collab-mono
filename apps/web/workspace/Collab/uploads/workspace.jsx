/* global React, Icon, Button, Badge, Avatar, AgentAvatar, AGENTS, OrchestratorChat, SubagentMonitor, AGENT_STATE, MISSION_PLAN_DATA, TONE_COL */
const { useState: useStateWS } = React;

// ============== Mission state ==============
const MISSION_STEPS = [
  { id: 'context', label: '컨텍스트 수집',  agent: 'spec',   done: true,  detail: '결제 흐름 분석, Stripe + 토스 SDK 문서 검토' },
  { id: 'spec',    label: 'PRD 작성',       agent: 'spec',   done: false, progress: 50, detail: '섹션 2/4 작성 완료 — 진입점 · 검증' },
  { id: 'design',  label: '디자인 시안',    agent: 'design', done: true,  detail: '와이어 3안 생성, B 선택' },
  { id: 'code',    label: '코드 스파이크',  agent: 'code',   done: false, progress: 30, detail: '하이브리드 방식 구현 중' },
  { id: 'qa',      label: 'QA 시나리오',    agent: 'qa',     done: false, progress: 0,  detail: '대기 중 (Spec 완료 후 시작)' },
];

const WORKFLOW_MISSION_META = [
  { id: 'context', label: '컨텍스트 수집', state: '완료', progress: 100, lane: 'discovery', mode: '선행', agents: ['spec'], summary: '결제 흐름과 PG 문서 수집 완료' },
  { id: 'spec',    label: 'PRD 작성',      state: '진행', progress: 50,  lane: 'parallel',  mode: '병렬', agents: ['spec', 'code', 'qa'], summary: '에러 케이스 정의가 작업 이동을 막고 있음' },
  { id: 'design',  label: '디자인 시안',   state: '완료', progress: 100, lane: 'parallel',  mode: '병렬', agents: ['design', 'code'], summary: '선택 시안 B를 구현 요구사항으로 변환' },
  { id: 'code',    label: '코드 스파이크', state: '진행', progress: 30,  lane: 'parallel',  mode: '병렬', agents: ['code', 'review'], summary: '에러 핸들링 방식 선택 후 리뷰로 이동' },
  { id: 'qa',      label: 'QA 시나리오',   state: '대기', progress: 0,   lane: 'validation', mode: '후속', agents: ['qa', 'spec'], summary: 'Spec 완료 직후 병렬 시작 권장' },
];

const WORKFLOW_PARALLEL_LANES = [
  { id: 'discovery', label: '선행 레인', desc: '컨텍스트 확정', missions: ['context'] },
  { id: 'parallel', label: '병렬 레인', desc: 'Spec · Design · Code 동시 진행', missions: ['spec', 'design', 'code'] },
  { id: 'validation', label: '검증 레인', desc: 'QA / Review 수렴', missions: ['qa'] },
];

const WORKFLOW_AGENT_META = {
  spec:   { label: 'Spec Agent',   icon: 'file',     color: '#6366f1', x: 14, y: 50, role: '요구사항과 에러 케이스를 정리해 구현과 QA 기준으로 넘깁니다.' },
  design: { label: 'Design Agent', icon: 'image',    color: '#B5489E', x: 32, y: 24, role: '선택된 시안을 상태별 UI 요구사항으로 변환해 구현 흐름에 연결합니다.' },
  code:   { label: 'Code Agent',   icon: 'code',     color: '#10b981', x: 52, y: 50, role: '스파이크 구현과 API 계약 검증을 진행하고 리뷰 가능한 diff로 정리합니다.' },
  review: { label: 'Review Agent', icon: 'check',    color: '#f59e0b', x: 74, y: 50, role: '구현 산출물을 검토하고 병합 전 리스크와 수정 포인트를 판정합니다.' },
  qa:     { label: 'QA Agent',     icon: 'activity', color: '#3BB371', x: 86, y: 74, role: '에러 케이스와 결제 흐름을 테스트 시나리오로 확장합니다.' },
};

const MISSION_AGENT_WORKFLOW_INIT = [
  {
    id: 'spec-code',
    missionId: 'spec',
    from: 'spec',
    to: 'code',
    label: 'PRD 초안 → 구현 스파이크',
    taskMove: 'PRD §1-2 + API 계약 초안',
    payload: 'requirements.md · payment-api-contract.yaml',
    status: 'needs-adjust',
    confidence: 68,
    risk: 'PRD §3 미완성인데 Code Agent가 먼저 시작됨',
    triggerLimit: '승인된 이벤트만',
    contextLimit: '최근 산출물 + 핵심 결정만',
    maxSessionWait: '4시간',
    maxCoordination: '3회',
    contexts: [
      { missionId: 'context', name: 'PG 문서 분석 노트', detail: '토스 SDK 위젯 방식, Stripe fallback 정책, 국내 우선 라우팅 근거', use: 'API 계약의 결제 provider 분기 기준', prior: true },
      { missionId: 'spec', name: 'PRD §1-2 범위', detail: '결제 진입점, 검증 규칙, 주문 금액/통화 정책', use: '요구사항 구현 범위 산정', prior: false },
      { missionId: 'design', name: '시안 B 상태 매트릭스', detail: '로딩, 실패, 재시도, 결제 수단 변경 상태', use: '프론트 상태 모델과 컴포넌트 props 설계', prior: true },
      { missionId: 'qa', name: 'QA 에러 케이스 초안', detail: '타임아웃, 잔액 부족, 중복 결제, 취소/환불 기준', use: '코드 스파이크의 예외 처리 경로 검증', prior: false },
    ],
  },
  {
    id: 'spec-design',
    missionId: 'design',
    from: 'spec',
    to: 'design',
    label: 'PRD 흐름 → 디자인 상태 검토',
    taskMove: '결제 단계 · 오류 메시지 UX 기준',
    payload: 'prd-flow-map.md · message-policy.md',
    status: 'accepted',
    confidence: 88,
    risk: '정책 문구 확정 전까지 마이크로카피 변경 가능',
    triggerLimit: '상위 에이전트 완료 후',
    contextLimit: '최근 산출물 + 핵심 결정만',
    maxSessionWait: '1시간',
    maxCoordination: '2회',
    contexts: [
      { missionId: 'context', name: '사용자 결제 실패 패턴', detail: '잔액 부족과 네트워크 지연 케이스의 빈도 높은 실패 흐름', use: '오류 메시지 우선순위와 안내 밀도 결정', prior: true },
      { missionId: 'spec', name: 'PRD 결제 단계 정의', detail: '장바구니, 결제 페이지, 위젯 렌더링, 승인 완료 단계', use: '화면 전환과 상태별 컴포넌트 구성', prior: false },
    ],
  },
  {
    id: 'design-code',
    missionId: 'design',
    from: 'design',
    to: 'code',
    label: '선택 시안 → UI 상태 요구사항',
    taskMove: '시안 B 상태별 UI 요구사항',
    payload: 'wireframe-b.fig · ui-state-matrix.md',
    status: 'accepted',
    confidence: 91,
    risk: '시안 B 선택 완료',
    triggerLimit: '상위 에이전트 완료 후',
    contextLimit: '16k tokens',
    maxSessionWait: '1시간',
    maxCoordination: '2회',
    contexts: [
      { missionId: 'design', name: '시안 B 상태별 UI 요구사항', detail: '결제 위젯, 실패 배너, 재시도 CTA, 보조 결제 수단 노출', use: '컴포넌트 상태와 스타일 토큰 적용', prior: false },
      { missionId: 'spec', name: 'PRD 검증 규칙', detail: '금액 검증, 주문 id 중복 방지, provider 선택 기준', use: 'UI 입력/요청 전 검증 조건', prior: true },
    ],
  },
  {
    id: 'code-review',
    missionId: 'code',
    from: 'code',
    to: 'review',
    label: 'diff 생성 → 리뷰 게이트',
    taskMove: 'Toss SDK 스파이크 diff',
    payload: 'payment-spike.diff · test-result.log',
    status: 'planned',
    confidence: 84,
    risk: '에러 핸들링 방식 선택 후 활성화',
    triggerLimit: '블로킹 이슈 발생 시',
    contextLimit: '최근 산출물 + 핵심 결정만',
    maxSessionWait: '4시간',
    maxCoordination: '3회',
    contexts: [
      { missionId: 'code', name: 'Toss SDK 스파이크 diff', detail: '위젯 로드, 결제 요청, 예외 처리 브랜치 구현', use: '리뷰 대상 diff와 테스트 커버리지 확인', prior: false },
      { missionId: 'spec', name: 'API 계약 초안', detail: 'payment intent 생성, 승인 결과, 실패 코드 매핑', use: '계약 위반 및 누락 필드 리뷰', prior: true },
      { missionId: 'qa', name: 'QA 시나리오 기준', detail: '정상 결제, 타임아웃, 잔액 부족, 중복 결제 방지', use: '리뷰 체크리스트와 회귀 테스트 범위', prior: true },
    ],
  },
  {
    id: 'spec-qa',
    missionId: 'qa',
    from: 'spec',
    to: 'qa',
    label: '에러 케이스 → QA 시나리오',
    taskMove: '에러 케이스 6종 테스트 기준',
    payload: 'error-cases.md · qa-matrix.csv',
    status: 'suggested',
    confidence: 77,
    risk: 'QA를 Code 이후가 아니라 Spec 완료 직후 병렬 실행 권장',
    triggerLimit: '상위 에이전트 완료 후',
    contextLimit: '8k tokens',
    maxSessionWait: '24시간',
    maxCoordination: '2회',
    contexts: [
      { missionId: 'spec', name: '에러 케이스 6종', detail: 'PAY_DECLINED, TIMEOUT_ERROR, CANCELLED, DUPLICATE_REQUEST 등', use: 'QA 시나리오 초안과 우선순위 작성', prior: false },
      { missionId: 'context', name: 'PG 문서 제약사항', detail: '토스/Stripe 실패 코드 차이와 사용자 메시지 노출 정책', use: '테스트 기대 결과와 메시지 검증', prior: true },
      { missionId: 'code', name: '스파이크 예외 처리 메모', detail: '전역 인터셉터와 로컬 try-catch 후보 비교', use: '구현 방식별 QA 분기 작성', prior: true },
    ],
  },
];

const WORKFLOW_STATUS_META = {
  accepted:     { label: '확정',   tone: 'success', color: 'var(--success)' },
  planned:      { label: '대기',   tone: 'neutral', color: 'var(--fg-subtle)' },
  suggested:    { label: '제안',   tone: 'info',    color: 'var(--info)' },
  'needs-adjust': { label: '조정 필요', tone: 'warn', color: 'var(--warn)' },
};

// ============== Mission status strip ==============
const MissionStatusStrip = ({ onOpenDoc, onSubmit }) => {
  const replay = typeof getPublishedMissionReplay === 'function' ? getPublishedMissionReplay() : null;
  const stripSteps = replay?.steps?.length ? replay.steps : MISSION_STEPS;
  const completed = stripSteps.filter(s => s.done).length;
  const total = stripSteps.length;
  const overall = Math.round((completed / total) * 100 +
    stripSteps.filter(s => !s.done).reduce((sum, s) => sum + (s.progress || 0) / total, 0));

  return (
    <div style={{
      borderBottom: '1px solid var(--border)',
      background: 'var(--bg-elev-1)',
      padding: '12px 24px',
    }}>
      <div className="h-stack between" style={{marginBottom: 10}}>
        <div className="h-stack gap-3">
          <span className="mono" style={{fontSize: 11, color: 'var(--fg-subtle)'}}>{replay?.id || 'M-1042'}</span>
          <span style={{fontSize: 13.5, fontWeight: 600}}>{replay?.title || '결제 모듈 PRD 작성'}</span>
          <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--info)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--info)',flexShrink:0}}/>{replay?.status || '진행 중'}</span>
          <span style={{fontSize: 11.5, color: 'var(--fg-muted)'}}>
            · {replay?.dueDate ? `${replay.dueDate} 마감` : '5월 28일 마감 · D-1'}
          </span>
        </div>
        <div className="h-stack gap-2">
          <Button variant="ghost" size="sm" icon="file" onClick={onOpenDoc}>미션 문서 다시 열기</Button>
          <Button variant="secondary" size="sm" icon="check" onClick={onSubmit}>작업 제출</Button>
        </div>
      </div>

      <div style={{display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 7}}>
        {WORKFLOW_MISSION_META.map((mission) => {
          const active = mission.state === '진행';
          const done = mission.state === '완료';
          const mainAgent = WORKFLOW_AGENT_META[mission.agents[0]] || WORKFLOW_AGENT_META.spec;
          return (
            <button key={mission.id} title={`${mission.label} - ${mission.summary}`} style={{
              minWidth: 0,
              minHeight: 68,
              borderRadius: 9,
              border: `1.5px solid ${active ? 'var(--primary)' : done ? 'rgba(59,179,113,0.32)' : 'var(--border)'}`,
              background: active ? 'var(--primary-soft)' : done ? 'rgba(59,179,113,0.10)' : 'var(--bg-subtle)',
              color: 'inherit',
              cursor: 'default',
              fontFamily: 'inherit',
              textAlign: 'left',
              padding: '8px 9px',
              animation: active ? 'workflow-pulse 1.8s ease-in-out infinite' : 'none',
            }}>
              <div className="h-stack between" style={{gap: 6, marginBottom: 6}}>
                <div className="h-stack gap-2" style={{minWidth: 0}}>
                  <span style={{
                    width: 18,
                    height: 18,
                    borderRadius: 6,
                    background: `${mainAgent.color}22`,
                    color: mainAgent.color,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <Icon name={mainAgent.icon} size={10}/>
                  </span>
                  <span className="u-truncate" style={{fontSize: 11.5, fontWeight: 800, color: active ? 'var(--primary-soft-fg)' : 'var(--fg)'}}>{mission.label}</span>
                </div>
                <span style={{
                  fontSize: 9.5,
                  color: mission.mode === '병렬' ? 'var(--primary-soft-fg)' : done ? 'var(--success)' : 'var(--fg-subtle)',
                  fontWeight: 800,
                }}>{mission.mode}</span>
              </div>

              <div style={{height: 3, borderRadius: 999, background: 'var(--bg-inset)', overflow: 'hidden', marginBottom: 7}}>
                <div style={{
                  height: '100%',
                  width: `${mission.progress}%`,
                  background: active ? 'var(--primary)' : done ? 'var(--success)' : 'var(--fg-subtle)',
                  transition: 'width 300ms var(--ease)',
                }}/>
              </div>

              <div className="h-stack between" style={{gap: 8}}>
                <div className="h-stack gap-1" style={{minWidth: 0}}>
                  {mission.agents.slice(0, 3).map(agentId => {
                    const agent = WORKFLOW_AGENT_META[agentId];
                    return (
                      <span key={agentId} style={{
                        width: 14,
                        height: 14,
                        borderRadius: 999,
                        background: `${agent.color}22`,
                        color: agent.color,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}>
                        <Icon name={agent.icon} size={8}/>
                      </span>
                    );
                  })}
                </div>
                <span className="u-truncate" style={{fontSize: 10.5, color: active ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)', fontWeight: active ? 700 : 500}}>
                  {mission.state} · {mission.progress}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ============== Mission agent workflow adjustment ==============
const MissionWorkflowBar = ({
  activeId: controlledActiveId,
  activeMissionId: controlledActiveMissionId,
  selectedAgentId: controlledSelectedAgentId,
  onSelectFlow,
  onSelectMission,
  onSelectAgent,
  onOpenWorkflowAgent,
} = {}) => {
  const [flows] = useStateWS(MISSION_AGENT_WORKFLOW_INIT);
  const [localActiveId, setLocalActiveId] = useStateWS('spec-code');
  const [localActiveMissionId, setLocalActiveMissionId] = useStateWS('spec');
  const activeId = controlledActiveId || localActiveId;
  const activeMissionId = controlledActiveMissionId || localActiveMissionId;
  const activeFlow = flows.find(flow => flow.id === activeId) || flows[0];
  const activeMission = WORKFLOW_MISSION_META.find(mission => mission.id === activeMissionId) || WORKFLOW_MISSION_META[0];
  const adjustCount = flows.filter(flow => flow.status === 'needs-adjust').length;
  const avgConfidence = Math.round(flows.reduce((sum, flow) => sum + flow.confidence, 0) / flows.length);
  const agentEntries = Object.entries(WORKFLOW_AGENT_META);
  const selectedAgentId = controlledSelectedAgentId || activeFlow.from;
  const missionFor = (missionId) => WORKFLOW_MISSION_META.find(mission => mission.id === missionId) || WORKFLOW_MISSION_META[0];
  const contextsFor = (flow) => flow.contexts || [{ missionId: flow.missionId, name: flow.taskMove, detail: flow.payload, use: '다음 작업 산출물 생성', prior: false }];

  const activateMission = (missionId) => {
    setLocalActiveMissionId(missionId);
    onSelectMission?.(missionId);
    const nextFlow = flows.find(flow => flow.missionId === missionId);
    if (nextFlow) {
      setLocalActiveId(nextFlow.id);
      onSelectFlow?.(nextFlow.id, nextFlow);
      onSelectAgent?.(nextFlow.from);
      onOpenWorkflowAgent?.();
    } else {
      const mission = missionFor(missionId);
      if (mission.agents && mission.agents[0]) {
        onSelectAgent?.(mission.agents[0]);
        onOpenWorkflowAgent?.();
      }
    }
  };

  const activateFlow = (flow) => {
    setLocalActiveId(flow.id);
    setLocalActiveMissionId(flow.missionId);
    onSelectMission?.(flow.missionId);
    onSelectFlow?.(flow.id, flow);
    onSelectAgent?.(flow.from);
    onOpenWorkflowAgent?.();
  };

  const activateAgent = (agentId) => {
    onSelectAgent?.(agentId);
    const nextFlow = flows.find(flow => flow.missionId === activeMissionId && (flow.from === agentId || flow.to === agentId))
      || flows.find(flow => flow.from === agentId || flow.to === agentId);
    if (nextFlow) {
      setLocalActiveId(nextFlow.id);
      setLocalActiveMissionId(nextFlow.missionId);
      onSelectMission?.(nextFlow.missionId);
      onSelectFlow?.(nextFlow.id, nextFlow);
    }
    onOpenWorkflowAgent?.();
  };

  const agentStateFor = (agentId) => {
    const related = flows.filter(flow => flow.missionId === activeMissionId && (flow.from === agentId || flow.to === agentId));
    if (!related.length) return { label: '유휴', color: 'var(--fg-subtle)', tone: 'neutral' };
    if (related.some(flow => flow.status === 'needs-adjust')) return { label: '조정', color: 'var(--warn)', tone: 'warn' };
    if (activeFlow.from === agentId) return { label: '작업 전달', color: 'var(--primary)', tone: 'primary' };
    if (activeFlow.to === agentId) return { label: '수신 대기', color: 'var(--info)', tone: 'info' };
    if (related.some(flow => flow.status === 'planned')) return { label: '대기', color: 'var(--fg-subtle)', tone: 'neutral' };
    return { label: '완료', color: 'var(--success)', tone: 'success' };
  };

  const workflowPanelHeight = 286;
  const workflowGraphHeight = 146;

  return (
    <div style={{
      borderBottom: '1px solid var(--border)',
      background: 'var(--bg)',
      padding: '10px 24px',
    }}>
      <div className="h-stack between" style={{gap: 14, alignItems: 'flex-start'}}>
        <div style={{
          minWidth: 0,
          flex: 1,
          height: workflowPanelHeight,
          boxSizing: 'border-box',
          border: '1px solid var(--border)',
          borderRadius: 11,
          background: 'var(--bg-elev-1)',
          padding: 12,
          overflow: 'hidden',
        }}>
          <div className="h-stack between" style={{marginBottom: 10}}>
            <div className="h-stack gap-2" style={{minWidth: 0}}>
              <Icon name="branch" size={14} color="var(--primary-soft-fg)"/>
              <div style={{fontSize: 13, fontWeight: 800}}>AI 미션 워크플로우</div>
              <span style={{fontSize:11,color:'var(--info)',fontWeight:500}}>{activeMission.label}</span>
              <span style={{fontSize:11,color:adjustCount ? 'var(--warn)' : 'var(--success)',fontWeight:500}}>{adjustCount ? `${adjustCount}개 조정 필요` : '안정'}</span>
              <span style={{fontSize:11,color:'var(--primary)',fontWeight:500}}>신뢰도 {avgConfidence}%</span>
            </div>
            <div style={{fontSize: 11.5, color: 'var(--fg-subtle)'}}>Preset Harness · Agent Collaboration Flow 기반</div>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 2fr 1fr',
            gap: 7,
            marginBottom: 10,
          }}>
            {WORKFLOW_PARALLEL_LANES.map(lane => {
              const active = lane.missions.includes(activeMissionId);
              const laneMissions = WORKFLOW_MISSION_META.filter(mission => lane.missions.includes(mission.id));
              const runningCount = laneMissions.filter(mission => mission.state === '진행').length;
              const laneFlows = flows.filter(flow => lane.missions.includes(flow.missionId));
              const lanePriorCount = laneFlows.reduce((sum, flow) => sum + contextsFor(flow).filter(ctx => ctx.prior).length, 0);
              return (
                <div key={lane.id} style={{
                  border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                  borderRadius: 9,
                  background: active ? 'var(--primary-soft)' : 'var(--bg-subtle)',
                  padding: '7px 8px',
                  minWidth: 0,
                }}>
                  <div className="h-stack between" style={{gap: 6, marginBottom: 6}}>
                    <span className="u-truncate" style={{fontSize: 11, fontWeight: 800, color: active ? 'var(--primary-soft-fg)' : 'var(--fg-muted)'}}>{lane.label}</span>
                    {runningCount > 0 && (
                      <span style={{
                        width: 7,
                        height: 7,
                        borderRadius: 999,
                        background: 'var(--primary)',
                        animation: 'pulse-dot 1.1s ease-in-out infinite',
                        flexShrink: 0,
                      }}/>
                    )}
                  </div>
                  <div className="h-stack between" style={{gap: 6, marginBottom: 7}}>
                    <div className="u-truncate" style={{fontSize: 10.5, color: 'var(--fg-subtle)'}}>{lane.desc}</div>
                    <span style={{
                      fontSize: 9.5,
                      color: lanePriorCount ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)',
                      fontWeight: 800,
                      flexShrink: 0,
                    }}>
                      {laneFlows.length} flow · 선행 {lanePriorCount}
                    </span>
                  </div>
                  <div className="h-stack gap-1">
                    {laneMissions.map(mission => {
                      const selected = mission.id === activeMissionId;
                      const isRunning = mission.state === '진행';
                      return (
                        <button key={mission.id} onClick={() => activateMission(mission.id)} style={{
                          flex: 1,
                          minWidth: 0,
                          height: 18,
                          borderRadius: 5,
                          border: `1px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
                          background: selected ? 'var(--primary)' : isRunning ? 'var(--primary-soft)' : 'var(--bg-inset)',
                          color: selected ? 'var(--fg-on-primary)' : isRunning ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                          fontSize: 9.5,
                          fontWeight: 800,
                          fontFamily: 'inherit',
                          cursor: 'pointer',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          animation: isRunning && !selected ? 'workflow-pulse 1.6s ease-in-out infinite' : 'none',
                        }}>
                          {mission.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{
            position: 'relative',
            height: workflowGraphHeight,
            border: '1px solid var(--border)',
            borderRadius: 10,
            background: 'var(--bg-inset)',
            overflow: 'hidden',
        }}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
              <defs>
                <marker id="mission-workflow-arrow-primary" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
                  <path d="M0,0 L8,4 L0,8 Z" fill="var(--primary)"/>
                </marker>
                <marker id="mission-workflow-arrow-warn" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
                  <path d="M0,0 L8,4 L0,8 Z" fill="var(--warn)"/>
                </marker>
              </defs>
              {flows.map(flow => {
                const from = WORKFLOW_AGENT_META[flow.from];
                const to = WORKFLOW_AGENT_META[flow.to];
                if (!from || !to) return null;
                const selected = flow.id === activeId;
                const missionRelated = flow.missionId === activeMissionId;
                const needsAdjust = flow.status === 'needs-adjust';
                const inMotion = selected || (missionRelated && flow.status !== 'planned');
                const curve = Math.abs(from.y - to.y) * 0.3 + 9;
                const path = `M ${from.x} ${from.y} C ${from.x + curve} ${from.y}, ${to.x - curve} ${to.y}, ${to.x} ${to.y}`;
                return (
                  <path
                    key={flow.id}
                    d={path}
                    fill="none"
                    stroke={needsAdjust ? 'var(--warn)' : selected || missionRelated ? 'var(--primary)' : 'var(--fg-subtle)'}
                    strokeWidth={selected ? 0.9 : missionRelated ? 0.68 : 0.46}
                    strokeDasharray={inMotion ? '4 3' : 'none'}
                    opacity={selected || needsAdjust ? 0.95 : missionRelated ? 0.74 : 0.28}
                    markerEnd={needsAdjust ? 'url(#mission-workflow-arrow-warn)' : 'url(#mission-workflow-arrow-primary)'}
                    onClick={() => activateFlow(flow)}
                    style={{
                      cursor: 'pointer',
                      animation: inMotion ? 'workflow-flow 900ms linear infinite' : 'none',
                    }}
                  />
                );
              })}
            </svg>

            {flows.map(flow => {
              const from = WORKFLOW_AGENT_META[flow.from];
              const to = WORKFLOW_AGENT_META[flow.to];
              if (!from || !to) return null;
              const selected = flow.id === activeId;
              const missionRelated = flow.missionId === activeMissionId;
              const status = WORKFLOW_STATUS_META[flow.status] || WORKFLOW_STATUS_META.planned;
              const contextCount = contextsFor(flow).length;
              const priorCount = contextsFor(flow).filter(ctx => ctx.prior).length;
              return (
                <button key={flow.id} onClick={() => activateFlow(flow)} style={{
                  position: 'absolute',
                  left: `${(from.x + to.x) / 2}%`,
                  top: `${(from.y + to.y) / 2 - 8}%`,
                  transform: 'translate(-50%, -50%)',
                  maxWidth: 172,
                  height: 24,
                  padding: '0 8px',
                  borderRadius: 7,
                  border: `1px solid ${selected ? 'var(--primary)' : flow.status === 'needs-adjust' ? 'var(--warn)' : missionRelated ? 'var(--primary)' : 'var(--border)'}`,
                  background: selected ? 'var(--primary)' : 'var(--bg-elev-2)',
                  color: selected ? 'var(--fg-on-primary)' : flow.status === 'needs-adjust' ? 'var(--warn)' : missionRelated ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                  fontSize: 10.5,
                  fontWeight: 800,
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  opacity: missionRelated || selected ? 1 : 0.58,
                }}>
                  {status.label} · {contextCount}ctx{priorCount ? ` · 선행 ${priorCount}` : ''} · {flow.taskMove}
                </button>
              );
            })}

            {agentEntries.map(([id, agent]) => {
              const selected = selectedAgentId === id;
              const participating = activeFlow && (activeFlow.from === id || activeFlow.to === id);
              const state = agentStateFor(id);
              const taskCount = flows.filter(flow => flow.missionId === activeMissionId && (flow.from === id || flow.to === id)).length;
              return (
                <button key={id} onClick={() => activateAgent(id)} style={{
                  position: 'absolute',
                  left: `${agent.x}%`,
                  top: `${agent.y}%`,
                  transform: 'translate(-50%, -50%)',
                  minWidth: 118,
                  borderRadius: 10,
                  border: `1.5px solid ${selected ? agent.color : state.color === 'var(--fg-subtle)' ? 'var(--border)' : state.color}`,
                  background: selected ? `${agent.color}16` : participating ? `${agent.color}10` : 'var(--bg-elev-1)',
                  color: 'inherit',
                  padding: '8px 9px',
                  fontFamily: 'inherit',
                  textAlign: 'left',
                  cursor: 'pointer',
                  boxShadow: selected ? 'var(--shadow-sm)' : 'none',
                  opacity: taskCount || selected ? 1 : 0.62,
                  animation: state.tone === 'warn'
                    ? 'workflow-alert 1.2s ease-in-out infinite'
                    : state.tone === 'primary' || state.tone === 'info'
                    ? 'workflow-pulse 1.4s ease-in-out infinite'
                    : 'none',
                }}>
                  <div className="h-stack gap-2" style={{minWidth: 0}}>
                    <span style={{
                      width: 24, height: 24, borderRadius: 7,
                      background: `${agent.color}22`,
                      color: agent.color,
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <Icon name={agent.icon} size={13}/>
                    </span>
                    <div style={{minWidth: 0, flex: 1}}>
                      <div className="u-truncate" style={{fontSize: 11.5, fontWeight: 800}}>{agent.label}</div>
                      <div className="h-stack gap-1" style={{fontSize: 9.5, color: state.color, marginTop: 1}}>
                        <span style={{
                          width: 5,
                          height: 5,
                          borderRadius: 999,
                          background: state.color,
                          flexShrink: 0,
                          animation: state.tone === 'warn' || state.tone === 'primary' || state.tone === 'info'
                            ? 'pulse-dot 1s ease-in-out infinite'
                            : 'none',
                        }}/>
                        <span>{state.label}</span>
                        {taskCount > 0 && <span style={{color: 'var(--fg-subtle)'}}>· {taskCount} task</span>}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const MissionWorkflowAgentPanel = ({
  activeId = 'spec-code',
  activeMissionId = 'spec',
  selectedAgentId,
} = {}) => {
  const flows = MISSION_AGENT_WORKFLOW_INIT;
  const activeFlow = flows.find(flow => flow.id === activeId) || flows[0];
  const missionId = activeMissionId || activeFlow.missionId;
  const agentId = selectedAgentId || activeFlow.from;
  const selectedAgent = WORKFLOW_AGENT_META[agentId] || WORKFLOW_AGENT_META.spec;
  const activeMission = WORKFLOW_MISSION_META.find(mission => mission.id === missionId) || WORKFLOW_MISSION_META[0];
  const missionFor = (id) => WORKFLOW_MISSION_META.find(mission => mission.id === id) || WORKFLOW_MISSION_META[0];
  const contextsFor = (flow) => flow.contexts || [{ missionId: flow.missionId, name: flow.taskMove, detail: flow.payload, use: '다음 작업 산출물 생성', prior: false }];
  const relatedFlows = flows.filter(flow => flow.missionId === missionId && (flow.from === agentId || flow.to === agentId));
  const outgoingFlows = flows.filter(flow => flow.from === agentId);
  const selectedFlow = relatedFlows.find(flow => flow.id === activeFlow.id)
    || relatedFlows.find(flow => flow.from === agentId)
    || relatedFlows[0]
    || activeFlow;
  const selectedStatus = WORKFLOW_STATUS_META[selectedFlow.status] || WORKFLOW_STATUS_META.planned;
  const activeContexts = contextsFor(selectedFlow);
  const agentState = relatedFlows.some(flow => flow.status === 'needs-adjust')
    ? { label: '조정', color: 'var(--warn)', tone: 'warn' }
    : selectedFlow.from === agentId
    ? { label: '전달 준비', color: 'var(--primary)', tone: 'primary' }
    : selectedFlow.to === agentId
    ? { label: '수신 대기', color: 'var(--info)', tone: 'info' }
    : { label: '대기', color: 'var(--fg-subtle)', tone: 'neutral' };

  return (
    <div style={{
      height: '100%',
      minHeight: 0,
      background: 'var(--bg)',
      overflow: 'auto',
      padding: 12,
      boxSizing: 'border-box',
    }}>
      <div style={{
        border: '1px solid var(--border)',
        borderRadius: 11,
        background: 'var(--bg-elev-1)',
        padding: 12,
      }}>
        <div className="h-stack between" style={{gap: 10, marginBottom: 10}}>
          <div className="h-stack gap-2" style={{minWidth: 0}}>
            <span style={{
              width: 30,
              height: 30,
              borderRadius: 9,
              background: `${selectedAgent.color}22`,
              color: selectedAgent.color,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Icon name={selectedAgent.icon} size={15}/>
            </span>
            <div style={{minWidth: 0}}>
              <div className="h-stack gap-2" style={{minWidth: 0}}>
                <div className="u-truncate" style={{fontSize: 13, fontWeight: 850}}>{selectedAgent.label}</div>
                <span style={{fontSize:11,fontWeight:500,color:TONE_COL[agentState.tone === 'warn' ? 'warn' : agentState.tone === 'primary' ? 'primary' : 'info']}}>{agentState.label}</span>
              </div>
              <div className="u-truncate" style={{fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2}}>
                {activeMission.label} · {selectedFlow.from === agentId ? '전달 준비' : selectedFlow.to === agentId ? '수신 대기' : '참여 중'}
              </div>
            </div>
          </div>
          <div style={{textAlign: 'right', flexShrink: 0}}>
            <div style={{fontSize: 18, fontWeight: 900, color: agentState.color, lineHeight: 1}}>{relatedFlows.length || outgoingFlows.length}</div>
            <div style={{fontSize: 9.5, color: 'var(--fg-subtle)', fontWeight: 800, marginTop: 3}}>워크플로우 내 역할</div>
          </div>
        </div>

        <div style={{
          border: '1px solid var(--border)',
          borderRadius: 9,
          background: 'var(--bg)',
          padding: '9px 10px',
          marginBottom: 10,
        }}>
          <div style={{fontSize: 10.5, color: 'var(--fg-subtle)', fontWeight: 800, marginBottom: 5}}>워크플로우 내 역할</div>
          <div style={{fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.55}}>{selectedAgent.role}</div>
        </div>

        <div style={{
          border: `1px solid ${selectedStatus.color}`,
          borderRadius: 9,
          background: selectedFlow.status === 'needs-adjust' ? 'rgba(245,158,11,0.08)' : 'var(--bg-elev-1)',
          padding: '9px 10px',
          marginBottom: 10,
        }}>
          <div className="h-stack between" style={{gap: 8, marginBottom: 8}}>
            <div className="u-truncate" style={{fontSize: 12, fontWeight: 850}}>위임 작업</div>
            <div className="h-stack gap-1" style={{flexShrink: 0}}>
              <span style={{fontSize:11,fontWeight:500,color:TONE_COL[selectedStatus.tone]}}>{selectedStatus.label}</span>
              <span style={{fontSize: 10.5, color: selectedStatus.color, fontWeight: 900}}>{selectedFlow.confidence}%</span>
            </div>
          </div>

          <div className="h-stack gap-2" style={{minWidth: 0, marginBottom: 8}}>
            {[selectedFlow.from, selectedFlow.to].map((agentId, index) => {
              const agent = WORKFLOW_AGENT_META[agentId];
              return (
                <React.Fragment key={agentId}>
                  {index > 0 && <Icon name="chevron" size={12} color="var(--fg-subtle)"/>}
                  <div className="h-stack gap-1" style={{
                    minWidth: 0,
                    flex: 1,
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    background: 'var(--bg)',
                    padding: '6px 7px',
                  }}>
                    <span style={{
                      width: 18,
                      height: 18,
                      borderRadius: 6,
                      background: `${agent?.color || 'var(--fg-subtle)'}22`,
                      color: agent?.color || 'var(--fg-subtle)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <Icon name={agent?.icon || 'users'} size={10}/>
                    </span>
                    <span className="u-truncate" style={{fontSize: 10.8, fontWeight: 800}}>{agent?.label}</span>
                  </div>
                </React.Fragment>
              );
            })}
          </div>

          <div className="u-truncate" style={{fontSize: 11.5, color: 'var(--fg)', fontWeight: 750, marginBottom: 5}}>{selectedFlow.taskMove}</div>
          <div className="u-truncate" style={{fontSize: 10.5, color: 'var(--fg-subtle)', marginBottom: 8}}>{selectedFlow.payload}</div>

          <div style={{display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8}}>
            {activeContexts.slice(0, 3).map(ctx => {
              const ctxMission = missionFor(ctx.missionId);
              return (
                <span key={`${ctx.missionId}-${ctx.name}`} title={`${ctx.name} · ${ctx.use}`} style={{
                  maxWidth: '100%',
                  minWidth: 0,
                  height: 22,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: ctx.prior ? 'var(--primary-soft)' : 'var(--bg)',
                  color: ctx.prior ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                  padding: '0 7px',
                  fontSize: 10,
                  fontWeight: 750,
                }}>
                  <span className="u-truncate" style={{maxWidth: 122}}>{ctx.name}</span>
                  <span style={{color: 'var(--fg-subtle)'}}>{ctx.prior ? '선행' : ctxMission.label}</span>
                </span>
              );
            })}
            {activeContexts.length > 3 && (
              <span style={{
                height: 22,
                display: 'inline-flex',
                alignItems: 'center',
                borderRadius: 6,
                background: 'var(--bg-inset)',
                color: 'var(--fg-subtle)',
                padding: '0 7px',
                fontSize: 10,
                fontWeight: 800,
              }}>
                +{activeContexts.length - 3}
              </span>
            )}
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 6,
            marginBottom: 8,
          }}>
            {[
              ['리스크', selectedFlow.risk],
              ['제한', `${selectedFlow.triggerLimit} · ${selectedFlow.contextLimit}`],
              ['세션', `${selectedFlow.maxSessionWait} 대기 · 조정 ${selectedFlow.maxCoordination}`],
              ['미션', missionFor(selectedFlow.missionId).label],
            ].map(([label, value]) => (
              <div key={label} style={{
                minWidth: 0,
                borderRadius: 7,
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                padding: '6px 7px',
              }}>
                <div style={{fontSize: 9.2, color: 'var(--fg-subtle)', fontWeight: 850, marginBottom: 2}}>{label}</div>
                <div className="u-truncate" style={{fontSize: 10.3, color: 'var(--fg-muted)', fontWeight: 650}}>{value}</div>
              </div>
            ))}
          </div>

          <div style={{display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 8}}>
            {activeContexts.slice(0, 2).map(ctx => {
              const ctxMission = missionFor(ctx.missionId);
              return (
                <div key={`detail-${ctx.missionId}-${ctx.name}`} style={{
                  borderRadius: 7,
                  background: ctx.prior ? 'var(--primary-soft)' : 'var(--bg)',
                  border: '1px solid var(--border)',
                  padding: '6px 7px',
                }}>
                  <div className="h-stack between" style={{gap: 8, marginBottom: 2}}>
                    <span className="u-truncate" style={{fontSize: 10.5, fontWeight: 800}}>{ctx.name}</span>
                    <span style={{fontSize: 9.3, color: ctx.prior ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)', fontWeight: 850, flexShrink: 0}}>
                      {ctx.prior ? '선행' : ctxMission.label}
                    </span>
                  </div>
                  <div className="u-truncate" style={{fontSize: 10, color: 'var(--fg-muted)', marginBottom: 2}}>{ctx.detail}</div>
                  <div className="u-truncate" style={{fontSize: 9.6, color: 'var(--primary-soft-fg)', fontWeight: 750}}>사용 위치 · {ctx.use}</div>
                </div>
              );
            })}
          </div>

          <div className="u-truncate" style={{fontSize: 10, color: 'var(--fg-subtle)'}}>
            {missionFor(selectedFlow.missionId).label} · {selectedFlow.triggerLimit} · {selectedFlow.contextLimit} · 대기 {selectedFlow.maxSessionWait} · 조정 {selectedFlow.maxCoordination}
          </div>
        </div>

        <div>
          <div className="h-stack between" style={{marginBottom: 6}}>
            <div style={{fontSize: 10.5, color: 'var(--fg-subtle)', fontWeight: 850}}>전달 경로</div>
            <div style={{fontSize: 10, color: 'var(--fg-subtle)', fontWeight: 800}}>{outgoingFlows.length}개</div>
          </div>
          <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
            {outgoingFlows.map(flow => {
              const status = WORKFLOW_STATUS_META[flow.status] || WORKFLOW_STATUS_META.planned;
              const target = WORKFLOW_AGENT_META[flow.to];
              const contexts = contextsFor(flow);
              return (
                <div key={flow.id} style={{
                  border: `1px solid ${flow.id === selectedFlow.id ? status.color : 'var(--border)'}`,
                  borderRadius: 8,
                  background: flow.id === selectedFlow.id ? 'var(--bg-inset)' : 'var(--bg)',
                  padding: '7px 8px',
                }}>
                  <div className="h-stack between" style={{gap: 8, marginBottom: 4}}>
                    <div className="h-stack gap-2" style={{minWidth: 0}}>
                      <span className="u-truncate" style={{fontSize: 11, fontWeight: 800}}>{WORKFLOW_AGENT_META[flow.from]?.label}</span>
                      <Icon name="chevron" size={11} color="var(--fg-subtle)"/>
                      <span className="u-truncate" style={{fontSize: 11, fontWeight: 800, color: target?.color || 'var(--fg)'}}>{target?.label}</span>
                    </div>
                    <span style={{fontSize:11,fontWeight:500,color:TONE_COL[status.tone]}}>{status.label}</span>
                  </div>
                  <div className="u-truncate" style={{fontSize: 10.7, color: 'var(--fg-muted)', fontWeight: 700, marginBottom: 3}}>{flow.taskMove}</div>
                  <div className="u-truncate" style={{fontSize: 10.2, color: 'var(--fg-subtle)', marginBottom: 4}}>{flow.payload}</div>
                  <div className="h-stack gap-1" style={{minWidth: 0, marginBottom: 5}}>
                    {contexts.slice(0, 2).map(ctx => (
                      <span key={`${flow.id}-${ctx.name}`} className="u-truncate" style={{
                        maxWidth: 122,
                        borderRadius: 5,
                        background: ctx.prior ? 'var(--primary-soft)' : 'var(--bg-inset)',
                        color: ctx.prior ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)',
                        padding: '2px 6px',
                        fontSize: 9.5,
                        fontWeight: 750,
                      }}>
                        {ctx.name}
                      </span>
                    ))}
                    {contexts.length > 2 && <span style={{fontSize: 9.5, color: 'var(--fg-subtle)', fontWeight: 800}}>+{contexts.length - 2}</span>}
                  </div>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: 5,
                    marginBottom: 5,
                  }}>
                    {[
                      ['리스크', flow.risk],
                      ['제한', `${flow.triggerLimit} · ${flow.contextLimit}`],
                      ['대기', flow.maxSessionWait],
                      ['조정', flow.maxCoordination],
                    ].map(([label, value]) => (
                      <div key={`${flow.id}-${label}`} style={{minWidth: 0}}>
                        <div style={{fontSize: 9, color: 'var(--fg-subtle)', fontWeight: 850, marginBottom: 1}}>{label}</div>
                        <div className="u-truncate" style={{fontSize: 9.8, color: 'var(--fg-muted)', fontWeight: 650}}>{value}</div>
                      </div>
                    ))}
                  </div>
                  {contexts.slice(0, 1).map(ctx => (
                    <div key={`${flow.id}-${ctx.name}-use`} style={{
                      borderTop: '1px solid var(--border)',
                      paddingTop: 5,
                      fontSize: 9.8,
                      color: 'var(--fg-subtle)',
                      lineHeight: 1.35,
                    }}>
                      <span style={{fontWeight: 800, color: ctx.prior ? 'var(--primary-soft-fg)' : 'var(--fg-muted)'}}>{ctx.name}</span>
                      <span> · {ctx.detail}</span>
                      <span style={{color: 'var(--primary-soft-fg)', fontWeight: 750}}> · {ctx.use}</span>
                    </div>
                  ))}
                </div>
              );
            })}
            {!outgoingFlows.length && (
              <div style={{
                border: '1px dashed var(--border)',
                borderRadius: 8,
                background: 'var(--bg)',
                padding: '8px 9px',
                fontSize: 11,
                color: 'var(--fg-subtle)',
              }}>
                이 에이전트는 현재 선택된 워크플로우에서 최종 검토 역할입니다.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============== Doc re-open drawer ==============
const MISSION_DOC_MEMBERS = [
  { initials: 'JL', name: '이지수', color: '#8E97E8', role: 'PM' },
  { initials: 'MK', name: '김민지', color: '#D070BC', role: 'Design' },
  { initials: 'PS', name: '박성호', color: '#3BB371', role: 'Backend' },
];

// Per-step detail: outputs + typed adjustment requests
const WORKSPACE_STEP_DETAIL = {
  context: {
    outputs: [
      { name: '토스 SDK 분석 노트', type: 'doc',
        preview: '토스페이먼츠 v1.9 주요 변경사항:\n• Widget 방식 렌더링 지원 추가\n• 자동 재결제 API 신규\n• Stripe 통합 포인트: 결제 인텐트 생성 방식 동일, 웹훅 처리 상이' },
    ],
    adjustments: [
      { id: 'ctx-a1', type: 'doc-review', agent: 'spec', label: '분석 내용 검토 요청', resolved: true,
        content: 'Stripe fallback 비율을 전체의 15% 이하로 설정하고, 국내 사용자 우선 라우팅 로직을 PRD에 반영해야 합니다. 현재 분석 노트의 방향성이 적절합니다.',
      },
    ],
  },
  spec: {
    outputs: [
      { name: 'PRD 초안 v0.3', type: 'doc',
        preview: '## 2. 결제 흐름\n장바구니 → 결제 페이지 (단일 단계)\n토스 SDK 결제 위젯 렌더링\n\n## 3. 에러 케이스 ✏️ 작성 중\n- 네트워크 타임아웃: 30초 후 자동 재시도 1회\n- 잔액 부족: 결제 수단 변경 유도' },
    ],
    adjustments: [
      { id: 'spec-a1', type: 'doc-review', agent: 'spec', label: 'PRD 섹션 3 검토 요청', resolved: false,
        content: '에러 케이스 섹션에서 결제 실패 시 사용자에게 구체적인 에러 코드(PAY_DECLINED, TIMEOUT_ERROR)를 노출할지, 아니면 일반화된 메시지만 표시할지 결정이 필요합니다.',
        actions: [{ id: 'code', label: '에러 코드 노출' }, { id: 'message', label: '일반 메시지만' }],
      },
      { id: 'spec-a2', type: 'code-select', agent: 'code', label: '구현 방식 조정 요청', selected: 'B',
        options: [
          { id: 'A', label: '표준 REST', desc: '기존 방식 유지. 별도 SDK 없음' },
          { id: 'B', label: 'Toss Payments SDK', desc: '국내 최적. 위젯 방식 커스터마이징', tag: '국내 최적',
            code: "import { loadTossPayments } from '@tosspayments/tosspayments-sdk';\nconst toss = await loadTossPayments(process.env.TOSS_CLIENT_KEY);" },
          { id: 'C', label: 'Stripe Elements', desc: '해외 결제 확장성 확보' },
        ],
      },
    ],
  },
  design: {
    outputs: [
      { name: '결제 화면 와이어프레임 3안', type: 'design' },
    ],
    adjustments: [
      { id: 'design-a1', type: 'visual-select', agent: 'design', label: '최종 시안 선택', resolved: true, resolvedWith: 'B',
        options: [
          { id: 'A', label: '시안 A', desc: '카드형 인라인 결제' },
          { id: 'B', label: '시안 B', desc: '심플 카드형 (선택됨)' },
          { id: 'C', label: '시안 C', desc: '풀페이지 결제 플로우' },
        ],
      },
    ],
  },
  code: {
    outputs: [
      { name: 'Toss SDK 통합 스파이크', type: 'code',
        preview: "const payment = tossPayments.payment({ customerKey });\nawait payment.requestPayment({\n  method: 'CARD',\n  amount: { currency: 'KRW', value: 50000 },\n  orderId: generateOrderId(),\n  orderName: '토스 티셔츠 외 2건',\n});" },
    ],
    adjustments: [
      { id: 'code-a1', type: 'code-select', agent: 'code', label: '에러 핸들링 방식 선택 요청', selected: null,
        options: [
          { id: 'A', label: '전역 인터셉터', desc: 'axios interceptor로 중앙 처리',
            code: "axios.interceptors.response.use(\n  res => res,\n  err => {\n    handlePaymentError(err.code);\n    return Promise.reject(err);\n  }\n);" },
          { id: 'B', label: '로컬 try-catch', desc: '각 결제 호출별 개별 처리',
            code: "try {\n  await payment.requestPayment({...});\n} catch (err) {\n  if (err.code === 'PAY_DECLINED')\n    toast.error('결제가 거절되었습니다.');\n}" },
        ],
      },
    ],
  },
  qa: {
    outputs: [],
    adjustments: [
      { id: 'qa-a1', type: 'qa-review', agent: 'qa', label: 'QA 시나리오 초안 검토 요청', resolved: false,
        testCases: [
          { id: 'TC-001', name: '정상 카드 결제 플로우', priority: 'high' },
          { id: 'TC-002', name: '결제 취소 및 환불 처리', priority: 'normal' },
          { id: 'TC-003', name: '네트워크 타임아웃 (30s)', priority: 'high' },
          { id: 'TC-004', name: '잔액 부족 케이스', priority: 'normal' },
          { id: 'TC-005', name: '중복 결제 방지', priority: 'high' },
        ],
      },
    ],
  },
};

const getPublishedMissionReplay = () => (
  typeof window !== 'undefined' && window.__COLLAB_MISSION_REPLAY__
    ? window.__COLLAB_MISSION_REPLAY__
    : null
);

const MissionDocDrawer = ({ open, onClose }) => {
  if (!open) return null;

  const replay = getPublishedMissionReplay();
  const missionSteps = replay?.steps?.length ? replay.steps : MISSION_STEPS;
  const missionMembers = replay?.members?.length ? replay.members : MISSION_DOC_MEMBERS;
  const missionStepDetail = replay?.stepDetail || WORKSPACE_STEP_DETAIL;

  const [selId,         setSelId]         = useStateWS(() => (missionSteps.find(s => !s.done && (s.progress || 0) > 0) || missionSteps[0])?.id);
  const [adjSel,        setAdjSel]        = useStateWS({ 'spec-a2': 'B', 'design-a1': 'B' });
  const [adjActions,    setAdjActions]    = useStateWS({});
  const [tcReviews,     setTcReviews]     = useStateWS({});
  const [comments,      setComments]      = useStateWS({});
  const [commentInputs, setCommentInputs] = useStateWS({});

  const selStep    = missionSteps.find(s => s.id === selId) || missionSteps[0];
  const stepDetail = missionStepDetail[selId] || { outputs: [], adjustments: [] };
  const doneSteps  = missionSteps.filter(s => s.done).length;
  const pct        = Math.round((doneSteps / Math.max(missionSteps.length, 1)) * 100);
  const SECTION    = { fontSize: 10, color: 'var(--fg-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 };

  const addComment = (adjId) => {
    const text = (commentInputs[adjId] || '').trim();
    if (!text) return;
    const now = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    setComments(prev => ({ ...prev, [adjId]: [...(prev[adjId] || []), { text, author: '유승현', time: now }] }));
    setCommentInputs(prev => ({ ...prev, [adjId]: '' }));
  };

  const renderAdjCard = (adj) => {
    const adjComments = comments[adj.id] || [];
    const isResolved  = adj.resolved || !!adjActions[adj.id];

    /* ── doc-review ── */
    const docBody = adj.type === 'doc-review' && (
      <div style={{ padding: '12px' }}>
        <div style={{
          padding: '10px 12px', background: 'var(--bg-inset)',
          borderLeft: '3px solid var(--border-strong)', borderRadius: '0 6px 6px 0',
          fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.7,
          whiteSpace: 'pre-wrap', marginBottom: 10,
        }}>{adj.content}</div>
        {adj.actions && !adj.resolved && (
          <div className="h-stack gap-2">
            {adj.actions.map(a => {
              const chosen = adjActions[adj.id] === a.id;
              return (
                <button key={a.id} onClick={() => setAdjActions(prev => ({ ...prev, [adj.id]: a.id }))} style={{
                  height: 26, padding: '0 12px', borderRadius: 6, fontSize: 12, fontWeight: chosen ? 600 : 400,
                  border: `1px solid ${chosen ? 'var(--primary)' : 'var(--border)'}`,
                  background: chosen ? 'var(--primary-soft)' : 'transparent',
                  color: chosen ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                  cursor: 'pointer', fontFamily: 'inherit', transition: 'all 120ms var(--ease)',
                }}>{a.label}</button>
              );
            })}
          </div>
        )}
        {adj.resolved && (
          <div className="h-stack gap-2">
            <Icon name="check" size={12} color="var(--success)"/>
            <span style={{ fontSize: 12, color: 'var(--fg-muted)' }}>승인 완료</span>
          </div>
        )}
      </div>
    );

    /* ── code-select ── */
    const selOpt  = adjSel[adj.id] || adj.selected;
    const codeBody = adj.type === 'code-select' && (
      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 7 }}>
        {adj.options.map(opt => {
          const isSel = selOpt === opt.id;
          return (
            <div key={opt.id} onClick={() => setAdjSel(prev => ({ ...prev, [adj.id]: opt.id }))} style={{
              padding: '9px 11px', borderRadius: 8, cursor: 'pointer',
              border: `1.5px solid ${isSel ? 'var(--primary)' : 'var(--border)'}`,
              background: isSel ? 'var(--primary-soft)' : 'var(--bg)',
              transition: 'all 120ms var(--ease)',
            }}>
              <div className="h-stack gap-2" style={{ marginBottom: opt.code ? 7 : 0 }}>
                <span style={{
                  width: 13, height: 13, borderRadius: '50%', flexShrink: 0, display: 'inline-block',
                  border: `2px solid ${isSel ? 'var(--primary)' : 'var(--border-strong)'}`,
                  background: isSel ? 'var(--primary)' : 'transparent',
                  boxShadow: isSel ? 'inset 0 0 0 2px var(--bg)' : 'none',
                }}/>
                <span style={{ fontSize: 12.5, fontWeight: isSel ? 600 : 400 }}>{opt.id} · {opt.label}</span>
                {opt.tag && <span style={{ fontSize: 9.5, background: 'rgba(111,181,178,0.18)', color: '#4BAAA8', padding: '1px 5px', borderRadius: 3, fontWeight: 600 }}>{opt.tag}</span>}
              </div>
              {opt.desc && <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', paddingLeft: 21 }}>{opt.desc}</div>}
              {opt.code && (
                <pre style={{
                  margin: '6px 0 0 21px', padding: '8px 10px',
                  background: 'var(--bg-inset)', borderRadius: 6,
                  fontSize: 10.5, color: 'var(--fg-muted)', fontFamily: 'var(--font-mono)',
                  lineHeight: 1.6, overflow: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all',
                }}>{opt.code}</pre>
              )}
            </div>
          );
        })}
      </div>
    );

    /* ── visual-select ── */
    const resolvedWith = adjSel[adj.id] || adj.resolvedWith;
    const visualBody = adj.type === 'visual-select' && (
      <div style={{ padding: '10px 12px' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {adj.options.map(opt => {
            const isSel = resolvedWith === opt.id;
            return (
              <div key={opt.id} onClick={() => !adj.resolved && setAdjSel(prev => ({ ...prev, [adj.id]: opt.id }))} style={{
                flex: 1, padding: '8px', borderRadius: 8,
                border: `1.5px solid ${isSel ? 'var(--primary)' : 'var(--border)'}`,
                background: isSel ? 'var(--primary-soft)' : 'var(--bg)',
                cursor: adj.resolved ? 'default' : 'pointer',
                transition: 'all 120ms var(--ease)',
              }}>
                <div style={{
                  height: 62, background: 'var(--bg-inset)', borderRadius: 6, marginBottom: 7,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '1px dashed var(--border)', position: 'relative',
                }}>
                  <span style={{ fontSize: 10, color: 'var(--fg-subtle)' }}>Wireframe</span>
                  {isSel && (
                    <div style={{
                      position: 'absolute', top: 4, right: 4, width: 16, height: 16,
                      borderRadius: '50%', background: 'var(--primary)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Icon name="check" size={8} color="white"/>
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 11.5, fontWeight: isSel ? 600 : 400, textAlign: 'center' }}>{opt.label}</div>
                <div style={{ fontSize: 10.5, color: 'var(--fg-muted)', textAlign: 'center', marginTop: 2 }}>{opt.desc}</div>
              </div>
            );
          })}
        </div>
      </div>
    );

    /* ── qa-review ── */
    const qaBody = adj.type === 'qa-review' && (
      <div style={{ padding: '4px 12px 10px' }}>
        {adj.testCases.map((tc, i) => {
          const rv = tcReviews[tc.id];
          return (
            <div key={tc.id} className="h-stack gap-2" style={{
              padding: '8px 0',
              borderBottom: i < adj.testCases.length - 1 ? '1px solid var(--border)' : 'none',
            }}>
              <span style={{ width: 52, fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--fg-subtle)', flexShrink: 0 }}>{tc.id}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="u-truncate" style={{ fontSize: 12.5 }}>{tc.name}</div>
              </div>
              <span style={{
                fontSize: 9.5, padding: '1px 5px', borderRadius: 3, fontWeight: 600, flexShrink: 0,
                background: tc.priority === 'high' ? 'rgba(227,165,58,0.15)' : 'var(--bg-inset)',
                color: tc.priority === 'high' ? 'var(--warn)' : 'var(--fg-subtle)',
              }}>{tc.priority === 'high' ? '높음' : '보통'}</span>
              <div className="h-stack gap-1" style={{ flexShrink: 0 }}>
                <button onClick={() => setTcReviews(prev => ({ ...prev, [tc.id]: prev[tc.id] === 'approve' ? null : 'approve' }))} style={{
                  width: 26, height: 26, borderRadius: 6, cursor: 'pointer',
                  border: `1px solid ${rv === 'approve' ? 'var(--success)' : 'var(--border)'}`,
                  background: rv === 'approve' ? 'rgba(59,179,113,0.12)' : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon name="check" size={12} color={rv === 'approve' ? 'var(--success)' : 'var(--fg-subtle)'}/>
                </button>
                <button onClick={() => setTcReviews(prev => ({ ...prev, [tc.id]: prev[tc.id] === 'reject' ? null : 'reject' }))} style={{
                  width: 26, height: 26, borderRadius: 6, cursor: 'pointer',
                  border: `1px solid ${rv === 'reject' ? 'var(--danger)' : 'var(--border)'}`,
                  background: rv === 'reject' ? 'rgba(239,83,80,0.1)' : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon name="x" size={12} color={rv === 'reject' ? 'var(--danger)' : 'var(--fg-subtle)'}/>
                </button>
              </div>
            </div>
          );
        })}
        {!adj.resolved && (
          <div style={{ marginTop: 10 }}>
            <Button size="sm" style={{ width: '100%' }} onClick={() => setAdjActions(prev => ({ ...prev, [adj.id]: 'submit' }))}>
              검토 결과 제출
            </Button>
          </div>
        )}
      </div>
    );

    return (
      <div key={adj.id} style={{
        background: 'var(--bg-elev-2)', borderRadius: 10, border: '1px solid var(--border)',
        overflow: 'hidden', opacity: isResolved && adj.type !== 'visual-select' ? 0.75 : 1,
      }}>
        {/* Card header */}
        <div className="h-stack gap-2" style={{ padding: '9px 12px', borderBottom: '1px solid var(--border)', background: 'var(--bg-subtle)' }}>
          <AgentAvatar kind={adj.agent} size={18}/>
          <span style={{ fontSize: 12, fontWeight: 600 }}>{(AGENTS[adj.agent] || {}).name} · {adj.label}</span>
          {isResolved
            ? <span style={{ marginLeft: 'auto', fontSize: 10, background: 'rgba(59,179,113,0.15)', color: 'var(--success)', padding: '2px 7px', borderRadius: 999, fontWeight: 600 }}>처리됨</span>
            : (adj.type === 'doc-review' || adj.type === 'qa-review')
            ? <span style={{ marginLeft: 'auto', fontSize: 10, background: 'rgba(227,165,58,0.15)', color: 'var(--warn)', padding: '2px 7px', borderRadius: 999, fontWeight: 600 }}>검토 요청</span>
            : <span style={{ marginLeft: 'auto', fontSize: 10, background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', padding: '2px 7px', borderRadius: 999, fontWeight: 600 }}>
                {adjSel[adj.id] || adj.selected ? `${adjSel[adj.id] || adj.selected}안 선택됨` : '선택 필요'}
              </span>
          }
        </div>

        {docBody}{codeBody}{visualBody}{qaBody}

        {/* Comments */}
        {adjComments.length > 0 && (
          <div style={{ borderTop: '1px solid var(--border)', padding: '8px 12px', background: 'var(--bg-subtle)' }}>
            {adjComments.map((c, i) => (
              <div key={i} className="h-stack gap-2" style={{ marginBottom: i < adjComments.length - 1 ? 7 : 0, alignItems: 'flex-start' }}>
                <Avatar initials="YS" color="var(--primary)" size={18}/>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="h-stack gap-2" style={{ marginBottom: 2 }}>
                    <span style={{ fontSize: 11, fontWeight: 600 }}>{c.author}</span>
                    <span style={{ fontSize: 10, color: 'var(--fg-subtle)' }}>{c.time}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--fg)', lineHeight: 1.5 }}>{c.text}</div>
                </div>
              </div>
            ))}
          </div>
        )}
        <div style={{ padding: '7px 12px', borderTop: '1px solid var(--border)', display: 'flex', gap: 7, alignItems: 'center', background: 'var(--bg)' }}>
          <Avatar initials="YS" color="var(--primary)" size={18}/>
          <input
            value={commentInputs[adj.id] || ''}
            onChange={e => setCommentInputs(prev => ({ ...prev, [adj.id]: e.target.value }))}
            onKeyDown={e => e.key === 'Enter' && addComment(adj.id)}
            placeholder="코멘트 추가..."
            style={{
              flex: 1, background: 'var(--bg-inset)', border: '1px solid var(--border)',
              borderRadius: 6, padding: '4px 8px', fontSize: 11.5,
              color: 'var(--fg)', fontFamily: 'inherit', outline: 'none',
            }}
          />
          <button onClick={() => addComment(adj.id)} style={{
            padding: '3px 10px', borderRadius: 5, fontSize: 11, fontWeight: 600,
            background: 'var(--primary)', color: '#fff', border: 'none', cursor: 'pointer', flexShrink: 0,
          }}>전송</button>
        </div>
      </div>
    );
  };

  return (
    <>
      <aside style={{
        position: 'fixed',
        top: 56,
        right: 0,
        bottom: 0,
        width: 'clamp(360px, 34vw, 520px)',
        zIndex: 80,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-elev-1)',
        borderLeft: '1px solid var(--border)',
        boxShadow: 'var(--shadow-lg)',
        animation: 'slide-in-r 220ms var(--ease)',
      }}>

        {/* Header */}
        <div className="h-stack between" style={{ padding: '13px 18px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <div className="h-stack gap-2">
            <Icon name="file" size={14}/>
            <h3 style={{ fontSize: 14, fontWeight: 600 }}>미션 문서</h3>
            <span className="mono" style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{replay?.id || 'M-1042'}</span>
            <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--info)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--info)',flexShrink:0}}/>{replay?.status || '진행 중'}</span>
          </div>
          <div className="h-stack gap-2">
            <Button variant="secondary" size="sm" icon="users">팀과 공유</Button>
            <button className="icon-btn" onClick={onClose}><Icon name="x" size={14}/></button>
          </div>
        </div>

        {/* Split body: left step list | right step detail */}
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '168px 1fr', minHeight: 0, overflow: 'hidden' }}>

          {/* ── Left: mission overview + step list ── */}
          <div style={{ borderRight: '1px solid var(--border)', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>

            <div style={{ padding: '14px 14px 12px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)', fontFamily: 'var(--font-mono)', marginBottom: 7 }}>
                {replay?.sourceTitle ? `${replay.sourceEmoji || '📄'} ${replay.sourceTitle}` : 'Pebble v2 / Sprint W22'}
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.35, marginBottom: 6 }}>{replay?.title || '결제 모듈 PRD 작성'}</div>
              <div style={{ fontSize: 11, color: 'var(--fg-muted)', lineHeight: 1.55, marginBottom: 10 }}>
                {replay?.summary || '토스페이먼츠 메인 / Stripe fallback 구조 PRD 작성.'}
              </div>

              {/* Progress */}
              <div style={{ marginBottom: 10 }}>
                <div className="h-stack between" style={{ marginBottom: 4 }}>
                  <span style={{ ...SECTION }}>진행률</span>
                  <span className="mono" style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{doneSteps}/{missionSteps.length} · {pct}%</span>
                </div>
                <div style={{ height: 4, background: 'var(--bg-inset)', borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: 'var(--primary)', borderRadius: 999, transition: 'width 300ms var(--ease)' }}/>
                </div>
              </div>

              {/* Participants */}
              <div style={{ ...SECTION, marginBottom: 7 }}>참여자</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {missionMembers.map((p, i) => (
                  <div key={i} className="h-stack gap-2">
                    <Avatar initials={p.initials} color={p.color} size={22}/>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 500 }}>{p.name}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{p.role}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Step list */}
            <div style={{ flex: 1, padding: '8px 4px' }}>
              <div style={{ ...SECTION, padding: '0 10px', marginBottom: 5 }}>진행 단계</div>
              {missionSteps.map((s, i) => {
                const isActive = !s.done && (s.progress || 0) > 0;
                const isDone   = s.done;
                const isSel    = selId === s.id;
                const agCol    = (AGENTS[s.agent] || {}).color || 'var(--fg-subtle)';
                const sd       = WORKSPACE_STEP_DETAIL[s.id] || {};
                const pendAdj  = (sd.adjustments || []).filter(a => !a.resolved && !adjActions[a.id]).length;
                const outCount = (sd.outputs || []).length;
                return (
                  <div key={s.id} onClick={() => setSelId(s.id)} style={{
                    display: 'flex', alignItems: 'flex-start', gap: 8, padding: '7px 10px',
                    borderRadius: 6, cursor: 'pointer',
                    background: isSel ? 'var(--primary-soft)' : 'transparent',
                    transition: 'background 100ms var(--ease)',
                  }}>
                    <div style={{
                      width: 16, height: 16, borderRadius: '50%', flexShrink: 0, marginTop: 1,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: isDone ? 'var(--success)' : isActive ? 'var(--primary)' : 'var(--bg-elev-1)',
                      border: `1.5px solid ${isDone ? 'var(--success)' : isActive ? 'var(--primary)' : 'var(--border-strong)'}`,
                    }}>
                      {isDone
                        ? <Icon name="check" size={8} color="white"/>
                        : isActive
                        ? <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'white', display: 'block' }}/>
                        : <span style={{ fontSize: 8, color: 'var(--fg-subtle)', fontWeight: 700 }}>{i + 1}</span>}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: isSel || isActive ? 600 : 400, color: isDone ? 'var(--fg-muted)' : 'var(--fg)', lineHeight: 1.4 }}>{s.label}</div>
                      <div className="h-stack gap-1" style={{ marginTop: 2 }}>
                        <AgentAvatar kind={s.agent} size={10}/>
                        <span style={{ fontSize: 10, color: agCol }}>{(AGENTS[s.agent] || {}).name}</span>
                        {pendAdj > 0 && <span style={{ fontSize: 9, background: 'rgba(227,165,58,0.15)', color: 'var(--warn)', padding: '1px 4px', borderRadius: 3, fontWeight: 600 }}>조정 {pendAdj}</span>}
                        {outCount > 0 && <span style={{ fontSize: 9, background: 'rgba(59,179,113,0.1)', color: 'var(--success)', padding: '1px 4px', borderRadius: 3, fontWeight: 600 }}>산출물 {outCount}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Right: step detail + outputs + adjustments ── */}
          <div style={{ overflowY: 'auto', padding: '16px 18px' }}>
            {selStep && (
              <>
                {/* Step header */}
                <div style={{ marginBottom: 16 }}>
                  <div className="h-stack gap-2" style={{ marginBottom: 5 }}>
                    <AgentAvatar kind={selStep.agent} size={18}/>
                    <span style={{ fontSize: 12, color: (AGENTS[selStep.agent] || {}).color || 'var(--fg-muted)', fontWeight: 500 }}>
                      {(AGENTS[selStep.agent] || {}).name} Agent
                    </span>
                    {selStep.done                                    && <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--success)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--success)',flexShrink:0}}/>완료</span>}
                    {!selStep.done && (selStep.progress || 0) > 0   && <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--info)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--info)',flexShrink:0}}/>진행 중</span>}
                    {!selStep.done && (selStep.progress || 0) === 0 && <span style={{fontSize:11,color:'var(--fg-subtle)'}}>대기</span>}
                    {!selStep.done && (selStep.progress || 0) > 0   && (
                      <span className="mono" style={{ marginLeft: 'auto', fontSize: 11.5, color: 'var(--primary)', fontWeight: 600 }}>{selStep.progress}%</span>
                    )}
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 5 }}>{selStep.label}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.55 }}>{selStep.detail}</div>
                  {!selStep.done && (selStep.progress || 0) > 0 && (
                    <div style={{ marginTop: 8, height: 4, background: 'var(--bg-inset)', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${selStep.progress}%`, background: 'var(--primary)', borderRadius: 999 }}/>
                    </div>
                  )}
                </div>

                {/* Outputs */}
                {stepDetail.outputs.length > 0 && (
                  <div style={{ marginBottom: 18 }}>
                    <div style={{ ...SECTION, marginBottom: 8 }}>산출물</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {stepDetail.outputs.map((o, i) => (
                        <div key={i} style={{ background: 'var(--bg-elev-2)', borderRadius: 8, border: '1px solid var(--border)', overflow: 'hidden' }}>
                          <div className="h-stack gap-3" style={{ padding: '10px 12px', borderBottom: (o.preview || o.type === 'design') ? '1px solid var(--border)' : 'none' }}>
                            <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--bg-inset)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <Icon name={o.type === 'design' ? 'image' : o.type === 'code' ? 'code' : 'file'} size={13} color="var(--fg-subtle)"/>
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 12.5, fontWeight: 500 }}>{o.name}</div>
                              <div style={{ fontSize: 11, color: 'var(--fg-subtle)', textTransform: 'capitalize' }}>{o.type}</div>
                            </div>
                            <button className="icon-btn"><Icon name="link" size={12}/></button>
                          </div>
                          {o.preview && (
                            <pre style={{
                              margin: 0, padding: '10px 12px', fontSize: o.type === 'code' ? 10.5 : 12,
                              background: o.type === 'code' ? 'var(--bg-inset)' : 'var(--bg-subtle)',
                              color: 'var(--fg-muted)', fontFamily: o.type === 'code' ? 'var(--font-mono)' : 'inherit',
                              lineHeight: 1.65, whiteSpace: 'pre-wrap', wordBreak: 'break-all', maxHeight: 120, overflow: 'auto',
                            }}>{o.preview}</pre>
                          )}
                          {o.type === 'design' && !o.preview && (
                            <div style={{ height: 80, background: 'var(--bg-inset)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>Design Preview</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Agent adjustment requests */}
                {stepDetail.adjustments.length > 0 && (
                  <div>
                    <div style={{ ...SECTION, marginBottom: 8 }}>에이전트 조정 요청</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {stepDetail.adjustments.map(adj => renderAdjCard(adj))}
                    </div>
                  </div>
                )}

                {/* Pending — nothing yet */}
                {!selStep.done && (selStep.progress || 0) === 0 && stepDetail.adjustments.length === 0 && (
                  <div style={{ padding: '32px 0', textAlign: 'center' }}>
                    <Icon name="clock" size={32} color="var(--border-strong)"/>
                    <div style={{ marginTop: 10, fontSize: 13, color: 'var(--fg-subtle)' }}>이전 단계 완료 후 시작됩니다</div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="h-stack between" style={{ padding: '11px 18px', borderTop: '1px solid var(--border)', flexShrink: 0, background: 'var(--bg-elev-2)' }}>
          <Button variant="ghost" onClick={onClose}>닫기</Button>
          <div className="h-stack gap-2">
            <Button variant="secondary" size="sm">v0.3 다운로드</Button>
            <Button size="sm" icon="play">워크스페이스 열기</Button>
          </div>
        </div>
      </aside>
    </>
  );
};

// ============== Submit modal ==============
const SubmitModal = ({ open, onClose, onShare, onOutput }) => {
  const [choice, setChoice] = useStateWS('share');
  if (!open) return null;
  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} style={{background: 'var(--bg-overlay)'}}/>
      <div style={{
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        width: 520, background: 'var(--bg-elev-1)', border: '1px solid var(--border)',
        borderRadius: 14, boxShadow: 'var(--shadow-lg)',
        zIndex: 102, overflow: 'hidden',
      }}>
        <div style={{padding: '20px 24px 8px'}}>
          <h3 style={{fontSize: 17, fontWeight: 600, marginBottom: 4}}>작업 제출</h3>
          <div style={{fontSize: 12.5, color: 'var(--fg-muted)'}}>M-1042 · 결제 모듈 PRD · v0.2</div>
        </div>
        <div style={{padding: '8px 24px 20px'}}>
          <div className="v-stack gap-2">
            {[
              {
                id: 'share',
                label: '공유 후 검토',
                desc: '팀원에게 공유 → 인라인 피드백 또는 수정 요청을 받음. 검토자 자동 추천: PM, 백엔드 리드.',
                icon: 'users',
              },
              {
                id: 'output',
                label: 'Output으로 바로',
                desc: '추가 검토 없이 Output 페이지로 이동. 저장 방식과 처리 에이전트를 선택.',
                icon: 'folder',
              },
            ].map(opt => (
              <label
                key={opt.id}
                className={`option-card${choice === opt.id ? ' on' : ''}`}
                style={{cursor: 'pointer', padding: 14}}
                onClick={() => setChoice(opt.id)}
              >
                <div className="h-stack gap-3" style={{marginBottom: 6}}>
                  <span style={{
                    width: 16, height: 16, borderRadius: 999,
                    border: `2px solid ${choice === opt.id ? 'var(--primary)' : 'var(--border-strong)'}`,
                    background: choice === opt.id ? 'var(--primary)' : 'transparent',
                    boxShadow: choice === opt.id ? 'inset 0 0 0 3px var(--bg-elev-1)' : 'none',
                    flexShrink: 0, marginTop: 2,
                  }}/>
                  <div style={{flex: 1}}>
                    <div style={{fontSize: 13.5, fontWeight: 600, color: 'var(--fg)'}}>{opt.label}</div>
                    <div style={{fontSize: 12, color: 'var(--fg-muted)', marginTop: 3, lineHeight: 1.55}}>{opt.desc}</div>
                  </div>
                  <Icon name={opt.icon} size={16} color="var(--fg-muted)"/>
                </div>
              </label>
            ))}
          </div>
        </div>
        <div className="h-stack between" style={{padding: '14px 24px', borderTop: '1px solid var(--border)', background: 'var(--bg-elev-2)'}}>
          <Button variant="ghost" onClick={onClose}>취소</Button>
          <Button icon="check" onClick={() => { onClose(); choice === 'share' ? onShare() : onOutput(); }}>
            {choice === 'share' ? '공유 후 검토하기' : 'Output으로 보내기'}
          </Button>
        </div>
      </div>
    </>
  );
};

// ============== Compact agent dots (WorkspaceB focus mode) ==============
const AgentDotList = () => {
  const agents = typeof AGENT_STATE !== 'undefined' ? AGENT_STATE : [];
  return (
    <div style={{
      padding: '14px 0',
      display: 'flex', flexDirection: 'column', gap: 14,
      alignItems: 'center',
      background: 'var(--bg-elev-1)',
    }}>
      {agents.map(a => {
        const dotColor = a.status === 'busy' ? ((AGENTS[a.kind] || {}).color || 'var(--info)')
          : a.status === 'wait' ? 'var(--warn)'
          : a.status === 'done' ? 'var(--success)'
          : 'var(--danger)';
        return (
          <div key={a.kind} title={`${a.label} — ${a.status === 'wait' ? '입력 필요' : a.task}`} style={{position: 'relative'}}>
            <AgentAvatar kind={a.kind} size={34} pulse={a.status === 'busy'}/>
            <span style={{
              position: 'absolute', bottom: -1, right: -1,
              width: 9, height: 9, borderRadius: 999,
              background: dotColor,
              border: '2px solid var(--bg-elev-1)',
            }}/>
            {a.coordination && (
              <span style={{
                position: 'absolute', top: -2, right: -4,
                width: 7, height: 7, borderRadius: 999,
                background: 'var(--warn)',
                border: '1.5px solid var(--bg-elev-1)',
              }}/>
            )}
          </div>
        );
      })}
    </div>
  );
};

// ============== Layouts ==============
const WorkspaceA = ({ onShare, onOutput }) => {
  const [preview, setPreview] = useStateWS(false);
  const [docOpen, setDocOpen] = useStateWS(false);
  const [submitOpen, setSubmitOpen] = useStateWS(false);
  const [sidePanel, setSidePanel] = useStateWS('workflow-agent');
  const [activeWorkflowId, setActiveWorkflowId] = useStateWS('spec-code');
  const [activeWorkflowMissionId, setActiveWorkflowMissionId] = useStateWS('spec');
  const [selectedWorkflowAgentId, setSelectedWorkflowAgentId] = useStateWS('spec');
  const showWorkflowAgent = () => setSidePanel('workflow-agent');
  return (
    <div style={{display: 'flex', flexDirection: 'column', height: '100%'}}>
      <MissionStatusStrip onOpenDoc={() => setDocOpen(true)} onSubmit={() => setSubmitOpen(true)}/>
      <MissionWorkflowBar
        activeId={activeWorkflowId}
        activeMissionId={activeWorkflowMissionId}
        selectedAgentId={selectedWorkflowAgentId}
        onSelectFlow={(flowId, flow) => {
          setActiveWorkflowId(flowId);
          if (flow) setActiveWorkflowMissionId(flow.missionId);
        }}
        onSelectMission={setActiveWorkflowMissionId}
        onSelectAgent={setSelectedWorkflowAgentId}
        onOpenWorkflowAgent={showWorkflowAgent}
      />
      <div style={{flex: 1, display: 'grid', gridTemplateColumns: '60% 40%', minHeight: 0}}>
        <div style={{borderRight: '1px solid var(--border)', minWidth: 0, display: 'flex', flexDirection: 'column'}}>
          <OrchestratorChat
            sideView={sidePanel}
            onShowWorkflow={showWorkflowAgent}
            onShowAgents={() => setSidePanel('active-agents')}
          />
        </div>
        <div style={{minWidth: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column'}}>
          {sidePanel === 'active-agents' ? (
            <SubagentMonitor embedded/>
          ) : (
            <MissionWorkflowAgentPanel
              activeId={activeWorkflowId}
              activeMissionId={activeWorkflowMissionId}
              selectedAgentId={selectedWorkflowAgentId}
            />
          )}
        </div>
      </div>
      <MissionDocDrawer open={docOpen} onClose={() => setDocOpen(false)}/>
      <SubmitModal open={submitOpen} onClose={() => setSubmitOpen(false)} onShare={onShare} onOutput={onOutput}/>
    </div>
  );
};

const WorkspaceB = ({ onShare, onOutput }) => {
  const [preview, setPreview] = useStateWS(false);
  const [docOpen, setDocOpen] = useStateWS(false);
  const [submitOpen, setSubmitOpen] = useStateWS(false);
  return (
    <div style={{display: 'flex', flexDirection: 'column', height: '100%'}}>
      <MissionStatusStrip onOpenDoc={() => setDocOpen(true)} onSubmit={() => setSubmitOpen(true)}/>
      <MissionWorkflowBar/>
      <div style={{flex: 1, display: 'grid', gridTemplateColumns: '1fr 60px', minHeight: 0}}>
        <div style={{borderRight: '1px solid var(--border)', minWidth: 0, display: 'flex', flexDirection: 'column', maxWidth: 920, margin: '0 auto', width: '100%'}}>
          <OrchestratorChat/>
        </div>
        <div style={{overflow: 'hidden auto'}}>
          <AgentDotList/>
        </div>
      </div>
      <MissionDocDrawer open={docOpen} onClose={() => setDocOpen(false)}/>
      <SubmitModal open={submitOpen} onClose={() => setSubmitOpen(false)} onShare={onShare} onOutput={onOutput}/>
    </div>
  );
};

const WorkspaceC = ({ onShare, onOutput }) => {
  const [docOpen, setDocOpen] = useStateWS(false);
  const [submitOpen, setSubmitOpen] = useStateWS(false);
  return (
    <div style={{display: 'flex', flexDirection: 'column', height: '100%'}}>
      <MissionStatusStrip onOpenDoc={() => setDocOpen(true)} onSubmit={() => setSubmitOpen(true)}/>
      <MissionWorkflowBar/>
      <div style={{display: 'grid', gridTemplateColumns: '420px 1fr 360px', flex: 1, minHeight: 0}}>
        <div style={{borderRight: '1px solid var(--border)', minWidth: 0, display: 'flex', flexDirection: 'column'}}>
          <OrchestratorChat/>
        </div>
        <div style={{minWidth: 0, padding: 24, overflow: 'auto', background: 'var(--bg)'}} className="col-scroll">
          <div className="v-stack gap-4" style={{maxWidth: 800, margin: '0 auto'}}>
            <div className="h-stack between">
              <div>
                <div style={{fontSize: 11.5, color: 'var(--fg-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4}}>Output Preview</div>
                <h3 style={{fontSize: 18, fontWeight: 600}}>결제 모듈 PRD</h3>
              </div>
              <Button size="sm" variant="ghost">v0.2 ↓</Button>
            </div>
            <div className="preview-frame">
              <h2>1. 개요</h2>
              <p style={{color: 'var(--fg-muted)', fontSize: 13}}>토스페이먼츠 메인 / Stripe fallback.</p>
              <h3>2. 결제 흐름</h3>
              <ul>
                <li>장바구니 → 결제 페이지 (단일 단계)</li>
                <li>토스 SDK 결제 위젯 렌더링</li>
              </ul>
              <div className="code">{`POST /api/payments/verify
{ "orderId": "ord_8H2K9X", "amount": 29900 }`}</div>
            </div>
          </div>
        </div>
        <div style={{borderLeft: '1px solid var(--border)', minWidth: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column'}}>
          <SubagentMonitor embedded/>
        </div>
      </div>
      <MissionDocDrawer open={docOpen} onClose={() => setDocOpen(false)}/>
      <SubmitModal open={submitOpen} onClose={() => setSubmitOpen(false)} onShare={onShare} onOutput={onOutput}/>
    </div>
  );
};

const Workspace = ({ variant = 'default', onShare, onOutput }) => {
  if (variant === 'focus')    return <WorkspaceB onShare={onShare} onOutput={onOutput}/>;
  if (variant === 'three-up') return <WorkspaceC onShare={onShare} onOutput={onOutput}/>;
  return <WorkspaceA onShare={onShare} onOutput={onOutput}/>;
};

Object.assign(window, { Workspace, MISSION_STEPS });
