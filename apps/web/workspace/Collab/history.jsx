/* global React, Icon, Button, Badge, Avatar, AgentAvatar, AGENTS */
const { useState: useStateHist, useMemo: useMemoHist } = React;

// =====================================================================
// 작업 이력
//   - DOCS / Mission 검색
//   - Graph hierarchy: DOCS -> Mission -> Goal
//   - DOCS 본문 안에서 인라인 작업 이력 trace 확인
//   - 보고서 / 배포 미션 / 공유 피드백 산출물로 이동
// =====================================================================

const HISTORY_TREE = [
  {
    id: 'd-sprint', kind: 'doc', emoji: '📋', title: 'Sprint Notes · 2026-W22', meta: '이지수 · 오늘 1:24',
    missions: [
      {
        id: 'M-1042', title: '결제 모듈 PRD 작성', state: 'active',
        goals: [
          { id: 'g-1042-1', title: '에러 케이스 §3 보강', agent: 'spec' },
          { id: 'g-1042-2', title: '하이브리드 SDK 통합 스파이크', agent: 'code' },
        ],
      },
      {
        id: 'M-1040', title: '결제 검증 QA 시나리오', state: 'active',
        goals: [
          { id: 'g-1040-1', title: '엣지 케이스 6종 작성', agent: 'qa' },
        ],
      },
    ],
  },
  {
    id: 'd-prd', kind: 'doc', emoji: '📄', title: '결제 모듈 PRD v0.2', meta: '이지수 · 어제 6:12',
    missions: [
      {
        id: 'M-1039', title: 'API v2.1 변경점 문서화', state: 'done',
        goals: [
          { id: 'g-1039-1', title: '변경점 레퍼런스 작성', agent: 'doc' },
        ],
      },
      {
        id: 'M-1044', title: 'webhook 멱등성 처리 구현', state: 'active',
        goals: [
          { id: 'g-1044-1', title: 'payments fallback patch 검토', agent: 'code' },
        ],
      },
    ],
  },
];

const HISTORY_WORKFLOWS = [
  {
    id: 'wf-payments', kind: 'workflow', title: '결제 모듈 검토 workflow', meta: 'output.jsx · 산출물 승인 흐름',
    docId: 'd-prd', missionIds: ['M-1042', 'M-1044'], goalIds: ['g-1042-1', 'g-1042-2', 'g-1044-1'],
  },
  {
    id: 'wf-qa', kind: 'workflow', title: 'QA scenario workflow', meta: 'share.jsx · 공동 검토 흐름',
    docId: 'd-sprint', missionIds: ['M-1040'], goalIds: ['g-1040-1'],
  },
  {
    id: 'wf-docs', kind: 'workflow', title: 'API 변경 문서화 workflow', meta: 'notion-dashboard.jsx · 배포된 미션 문서',
    docId: 'd-sprint', missionIds: ['M-1039'], goalIds: ['g-1039-1'],
  },
];

const HISTORY_DOCS_FALLBACK = [
  {
    id: 'd-sprint', emoji: '📋', title: 'Sprint Notes · 2026-W22', updated: '오늘 오후 1:24',
    blocks: [
      { id: 's-b1', type: 'h1', text: '5월 4주차 스프린트 노트' },
      { id: 's-b2', type: 'meta', initials: 'JL', color: '#8E97E8', name: '이지수', last: '오늘 1:24 편집' },
      { id: 's-b3', type: 'callout', icon: '🎯', text: '이번 스프린트는 결제 모듈 v2와 온보딩 리워크가 핵심. PG는 토스 메인 / Stripe fallback으로 합의됨.' },
      { id: 's-b8', type: 'h2', text: '이번 주 해야 할 작업' },
      { id: 's-b10', type: 'todo', text: '결제 모듈 PRD 섹션 3 (에러 케이스) 보강', candidate: true },
      { id: 's-b11', type: 'todo', text: '토스 SDK — 하이브리드 통합 스파이크', candidate: true },
      { id: 's-b12', type: 'todo', text: '결제 실패 시나리오 6종 QA 시나리오 작성', candidate: true },
      { id: 's-b14', type: 'todo', text: 'API 변경점 가이드 v2.1 — 프론트 팀 공유', candidate: true },
      { id: 's-b16', type: 'bullet', text: '결제 검증 webhook 멱등성 — 박성호 의견 수렴 필요.' },
    ],
  },
  {
    id: 'd-prd', emoji: '📄', title: '결제 모듈 PRD', updated: '어제 오후 6:12',
    blocks: [
      { id: 'p-b1', type: 'h1', text: '결제 모듈 PRD v0.2' },
      { id: 'p-b2', type: 'meta', initials: 'JL', color: '#8E97E8', name: '이지수', last: '어제 6:12 편집' },
      { id: 'p-b3', type: 'callout', icon: '⚠️', text: 'v0.2는 토스 메인 + Stripe fallback 결정 반영본. 검토 의견 2건 미해결.' },
      { id: 'p-b4', type: 'h2', text: '1. 개요' },
      { id: 'p-b5', type: 'p', text: 'Pebble v2의 결제 모듈은 토스를 메인으로, Stripe를 글로벌 fallback으로 둔다.' },
      { id: 'p-b6', type: 'h2', text: '2. 결제 흐름' },
      { id: 'p-b7', type: 'bullet', text: '장바구니 → 결제 페이지 (단일 단계)' },
      { id: 'p-b8', type: 'bullet', text: '토스 SDK가 결제 위젯 렌더링' },
      { id: 'p-b9', type: 'todo', text: '에러 케이스 6종 명세 추가 (PRD §3)', candidate: true },
      { id: 'p-b10', type: 'todo', text: '국제 카드 분기 알고리즘 정의', candidate: true },
      { id: 'p-b11', type: 'h2', text: '3. 검증' },
      { id: 'p-b12', type: 'code', text: 'POST /api/payments/verify\n{ "orderId": "ord_8H2K9X", "amount": 29900 }' },
    ],
  },
  {
    id: 'd-brief', emoji: '🎨', title: 'Design Brief · Onboarding', updated: '3일 전',
    blocks: [
      { id: 'b-b1', type: 'h1', text: '온보딩 리워크 브리프' },
      { id: 'b-b5', type: 'todo', text: '온보딩 3-step 와이어 → 인터랙션 명세', candidate: true },
      { id: 'b-b6', type: 'todo', text: '온보딩 카피 톤 리뷰 (현재 톤 분석 + 제안)', candidate: true },
    ],
  },
];

