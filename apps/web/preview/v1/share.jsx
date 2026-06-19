/* global React, ReactDOM, Icon, Button, Badge, Avatar, AgentAvatar, TONE_COL */
const { useState: useStateSh, useRef: useRefSh, useLayoutEffect: useLayoutEffectSh, useEffect: useEffectSh } = React;

// Share & Feedback UI

const COMMENTS = [
  { id: 'c1', author: 'js', initials: 'JL', color: '#8E97E8', name: '이지수',
    num: 1, goalId: 'g2', anchor: '2. 개요',
    quote: '글로벌 카드 결제 실패 또는 미지원 상황',
    time: '오후 2:31',
    body: '“글로벌 카드 결제 실패 또는 미지원”의 판단 기준이 모호해요. 어떤 응답 코드 기준으로 Stripe fallback으로 분기하나요?',
    status: 'open',
    replies: [
      { author: 'orchestrator', kind: 'orchestrator', name: 'Orchestrator', time: '오후 2:33',
        body: '카드사 거절(declined) · 미지원 통화 · 3DS 미지원 3개 코드를 fallback 트리거로 명시할게요.' },
    ]
  },
  { id: 'c2', author: 'ps', initials: 'PS', color: '#3BB371', name: '박성호',
    num: 2, goalId: 'g3', anchor: '3. 검토 결과 요약',
    quote: '결제 생성은 서버에서 prepare',
    time: '오후 2:18',
    body: 'webhook 멱등성 처리 명시 필요. orderId UNIQUE 제약 + 재시도 정책도 PRD에 들어가야 해요.',
    status: 'resolved',
    replies: []
  },
  { id: 'c3', author: 'kd', initials: 'KD', color: '#E3A53A', name: '김도현',
    num: 3, goalId: 'g4', anchor: '4. 권장 사항',
    quote: '같은 결제 화면 안에서 복구',
    time: '오후 2:44',
    body: '같은 화면 복구가 기본이라면, 반복 실패 임계값(몇 회?)과 상세 화면 전환 조건을 수치로 정의해 주세요.',
    status: 'open',
    replies: []
  },
  { id: 'c4', author: 'am', initials: 'AM', color: '#C77DBB', name: 'Alex M.',
    num: 4, goalId: 'g4', target: 'adjustment', anchor: 'AI 작업 조정 내역 · UX',
    quote: '결제 실패 후 사용자를 같은 화면에 머물게 할지',
    time: '오후 2:48',
    body: '한 화면 복구를 기본값으로 두되, 반복 실패 조건은 QA 시나리오와 연결해 주세요.',
    status: 'open',
    replies: []
  },
  { id: 'c5', author: 'ps', initials: 'PS', color: '#3BB371', name: '박성호',
    num: 5, goalId: 'g3', target: 'report-row-0', anchor: '검토 결과 표 · Server-side prepare',
    quote: 'Server-side prepare',
    time: '오후 2:51',
    body: '이 행은 최종 권장안으로 보이도록 근거 문장을 조금 더 강하게 두면 좋겠습니다.',
    status: 'resolved',
    replies: []
  },
  { id: 'c6', author: 'jl', initials: 'JL', color: '#8E97E8', name: '이지수',
    num: 6, goalId: 'g4', target: 'design-wire-a', anchor: '디자인 시안 · A안',
    quote: '한 화면 내 복구',
    time: '오후 2:55',
    body: 'A안 카드가 채택 흐름이므로 회의 결과와 같은 강조 스타일로 남겨주세요.',
    status: 'open',
    replies: []
  },
  { id: 'c7', author: 'kd', initials: 'KD', color: '#E3A53A', name: '김도현',
    num: 7, goalId: 'g4', target: 'note-1', anchor: '권장 사항 메모 · 2',
    quote: '복구 화면은 결제 재시도와 결제 수단 변경',
    time: '오후 2:57',
    body: '재시도와 수단 변경의 우선순위가 같다는 점은 UX 문구에도 반영되어야 합니다.',
    status: 'open',
    replies: []
  },
];

const ROLES = [
  { id: 'view',    label: '읽기',    desc: '문서 열람만 가능' },
  { id: 'comment', label: '코멘트', desc: '인라인 코멘트 작성 가능' },
  { id: 'edit',    label: '편집',    desc: '직접 수정 + 코멘트' },
];

const SHARE_MISSION = {
  title: '결제 모듈 PRD 작성',
  desc: '토스페이먼츠 메인 / Stripe fallback 구조로 결제 모듈 전체 PRD를 작성합니다.',
  state: '진행 중',
  time: '오후 2:22',
  progress: '3 / 5',
  owner: 'PRD 작성팀',
  reviewers: '2 / 4',
};

const SHARE_GOALS = [
  {
    id: 'g1',
    title: '컨텍스트 수집 · Stripe + 토스 SDK 분석',
    state: 'done',
    section: 'Research',
    detail: 'Stripe Elements, TossPayments 위젯, webhook 검증 흐름을 비교하고 결제 실패/취소 응답 케이스를 정리했습니다.',
    adjustment: '분석 범위를 해외 카드 fallback까지 확장할지 의견이 필요합니다.',
    criteria: ['토스/Stripe SDK 책임 범위가 구분되어 있는가', 'fallback 전환 조건이 명확한가'],
  },
  {
    id: 'g2',
    title: 'PRD 섹션 1–2 · 개요 · 결제 흐름 정의',
    state: 'done',
    section: 'PRD',
    detail: '국내 결제는 토스 위젯, 글로벌 fallback은 Stripe Elements로 분기하는 기본 결제 여정을 정의했습니다.',
    adjustment: '“단일 단계 결제” 표현을 UX 단계 기준으로 명확히 바꾸는 조정이 보류되어 있습니다.',
    criteria: ['결제 진입점과 완료 기준이 일관적인가', '사용자/서버 책임이 혼동되지 않는가'],
  },
  {
    id: 'g3',
    title: 'PRD 섹션 3 · 에러 케이스 · 네트워크 타임아웃 포함',
    state: 'active',
    section: 'Risk',
    detail: '네트워크 타임아웃, 카드사 오류, 결제 승인 후 webhook 지연, 중복 요청에 대한 복구 정책을 작성 중입니다.',
    adjustment: '토스 SDK 통합 전략 선택이 확정되어야 서버 검증/클라이언트 fallback 항목을 마감할 수 있습니다.',
    criteria: ['멱등성/재시도 정책이 누락되지 않았는가', '클라이언트 실패와 서버 확정 실패가 분리되어 있는가'],
    options: ['Server-side prepare 우선', 'Client-side 요청 후 서버 검증', 'Hybrid 결제 + 서버 서명 검증'],
  },
  {
    id: 'g4',
    title: '결제 화면 와이어프레임 · 3안 생성 완료',
    state: 'wait',
    section: 'UX',
    detail: '결제 진입, 결제 수단 선택, 실패 후 fallback 안내 화면의 3가지 레이아웃 방향을 준비했습니다.',
    adjustment: '결제 실패 후 사용자를 같은 화면에 머물게 할지, 별도 복구 화면으로 보낼지 검토가 필요합니다.',
    criteria: ['오류 복구 흐름이 사용자에게 충분히 명확한가', 'fallback 안내가 결제 이탈을 줄이는가'],
    options: ['한 화면 내 복구', '단계형 복구 화면', '도움말 포함 상세 오류 화면'],
  },
  {
    id: 'g5',
    title: '최종 검토 · 일관성 점검',
    state: 'pending',
    section: 'Review',
    detail: 'PRD 용어, 결제 흐름, 검증 책임, UI 상태 문구의 일관성을 마지막으로 점검합니다.',
    adjustment: '대상 플랫폼과 출시 목표 일정이 확인되면 최종 검토 범위를 고정합니다.',
    criteria: ['보고서 전체의 용어가 통일되어 있는가', '결정되지 않은 항목이 명확히 표시되어 있는가'],
    options: ['Web 우선 검토', 'Mobile 포함 검토', '릴리즈 리스크 기준 재검토'],
  },
];

const SHARE_STATE_BADGE = {
  done: ['success', '완료'],
  active: ['info', '진행 중'],
  wait: ['warn', '검토 필요'],
  pending: ['neutral', '대기'],
};

const SHARE_SECTION_COLORS = {
  Research: '#1F9D55',
  PRD: '#6671C7',
  Risk: '#C77700',
  UX: '#B5489E',
  Review: '#6E7682',
};

const REVIEWERS = [
  { initials: 'JL', color: '#8E97E8', name: '이지수', role: 'PM', state: '읽는 중' },
  { initials: 'PS', color: '#3BB371', name: '박성호', role: 'Backend', state: '댓글 작성 중' },
  { initials: 'KD', color: '#2C7CD1', name: '김도현', role: 'Frontend', state: '대기' },
];

const REPORT_ROWS = [
  ['Server-side prepare', '권장', '단일 책임 구조가 명확하며 webhook 검증과 멱등성 관리가 쉽습니다.'],
  ['Client-side 요청', '보완 필요', '프론트 응답 실패와 서버 승인 상태가 엇갈릴 때 복구 정책이 필요합니다.'],
  ['Hybrid 방식', '검토 필요', 'UX 유연성은 높지만 서명 검증과 fallback 조건을 문서화해야 합니다.'],
];

const REPORT_PAGE_WIDTH = 780;
const ZOOM_STEP = 0.1;
const clampZoom = (value) => Math.max(0.35, Math.min(1.6, Number(value.toFixed(2))));
const STUDIO_SDK_SCRIPT_URL = 'https://unpkg.com/@grapesjs/studio-sdk@latest/dist/index.umd.js';
const STUDIO_SDK_STYLE_URL = 'https://unpkg.com/@grapesjs/studio-sdk@latest/dist/style.css';

