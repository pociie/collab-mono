/* global React, Icon, Button, Avatar */
const { useState: useSC, useEffect: useEC, useRef: useRC } = React;

// =====================================================================
// 실시간 협업 회의실 (Collaborate)
//   · 함께 보는 공유 문서 (대시보드 ACTIVE DOCS)
//   · AI 커뮤니케이션 보조 (팀별 언어 차이 정렬 + 섹션 채팅)
//   · 작업 분배 보드
//   · 회의실 AI 비서 (우측 하단 프롬프트)
// =====================================================================

const CB_TEAM = {
  product: '#8E7BE8', platform: '#4C8DF6', backend: '#5BA86B', qa: '#E5A23A',
  design: '#E5687F', security: '#C77DBB', sdk: '#3FB6A8',
};

const CB_STEPS = ['문서 검토', '작업 분배', '작업 진행'];

const CB_AGENDA = [
  { n: 1, t: 'Payment API 사양 정렬', done: true },
  { n: 2, t: '용어 번역 및 충돌 해결', active: true },
  { n: 3, t: '오류 스키마 네이밍 합의' },
  { n: 4, t: 'SDK 용어 통일' },
  { n: 5, t: '작업 분배 및 일정 조율' },
];
const CB_RELATED = [
  { t: 'Stripe API Reference', v: 'v2026-04' },
  { t: 'Internal API Conv. Guide', v: 'v1.2' },
  { t: 'Error Handling Guideline', v: 'v1.0' },
];
const CB_OPEN_ITEMS = [
  { t: 'Webhook 재시도 정책 용어 충돌', p: '높음', c: 'var(--danger)' },
  { t: 'Error schema 네이밍 방식 이견', p: '중간', c: 'var(--warn)' },
  { t: 'Payment API 용어 표기 통일', p: '중간', c: 'var(--warn)' },
  { t: 'SDK 용어 (client / instance) 통일', p: '낮음', c: 'var(--fg-subtle)' },
];
const CB_PINNED = [
  { t: 'Payment API 인증 방식: OAuth 2.0', by: '승인: Platform API' },
  { t: 'Idempotency key 필드명: idempotency_key', by: '승인: Backend' },
];

const CB_BOARD = [
  { key: 'req', title: '번역 요청', count: 6, cards: [
    { t: 'Payment API – 인증 관련 용어', team: 'Product Team', tk: 'product', date: '05-30', p: '높음' },
    { t: 'Webhook 용어 전체 검토 요청', team: 'Backend Team', tk: 'backend', date: '05-30', p: '중간' },
    { t: 'SDK 용어 후보 정리', team: 'SDK Team', tk: 'sdk', date: '05-31', p: '낮음' },
  ] },
  { key: 'review', title: '검토 중', count: 8, cards: [
    { t: 'retry_policy vs retry_strategy', team: 'Platform API', tk: 'platform', date: '05-30', p: '높음', who: ['PS', 'AD'] },
    { t: 'Error schema 네이밍 검토', team: 'QA Team', tk: 'qa', date: '05-30', p: '중간' },
    { t: 'API 상태 코드 설명 문구', team: 'Product Team', tk: 'product', date: '05-31', p: '중간' },
  ] },
  { key: 'doing', title: '작업 중', count: 7, cards: [
    { t: 'Idempotency 처리 방법 문서화', team: 'Backend Team', tk: 'backend', date: '05-31', p: '높음' },
    { t: 'SDK 사용 예제 업데이트', team: 'SDK Team', tk: 'sdk', date: '06-01', p: '중간' },
    { t: '글로벌 메시지 표준화', team: 'QA Team', tk: 'qa', date: '06-01', p: '낮음' },
  ] },
  { key: 'done', title: '완료', count: 9, cards: [
    { t: 'Payment API 개요 번역', team: 'Product Team', tk: 'product', date: '05-29', done: true },
    { t: '인증 플로우 다이어그램 번역', team: 'Design Team', tk: 'design', date: '05-29', done: true },
    { t: '기본 용어집 정리', team: 'Platform API', tk: 'platform', date: '05-28', done: true },
  ] },
];
const CB_SEV = { 높음: 'var(--danger)', 중간: 'var(--warn)', 낮음: 'var(--fg-subtle)' };

// 함께 보는 문서 — 대시보드 ACTIVE DOCS
const CB_DOCS = (typeof window !== 'undefined' && Array.isArray(window.DOCS) && window.DOCS.length)
  ? window.DOCS
  : [{ id: 'd', emoji: '📄', title: '문서', updated: '방금', blocks: [{ id: 'b', type: 'p', text: '공유 문서가 없습니다.' }] }];

const CB_VIEWERS = [
  { who: 'YS', tk: 'product' }, { who: 'PS', tk: 'platform' }, { who: 'KD', tk: 'backend' }, { who: 'AM', tk: 'qa' },
];

const CB_ROOM_SETUP = {
  id: 'room-pay-01',
  title: 'Payment API 사양 정렬',
  topic: '결제 모듈 PRD §3와 Platform API 에러 스키마를 같은 기준으로 맞춥니다.',
  time: '오늘 15:30',
  source: 'Sprint Notes · 2026-W22',
  owner: 'Product Team',
  teams: [
    { id: 'product', name: 'Product Team', short: 'PT', status: '호스트' },
    { id: 'platform', name: 'Platform API', short: 'PA', status: '참가 확정' },
    { id: 'backend', name: 'Backend Team', short: 'BE', status: '참가 확정' },
    { id: 'qa', name: 'QA Team', short: 'QA', status: '참가 확정' },
  ],
  agendas: [
    { n: 1, t: 'PRD §3 에러 케이스 4~6 보강 범위', owner: 'Product Team', status: '검토 중' },
    { n: 2, t: 'E004~E006 API 스키마 네이밍', owner: 'Platform API', status: '결정 필요' },
    { n: 3, t: 'QA 시나리오 공동 작성 범위', owner: 'QA Team', status: '미션화' },
  ],
  docs: ['Sprint Notes · W22', 'Payment API Spec v2', 'QA Scenario Draft'],
};

const CB_DOC_TYPES = ['PRD', 'API Spec', 'QA Scenario', 'Decision Log', 'Research Note'];
const CB_MEETING_DOCS_INIT = [
  { id: 'doc-1', team: 'product', title: '결제 모듈 PRD §3 보강 초안', type: 'PRD', agenda: 1, size: '1.8 MB', updated: '14:08', state: '검토 대기', note: '에러 케이스 4~6의 사용자 메시지와 예외 조건을 정리했습니다.' },
  { id: 'doc-2', team: 'platform', title: 'Payment API Error Schema v2.1', type: 'API Spec', agenda: 2, size: '842 KB', updated: '14:16', state: '회의 반영', note: 'E004~E006 응답 코드와 retryable 필드를 비교할 수 있습니다.' },
  { id: 'doc-3', team: 'backend', title: 'Webhook retry policy 메모', type: 'Research Note', agenda: 2, size: '520 KB', updated: '13:54', state: '준비 완료', note: 'Redis TTL, idempotency key 충돌 방지 정책을 포함합니다.' },
  { id: 'doc-4', team: 'qa', title: '결제 실패 QA 시나리오 6종', type: 'QA Scenario', agenda: 3, size: '1.1 MB', updated: '14:21', state: '보강 필요', note: '비즈니스 실패 케이스와 API 실패 케이스를 분리해 검토해야 합니다.' },
];