const HISTORY_REPORTS = {
  'rp-1042-1': {
    id: 'rp-1042-1', type: 'doc', title: 'PRD §3 · 결제 에러 케이스 정의서', savedAt: '오늘 14:22',
    source: 'notion-dashboard.jsx · MissionReportModal',
    summary: '토스 SDK 에러 코드를 사용자 영향도별로 분류하고 PRD 섹션 3에 반영한 정의서.',
    blocks: [
      { h: '에러 분류' },
      { p: '결제 응답을 사용자 영향도에 따라 치명적 실패, 복구 가능 경고, 정보성 중복 요청으로 분류했습니다.' },
      { list: ['PAY_DECLINED: 다른 결제 수단 안내', 'PAY_TIMEOUT: 폴링 후 결과 확정', 'PAY_DUPLICATE: 기존 트랜잭션 결과 재사용'] },
    ],
  },
  'rp-1040-1': {
    id: 'rp-1040-1', type: 'report', title: '결제 검증 QA 시나리오 v1', savedAt: '오늘 14:20',
    source: 'share.jsx · 리뷰 피드백',
    summary: '카드사 오류, 중복 결제, 네트워크 단절 등 엣지 케이스 6종 시나리오.',
    blocks: [
      { h: '시나리오 목록' },
      { list: ['정상 결제 후 영수증 발급', '카드사 거절 후 대체 수단 안내', '네트워크 단절 후 상태 폴링', '중복 요청 멱등 처리'] },
    ],
  },
  'rp-1039-1': {
    id: 'rp-1039-1', type: 'doc', title: 'API v2.1 변경점 레퍼런스', savedAt: '어제 14:05',
    source: 'notion-dashboard.jsx · 배포된 미션 문서',
    summary: '변경 API 분류, 요청/응답 예시, 마이그레이션 노트를 정리한 문서.',
    blocks: [
      { h: '주요 변경' },
      { list: ['POST /pay: Idempotency-Key 헤더 필수', 'GET /pay/{id}: PENDING 상태 추가', 'webhook payload: signature v2 적용'] },
    ],
  },
  'rp-share-review': {
    id: 'rp-share-review', type: 'report', title: 'PRD_NET-REVIEW · 네트워크 타입 결제 검토 보고서', savedAt: '공유 단계 14:31',
    source: 'share.jsx · 공유 & 피드백',
    summary: '공유 보고서에서 본문 인라인 코멘트와 AI 작업 조정 내역을 통해 PRD 수정 근거를 추적합니다.',
    blocks: [
      { h: '인라인 피드백' },
      { p: '“글로벌 카드 결제 실패 또는 미지원 상황”의 판단 기준과 “단일 단계 결제” 표현이 주요 검토 지점으로 표시되었습니다.' },
      { list: ['fallback 응답 코드 기준 명시 필요', 'UX 단계와 SDK 내부 처리 단계 분리', 'webhook 멱등성 처리 명시'] },
    ],
  },
  'rp-output-pay-flow': {
    id: 'rp-output-pay-flow', type: 'report', title: '결제 생성 책임 · Stripe + 토스 SDK 분석', savedAt: '산출물 v1.5',
    source: 'output.jsx · Output report',
    summary: 'Server-side prepare 방식과 webhook 검증 책임을 산출물 승인용 보고서로 정리했습니다.',
    blocks: [
      { h: '결정 근거' },
      { p: '서버가 결제 준비, orderId 발급, webhook 검증, 멱등성 보장을 담당하고 클라이언트는 위젯 렌더링과 사용자 입력만 담당하도록 책임을 나눕니다.' },
    ],
  },
  'rp-output-design': {
    id: 'rp-output-design', type: 'report', title: '결제 실패 복구 화면 · before -> after', savedAt: '산출물 v1.5',
    source: 'output.jsx · Output report',
    summary: '결제 실패를 종료 상태가 아니라 승인 확인과 재시도가 가능한 복구 상태로 다루는 디자인 조정 결과.',
    blocks: [
      { h: '채택안' },
      { p: 'A안은 사용자가 같은 화면 안에서 승인 확인, 재시도, 결제 수단 변경을 선택할 수 있게 합니다.' },
    ],
  },
  'rp-output-code': {
    id: 'rp-output-code', type: 'code', title: 'payments fallback patch · diff 포함 여부', savedAt: '산출물 v1.5',
    source: 'output.jsx · Output report',
    summary: 'fallback 조건, orderId 멱등성, webhook 지연 테스트를 PR 본문과 appendix에 나누어 포함하도록 정리했습니다.',
    blocks: [
      { h: '검토 포인트' },
      { list: ['fallback 조건의 범위 제한', '동일 orderId 재요청 차단', 'webhook 지연 후 상태 조회 테스트'] },
    ],
  },
};