const DESIGN_OPTIONS = [
  {
    id: 'wire-a',
    label: 'A안',
    title: '한 화면 내 복구',
    state: '권장',
    desc: '결제 실패 후 같은 화면에서 사유, 재시도, 결제 수단 변경을 즉시 제공합니다.',
    renderer: '즉시 렌더',
    html: `
      <main class="payment-preview payment-preview-a">
        <section class="notice">
          <span class="eyebrow">결제 상태 확인</span>
          <h1>결제가 완료되지 않았습니다</h1>
          <p>카드사 응답 지연으로 승인 상태를 확인하고 있어요. 같은 화면에서 바로 복구할 수 있습니다.</p>
        </section>
        <div class="actions">
          <button>같은 결제 수단으로 재시도</button>
          <button class="secondary">다른 결제 수단 선택</button>
        </div>
      </main>
    `,
    css: `
      .payment-preview { box-sizing: border-box; min-height: 100%; padding: 20px; font-family: Inter, system-ui, sans-serif; color: #111827; background: #f7f8fb; }
      .payment-preview * { box-sizing: border-box; }
      .payment-preview .notice { border: 1px solid #d7def0; border-radius: 12px; padding: 18px; background: #ffffff; box-shadow: 0 8px 24px rgba(18, 26, 43, .08); }
      .payment-preview .eyebrow { display: inline-flex; margin-bottom: 10px; font-size: 11px; font-weight: 800; color: #4f5ed7; }
      .payment-preview h1 { margin: 0 0 8px; font-size: 20px; line-height: 1.3; }
      .payment-preview p { margin: 0; color: #667085; font-size: 13px; line-height: 1.55; }
      .payment-preview .actions { display: grid; gap: 8px; margin-top: 12px; }
      .payment-preview button { height: 38px; border: 0; border-radius: 8px; background: #4f46e5; color: #fff; font-weight: 800; }
      .payment-preview button.secondary { background: #eef2ff; color: #3730a3; }
    `,
  },
  {
    id: 'wire-b',
    label: 'B안',
    title: '단계형 복구 화면',
    state: '검토',
    desc: '실패 화면을 별도 단계로 분리해 안내 밀도를 높이고 복구 옵션을 순차적으로 제시합니다.',
    renderer: '즉시 렌더',
    html: `
      <main class="payment-preview payment-preview-b">
        <ol class="steps">
          <li class="done">결제 요청</li>
          <li class="active">승인 확인</li>
          <li>복구 선택</li>
        </ol>
        <section class="panel">
          <h1>승인 상태를 다시 확인할까요?</h1>
          <p>네트워크 타임아웃이 발생했습니다. 먼저 승인 결과를 확인한 뒤 복구 방법을 제안합니다.</p>
          <button>승인 결과 확인</button>
        </section>
      </main>
    `,
    css: `
      .payment-preview { box-sizing: border-box; min-height: 100%; padding: 20px; font-family: Inter, system-ui, sans-serif; color: #172033; background: #f6faf8; }
      .payment-preview * { box-sizing: border-box; }
      .payment-preview-b .steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 0; margin: 0 0 12px; list-style: none; }
      .payment-preview-b .steps li { padding: 8px 6px; border-radius: 8px; background: #e8eef0; color: #667085; font-size: 11px; font-weight: 800; text-align: center; }
      .payment-preview-b .steps li.done { background: #dff5ea; color: #087443; }
      .payment-preview-b .steps li.active { background: #fff2cc; color: #a16207; }
      .payment-preview-b .panel { border: 1px solid #cfe1dc; border-radius: 12px; padding: 18px; background: #ffffff; }
      .payment-preview-b h1 { margin: 0 0 8px; font-size: 19px; line-height: 1.32; }
      .payment-preview-b p { margin: 0 0 14px; color: #667085; font-size: 13px; line-height: 1.55; }
      .payment-preview-b button { width: 100%; height: 38px; border: 0; border-radius: 8px; background: #0f766e; color: #fff; font-weight: 800; }
    `,
  },
  {
    id: 'wire-c',
    label: 'C안',
    title: 'GrapesJS 편집형',
    state: '편집 필요',
    desc: 'PM/디자이너가 Studio SDK에서 섹션 카피와 레이아웃을 직접 조정하는 안입니다.',
    renderer: 'GrapesJS Studio SDK',
    html: `
      <main class="payment-preview payment-preview-c">
        <aside class="summary">
          <strong>오류 코드 P-408</strong>
          <span>카드사 승인 응답 지연</span>
        </aside>
        <section class="editor-target">
          <h1>도움말을 포함한 상세 오류 화면</h1>
          <p>사용자가 현재 상태를 이해하고, 상담 연결 또는 결제 수단 변경으로 이동할 수 있도록 상세 안내를 제공합니다.</p>
          <div class="button-row"><button>상담 연결</button><button class="secondary">결제 수단 변경</button></div>
        </section>
      </main>
    `,
    css: `
      .payment-preview { box-sizing: border-box; min-height: 100%; padding: 20px; font-family: Inter, system-ui, sans-serif; color: #1f2937; background: #fbf7f5; }
      .payment-preview * { box-sizing: border-box; }
      .payment-preview-c { display: grid; grid-template-columns: 112px 1fr; gap: 10px; }
      .payment-preview-c .summary { border: 1px solid #f1d1c6; border-radius: 12px; padding: 12px; background: #fff7ed; }
      .payment-preview-c .summary strong { display: block; font-size: 12px; color: #9a3412; margin-bottom: 6px; }
      .payment-preview-c .summary span { color: #9a6a55; font-size: 11px; line-height: 1.45; }
      .payment-preview-c .editor-target { border: 1px solid #edd5ca; border-radius: 12px; padding: 16px; background: #fff; }
      .payment-preview-c h1 { margin: 0 0 8px; font-size: 18px; line-height: 1.35; }
      .payment-preview-c p { margin: 0 0 14px; color: #755f55; font-size: 12.5px; line-height: 1.55; }
      .payment-preview-c .button-row { display: flex; gap: 8px; }
      .payment-preview-c button { flex: 1; height: 36px; border: 0; border-radius: 8px; background: #c2410c; color: #fff; font-weight: 800; }
      .payment-preview-c button.secondary { background: #ffedd5; color: #9a3412; }
    `,
  },
];

const REPORT_SECTIONS = [
  { id: 'g1', no: '1', title: '검토 범위 및 자료', body: 'Stripe Elements, TossPayments 위젯, webhook 검증 흐름을 비교하고 결제 실패/취소 응답 케이스를 먼저 정리했습니다.' },
  { id: 'g2', no: '2', title: '개요', body: '본 보고서는 토스페이먼츠를 기본 결제 모듈로 두고, 글로벌 카드 결제 실패 또는 미지원 상황에서 Stripe fallback을 적용하는 PRD 검토 문서입니다.' },
  { id: 'g3', no: '3', title: '검토 결과 요약', body: '결제 생성은 서버에서 prepare하고, 클라이언트는 결제 위젯 렌더링과 사용자 상호작용을 담당하는 방향을 우선안으로 둡니다.' },
  { id: 'g4', no: '4', title: '권장 사항', body: '초기 단계에서는 같은 결제 화면 안에서 복구할 수 있도록 안내하고, 반복 실패 시 상세 오류 화면으로 이동하는 단계형 복구를 권장합니다.' },
  { id: 'g5', no: '5', title: '최종 확인 필요 항목', body: '출시 범위가 Web 우선인지 Mobile 포함인지에 따라 QA 시나리오와 UI 상태 문구 점검 범위가 달라집니다.' },
];

const getGoalTone = (goal) => SHARE_STATE_BADGE[goal.state]?.[0] || 'neutral';
const getGoalLabel = (goal) => SHARE_STATE_BADGE[goal.state]?.[1] || '대기';
const goalColor = (goal) => SHARE_SECTION_COLORS[goal.section] || 'var(--primary)';

// 코멘트 상태별 색상 (피드백 앵커 하이라이트에 사용)
const FB_COLOR = { open: '#E3A53A', resolved: '#3BB371' };
const isComponentComment = (comment) => !!comment.target;
const commentsForTarget = (comments, sectionId, target) => comments.filter(c => c.goalId === sectionId && c.target === target);
const activeCommentIn = (comments = [], activeCommentId) => comments.find(comment => comment.id === activeCommentId);
const commentSurfaceStyle = (comments = [], activeCommentId, base = {}) => {
  const active = activeCommentIn(comments, activeCommentId);
  if (!comments.length) return base;
  const col = active ? (FB_COLOR[active.status] || 'var(--primary)') : 'var(--border-strong)';
  return {
    ...base,
    border: active ? `1px solid ${col}` : (base.border || '1px solid var(--border)'),
    background: active ? `${col}14` : (base.background || 'transparent'),
    boxShadow: active ? `inset 3px 0 0 ${col}, 0 0 0 2px ${col}1f` : (base.boxShadow || `inset 3px 0 0 var(--border-strong)`),
    transition: 'background 160ms var(--ease), box-shadow 160ms var(--ease), border-color 160ms var(--ease)',
  };
};

const ReportTargetTools = ({ comments = [], activeCommentId, onActivateComment }) => (
  <span className="h-stack gap-1" style={{flexShrink: 0}}>
    {comments.map(comment => {
      const col = FB_COLOR[comment.status] || 'var(--primary)';
      return (
        <button
          key={comment.id}
          onClick={(e) => { e.stopPropagation(); onActivateComment(comment.id); }}
          title={`${comment.name} · ${comment.anchor}`}
          style={{
            width: 18, height: 18, borderRadius: '50%', border: 'none', cursor: 'pointer',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            background: col, color: '#fff', fontSize: 9, fontWeight: 800,
            boxShadow: activeCommentId === comment.id ? `0 0 0 2px ${col}66` : 'none',
          }}>
          {comment.num}
        </button>
      );
    })}
  </span>
);

const CommentableFieldShell = ({ comments = [], activeCommentId, onActivateComment, children, style }) => {
  const hasComments = comments.length > 0;
  return (
    <span className="h-stack gap-2" style={commentSurfaceStyle(comments, activeCommentId, {
      display: 'inline-flex', alignItems: 'flex-start', gap: 8, width: '100%',
      padding: hasComments ? '6px 8px' : 0,
      margin: hasComments ? '-6px -8px' : 0,
      borderRadius: 8,
      border: hasComments ? '1px solid var(--border)' : '1px solid transparent',
      ...style,
    })}>
      <span style={{flex: 1, minWidth: 0}}>{children}</span>
      <ReportTargetTools comments={comments} activeCommentId={activeCommentId} onActivateComment={onActivateComment} />
    </span>
  );
};

const EditableReportField = ({ value, onChange, isEditing, multiline = false, children, fieldStyle, inputStyle }) => {
  if (!isEditing) return children || value;
  const common = {
    width: '100%', boxSizing: 'border-box', border: '1px solid var(--primary)', borderRadius: 8,
    background: 'var(--bg-elev-2)', color: 'var(--fg)', fontFamily: 'inherit',
    outline: 'none', boxShadow: '0 0 0 2px rgba(102,113,199,0.12)',
    ...inputStyle,
  };
  if (multiline) {
    return <textarea value={value} onChange={(e) => onChange(e.target.value)} style={{...common, minHeight: 76, resize: 'vertical', padding: '9px 10px', lineHeight: 1.6, ...fieldStyle}} />;
  }
  return <input value={value} onChange={(e) => onChange(e.target.value)} style={{...common, height: 34, padding: '0 10px', ...fieldStyle}} />;
};

// 본문 문자열에서 quote 구간을 찾아 번호 핀이 달린 하이라이트 <mark>로 감싼다.
const renderBodyWithAnchors = (body, comments, activeId, onActivate) => {
  if (!comments || comments.length === 0) return body;
  // quote 등장 위치 기준 정렬
  const hits = comments
    .map(c => ({ c, at: c.quote ? body.indexOf(c.quote) : -1 }))
    .filter(h => h.at >= 0)
    .sort((a, b) => a.at - b.at);
  if (hits.length === 0) return body;
  const out = [];
  let cursor = 0;
  hits.forEach(({ c, at }, i) => {
    if (at < cursor) return; // 겹치면 건너뜀
    if (at > cursor) out.push(body.slice(cursor, at));
    const active = activeId === c.id;
    const col = FB_COLOR[c.status] || 'var(--primary)';
    out.push(
      <mark
        key={c.id}
        data-fb-anchor={c.id}
        onClick={(e) => { e.stopPropagation(); onActivate(c.id, e.currentTarget.getBoundingClientRect()); }}
        title={`${c.name} · ${c.anchor}`}
        style={{
          background: active ? col + '40' : col + '20',
          color: 'var(--fg)',
          borderRadius: 4,
          padding: '1px 3px',
          boxShadow: active ? `inset 0 -2px 0 ${col}, 0 0 0 2px ${col}66` : `inset 0 -2px 0 ${col}99`,
          cursor: 'pointer',
          transition: 'all 120ms var(--ease)',
          whiteSpace: 'inherit',
        }}>
        {body.slice(at, at + c.quote.length)}
        <sup style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          width: 14, height: 14, marginLeft: 3, borderRadius: '50%',
          background: col, color: '#fff', fontSize: 9, fontWeight: 800,
          verticalAlign: 'top', lineHeight: 1,
        }}>{c.num}</sup>
      </mark>
    );
    cursor = at + c.quote.length;
  });
  if (cursor < body.length) out.push(body.slice(cursor));
  return out;
};

