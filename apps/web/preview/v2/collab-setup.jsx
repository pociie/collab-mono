/* global React, Icon, Button, Badge, Avatar, TONE_COL */
const { useState: useStateCS, useEffect: useEffectCS, useMemo: useMemoCS, useRef: useRefCS } = React;

// =====================================================================
// 협업 회의실 준비 허브
//   - 회의실 목록
//   - 주제/아젠다/참석 팀 설정
//   - 팀별 비동기 참여 큐
// =====================================================================

const CS_TEAMS = [
  { id: 'product', name: 'Product Team', short: 'PT', color: '#8E7BE8', lead: '이지수', lang: '한국어' },
  { id: 'platform', name: 'Platform API', short: 'PA', color: '#4C8DF6', lead: '박성호', lang: 'English' },
  { id: 'backend', name: 'Backend Team', short: 'BE', color: '#5BA86B', lead: '김도현', lang: '한국어' },
  { id: 'design', name: 'Design Team', short: 'DT', color: '#E5687F', lead: '김민지', lang: '한국어' },
  { id: 'qa', name: 'QA Team', short: 'QA', color: '#E5A23A', lead: 'Alex M.', lang: 'English' },
  { id: 'security', name: 'Security', short: 'SC', color: '#C77DBB', lead: '한유리', lang: '한국어' },
];

const CS_ROOM_STATUS = {
  forming: { label: '참여 수락 중', tone: 'warn' },
  ready: { label: '입장 가능', tone: 'success' },
  live: { label: '진행 중', tone: 'danger' },
  scheduled: { label: '예약됨', tone: 'info' },
};

const CS_JOIN_STATUS = {
  host: { label: '호스트', tone: 'primary' },
  joined: { label: '참여 확정', tone: 'success' },
  invited: { label: '초대 발송', tone: 'info' },
  requested: { label: '참여 요청됨', tone: 'warn' },
  required: { label: '참석 필요', tone: 'danger' },
  optional: { label: '선택 참석', tone: 'neutral' },
  none: { label: '대상 아님', tone: 'neutral' },
};

const CS_ROOMS_INIT = [
  {
    id: 'room-pay-01',
    title: 'Payment API 사양 정렬',
    topic: '결제 모듈 PRD §3와 Platform API 에러 스키마를 같은 기준으로 맞춥니다.',
    status: 'forming',
    time: '오늘 15:30',
    owner: 'product',
    source: 'Sprint Notes · 2026-W22',
    agendas: ['PRD §3 에러 케이스 4~6 보강 범위', 'E004~E006 API 스키마 네이밍', 'QA 시나리오 공동 작성 범위'],
    teams: { product: 'host', platform: 'required', backend: 'requested', qa: 'invited', design: 'optional', security: 'none' },
    docs: 5,
    unread: 3,
  },
  {
    id: 'room-sdk-02',
    title: 'Toss SDK 하이브리드 스파이크 공유',
    topic: '토스/Stripe 라우팅 결과와 idempotency key 구현 의존성을 비동기로 확인합니다.',
    status: 'scheduled',
    time: '내일 10:00',
    owner: 'platform',
    source: 'Payment API Spec v2',
    agendas: ['SDK 라우팅 결과 공유', 'idempotency TTL 정책 확인', 'Platform 선행 구현 가능 범위'],
    teams: { product: 'invited', platform: 'host', backend: 'required', qa: 'optional', design: 'none', security: 'optional' },
    docs: 3,
    unread: 1,
  },
  {
    id: 'room-onboard-03',
    title: '온보딩 리워크 디자인 리뷰',
    topic: '온보딩 3-step 와이어와 카피 톤을 팀별 언어 기준으로 검토합니다.',
    status: 'ready',
    time: '6월 04일 14:00',
    owner: 'design',
    source: 'Design Brief · Onboarding',
    agendas: ['3-step 와이어 검토', '카피 톤 리뷰', '실험 후보 우선순위'],
    teams: { product: 'joined', platform: 'none', backend: 'none', qa: 'invited', design: 'host', security: 'none' },
    docs: 4,
    unread: 0,
  },
  {
    id: 'room-live-04',
    title: '글로벌 결제 용어 싱크',
    topic: '한국어/영어 문서의 결제 도메인 용어 차이를 실시간으로 정리합니다.',
    status: 'live',
    time: '진행 42분',
    owner: 'product',
    source: 'Active Docs',
    agendas: ['Payment Module 용어 합의', 'Circuit breaker 한국어 대응', '공유 글로서리 반영'],
    teams: { product: 'host', platform: 'joined', backend: 'joined', qa: 'joined', design: 'optional', security: 'none' },
    docs: 6,
    unread: 8,
  },
];

const CS_DOCS = [
  { id: 'd1', roomId: 'room-pay-01', agenda: 'PRD §3 에러 케이스 4~6 보강 범위', type: '회의 원문', emoji: '📋', title: 'Sprint Notes · W22', team: 'Product Team', teamId: 'product', updated: '오늘 13:24', status: '제출 완료', note: 'PRD 섹션 3 초안과 미정 항목을 포함합니다.' },
  { id: 'd2', roomId: 'room-pay-01', agenda: 'E004~E006 API 스키마 네이밍', type: 'API 사양', emoji: '📄', title: 'Payment API Spec v2', team: 'Platform API', teamId: 'platform', updated: '어제 18:12', status: '검토 필요', note: '에러 코드 네이밍과 응답 예시가 포함되어 있습니다.' },
  { id: 'd3', roomId: 'room-pay-01', agenda: 'QA 시나리오 공동 작성 범위', type: 'QA 초안', emoji: '🧪', title: 'QA Scenario Draft', team: 'QA Team', teamId: 'qa', updated: '2시간 전', status: '초안', note: '네트워크 단절, 중복 결제, 카드사 오류 케이스 초안입니다.' },
];

const CS_DOC_TYPES = [
  { id: 'source', label: '회의 원문', emoji: '📋' },
  { id: 'spec', label: 'API 사양', emoji: '📄' },
  { id: 'qa', label: 'QA 초안', emoji: '🧪' },
  { id: 'design', label: '디자인 시안', emoji: '🎨' },
  { id: 'risk', label: '리스크 메모', emoji: '🛡️' },
];

const CS_DOC_STEPS = [
  { id: 'select', label: '회의 선택', desc: '자료를 준비할 회의실과 담당 팀 확인' },
  { id: 'upload', label: '문서 업로드', desc: '팀별 사전 검토 자료 등록' },
  { id: 'map', label: '아젠다 매핑', desc: '문서를 논의 항목에 연결' },
  { id: 'ready', label: '제출 점검', desc: '필수 팀 자료 제출 상태 확인' },
];

const csTeam = (id) => CS_TEAMS.find(t => t.id === id) || CS_TEAMS[0];
const csJoin = (status) => CS_JOIN_STATUS[status] || CS_JOIN_STATUS.none;