const HISTORY_TRACES = [
  {
    id: 'tr-sprint-prd-s3', docId: 'd-sprint', blockId: 's-b10', missionId: 'M-1042', goalId: 'g-1042-1', workflowId: 'wf-payments', reportId: 'rp-1042-1',
    kind: 'mission', agent: 'spec', status: '진행 중', source: 'notion-dashboard.jsx · 미션 추출',
    title: '결제 모듈 PRD §3 보강 미션으로 배포',
    summary: '스프린트 노트의 todo에서 Spec/Doc 미션이 생성되었고 PRD §3 보고서로 이어졌습니다.',
  },
  {
    id: 'tr-prd-error-case', docId: 'd-prd', blockId: 'p-b9', missionId: 'M-1042', goalId: 'g-1042-1', workflowId: 'wf-payments', reportId: 'rp-1042-1',
    kind: 'report', agent: 'spec', status: '보고서 생성', source: 'notion-dashboard.jsx · 배포된 미션 문서',
    title: 'PRD 누락 섹션이 에러 케이스 정의서로 연결됨',
    summary: 'PRD의 “에러 케이스 6종 명세 추가” 블록이 보고서 snapshot의 원문 근거로 표시됩니다.',
  },
  {
    id: 'tr-sprint-qa', docId: 'd-sprint', blockId: 's-b12', missionId: 'M-1040', goalId: 'g-1040-1', workflowId: 'wf-qa', reportId: 'rp-1040-1',
    kind: 'mission', agent: 'qa', status: 'QA 초안', source: 'share.jsx · 리뷰 피드백',
    title: '결제 실패 QA 시나리오 작성',
    summary: 'QA 시나리오 초안과 공유 피드백이 결제 실패 복구 기준을 보강했습니다.',
  },
  {
    id: 'tr-prd-overview-share', docId: 'd-prd', blockId: 'p-b5', missionId: 'M-1042', goalId: 'g-1042-1', workflowId: 'wf-payments', reportId: 'rp-share-review',
    kind: 'feedback', agent: 'report', status: '피드백', source: 'share.jsx · 인라인 코멘트',
    title: 'fallback 판단 기준 코멘트',
    summary: '“글로벌 카드 결제 실패 또는 미지원 상황”의 판단 기준이 모호하다는 피드백이 연결되었습니다.',
  },
  {
    id: 'tr-prd-flow-share', docId: 'd-prd', blockId: 'p-b7', missionId: 'M-1042', goalId: 'g-1042-2', workflowId: 'wf-payments', reportId: 'rp-share-review',
    kind: 'feedback', agent: 'report', status: 'AI 조정',
    source: 'share.jsx · AI 작업 조정 내역',
    title: '단일 단계 결제 표현 조정',
    summary: '사용자 여정 기준인지 SDK 내부 처리 기준인지 분리해야 한다는 AI 조정 내역이 붙었습니다.',
  },
  {
    id: 'tr-prd-verify-output', docId: 'd-prd', blockId: 'p-b11', missionId: 'M-1044', goalId: 'g-1044-1', workflowId: 'wf-payments', reportId: 'rp-output-code',
    kind: 'output', agent: 'code', status: '산출물 검토', source: 'output.jsx · 코드 산출물 검토',
    title: 'payments fallback patch 검토',
    summary: '검증 섹션이 fallback patch, diff appendix, 테스트 커버리지 보고서로 이어졌습니다.',
  },
  {
    id: 'tr-prd-verify-pay-flow', docId: 'd-prd', blockId: 'p-b12', missionId: 'M-1044', goalId: 'g-1044-1', workflowId: 'wf-payments', reportId: 'rp-output-pay-flow',
    kind: 'output', agent: 'report', status: '결정 반영', source: 'output.jsx · 결제 책임 경계 보고서',
    title: 'Server-side prepare 결정 근거',
    summary: 'verify API 예시가 서버 책임, webhook 검증, orderId 멱등성 보고서와 연결됩니다.',
  },
  {
    id: 'tr-sprint-api-guide', docId: 'd-sprint', blockId: 's-b14', missionId: 'M-1039', goalId: 'g-1039-1', workflowId: 'wf-docs', reportId: 'rp-1039-1',
    kind: 'mission', agent: 'doc', status: '완료', source: 'notion-dashboard.jsx · 미션 문서',
    title: 'API 변경점 가이드 v2.1 문서화',
    summary: '프론트 팀 공유용 변경점 가이드가 API v2.1 레퍼런스로 저장되었습니다.',
  },
];

const HIST_KIND = {
  doc:      { label: 'DOCS', color: '#8E97E8', icon: 'file' },
  mission:  { label: 'Mission', color: '#2C7CD1', icon: 'sparkles' },
  goal:     { label: 'Goal', color: '#3BB371', icon: 'check' },
  workflow: { label: 'Workflow', color: '#3FB6A8', icon: 'branch' },
  report:   { label: 'Report', color: '#6E7682', icon: 'folder' },
  feedback: { label: 'Feedback', color: '#E3A53A', icon: 'list' },
  output:   { label: 'Output', color: '#B5489E', icon: 'activity' },
};

const REPORT_TYPE = {
  doc:    { label: '문서', color: '#8E97E8', icon: 'file' },
  code:   { label: '코드', color: '#E3A53A', icon: 'code' },
  report: { label: '보고서', color: '#3BB371', icon: 'folder' },
};

const getHistoryDocs = () => {
  const externalDocs = (typeof window !== 'undefined' && Array.isArray(window.DOCS)) ? window.DOCS : [];
  const byId = {};
  [...HISTORY_DOCS_FALLBACK, ...externalDocs].forEach((doc) => { byId[doc.id] = doc; });
  return Object.values(byId);
};

const buildHistoryIndex = () => {
  const idx = {};
  HISTORY_TREE.forEach((doc) => {
    idx[doc.id] = { id: doc.id, kind: 'doc', node: doc, title: doc.title, docId: doc.id };
    (doc.missions || []).forEach((m) => {
      idx[m.id] = { id: m.id, kind: 'mission', node: m, title: m.title, docId: doc.id };
      (m.goals || []).forEach((g) => {
        idx[g.id] = { id: g.id, kind: 'goal', node: g, title: g.title, docId: doc.id, missionId: m.id, agent: g.agent };
      });
    });
  });
  HISTORY_WORKFLOWS.forEach((workflow) => {
    idx[workflow.id] = { id: workflow.id, kind: 'workflow', node: workflow, title: workflow.title, docId: workflow.docId };
  });
  return idx;
};