// AI 커뮤니케이션 보조 — 팀별 언어 차이 분석 섹션 (용어/공백/미션/번역)
const CB_KIND = {
  Terminology: 'var(--primary-soft-fg)',
  'Concept Gap': 'var(--danger)',
  'Mission Align': 'var(--success)',
  Translation: 'var(--info)',
};
const CB_BRIDGE = [
  {
    id: 'g1', kind: 'Terminology', icon: 'link', title: '용어 불일치', sub: '2건 발견 · 1건 해결',
    pairs: [
      { l: { ab: 'PT', team: 'PRODUCT TEAM', tk: 'product', term: '"결제 모듈"', src: '결제 모듈 PRD' }, m: { type: 'ok', label: 'pmt-layer 수렴 완료' }, r: { ab: 'PA', team: 'PLATFORM API', tk: 'platform', term: '"Payment Module"', src: 'Payment API Spec v2' } },
      { l: { ab: 'PT', team: 'PRODUCT TEAM', tk: 'product', term: '"멱등성 처리"', src: 'Sprint W22 노트 — 중복 이벤트 방어 관점' }, m: { type: 'pending', label: 'TTL 정책 결정 필요' }, r: { ab: 'PA', team: 'PLATFORM API', tk: 'platform', term: '"Idempotency key"', src: 'Sprint W22 · Platform — UUID + TTL 구현 관점' } },
    ],
    analysis: [
      '두 팀에서 2건의 용어 불일치가 확인되었습니다. 그 중 1건은 이미 해결되었습니다.',
      '"결제 모듈"과 "Payment Module"은 동일한 기술 레이어(Toss-Stripe 추상화)를 지칭하며, 양 팀 모두 내부 코드명 pmt-layer로 수렴하고 있습니다. 공유 글로서리에 공식 등록하면 모든 문서에서 일관된 용어 사용이 가능합니다.',
      '"멱등성 처리"(Product)와 "Idempotency key"(Platform)는 동일한 기술 패턴이지만 관점이 다릅니다. Product 팀은 비즈니스 관점(중복 webhook 이벤트 방어)에서, Platform 팀은 구현 관점(UUID per request, 24h TTL via Redis)에서 접근합니다. 이 차이를 해소하려면 Product 팀이 Platform의 TTL 정책 제안(24시간)을 비즈니스 요구사항 기준으로 검토하고 수용 여부를 결정해야 합니다.',
    ],
    actions: ['공유 글로서리 등록', 'TTL 정책 검토 미션 생성'],
    comments: [
      { who: '유승현', ab: 'YS', tk: 'product', time: '2시간 전', lang: '한국어', body: '"결제 모듈" ↔ "Payment Module" 용어 일치 확인. pmt-layer를 공유 글로서리에 등록합니다.' },
      { who: '박성호', ab: 'PS', tk: 'platform', time: '1시간 전', lang: 'English', body: 'Confirmed. `pmt-layer` added to shared glossary. Translation approved.' },
    ],
  },
  {
    id: 'g2', kind: 'Concept Gap', icon: 'alert-triangle', title: '개념 공백', sub: '1건 · 긴급 블로킹',
    pairs: [
      { l: { ab: 'PT', team: 'PRODUCT TEAM', tk: 'product', term: 'PRD §3 에러 케이스 4~6 미작성', src: '결제 모듈 PRD' }, m: { type: 'urgent', label: 'D-day 2026-05-29' }, r: { ab: 'PA', team: 'PLATFORM API', tk: 'platform', term: 'E004~E006 구현 전면 블록됨', src: 'Sprint W22 · Platform', danger: true } },
    ],
    analysis: [
      '현재 1건의 긴급 개념 공백이 두 팀 간 작업 블로킹을 발생시키고 있습니다.',
      'Product 팀의 결제 모듈 PRD 3섹션에 에러 케이스 4~6번이 아직 작성되지 않은 상태입니다. Platform 팀은 이 정의를 기반으로 E004, E005, E006 API 엔드포인트를 구현해야 하므로, 현재 tb-m2 미션 전체가 블록되어 있습니다.',
      '마감일인 2026년 5월 29일까지 해당 섹션이 완성되지 않으면 Platform 팀의 5월 스프린트 목표 달성이 불가합니다. Spec Agent를 통한 긴급 보강을 즉시 시작하고, 초안 완성 즉시 Platform 팀과 공유할 것을 강력히 권장합니다. Product 팀이 §3를 작성하는 동안 Platform 팀은 E001~E003 구현을 선행하여 병렬로 진행할 수 있습니다.',
    ],
    actions: ['Spec Agent · §3 긴급 착수', 'E001~E003 선행 착수 → PA'],
    comments: [
      { who: '김도현', ab: 'KD', tk: 'backend', time: '3시간 전', lang: 'English', body: 'Platform API blocked. Need Korean PRD §3 to finalize error schema (E004~E006).' },
      { who: '유승현', ab: 'YS', tk: 'product', time: '2시간 전', lang: '한국어', body: 'Spec Agent §3 보강 미션 할당 완료. 내일 오전 10시 초안 완료 목표입니다.' },
    ],
  },
  {
    id: 'g3', kind: 'Mission Align', icon: 'sparkles', title: '미션 정렬', sub: '2건 · 통합 제안',
    pairs: [
      { l: { ab: 'PT', team: 'PRODUCT TEAM', tk: 'product', term: 'QA 시나리오 6종 작성 (ta-m3)', src: 'Sprint W22 노트' }, m: { type: 'ai', label: '공동 미션 통합 권장' }, r: { ab: 'PA', team: 'PLATFORM API', tk: 'platform', term: 'QA test suite — 6 scenarios (tb-m3)', src: 'Sprint W22 · Platform' } },
      { l: { ab: 'PT', team: 'PRODUCT TEAM', tk: 'product', term: '토스 SDK 스파이크 (ta-m2)', src: 'Sprint W22 노트 — 라우팅 결과 미공유' }, m: { type: 'pending', label: '결과 공유 채널 필요' }, r: { ab: 'PA', team: 'PLATFORM API', tk: 'platform', term: 'Idempotency key 구현 (tb-m4)', src: 'Payment API Spec v2 — SDK 결과 의존' } },
    ],
    analysis: [
      '두 팀의 미션 목록 분석 결과, 2건의 중복 또는 연계 필요 항목이 발견되었습니다.',
      'QA 시나리오 작업(ta-m3, tb-m3)은 동일한 결제 실패 케이스 6종을 대상으로 양 팀이 각각 작성 중입니다. 접근 방식이 다를 경우 불일치한 시나리오가 생성되어 추후 테스트 커버리지 공백이 발생할 수 있습니다. 단일 공동 미션으로 통합하여 Product 팀은 비즈니스 관점의 케이스를, Platform 팀은 API 기술 케이스를 담당하는 분업 구조를 권장합니다.',
      '토스 SDK 하이브리드 스파이크(ta-m2)의 라우팅 구조 결과는 Platform 팀의 Idempotency key 구현(tb-m4) 설계에 직접 영향을 미칩니다. 현재 두 미션은 연계 없이 독립적으로 진행 중입니다. ta-m2의 진척 사항을 Platform 팀과 실시간으로 공유하는 채널을 마련하면 tb-m4의 재작업 가능성을 크게 줄일 수 있습니다.',
    ],
    actions: ['QA 공동 미션 생성', 'SDK 스파이크 결과 공유 설정'],
    comments: [],
  },
  {
    id: 'g4', kind: 'Translation', icon: 'activity', title: '번역 보조', sub: '2건 · 아키텍처 정렬 필요',
    pairs: [
      { l: { ab: 'PT', team: 'PRODUCT TEAM', tk: 'product', term: '"하이브리드 방식"', src: 'Sprint W22 노트 — 조건부 라우팅 로직으로 이해' }, m: { type: 'pending', label: '아키텍처 해석 불일치' }, r: { ab: 'PA', team: 'PLATFORM API', tk: 'platform', term: '"Hybrid SDK"', src: 'Sprint W22 · Platform — 두 SDK 동시 번들링으로 이해' } },
      { l: { ab: 'PT', team: 'PRODUCT TEAM', tk: 'product', term: '(한국어 대응 용어 미정의)', src: '— Product 팀 문서에 개념 부재' }, m: { type: 'pending', label: 'PT 비즈니스 결정 필요' }, r: { ab: 'PA', team: 'PLATFORM API', tk: 'platform', term: '"Circuit breaker"', src: 'Sprint W22 · Platform — Toss→Stripe 자동 전환 정책' } },
    ],
    analysis: [
      '언어 번역 과정에서 기술 용어의 의미 차이가 발생하는 2건을 확인했습니다.',
      '"하이브리드 방식"이라는 표현에 대해 Product 팀은 토스와 Stripe 중 하나를 조건에 따라 선택하는 라우팅 로직으로 이해하는 반면, Platform 팀은 두 SDK를 동시에 번들링하는 아키텍처 구조로 해석하고 있습니다. 이 차이가 실제 구현 방향에 영향을 미칠 수 있으므로 구체적인 기술 정렬 논의가 필요합니다.',
      '"Circuit breaker"는 Platform 팀이 제안한 복원력 패턴으로, Toss 게이트웨이 장애 시 Stripe로 자동 전환하는 메커니즘입니다. 이 개념에 대응하는 한국어 비즈니스 용어가 Product 팀 문서에 존재하지 않아, Product 팀이 이 제안의 비즈니스적 함의를 파악하고 수용 여부를 결정하기 어려운 상황입니다. 번역 문서 작성을 통해 이 격차를 해소할 것을 권장합니다.',
    ],
    actions: ['기술 정렬 미팅 예약', 'Circuit breaker 번역 문서 생성'],
    comments: [
      { who: 'Alex M.', ab: 'AM', tk: 'qa', time: '30분 전', lang: 'English', body: '"Hybrid SDK" means both SDKs bundled simultaneously, not a router. Do we need both, or just a conditional router?' },
      { who: '이지수', ab: 'JL', tk: 'design', time: '15분 전', lang: '한국어', body: '라우팅 로직이 맞습니다. 두 SDK를 동시에 쓰는 게 아니라 조건에 따라 하나를 선택하는 방식입니다. 기술 정렬 미팅이 필요하겠네요.' },
    ],
  },
];

// ── 헬퍼 ───────────────────────────────────────────────────────
const CBChip = ({ color, bg, children }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 999, color, background: bg || (color + '1f') }}>{children}</span>
);
const CBSection = ({ title, children, defaultOpen = true }) => {
  const [open, setOpen] = useSC(defaultOpen);
  return (
    <div style={{ borderBottom: '1px solid var(--border)' }}>
      <button onClick={() => setOpen(o => !o)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '11px 14px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--fg-muted)' }}>{title}</span>
        <Icon name="chevronDown" size={13} color="var(--fg-subtle)" style={{ transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform 150ms' }} />
      </button>
      {open && <div style={{ padding: '0 14px 14px' }}>{children}</div>}
    </div>
  );
};

// ── 좌측 회의 맥락 ─────────────────────────────────────────────
const CBContext = () => (
  <div className="card" style={{ width: 250, flexShrink: 0, padding: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
    <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', fontSize: 11.5, fontWeight: 700, color: 'var(--fg-subtle)' }}>회의 맥락</div>
    <CBSection title="진행 아젠다">
      <div className="v-stack gap-1">
        {CB_AGENDA.map(a => (
          <div key={a.n} className="h-stack gap-2" style={{ padding: '7px 8px', borderRadius: 7, background: a.active ? 'var(--primary-soft)' : 'transparent' }}>
            <span style={{ width: 17, height: 17, borderRadius: '50%', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 9.5, fontWeight: 800, background: a.done ? 'var(--success)' : a.active ? 'var(--primary)' : 'var(--bg-inset)', color: a.done || a.active ? '#fff' : 'var(--fg-subtle)' }}>{a.done ? <Icon name="check" size={10} color="#fff" /> : a.n}</span>
            <span style={{ fontSize: 12, fontWeight: a.active ? 700 : 500, color: a.active ? 'var(--primary-soft-fg)' : 'var(--fg)' }}>{a.t}</span>
          </div>
        ))}
      </div>
    </CBSection>
    <CBSection title={`관련 문서 (${CB_RELATED.length})`}>
      <div className="v-stack gap-1">
        {CB_RELATED.map(d => (
          <div key={d.t} className="h-stack between" style={{ padding: '7px 8px', borderRadius: 7 }}>
            <div className="h-stack gap-2" style={{ minWidth: 0 }}><Icon name="file" size={12} color="var(--fg-subtle)" /><div style={{ minWidth: 0 }}><div className="u-truncate" style={{ fontSize: 11.5, fontWeight: 500 }}>{d.t}</div><div style={{ fontSize: 10, color: 'var(--fg-subtle)' }}>{d.v}</div></div></div>
            <Icon name="link" size={11} color="var(--fg-subtle)" />
          </div>
        ))}
      </div>
    </CBSection>
    <CBSection title={`미해결 토론 항목 (${CB_OPEN_ITEMS.length})`}>
      <div className="v-stack gap-1">
        {CB_OPEN_ITEMS.map(it => (
          <div key={it.t} className="h-stack between" style={{ padding: '6px 8px', borderRadius: 7, gap: 8 }}>
            <div className="h-stack gap-2" style={{ minWidth: 0 }}><span style={{ width: 7, height: 7, borderRadius: '50%', background: it.c, flexShrink: 0 }} /><span className="u-truncate" style={{ fontSize: 11.5 }}>{it.t}</span></div>
            <span style={{ fontSize: 10, fontWeight: 700, color: it.c, flexShrink: 0 }}>{it.p}</span>
          </div>
        ))}
      </div>
    </CBSection>
    <CBSection title="고정된 결정 사항 (2)">
      <div className="v-stack gap-2">
        {CB_PINNED.map(p => (
          <div key={p.t} style={{ padding: '9px 10px', borderRadius: 8, background: 'var(--success-soft)', border: '1px solid rgba(59,179,113,0.25)' }}>
            <div className="h-stack gap-2"><Icon name="check" size={12} color="var(--success)" /><span style={{ fontSize: 11.5, fontWeight: 600, lineHeight: 1.4 }}>{p.t}</span></div>
            <div style={{ fontSize: 10, color: 'var(--fg-subtle)', marginTop: 4, marginLeft: 18 }}>{p.by}</div>
          </div>
        ))}
      </div>
    </CBSection>
  </div>
);

// ── 함께 보는 공유 문서 ─────────────────────────────────────────
const CBDocBlock = ({ b }) => {
  if (b.type === 'h1') return <h1 style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.01em', margin: '4px 0 8px' }}>{b.text}</h1>;
  if (b.type === 'h2') return <h2 style={{ fontSize: 15, fontWeight: 700, margin: '16px 0 6px' }}>{b.text}</h2>;
  if (b.type === 'meta') return <div className="h-stack gap-2" style={{ margin: '2px 0 10px' }}><Avatar initials={b.initials} color={b.color} size={18} /><span style={{ fontSize: 11.5, color: 'var(--fg-subtle)' }}>{b.name} · {b.last}</span></div>;
  if (b.type === 'callout') return <div style={{ display: 'flex', gap: 8, padding: '10px 12px', borderRadius: 9, background: 'var(--bg-inset)', border: '1px solid var(--border)', margin: '8px 0', fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.6 }}><span>{b.icon}</span><span>{b.text}</span></div>;
  if (b.type === 'p') return <p style={{ fontSize: 13, color: 'var(--fg-muted)', lineHeight: 1.75, margin: '0 0 8px' }}>{b.text}</p>;
  if (b.type === 'bullet') return <div className="h-stack gap-2" style={{ margin: '3px 0', alignItems: 'flex-start' }}><span style={{ color: 'var(--fg-subtle)', marginTop: 2 }}>•</span><span style={{ fontSize: 13, color: 'var(--fg-muted)', lineHeight: 1.65 }}>{b.text}</span></div>;
  if (b.type === 'todo') return <div className="h-stack gap-2" style={{ margin: '4px 0', alignItems: 'flex-start' }}><span style={{ width: 14, height: 14, borderRadius: 4, border: '1.5px solid var(--border-strong)', flexShrink: 0, marginTop: 2, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: b.checked ? 'var(--success)' : 'transparent' }}>{b.checked && <Icon name="check" size={10} color="#fff" />}</span><span style={{ fontSize: 13, color: 'var(--fg)', lineHeight: 1.55 }}>{b.text}{b.candidate && <span style={{ marginLeft: 6, fontSize: 10, color: 'var(--primary-soft-fg)' }}>· 미션 후보</span>}</span></div>;
  if (b.type === 'code') return <pre className="mono" style={{ fontSize: 11.5, background: 'var(--bg-inset)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', margin: '8px 0', overflowX: 'auto', lineHeight: 1.55, color: 'var(--fg)' }}>{b.text}</pre>;
  return null;
};

const CBSharedDoc = ({ onOpenBridge, bridgeOpen = false }) => {
  const [docId, setDocId] = useSC(CB_DOCS[0].id);
  const doc = CB_DOCS.find(d => d.id === docId) || CB_DOCS[0];
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div className="h-stack between" style={{ padding: '9px 12px', borderBottom: '1px solid var(--border)', gap: 8, flexWrap: 'wrap' }}>
        <div className="h-stack gap-2" style={{ minWidth: 0 }}>
          <Icon name="file" size={15} color="var(--primary)" />
          <span style={{ fontSize: 13.5, fontWeight: 800 }}>함께 보는 문서</span>
          <span className="h-stack gap-1" style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--danger)', marginLeft: 4 }}><span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--danger)', animation: 'pulse-dot 1.6s infinite' }} />LIVE</span>
        </div>
        <div className="h-stack gap-2">
          <button onClick={onOpenBridge} className="h-stack gap-1" style={{ height: 28, padding: '0 11px', borderRadius: 7, cursor: 'pointer', fontFamily: 'inherit', fontSize: 11.5, fontWeight: 600, border: '1px solid var(--primary)', background: bridgeOpen ? 'var(--primary)' : 'var(--primary-soft)', color: bridgeOpen ? '#fff' : 'var(--primary-soft-fg)', boxShadow: bridgeOpen ? 'var(--shadow-sm)' : 'none' }}>
            <Icon name="sparkles" size={12} color={bridgeOpen ? '#fff' : 'var(--primary-soft-fg)'} />AI 커뮤니케이션
          </button>
          <span className="avatar-stack h-stack">{CB_VIEWERS.map(v => <Avatar key={v.who} initials={v.who} color={CB_TEAM[v.tk]} size={20} status="active" />)}</span>
          <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{CB_VIEWERS.length}명 함께 보는 중</span>
        </div>
      </div>
      {/* 문서 탭 */}
      <div style={{ display: 'flex', gap: 3, padding: '5px 10px 0', borderBottom: '1px solid var(--border)', overflowX: 'auto' }}>
        {CB_DOCS.map(d => {
          const on = d.id === docId;
          return (
            <button key={d.id} onClick={() => setDocId(d.id)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 10px 9px', marginBottom: -1, background: 'transparent', border: 'none', borderBottom: '2px solid ' + (on ? 'var(--primary)' : 'transparent'), color: on ? 'var(--fg)' : 'var(--fg-muted)', fontFamily: 'inherit', fontSize: 12, fontWeight: on ? 700 : 500, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 }}>
              <span>{d.emoji}</span>{d.title.split(' · ')[0]}
            </button>
          );
        })}
      </div>
      <div className="col-scroll" style={{ padding: '13px 18px 16px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {doc.blocks.map(b => <CBDocBlock key={b.id} b={b} />)}
      </div>
    </div>
  );
};

// ── AI 커뮤니케이션 보조 (도메인 언어 차이 정렬) ─────────────────
const CBBridgeSide = ({ s, align }) => (
  <div style={{ flex: 1, minWidth: 0, textAlign: align }}>
    <div className="h-stack gap-1" style={{ marginBottom: 4, justifyContent: align === 'right' ? 'flex-end' : 'flex-start' }}>
      <span style={{ fontSize: 9.5, fontWeight: 800, color: CB_TEAM[s.tk] }}>{s.ab} · {s.team}</span>
    </div>
    <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 3, color: s.danger ? 'var(--danger)' : 'var(--fg)' }}>{s.term}</div>
    <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)', lineHeight: 1.5 }}>{s.src}</div>
  </div>
);