const ShareRolePicker = ({ value, onChange }) => (
  <div className="h-stack gap-2" style={{flexWrap: 'wrap'}}>
    {ROLES.map(role => {
      const active = value === role.id;
      return (
        <button
          key={role.id}
          onClick={() => onChange(role.id)}
          title={role.desc}
          style={{
            height: 30,
            border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
            background: active ? 'var(--primary-soft)' : 'var(--bg-elev-1)',
            color: active ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
            borderRadius: 7,
            padding: '0 10px',
            fontSize: 12,
            fontWeight: 700,
            fontFamily: 'inherit',
            cursor: 'pointer',
          }}
        >
          {role.label}
        </button>
      );
    })}
  </div>
);

const ShareReviewAgenda = ({ goal, selected, onSelect, compact = false, comments = [], activeCommentId, onActivateComment }) => {
  const options = goal.options || ['문구만 보완', '범위 확장', '현재 방향 유지'];
  const activeComment = comments.find(comment => comment.id === activeCommentId);
  const active = !!activeComment;
  const col = activeComment ? (FB_COLOR[activeComment.status] || 'var(--primary)') : goalColor(goal);
  return (
    <div style={commentSurfaceStyle(comments, activeCommentId, {
      marginTop: compact ? 10 : 12,
      border: `1px solid ${active ? col : 'var(--border)'}`,
      background: active ? `${col}12` : (compact ? 'var(--bg-elev-1)' : 'var(--bg-inset)'),
      borderRadius: 10,
      padding: compact ? 10 : 12,
      boxShadow: active ? `0 0 0 2px ${col}24` : 'none',
      transition: 'border-color 140ms var(--ease), box-shadow 140ms var(--ease), background 140ms var(--ease)',
    })}>
      <div className="h-stack gap-2" style={{alignItems: 'flex-start', marginBottom: 10}}>
        <Icon name="branch" size={14} color="var(--fg-subtle)" style={{marginTop: 2, flexShrink: 0}}/>
        <div style={{flex: 1, minWidth: 0}}>
          <div className="h-stack between" style={{gap: 8, marginBottom: 4}}>
            <div style={{fontSize: 12, fontWeight: 700, color: 'var(--fg)'}}>AI 작업 조정 내역</div>
            <div className="h-stack gap-1" style={{flexShrink: 0}}>
              <ReportTargetTools comments={comments} activeCommentId={activeCommentId} onActivateComment={onActivateComment} />
            </div>
          </div>
          <div style={{fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.6}}>{goal.adjustment}</div>
        </div>
      </div>

      <div className="v-stack gap-2">
        {options.map((option, index) => {
          const active = selected === index;
          return (
            <button
              key={option}
              onClick={() => onSelect(index)}
              style={{
                width: '100%',
                minHeight: 38,
                textAlign: 'left',
                border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                background: active ? 'var(--primary-soft)' : 'var(--bg-elev-2)',
                borderRadius: 8,
                padding: '9px 10px',
                cursor: 'pointer',
                fontFamily: 'inherit',
                color: active ? 'var(--primary-soft-fg)' : 'var(--fg)',
              }}
            >
              <div className="h-stack gap-2">
                <span style={{
                  width: 16,
                  height: 16,
                  borderRadius: 999,
                  border: `2px solid ${active ? 'var(--primary)' : 'var(--border-strong)'}`,
                  background: active ? 'var(--primary)' : 'transparent',
                  boxShadow: active ? 'inset 0 0 0 3px var(--bg-elev-1)' : 'none',
                  flexShrink: 0,
                }}/>
                <span style={{fontSize: 12.5, fontWeight: 700, lineHeight: 1.35}}>{option}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="h-stack gap-2" style={{marginTop: 12}}>
        <Button size="sm" variant="ghost">보류</Button>
      </div>
    </div>
  );
};

const InlineCommentThread = ({ comments }) => (
  <div className="comment-thread" style={{marginTop: 12}}>
    {comments.map(comment => (
      <div className="comment" key={comment.id}>
        <div className="h-stack between" style={{alignItems: 'flex-start', gap: 10}}>
          <div className="h-stack gap-2">
            <Avatar initials={comment.initials} color={comment.color} size={22}/>
            <div>
              <div style={{fontSize: 12.5, fontWeight: 700}}>{comment.name}</div>
              <div style={{fontSize: 10.5, color: 'var(--fg-subtle)'}}>{comment.time} · @{comment.anchor}</div>
            </div>
          </div>
          <Badge tone={comment.status === 'resolved' ? 'success' : 'warn'}>
            {comment.status === 'resolved' ? '처리됨' : '논의중'}
          </Badge>
        </div>
        <div style={{fontSize: 12.5, lineHeight: 1.6, color: 'var(--fg-muted)', marginTop: 8}}>{comment.body}</div>
        {comment.replies.map(reply => (
          <div key={`${comment.id}-${reply.time}`} className="h-stack gap-2" style={{marginTop: 9, alignItems: 'flex-start'}}>
            <AgentAvatar kind={reply.kind} size={20}/>
            <div style={{fontSize: 12, lineHeight: 1.55, color: 'var(--fg-muted)'}}>
              <strong style={{color: 'var(--fg)'}}>{reply.name}</strong> {reply.body}
            </div>
          </div>
        ))}
      </div>
    ))}
  </div>
);

const buildPreviewDoc = (option) => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<style>
html, body { margin: 0; min-height: 100%; background: transparent; }
body { min-height: 100vh; }
${option.css}
</style>
</head>
<body>${option.html}</body>
</html>`;

const buildStudioComponent = (option) => `<style>${option.css}</style>${option.html}`;

const getStudioCoreEditor = (editor) => editor?.editor || editor?.getEditor?.() || editor;

const normalizeProjectFileHtml = (files) => {
  if (!files) return '';
  if (typeof files === 'string') return files;
  const list = Array.isArray(files) ? files : files.files || files.projectFiles || [];
  const htmlFile = list.find(file => String(file.name || file.filename || '').endsWith('.html')) || list[0];
  return htmlFile?.content || htmlFile?.code || htmlFile?.source || '';
};

const splitHtmlAndCss = (htmlDoc, fallback) => {
  if (!htmlDoc) return null;
  try {
    const parsed = new DOMParser().parseFromString(htmlDoc, 'text/html');
    const css = Array.from(parsed.querySelectorAll('style')).map(node => node.textContent || '').join('\n') || fallback.css;
    parsed.querySelectorAll('style, script').forEach(node => node.remove());
    const html = parsed.body.innerHTML.trim() || fallback.html;
    return { ...fallback, html, css, state: '수정됨', renderer: 'GrapesJS Studio SDK' };
  } catch (error) {
    return { ...fallback, html: htmlDoc, state: '수정됨', renderer: 'GrapesJS Studio SDK' };
  }
};

const fallbackEditedDesign = (option) => ({
  ...option,
  state: '수정됨',
  renderer: 'GrapesJS Studio SDK',
  html: option.html.replace(
    '</main>',
    '<div class="edited-stamp">Studio SDK 편집 반영</div></main>'
  ),
  css: `${option.css}
    .edited-stamp {
      margin-top: 12px;
      padding: 9px 10px;
      border-radius: 8px;
      background: rgba(79, 70, 229, .10);
      color: #3730a3;
      font-size: 12px;
      font-weight: 800;
      text-align: center;
    }`,
});

const extractEditedDesign = async (studioEditor, option) => {
  const editor = getStudioCoreEditor(studioEditor);

  try {
    const files = await Promise.resolve(editor?.runCommand?.('studio:projectFiles', { styles: 'inline', skipProject: true }));
    const fromFiles = splitHtmlAndCss(normalizeProjectFileHtml(files), option);
    if (fromFiles) return fromFiles;
  } catch (error) {}

  try {
    const html = editor?.getHtml?.() || '';
    const css = editor?.getCss?.() || option.css;
    if (html) return { ...option, html, css, state: '수정됨', renderer: 'GrapesJS Studio SDK' };
  } catch (error) {}

  return fallbackEditedDesign(option);
};

const loadStudioSdk = () => new Promise((resolve, reject) => {
  if (globalThis.GrapesJsStudioSDK) {
    resolve(globalThis.GrapesJsStudioSDK);
    return;
  }

  if (!document.querySelector(`link[href="${STUDIO_SDK_STYLE_URL}"]`)) {
    const styleLink = document.createElement('link');
    styleLink.rel = 'stylesheet';
    styleLink.href = STUDIO_SDK_STYLE_URL;
    document.head.appendChild(styleLink);
  }

  const existing = document.querySelector(`script[src="${STUDIO_SDK_SCRIPT_URL}"]`);
  if (existing) {
    existing.addEventListener('load', () => resolve(globalThis.GrapesJsStudioSDK));
    existing.addEventListener('error', reject);
    return;
  }

  const script = document.createElement('script');
  script.src = STUDIO_SDK_SCRIPT_URL;
  script.async = true;
  script.onload = () => resolve(globalThis.GrapesJsStudioSDK);
  script.onerror = () => reject(new Error('GrapesJS Studio SDK 로드 실패'));
  document.head.appendChild(script);
});

const StudioEditorModal = ({ option, open, onClose, onApply }) => {
  const rootRef = useRefSh(null);
  const editorRef = useRefSh(null);
  const [loadState, setLoadState] = useStateSh('idle');
  const [applyState, setApplyState] = useStateSh('idle');

  useEffectSh(() => {
    if (!open || !rootRef.current) return undefined;
    let cancelled = false;
    setLoadState('loading');
    setApplyState('idle');
    rootRef.current.innerHTML = '';

    loadStudioSdk()
      .then((sdk) => {
        if (cancelled || !rootRef.current) return;
        const createStudioEditor = sdk?.default || sdk?.createStudioEditor || sdk;
        if (typeof createStudioEditor !== 'function') throw new Error('Studio SDK 초기화 함수를 찾을 수 없습니다.');

        editorRef.current = createStudioEditor({
          root: rootRef.current,
          container: rootRef.current,
          theme: 'dark',
          project: {
            type: 'web',
            default: {
              pages: [
                { name: `${option.label} ${option.title}`, component: buildStudioComponent(option) },
              ],
            },
          },
        });
        setLoadState('ready');
      })
      .catch(() => {
        if (!cancelled) setLoadState('error');
      });

    return () => {
      cancelled = true;
      const editor = editorRef.current;
      editorRef.current = null;
      if (editor?.destroy) editor.destroy();
      if (rootRef.current) rootRef.current.innerHTML = '';
    };
  }, [open, option.id]);

  if (!open) return null;

  const applyChanges = async () => {
    if (!editorRef.current) return;
    setApplyState('saving');
    const edited = await extractEditedDesign(editorRef.current, option);
    onApply(edited);
    setApplyState('saved');
    setTimeout(onClose, 350);
  };

  const modal = (
    <div style={{position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(6,7,11,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24}}>
      <div style={{width: 'min(1180px, 96vw)', height: 'min(760px, 92vh)', border: '1px solid var(--border-strong)', borderRadius: 12, background: 'var(--bg-elev-1)', overflow: 'hidden', boxShadow: 'var(--shadow-lg)', display: 'flex', flexDirection: 'column'}}>
        <div className="h-stack between" style={{padding: '12px 14px', borderBottom: '1px solid var(--border)', gap: 12}}>
          <div>
            <div style={{fontSize: 14, fontWeight: 900}}>GrapesJS Studio SDK 편집하기</div>
            <div style={{fontSize: 12, color: 'var(--fg-subtle)', marginTop: 3}}>{option.label} · {option.title}</div>
          </div>
          <div className="h-stack gap-2">
            <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:TONE_COL[loadState === 'ready' ? 'success' : loadState === 'error' ? 'danger' : 'info']}}><span style={{width:6,height:6,borderRadius:'50%',background:TONE_COL[loadState === 'ready' ? 'success' : loadState === 'error' ? 'danger' : 'info'],flexShrink:0}}/>{loadState === 'ready' ? '편집 가능' : loadState === 'error' ? '로드 실패' : 'SDK 로딩'}</span>
            <Button size="sm" icon="check" disabled={loadState !== 'ready' || applyState === 'saving'} onClick={applyChanges}>
              {applyState === 'saving' ? '반영 중' : '변경사항 반영'}
            </Button>
            <Button size="sm" variant="secondary" onClick={onClose}>닫기</Button>
          </div>
        </div>
        <div style={{position: 'relative', flex: 1, minHeight: 0}}>
          {loadState === 'loading' && (
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--fg-muted)', fontSize: 13}}>
              Studio SDK를 불러오는 중입니다...
            </div>
          )}
          {loadState === 'error' && (
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center'}}>
              <div>
                <div style={{fontSize: 15, fontWeight: 900, color: 'var(--danger)', marginBottom: 8}}>SDK를 불러오지 못했습니다</div>
                <div style={{fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.6}}>
                  네트워크가 가능할 때 공식 CDN의 Studio SDK 스크립트와 스타일을 로드해 편집기를 엽니다.
                </div>
              </div>
            </div>
          )}
          <div ref={rootRef} style={{height: '100%'}}/>
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modal, document.body);
};

const DesignCollaborationPanel = ({ designOptions, selectedDesignId, onSelectDesign, onUpdateDesign, comments = [], activeCommentId, onActivateComment }) => {
  const selected = designOptions.find(option => option.id === selectedDesignId) || designOptions[0];
  const [studioOpen, setStudioOpen] = useStateSh(false);
  const [editingOption, setEditingOption] = useStateSh(null);
  const openStudio = (option) => {
    onSelectDesign(option.id);
    setEditingOption(option);
    setStudioOpen(true);
  };

  return (
    <>
      <div style={{border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', margin: '14px 0 18px', background: 'var(--bg-subtle)'}}>
        <div className="h-stack between" style={{padding: '12px 14px', borderBottom: '1px solid var(--border)', gap: 12}}>
          <div>
            <div className="section-title" style={{marginBottom: 5}}>디자인 시안 공동 작업</div>
            <div style={{fontSize: 13, fontWeight: 800}}>시안별 미리보기를 바로 확인하고 GrapesJS Studio SDK로 편집합니다</div>
          </div>
          <span style={{fontSize:11,color:'var(--fg-subtle)'}}>{selected.label} 선택</span>
        </div>

        <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12, padding: 12}}>
          {designOptions.map(option => {
            const active = option.id === selectedDesignId;
            const target = `design-${option.id}`;
            const optionComments = commentsForTarget(comments, 'g4', target);
            const commentActive = optionComments.some(c => c.id === activeCommentId);
            return (
              <div
                key={option.id}
                onClick={() => onSelectDesign(option.id)}
                style={commentSurfaceStyle(optionComments, activeCommentId, {
                  border: `1px solid ${active || commentActive ? 'var(--primary)' : 'var(--border)'}`,
                  borderRadius: 9,
                  background: active || commentActive ? 'var(--primary-soft)' : 'var(--bg-inset)',
                  overflow: 'hidden',
                  cursor: 'pointer',
                })}
              >
                <div className="h-stack between" style={{padding: '9px 10px', borderBottom: '1px solid var(--border)', gap: 8}}>
                  <div style={{minWidth: 0}}>
                    <div className="u-truncate" style={{fontSize: 12.5, fontWeight: 900}}>{option.label} · {option.title}</div>
                    <div style={{fontSize: 10.5, color: active ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)', marginTop: 2}}>{option.renderer}</div>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon="settings"
                    onClick={(event) => {
                      event.stopPropagation();
                      openStudio(option);
                    }}
                  >
                    편집
                  </Button>
                </div>
                <iframe
                  title={`${option.label} 디자인 시안 미리보기`}
                  srcDoc={buildPreviewDoc(option)}
                  style={{display: 'block', width: '100%', height: 194, border: 0, background: '#fff'}}
                />
                <div className="h-stack between" style={{padding: '8px 10px', borderTop: '1px solid var(--border)', gap: 8}}>
                  <Badge tone={option.state === '권장' ? 'success' : option.state === '수정됨' ? 'primary' : option.state === '편집 필요' ? 'warn' : 'neutral'}>{option.state}</Badge>
                  <span className="u-truncate" style={{fontSize: 11, color: active ? 'var(--primary-soft-fg)' : 'var(--fg-muted)'}}>{option.desc}</span>
                  <ReportTargetTools
                    comments={optionComments}
                    activeCommentId={activeCommentId}
                    onActivateComment={onActivateComment}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <StudioEditorModal
        option={editingOption || selected}
        open={studioOpen}
        onClose={() => setStudioOpen(false)}
        onApply={onUpdateDesign}
      />
    </>
  );
};

const ReportDecisionCallout = ({ goal, selected, onSelect, active, onFocus, comments, activeCommentId, onActivateComment }) => (
  <div
    onClick={onFocus}
    style={commentSurfaceStyle(comments, activeCommentId, {
      border: `1px solid ${active ? goalColor(goal) : 'var(--border)'}`,
      background: active ? `${goalColor(goal)}12` : 'var(--bg-subtle)',
      borderRadius: 10,
      padding: 12,
      margin: '14px 0 18px',
      cursor: 'pointer',
      transition: 'all 120ms var(--ease)',
    })}
  >
    <div className="h-stack between" style={{gap: 12, alignItems: 'flex-start'}}>
      <div className="h-stack gap-2" style={{alignItems: 'flex-start'}}>
        <span style={{
          width: 24,
          height: 24,
          borderRadius: 8,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: `${goalColor(goal)}1f`,
          border: `1px solid ${goalColor(goal)}55`,
          color: goalColor(goal),
          flexShrink: 0,
        }}>
          <Icon name={active ? 'check' : 'branch'} size={13}/>
        </span>
        <div>
          <div className="section-title" style={{color: goalColor(goal), marginBottom: 4}}>검토 지점 · {goal.section}</div>
          <div style={{fontSize: 13, fontWeight: 800, color: 'var(--fg)', lineHeight: 1.45}}>{goal.title}</div>
        </div>
      </div>
      <div className="h-stack gap-2" style={{flexShrink: 0, alignItems: 'center'}}>
        <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:TONE_COL[getGoalTone(goal)]}}><span style={{width:6,height:6,borderRadius:'50%',background:TONE_COL[getGoalTone(goal)],flexShrink:0}}/>{getGoalLabel(goal)}</span>
        <ReportTargetTools comments={comments} activeCommentId={activeCommentId} onActivateComment={onActivateComment} />
      </div>
    </div>
    <div style={{fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.65, marginTop: 9}}>{goal.detail}</div>
    <ShareReviewAgenda
      goal={goal}
      selected={selected}
      onSelect={onSelect}
      compact
      comments={comments}
      activeCommentId={activeCommentId}
      onActivateComment={onActivateComment}
    />
  </div>
);

const ReviewRail = ({ goals, selectedGoalId, choiceByGoal, onSelectGoal, activeCommentId, onActivateComment }) => (
  <div style={{width: 306, borderLeft: '1px solid var(--border)', background: 'var(--bg-elev-1)', display: 'flex', flexDirection: 'column'}}>
    <div style={{padding: '14px 14px 12px', borderBottom: '1px solid var(--border)'}}>
      <div className="h-stack between" style={{marginBottom: 10}}>
        <div style={{fontSize: 13, fontWeight: 800}}>리뷰 & 피드백</div>
        <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--info)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--info)',flexShrink:0}}/>실시간</span>
      </div>
      <div className="h-stack gap-2" style={{marginBottom: 12}}>
        <input className="input" style={{height: 32, fontSize: 12.5}} placeholder="댓글, 안건 검색"/>
        <button className="icon-btn" title="검색"><Icon name="search" size={13}/></button>
      </div>
      <div className="grid-3" style={{gap: 8}}>
        {[
          ['전체', goals.length],
          ['미해결', goals.filter(g => g.state !== 'done').length],
          ['선택', Object.keys(choiceByGoal).length],
        ].map(([label, value]) => (
          <div key={label} style={{border: '1px solid var(--border)', borderRadius: 8, padding: '8px 6px', background: 'var(--bg-inset)'}}>
            <div className="num" style={{fontSize: 15, fontWeight: 800}}>{value}</div>
            <div style={{fontSize: 10.5, color: 'var(--fg-subtle)', marginTop: 2}}>{label}</div>
          </div>
        ))}
      </div>
    </div>

    <div style={{padding: 14, overflow: 'auto'}} className="v-stack gap-3">
      <div>
        <div className="section-title" style={{marginBottom: 9}}>검토 안건</div>
        <div className="v-stack gap-2">
          {goals.map((goal, index) => {
            const active = selectedGoalId === goal.id;
            const selected = choiceByGoal[goal.id] !== undefined;
            return (
              <button
                key={goal.id}
                onClick={() => onSelectGoal(goal.id)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  border: `1px solid ${active ? goalColor(goal) : 'var(--border)'}`,
                  background: active ? `${goalColor(goal)}12` : 'var(--bg-inset)',
                  borderRadius: 10,
                  padding: 10,
                  cursor: 'pointer',
                  color: 'var(--fg)',
                  fontFamily: 'inherit',
                }}
              >
                <div className="h-stack between" style={{marginBottom: 7}}>
                  <span className="mono" style={{fontSize: 10.5, color: active ? goalColor(goal) : 'var(--fg-subtle)'}}>#{String(index + 1).padStart(2, '0')}</span>
                  <span style={{fontSize:11,fontWeight:500,color:TONE_COL[selected ? 'success' : getGoalTone(goal)]}}>{selected ? '선택됨' : getGoalLabel(goal)}</span>
                </div>
                <div style={{fontSize: 12.5, fontWeight: 700, lineHeight: 1.45}}>{goal.title}</div>
                <div style={{fontSize: 11.5, color: 'var(--fg-subtle)', marginTop: 5, lineHeight: 1.45}}>{goal.adjustment}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div style={{borderTop: '1px solid var(--border)', paddingTop: 14}}>
        <div className="h-stack between" style={{marginBottom: 9}}>
          <div className="section-title">팀 의견</div>
          <span style={{fontSize: 10.5, color: 'var(--fg-subtle)'}}>본문 하이라이트 클릭 연동</span>
        </div>
        <div className="v-stack gap-2">
          {COMMENTS.map(comment => {
            const active = activeCommentId === comment.id;
            const col = FB_COLOR[comment.status] || 'var(--primary)';
            return (
              <button
                key={comment.id}
                onClick={() => onActivateComment(comment.id)}
                style={{
                  display: 'block', width: '100%', textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer',
                  border: `1px solid ${active ? col : 'var(--border)'}`,
                  borderRadius: 10, padding: 10,
                  background: active ? col + '14' : 'var(--bg-inset)',
                  boxShadow: active ? `0 0 0 2px ${col}33` : 'none',
                  transition: 'all 120ms var(--ease)',
                }}>
                <div className="h-stack between" style={{marginBottom: 7}}>
                  <div className="h-stack gap-2">
                    <span style={{
                      width: 18, height: 18, borderRadius: '50%', flexShrink: 0,
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      background: col, color: '#fff', fontSize: 10, fontWeight: 800,
                    }}>{comment.num}</span>
                    <Avatar initials={comment.initials} color={comment.color} size={22}/>
                    <div>
                      <div style={{fontSize: 12.5, fontWeight: 700}}>{comment.name}</div>
                      <div style={{fontSize: 10.5, color: 'var(--fg-subtle)'}}>{comment.time}</div>
                    </div>
                  </div>
                  <Badge tone={comment.status === 'resolved' ? 'success' : 'warn'}>{comment.status === 'resolved' ? '승인' : '검토중'}</Badge>
                </div>
                <div className="h-stack gap-1" style={{marginBottom: 6, alignItems: 'center'}}>
                  <Icon name="file" size={10} color={col}/>
                  <span style={{fontSize: 11, fontWeight: 600, color: col}}>{comment.anchor}</span>
                </div>
                {comment.quote && (
                  <div style={{
                    fontSize: 11, color: 'var(--fg-muted)', lineHeight: 1.5, marginBottom: 7,
                    paddingLeft: 8, borderLeft: `2px solid ${col}`, fontStyle: 'italic',
                  }}>“{comment.quote}”</div>
                )}
                <div style={{fontSize: 12.5, color: 'var(--fg)', lineHeight: 1.6}}>{comment.body}</div>
                {active && comment.replies && comment.replies.length > 0 && (
                  <div style={{marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border)'}}>
                    {comment.replies.map(reply => (
                      <div key={reply.time} className="h-stack gap-2" style={{alignItems: 'flex-start'}}>
                        <AgentAvatar kind={reply.kind} size={18}/>
                        <div style={{fontSize: 11.5, color: 'var(--fg-muted)', lineHeight: 1.55}}>
                          <b style={{color: 'var(--fg)'}}>{reply.name}</b> · {reply.time}<br/>{reply.body}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-stack gap-2">
        <input className="input" style={{height: 32, fontSize: 12.5}} placeholder="이 안건에 의견 추가"/>
        <Button size="sm" icon="send">공유</Button>
      </div>
    </div>
  </div>
);

const ReportBody = ({ selectedGoalId, choiceByGoal, onSelectGoal, onSelectChoice, reportHeader, onUpdateReportHeader, reportSections, onUpdateReportSection, reportRows, onUpdateReportRow, reportNotes, onUpdateReportNote, isEditing, designOptions, selectedDesignId, onSelectDesign, onUpdateDesign, comments, activeCommentId, onActivateComment, onAddComment, onUpdateComment }) => {
  const viewportRef = useRefSh(null);
  const pageRef = useRefSh(null);
  const sectionRefs = useRefSh({});
  const [zoomMode, setZoomMode] = useStateSh('fit');
  const [manualZoom, setManualZoom] = useStateSh(1);
  const [fitZoom, setFitZoom] = useStateSh(1);
  const [pageHeight, setPageHeight] = useStateSh(0);
  // 인라인 코멘트 상호작용
  const [selection, setSelection] = useStateSh(null);   // { text, sectionId, rect }
  const [composer, setComposer] = useStateSh(null);      // { text, sectionId, rect, value }
  const goalById = Object.fromEntries(SHARE_GOALS.map(goal => [goal.id, goal]));
  const headerComments = comments.filter(c => c.goalId === 'report-header');
  const activeZoom = zoomMode === 'fit' ? fitZoom : manualZoom;
  const zoomPercent = Math.round(activeZoom * 100);
  const updateManualZoom = (next) => {
    setZoomMode('manual');
    setManualZoom(clampZoom(next));
  };

  // 본문에서 텍스트를 드래그 선택하면 "코멘트 추가" 버튼을 띄운다
  const handleTextSelect = () => {
    if (isEditing) { setSelection(null); return; }
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) { setSelection(null); return; }
    const range = sel.getRangeAt(0);
    let node = range.commonAncestorContainer;
    if (node.nodeType === 3) node = node.parentElement;
    const secEl = node.closest && node.closest('[data-section-id]');
    if (!secEl || !pageRef.current || !pageRef.current.contains(secEl)) { setSelection(null); return; }
    const text = sel.toString().trim();
    if (text.length < 2) { setSelection(null); return; }
    const rect = range.getBoundingClientRect();
    setSelection({ text, sectionId: secEl.getAttribute('data-section-id'), rect });
  };

  const openComposer = () => {
    if (!selection) return;
    setComposer({ ...selection, value: '' });
    setSelection(null);
    const sel = window.getSelection(); if (sel) sel.removeAllRanges();
  };

  const submitComposer = () => {
    if (!composer || !composer.value.trim()) return;
    onAddComment({
      goalId: composer.sectionId,
      quote: composer.target ? '' : composer.text,
      target: composer.target,
      anchor: composer.anchor,
      body: composer.value.trim(),
    });
    setComposer(null);
  };

  // 스크롤하면 떠 있는 팝오버를 닫는다(좌표 무효화 방지)
  const closePopovers = () => { setSelection(null); setComposer(null); };

  // 활성 코멘트가 가리키는 보고서 섹션으로 부드럽게 스크롤
  useEffectSh(() => {
    if (!activeCommentId) return;
    const c = comments.find(x => x.id === activeCommentId);
    if (!c) return;
    const el = sectionRefs.current[c.goalId];
    if (el && viewportRef.current) {
      const top = 24 + el.offsetTop * activeZoom - 84;
      viewportRef.current.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  }, [activeCommentId, activeZoom]);

  useLayoutEffectSh(() => {
    const updateFitZoom = () => {
      if (!viewportRef.current) return;
      const availableWidth = viewportRef.current.clientWidth - 72;
      const measuredHeight = pageRef.current?.offsetHeight || pageHeight || 1000;
      const availableHeight = viewportRef.current.clientHeight - 112;
      const next = clampZoom(Math.min(availableWidth / REPORT_PAGE_WIDTH, availableHeight / measuredHeight));
      setFitZoom(Math.min(next, 1.12));
      if (pageRef.current && pageRef.current.offsetHeight !== pageHeight) setPageHeight(pageRef.current.offsetHeight);
    };

    updateFitZoom();
    window.addEventListener('resize', updateFitZoom);
    return () => window.removeEventListener('resize', updateFitZoom);
  }, [pageHeight, selectedGoalId, selectedDesignId, designOptions, reportHeader, reportSections, reportRows, reportNotes, isEditing]);

  useLayoutEffectSh(() => {
    if (pageRef.current && pageRef.current.offsetHeight !== pageHeight) setPageHeight(pageRef.current.offsetHeight);
  }, [selectedGoalId, selectedDesignId, choiceByGoal, designOptions, reportHeader, reportSections, reportRows, reportNotes, isEditing, pageHeight]);

  return (
    <div ref={viewportRef} onScroll={closePopovers} style={{flex: 1, minWidth: 0, background: 'var(--bg-inset)', overflow: 'auto', position: 'relative'}}>
      <div className="h-stack between" style={{
        position: 'sticky',
        top: 0,
        zIndex: 3,
        padding: '10px 18px',
        borderBottom: '1px solid var(--border)',
        background: 'rgba(15,17,23,0.86)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}>
        <div className="h-stack gap-2">
          <span style={{fontSize:11,color:zoomMode === 'fit' ? 'var(--primary)' : 'var(--fg-subtle)'}}>화면 맞춤</span>
          <span style={{fontSize: 12, color: 'var(--fg-subtle)'}}>보고서 배율 {zoomPercent}%</span>
          <span style={{display: 'inline-flex', alignItems: 'center', gap: 5, marginLeft: 4, fontSize: 11, color: 'var(--fg-subtle)', paddingLeft: 10, borderLeft: '1px solid var(--border)'}}>
            <Icon name="list" size={12}/>본문을 드래그해 코멘트
          </span>
          {isEditing && (
            <span style={{display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--primary)', paddingLeft: 10, borderLeft: '1px solid var(--border)'}}>
              <Icon name="settings" size={12}/>편집 모드
            </span>
          )}
        </div>
        <div className="h-stack gap-2">
          <button className="icon-btn" title="축소" onClick={() => updateManualZoom(activeZoom - ZOOM_STEP)}>
            <Icon name="minus" size={14}/>
          </button>
          <button
            onClick={() => setZoomMode('fit')}
            style={{
              height: 28,
              minWidth: 68,
              border: '1px solid var(--border)',
              background: zoomMode === 'fit' ? 'var(--primary-soft)' : 'var(--bg-elev-1)',
              color: zoomMode === 'fit' ? 'var(--primary-soft-fg)' : 'var(--fg)',
              borderRadius: 7,
              fontSize: 12,
              fontWeight: 800,
              fontFamily: 'inherit',
              cursor: 'pointer',
            }}
          >
            맞춤
          </button>
          <button className="icon-btn" title="확대" onClick={() => updateManualZoom(activeZoom + ZOOM_STEP)}>
            <Icon name="plus" size={14}/>
          </button>
        </div>
      </div>

      <div style={{width: REPORT_PAGE_WIDTH * activeZoom, height: pageHeight ? pageHeight * activeZoom + 66 : 'auto', margin: '0 auto', padding: '24px 0 42px'}}>
        <div ref={pageRef} onMouseUp={handleTextSelect} style={{
          width: REPORT_PAGE_WIDTH,
          boxSizing: 'border-box',
          background: 'var(--bg-elev-1)',
          border: '1px solid var(--border)',
          borderRadius: 10,
          boxShadow: 'var(--shadow-sm)',
          padding: '34px 38px',
          transform: `scale(${activeZoom})`,
          transformOrigin: 'top left',
        }}>
          <div
            data-section-id="report-header"
            ref={el => { sectionRefs.current['report-header'] = el; }}
            className="h-stack between"
            style={{
              alignItems: 'flex-start', gap: 18, marginBottom: 30, borderRadius: 9,
              padding: headerComments.length ? '12px 14px' : 0,
              marginLeft: headerComments.length ? -14 : 0,
              marginRight: headerComments.length ? -14 : 0,
              background: headerComments.some(c => c.id === activeCommentId) ? 'var(--bg-subtle)' : 'transparent',
              boxShadow: headerComments.some(c => c.id === activeCommentId) ? `inset 3px 0 0 ${FB_COLOR[headerComments.find(c => c.id === activeCommentId)?.status] || 'var(--primary)'}` : 'none',
            }}>
            <div>
              <div className="h-stack gap-2" style={{alignItems: 'center', marginBottom: 10}}>
                <CommentableFieldShell comments={commentsForTarget(comments, 'report-header', 'kicker')} activeCommentId={activeCommentId} onActivateComment={onActivateComment} style={{width: 'auto'}}>
                  <div className="section-title">
                    <EditableReportField value={reportHeader.kicker} onChange={(value) => onUpdateReportHeader({ kicker: value })} isEditing={isEditing} inputStyle={{height: 28, fontSize: 11, fontWeight: 800}}>
                      {reportHeader.kicker}
                    </EditableReportField>
                  </div>
                </CommentableFieldShell>
              </div>
              <div className="h-stack gap-2" style={{alignItems: 'flex-start', marginBottom: 10}}>
                <CommentableFieldShell comments={commentsForTarget(comments, 'report-header', 'title')} activeCommentId={activeCommentId} onActivateComment={onActivateComment}>
                  <h2 style={{fontSize: 27, lineHeight: 1.25, fontWeight: 800, margin: 0}}>
                    <EditableReportField value={reportHeader.title} onChange={(value) => onUpdateReportHeader({ title: value })} isEditing={isEditing} inputStyle={{height: 42, fontSize: 22, fontWeight: 850}}>
                      {reportHeader.title}
                    </EditableReportField>
                  </h2>
                </CommentableFieldShell>
              </div>
              <div className="h-stack gap-2" style={{alignItems: 'flex-start'}}>
                <CommentableFieldShell comments={commentsForTarget(comments, 'report-header', 'description')} activeCommentId={activeCommentId} onActivateComment={onActivateComment} style={{maxWidth: 620}}>
                  <div style={{fontSize: 13.5, color: 'var(--fg-muted)', lineHeight: 1.65}}>
                    <EditableReportField value={reportHeader.description} onChange={(value) => onUpdateReportHeader({ description: value })} isEditing={isEditing} multiline inputStyle={{fontSize: 13}}>
                      {reportHeader.description}
                    </EditableReportField>
                  </div>
                </CommentableFieldShell>
              </div>
            </div>
            <div style={{textAlign: 'right'}}>
              <span style={{fontSize:11,fontWeight:500,color:'var(--primary)'}}>
                <EditableReportField value={reportHeader.decision} onChange={(value) => onUpdateReportHeader({ decision: value })} isEditing={isEditing} inputStyle={{width: 120, height: 28, fontSize: 11, textAlign: 'right'}}>
                  {reportHeader.decision}
                </EditableReportField>
              </span>
              <div style={{height: 6}}/>
              <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--warn)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--warn)',flexShrink:0}}/>
                <EditableReportField value={reportHeader.state} onChange={(value) => onUpdateReportHeader({ state: value })} isEditing={isEditing} inputStyle={{width: 88, height: 26, fontSize: 11}}>
                  {reportHeader.state}
                </EditableReportField>
              </span>
              <div className="mono" style={{fontSize: 11.5, color: 'var(--fg-subtle)', marginTop: 8}}>
                <EditableReportField value={reportHeader.updated} onChange={(value) => onUpdateReportHeader({ updated: value })} isEditing={isEditing} inputStyle={{width: 112, height: 26, fontSize: 11}}>
                  {reportHeader.updated}
                </EditableReportField>
              </div>
            </div>
          </div>

          {reportSections.map(section => {
            const goal = goalById[section.id];
            const secComments = comments.filter(c => c.goalId === section.id);
            const bodyComments = secComments.filter(c => !isComponentComment(c));
            const adjustmentComments = commentsForTarget(comments, section.id, 'adjustment');
            const sectionActive = secComments.some(c => c.id === activeCommentId);
            return (
              <section
                key={section.id}
                data-section-id={section.id}
                ref={el => { sectionRefs.current[section.id] = el; }}
                style={{
                  marginTop: 24,
                  scrollMarginTop: 80,
                  borderRadius: 8,
                  padding: secComments.length ? '10px 12px' : 0,
                  margin: secComments.length ? '24px -12px 0' : '24px 0 0',
                  background: sectionActive ? 'var(--bg-subtle)' : 'transparent',
                  boxShadow: sectionActive ? `inset 3px 0 0 ${FB_COLOR[secComments.find(c => c.id === activeCommentId)?.status] || 'var(--primary)'}` : 'none',
                  transition: 'background 160ms var(--ease), box-shadow 160ms var(--ease)',
                }}>
                <div className="h-stack between" style={{alignItems: 'center', marginBottom: 8, gap: 10}}>
                  <div className="h-stack gap-2" style={{alignItems: 'center', minWidth: 0}}>
                    <span style={{fontSize: 18, fontWeight: 900, color: 'var(--fg-strong)'}}>{section.no}.</span>
                    {isEditing ? (
                      <input
                        value={section.title}
                        onChange={(e) => onUpdateReportSection(section.id, { title: e.target.value })}
                        aria-label={`${section.no}번 섹션 제목 편집`}
                        style={{
                          width: '100%', minWidth: 220, border: '1px solid var(--primary)', borderRadius: 7,
                          background: 'var(--bg-elev-2)', color: 'var(--fg)', fontFamily: 'inherit',
                          fontSize: 16, fontWeight: 800, padding: '6px 8px', outline: 'none',
                        }}
                      />
                    ) : (
                      <h3 style={{fontSize: 17, fontWeight: 800, margin: 0}}>{section.title}</h3>
                    )}
                  </div>
                  <ReportTargetTools comments={secComments} activeCommentId={activeCommentId} onActivateComment={onActivateComment} />
                </div>
                {isEditing ? (
                  <textarea
                    value={section.body}
                    onChange={(e) => onUpdateReportSection(section.id, { body: e.target.value })}
                    aria-label={`${section.title} 본문 편집`}
                    style={{
                      width: '100%', minHeight: 92, boxSizing: 'border-box', resize: 'vertical',
                      border: '1px solid var(--primary)', borderRadius: 8, padding: '10px 12px',
                      background: 'var(--bg-elev-2)', color: 'var(--fg)', fontFamily: 'inherit',
                      fontSize: 13.5, lineHeight: 1.75, outline: 'none', margin: '0 0 12px',
                      boxShadow: '0 0 0 2px rgba(102,113,199,0.12)',
                    }}
                  />
                ) : (
                  <p style={{fontSize: 13.5, color: 'var(--fg-muted)', lineHeight: 1.85, margin: '0 0 12px'}}>
                    {renderBodyWithAnchors(section.body, bodyComments, activeCommentId, onActivateComment)}
                  </p>
                )}

                {section.id === 'g3' && (
                  <div style={{border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', margin: '14px 0'}}>
                    <div style={{display: 'grid', gridTemplateColumns: '1.1fr 92px 1.8fr', background: 'var(--bg-subtle)', borderBottom: '1px solid var(--border)'}}>
                      {['항목', '결과', '설명'].map(head => <div key={head} style={{padding: '10px 12px', fontSize: 11.5, color: 'var(--fg-subtle)', fontWeight: 800}}>{head}</div>)}
                    </div>
                    {reportRows.map((row, ri) => {
                      const target = `report-row-${ri}`;
                      const rowComments = commentsForTarget(comments, section.id, target);
                      const rowActive = rowComments.some(c => c.id === activeCommentId);
                      return (
                        <div key={row.id || row.item} style={{
                          display: 'grid', gridTemplateColumns: '1.1fr 92px 1.8fr 82px', borderBottom: '1px solid var(--border)',
                          ...commentSurfaceStyle(rowComments, activeCommentId, {
                            background: rowActive ? 'var(--primary-soft)' : 'transparent',
                            border: rowComments.length ? '1px solid var(--border)' : '1px solid transparent',
                            borderRadius: rowComments.length ? 8 : 0,
                            margin: rowComments.length ? '4px 0' : 0,
                          }),
                        }}>
                          <div style={{padding: '11px 12px', fontSize: 12.5}}>
                            <EditableReportField value={row.item} onChange={(value) => onUpdateReportRow(ri, { item: value })} isEditing={isEditing} inputStyle={{height: 30, fontSize: 12}}>
                              {row.item}
                            </EditableReportField>
                          </div>
                          <div style={{padding: '11px 12px'}}>
                            {isEditing ? (
                              <input value={row.result} onChange={(e) => onUpdateReportRow(ri, { result: e.target.value })} style={{width: '100%', height: 30, border: '1px solid var(--primary)', borderRadius: 7, background: 'var(--bg-elev-2)', color: 'var(--fg)', fontFamily: 'inherit', fontSize: 11.5, padding: '0 7px'}} />
                            ) : (
                              <Badge tone={row.result === '권장' ? 'success' : row.result === '검토 필요' ? 'warn' : 'info'}>{row.result}</Badge>
                            )}
                          </div>
                          <div style={{padding: '11px 12px', fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.55}}>
                            <EditableReportField value={row.desc} onChange={(value) => onUpdateReportRow(ri, { desc: value })} isEditing={isEditing} multiline inputStyle={{fontSize: 12}}>
                              {row.desc}
                            </EditableReportField>
                          </div>
                          <div className="h-stack" style={{padding: '11px 8px', justifyContent: 'flex-end'}}>
                            <ReportTargetTools
                              comments={rowComments}
                              activeCommentId={activeCommentId}
                              onActivateComment={onActivateComment}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {goal && (
                  <ReportDecisionCallout
                    goal={goal}
                    active={selectedGoalId === goal.id}
                    selected={choiceByGoal[goal.id]}
                    onFocus={() => onSelectGoal(goal.id)}
                    onSelect={choice => onSelectChoice(goal.id, choice)}
                    comments={adjustmentComments}
                    activeCommentId={activeCommentId}
                    onActivateComment={onActivateComment}
                  />
                )}

                {section.id === 'g4' && (
                  <>
                    <DesignCollaborationPanel
                      designOptions={designOptions}
                      selectedDesignId={selectedDesignId}
                      onSelectDesign={onSelectDesign}
                      onUpdateDesign={onUpdateDesign}
                      comments={comments}
                      activeCommentId={activeCommentId}
                      onActivateComment={onActivateComment}
                    />
                    <div className="v-stack gap-2" style={{marginTop: 8}}>
                      {reportNotes.map((note, ni) => {
                        const target = `note-${ni}`;
                        const noteComments = commentsForTarget(comments, section.id, target);
                        const noteActive = noteComments.some(c => c.id === activeCommentId);
                        return (
                          <div key={note.id || ni} className="h-stack gap-2" style={commentSurfaceStyle(noteComments, activeCommentId, {alignItems: 'flex-start', padding: '8px 10px', borderRadius: 8, background: noteActive ? 'var(--primary-soft)' : 'transparent', border: noteComments.length ? '1px solid var(--border)' : '1px solid transparent'})}>
                            <span style={{color: 'var(--fg-muted)', marginTop: 4}}>•</span>
                            <div style={{flex: 1, minWidth: 0, color: 'var(--fg-muted)', fontSize: 13, lineHeight: 1.8}}>
                              <EditableReportField value={note.text} onChange={(value) => onUpdateReportNote(ni, { text: value })} isEditing={isEditing} multiline inputStyle={{fontSize: 12.5}}>
                                {note.text}
                              </EditableReportField>
                            </div>
                            <ReportTargetTools
                              comments={noteComments}
                              activeCommentId={activeCommentId}
                              onActivateComment={onActivateComment}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </section>
            );
          })}
        </div>
      </div>

      {/* 드래그 선택 시 뜨는 "코멘트 추가" 버튼 */}
      {selection && (
        <button
          onClick={openComposer}
          style={{
            position: 'fixed', zIndex: 60,
            left: Math.min(Math.max(8, selection.rect.left + selection.rect.width / 2 - 58), window.innerWidth - 124),
            top: Math.max(8, selection.rect.top - 42),
            display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 13px',
            borderRadius: 999, border: 'none', cursor: 'pointer', fontFamily: 'inherit',
            fontSize: 12.5, fontWeight: 700, color: '#fff', background: 'var(--primary)',
            boxShadow: 'var(--shadow-md)',
          }}>
          <Icon name="list" size={13} color="#fff"/>코멘트 추가
        </button>
      )}

      {/* 코멘트 작성 팝오버 */}
      {composer && (
        <>
          <div onClick={() => setComposer(null)} style={{position: 'fixed', inset: 0, zIndex: 64}}/>
          <div style={{
            position: 'fixed', zIndex: 65, width: 288,
            left: Math.min(Math.max(8, composer.rect.left), window.innerWidth - 296),
            top: Math.min(composer.rect.bottom + 8, window.innerHeight - 220),
            background: 'var(--bg-elev-1)', border: '1px solid var(--border)', borderRadius: 12,
            boxShadow: 'var(--shadow-lg)', padding: 12,
          }}>
            <div className="h-stack gap-2" style={{marginBottom: 8}}>
              <Avatar initials="ME" color="var(--primary)" size={22}/>
              <span style={{fontSize: 12.5, fontWeight: 700}}>나</span>
              <span style={{fontSize: 11, color: 'var(--fg-subtle)', marginLeft: 'auto'}}>새 코멘트</span>
            </div>
            <div style={{
              fontSize: 11.5, color: 'var(--fg-muted)', lineHeight: 1.5, marginBottom: 9,
              paddingLeft: 8, borderLeft: '2px solid var(--primary)', fontStyle: 'italic',
              maxHeight: 48, overflow: 'hidden',
            }}>“{composer.text}”</div>
            <textarea
              autoFocus
              value={composer.value}
              onChange={(e) => setComposer({...composer, value: e.target.value})}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submitComposer(); }}
              placeholder="선택한 내용에 대한 의견을 남기세요"
              style={{
                width: '100%', minHeight: 64, resize: 'none', boxSizing: 'border-box',
                border: '1px solid var(--border)', borderRadius: 8, padding: '8px 10px',
                background: 'var(--bg-elev-2)', color: 'var(--fg)', fontSize: 12.5, fontFamily: 'inherit', lineHeight: 1.5,
              }}/>
            <div className="h-stack between" style={{marginTop: 9}}>
              <span style={{fontSize: 10.5, color: 'var(--fg-subtle)'}}>⌘+Enter 등록</span>
              <div className="h-stack gap-2">
                <Button size="sm" variant="ghost" onClick={() => setComposer(null)}>취소</Button>
                <Button size="sm" icon="send" disabled={!composer.value.trim()} onClick={submitComposer}>등록</Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const ThreadRail = ({ comments, activeCommentId, onActivate, onUpdate }) => {
  const [replyDraft, setReplyDraft] = useStateSh('');
  const active = comments.find(c => c.id === activeCommentId);
  const openCount = comments.filter(c => c.status !== 'resolved').length;

  if (active) {
    const col = FB_COLOR[active.status] || 'var(--primary)';
    const resolved = active.status === 'resolved';
    const submitReply = () => {
      if (!replyDraft.trim()) return;
      onUpdate(active.id, { replies: [...(active.replies || []), { name: '나', initials: 'ME', color: 'var(--primary)', human: true, time: '방금', body: replyDraft.trim() }] });
      setReplyDraft('');
    };
    return (
      <div style={{width: 320, borderLeft: '1px solid var(--border)', background: 'var(--bg-elev-1)', display: 'flex', flexDirection: 'column', minHeight: 0}}>
        <div className="h-stack between" style={{padding: '11px 13px', borderBottom: '1px solid var(--border)', gap: 8}}>
          <button className="icon-btn" onClick={() => { onActivate(null); setReplyDraft(''); }} title="목록으로"><Icon name="chevron" size={14} style={{transform: 'rotate(180deg)'}}/></button>
          <div className="h-stack gap-2" style={{flex: 1, minWidth: 0}}>
            <span style={{width: 18, height: 18, borderRadius: '50%', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: col, color: '#fff', fontSize: 10, fontWeight: 800}}>{active.num}</span>
            <span className="u-truncate" style={{fontSize: 12, fontWeight: 700, color: col}}>{active.anchor}</span>
          </div>
        </div>
        <div className="col-scroll" style={{flex: 1, overflowY: 'auto', padding: 14}}>
          {active.quote && (
            <div style={{fontSize: 11.5, color: 'var(--fg-muted)', lineHeight: 1.5, marginBottom: 12, paddingLeft: 8, borderLeft: `2px solid ${col}`, fontStyle: 'italic'}}>“{active.quote}”</div>
          )}
          <div className="h-stack gap-2" style={{marginBottom: 6}}>
            <Avatar initials={active.initials} color={active.color} size={24}/>
            <div style={{minWidth: 0}}>
              <div style={{fontSize: 12.5, fontWeight: 700}}>{active.name}</div>
              <div style={{fontSize: 10.5, color: 'var(--fg-subtle)'}}>{active.time}</div>
            </div>
          </div>
          <div style={{fontSize: 13, color: 'var(--fg)', lineHeight: 1.65, marginBottom: 12}}>{active.body}</div>
          {(active.replies || []).map((reply, ri) => (
            <div key={ri} className="h-stack gap-2" style={{alignItems: 'flex-start', marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)'}}>
              {reply.human ? <Avatar initials={reply.initials} color={reply.color} size={20}/> : <AgentAvatar kind={reply.kind} size={20}/>}
              <div style={{minWidth: 0}}>
                <div style={{fontSize: 11.5}}><b>{reply.name}</b> <span style={{color: 'var(--fg-subtle)'}}>· {reply.time}</span></div>
                <div style={{fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.55, marginTop: 2}}>{reply.body}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{padding: 12, borderTop: '1px solid var(--border)'}}>
          <div className="h-stack gap-2" style={{marginBottom: 9}}>
            <input value={replyDraft} onChange={(e) => setReplyDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submitReply(); }} placeholder="답글 달기" className="input" style={{height: 32, fontSize: 12.5, flex: 1}}/>
            <Button size="sm" icon="send" disabled={!replyDraft.trim()} onClick={submitReply}>등록</Button>
          </div>
          <button onClick={() => onUpdate(active.id, { status: resolved ? 'open' : 'resolved' })} style={{
            display: 'inline-flex', alignItems: 'center', gap: 5, height: 28, padding: '0 11px', width: '100%', justifyContent: 'center',
            borderRadius: 7, cursor: 'pointer', fontFamily: 'inherit', fontSize: 11.5, fontWeight: 600,
            border: `1px solid ${resolved ? 'var(--border)' : 'var(--success)'}`,
            background: resolved ? 'transparent' : 'rgba(59,179,113,0.12)', color: resolved ? 'var(--fg-muted)' : 'var(--success)',
          }}>
            <Icon name="check" size={12} color={resolved ? 'var(--fg-subtle)' : 'var(--success)'}/>
            {resolved ? '다시 열기' : '해결로 표시'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{width: 320, borderLeft: '1px solid var(--border)', background: 'var(--bg-elev-1)', display: 'flex', flexDirection: 'column', minHeight: 0}}>
      <div style={{padding: '13px 14px', borderBottom: '1px solid var(--border)'}}>
        <div className="h-stack between">
          <div style={{fontSize: 13, fontWeight: 800}}>코멘트</div>
          <span style={{fontSize: 11, color: 'var(--fg-subtle)'}}>미해결 {openCount} · 전체 {comments.length}</span>
        </div>
        <div style={{fontSize: 11, color: 'var(--fg-subtle)', marginTop: 4, lineHeight: 1.5}}>본문을 드래그해 새 의견을 남기고, 번호 핀을 눌러 연결된 보고서 항목을 확인합니다.</div>
      </div>
      <div className="col-scroll v-stack gap-2" style={{flex: 1, overflowY: 'auto', padding: 12}}>
        {comments.length === 0 && (
          <div style={{padding: '28px 12px', textAlign: 'center', fontSize: 12, color: 'var(--fg-subtle)', lineHeight: 1.6}}>
            아직 코멘트가 없어요.<br/>보고서 본문이나 검토 항목에서 의견을 남겨보세요.
          </div>
        )}
        {comments.map(c => {
          const col = FB_COLOR[c.status] || 'var(--primary)';
          return (
            <button key={c.id} onClick={() => onActivate(c.id)} style={{
              display: 'block', width: '100%', textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer',
              border: '1px solid var(--border)', borderRadius: 10, padding: 10, background: 'var(--bg-inset)', transition: 'border-color 120ms var(--ease)',
            }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = col; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; }}>
              <div className="h-stack between" style={{marginBottom: 7}}>
                <div className="h-stack gap-2" style={{minWidth: 0}}>
                  <span style={{width: 18, height: 18, borderRadius: '50%', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: col, color: '#fff', fontSize: 10, fontWeight: 800}}>{c.num}</span>
                  <Avatar initials={c.initials} color={c.color} size={20}/>
                  <span className="u-truncate" style={{fontSize: 12, fontWeight: 700}}>{c.name}</span>
                </div>
                <Badge tone={c.status === 'resolved' ? 'success' : 'warn'}>{c.status === 'resolved' ? '승인' : '검토중'}</Badge>
              </div>
              <div className="h-stack gap-1" style={{marginBottom: 5, alignItems: 'center'}}>
                <Icon name="file" size={10} color={col}/>
                <span className="u-truncate" style={{fontSize: 11, fontWeight: 600, color: col}}>{c.anchor}</span>
              </div>
              <div style={{fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.55, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'}}>{c.body}</div>
              {(c.replies || []).length > 0 && (
                <div className="h-stack gap-1" style={{marginTop: 6, fontSize: 10.5, color: 'var(--fg-subtle)'}}>
                  <Icon name="send" size={10}/>답글 {c.replies.length}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const Share = () => {
  const [tab, setTab] = useStateSh('viewer');
  const [link, setLink] = useStateSh('comment');
  const [selectedGoalId, setSelectedGoalId] = useStateSh('g3');
  const [activeCommentId, setActiveCommentId] = useStateSh(null);
  const [comments, setComments] = useStateSh(COMMENTS);
  const [choiceByGoal, setChoiceByGoal] = useStateSh({ g3: 2 });
  const [reportHeader, setReportHeader] = useStateSh({
    kicker: 'PRD_NET-REVIEW · v1.4',
    title: '네트워크 타입 결제 검토 보고서',
    description: '문서 공유 중심의 A안 레이아웃입니다. 본문을 읽는 흐름을 유지하면서 선택이 필요한 지점에만 인라인 피드백과 의사결정 UI를 붙였습니다.',
    decision: 'A안 채택',
    state: '검토 중',
    updated: 'Updated 14:22',
  });
  const [reportSections, setReportSections] = useStateSh(REPORT_SECTIONS);
  const [reportRows, setReportRows] = useStateSh(REPORT_ROWS.map((row, index) => ({ id: `row-${index}`, item: row[0], result: row[1], desc: row[2] })));
  const [reportNotes, setReportNotes] = useStateSh([
    { id: 'note-1', text: '보안 민감 데이터는 클라이언트에서 보관하지 않습니다.' },
    { id: 'note-2', text: '복구 화면은 결제 재시도와 결제 수단 변경을 같은 우선순위로 제공합니다.' },
    { id: 'note-3', text: '문구는 승인 실패와 사용자 취소를 분리해서 작성합니다.' },
  ]);
  const [designOptions, setDesignOptions] = useStateSh(DESIGN_OPTIONS);
  const [selectedDesignId, setSelectedDesignId] = useStateSh('wire-a');
  const reviewGoals = SHARE_GOALS.filter(goal => goal.adjustment);
  const selectedGoal = SHARE_GOALS.find(goal => goal.id === selectedGoalId) || SHARE_GOALS[0];

  const activateComment = (commentId) => {
    setActiveCommentId(commentId);
    if (!commentId) return;
    const c = comments.find(x => x.id === commentId);
    if (c && SHARE_GOALS.some(goal => goal.id === c.goalId)) setSelectedGoalId(c.goalId);
  };

  const addComment = ({ goalId, quote, target, anchor, body }) => {
    const sec = reportSections.find(s => s.id === goalId);
    const id = 'c-' + Date.now();
    setComments(prev => [...prev, {
      id,
      num: prev.length + 1,
      goalId, quote, target,
      anchor: anchor || (sec ? `${sec.no}. ${sec.title}` : goalId),
      name: '나', initials: 'ME', color: 'var(--primary)',
      time: '방금', body, status: 'open', replies: [],
    }]);
    if (SHARE_GOALS.some(goal => goal.id === goalId)) setSelectedGoalId(goalId);
    setActiveCommentId(id);
  };
  const updateComment = (id, patch) => setComments(prev => prev.map(c => c.id === id ? { ...c, ...patch } : c));
  const updateReportHeader = (patch) => setReportHeader(prev => ({ ...prev, ...patch }));
  const updateReportSection = (sectionId, patch) => {
    setReportSections(prev => prev.map(section => section.id === sectionId ? { ...section, ...patch } : section));
  };
  const updateReportRow = (rowIndex, patch) => {
    setReportRows(prev => prev.map((row, index) => index === rowIndex ? { ...row, ...patch } : row));
  };
  const updateReportNote = (noteIndex, patch) => {
    setReportNotes(prev => prev.map((note, index) => index === noteIndex ? { ...note, ...patch } : note));
  };

  const selectChoice = (goalId, choice) => {
    setChoiceByGoal(prev => ({...prev, [goalId]: choice}));
    setSelectedGoalId(goalId);
  };
  const updateDesignOption = (editedOption) => {
    setDesignOptions(prev => prev.map(option => option.id === editedOption.id ? editedOption : option));
    setSelectedDesignId(editedOption.id);
  };

  return (
    <div className="v-stack gap-5" style={{height: '100%', minHeight: 0}}>
      <div className="h-stack between" style={{alignItems: 'flex-start', gap: 18}}>
        <div>
          <h2 style={{fontSize: 22, fontWeight: 700, marginBottom: 4}}>공유 & 피드백</h2>
          <div style={{color: 'var(--fg-muted)', fontSize: 13.5}}>
            결제 모듈 PRD · v0.2 · 보고서 기반 인라인 리뷰
          </div>
        </div>
        <div className="h-stack gap-2" style={{flexWrap: 'wrap', justifyContent: 'flex-end'}}>
          <span style={{fontSize:11,fontWeight:500,color:'var(--primary)'}}>A안 채택</span>
          <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--info)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--info)',flexShrink:0}}/>검토중 · 2명</span>
          <Button variant="secondary" icon="branch">변경 이력</Button>
          <Button icon="check">최종 제출</Button>
        </div>
      </div>

      <div className="tabs-line">
        {[
          { id: 'viewer',  label: '산출물 뷰어' },
        ].map(t => (
          <button key={t.id} className={`tab${tab === t.id ? ' on' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'viewer' && (
        <div className="card" style={{padding: 0, overflow: 'hidden', minHeight: 0, flex: 1, display: 'flex', flexDirection: 'column'}}>
          <div className="h-stack between" style={{padding: '13px 16px', borderBottom: '1px solid var(--border)', gap: 14, alignItems: 'center'}}>
            <div className="h-stack gap-3" style={{minWidth: 0}}>
              <Icon name="file" size={16} color="var(--fg-muted)"/>
              <div style={{minWidth: 0}}>
                <div style={{fontSize: 13.5, fontWeight: 800}} className="u-truncate">PRD_네트워크 타입 검토 보고서 v1.4</div>
                <div style={{fontSize: 11.5, color: 'var(--fg-subtle)', marginTop: 2}}>
                  현재 선택: {selectedGoal.section} · {selectedGoal.title}
                  {link === 'edit' && <span style={{color: 'var(--primary)', fontWeight: 700}}> · 보고서 직접 편집 가능</span>}
                </div>
              </div>
            </div>

            <div className="h-stack gap-3" style={{flexShrink: 0}}>
              <div className="avatar-stack h-stack">
                {REVIEWERS.map(reviewer => (
                  <Avatar key={reviewer.name} initials={reviewer.initials} color={reviewer.color} size={26} status={reviewer.state === '읽는 중' ? 'active' : undefined}/>
                ))}
              </div>
              <ShareRolePicker value={link} onChange={setLink}/>
              <Button size="sm" variant="secondary" icon="link">공유</Button>
              <button className="icon-btn" title="더보기"><Icon name="more" size={14}/></button>
            </div>
          </div>

          <div style={{display: 'flex', minHeight: 0, flex: 1}}>
            <div style={{width: 252, borderRight: '1px solid var(--border)', background: 'linear-gradient(180deg, var(--bg-elev-2), var(--bg-elev-1))', padding: 14, flexShrink: 0, overflow: 'auto'}}>
              <div style={{border: '1px solid var(--border)', borderRadius: 10, padding: 12, background: 'var(--bg-inset)', marginBottom: 14}}>
                <div className="section-title" style={{marginBottom: 8}}>미션</div>
                <div style={{fontSize: 15, fontWeight: 900, lineHeight: 1.35}}>{SHARE_MISSION.title}</div>
                <div style={{fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.55, marginTop: 6}}>{SHARE_MISSION.desc}</div>
                <div className="h-stack between" style={{marginTop: 12, gap: 8}}>
                  <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--info)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--info)',flexShrink:0}}/>{SHARE_MISSION.state}</span>
                  <span className="mono" style={{fontSize: 11, color: 'var(--fg-subtle)'}}>{SHARE_MISSION.time}</span>
                </div>
                <div style={{marginTop: 12}}>
                  <div className="h-stack between" style={{fontSize: 11.5, color: 'var(--fg-subtle)', marginBottom: 6}}>
                    <span>진행률</span>
                    <span className="mono">{SHARE_MISSION.progress}</span>
                  </div>
                  <div style={{height: 6, borderRadius: 999, background: 'var(--bg-elev-2)', overflow: 'hidden'}}>
                    <div style={{width: '60%', height: '100%', background: 'var(--primary)', borderRadius: 999}}/>
                  </div>
                </div>
              </div>

              <div className="section-title" style={{marginBottom: 12}}>목표 매핑</div>
              <div className="v-stack gap-2">
                {SHARE_GOALS.map((goal, index) => {
                  const active = selectedGoalId === goal.id;
                  return (
                    <button
                      key={goal.id}
                      onClick={() => setSelectedGoalId(goal.id)}
                      style={{
                        width: '100%',
                        minHeight: 58,
                        border: `1px solid ${active ? goalColor(goal) : 'var(--border)'}`,
                        background: active ? `${goalColor(goal)}14` : 'transparent',
                        color: active ? 'var(--fg)' : 'var(--fg-muted)',
                        borderRadius: 9,
                        padding: '9px 10px',
                        textAlign: 'left',
                        fontFamily: 'inherit',
                        cursor: 'pointer',
                      }}
                    >
                      <div className="h-stack between" style={{gap: 8, marginBottom: 5}}>
                        <span className="mono" style={{fontSize: 10.5, color: active ? goalColor(goal) : 'var(--fg-subtle)'}}>목표 {index + 1}</span>
                        <span style={{fontSize:11,fontWeight:500,color:TONE_COL[getGoalTone(goal)]}}>{getGoalLabel(goal)}</span>
                      </div>
                      <div style={{fontSize: 12.2, fontWeight: active ? 800 : 600, lineHeight: 1.45}}>{goal.title}</div>
                    </button>
                  );
                })}
              </div>

              <div style={{borderTop: '1px solid var(--border)', marginTop: 16, paddingTop: 14}}>
                <div className="section-title" style={{marginBottom: 10}}>접속자</div>
                <div className="v-stack gap-2">
                  {REVIEWERS.map(reviewer => (
                    <div key={reviewer.name} className="h-stack gap-2">
                      <Avatar initials={reviewer.initials} color={reviewer.color} size={22}/>
                      <div style={{minWidth: 0}}>
                        <div style={{fontSize: 12, fontWeight: 700}}>{reviewer.name}</div>
                        <div style={{fontSize: 10.5, color: 'var(--fg-subtle)'}}>{reviewer.state}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <ReportBody
              selectedGoalId={selectedGoalId}
              choiceByGoal={choiceByGoal}
              onSelectGoal={setSelectedGoalId}
              onSelectChoice={selectChoice}
              reportHeader={reportHeader}
              onUpdateReportHeader={updateReportHeader}
              reportSections={reportSections}
              onUpdateReportSection={updateReportSection}
              reportRows={reportRows}
              onUpdateReportRow={updateReportRow}
              reportNotes={reportNotes}
              onUpdateReportNote={updateReportNote}
              isEditing={link === 'edit'}
              designOptions={designOptions}
              selectedDesignId={selectedDesignId}
              onSelectDesign={setSelectedDesignId}
              onUpdateDesign={updateDesignOption}
              comments={comments}
              activeCommentId={activeCommentId}
              onActivateComment={activateComment}
              onAddComment={addComment}
              onUpdateComment={updateComment}
            />

            <ThreadRail
              comments={comments}
              activeCommentId={activeCommentId}
              onActivate={activateComment}
              onUpdate={updateComment}
            />
          </div>
        </div>
      )}
    </div>
  );
};

Object.assign(window, { Share });