const buildMissionRows = () => {
  const rows = [];
  HISTORY_TREE.forEach((doc) => (doc.missions || []).forEach((mission) => {
    const traceCount = HISTORY_TRACES.filter(trace => trace.missionId === mission.id).length;
    rows.push({ ...mission, docId: doc.id, docTitle: doc.title, traceCount });
  }));
  return rows;
};

const tracesForDoc = (docId) => HISTORY_TRACES.filter(trace => trace.docId === docId);
const tracesForBlock = (docId, blockId) => HISTORY_TRACES.filter(trace => trace.docId === docId && trace.blockId === blockId);
const tracesForMission = (missionId) => HISTORY_TRACES.filter(trace => trace.missionId === missionId);
const tracesForGoal = (goalId) => HISTORY_TRACES.filter(trace => trace.goalId === goalId);
const tracesForWorkflow = (workflowId) => HISTORY_TRACES.filter(trace => trace.workflowId === workflowId);
const getTreeDoc = (docId) => HISTORY_TREE.find(doc => doc.id === docId) || HISTORY_TREE[0];
const getMissionInTree = (missionId) => {
  for (const doc of HISTORY_TREE) {
    const mission = (doc.missions || []).find(m => m.id === missionId);
    if (mission) return { doc, mission };
  }
  return null;
};
const getGoalInTree = (goalId) => {
  for (const doc of HISTORY_TREE) {
    for (const mission of doc.missions || []) {
      const goal = (mission.goals || []).find(g => g.id === goalId);
      if (goal) return { doc, mission, goal };
    }
  }
  return null;
};

const TypeBadge = ({ kind }) => {
  const k = HIST_KIND[kind] || HIST_KIND.report;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 22, padding: '0 8px', borderRadius: 999, background: k.color + '22', color: k.color, fontSize: 10.8, fontWeight: 800 }}>
      <Icon name={k.icon} size={11} />{k.label}
    </span>
  );
};

const ReportTypeBadge = ({ type }) => {
  const t = REPORT_TYPE[type] || REPORT_TYPE.report;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 22, padding: '0 8px', borderRadius: 999, background: t.color + '20', color: t.color, fontSize: 11, fontWeight: 800 }}>
      <Icon name={t.icon} size={11} />{t.label}
    </span>
  );
};