const CB_MID = {
  ok:      { icon: 'check', color: 'var(--success)', bg: 'var(--success-soft)' },
  urgent:  { icon: 'alert-triangle', color: 'var(--danger)', bg: 'var(--danger-soft)' },
  ai:      { icon: 'sparkles', color: 'var(--primary-soft-fg)', bg: 'var(--primary-soft)' },
  pending: { icon: 'circle', color: 'var(--warn)', bg: 'var(--bg-elev-1)' },
};

const CBBridgeSection = ({ s }) => {
  const kc = CB_KIND[s.kind];
  return (
    <div style={{ borderTop: '1px solid var(--border)', padding: '16px 16px 18px' }}>
      <div className="h-stack gap-2" style={{ marginBottom: 4 }}>
        <Icon name={s.icon} size={14} color={kc} />
        <span style={{ fontSize: 14, fontWeight: 800 }}>{s.title}</span>
        <CBChip color={kc} bg={kc === 'var(--primary-soft-fg)' ? 'var(--primary-soft)' : kc + '1f'}>{s.kind}</CBChip>
      </div>
      <div style={{ fontSize: 11.5, color: 'var(--fg-subtle)', marginBottom: 12 }}>{s.sub}</div>

      <div className="v-stack gap-2" style={{ marginBottom: 14 }}>
        {s.pairs.map((p, i) => {
          const md = CB_MID[p.m.type] || CB_MID.pending;
          return (
            <div key={i} className="h-stack" style={{ gap: 0, border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', background: 'var(--bg-elev-2)' }}>
              <div style={{ flex: 1, minWidth: 0, padding: '12px 14px' }}><CBBridgeSide s={p.l} align="left" /></div>
              <div style={{ width: 124, flexShrink: 0, padding: '12px 8px', borderLeft: '1px solid var(--border)', borderRight: '1px solid var(--border)', background: 'var(--bg-inset)', textAlign: 'center' }}>
                <span style={{ width: 26, height: 26, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: md.bg, border: '1px solid ' + md.color + '55', marginBottom: 6 }}>
                  <Icon name={md.icon} size={13} color={md.color} />
                </span>
                <div style={{ fontSize: 10, fontWeight: 700, color: md.color, lineHeight: 1.4 }}>{p.m.type === 'urgent' ? '⚠ ' : ''}{p.m.label}</div>
              </div>
              <div style={{ flex: 1, minWidth: 0, padding: '12px 14px' }}><CBBridgeSide s={p.r} align="right" /></div>
            </div>
          );
        })}
      </div>

      <div style={{ borderRadius: 10, border: '1px solid var(--border)', borderLeft: `3px solid ${kc}`, background: 'var(--bg-elev-2)', padding: '12px 14px', marginBottom: 12 }}>
        <div className="h-stack gap-2" style={{ marginBottom: 8 }}><Icon name="sparkles" size={13} color={kc} /><span style={{ fontSize: 12, fontWeight: 700, color: kc }}>AI 분석</span></div>
        {s.analysis.map((a, i) => <p key={i} style={{ fontSize: 12.5, color: 'var(--fg)', lineHeight: 1.75, margin: '0 0 8px' }}>{a}</p>)}
      </div>

      {(s.actions || []).length > 0 && (
        <div className="h-stack gap-2" style={{ flexWrap: 'wrap' }}>
          {s.actions.map((a, i) => (
            <button key={a} style={{
              height: 30, padding: '0 12px', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', fontSize: 11.5, fontWeight: 600,
              border: `1px solid ${i === 0 ? kc : 'var(--border)'}`, background: i === 0 ? (kc === 'var(--primary-soft-fg)' ? 'var(--primary-soft)' : kc + '1f') : 'transparent',
              color: i === 0 ? kc : 'var(--fg-muted)',
            }}>{a}</button>
          ))}
        </div>
      )}
    </div>
  );
};

const CBBridge = ({ onClose }) => (
  <div className="card" style={{ padding: 0, overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
    <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
      <div className="h-stack between" style={{ gap: 10, flexWrap: 'wrap' }}>
        <div className="h-stack gap-2">
          <Icon name="sparkles" size={15} color="var(--primary)" />
          <span style={{ fontSize: 14, fontWeight: 800 }}>AI 커뮤니케이션 보조</span>
          <CBChip color="var(--primary-soft-fg)">AI 분석 완료</CBChip>
          <CBChip color="var(--danger)" bg="var(--danger-soft)">긴급 2건</CBChip>
        </div>
        <span className="h-stack gap-2" style={{ flexShrink: 0 }}><span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>Updated 오늘 15:04</span>{onClose && <button onClick={onClose} className="icon-btn"><Icon name="x" size={15} /></button>}</span>
      </div>
      <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 8 }}>두 팀 도메인 언어 차이 분석 및 공동 목표 조율</div>
      <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', marginTop: 3 }}>Product Team(한국어) ↔ Platform API(English) 간 용어·개념·미션 정렬 분석입니다.</div>
    </div>
    <div className="col-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderBottom: '1px solid var(--border)' }}>
        {[['담당', 'AI 에이전트', ''], ['분석 항목', '4개', '용어 · 공백 · 미션 · 번역'], ['처리 완료', '1 / 6', '5건 미처리'], ['상태', '조치 필요', '', 'var(--danger)']].map((s, i) => (
          <div key={i} style={{ padding: '12px 14px', borderRight: i < 3 ? '1px solid var(--border)' : 'none' }}>
            <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)', marginBottom: 5 }}>{s[0]}</div>
            <div style={{ fontSize: 15, fontWeight: 800, color: s[3] || 'var(--fg)' }}>{s[1]}</div>
            {s[2] && <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)', marginTop: 3 }}>{s[2]}</div>}
          </div>
        ))}
      </div>
      {CB_BRIDGE.map(s => <CBBridgeSection key={s.id} s={s} />)}
    </div>
  </div>
);

// ── 작업 분배 보드 ─────────────────────────────────────────────
const CBTaskBoard = ({ onOpenWorkspace }) => {
  const [board, setBoard] = useSC(CB_BOARD);
  const addCard = () => setBoard(b => b.map(col => col.key === 'req' ? { ...col, count: col.count + 1, cards: [{ t: '새 번역 요청', team: 'Product Team', tk: 'product', date: '신규', p: '중간' }, ...col.cards] } : col));
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div className="h-stack between" style={{ padding: '11px 14px', borderBottom: '1px solid var(--border)', flexWrap: 'wrap', gap: 8 }}>
        <div className="h-stack gap-2"><Icon name="grid" size={15} color="var(--fg-muted)" /><span style={{ fontSize: 14, fontWeight: 800 }}>작업 분배 보드 (크로스 팀)</span></div>
        <div className="h-stack gap-2">
          <div className="h-stack gap-2" style={{ height: 28, padding: '0 9px', borderRadius: 7, background: 'var(--bg-inset)', border: '1px solid var(--border)' }}><Icon name="search" size={12} color="var(--fg-subtle)" /><input placeholder="작업 검색..." style={{ background: 'transparent', border: 'none', outline: 'none', fontSize: 11.5, color: 'var(--fg)', fontFamily: 'inherit', width: 110 }} /></div>
          <Button size="sm" icon="plus" onClick={addCard}>작업 추가</Button>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 12, padding: 14 }}>
        {board.map(col => (
          <div key={col.key}>
            <div className="h-stack between" style={{ marginBottom: 10, paddingBottom: 7, borderBottom: '2px solid var(--border)' }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>{col.title}</span>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--fg-subtle)', background: 'var(--bg-inset)', borderRadius: 999, padding: '1px 7px' }}>{col.count}</span>
            </div>
            <div className="v-stack gap-2">
              {col.cards.map((c, i) => (
                <div key={i} onClick={() => onOpenWorkspace?.()} style={{ padding: '10px 11px', borderRadius: 9, border: '1px solid var(--border)', background: 'var(--bg-elev-2)', cursor: 'pointer', borderLeft: `3px solid ${CB_TEAM[c.tk]}`, opacity: c.done ? 0.72 : 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.4, marginBottom: 7 }}>{c.t}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)', marginBottom: 8 }}>{c.team}</div>
                  <div className="h-stack between">
                    <span className="h-stack gap-1" style={{ fontSize: 10, color: 'var(--fg-subtle)' }}><Icon name="clock" size={10} />{c.date}</span>
                    {c.done ? <CBChip color="var(--success)" bg="var(--success-soft)"><Icon name="check" size={9} color="var(--success)" />완료</CBChip>
                      : <span className="h-stack gap-2">{c.who && c.who.map(w => <Avatar key={w} initials={w} color={CB_TEAM[c.tk]} size={15} />)}<CBChip color={CB_SEV[c.p]}>{c.p}</CBChip></span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ── 회의실 AI 비서 (우측 하단) ─────────────────────────────────
const CB_AI_PROMPTS = ['용어 충돌 요약', '이 문서로 작업 분배 제안', '결정 사항 정리', '영문 회의록 작성'];
const cbAiReply = (q) => {
  if (/분배|작업/.test(q)) return '함께 보는 문서를 기준으로 작업 분배를 제안합니다 — ① Platform: partial refund 엔드포인트 명세, ② Backend: idempotency_key TTL 정책, ③ Product: 용어집 pmt-layer 등록. 보드 "번역 요청"에 초안 카드를 추가할까요?';
  if (/용어|충돌|번역/.test(q)) return '현재 회의에서 용어 충돌 2건이 확인됩니다. "결제 모듈↔Payment Module"은 pmt-layer로 수렴(해결), "멱등성 처리↔Idempotency key"는 TTL 정책 합의가 필요합니다.';
  if (/결정|정리|회의록/.test(q)) return '오늘 확정된 결정 2건: ① 인증 방식 OAuth 2.0(Platform 승인), ② idempotency_key 필드명(Backend 승인). 미결 1건: 부분 환불 구현 범위.';
  return '회의실 맥락을 반영해 답변합니다. 공유 문서·용어 분석·작업 보드를 근거로 필요한 작업을 제안하거나 정리할 수 있어요.';
};

const CBAssistant = () => {
  const [open, setOpen] = useSC(false);
  const [msgs, setMsgs] = useSC([{ role: 'ai', body: '회의실 AI 비서입니다. 진행 중인 협업 맥락을 바탕으로 요약·번역·작업 분배를 도와드려요.' }]);
  const [draft, setDraft] = useSC('');
  const scRef = useRC(null);
  useEC(() => { if (scRef.current) scRef.current.scrollTop = scRef.current.scrollHeight; }, [msgs, open]);
  const ask = (q) => {
    const text = (q || draft).trim(); if (!text) return;
    setMsgs(m => [...m, { role: 'me', body: text }]);
    setDraft('');
    setTimeout(() => setMsgs(m => [...m, { role: 'ai', body: cbAiReply(text) }]), 500);
  };
  return (
    <div style={{ position: 'fixed', right: 24, bottom: 24, zIndex: 120 }}>
      {open && (
        <div className="fade-in" style={{ width: 340, height: 440, marginBottom: 12, background: 'var(--bg-elev-1)', border: '1px solid var(--border)', borderRadius: 14, boxShadow: 'var(--shadow-lg)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="h-stack between" style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', background: 'linear-gradient(90deg, var(--primary-soft), transparent)' }}>
            <div className="h-stack gap-2"><Icon name="sparkles" size={15} color="var(--primary)" /><span style={{ fontSize: 13, fontWeight: 800 }}>회의실 AI 비서</span></div>
            <button className="icon-btn" onClick={() => setOpen(false)}><Icon name="x" size={14} /></button>
          </div>
          <div ref={scRef} className="col-scroll" style={{ flex: 1, overflowY: 'auto', padding: 14 }}>
            {msgs.map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: m.role === 'me' ? 'flex-end' : 'flex-start', marginBottom: 10 }}>
                <div style={{ maxWidth: '85%', padding: '9px 12px', borderRadius: 12, fontSize: 12.5, lineHeight: 1.6, background: m.role === 'me' ? 'var(--primary)' : 'var(--bg-elev-2)', color: m.role === 'me' ? '#fff' : 'var(--fg)', border: m.role === 'me' ? 'none' : '1px solid var(--border)' }}>{m.body}</div>
              </div>
            ))}
          </div>
          <div style={{ padding: 10, borderTop: '1px solid var(--border)' }}>
            <div className="h-stack gap-1" style={{ flexWrap: 'wrap', marginBottom: 8 }}>
              {CB_AI_PROMPTS.map(p => <button key={p} onClick={() => ask(p)} style={{ height: 24, padding: '0 9px', borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit', fontSize: 10.5, border: '1px solid var(--border)', background: 'transparent', color: 'var(--fg-muted)' }}>{p}</button>)}
            </div>
            <div className="h-stack gap-2">
              <input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') ask(); }} placeholder="회의 맥락으로 AI에게 요청..." className="input" style={{ height: 34, fontSize: 12.5, flex: 1 }} />
              <button onClick={() => ask()} className="icon-btn" style={{ width: 34, height: 34, background: 'var(--primary)', color: '#fff' }}><Icon name="send" size={14} color="#fff" /></button>
            </div>
          </div>
        </div>
      )}
      <button onClick={() => setOpen(o => !o)} style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, height: 46, padding: '0 18px', borderRadius: 999, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 700, color: '#fff', background: 'var(--primary)', boxShadow: 'var(--shadow-md)' }}>
        <Icon name="sparkles" size={16} color="#fff" />{open ? '비서 닫기' : 'AI 비서'}
      </button>
    </div>
  );
};

// ── 실시간 채팅 + 미션 작성 (Step 1) ─────────────────────────
const CB_CHAT_SEED = [
  { who: '유승현', ab: 'YS', tk: 'product', time: '11:24', lang: '한국어', body: 'PRD §3 에러 케이스를 함께 정리하면서 미션으로 뽑아봅시다.' },
  { who: '박성호', ab: 'PS', tk: 'platform', time: '11:25', lang: 'English', body: 'E004~E006 implementation is blocked. Share PRD §3 draft and we start right away.' },
  { who: '김도현', ab: 'KD', tk: 'backend', time: '11:26', lang: '한국어', body: 'idempotency_key TTL 정책도 이번 회의에서 확정하면 좋겠습니다.' },
];

const CBChat = ({ onAddMission }) => {
  const [msgs, setMsgs] = useSC(CB_CHAT_SEED);
  const [draft, setDraft] = useSC('');
  const scRef = useRC(null);
  useEC(() => { if (scRef.current) scRef.current.scrollTop = scRef.current.scrollHeight; }, [msgs]);
  const send = () => { if (!draft.trim()) return; setMsgs(m => [...m, { who: '나', ab: 'ME', tk: 'product', time: '지금', lang: '한국어', body: draft.trim() }]); setDraft(''); };
  const toMission = () => { if (!draft.trim()) return; onAddMission(draft.trim()); setMsgs(m => [...m, { who: '나', ab: 'ME', tk: 'product', time: '지금', lang: '한국어', body: draft.trim(), mission: true }]); setDraft(''); };
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div className="h-stack between" style={{ padding: '9px 12px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <div className="h-stack gap-2"><Icon name="users" size={15} color="var(--primary)" /><span style={{ fontSize: 13.5, fontWeight: 800 }}>실시간 토론</span></div>
        <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>문서를 보며 미션을 함께 작성하세요</span>
      </div>
      <div ref={scRef} className="col-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '11px 12px' }}>
        {msgs.map((m, i) => (
          <div key={i} style={{ marginBottom: 11 }}>
            <div className="h-stack gap-2" style={{ marginBottom: 4 }}>
              <Avatar initials={m.ab} color={CB_TEAM[m.tk]} size={22} />
              <span style={{ fontSize: 12, fontWeight: 700 }}>{m.who}</span>
              <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{m.time}</span>
              <CBChip color={m.lang === 'English' ? 'var(--info)' : 'var(--primary-soft-fg)'}>{m.lang}</CBChip>
            </div>
            <div style={{ marginLeft: 30 }}>
              {m.mission && <div style={{ marginBottom: 5 }}><CBChip color="var(--success)" bg="var(--success-soft)"><Icon name="check" size={10} color="var(--success)" />미션 생성됨</CBChip></div>}
              <div style={{ fontSize: 12.5, color: 'var(--fg)', lineHeight: 1.55 }}>{m.body}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ padding: 9, borderTop: '1px solid var(--border)', flexShrink: 0 }}>
        <div className="h-stack gap-2">
          <input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') send(); }} placeholder="메시지 입력..." className="input" style={{ height: 34, fontSize: 12.5, flex: 1 }} />
          <button onClick={toMission} title="이 내용으로 미션 생성" disabled={!draft.trim()} style={{ height: 34, padding: '0 10px', borderRadius: 8, cursor: draft.trim() ? 'pointer' : 'default', fontFamily: 'inherit', fontSize: 11.5, fontWeight: 600, border: '1px solid var(--primary)', background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', opacity: draft.trim() ? 1 : 0.5, flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="plus" size={12} color="var(--primary-soft-fg)" />미션</button>
          <button onClick={send} className="icon-btn" style={{ width: 34, height: 34, background: 'var(--primary)', color: '#fff', flexShrink: 0 }}><Icon name="send" size={14} color="#fff" /></button>
        </div>
      </div>
    </div>
  );
};

// ── 작업 분배 칸반 (팀별) ─────────────────────────────────────
const CB_KANBAN_COLS = [
  { key: null, name: '미배정', tk: null },
  { key: 'product', name: 'Product Team', tk: 'product' },
  { key: 'platform', name: 'Platform API', tk: 'platform' },
  { key: 'backend', name: 'Backend Team', tk: 'backend' },
  { key: 'qa', name: 'QA Team', tk: 'qa' },
];
const CB_ASSIGN = [['product', 'PT'], ['platform', 'PA'], ['backend', 'BE'], ['qa', 'QA']];

const CBMissionKanban = ({ missions, setMissions, onOpenWorkspace, onEdit }) => {
  const assign = (id, tk) => setMissions(ms => ms.map(m => m.id === id ? { ...m, team: tk } : m));
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div className="h-stack between" style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', flexWrap: 'wrap', gap: 8, flexShrink: 0 }}>
        <div className="h-stack gap-2"><Icon name="grid" size={15} color="var(--fg-muted)" /><span style={{ fontSize: 14, fontWeight: 800 }}>작업 분배 보드 (팀별)</span><span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>회의에서 생성된 미션을 각 팀에 분배합니다</span></div>
        <span style={{ fontSize: 11.5, color: 'var(--fg-subtle)' }}>총 {missions.length}개 · 미배정 {missions.filter(m => !m.team).length}개</span>
      </div>
      <div className="col-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0,1fr))', gap: 12, padding: 14 }}>
        {CB_KANBAN_COLS.map(col => {
          const cards = missions.filter(m => m.team === col.key);
          return (
            <div key={col.name}>
              <div className="h-stack between" style={{ marginBottom: 10, paddingBottom: 7, borderBottom: '2px solid ' + (col.tk ? CB_TEAM[col.tk] : 'var(--border)') }}>
                <span className="h-stack gap-2" style={{ fontSize: 11.5, fontWeight: 700, minWidth: 0 }}>{col.tk && <span style={{ width: 8, height: 8, borderRadius: '50%', background: CB_TEAM[col.tk], flexShrink: 0 }} />}<span className="u-truncate">{col.name}</span></span>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--fg-subtle)', background: 'var(--bg-inset)', borderRadius: 999, padding: '1px 7px', flexShrink: 0 }}>{cards.length}</span>
              </div>
              <div className="v-stack gap-2" style={{ minHeight: 40 }}>
                {cards.map(m => (
                  <div key={m.id} style={{ padding: '10px 11px', borderRadius: 9, border: '1px solid var(--border)', background: 'var(--bg-elev-2)', borderLeft: '3px solid ' + (m.team ? CB_TEAM[m.team] : 'var(--border-strong)') }}>
                    <div onClick={() => onEdit?.(m)} style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.4, marginBottom: 6, cursor: 'pointer' }}>{m.title}</div>
                    <div className="h-stack between" style={{ marginBottom: 8 }}>
                      <CBChip color={CB_SEV[m.p]}>{m.p}</CBChip>
                      {m.from && <span style={{ fontSize: 9.5, color: 'var(--fg-subtle)' }}>{m.from}</span>}
                    </div>
                    <div className="h-stack gap-1">
                      <span style={{ fontSize: 9.5, color: 'var(--fg-subtle)', marginRight: 2 }}>분배</span>
                      {CB_ASSIGN.map(pair => {
                        const tk = pair[0]; const ab = pair[1]; const on = m.team === tk;
                        return <button key={tk} onClick={() => assign(m.id, on ? null : tk)} title={tk} style={{ width: 22, height: 18, borderRadius: 5, cursor: 'pointer', fontFamily: 'inherit', fontSize: 8.5, fontWeight: 800, border: '1px solid ' + (on ? CB_TEAM[tk] : 'var(--border)'), background: on ? CB_TEAM[tk] : 'transparent', color: on ? '#fff' : 'var(--fg-subtle)' }}>{ab}</button>;
                      })}
                      <button onClick={() => onEdit?.(m)} title="미션 수정" style={{ marginLeft: 'auto', width: 22, height: 18, borderRadius: 5, cursor: 'pointer', border: '1px solid var(--border)', background: 'transparent', color: 'var(--fg-subtle)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="settings" size={10} /></button>
                    </div>
                  </div>
                ))}
                {cards.length === 0 && <div style={{ padding: '12px 8px', borderRadius: 8, border: '1px dashed var(--border)', fontSize: 10.5, color: 'var(--fg-subtle)', textAlign: 'center' }}>{col.key ? '분배된 미션 없음' : '모두 분배됨'}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ── 미션 풀 + 미션 수정 모달 ───────────────────────────────────
const CB_TEAM_OPTS = [
  { k: null, n: '미배정', tk: null },
  { k: 'product', n: 'Product Team', tk: 'product' },
  { k: 'platform', n: 'Platform API', tk: 'platform' },
  { k: 'backend', n: 'Backend Team', tk: 'backend' },
  { k: 'qa', n: 'QA Team', tk: 'qa' },
];

const CB_TEAM_TO_OWNER = {
  product: 'js',
  platform: 'ps',
  backend: 'ps',
  qa: 'yc',
};
const CB_TEAM_TO_AGENT = {
  product: 'spec',
  platform: 'code',
  backend: 'code',
  qa: 'qa',
};
const CB_PRIORITY_TO_DASH = { '높음': 'high', '중간': 'normal', '낮음': 'low' };
const CB_CATEGORY_BY_AGENT = { spec: '기획', code: '개발', qa: 'QA', design: '디자인', doc: '문서화', report: '데이터' };

const cbMissionToDashboardMission = (m) => {
  const teamOpt = CB_TEAM_OPTS.find(o => o.k === m.team);
  const agent = m.agent || CB_TEAM_TO_AGENT[m.team] || 'spec';
  const category = CB_CATEGORY_BY_AGENT[agent] || '기획';
  const sourceTitle = '실시간 협업 회의록 · Payment API 사양 정렬';
  const description = m.desc || [
    m.from ? `회의 중 '${m.from}' 항목에서 생성된 미션입니다.` : '회의 중 생성된 미션입니다.',
    teamOpt?.n ? `담당 팀: ${teamOpt.n}` : '담당 팀이 아직 정해지지 않았습니다.',
  ].join('\n');

  return {
    id: m.id,
    title: m.title || '새 협업 미션',
    description,
    status: m.team ? 'progress' : 'wait',
    initStatus: 'discuss',
    owner: CB_TEAM_TO_OWNER[m.team] || 'ys',
    due: m.due || '2026-06-05',
    dueLabel: m.due || '6월 5일',
    agents: [agent, agent === 'qa' ? 'spec' : 'doc'].filter((v, i, arr) => arr.indexOf(v) === i),
    priority: CB_PRIORITY_TO_DASH[m.p] || 'normal',
    checklist: [],
    teamName: teamOpt?.n || '미배정',
    srcDocEmoji: '💬',
    srcDocTitle: sourceTitle,
    srcContext: [
      { type: 'h2', text: '회의에서 생성된 미션' },
      { type: 'todo', text: m.title || '새 협업 미션' },
      { type: 'callout', icon: '💬', text: description }
    ],
    templateGoals: [
      {
        goal: m.title || '새 협업 미션',
        category,
        description: `${description}\n\n회의 맥락을 바탕으로 완료 기준, 담당자, 리뷰어, AI 에이전트 지시를 확정합니다.`
      },
      {
        goal: '공유 문서와 작업 분배 보드에 반영',
        category: '문서화',
        description: '결정된 담당 팀, 마감일, 산출물을 Mission Pool과 작업 분배 보드에서 같은 기준으로 확인할 수 있게 정리합니다.'
      }
    ],
    suggestedObjectives: [
      { goal: '팀 간 의존성과 블로킹 조건 명시', category: '기획', description: '회의에서 나온 언어/개념 차이를 실제 작업 조건으로 번역합니다.' },
      { goal: '완료 후 공유할 산출물 정의', category: '문서화', description: 'Workspace에서 다시보기 가능한 보고서 구조를 준비합니다.' }
    ]
  };
};

const CBMissionPool = ({ missions, onEdit, onNew }) => (
  <div className="card" style={{ padding: 0, overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
    <div className="h-stack between" style={{ padding: '9px 12px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
      <div className="h-stack gap-2"><Icon name="sparkles" size={14} color="var(--primary)" /><span style={{ fontSize: 13, fontWeight: 800 }}>미션 풀</span><span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{missions.length}개 · 대시보드 모달로 편집</span></div>
      <Button size="sm" icon="plus" onClick={onNew}>미션 생성</Button>
    </div>
    <div className="col-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 8 }}>
      {missions.length === 0 && <div style={{ padding: '18px 10px', textAlign: 'center', fontSize: 12, color: 'var(--fg-subtle)', lineHeight: 1.6 }}>등록된 미션이 없어요.<br/>‘미션’ 버튼이나 채팅에서 미션을 만들어보세요.</div>}
      <div className="v-stack gap-2">
        {missions.map(m => {
          const opt = CB_TEAM_OPTS.find(o => o.k === m.team);
          return (
            <button key={m.id} onClick={() => onEdit(m)} style={{ display: 'block', width: '100%', textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer', padding: '9px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-elev-2)', borderLeft: '3px solid ' + (m.team ? CB_TEAM[m.team] : 'var(--border-strong)'), transition: 'border-color 120ms' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border-strong)'; e.currentTarget.style.borderLeftColor = m.team ? CB_TEAM[m.team] : 'var(--border-strong)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.borderLeftColor = m.team ? CB_TEAM[m.team] : 'var(--border-strong)'; }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.4, marginBottom: 7 }}>{m.title}</div>
              <div className="h-stack gap-2" style={{ flexWrap: 'wrap' }}>
                <CBChip color={CB_SEV[m.p]}>{m.p}</CBChip>
                <CBChip color={m.team ? CB_TEAM[m.team] : 'var(--fg-subtle)'} bg={m.team ? CB_TEAM[m.team] + '1f' : 'var(--bg-inset)'}>{opt ? opt.n : '미배정'}</CBChip>
                {m.from && <span style={{ fontSize: 9.5, color: 'var(--fg-subtle)', alignSelf: 'center' }}>{m.from}</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  </div>
);

// ── 작업 진행 검토 (A안: Document Report + zoom + modes + AI 코멘트 + 작업분배) ──
const CBReview = ({ missions, onOpenWorkspace, onEdit }) => {
  const [mode, setMode] = useSC('read');
  const [zoom, setZoom] = useSC(100);
  const [aiExpanded, setAiExpanded] = useSC({});
  const [commentDraft, setCommentDraft] = useSC('');
  const [commentTarget, setCommentTarget] = useSC(null);
  const [comments, setComments] = useSC([]);

  const REPORT_DATA = [
    {
      n: 1, title: 'PRD §3 에러 케이스 4~6 보강 범위', result: 'agreed',
      summary: '에러 케이스 4~6의 사용자 영향도와 예외 조건을 명세하기로 합의. 토스 SDK 에러 코드를 기준으로 정리.',
      decision: '에러 케이스 4~6은 PAY_DECLINED · PAY_TIMEOUT · PAY_DUPLICATE로 분류하고, 각 케이스에 사용자 메시지와 재시도 가능 여부를 명시한다.',
      aiComment: 'retryable 플래그를 각 케이스에 명시하면 webhook 처리 로직과 일관성이 생깁니다. HTTP 상태 코드와 토스 에러 코드의 매핑 테이블을 Spec에 추가하면 QA 시나리오와 일대일 대응이 가능합니다.',
      discussions: [
        { team: 'product',  msg: 'PAY_TIMEOUT은 네트워크 지연과 PG 응답 지연 두 가지를 분리해야 합니다.' },
        { team: 'platform', msg: 'HTTP 상태 코드와 토스 에러 코드의 매핑 테이블을 추가하면 QA 기준과 연결하기 쉬워집니다.' },
        { team: 'backend',  msg: 'retryable 플래그를 각 케이스에 명시해야 webhook 처리 로직과 일관성이 생깁니다.' },
      ],
      tasks: [
        { id: 't1', title: 'PAY_DECLINED · TIMEOUT · DUPLICATE 명세 작성', team: 'product',  status: '시작 전', due: '06.06' },
        { id: 't2', title: 'SDK 에러 코드 매핑 테이블 초안', team: 'platform', status: '시작 전', due: '06.06' },
      ],
    },
    {
      n: 2, title: 'E004~E006 API 스키마 네이밍', result: 'agreed',
      summary: 'camelCase 통일 및 errorCode 필드명 표준화. retryable 필드 추가 확정.',
      decision: 'API 응답 필드는 errorCode(string) · retryable(boolean) · userMessage(string)으로 표준화한다.',
      aiComment: 'snake_case 혼용 제거와 camelCase 통일은 이번이 가장 적합한 시점입니다. errorCode 필드 표준화 후 기존 클라이언트 코드의 영향 범위를 Platform이 확인해주면 좋겠습니다.',
      discussions: [
        { team: 'platform', msg: 'snake_case 혼용 문제를 이 기회에 정리하자는 의견을 냈습니다.' },
        { team: 'backend',  msg: 'retryable 필드가 없으면 클라이언트가 자체 판단해야 해서 위험합니다.' },
      ],
      tasks: [
        { id: 't3', title: 'API Spec v2.2 에러 스키마 업데이트', team: 'platform', status: '진행 중', due: '06.05' },
      ],
    },
    {
      n: 3, title: 'QA 시나리오 공동 작성 범위', result: 'deferred',
      summary: 'Spec §3 완료 후 QA 시나리오 작성 시작. 범위는 결제 실패 · 중복 · timeout 3종으로 합의.',
      decision: null,
      aiComment: 'Spec §3 PR 머지를 트리거로 QA 시나리오 작업을 자동 시작하는 미션을 생성해두면 지연 없이 연계됩니다.',
      discussions: [
        { team: 'qa',      msg: 'Spec §3 확정 전에 QA 케이스를 잡으면 수정 공수가 크다며 이후로 미루자고 제안했습니다.' },
        { team: 'product', msg: '§3 PR 머지 이후 즉시 QA 시나리오 작업을 시작하기로 결정했습니다.' },
      ],
      tasks: [
        { id: 't4', title: '결제 실패 · 중복 · timeout QA 시나리오 작성', team: 'qa', status: '블록됨', due: 'Spec §3 완료 후' },
      ],
    },
  ];

  const RESULT_CFG = { agreed: { label: '합의 완료', color: 'var(--success)' }, deferred: { label: '다음 회의로', color: 'var(--warn)' }, pending: { label: '추가 논의', color: 'var(--fg-muted)' } };
  const TASK_COL   = { '시작 전': 'var(--fg-subtle)', '진행 중': 'var(--info)', '블록됨': 'var(--warn)', '완료': 'var(--success)' };
  const allTasks   = REPORT_DATA.flatMap(a => a.tasks.map(t => ({ ...t, agendaN: a.n })));

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Toolbar */}
      <div className="h-stack between" style={{ padding: '8px 16px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elev-2)', flexShrink: 0, gap: 12 }}>
        <div className="h-stack gap-2">
          <Icon name="file" size={14} color="var(--primary)"/>
          <span style={{ fontSize: 13, fontWeight: 800 }}>회의 보고서</span>
          <span style={{ fontSize: 11.5, color: 'var(--fg-subtle)' }}>{CB_ROOM_SETUP.title}</span>
        </div>
        <div className="h-stack gap-3">
          {/* Zoom */}
          <div className="h-stack gap-1">
            <button onClick={() => setZoom(z => Math.max(70, z - 10))} style={{ width: 22, height: 22, borderRadius: 5, border: '1px solid var(--border)', background: 'transparent', color: 'var(--fg-muted)', cursor: 'pointer', fontSize: 14, fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>−</button>
            <span style={{ fontSize: 11.5, color: 'var(--fg-muted)', minWidth: 34, textAlign: 'center', fontWeight: 600 }}>{zoom}%</span>
            <button onClick={() => setZoom(z => Math.min(150, z + 10))} style={{ width: 22, height: 22, borderRadius: 5, border: '1px solid var(--border)', background: 'transparent', color: 'var(--fg-muted)', cursor: 'pointer', fontSize: 14, fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
          </div>
          {/* Mode */}
          <div className="h-stack gap-1" style={{ background: 'var(--bg-inset)', borderRadius: 7, padding: 3 }}>
            {[['read','읽기'],['comment','코멘트'],['edit','수정']].map(([m, label]) => (
              <button key={m} onClick={() => setMode(m)} style={{
                height: 22, padding: '0 9px', borderRadius: 5, border: 'none', cursor: 'pointer',
                background: mode === m ? 'var(--bg-elev-1)' : 'transparent',
                color: mode === m ? 'var(--fg)' : 'var(--fg-muted)',
                fontFamily: 'inherit', fontSize: 11.5, fontWeight: mode === m ? 700 : 500,
              }}>{label}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Report */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
        <div style={{ maxWidth: 740, margin: '0 auto', transformOrigin: 'top center', transform: `scale(${zoom / 100})` }}>
          {/* Header */}
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>{CB_ROOM_SETUP.title} · 회의 보고서</h2>
            <div className="h-stack gap-3" style={{ flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>{CB_ROOM_SETUP.time}</span>
              {CB_ROOM_SETUP.teams.map(t => (
                <span key={t.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 700, color: CB_TEAM[t.id], background: `${CB_TEAM[t.id]}18`, padding: '1px 7px', borderRadius: 999 }}>
                  <span style={{ width: 5, height: 5, borderRadius: 999, background: CB_TEAM[t.id] }}/>{t.short}
                </span>
              ))}
            </div>
          </div>

          {/* Sections */}
          {REPORT_DATA.map((agenda) => {
            const rc = RESULT_CFG[agenda.result];
            const expanded = aiExpanded[agenda.n];
            const myComments = comments.filter(cc => cc.agendaN === agenda.n);
            return (
              <div key={agenda.n} style={{ marginBottom: 28, paddingBottom: 24, borderBottom: '1px solid var(--border)' }}>
                <div className="h-stack between" style={{ marginBottom: 12, gap: 10 }}>
                  <div className="h-stack gap-3" style={{ minWidth: 0 }}>
                    <span style={{ width: 22, height: 22, borderRadius: 999, background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10.5, fontWeight: 800, flexShrink: 0 }}>{agenda.n}</span>
                    <span style={{ fontSize: 14, fontWeight: 800 }}>{agenda.title}</span>
                  </div>
                  <div className="h-stack gap-2" style={{ flexShrink: 0 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: rc.color }}>{rc.label}</span>
                    {mode !== 'read' && (
                      <button onClick={() => setCommentTarget(commentTarget === agenda.n ? null : agenda.n)} style={{ height: 22, padding: '0 8px', borderRadius: 5, border: '1px solid var(--border)', background: 'transparent', color: 'var(--fg-subtle)', fontFamily: 'inherit', fontSize: 11, cursor: 'pointer' }}>+ 코멘트</button>
                    )}
                  </div>
                </div>

                {/* Summary */}
                <div style={{ fontSize: 13, color: 'var(--fg-muted)', lineHeight: 1.7, marginBottom: 12, padding: '9px 12px', background: 'var(--bg-elev-2)', borderRadius: 8, border: '1px solid var(--border)' }}>{agenda.summary}</div>

                {/* Decision */}
                {agenda.decision && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--fg-subtle)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 6 }}>결정 사항</div>
                    <div contentEditable={mode === 'edit'} suppressContentEditableWarning
                      style={{ fontSize: 13, lineHeight: 1.7, padding: '9px 13px', borderRadius: 8, background: 'var(--primary-soft)', borderLeft: '3px solid var(--primary)', color: 'var(--primary-soft-fg)', outline: 'none', cursor: mode === 'edit' ? 'text' : 'default' }}>
                      {agenda.decision}
                    </div>
                  </div>
                )}

                {/* Discussions */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--fg-subtle)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 7 }}>논의 내용</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {agenda.discussions.map((d, j) => (
                      <div key={j} style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                        <span style={{ width: 7, height: 7, borderRadius: 999, background: CB_TEAM[d.team], flexShrink: 0, marginTop: 5 }}/>
                        <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.65, flex: 1 }}>
                          <span style={{ fontWeight: 700, color: CB_TEAM[d.team], marginRight: 5 }}>{d.team}</span>{d.msg}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI comment */}
                <div style={{ marginBottom: 12, borderRadius: 8, border: '1px solid var(--primary)', background: 'var(--primary-soft)', overflow: 'hidden' }}>
                  <button onClick={() => setAiExpanded(p => ({ ...p, [agenda.n]: !p[agenda.n] }))}
                    style={{ width: '100%', display: 'flex', gap: 8, alignItems: 'center', padding: '7px 11px', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
                    <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--primary-soft-fg)', opacity: 0.75, flexShrink: 0, letterSpacing: '0.06em' }}>AI</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary-soft-fg)', flex: 1 }}>AI 코멘트</span>
                    <span style={{ fontSize: 10, color: 'var(--primary-soft-fg)', opacity: 0.65 }}>{expanded ? '접기' : '펼치기'}</span>
                  </button>
                  {expanded && <div style={{ padding: '0 11px 9px', fontSize: 12.5, color: 'var(--primary-soft-fg)', lineHeight: 1.65, opacity: 0.85 }}>{agenda.aiComment}</div>}
                </div>

                {/* Tasks */}
                {agenda.tasks.length > 0 && (
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--fg-subtle)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 7 }}>작업 분배</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {agenda.tasks.map(task => (
                        <div key={task.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '7px 11px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-elev-2)' }}>
                          <span style={{ width: 7, height: 7, borderRadius: 999, background: TASK_COL[task.status], flexShrink: 0 }}/>
                          <span style={{ flex: 1, fontSize: 12.5 }}>{task.title}</span>
                          <span style={{ fontSize: 11, color: CB_TEAM[task.team], fontWeight: 700, background: `${CB_TEAM[task.team]}18`, padding: '1px 6px', borderRadius: 4 }}>{task.team}</span>
                          <span style={{ fontSize: 11, color: TASK_COL[task.status], fontWeight: 600 }}>{task.status}</span>
                          <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{task.due}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Comment input */}
                {mode !== 'read' && commentTarget === agenda.n && (
                  <div style={{ marginTop: 8, padding: '9px 11px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-inset)' }}>
                    <input autoFocus value={commentDraft} onChange={e => setCommentDraft(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && commentDraft.trim()) {
                          setComments(p => [...p, { id: Date.now(), agendaN: agenda.n, text: commentDraft, time: '방금' }]);
                          setCommentDraft('');
                          setCommentTarget(null);
                        }
                        if (e.key === 'Escape') setCommentTarget(null);
                      }}
                      placeholder="코멘트 작성 후 Enter"
                      style={{ width: '100%', height: 28, padding: '0 9px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-elev-1)', color: 'var(--fg)', fontFamily: 'inherit', fontSize: 12.5, outline: 'none' }}
                    />
                  </div>
                )}
                {myComments.map(cc => (
                  <div key={cc.id} style={{ marginTop: 5, padding: '7px 10px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-inset)', display: 'flex', gap: 8 }}>
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: CB_TEAM.product }}>나</span>
                    <span style={{ fontSize: 12, color: 'var(--fg-muted)', flex: 1 }}>{cc.text}</span>
                    <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{cc.time}</span>
                  </div>
                ))}
              </div>
            );
          })}

          {/* Work distribution summary */}
          <div style={{ padding: '14px 18px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-elev-1)' }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>팀별 작업 분배</div>
            {Object.entries(CB_TEAM).map(([teamId, color]) => {
              const tasks = allTasks.filter(t => t.team === teamId);
              if (tasks.length === 0) return null;
              return (
                <div key={teamId} style={{ marginBottom: 10 }}>
                  <div className="h-stack gap-2" style={{ marginBottom: 6 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 999, background: color, flexShrink: 0 }}/>
                    <span style={{ fontSize: 12.5, fontWeight: 700 }}>{CB_ROOM_SETUP.teams.find(t=>t.id===teamId)?.name || teamId}</span>
                    <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{tasks.length}개 작업</span>
                  </div>
                  {tasks.map(t => (
                    <div key={t.id} style={{ display: 'flex', gap: 8, padding: '5px 8px', borderRadius: 6, background: 'var(--bg-elev-2)', marginBottom: 4, alignItems: 'center' }}>
                      <span style={{ width: 6, height: 6, borderRadius: 999, background: TASK_COL[t.status], flexShrink: 0 }}/>
                      <span style={{ fontSize: 12, flex: 1 }}>{t.title}</span>
                      <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>#{t.agendaN} · {t.due}</span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// ── 주요 아젠다 토글 패널 (C안: Agenda-First + 호스트 아젠다 관리 + DOCS 첨부) ──
const CBAgendaPanel = ({ step, isHost = true }) => {
  const [activeN, setActiveN] = useSC(Math.min(step || 1, CB_ROOM_SETUP.agendas.length));
  const getAgendaDocs = (n) => CB_MEETING_DOCS_INIT.filter(d => Number(d.agenda) === n);
  const advance = () => setActiveN(n => Math.min(n + 1, CB_ROOM_SETUP.agendas.length));
  const goBack  = () => setActiveN(n => Math.max(n - 1, 1));

  return (
    <div className="card fade-in" style={{ padding: 0, flexShrink: 0, overflow: 'hidden' }}>
      {/* Compact header */}
      <div style={{ padding: '9px 15px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elev-2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <span style={{ fontSize: 13, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{CB_ROOM_SETUP.title}</span>
          <CBChip color="var(--primary-soft-fg)" bg="var(--primary-soft)">{CB_ROOM_SETUP.time}</CBChip>
        </div>
        <div style={{ display: 'flex', gap: 3, flexShrink: 0 }}>
          {CB_ROOM_SETUP.teams.map(team => (
            <span key={team.id} title={team.name} style={{ height: 20, padding: '0 7px', borderRadius: 999, display: 'inline-flex', alignItems: 'center', gap: 4, background: `${CB_TEAM[team.id]}1f`, fontSize: 10.5, fontWeight: 700, color: 'var(--fg)' }}>
              <span style={{ width: 5, height: 5, borderRadius: 999, background: CB_TEAM[team.id] }}/>{team.short}
            </span>
          ))}
        </div>
      </div>

      {/* Agenda list */}
      {CB_ROOM_SETUP.agendas.map((a, i) => {
        const isActive = i + 1 === activeN;
        const isDone   = i + 1 < activeN;
        const isPend   = i + 1 > activeN;
        const agDocs   = getAgendaDocs(a.n);
        return (
          <div key={a.t} style={{
            borderBottom: i < CB_ROOM_SETUP.agendas.length - 1 ? '1px solid var(--border)' : 'none',
            padding: isActive ? '12px 15px' : '8px 15px',
            background: isActive ? 'var(--primary-soft)' : 'transparent',
            opacity: isPend && i > activeN ? 0.5 : 1,
            transition: 'all 150ms',
          }}>
            {/* Row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{
                width: 20, height: 20, borderRadius: 999, flexShrink: 0,
                background: isDone ? 'var(--success)' : isActive ? 'var(--primary)' : 'var(--bg-elev-2)',
                color: isDone || isActive ? '#fff' : 'var(--fg-subtle)',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                fontSize: isDone ? 9 : 10.5, fontWeight: 800,
              }}>{isDone ? '✓' : a.n}</span>
              <span style={{ fontSize: isActive ? 13 : 12, flex: 1, fontWeight: isActive ? 800 : 500, color: isActive ? 'var(--primary-soft-fg)' : isDone ? 'var(--fg-muted)' : 'var(--fg)' }}>{a.t}</span>
              {isActive && <span style={{ fontSize: 10.5, color: 'var(--primary-soft-fg)', fontWeight: 700, flexShrink: 0 }}>진행 중</span>}
            </div>

            {/* Expanded area for active agenda */}
            {isActive && (
              <div style={{ paddingLeft: 30, marginTop: 9 }}>
                {/* Owner + host controls */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 11.5, color: 'var(--primary-soft-fg)', opacity: 0.8 }}>{a.owner} · {a.status}</span>
                  {isHost && (
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button onClick={goBack} disabled={activeN <= 1}
                        style={{ height: 22, padding: '0 8px', borderRadius: 5, border: '1px solid rgba(142,151,232,0.35)', background: 'transparent', color: 'var(--primary-soft-fg)', fontFamily: 'inherit', fontSize: 11, fontWeight: 600, cursor: activeN > 1 ? 'pointer' : 'default', opacity: activeN > 1 ? 1 : 0.3 }}>
                        ← 이전
                      </button>
                      <button onClick={advance}
                        style={{ height: 22, padding: '0 9px', borderRadius: 5, border: 'none', background: activeN < CB_ROOM_SETUP.agendas.length ? 'var(--primary)' : 'var(--success)', color: '#fff', fontFamily: 'inherit', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
                        {activeN < CB_ROOM_SETUP.agendas.length ? '다음 아젠다 →' : '회의 종료'}
                      </button>
                    </div>
                  )}
                </div>

                {/* DOCS attachments */}
                {agDocs.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {agDocs.map(doc => (
                      <div key={doc.id} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '5px 9px', borderRadius: 7, border: '1px solid rgba(142,151,232,0.25)', background: 'rgba(0,0,0,0.12)' }}>
                        <Icon name="file" size={11} color="var(--primary-soft-fg)"/>
                        <span style={{ fontSize: 11.5, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--primary-soft-fg)' }}>{doc.title}</span>
                        <span style={{ fontSize: 10.5, color: 'var(--primary-soft-fg)', opacity: 0.65, flexShrink: 0 }}>{doc.type}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// ── 회의 자료실 ───────────────────────────────────────────────
const CBMeetingDocsPage = ({ docs, setDocs }) => {
  const confirmedTeams = CB_ROOM_SETUP.teams;
  const [selectedTeamId, setSelectedTeamId] = useSC(confirmedTeams[0].id);
  const [draft, setDraft] = useSC({ title: '', type: CB_DOC_TYPES[0], agenda: CB_ROOM_SETUP.agendas[0].n });
  const [dragging, setDragging] = useSC(false);
  const fileRef = useRC(null);
  const selectedTeam = confirmedTeams.find(team => team.id === selectedTeamId) || confirmedTeams[0];
  const selectedDocs = docs.filter(doc => doc.team === selectedTeam.id);
  const mappedDocs = docs.filter(doc => doc.agenda);
  const readyTeams = confirmedTeams.filter(team => docs.some(doc => doc.team === team.id)).length;
  const readyDocs = docs.filter(doc => doc.state === '회의 반영' || doc.state === '준비 완료').length;
  const addDoc = (fileName) => {
    const cleanName = fileName || draft.title.trim() || `${selectedTeam.short}_meeting_reference.md`;
    const title = draft.title.trim() || cleanName.replace(/\.[^.]+$/, '');
    const nextDoc = {
      id: `doc-${Date.now()}`,
      team: selectedTeam.id,
      title,
      type: draft.type,
      agenda: Number(draft.agenda),
      size: fileName ? '업로드됨' : '초안',
      updated: '방금',
      state: '검토 대기',
      note: `${selectedTeam.name}에서 회의 참고 자료로 제출했습니다.`,
    };
    setDocs(prev => [nextDoc, ...prev]);
    setDraft(prev => ({ ...prev, title: '' }));
  };
  const handleFiles = (event) => {
    const file = event.target.files && event.target.files[0];
    if (file) addDoc(file.name);
    event.target.value = '';
  };

  return (
    <div className="v-stack gap-3 fade-in" style={{ flex: 1, minHeight: 0 }}>
      <div className="card" style={{ padding: '15px 16px', flexShrink: 0 }}>
        <div className="h-stack between" style={{ gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0 }}>
            <div className="h-stack gap-2" style={{ marginBottom: 5 }}>
              <Icon name="attach" size={16} color="var(--primary)" />
              <h3 style={{ fontSize: 18, fontWeight: 850, margin: 0 }}>회의 자료실</h3>
              <CBChip color="var(--success)" bg="var(--success-soft)">참가 확정 팀 전용</CBChip>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.55 }}>
              {CB_ROOM_SETUP.title} 회의에서 참고할 팀별 문서를 업로드하고, 아젠다별로 연결합니다.
            </div>
          </div>
          <div className="h-stack gap-2" style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <CBChip color="var(--primary-soft-fg)" bg="var(--primary-soft)">제출 팀 {readyTeams}/{confirmedTeams.length}</CBChip>
            <CBChip color="var(--info)" bg="var(--info-soft)">아젠다 매핑 {mappedDocs.length}/{docs.length}</CBChip>
            <CBChip color={readyDocs === docs.length ? 'var(--success)' : 'var(--warn)'} bg={readyDocs === docs.length ? 'var(--success-soft)' : 'var(--warn-soft)'}>회의 반영 {readyDocs}/{docs.length}</CBChip>
          </div>
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '260px minmax(380px, 1fr) 320px', gap: 12, overflowX: 'auto' }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden', minHeight: 0 }}>
          <div style={{ padding: '13px 14px', borderBottom: '1px solid var(--border)' }}>
            <div className="section-title">참가 확정 팀</div>
            <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', marginTop: 5 }}>팀을 선택해 제출 자료를 관리합니다.</div>
          </div>
          <div className="v-stack gap-1" style={{ padding: 10, overflow: 'auto', maxHeight: '100%' }}>
            {confirmedTeams.map(team => {
              const teamDocs = docs.filter(doc => doc.team === team.id);
              const active = team.id === selectedTeam.id;
              const complete = teamDocs.length > 0;
              return (
                <button key={team.id} onClick={() => setSelectedTeamId(team.id)} style={{
                  display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 11px',
                  borderRadius: 8, border: `1px solid ${active ? 'var(--primary)' : 'transparent'}`,
                  background: active ? 'var(--primary-soft)' : 'transparent', color: 'var(--fg)',
                  cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
                }}>
                  <Avatar initials={team.short} color={CB_TEAM[team.id]} size={28} status={complete ? 'active' : undefined} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="u-truncate" style={{ fontSize: 12.5, fontWeight: 800 }}>{team.name}</div>
                    <div style={{ fontSize: 10.5, color: active ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)', marginTop: 2 }}>{team.status}</div>
                  </div>
                  <Icon name={complete ? 'check' : 'attach'} size={13} color={complete ? 'var(--success)' : 'var(--fg-subtle)'} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <div className="h-stack between" style={{ padding: '13px 15px', borderBottom: '1px solid var(--border)', gap: 12 }}>
            <div className="h-stack gap-2" style={{ minWidth: 0 }}>
              <Avatar initials={selectedTeam.short} color={CB_TEAM[selectedTeam.id]} size={30} status="active" />
              <div style={{ minWidth: 0 }}>
                <div className="u-truncate" style={{ fontSize: 14, fontWeight: 850 }}>{selectedTeam.name} 제출 문서</div>
                <div style={{ fontSize: 11.5, color: 'var(--fg-subtle)', marginTop: 2 }}>회의 참고 자료 업로드와 메타 정보 입력</div>
              </div>
            </div>
            <Button size="sm" variant="secondary" icon="plus" onClick={() => addDoc()}>샘플 추가</Button>
          </div>

          <div style={{ padding: 14, borderBottom: '1px solid var(--border)' }}>
            <input ref={fileRef} type="file" onChange={handleFiles} style={{ display: 'none' }} />
            <button
              onClick={() => fileRef.current && fileRef.current.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); const file = e.dataTransfer.files && e.dataTransfer.files[0]; addDoc(file && file.name); }}
              style={{
                width: '100%', minHeight: 118, borderRadius: 10, border: `1.5px dashed ${dragging ? 'var(--primary)' : 'var(--border-strong)'}`,
                background: dragging ? 'var(--primary-soft)' : 'var(--bg-inset)', color: 'var(--fg)', cursor: 'pointer',
                fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
              }}>
              <div>
                <Icon name="attach" size={20} color={dragging ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)'} />
                <div style={{ fontSize: 14, fontWeight: 850, marginTop: 8 }}>회의 참고 문서 업로드</div>
                <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', marginTop: 4 }}>PDF, DOCX, MD, 이미지 캡처를 이 영역에 놓거나 클릭해서 선택</div>
              </div>
            </button>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 132px 160px', gap: 10, marginTop: 12 }}>
              <input className="input" value={draft.title} onChange={(e) => setDraft(d => ({ ...d, title: e.target.value }))} placeholder="문서 제목" />
              <select className="select" value={draft.type} onChange={(e) => setDraft(d => ({ ...d, type: e.target.value }))}>{CB_DOC_TYPES.map(type => <option key={type}>{type}</option>)}</select>
              <select className="select" value={draft.agenda} onChange={(e) => setDraft(d => ({ ...d, agenda: e.target.value }))}>{CB_ROOM_SETUP.agendas.map(agenda => <option key={agenda.n} value={agenda.n}>Agenda {agenda.n}</option>)}</select>
            </div>
          </div>

          <div style={{ overflow: 'auto', minHeight: 0, padding: 12 }}>
            <div className="v-stack gap-2">
              {selectedDocs.map(doc => {
                const agenda = CB_ROOM_SETUP.agendas.find(a => a.n === Number(doc.agenda));
                return (
                  <div key={doc.id} style={{ border: '1px solid var(--border)', borderRadius: 9, padding: 12, background: 'var(--bg-elev-2)' }}>
                    <div className="h-stack between" style={{ gap: 12, alignItems: 'flex-start' }}>
                      <div className="h-stack gap-2" style={{ minWidth: 0 }}>
                        <Icon name="file" size={15} color="var(--primary)" />
                        <div style={{ minWidth: 0 }}>
                          <div className="u-truncate" style={{ fontSize: 13.5, fontWeight: 850 }}>{doc.title}</div>
                          <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 3 }}>{doc.type} · {doc.size} · {doc.updated}</div>
                        </div>
                      </div>
                      <CBChip color={doc.state === '회의 반영' ? 'var(--success)' : doc.state === '보강 필요' ? 'var(--warn)' : 'var(--info)'} bg={doc.state === '회의 반영' ? 'var(--success-soft)' : doc.state === '보강 필요' ? 'var(--warn-soft)' : 'var(--info-soft)'}>{doc.state}</CBChip>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.55, marginTop: 9 }}>{doc.note}</div>
                    <div className="h-stack between" style={{ gap: 10, marginTop: 10 }}>
                      <span style={{ fontSize: 11.5, color: 'var(--primary-soft-fg)' }}>Agenda {doc.agenda} · {agenda ? agenda.t : '미지정'}</span>
                      <div className="h-stack gap-2">
                        <Button size="sm" variant="secondary" icon="link">연결</Button>
                        <Button size="sm" icon="check" onClick={() => setDocs(prev => prev.map(item => item.id === doc.id ? { ...item, state: '회의 반영' } : item))}>반영</Button>
                      </div>
                    </div>
                  </div>
                );
              })}
              {!selectedDocs.length && (
                <div style={{ padding: 30, textAlign: 'center', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--bg-inset)', color: 'var(--fg-subtle)', fontSize: 12.5 }}>
                  아직 제출된 회의 참고 문서가 없습니다.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden', minHeight: 0 }}>
          <div style={{ padding: '13px 14px', borderBottom: '1px solid var(--border)' }}>
            <div className="section-title">아젠다 매핑</div>
            <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', marginTop: 5 }}>회의 중 함께 볼 문서를 순서대로 고정합니다.</div>
          </div>
          <div className="v-stack gap-3" style={{ padding: 12, overflow: 'auto', maxHeight: '100%' }}>
            {CB_ROOM_SETUP.agendas.map(agenda => {
              const agendaDocs = docs.filter(doc => Number(doc.agenda) === agenda.n);
              return (
                <div key={agenda.n} style={{ border: '1px solid var(--border)', borderRadius: 9, padding: 11, background: 'var(--bg-inset)' }}>
                  <div className="h-stack between" style={{ gap: 8, marginBottom: 8 }}>
                    <div className="h-stack gap-2" style={{ minWidth: 0 }}>
                      <span style={{ width: 20, height: 20, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', fontSize: 10.5, fontWeight: 850 }}>{agenda.n}</span>
                      <span className="u-truncate" style={{ fontSize: 12.5, fontWeight: 800 }}>{agenda.t}</span>
                    </div>
                    <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{agendaDocs.length}개</span>
                  </div>
                  <div className="v-stack gap-1">
                    {agendaDocs.map(doc => {
                      const team = confirmedTeams.find(t => t.id === doc.team);
                      return (
                        <div key={doc.id} className="h-stack gap-2" style={{ minWidth: 0, padding: '6px 7px', borderRadius: 7, background: 'var(--bg-elev-2)' }}>
                          <span style={{ width: 7, height: 7, borderRadius: '50%', background: CB_TEAM[doc.team], flexShrink: 0 }} />
                          <span className="u-truncate" style={{ fontSize: 11.5 }}>{doc.title}</span>
                          <span style={{ fontSize: 10, color: 'var(--fg-subtle)', flexShrink: 0 }}>{team && team.short}</span>
                        </div>
                      );
                    })}
                    {!agendaDocs.length && <div style={{ fontSize: 11.5, color: 'var(--fg-subtle)', padding: '6px 7px' }}>연결된 문서 없음</div>}
                  </div>
                </div>
              );
            })}
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              <div className="section-title" style={{ marginBottom: 9 }}>회의 반영 전 검수</div>
              {[
                ['참가 확정 팀 문서 제출', readyTeams === confirmedTeams.length],
                ['문서별 아젠다 연결', mappedDocs.length === docs.length],
                ['회의 중 함께 보는 문서 동기화', readyDocs >= Math.max(1, docs.length - 1)],
              ].map(([label, done]) => (
                <div key={label} className="h-stack gap-2" style={{ padding: '6px 0' }}>
                  <Icon name={done ? 'check' : 'clock'} size={12} color={done ? 'var(--success)' : 'var(--warn)'} />
                  <span style={{ fontSize: 12, color: done ? 'var(--fg)' : 'var(--fg-muted)' }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const CB_MISSIONS_INIT = [
  { id: 'm1', title: 'PRD §3 에러 케이스 4~6 보강', team: 'product', p: '높음', from: '개념 공백' },
  { id: 'm2', title: 'E004~E006 엔드포인트 구현', team: 'platform', p: '높음', from: '개념 공백' },
  { id: 'm3', title: 'QA 시나리오 6종 공동 작성', team: 'qa', p: '중간', from: '미션 정렬' },
  { id: 'm4', title: 'pmt-layer 공유 글로서리 등록', team: null, p: '낮음', from: '용어 불일치' },
  { id: 'm5', title: 'Circuit breaker 번역 문서 작성', team: null, p: '중간', from: '번역 보조' },
];

// ── 메인 ───────────────────────────────────────────────────────
const Collaborate = ({ onOpenWorkspace }) => {
  const [page, setPage] = useSC('room');
  const [step, setStep] = useSC(1);
  const [agendaOpen, setAgendaOpen] = useSC(false);
  const [bridgeOpen, setBridgeOpen] = useSC(false);
  const [editingMission, setEditingMission] = useSC(null);
  const [missions, setMissions] = useSC(CB_MISSIONS_INIT);
  const [meetingDocs, setMeetingDocs] = useSC(CB_MEETING_DOCS_INIT);
  const [elapsed, setElapsed] = useSC(5077);
  useEC(() => { const id = setInterval(() => setElapsed(e => e + 1), 1000); return () => clearInterval(id); }, []);
  const hh = String(Math.floor(elapsed / 3600)).padStart(2, '0');
  const mm = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  const openMissionEditor = (mission) => setEditingMission(cbMissionToDashboardMission(mission));
  const addMission = (title, p) => {
    const mission = { id: 'mn' + Date.now(), title, team: null, p: p || '중간', from: '회의', desc: '실시간 토론 메시지에서 바로 생성된 미션입니다.' };
    setMissions(ms => [mission, ...ms]);
    openMissionEditor(mission);
  };
  const newMission = () => {
    const mission = { id: 'mn' + Date.now(), title: '새 협업 미션', team: null, p: '중간', from: '회의', desc: 'Mission Pool에 직접 추가한 미션입니다. 회의 맥락과 담당 팀을 정리하세요.' };
    setMissions(ms => [mission, ...ms]);
    openMissionEditor(mission);
  };
  const DashboardMissionModal = typeof window !== 'undefined' ? window.MissionDetailModal : null;

  return (
    <div className="v-stack gap-3" style={{ height: '100%', minHeight: 0 }}>
      <div className="h-stack between" style={{ alignItems: 'flex-start', gap: 14, flexShrink: 0, flexWrap: 'wrap' }}>
        <div>
          <div className="h-stack gap-2">
            <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>실시간 협업 회의실</h2>
            <span className="h-stack gap-1" style={{ fontSize: 11, fontWeight: 800, color: 'var(--danger)', background: 'var(--danger-soft)', borderRadius: 999, padding: '3px 9px' }}><span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--danger)', animation: 'pulse-dot 1.6s infinite' }} />LIVE</span>
          </div>
          <div style={{ color: 'var(--fg-muted)', fontSize: 12.5, marginTop: 4 }}>다국어 문서 정렬 · 번역 · 충돌 해결 · 작업 분배 · 공동 작업</div>
        </div>
        <div className="h-stack gap-3" style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <span className="h-stack gap-1" style={{ fontSize: 11.5, color: 'var(--fg-muted)' }}><Icon name="clock" size={13} />회의 시간 <span className="mono" style={{ fontWeight: 700, color: 'var(--fg)' }}>{hh}:{mm}:{ss}</span></span>
          <span className="h-stack gap-1" style={{ fontSize: 11.5, color: 'var(--fg-muted)' }}><Icon name="users" size={13} />참여자 27명</span>
          <Button variant="secondary" icon="settings" onClick={onOpenWorkspace}>회의 설정</Button>
        </div>
      </div>

      <div className="tabs-line" style={{ flexShrink: 0 }}>
        {[
          { id: 'room', label: '회의 진행' },
          { id: 'docs', label: '회의 자료실' },
        ].map(tab => (
          <button key={tab.id} className={`tab${page === tab.id ? ' on' : ''}`} onClick={() => setPage(tab.id)}>
            {tab.label}
          </button>
        ))}
      </div>

      {page === 'room' && (
        <>
      <div className="card" style={{ padding: 0, flexShrink: 0, overflow: 'hidden' }}>
        <div className="h-stack between" style={{ padding: '8px 12px', gap: 8, overflowX: 'auto' }}>
          <div className="h-stack" style={{ gap: 8 }}>
            {CB_STEPS.map((sLabel, i) => {
              const n = i + 1; const done = n < step; const active = n === step;
              return (
                <React.Fragment key={sLabel}>
                  <button onClick={() => setStep(n)} className="h-stack gap-2" style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>
                    <span style={{ width: 22, height: 22, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, background: done ? 'var(--success)' : active ? 'var(--primary)' : 'var(--bg-inset)', color: done || active ? '#fff' : 'var(--fg-subtle)' }}>{done ? <Icon name="check" size={12} color="#fff" /> : n}</span>
                    <span style={{ fontSize: 12.5, fontWeight: active ? 700 : 500, color: active ? 'var(--fg)' : done ? 'var(--fg-muted)' : 'var(--fg-subtle)' }}>{sLabel}</span>
                  </button>
                  {i < CB_STEPS.length - 1 && <Icon name="chevron" size={13} color="var(--fg-subtle)" style={{ flexShrink: 0 }} />}
                </React.Fragment>
              );
            })}
          </div>
          <div className="h-stack gap-2" style={{ flexShrink: 0 }}>
            <button onClick={() => setAgendaOpen(o => !o)} className="h-stack gap-1" style={{ height: 28, padding: '0 11px', borderRadius: 7, cursor: 'pointer', fontFamily: 'inherit', fontSize: 11.5, fontWeight: 600, border: '1px solid ' + (agendaOpen ? 'var(--primary)' : 'var(--border)'), background: agendaOpen ? 'var(--primary-soft)' : 'transparent', color: agendaOpen ? 'var(--primary-soft-fg)' : 'var(--fg-muted)' }}>
              <Icon name="list" size={12} color={agendaOpen ? 'var(--primary-soft-fg)' : 'var(--fg-muted)'} />주요 아젠다 {CB_ROOM_SETUP.agendas.length}<Icon name="chevronDown" size={11} color={agendaOpen ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)'} style={{ transform: agendaOpen ? 'none' : 'rotate(-90deg)', transition: 'transform 150ms' }} />
            </button>
            <Button size="sm" icon="chevron" onClick={() => step < CB_STEPS.length ? setStep(step + 1) : onOpenWorkspace && onOpenWorkspace()}>
              {step < CB_STEPS.length ? '다음 단계' : '작업 마무리'}
            </Button>
          </div>
        </div>
      </div>

      {agendaOpen && <CBAgendaPanel step={step} />}

      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {step === 1 && (
          <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: bridgeOpen ? 'minmax(0, 1.35fr) minmax(320px, 0.78fr)' : 'minmax(0, 1.45fr) minmax(330px, 0.8fr)', gap: 12, alignItems: 'stretch' }}>
            <div style={{ minWidth: 0, minHeight: 0, display: 'flex' }}><CBSharedDoc bridgeOpen={bridgeOpen} onOpenBridge={() => setBridgeOpen(o => !o)} /></div>
            <div className="v-stack gap-3" style={{ minWidth: 0, minHeight: 0 }}>
              <div style={{ flex: '1 1 52%', minHeight: 0, display: 'flex' }}><CBChat onAddMission={addMission} /></div>
              <div style={{ flex: '1 1 48%', minHeight: 0, display: 'flex' }}><CBMissionPool missions={missions} onEdit={openMissionEditor} onNew={newMission} /></div>
            </div>
          </div>
        )}
        {step === 2 && <CBMissionKanban missions={missions} setMissions={setMissions} onOpenWorkspace={onOpenWorkspace} onEdit={openMissionEditor} />}
        {step === 3 && <CBReview missions={missions} onOpenWorkspace={onOpenWorkspace} onEdit={openMissionEditor} />}
      </div>

      {bridgeOpen && (
        <div style={{
          position: 'fixed', top: 78, right: 20, bottom: 20,
          width: 'min(560px, calc(100vw - 40px))', minWidth: 'min(420px, calc(100vw - 40px))', zIndex: 132,
          display: 'flex', animation: 'slide-in-r 220ms var(--ease)',
          boxShadow: '0 24px 70px rgba(0,0,0,0.38)', borderRadius: 14,
        }}>
          <CBBridge onClose={() => setBridgeOpen(false)} />
        </div>
      )}

      {editingMission && DashboardMissionModal && (
        <DashboardMissionModal
          key={editingMission.id}
          mission={editingMission}
          onClose={() => setEditingMission(null)}
          onOpenWorkspace={onOpenWorkspace}
        />
      )}

      <CBAssistant />
        </>
      )}

      {page === 'docs' && <CBMeetingDocsPage docs={meetingDocs} setDocs={setMeetingDocs} />}
    </div>
  );
};

Object.assign(window, { Collaborate });