const CSTab = ({ id, active, icon, children, onClick }) => (
  <button onClick={() => onClick(id)} style={{
    height: 34, padding: '0 12px', borderRadius: 8, border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
    background: active ? 'var(--primary-soft)' : 'var(--bg-elev-1)', color: active ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
    fontFamily: 'inherit', fontSize: 12.5, fontWeight: active ? 700 : 500, cursor: 'pointer',
    display: 'inline-flex', alignItems: 'center', gap: 6,
  }}>
    <Icon name={icon} size={13} color={active ? 'var(--primary)' : 'var(--fg-subtle)'} />
    {children}
  </button>
);

const CSStat = ({ icon, label, value, sub, tone = 'primary' }) => {
  const toneColor = (typeof TONE_COL !== 'undefined' && TONE_COL[tone]) ? TONE_COL[tone] : 'var(--primary)';
  return (
    <div className="card compact" style={{ padding: 14, minWidth: 0 }}>
      <div className="h-stack gap-2" style={{ color: 'var(--fg-muted)', marginBottom: 9 }}>
        <Icon name={icon} size={14} color={toneColor} />
        <span style={{ fontSize: 11.5, fontWeight: 700 }}>{label}</span>
      </div>
      <div className="u-truncate" style={{ fontSize: 18, fontWeight: 800, marginBottom: 3 }}>{value}</div>
      <div className="u-truncate" style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{sub}</div>
    </div>
  );
};

const CSTeamBadge = ({ teamId, status, compact = false }) => {
  const team = csTeam(teamId);
  const meta = csJoin(status);
  return (
    <div title={`${team.name} · ${meta.label}`} style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      height: compact ? 22 : 28, padding: compact ? '0 7px' : '0 9px',
      borderRadius: 999, border: '1px solid var(--border)',
      background: status === 'none' ? 'transparent' : `${team.color}18`,
      color: status === 'none' ? 'var(--fg-subtle)' : 'var(--fg)',
      opacity: status === 'none' ? 0.55 : 1,
      fontSize: compact ? 10.5 : 11.5, fontWeight: 600,
    }}>
      <span style={{ width: compact ? 6 : 7, height: compact ? 6 : 7, borderRadius: 999, background: team.color, flexShrink: 0 }} />
      {team.short}
      {!compact && <span style={{ color: 'var(--fg-subtle)', fontWeight: 500 }}>{meta.label}</span>}
    </div>
  );
};