const TreeRow = ({ level, kind, title, agent, selected, onSelect, traceCount }) => {
  const k = HIST_KIND[kind];
  return (
    <button onClick={onSelect} style={{
      width: '100%', display: 'flex', alignItems: 'center', gap: 8,
      padding: '8px 10px 8px ' + (10 + level * 18) + 'px',
      borderRadius: 8, border: '1px solid ' + (selected ? k.color : 'transparent'),
      background: selected ? k.color + '15' : 'transparent', color: 'var(--fg)',
      fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left',
    }}>
      <span style={{ width: 8, height: 8, borderRadius: kind === 'goal' ? 2 : 999, background: k.color, flexShrink: 0 }} />
      <span className="u-truncate" style={{ fontSize: 12.5, fontWeight: selected ? 800 : 600 }}>{title}</span>
      {agent && AGENTS[agent] && <span style={{ marginLeft: 'auto', flexShrink: 0 }}><AgentAvatar kind={agent} size={15} /></span>}
      {!!traceCount && <span style={{ marginLeft: 'auto', minWidth: 18, height: 18, borderRadius: 999, background: k.color + '22', color: k.color, fontSize: 10, fontWeight: 850, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{traceCount}</span>}
    </button>
  );
};

const getScopedHierarchy = ({ selectedDocId, selectedMissionId, selectedWorkflowId, selectedNodeId }) => {
  if (selectedWorkflowId) {
    const workflow = HISTORY_WORKFLOWS.find(item => item.id === selectedWorkflowId);
    const docs = HISTORY_TREE.map((doc) => ({
      ...doc,
      missions: (doc.missions || [])
        .filter(mission => workflow && workflow.missionIds.includes(mission.id))
        .map(mission => ({ ...mission, goals: (mission.goals || []).filter(goal => workflow.goalIds.includes(goal.id)) })),
    })).filter(doc => (doc.missions || []).length);
    return { label: 'Workflow scope', docs, workflow };
  }
  if (selectedNodeId && selectedNodeId.startsWith('g-')) {
    const found = getGoalInTree(selectedNodeId);
    if (found) return { label: 'Goal scope', docs: [{ ...found.doc, missions: [{ ...found.mission, goals: [found.goal] }] }] };
  }
  if (selectedMissionId) {
    const found = getMissionInTree(selectedMissionId);
    if (found) return { label: 'Mission scope', docs: [{ ...found.doc, missions: [found.mission] }] };
  }
  const doc = getTreeDoc(selectedDocId);
  return { label: 'DOCS scope', docs: [{ ...doc, missions: doc.missions || [] }] };
};

const GraphHierarchy = ({ selectedId, selectedDocId, selectedMissionId, selectedWorkflowId, onSelectNode }) => {
  const scope = getScopedHierarchy({ selectedDocId, selectedMissionId, selectedWorkflowId, selectedNodeId: selectedId });
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
        <div className="section-title">Graph hierarchy</div>
        <div style={{ marginTop: 4, fontSize: 11, color: 'var(--fg-subtle)' }}>{scope.label} · DOCS -> Mission -> Goal</div>
      </div>
      <div className="col-scroll" style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
        {scope.workflow && (
          <TreeRow
            level={0}
            kind="workflow"
            title={scope.workflow.title}
            selected={selectedId === scope.workflow.id}
            traceCount={tracesForWorkflow(scope.workflow.id).length}
            onSelect={() => onSelectNode(scope.workflow.id, 'workflow')}
          />
        )}
        {(scope.docs || []).map((doc) => (
          <div key={doc.id} style={{ marginBottom: 5 }}>
            <TreeRow
              level={scope.workflow ? 1 : 0}
              kind="doc"
              title={doc.title}
              selected={selectedId === doc.id}
              traceCount={tracesForDoc(doc.id).length}
              onSelect={() => onSelectNode(doc.id, 'doc')}
            />
            {(doc.missions || []).map((m) => (
              <div key={m.id}>
                <TreeRow
                  level={scope.workflow ? 2 : 1}
                  kind="mission"
                  title={m.title}
                  selected={selectedId === m.id}
                  traceCount={tracesForMission(m.id).length}
                  onSelect={() => onSelectNode(m.id, 'mission')}
                />
                {(m.goals || []).map((g) => (
                  <TreeRow
                    key={g.id}
                    level={scope.workflow ? 3 : 2}
                    kind="goal"
                    title={g.title}
                    agent={g.agent}
                    selected={selectedId === g.id}
                    traceCount={tracesForGoal(g.id).length}
                    onSelect={() => onSelectNode(g.id, 'goal')}
                  />
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

const HistReportBlock = ({ block }) => {
  if (block.h) return <h4 style={{ fontSize: 14.5, fontWeight: 850, margin: '18px 0 8px' }}>{block.h}</h4>;
  if (block.p) return <p style={{ margin: '0 0 10px', fontSize: 13, lineHeight: 1.75, color: 'var(--fg-muted)' }}>{block.p}</p>;
  if (block.list) return <ul style={{ margin: '0 0 12px', paddingLeft: 18 }}>{block.list.map((item, i) => <li key={i} style={{ marginBottom: 6, fontSize: 12.8, lineHeight: 1.6 }}>{item}</li>)}</ul>;
  if (block.code) return <pre style={{ margin: '8px 0 12px', padding: 12, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-inset)', fontSize: 12, lineHeight: 1.6, overflowX: 'auto' }}><code>{block.code}</code></pre>;
  return null;
};

const InlineTraceChips = ({ traces, activeTraceId, onSelectTrace }) => {
  if (!traces.length) return null;
  return (
    <span style={{ display: 'inline-flex', gap: 5, marginLeft: 8, verticalAlign: 'middle', flexWrap: 'wrap' }}>
      {traces.map((trace) => {
        const k = HIST_KIND[trace.kind] || HIST_KIND.report;
        const active = trace.id === activeTraceId;
        return (
          <button key={trace.id} onClick={(e) => { e.stopPropagation(); onSelectTrace(trace.id); }} title={trace.title} style={{
            display: 'inline-flex', alignItems: 'center', gap: 4, height: 20, padding: '0 7px',
            borderRadius: 999, border: '1px solid ' + (active ? k.color : 'var(--border)'),
            background: active ? k.color + '20' : 'var(--bg-elev-2)', color: active ? k.color : 'var(--fg-muted)',
            fontSize: 10.5, fontWeight: 800, fontFamily: 'inherit', cursor: 'pointer',
          }}>
            <Icon name={k.icon} size={10} />작업 {trace.status}
          </button>
        );
      })}
    </span>
  );
};

const relatedPreviousTraces = (trace, scopedTraces) => {
  const currentIndex = HISTORY_TRACES.findIndex(item => item.id === trace.id);
  return scopedTraces
    .filter(item => item.id !== trace.id)
    .filter(item => item.missionId === trace.missionId || item.workflowId === trace.workflowId || item.goalId === trace.goalId)
    .filter(item => currentIndex < 0 || HISTORY_TRACES.findIndex(base => base.id === item.id) < currentIndex)
    .slice(-2);
};

const DocumentBlock = ({ doc, block, scopedTraces, activeTraceId, onSelectTrace }) => {
  const scopedIds = new Set((scopedTraces || []).map(trace => trace.id));
  const traces = tracesForBlock(doc.id, block.id).filter(trace => scopedIds.has(trace.id));
  const active = traces.some(trace => trace.id === activeTraceId);
  const refs = traces.flatMap(trace => relatedPreviousTraces(trace, scopedTraces || [])).filter((trace, index, arr) => arr.findIndex(item => item.id === trace.id) === index);
  const base = {
    position: 'relative',
    padding: traces.length ? '8px 10px' : '4px 0',
    margin: traces.length ? '6px -10px' : 0,
    borderRadius: 8,
    background: active ? 'var(--primary-soft)' : traces.length ? 'var(--bg-subtle)' : 'transparent',
    boxShadow: active ? 'inset 3px 0 0 var(--primary)' : traces.length ? 'inset 3px 0 0 var(--border-strong)' : 'none',
  };
  const chip = <InlineTraceChips traces={traces} activeTraceId={activeTraceId} onSelectTrace={onSelectTrace} />;
  const refLine = refs.length ? (
    <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      <span style={{ fontSize: 10.5, fontWeight: 850, color: 'var(--fg-subtle)' }}>이전 작업 참조</span>
      {refs.map((trace) => {
        const report = HISTORY_REPORTS[trace.reportId];
        const k = HIST_KIND[trace.kind] || HIST_KIND.report;
        return (
          <button key={trace.id} onClick={() => onSelectTrace(trace.id)} style={{
            height: 21, display: 'inline-flex', alignItems: 'center', gap: 4, padding: '0 7px',
            borderRadius: 999, border: '1px solid var(--border)', background: 'var(--bg-elev-2)',
            color: k.color, fontFamily: 'inherit', fontSize: 10.5, fontWeight: 800, cursor: 'pointer',
          }}>
            <Icon name={k.icon} size={10} />{report ? report.title : trace.title}
          </button>
        );
      })}
    </div>
  ) : null;

  if (block.type === 'h1') return <div style={base}><h1 style={{ fontSize: 23, fontWeight: 850, margin: 0 }}>{block.text}{chip}</h1>{refLine}</div>;
  if (block.type === 'h2') return <div style={base}><h2 style={{ fontSize: 15.5, fontWeight: 800, margin: '12px 0 4px' }}>{block.text}{chip}</h2>{refLine}</div>;
  if (block.type === 'meta') return (
    <div style={{ ...base, display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 12, marginBottom: 14, borderBottom: '1px solid var(--border)' }}>
      <Avatar initials={block.initials || 'JL'} color={block.color || '#8E97E8'} size={20} />
      <span style={{ fontSize: 12.5, fontWeight: 700 }}>{block.name || '이지수'}</span>
      <span style={{ fontSize: 11.5, color: 'var(--fg-subtle)' }}>· {block.last || doc.updated}</span>
      {chip}
      {refLine}
    </div>
  );
  if (block.type === 'callout') return (
    <div style={base}>
      <div style={{ display: 'flex', gap: 10, padding: 12, border: '1px solid var(--border)', borderRadius: 9, background: 'var(--bg-elev-2)' }}>
        <span>{block.icon || '💡'}</span>
        <div style={{ fontSize: 12.8, lineHeight: 1.65 }}>{block.text}{chip}</div>
      </div>
      {refLine}
    </div>
  );
  if (block.type === 'todo') return (
    <div style={base}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, lineHeight: 1.65 }}>
        <span style={{ flexShrink: 0, marginTop: 3, width: 15, height: 15, borderRadius: 4, border: `1.5px solid ${block.checked ? 'var(--success)' : 'var(--border-strong)'}`, background: block.checked ? 'var(--success)' : 'transparent', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{block.checked && <Icon name="check" size={10} color="#fff" />}</span>
        <span style={{ flex: 1 }}>{block.text}{chip}</span>
      </div>
      {refLine}
    </div>
  );
  if (block.type === 'bullet') return <div style={base}><div style={{ display: 'flex', gap: 10, fontSize: 13, lineHeight: 1.7 }}><span style={{ color: 'var(--fg-muted)' }}>•</span><span>{block.text}{chip}</span></div>{refLine}</div>;
  if (block.type === 'code') return <div style={base}><pre style={{ margin: 0, padding: 12, borderRadius: 8, background: 'var(--bg-inset)', border: '1px solid var(--border)', fontSize: 12, lineHeight: 1.55 }}><code>{block.text}</code></pre>{chip}{refLine}</div>;
  return <div style={base}><p style={{ fontSize: 13, lineHeight: 1.7, margin: 0 }}>{block.text}{chip}</p>{refLine}</div>;
};

const InlineTraceReportStack = ({ traces, activeTraceId, onSelectTrace }) => {
  if (!traces.length) {
    return (
      <div style={{ padding: 16, color: 'var(--fg-subtle)', fontSize: 12.5, lineHeight: 1.6 }}>
        현재 선택 범위에 연결된 Inline trace가 없습니다.
      </div>
    );
  }
  return (
    <div style={{ borderLeft: '1px solid var(--border)', background: 'var(--bg-subtle)', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
        <div className="section-title">INLINE TRACE</div>
        <div style={{ marginTop: 5, fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.55 }}>DOCS, Mission, Goal, Workflow 유형별 보고서 내용을 한 번에 확인합니다.</div>
      </div>
      <div className="col-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 12 }}>
        {traces.map((trace) => {
          const report = HISTORY_REPORTS[trace.reportId];
          const active = trace.id === activeTraceId;
          const refs = relatedPreviousTraces(trace, traces);
          return (
            <button key={trace.id} onClick={() => onSelectTrace(trace.id)} style={{
              width: '100%', textAlign: 'left', border: '1px solid ' + (active ? 'var(--primary)' : 'var(--border)'),
              background: active ? 'var(--primary-soft)' : 'var(--bg-elev-1)', borderRadius: 9, padding: 12, marginBottom: 10,
              color: 'var(--fg)', fontFamily: 'inherit', cursor: 'pointer',
            }}>
              <div className="h-stack gap-2" style={{ marginBottom: 8, flexWrap: 'wrap' }}>
                <TypeBadge kind={trace.kind} />
                {report && <ReportTypeBadge type={report.type} />}
                {trace.agent && AGENTS[trace.agent] && <AgentAvatar kind={trace.agent} size={18} />}
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 850, lineHeight: 1.35 }}>{trace.title}</div>
              <div style={{ marginTop: 5, fontSize: 12, color: active ? 'var(--primary-soft-fg)' : 'var(--fg-muted)', lineHeight: 1.55 }}>{trace.summary}</div>
              {report && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 850 }}>{report.title}</div>
                  <div style={{ marginTop: 3, fontSize: 10.8, color: 'var(--fg-subtle)' }}>{report.savedAt} · {report.source}</div>
                  {(report.blocks || []).slice(0, 2).map((block, i) => <HistReportBlock key={i} block={block} />)}
                </div>
              )}
              {!!refs.length && (
                <div style={{ marginTop: 8, display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)', fontWeight: 850 }}>참조</span>
                  {refs.map(ref => <span key={ref.id} style={{ fontSize: 10.5, color: 'var(--fg-muted)' }}>{ref.title}</span>)}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const DocumentReader = ({ doc, scopedTraces, activeTraceId, onSelectTrace }) => (
  <div className="card" style={{ padding: 0, overflow: 'hidden', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
    <div className="h-stack between" style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', gap: 12 }}>
      <div style={{ minWidth: 0 }}>
        <div className="section-title" style={{ marginBottom: 5 }}>DOCS inline trace</div>
        <div className="u-truncate" style={{ fontSize: 17, fontWeight: 850 }}>{doc.emoji || '📄'} {doc.title}</div>
        <div style={{ marginTop: 3, fontSize: 11.5, color: 'var(--fg-subtle)' }}>{doc.updated || '최근 편집'} · 현재 범위 trace {(scopedTraces || []).length}개</div>
      </div>
      <Badge tone={(scopedTraces || []).length ? 'primary' : 'neutral'}>{(scopedTraces || []).length ? 'trace enabled' : 'no trace'}</Badge>
    </div>
    <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 390px' }}>
      <div className="col-scroll" style={{ overflowY: 'auto', padding: '22px 34px' }}>
        {(doc.blocks || []).map((block) => (
          <DocumentBlock key={block.id} doc={doc} block={block} scopedTraces={scopedTraces} activeTraceId={activeTraceId} onSelectTrace={onSelectTrace} />
        ))}
      </div>
      <InlineTraceReportStack traces={scopedTraces || []} activeTraceId={activeTraceId} onSelectTrace={onSelectTrace} />
    </div>
  </div>
);

const DocMissionSearch = ({ docs, missions, workflows, query, setQuery, selectedDocId, selectedMissionId, selectedWorkflowId, onSelectDoc, onSelectMission, onSelectWorkflow }) => {
  const q = query.trim().toLowerCase();
  const filteredDocs = docs.filter(doc => !q || [doc.title, doc.updated].join(' ').toLowerCase().includes(q));
  const filteredMissions = missions.filter(m => !q || [m.title, m.id, m.docTitle].join(' ').toLowerCase().includes(q));
  const filteredWorkflows = workflows.filter(workflow => !q || [workflow.title, workflow.id, workflow.meta].join(' ').toLowerCase().includes(q));
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: 14, borderBottom: '1px solid var(--border)' }}>
        <div className="h-stack gap-2" style={{ height: 34, padding: '0 10px', borderRadius: 8, background: 'var(--bg-inset)', border: '1px solid var(--border)' }}>
          <Icon name="search" size={13} color="var(--fg-subtle)" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="DOCS, Mission, Workflow 검색" style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: 'var(--fg)', fontFamily: 'inherit', fontSize: 12.5 }} />
        </div>
      </div>
      <div className="col-scroll" style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
        <div className="h-stack between" style={{ marginBottom: 8 }}>
          <div className="section-title">DOCS</div>
          <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{filteredDocs.length}</span>
        </div>
        <div className="v-stack gap-2" style={{ marginBottom: 18 }}>
          {filteredDocs.map((doc) => {
            const active = selectedDocId === doc.id && !selectedMissionId && !selectedWorkflowId;
            const count = tracesForDoc(doc.id).length;
            return (
              <button key={doc.id} onClick={() => onSelectDoc(doc.id)} style={{
                display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: 10, borderRadius: 9,
                border: '1px solid ' + (active ? 'var(--primary)' : 'var(--border)'),
                background: active ? 'var(--primary-soft)' : 'var(--bg-elev-2)', color: 'var(--fg)', fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left',
              }}>
                <span style={{ width: 30, height: 30, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-inset)', flexShrink: 0 }}>{doc.emoji || '📄'}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="u-truncate" style={{ display: 'block', fontSize: 12.8, fontWeight: 800 }}>{doc.title}</span>
                  <span className="u-truncate" style={{ display: 'block', marginTop: 2, fontSize: 10.8, color: active ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)' }}>{doc.updated || '최근 편집'} · trace {count}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="h-stack between" style={{ marginBottom: 8 }}>
          <div className="section-title">Mission</div>
          <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{filteredMissions.length}</span>
        </div>
        <div className="v-stack gap-2">
          {filteredMissions.map((mission) => {
            const active = selectedMissionId === mission.id;
            return (
              <button key={mission.id} onClick={() => onSelectMission(mission.id)} style={{
                width: '100%', padding: 10, borderRadius: 9, textAlign: 'left',
                border: '1px solid ' + (active ? HIST_KIND.mission.color : 'var(--border)'),
                background: active ? HIST_KIND.mission.color + '16' : 'var(--bg-elev-2)', color: 'var(--fg)', fontFamily: 'inherit', cursor: 'pointer',
              }}>
                <div className="h-stack gap-2" style={{ marginBottom: 4 }}>
                  <TypeBadge kind="mission" />
                  <span className="mono" style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{mission.id}</span>
                </div>
                <div className="u-truncate" style={{ fontSize: 12.8, fontWeight: 800 }}>{mission.title}</div>
                <div className="u-truncate" style={{ marginTop: 3, fontSize: 10.8, color: 'var(--fg-subtle)' }}>{mission.docTitle} · trace {mission.traceCount}</div>
              </button>
            );
          })}
        </div>

        <div className="h-stack between" style={{ margin: '18px 0 8px' }}>
          <div className="section-title">Workflow</div>
          <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{filteredWorkflows.length}</span>
        </div>
        <div className="v-stack gap-2">
          {filteredWorkflows.map((workflow) => {
            const active = selectedWorkflowId === workflow.id;
            const count = tracesForWorkflow(workflow.id).length;
            return (
              <button key={workflow.id} onClick={() => onSelectWorkflow(workflow.id)} style={{
                width: '100%', padding: 10, borderRadius: 9, textAlign: 'left',
                border: '1px solid ' + (active ? HIST_KIND.workflow.color : 'var(--border)'),
                background: active ? HIST_KIND.workflow.color + '16' : 'var(--bg-elev-2)', color: 'var(--fg)', fontFamily: 'inherit', cursor: 'pointer',
              }}>
                <div className="h-stack gap-2" style={{ marginBottom: 4 }}>
                  <TypeBadge kind="workflow" />
                  <span className="mono" style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{workflow.id}</span>
                </div>
                <div className="u-truncate" style={{ fontSize: 12.8, fontWeight: 800 }}>{workflow.title}</div>
                <div className="u-truncate" style={{ marginTop: 3, fontSize: 10.8, color: 'var(--fg-subtle)' }}>{workflow.meta} · trace {count}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const WorkHistory = () => {
  const docs = useMemoHist(getHistoryDocs, []);
  const idx = useMemoHist(buildHistoryIndex, []);
  const missions = useMemoHist(buildMissionRows, []);
  const workflows = useMemoHist(() => HISTORY_WORKFLOWS, []);
  const [query, setQuery] = useStateHist('');
  const [selectedDocId, setSelectedDocId] = useStateHist('d-prd');
  const [selectedMissionId, setSelectedMissionId] = useStateHist(null);
  const [selectedWorkflowId, setSelectedWorkflowId] = useStateHist(null);
  const [selectedNodeId, setSelectedNodeId] = useStateHist('d-prd');
  const [activeTraceId, setActiveTraceId] = useStateHist('tr-prd-error-case');

  const selectedDoc = docs.find(doc => doc.id === selectedDocId) || docs[0] || HISTORY_DOCS_FALLBACK[0];
  const visibleTraces = selectedWorkflowId
    ? tracesForWorkflow(selectedWorkflowId)
    : selectedNodeId && selectedNodeId.startsWith('g-')
      ? tracesForGoal(selectedNodeId)
      : selectedMissionId
        ? tracesForMission(selectedMissionId)
        : tracesForDoc(selectedDoc.id);
  const activeTrace = HISTORY_TRACES.find(trace => trace.id === activeTraceId) || visibleTraces[0] || null;

  const selectDoc = (docId) => {
    setSelectedDocId(docId);
    setSelectedMissionId(null);
    setSelectedWorkflowId(null);
    setSelectedNodeId(docId);
    setActiveTraceId(tracesForDoc(docId)[0]?.id || null);
  };

  const selectMission = (missionId) => {
    const mission = missions.find(m => m.id === missionId);
    const traces = tracesForMission(missionId);
    if (mission) {
      setSelectedDocId(mission.docId);
      setSelectedMissionId(missionId);
      setSelectedWorkflowId(null);
      setSelectedNodeId(missionId);
      setActiveTraceId(traces[0]?.id || null);
    }
  };

  const selectWorkflow = (workflowId) => {
    const workflow = workflows.find(item => item.id === workflowId);
    const traces = tracesForWorkflow(workflowId);
    if (workflow) {
      setSelectedDocId(workflow.docId);
      setSelectedMissionId(null);
      setSelectedWorkflowId(workflowId);
      setSelectedNodeId(workflowId);
      setActiveTraceId(traces[0]?.id || null);
    }
  };

  const selectNode = (id, kind) => {
    setSelectedNodeId(id);
    if (kind === 'doc') selectDoc(id);
    else if (kind === 'mission') selectMission(id);
    else if (kind === 'workflow') selectWorkflow(id);
    else {
      const entry = idx[id];
      const traces = tracesForGoal(id);
      if (entry) {
        setSelectedDocId(entry.docId);
        setSelectedMissionId(entry.missionId || null);
        setSelectedWorkflowId(null);
        setActiveTraceId(traces[0]?.id || null);
      }
    }
  };

  const selectTrace = (traceId) => {
    const trace = HISTORY_TRACES.find(t => t.id === traceId);
    if (!trace) return;
    setActiveTraceId(traceId);
    setSelectedDocId(trace.docId);
    setSelectedMissionId(trace.missionId || null);
    setSelectedWorkflowId(prev => prev && prev === trace.workflowId ? prev : null);
    setSelectedNodeId(trace.goalId || trace.missionId || trace.docId);
  };

  return (
    <div className="v-stack gap-5" style={{ height: '100%', minHeight: 0 }}>
      <div className="h-stack between" style={{ flexShrink: 0, gap: 14 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>작업 이력</h2>
          <div style={{ color: 'var(--fg-muted)', fontSize: 13.5 }}>
            DOCS 원문 안에서 미션 배포, 공유 피드백, 작업 보고서 산출물을 인라인으로 추적합니다.
          </div>
        </div>
        <div className="h-stack gap-2" style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <span className="chip"><span className="dot" style={{ background: HIST_KIND.doc.color }} />DOCS</span>
          <span className="chip"><span className="dot" style={{ background: HIST_KIND.mission.color }} />Mission</span>
          <span className="chip"><span className="dot" style={{ background: HIST_KIND.goal.color }} />Goal</span>
          <span className="chip"><span className="dot" style={{ background: HIST_KIND.workflow.color }} />Workflow</span>
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '300px 320px minmax(760px, 1fr)', gap: 14, overflowX: 'auto' }}>
        <DocMissionSearch
          docs={docs}
          missions={missions}
          workflows={workflows}
          query={query}
          setQuery={setQuery}
          selectedDocId={selectedDocId}
          selectedMissionId={selectedMissionId}
          selectedWorkflowId={selectedWorkflowId}
          onSelectDoc={selectDoc}
          onSelectMission={selectMission}
          onSelectWorkflow={selectWorkflow}
        />
        <GraphHierarchy
          selectedId={selectedNodeId}
          selectedDocId={selectedDocId}
          selectedMissionId={selectedMissionId}
          selectedWorkflowId={selectedWorkflowId}
          onSelectNode={selectNode}
        />
        <DocumentReader doc={selectedDoc} scopedTraces={visibleTraces} activeTraceId={activeTrace?.id || activeTraceId} onSelectTrace={selectTrace} />
      </div>
    </div>
  );
};

Object.assign(window, { WorkHistory });