const CSRoomCard = ({ room, selected, joining, onSelect, onJoin, onStart, onPrepare }) => {
  const status = CS_ROOM_STATUS[room.status];
  const teamEntries = Object.entries(room.teams);
  const requiredLeft = teamEntries.filter(([, st]) => st === 'required' || st === 'requested' || st === 'invited').length;
  const joined = teamEntries.filter(([, st]) => st === 'host' || st === 'joined').length;
  const myTeamStatus = room.teams.product || 'none';
  const canMyTeamJoin = myTeamStatus === 'required' || myTeamStatus === 'requested' || myTeamStatus === 'invited' || myTeamStatus === 'optional';
  return (
    <div onClick={() => onSelect(room.id)} style={{
      padding: 14, borderRadius: 10, border: `1px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
      background: selected ? 'var(--primary-soft)' : 'var(--bg-elev-1)', cursor: 'pointer',
      boxShadow: selected ? 'var(--shadow-sm)' : 'none',
    }}>
      <div className="h-stack between" style={{ gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div className="h-stack gap-2" style={{ marginBottom: 5 }}>
            <span className="mono" style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{room.id}</span>
            <Badge tone={status.tone} dot>{status.label}</Badge>
          </div>
          <div className="u-truncate" style={{ fontSize: 14, fontWeight: 800 }}>{room.title}</div>
          <div style={{ fontSize: 11.5, color: 'var(--fg-subtle)', marginTop: 3 }}>{room.time} · {room.source}</div>
        </div>
        {room.unread > 0 && <span style={{ minWidth: 20, height: 20, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--danger)', color: '#fff', fontSize: 10, fontWeight: 800 }}>{room.unread}</span>}
      </div>

      <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.55, marginBottom: 12 }}>{room.topic}</div>

      <div className="h-stack gap-1" style={{ flexWrap: 'wrap', marginBottom: 12 }}>
        {teamEntries.map(([teamId, st]) => <CSTeamBadge key={teamId} teamId={teamId} status={st} compact />)}
      </div>

      <div className="h-stack between" style={{ gap: 10 }}>
        <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{joined}개 팀 확정 · {requiredLeft}개 응답 대기 · 자료 {room.docs}개</span>
        <div className="h-stack gap-2" style={{ flexShrink: 0 }}>
          {joining ? (
            <span className="h-stack gap-1" style={{ fontSize: 11, color: 'var(--primary-soft-fg)', fontWeight: 700 }}><span className="cs-spinner" style={{ width: 12, height: 12 }} />참여 중</span>
          ) : canMyTeamJoin ? (
            <button onClick={(e) => { e.stopPropagation(); onJoin(room.id, 'product'); }} style={{ height: 26, padding: '0 9px', borderRadius: 7, border: '1px solid var(--border)', background: 'var(--bg-elev-2)', color: 'var(--fg-muted)', fontFamily: 'inherit', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}>내 팀 참여</button>
          ) : (
            <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{myTeamStatus === 'none' ? '내 팀 대상 아님' : '내 팀 확정'}</span>
          )}
          {room.status !== 'live' && (
            <Button size="sm" variant="secondary" icon="attach" onClick={(e) => { e.stopPropagation(); onPrepare(room.id); }}>자료 준비</Button>
          )}
          <Button size="sm" icon="users" onClick={(e) => { e.stopPropagation(); onStart(room.id); }}>{room.status === 'live' ? '입장' : '회의실 입장'}</Button>
        </div>
      </div>
    </div>
  );
};

const CSRoomDetail = ({ room, joiningKey, onJoin, onStart }) => {
  if (!room) return null;
  const status = CS_ROOM_STATUS[room.status];
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div className="h-stack between" style={{ padding: '15px 18px', borderBottom: '1px solid var(--border)', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div className="h-stack gap-2" style={{ marginBottom: 5 }}>
            <Badge tone={status.tone} dot>{status.label}</Badge>
            <span className="mono" style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{room.time}</span>
          </div>
          <div className="u-truncate" style={{ fontSize: 17, fontWeight: 800 }}>{room.title}</div>
        </div>
        <Button icon="play" onClick={() => onStart(room.id)}>{room.status === 'live' ? '회의실 입장' : '준비 열기'}</Button>
      </div>

      <div className="col-scroll" style={{ flex: 1, overflowY: 'auto', padding: 18 }}>
        <div style={{ marginBottom: 18 }}>
          <div className="section-title" style={{ marginBottom: 8 }}>회의 주제</div>
          <div style={{ fontSize: 13.5, color: 'var(--fg)', lineHeight: 1.7, padding: 13, borderRadius: 8, background: 'var(--bg-inset)', border: '1px solid var(--border)' }}>{room.topic}</div>
        </div>

        <div style={{ marginBottom: 18 }}>
          <div className="h-stack between" style={{ marginBottom: 9 }}>
            <div className="section-title">아젠다</div>
            <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{room.agendas.length}개</span>
          </div>
          <div className="v-stack gap-2">
            {room.agendas.map((agenda, i) => (
              <div key={agenda} className="h-stack gap-3" style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--bg-elev-2)', border: '1px solid var(--border)' }}>
                <span style={{ width: 20, height: 20, borderRadius: 999, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', fontSize: 10.5, fontWeight: 800 }}>{i + 1}</span>
                <span style={{ fontSize: 13, lineHeight: 1.5 }}>{agenda}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="h-stack between" style={{ marginBottom: 9 }}>
            <div className="section-title">팀별 참여 상태</div>
            <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>비동기 수락</span>
          </div>
          <div className="v-stack gap-2">
            {CS_TEAMS.map(team => {
              const st = room.teams[team.id] || 'none';
              const meta = csJoin(st);
              const canJoin = st === 'required' || st === 'invited' || st === 'requested' || st === 'optional';
              const key = `${room.id}:${team.id}`;
              return (
                <div key={team.id} className="h-stack between" style={{ padding: '11px 12px', borderRadius: 8, border: '1px solid var(--border)', background: st === 'none' ? 'transparent' : 'var(--bg-elev-2)', gap: 12 }}>
                  <div className="h-stack gap-2" style={{ minWidth: 0 }}>
                    <Avatar initials={team.short} color={team.color} size={28} status={st === 'joined' || st === 'host' ? 'active' : st === 'required' ? 'busy' : null} />
                    <div style={{ minWidth: 0 }}>
                      <div className="u-truncate" style={{ fontSize: 13, fontWeight: 700 }}>{team.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 1 }}>{team.lead} · {team.lang}</div>
                    </div>
                  </div>
                  <div className="h-stack gap-2" style={{ flexShrink: 0 }}>
                    {joiningKey === key ? <span className="h-stack gap-1" style={{ fontSize: 11, color: 'var(--primary-soft-fg)', fontWeight: 700 }}><span className="cs-spinner" style={{ width: 12, height: 12 }} />수락 중</span> : <Badge tone={meta.tone}>{meta.label}</Badge>}
                    {canJoin && <button onClick={() => onJoin(room.id, team.id)} style={{ height: 26, padding: '0 9px', borderRadius: 7, border: '1px solid var(--border)', background: 'var(--bg-elev-1)', color: 'var(--fg-muted)', fontFamily: 'inherit', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}>참여 수락</button>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const CSRoomList = ({ rooms, selectedRoomId, joiningKey, onSelect, onJoin, onStart, onPrepare }) => {
  return (
    <div className="v-stack gap-3" style={{ minHeight: 0, height: '100%' }}>
      <div className="card" style={{ padding: '14px 16px', flexShrink: 0 }}>
        <div className="h-stack between" style={{ gap: 14, flexWrap: 'wrap' }}>
          <div>
            <div className="h-stack gap-2" style={{ marginBottom: 4 }}>
              <Icon name="grid" size={15} color="var(--primary)" />
              <h3 style={{ fontSize: 17, fontWeight: 850, margin: 0 }}>회의실 목록</h3>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.55 }}>
              회의실을 선택해 상태를 확인하고, 준비 단계 회의실은 바로 자료 업로드 화면으로 이동합니다.
            </div>
          </div>
          <div className="h-stack gap-2" style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Badge tone="warn">준비 {rooms.filter(room => room.status === 'forming' || room.status === 'scheduled').length}</Badge>
            <Badge tone="success">입장 가능 {rooms.filter(room => room.status === 'ready').length}</Badge>
            <Badge tone="danger">진행 중 {rooms.filter(room => room.status === 'live').length}</Badge>
          </div>
        </div>
      </div>
      <div style={{
        minHeight: 0,
        overflowY: 'auto',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        gap: 14,
        alignContent: 'start',
        paddingRight: 2,
      }}>
        {rooms.map(room => (
          <CSRoomCard
            key={room.id}
            room={room}
            selected={room.id === selectedRoomId}
            joining={joiningKey?.startsWith(`${room.id}:`)}
            onSelect={onSelect}
            onJoin={onJoin}
            onStart={onStart}
            onPrepare={onPrepare}
          />
        ))}
      </div>
    </div>
  );
};

const CSCreateRoom = ({ draft, setDraft, onPublish, publishing }) => {
  const toggleTeam = (id) => {
    setDraft(prev => {
      const has = prev.teamIds.includes(id);
      return { ...prev, teamIds: has ? prev.teamIds.filter(t => t !== id) : [...prev.teamIds, id] };
    });
  };
  const addAgenda = () => setDraft(prev => ({ ...prev, agendas: [...prev.agendas, ''] }));
  const updateAgenda = (idx, value) => setDraft(prev => ({ ...prev, agendas: prev.agendas.map((a, i) => i === idx ? value : a) }));
  const removeAgenda = (idx) => setDraft(prev => ({ ...prev, agendas: prev.agendas.filter((_, i) => i !== idx) }));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(300px, 0.9fr)', gap: 16, alignItems: 'start' }}>
      <div className="card" style={{ padding: 18 }}>
        <div className="h-stack between" style={{ marginBottom: 16 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>새 회의실 준비</h3>
            <div style={{ fontSize: 12.5, color: 'var(--fg-muted)' }}>주제, 아젠다, 참석 팀을 설정하면 각 팀의 참여 큐에 비동기 초대가 생성됩니다.</div>
          </div>
          <Badge tone="primary">Draft</Badge>
        </div>

        <div className="v-stack gap-4">
          <div>
            <div className="section-title" style={{ marginBottom: 8 }}>회의실 제목</div>
            <input className="input" value={draft.title} onChange={e => setDraft(prev => ({ ...prev, title: e.target.value }))} placeholder="예: Payment API 사양 정렬" style={{ height: 40, fontSize: 14, fontWeight: 700 }} />
          </div>
          <div>
            <div className="section-title" style={{ marginBottom: 8 }}>회의 주제</div>
            <textarea className="input" value={draft.topic} onChange={e => setDraft(prev => ({ ...prev, topic: e.target.value }))} placeholder="회의에서 맞춰야 하는 결정 범위와 배경을 적어주세요." rows={4} style={{ minHeight: 96 }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <div className="section-title" style={{ marginBottom: 8 }}>시간</div>
              <input className="input" value={draft.time} onChange={e => setDraft(prev => ({ ...prev, time: e.target.value }))} placeholder="오늘 15:30" />
            </div>
            <div>
              <div className="section-title" style={{ marginBottom: 8 }}>출처 문서</div>
              <input className="input" value={draft.source} onChange={e => setDraft(prev => ({ ...prev, source: e.target.value }))} placeholder="Sprint Notes · W22" />
            </div>
          </div>

          <div>
            <div className="h-stack between" style={{ marginBottom: 8 }}>
              <div className="section-title">아젠다</div>
              <button onClick={addAgenda} style={{ height: 24, padding: '0 8px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-elev-2)', color: 'var(--fg-muted)', fontFamily: 'inherit', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="plus" size={11} />추가</button>
            </div>
            <div className="v-stack gap-2">
              {draft.agendas.map((agenda, idx) => (
                <div key={idx} className="h-stack gap-2">
                  <span style={{ width: 24, height: 24, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-inset)', color: 'var(--fg-subtle)', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>{idx + 1}</span>
                  <input className="input" value={agenda} onChange={e => updateAgenda(idx, e.target.value)} placeholder="아젠다 입력" style={{ height: 34 }} />
                  {draft.agendas.length > 1 && <button onClick={() => removeAgenda(idx)} className="icon-btn" style={{ width: 30, height: 30 }}><Icon name="x" size={12} /></button>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="v-stack gap-4">
        <div className="card" style={{ padding: 18 }}>
          <div className="h-stack between" style={{ marginBottom: 12 }}>
            <h3 style={{ fontSize: 14, fontWeight: 800 }}>참석 팀</h3>
            <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{draft.teamIds.length}개 팀 선택</span>
          </div>
          <div className="v-stack gap-2">
            {CS_TEAMS.map(team => {
              const on = draft.teamIds.includes(team.id);
              return (
                <button key={team.id} onClick={() => toggleTeam(team.id)} className="h-stack between" style={{
                  width: '100%', padding: '10px 12px', borderRadius: 8, border: `1px solid ${on ? team.color : 'var(--border)'}`,
                  background: on ? `${team.color}18` : 'var(--bg-elev-2)', color: 'var(--fg)', fontFamily: 'inherit', cursor: 'pointer', gap: 10,
                }}>
                  <div className="h-stack gap-2" style={{ minWidth: 0 }}>
                    <Avatar initials={team.short} color={team.color} size={26} />
                    <div style={{ textAlign: 'left', minWidth: 0 }}>
                      <div className="u-truncate" style={{ fontSize: 12.5, fontWeight: 700 }}>{team.name}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)', marginTop: 1 }}>{team.lead} · {team.lang}</div>
                    </div>
                  </div>
                  <span style={{ width: 18, height: 18, borderRadius: 999, border: `1.5px solid ${on ? team.color : 'var(--border-strong)'}`, background: on ? team.color : 'transparent', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{on && <Icon name="check" size={11} color="#fff" />}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <div className="section-title" style={{ marginBottom: 10 }}>생성 후 흐름</div>
          {[
            ['1', '선택한 팀의 참여 큐에 초대 생성'],
            ['2', '팀별 담당자가 비동기로 참여 수락'],
            ['3', '문서 준비 탭에서 팀별 회의 자료 업로드'],
            ['4', '필수 팀 자료가 준비되면 회의실 입장 가능'],
          ].map(([n, text]) => (
            <div key={n} className="h-stack gap-2" style={{ marginBottom: 9 }}>
              <span style={{ width: 18, height: 18, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', fontSize: 10, fontWeight: 800 }}>{n}</span>
              <span style={{ fontSize: 12.5, color: 'var(--fg-muted)' }}>{text}</span>
            </div>
          ))}
          <Button icon={publishing ? null : 'send'} disabled={!draft.title.trim() || draft.teamIds.length === 0 || publishing} onClick={onPublish} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
            {publishing ? <span className="h-stack gap-2"><span className="cs-spinner" style={{ width: 13, height: 13 }} />회의실 생성 중</span> : '회의실 생성'}
          </Button>
        </div>
      </div>
    </div>
  );
};

const CSTeamQueue = ({ rooms, joiningKey, onJoin, onStart }) => {
  const queueRows = CS_TEAMS.map(team => {
    const targets = rooms.filter(room => {
      const st = room.teams[team.id];
      return st && st !== 'none';
    });
    return { team, targets };
  });

  return (
    <div className="v-stack gap-4">
      {queueRows.map(({ team, targets }) => (
        <div key={team.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="h-stack between" style={{ padding: '13px 16px', borderBottom: '1px solid var(--border)' }}>
            <div className="h-stack gap-2">
              <Avatar initials={team.short} color={team.color} size={28} />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800 }}>{team.name}</div>
                <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 1 }}>{team.lead} · 참여해야 할 회의 {targets.length}개</div>
              </div>
            </div>
            <Badge tone={targets.some(room => room.teams[team.id] === 'required') ? 'danger' : 'info'}>{targets.length} rooms</Badge>
          </div>
          <div>
            {targets.length === 0 ? (
              <div style={{ padding: 18, color: 'var(--fg-subtle)', fontSize: 12.5, textAlign: 'center' }}>현재 참여할 회의가 없습니다.</div>
            ) : targets.map((room, i) => {
              const st = room.teams[team.id];
              const meta = csJoin(st);
              const key = `${room.id}:${team.id}`;
              const canJoin = st === 'required' || st === 'invited' || st === 'requested' || st === 'optional';
              return (
                <div key={room.id} className="h-stack between" style={{ padding: '12px 16px', borderBottom: i < targets.length - 1 ? '1px solid var(--border)' : 'none', gap: 12 }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="u-truncate" style={{ fontSize: 13, fontWeight: 700 }}>{room.title}</div>
                    <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2 }}>{room.time} · {room.agendas[0]}</div>
                  </div>
                  <div className="h-stack gap-2" style={{ flexShrink: 0 }}>
                    {joiningKey === key ? <span className="h-stack gap-1" style={{ fontSize: 11, color: 'var(--primary-soft-fg)', fontWeight: 700 }}><span className="cs-spinner" style={{ width: 12, height: 12 }} />처리 중</span> : <Badge tone={meta.tone}>{meta.label}</Badge>}
                    {canJoin && <Button size="sm" variant="secondary" onClick={() => onJoin(room.id, team.id)}>참여 수락</Button>}
                    {(st === 'joined' || st === 'host') && <Button size="sm" icon="play" onClick={() => onStart(room.id)}>입장</Button>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

const CSDocPanel = ({ docs }) => (
  <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
    <div className="h-stack between" style={{ padding: '13px 16px', borderBottom: '1px solid var(--border)' }}>
      <span style={{ fontSize: 14, fontWeight: 800 }}>회의 자료</span>
      <Button size="sm" variant="secondary" icon="plus">문서 추가</Button>
    </div>
    {docs.map((doc, i) => {
      const team = csTeam(doc.teamId);
      return (
        <div key={doc.id} className="h-stack between" style={{ padding: '12px 16px', borderBottom: i < docs.length - 1 ? '1px solid var(--border)' : 'none', gap: 12 }}>
          <div className="h-stack gap-3" style={{ minWidth: 0 }}>
            <span style={{ width: 30, height: 30, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: `${team.color}18`, fontSize: 15 }}>{doc.emoji}</span>
            <div style={{ minWidth: 0 }}>
              <div className="u-truncate" style={{ fontSize: 13, fontWeight: 700 }}>{doc.title}</div>
              <div className="u-truncate" style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2 }}>{doc.team} · {doc.type} · {doc.updated}</div>
            </div>
          </div>
          <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)', flexShrink: 0 }}>{doc.status}</span>
        </div>
      );
    })}
  </div>
);

const CSDocPrep = ({ rooms, selectedRoomId, onSelectRoom, onStart, docs, onAddDoc, onUpdateDoc }) => {
  const selectedRoom = rooms.find(room => room.id === selectedRoomId) || rooms[0];
  const roomTeams = CS_TEAMS.filter(team => (selectedRoom.teams[team.id] || 'none') !== 'none');
  const [activeStep, setActiveStep] = useStateCS('select');
  const [selectedTeamId, setSelectedTeamId] = useStateCS(selectedRoom.owner || roomTeams[0]?.id || 'product');
  const [uploading, setUploading] = useStateCS(false);
  const fileRef = useRefCS(null);
  const [draft, setDraft] = useStateCS({
    title: '',
    typeId: 'source',
    agenda: selectedRoom.agendas[0] || '',
    note: '',
  });

  useEffectCS(() => {
    const nextTeam = (selectedRoom.teams[selectedTeamId] || 'none') !== 'none' ? selectedTeamId : (selectedRoom.owner || roomTeams[0]?.id || 'product');
    setSelectedTeamId(nextTeam);
    setDraft(prev => ({ ...prev, agenda: selectedRoom.agendas[0] || '' }));
  }, [selectedRoom.id]);

  const selectedTeam = csTeam(selectedTeamId);
  const roomDocs = docs.filter(doc => doc.roomId === selectedRoom.id);
  const teamDocs = roomDocs.filter(doc => doc.teamId === selectedTeamId);
  const readyTeamIds = new Set(roomDocs.map(doc => doc.teamId));
  const pendingTeams = roomTeams.filter(team => !readyTeamIds.has(team.id));
  const stepIndex = CS_DOC_STEPS.findIndex(step => step.id === activeStep);

  const uploadDoc = (fileName) => {
    if (uploading) return;
    const docTitle = (fileName || draft.title || '').trim();
    if (!docTitle) return;
    const type = CS_DOC_TYPES.find(item => item.id === draft.typeId) || CS_DOC_TYPES[0];
    setUploading(true);
    const t = setTimeout(() => {
      onAddDoc({
        id: `d-${Date.now().toString().slice(-5)}`,
        roomId: selectedRoom.id,
        agenda: draft.agenda || selectedRoom.agendas[0] || '아젠다 미정',
        type: type.label,
        emoji: type.emoji,
        title: docTitle,
        team: selectedTeam.name,
        teamId: selectedTeam.id,
        updated: '방금',
        status: '제출 완료',
        note: draft.note || `${selectedTeam.name} 사전 검토 자료`,
      });
      setDraft(prev => ({ ...prev, title: '', note: '' }));
      setUploading(false);
      setActiveStep('map');
    }, 650);
    return t;
  };

  const handleFile = (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    uploadDoc(file.name);
    event.target.value = '';
  };

  const statusTone = (status) => status === '제출 완료' ? 'success' : status === '검토 필요' ? 'warn' : 'info';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '280px minmax(0, 1fr)', gap: 16, minHeight: 0, height: '100%' }}>
      <div className="v-stack gap-3" style={{ minHeight: 0, overflowY: 'auto' }}>
        <div className="card" style={{ padding: 14 }}>
          <div className="section-title" style={{ marginBottom: 10 }}>문서 준비 단계</div>
          <div className="v-stack gap-2">
            {CS_DOC_STEPS.map((step, index) => {
              const active = activeStep === step.id;
              const done = index < stepIndex;
              return (
                <button key={step.id} onClick={() => setActiveStep(step.id)} style={{
                  width: '100%', display: 'flex', alignItems: 'flex-start', gap: 10, textAlign: 'left',
                  padding: 10, borderRadius: 9, border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                  background: active ? 'var(--primary-soft)' : 'var(--bg-elev-2)', color: 'var(--fg)', fontFamily: 'inherit', cursor: 'pointer',
                }}>
                  <span style={{ width: 22, height: 22, borderRadius: 999, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: done ? 'var(--success)' : active ? 'var(--primary)' : 'var(--bg-inset)', color: done || active ? '#fff' : 'var(--fg-subtle)', fontSize: 11, fontWeight: 800 }}>
                    {done ? <Icon name="check" size={12} color="#fff" /> : index + 1}
                  </span>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 12.5, fontWeight: 800 }}>{step.label}</span>
                    <span style={{ display: 'block', fontSize: 10.8, color: active ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)', lineHeight: 1.45, marginTop: 2 }}>{step.desc}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card" style={{ padding: 14 }}>
          <div className="h-stack between" style={{ marginBottom: 10 }}>
            <div className="section-title">회의실</div>
            <Badge tone={CS_ROOM_STATUS[selectedRoom.status].tone}>{CS_ROOM_STATUS[selectedRoom.status].label}</Badge>
          </div>
          <div className="v-stack gap-2">
            {rooms.map(room => {
              const active = room.id === selectedRoom.id;
              return (
                <button key={room.id} onClick={() => { onSelectRoom(room.id); setActiveStep('select'); }} style={{
                  width: '100%', textAlign: 'left', border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                  background: active ? 'var(--primary-soft)' : 'var(--bg-elev-2)', borderRadius: 8, padding: 10, color: 'var(--fg)', fontFamily: 'inherit', cursor: 'pointer',
                }}>
                  <div className="u-truncate" style={{ fontSize: 12.5, fontWeight: 800 }}>{room.title}</div>
                  <div style={{ fontSize: 10.5, color: active ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)', marginTop: 3 }}>{room.time} · 자료 {docs.filter(doc => doc.roomId === room.id).length}개</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 0, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div className="h-stack between" style={{ padding: '15px 18px', borderBottom: '1px solid var(--border)', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div className="section-title" style={{ marginBottom: 5 }}>문서 준비 · {selectedRoom.title}</div>
            <div className="u-truncate" style={{ fontSize: 13, color: 'var(--fg-muted)' }}>{selectedRoom.topic}</div>
          </div>
          <div className="h-stack gap-2" style={{ flexShrink: 0 }}>
            <Badge tone={pendingTeams.length ? 'warn' : 'success'}>{pendingTeams.length ? `${pendingTeams.length}개 팀 미제출` : '모든 팀 제출'}</Badge>
            <Button size="sm" icon="play" disabled={pendingTeams.length > 0} onClick={() => onStart(selectedRoom.id)}>회의실 입장 가능</Button>
          </div>
        </div>

        <div className="col-scroll" style={{ flex: 1, overflowY: 'auto', padding: 18 }}>
          {activeStep === 'select' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 0.95fr) minmax(300px, 1.05fr)', gap: 16 }}>
              <div>
                <div className="section-title" style={{ marginBottom: 10 }}>참석 팀 문서 제출 현황</div>
                <div className="v-stack gap-2">
                  {roomTeams.map(team => {
                    const count = roomDocs.filter(doc => doc.teamId === team.id).length;
                    const joined = selectedRoom.teams[team.id];
                    return (
                      <button key={team.id} onClick={() => { setSelectedTeamId(team.id); setActiveStep('upload'); }} style={{
                        width: '100%', padding: '12px', borderRadius: 9, border: `1px solid ${selectedTeamId === team.id ? team.color : 'var(--border)'}`,
                        background: selectedTeamId === team.id ? `${team.color}18` : 'var(--bg-elev-2)', fontFamily: 'inherit', color: 'var(--fg)', cursor: 'pointer', textAlign: 'left',
                      }}>
                        <div className="h-stack between" style={{ gap: 10 }}>
                          <div className="h-stack gap-2" style={{ minWidth: 0 }}>
                            <Avatar initials={team.short} color={team.color} size={28} />
                            <div style={{ minWidth: 0 }}>
                              <div className="u-truncate" style={{ fontSize: 13, fontWeight: 800 }}>{team.name}</div>
                              <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2 }}>{csJoin(joined).label} · {team.lead}</div>
                            </div>
                          </div>
                          <Badge tone={count ? 'success' : 'warn'}>{count ? `${count}개 제출` : '대기'}</Badge>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="section-title" style={{ marginBottom: 10 }}>회의 아젠다별 필요 자료</div>
                <div className="v-stack gap-2">
                  {selectedRoom.agendas.map((agenda, i) => {
                    const count = roomDocs.filter(doc => doc.agenda === agenda).length;
                    return (
                      <div key={agenda} style={{ padding: 12, borderRadius: 9, border: '1px solid var(--border)', background: 'var(--bg-inset)' }}>
                        <div className="h-stack between" style={{ gap: 10 }}>
                          <div className="h-stack gap-2" style={{ minWidth: 0 }}>
                            <span style={{ width: 22, height: 22, borderRadius: 999, background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800 }}>{i + 1}</span>
                            <span className="u-truncate" style={{ fontSize: 13, fontWeight: 700 }}>{agenda}</span>
                          </div>
                          <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{count} docs</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeStep === 'upload' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: 16 }}>
              <div className="v-stack gap-4">
                <div>
                  <div className="section-title" style={{ marginBottom: 10 }}>업로드할 팀</div>
                  <div className="h-stack gap-2" style={{ flexWrap: 'wrap' }}>
                    {roomTeams.map(team => (
                      <button key={team.id} onClick={() => setSelectedTeamId(team.id)} style={{
                        height: 32, padding: '0 10px', borderRadius: 999, border: `1px solid ${selectedTeamId === team.id ? team.color : 'var(--border)'}`,
                        background: selectedTeamId === team.id ? `${team.color}18` : 'var(--bg-elev-2)', color: 'var(--fg)', fontFamily: 'inherit', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                      }}>
                        <span style={{ width: 7, height: 7, borderRadius: 999, background: team.color }} />{team.short} {team.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div onClick={() => fileRef.current?.click()} style={{
                  minHeight: 152, border: '1.5px dashed var(--border-strong)', borderRadius: 12, background: 'var(--bg-inset)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', cursor: 'pointer', padding: 22,
                }}>
                  <input ref={fileRef} type="file" onChange={handleFile} style={{ display: 'none' }} />
                  <div>
                    <span style={{ width: 46, height: 46, borderRadius: 14, background: `${selectedTeam.color}1f`, color: selectedTeam.color, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                      <Icon name="attach" size={20} />
                    </span>
                    <div style={{ fontSize: 15, fontWeight: 850, marginBottom: 5 }}>문서를 선택하거나 업로드 영역을 클릭</div>
                    <div style={{ fontSize: 12.5, color: 'var(--fg-muted)' }}>{selectedTeam.name}의 회의 사전 자료로 등록됩니다.</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.8fr', gap: 12 }}>
                  <div>
                    <div className="section-title" style={{ marginBottom: 8 }}>문서 제목</div>
                    <input className="input" value={draft.title} onChange={e => setDraft(prev => ({ ...prev, title: e.target.value }))} placeholder="예: Payment API error matrix" style={{ height: 38 }} />
                  </div>
                  <div>
                    <div className="section-title" style={{ marginBottom: 8 }}>문서 유형</div>
                    <select className="input" value={draft.typeId} onChange={e => setDraft(prev => ({ ...prev, typeId: e.target.value }))} style={{ height: 38 }}>
                      {CS_DOC_TYPES.map(type => <option key={type.id} value={type.id}>{type.emoji} {type.label}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <div className="section-title" style={{ marginBottom: 8 }}>연결 아젠다</div>
                  <select className="input" value={draft.agenda} onChange={e => setDraft(prev => ({ ...prev, agenda: e.target.value }))} style={{ height: 38 }}>
                    {selectedRoom.agendas.map(agenda => <option key={agenda} value={agenda}>{agenda}</option>)}
                  </select>
                </div>
                <div>
                  <div className="section-title" style={{ marginBottom: 8 }}>팀 메모</div>
                  <textarea className="input" value={draft.note} onChange={e => setDraft(prev => ({ ...prev, note: e.target.value }))} placeholder="회의 전에 확인해야 하는 맥락이나 질문을 적어주세요." rows={3} />
                </div>
                <div className="h-stack gap-2">
                  <Button icon={uploading ? null : 'attach'} disabled={uploading || !draft.title.trim()} onClick={() => uploadDoc()}>
                    {uploading ? <span className="h-stack gap-2"><span className="cs-spinner" style={{ width: 13, height: 13 }} />업로드 중</span> : '문서 업로드'}
                  </Button>
                  <Button variant="secondary" icon="plus" onClick={() => uploadDoc(`${selectedTeam.short}_meeting_notes.md`)}>샘플 업로드</Button>
                </div>
              </div>

              <div className="card compact" style={{ padding: 14 }}>
                <div className="section-title" style={{ marginBottom: 10 }}>{selectedTeam.name} 제출 자료</div>
                <div className="v-stack gap-2">
                  {teamDocs.length === 0 ? (
                    <div style={{ padding: 18, borderRadius: 9, background: 'var(--bg-inset)', color: 'var(--fg-subtle)', fontSize: 12.5, textAlign: 'center' }}>아직 제출된 문서가 없습니다.</div>
                  ) : teamDocs.map(doc => (
                    <div key={doc.id} style={{ padding: 10, borderRadius: 9, border: '1px solid var(--border)', background: 'var(--bg-elev-2)' }}>
                      <div className="h-stack gap-2" style={{ marginBottom: 5 }}>
                        <span>{doc.emoji}</span>
                        <div className="u-truncate" style={{ fontSize: 12.5, fontWeight: 800 }}>{doc.title}</div>
                      </div>
                      <div className="u-truncate" style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{doc.agenda}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeStep === 'map' && (
            <div className="v-stack gap-3">
              <div className="h-stack between">
                <div>
                  <div style={{ fontSize: 16, fontWeight: 850 }}>아젠다 매핑</div>
                  <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', marginTop: 3 }}>업로드된 문서를 회의에서 다룰 순서에 맞춰 연결합니다.</div>
                </div>
                <Button size="sm" icon="check" onClick={() => setActiveStep('ready')}>제출 점검으로</Button>
              </div>
              {roomDocs.length === 0 ? (
                <div style={{ padding: 28, textAlign: 'center', color: 'var(--fg-subtle)', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--bg-inset)' }}>매핑할 문서가 없습니다. 먼저 문서를 업로드하세요.</div>
              ) : roomDocs.map(doc => {
                const team = csTeam(doc.teamId);
                return (
                  <div key={doc.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 0.9fr) minmax(260px, 1fr) 130px', gap: 12, alignItems: 'center', padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-elev-2)' }}>
                    <div className="h-stack gap-3" style={{ minWidth: 0 }}>
                      <span style={{ width: 34, height: 34, borderRadius: 9, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: `${team.color}18`, fontSize: 16 }}>{doc.emoji}</span>
                      <div style={{ minWidth: 0 }}>
                        <div className="u-truncate" style={{ fontSize: 13, fontWeight: 800 }}>{doc.title}</div>
                        <div className="u-truncate" style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2 }}>{doc.team} · {doc.type}</div>
                      </div>
                    </div>
                    <select className="input" value={doc.agenda} onChange={e => onUpdateDoc(doc.id, { agenda: e.target.value, status: '제출 완료' })} style={{ height: 36 }}>
                      {selectedRoom.agendas.map(agenda => <option key={agenda} value={agenda}>{agenda}</option>)}
                    </select>
                    <Badge tone={statusTone(doc.status)}>{doc.status}</Badge>
                  </div>
                );
              })}
            </div>
          )}

          {activeStep === 'ready' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 16 }}>
              <div>
                <div className="h-stack between" style={{ marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 850 }}>제출 점검</div>
                    <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', marginTop: 3 }}>참석 팀별 문서가 모두 준비되면 회의실 입장 전 컨텍스트가 고정됩니다.</div>
                  </div>
                  <Badge tone={pendingTeams.length ? 'warn' : 'success'}>{roomDocs.length}개 문서</Badge>
                </div>
                <div className="v-stack gap-2">
                  {roomTeams.map(team => {
                    const teamRoomDocs = roomDocs.filter(doc => doc.teamId === team.id);
                    return (
                      <div key={team.id} className="h-stack between" style={{ padding: '12px 14px', borderRadius: 9, border: `1px solid ${teamRoomDocs.length ? 'var(--border)' : 'var(--warn)'}`, background: teamRoomDocs.length ? 'var(--bg-elev-2)' : 'var(--warn-soft)', gap: 12 }}>
                        <div className="h-stack gap-2" style={{ minWidth: 0 }}>
                          <Avatar initials={team.short} color={team.color} size={28} status={teamRoomDocs.length ? 'active' : 'busy'} />
                          <div style={{ minWidth: 0 }}>
                            <div className="u-truncate" style={{ fontSize: 13, fontWeight: 800 }}>{team.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2 }}>{teamRoomDocs.length ? teamRoomDocs.map(doc => doc.title).join(' · ') : '사전 자료 제출 필요'}</div>
                          </div>
                        </div>
                        <div className="h-stack gap-2">
                          <Badge tone={teamRoomDocs.length ? 'success' : 'warn'}>{teamRoomDocs.length ? `${teamRoomDocs.length}개 제출` : '미제출'}</Badge>
                          {!teamRoomDocs.length && <Button size="sm" variant="secondary" onClick={() => { setSelectedTeamId(team.id); setActiveStep('upload'); }}>업로드</Button>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="card compact" style={{ padding: 14 }}>
                <div className="section-title" style={{ marginBottom: 10 }}>다음 단계</div>
                {[
                  ['1', '누락 팀 자료 요청'],
                  ['2', '문서-아젠다 매핑 잠금'],
                  ['3', '회의실 입장 후 함께보는 문서로 동기화'],
                ].map(([n, text]) => (
                  <div key={n} className="h-stack gap-2" style={{ marginBottom: 9 }}>
                    <span style={{ width: 18, height: 18, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', fontSize: 10, fontWeight: 800 }}>{n}</span>
                    <span style={{ fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.45 }}>{text}</span>
                  </div>
                ))}
                <Button icon="check" disabled={pendingTeams.length > 0} onClick={() => onStart(selectedRoom.id)} style={{ width: '100%', justifyContent: 'center', marginTop: 10 }}>
                  문서 준비 완료
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const CollabSetup = ({ launchDocId, onCancel, onStart }) => {
  const [activeTab, setActiveTab] = useStateCS(launchDocId ? 'create' : 'rooms');
  const [rooms, setRooms] = useStateCS(CS_ROOMS_INIT);
  const [docs, setDocs] = useStateCS(CS_DOCS);
  const [selectedRoomId, setSelectedRoomId] = useStateCS(CS_ROOMS_INIT[0].id);
  const [joiningKey, setJoiningKey] = useStateCS(null);
  const [publishing, setPublishing] = useStateCS(false);
  const timers = useRefCS([]);
  useEffectCS(() => () => timers.current.forEach(clearTimeout), []);

  const [draft, setDraft] = useStateCS({
    title: launchDocId ? 'Active Docs 기반 신규 회의' : 'Payment API 사양 정렬',
    topic: '회의에서 맞춰야 하는 요구사항, API 계약, QA 기준을 하나의 작업 분배 기준으로 정리합니다.',
    time: '오늘 15:30',
    source: launchDocId ? `Active Docs · ${launchDocId}` : 'Sprint Notes · 2026-W22',
    agendas: ['논의 범위와 결정 필요 항목 확인', '팀별 블로킹 조건 공유', '회의 후 생성할 미션 확정'],
    teamIds: ['product', 'platform', 'backend', 'qa'],
  });

  const stats = useMemoCS(() => {
    const forming = rooms.filter(r => r.status === 'forming' || r.status === 'scheduled').length;
    const live = rooms.filter(r => r.status === 'live').length;
    const pendingTeams = rooms.reduce((sum, room) => sum + Object.values(room.teams).filter(st => st === 'required' || st === 'requested' || st === 'invited').length, 0);
    const readyDocTeams = new Set(docs.map(doc => `${doc.roomId}:${doc.teamId}`));
    const missingDocs = rooms.reduce((sum, room) => {
      const participants = Object.entries(room.teams).filter(([, st]) => st !== 'none');
      return sum + participants.filter(([teamId]) => !readyDocTeams.has(`${room.id}:${teamId}`)).length;
    }, 0);
    return { total: rooms.length, forming, live, pendingTeams, missingDocs };
  }, [rooms, docs]);

  const acceptJoin = (roomId, teamId) => {
    const key = `${roomId}:${teamId}`;
    if (joiningKey) return;
    setJoiningKey(key);
    const t = setTimeout(() => {
      setRooms(prev => prev.map(room => {
        if (room.id !== roomId) return room;
        const nextTeams = { ...room.teams, [teamId]: 'joined' };
        const requiredLeft = Object.values(nextTeams).some(st => st === 'required' || st === 'requested' || st === 'invited');
        return { ...room, teams: nextTeams, status: room.status === 'forming' && !requiredLeft ? 'ready' : room.status };
      }));
      setJoiningKey(null);
    }, 900);
    timers.current.push(t);
  };

  const publishRoom = () => {
    if (!draft.title.trim() || draft.teamIds.length === 0 || publishing) return;
    setPublishing(true);
    const t = setTimeout(() => {
      const owner = draft.teamIds[0] || 'product';
      const next = {
        id: `room-${Date.now().toString().slice(-4)}`,
        title: draft.title.trim(),
        topic: draft.topic.trim() || '회의 주제가 아직 작성되지 않았습니다.',
        status: 'forming',
        time: draft.time.trim() || '시간 미정',
        owner,
        source: draft.source.trim() || '직접 생성',
        agendas: draft.agendas.map(a => a.trim()).filter(Boolean).length ? draft.agendas.map(a => a.trim()).filter(Boolean) : ['아젠다 미정'],
        teams: CS_TEAMS.reduce((acc, team) => {
          acc[team.id] = draft.teamIds.includes(team.id) ? (team.id === owner ? 'host' : 'invited') : 'none';
          return acc;
        }, {}),
        docs: 0,
        unread: draft.teamIds.length - 1,
      };
      setRooms(prev => [next, ...prev]);
      setSelectedRoomId(next.id);
      setActiveTab('prep');
      setPublishing(false);
    }, 900);
    timers.current.push(t);
  };

  const addDoc = (doc) => {
    setDocs(prev => [doc, ...prev]);
    setRooms(prev => prev.map(room => room.id === doc.roomId ? { ...room, docs: room.docs + 1, unread: room.unread + 1 } : room));
  };

  const updateDoc = (docId, patch) => {
    setDocs(prev => prev.map(doc => doc.id === docId ? { ...doc, ...patch, updated: '방금' } : doc));
  };

  const openRoom = (roomId) => {
    setSelectedRoomId(roomId);
    onStart?.();
  };

  const openPrep = (roomId) => {
    setSelectedRoomId(roomId);
    setActiveTab('prep');
  };

  return (
    <div className="v-stack gap-5" style={{ height: '100%', minHeight: 0, overflowY: 'auto' }}>
      <div className="h-stack between" style={{ alignItems: 'flex-start', gap: 18, flexShrink: 0 }}>
        <div className="h-stack gap-2" style={{ alignItems: 'flex-start' }}>
          <button onClick={onCancel} className="icon-btn" title="대시보드로 돌아가기" style={{ marginTop: 2 }}><Icon name="chevron" size={15} style={{ transform: 'rotate(180deg)' }} /></button>
          <div>
            <div className="h-stack gap-2">
              <Icon name="users" size={20} color="var(--primary)" />
              <h2 style={{ fontSize: 23, fontWeight: 800, letterSpacing: '-0.02em' }}>회의실 준비</h2>
            </div>
            <div style={{ color: 'var(--fg-muted)', fontSize: 13.5, marginTop: 4 }}>
              주제와 아젠다를 설정하고, 팀별 참여 큐를 통해 비동기로 회의실 입장을 준비합니다.
            </div>
          </div>
        </div>
        <div className="h-stack gap-2">
          <Button variant="secondary" icon="plus" onClick={() => setActiveTab('create')}>회의실 생성</Button>
          <Button icon="play" onClick={() => openRoom(selectedRoomId)}>선택 회의 입장</Button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, flexShrink: 0 }}>
        <CSStat icon="grid" label="회의실" value={`${stats.total}개`} sub={`준비/예약 ${stats.forming}개`} />
        <CSStat icon="activity" label="진행 중" value={`${stats.live}개`} sub="실시간 협업 회의" tone="danger" />
        <CSStat icon="users" label="응답 대기" value={`${stats.pendingTeams}건`} sub="팀별 비동기 참여 요청" tone="warn" />
        <CSStat icon="file" label="문서 준비" value={`${docs.length}개`} sub={stats.missingDocs ? `${stats.missingDocs}개 팀 자료 대기` : '모든 팀 자료 제출'} tone="info" />
      </div>

      <div className="h-stack between" style={{ gap: 12, flexShrink: 0 }}>
        <div className="h-stack gap-2" style={{ flexWrap: 'wrap' }}>
          <CSTab id="rooms" active={activeTab === 'rooms'} icon="grid" onClick={setActiveTab}>회의실 목록</CSTab>
          <CSTab id="create" active={activeTab === 'create'} icon="plus" onClick={setActiveTab}>새 회의 준비</CSTab>
          <CSTab id="prep" active={activeTab === 'prep'} icon="attach" onClick={setActiveTab}>문서 준비</CSTab>
          <CSTab id="queue" active={activeTab === 'queue'} icon="users" onClick={setActiveTab}>팀 참여 큐</CSTab>
        </div>
        <span style={{ fontSize: 11.5, color: 'var(--fg-subtle)' }}>TEAM / Collaborate</span>
      </div>

      <div style={{ flex: 1, minHeight: 0, height: '100%' }}>
        {activeTab === 'rooms' && (
          <CSRoomList
            rooms={rooms}
            selectedRoomId={selectedRoomId}
            joiningKey={joiningKey}
            onSelect={setSelectedRoomId}
            onJoin={acceptJoin}
            onStart={openRoom}
            onPrepare={openPrep}
          />
        )}
        {activeTab === 'create' && <CSCreateRoom draft={draft} setDraft={setDraft} onPublish={publishRoom} publishing={publishing} />}
        {activeTab === 'prep' && (
          <CSDocPrep
            rooms={rooms}
            selectedRoomId={selectedRoomId}
            onSelectRoom={setSelectedRoomId}
            onStart={openRoom}
            docs={docs}
            onAddDoc={addDoc}
            onUpdateDoc={updateDoc}
          />
        )}
        {activeTab === 'queue' && <CSTeamQueue rooms={rooms} joiningKey={joiningKey} onJoin={acceptJoin} onStart={openRoom} />}
      </div>
    </div>
  );
};

Object.assign(window, { CollabSetup });
