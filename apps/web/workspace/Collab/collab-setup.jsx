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
{ id: 'security', name: 'Security', short: 'SC', color: '#C77DBB', lead: '한유리', lang: '한국어' }];


const CS_ROOM_STATUS = {
  forming: { label: '참여 수락 중', tone: 'warn' },
  ready: { label: '입장 가능', tone: 'success' },
  live: { label: '진행 중', tone: 'danger' },
  scheduled: { label: '예약됨', tone: 'info' }
};

const CS_JOIN_STATUS = {
  host: { label: '호스트', tone: 'primary' },
  joined: { label: '참여 확정', tone: 'success' },
  invited: { label: '초대 발송', tone: 'info' },
  requested: { label: '참여 요청됨', tone: 'warn' },
  required: { label: '참석 필요', tone: 'danger' },
  optional: { label: '선택 참석', tone: 'neutral' },
  none: { label: '대상 아님', tone: 'neutral' }
};

// ACTIVE DOCS mock (참조: notion-dashboard.jsx 문서 데이터)
const CS_ACTIVE_DOCS = [
{ id: 'ad1', title: 'Sprint Notes · 2026-W22', type: 'Notion', updated: '오늘 1:24',
  preview: '이번 스프린트는 결제 모듈 v2와 온보딩 리워크가 핵심. PG는 토스 메인 / Stripe fallback으로 합의됨.\n\n· 결제 모듈 PRD 섹션 3 보강\n· 토스 SDK 하이브리드 통합 스파이크\n· 결제 실패 시나리오 6종 QA 작성' },
{ id: 'ad2', title: '결제 모듈 PRD v0.2', type: 'PRD', updated: '어제 6:12',
  preview: 'v0.2는 토스 메인 + Stripe fallback 결정 반영본.\n\n결제 흐름: 장바구니 → 결제 페이지\n\n미정: 에러 케이스 6종 명세 추가, 국제 카드 분기 알고리즘' },
{ id: 'ad3', title: 'API Spec v2.1 변경점', type: 'Spec', updated: '2일 전',
  preview: '주요 변경:\n· POST /pay: Idempotency-Key 헤더 필수\n· GET /pay/{id}: PENDING 상태 추가\n· webhook: signature v2 적용' },
{ id: 'ad4', title: 'QA 시나리오 초안', type: 'QA', updated: '3일 전',
  preview: '네트워크 단절, 중복 결제, 카드사 오류 케이스 초안.\n\n· 정상 결제 후 영수증 발급\n· 카드사 거절 후 대체 수단 안내\n· 네트워크 단절 후 상태 폴링' }];


// 스텝 편집 초기 데이터
const CS_STEPS_INIT = [
{ id: 'st1', label: '팀별 참여 초대', desc: '선택 팀에 비동기 초대 발송', active: true, fixed: true },
{ id: 'st2', label: '참여 수락 확인', desc: '팀별 담당자 비동기 수락', active: true, fixed: false },
{ id: 'st3', label: '자료 업로드', desc: '팀별 사전 회의 문서 제출', active: true, fixed: false },
{ id: 'st4', label: '아젠다 매핑', desc: '제출 문서를 논의 항목에 연결', active: true, fixed: false },
{ id: 'st5', label: '문서 상호 검토', desc: '참석 팀 간 교차 검토 요청', active: false, fixed: false },
{ id: 'st6', label: '실시간 번역 설정', desc: '다국어 자동 번역 모드 활성화', active: false, fixed: false },
{ id: 'st7', label: 'AI 회의록 작성', desc: '회의록 자동 작성 에이전트 연결', active: false, fixed: false },
{ id: 'st8', label: '입장 최종 승인', desc: '호스트 수동 승인 후 입장 허가', active: false, fixed: false }];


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
  unread: 3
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
  unread: 1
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
  unread: 0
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
  unread: 8
}];


const CS_DOCS = [
{ id: 'd1', roomId: 'room-pay-01', agenda: 'PRD §3 에러 케이스 4~6 보강 범위', type: '회의 원문', emoji: '📋', title: 'Sprint Notes · W22', team: 'Product Team', teamId: 'product', updated: '오늘 13:24', status: '제출 완료', note: 'PRD 섹션 3 초안과 미정 항목을 포함합니다.' },
{ id: 'd2', roomId: 'room-pay-01', agenda: 'E004~E006 API 스키마 네이밍', type: 'API 사양', emoji: '📄', title: 'Payment API Spec v2', team: 'Platform API', teamId: 'platform', updated: '어제 18:12', status: '검토 필요', note: '에러 코드 네이밍과 응답 예시가 포함되어 있습니다.' },
{ id: 'd3', roomId: 'room-pay-01', agenda: 'QA 시나리오 공동 작성 범위', type: 'QA 초안', emoji: '🧪', title: 'QA Scenario Draft', team: 'QA Team', teamId: 'qa', updated: '2시간 전', status: '초안', note: '네트워크 단절, 중복 결제, 카드사 오류 케이스 초안입니다.' }];


const CS_DOC_TYPES = [
{ id: 'source', label: '회의 원문', emoji: '📋' },
{ id: 'spec', label: 'API 사양', emoji: '📄' },
{ id: 'qa', label: 'QA 초안', emoji: '🧪' },
{ id: 'design', label: '디자인 시안', emoji: '🎨' },
{ id: 'risk', label: '리스크 메모', emoji: '🛡️' }];


const CS_DOC_STEPS = [
{ id: 'select', label: '회의 선택', desc: '자료를 준비할 회의실과 담당 팀 확인' },
{ id: 'upload', label: '문서 업로드', desc: '팀별 사전 검토 자료 등록' },
{ id: 'map', label: '아젠다 매핑', desc: '문서를 논의 항목에 연결' },
{ id: 'ready', label: '제출 점검', desc: '필수 팀 자료 제출 상태 확인' }];


const csTeam = (id) => CS_TEAMS.find((t) => t.id === id) || CS_TEAMS[0];
const csJoin = (status) => CS_JOIN_STATUS[status] || CS_JOIN_STATUS.none;

const CSTab = ({ id, active, icon, children, onClick }) =>
<button onClick={() => onClick(id)} style={{
  height: 34, padding: '0 12px', borderRadius: 8, border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
  background: active ? 'var(--primary-soft)' : 'var(--bg-elev-1)', color: active ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
  fontFamily: 'inherit', fontSize: 12.5, fontWeight: active ? 700 : 500, cursor: 'pointer',
  display: 'inline-flex', alignItems: 'center', gap: 6
}}>
    <Icon name={icon} size={13} color={active ? 'var(--primary)' : 'var(--fg-subtle)'} />
    {children}
  </button>;


const CSStat = ({ icon, label, value, sub, tone = 'primary' }) => {
  const toneColor = typeof TONE_COL !== 'undefined' && TONE_COL[tone] ? TONE_COL[tone] : 'var(--primary)';
  return (
    <div className="card compact" style={{ padding: 14, minWidth: 0 }}>
      <div className="h-stack gap-2" style={{ color: 'var(--fg-muted)', marginBottom: 9 }}>
        <Icon name={icon} size={14} color={toneColor} />
        <span style={{ fontSize: 11.5, fontWeight: 700 }}>{label}</span>
      </div>
      <div className="u-truncate" style={{ fontSize: 18, fontWeight: 800, marginBottom: 3 }}>{value}</div>
      <div className="u-truncate" style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{sub}</div>
    </div>);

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
      fontSize: compact ? 10.5 : 11.5, fontWeight: 600
    }}>
      <span style={{ width: compact ? 6 : 7, height: compact ? 6 : 7, borderRadius: 999, background: team.color, flexShrink: 0 }} />
      {team.short}
      {!compact && <span style={{ color: 'var(--fg-subtle)', fontWeight: 500 }}>{meta.label}</span>}
    </div>);

};

const STATUS_BORDER = {
  forming: 'var(--warn)',
  scheduled: 'var(--border-strong)',
  ready: 'var(--success)',
  live: 'var(--danger)'
};

const CSRoomCard = ({ room, selected, joining, onSelect, onJoin, onStart, onPrepare }) => {
  const teamEntries = Object.entries(room.teams);
  const requiredLeft = teamEntries.filter(([, st]) => st === 'required' || st === 'requested' || st === 'invited').length;
  const joined = teamEntries.filter(([, st]) => st === 'host' || st === 'joined').length;
  const myTeamStatus = room.teams.product || 'none';
  const canMyTeamJoin = myTeamStatus === 'required' || myTeamStatus === 'requested' || myTeamStatus === 'invited' || myTeamStatus === 'optional';
  const borderColor = selected ? 'var(--primary)' : STATUS_BORDER[room.status] || 'var(--border)';
  const hostTeam = CS_TEAMS.find((t) => room.teams[t.id] === 'host') || CS_TEAMS[0];
  const confirmedCount = Object.values(room.teams).filter((st) => st === 'host' || st === 'joined').length;
  const totalCount = Object.values(room.teams).filter((st) => st !== 'none').length;
  const pct = room.status === 'ready' ? 100 : room.status === 'live' ? 85 :
  room.status === 'forming' ? Math.round(confirmedCount / Math.max(totalCount, 1) * 65) :
  20;
  return (
    <div onClick={() => onSelect(room.id)} style={{
      borderRadius: 10, border: `1px solid ${borderColor}`,
      background: selected ? 'var(--primary-soft)' : 'var(--bg-elev-1)', cursor: 'pointer',
      display: 'flex', flexDirection: 'column',
      boxShadow: selected ? 'var(--shadow-sm)' : 'none'
    }}>
      {/* 타이틀 + 주관 팀 + 상태 */}
      <div style={{ padding: '13px 15px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="u-truncate" style={{ fontSize: 14, fontWeight: 800, marginBottom: 6 }}>{room.title}</div>
          <div className="h-stack gap-2" style={{ flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 20, padding: '0 8px', borderRadius: 999, background: `${hostTeam.color}1A`, border: `1px solid ${hostTeam.color}33`, fontSize: 11, fontWeight: 700, color: hostTeam.color }}>
              <span style={{ width: 5, height: 5, borderRadius: 999, background: hostTeam.color }} />
              {hostTeam.name}
            </span>
            <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>{room.time}</span>
          </div>
        </div>
        <span style={{ fontSize: 11, fontWeight: 600, color: STATUS_BORDER[room.status] || 'var(--fg-subtle)', whiteSpace: 'nowrap', marginTop: 2, flexShrink: 0 }}>
          {CS_ROOM_STATUS[room.status]?.label}
        </span>
      </div>
      {/* 진행률 바 */}
      <div style={{ padding: '10px 15px 0' }}>
        <div className="h-stack between" style={{ marginBottom: 4 }}>
          <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>준비 진행률</span>
          <span style={{ fontSize: 10.5, fontWeight: 700, color: STATUS_BORDER[room.status] || 'var(--fg-subtle)' }}>{pct}%</span>
        </div>
        <div style={{ height: 3, borderRadius: 2, background: 'var(--bg-inset)' }}>
          <div style={{ height: '100%', width: `${pct}%`, borderRadius: 2, background: STATUS_BORDER[room.status] || 'var(--primary)', transition: 'width 300ms' }} />
        </div>
      </div>
      {/* 아젠다 목록 */}
      {room.agendas?.length > 0 &&
      <div style={{ padding: '10px 15px 0' }}>
          <div style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--fg-subtle)', marginBottom: 5, letterSpacing: '0.06em', textTransform: 'uppercase' }}>아젠다</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {room.agendas.slice(0, 3).map((a, i) =>
          <div key={i} className="h-stack gap-2" style={{ padding: '5px 8px', borderRadius: 6, background: 'var(--bg-elev-2)', border: '1px solid var(--border)' }}>
                <span style={{ width: 14, height: 14, borderRadius: 999, flexShrink: 0, background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 8.5, fontWeight: 800 }}>{i + 1}</span>
                <span className="u-truncate" style={{ fontSize: 11.5, color: 'var(--fg-muted)' }}>{a}</span>
              </div>
          )}
          </div>
        </div>
      }
      {/* 하단 메타 + 버튼 */}
      <div className="h-stack between" style={{ padding: '10px 15px 13px', marginTop: 6 }}>
        <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{confirmedCount}개 팀 · {room.docs}개 문서</span>
        {joining ?
        <span className="h-stack gap-1" style={{ fontSize: 11, color: 'var(--primary-soft-fg)', fontWeight: 700 }}>
            <span className="cs-spinner" style={{ width: 12, height: 12 }} />참여 중
          </span> :
        canMyTeamJoin ?
        <Button size="sm" icon="users" onClick={(e) => {e.stopPropagation();onJoin(room.id, 'product');}}>참가 신청</Button> :
        room.status === 'live' || room.status === 'ready' ?
        <Button size="sm" icon="play" onClick={(e) => {e.stopPropagation();onStart(room.id);}}>회의실 입장</Button> :
        myTeamStatus === 'host' ?
        <Button size="sm" icon="settings" onClick={(e) => {e.stopPropagation();onHostDash?.(room.id);}}>회의 준비</Button> :
        myTeamStatus === 'joined' ?
        <Button size="sm" variant="secondary" icon="attach" onClick={(e) => {e.stopPropagation();onPrepare(room.id);}}>자료 준비</Button> :
        <div style={{ height: 28 }} />}
      </div>
    </div>);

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
            {room.agendas.map((agenda, i) =>
            <div key={agenda} className="h-stack gap-3" style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--bg-elev-2)', border: '1px solid var(--border)' }}>
                <span style={{ width: 20, height: 20, borderRadius: 999, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', fontSize: 10.5, fontWeight: 800 }}>{i + 1}</span>
                <span style={{ fontSize: 13, lineHeight: 1.5 }}>{agenda}</span>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="h-stack between" style={{ marginBottom: 9 }}>
            <div className="section-title">팀별 참여 상태</div>
            <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>비동기 수락</span>
          </div>
          <div className="v-stack gap-2">
            {CS_TEAMS.map((team) => {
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
                </div>);

            })}
          </div>
        </div>
      </div>
    </div>);

};

const CSRoomList = ({ rooms, selectedRoomId, joiningKey, onSelect, onJoin, onStart, onPrepare, onHostDash }) => {
  return (
    <div className="v-stack gap-3" style={{ minHeight: 0, height: '100%' }}>

      <div style={{
        minHeight: 0,
        overflowY: 'auto',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        gap: 14,
        alignContent: 'start',
        paddingRight: 2
      }}>
        {rooms.map((room) =>
        <CSRoomCard
          key={room.id}
          room={room}
          selected={room.id === selectedRoomId}
          joining={joiningKey?.startsWith(`${room.id}:`)}
          onSelect={onSelect}
          onJoin={onJoin}
          onStart={onStart}
          onPrepare={onPrepare}
          onHostDash={onHostDash} />

        )}
      </div>
    </div>);

};

const CSCreateRoom = ({ draft, setDraft, onPublish, publishing }) => {
  const [steps, setSteps] = useStateCS(CS_STEPS_INIT);
  const toggleTeam = (id) => {
    setDraft((prev) => {
      const has = prev.teamIds.includes(id);
      return { ...prev, teamIds: has ? prev.teamIds.filter((t) => t !== id) : [...prev.teamIds, id] };
    });
  };
  const addAgenda = () => setDraft((prev) => ({ ...prev, agendas: [...prev.agendas, ''] }));
  const updateAgenda = (idx, value) => setDraft((prev) => ({ ...prev, agendas: prev.agendas.map((a, i) => i === idx ? value : a) }));
  const removeAgenda = (idx) => setDraft((prev) => ({ ...prev, agendas: prev.agendas.filter((_, i) => i !== idx) }));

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
            <input className="input" value={draft.title} onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))} placeholder="예: Payment API 사양 정렬" style={{ height: 40, fontSize: 14, fontWeight: 700 }} />
          </div>
          <div>
            <div className="section-title" style={{ marginBottom: 8 }}>회의 주제</div>
            <textarea className="input" value={draft.topic} onChange={(e) => setDraft((prev) => ({ ...prev, topic: e.target.value }))} placeholder="회의에서 맞춰야 하는 결정 범위와 배경을 적어주세요." rows={4} style={{ minHeight: 96 }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <div className="section-title" style={{ marginBottom: 8 }}>시간</div>
              <input className="input" value={draft.time} onChange={(e) => setDraft((prev) => ({ ...prev, time: e.target.value }))} placeholder="오늘 15:30" />
            </div>
            <div>
              <div className="section-title" style={{ marginBottom: 8 }}>출처 문서</div>
              <input className="input" value={draft.source} onChange={(e) => setDraft((prev) => ({ ...prev, source: e.target.value }))} placeholder="Sprint Notes · W22" />
            </div>
          </div>

          <div>
            <div className="h-stack between" style={{ marginBottom: 8 }}>
              <div className="section-title">아젠다</div>
              <button onClick={addAgenda} style={{ height: 24, padding: '0 8px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-elev-2)', color: 'var(--fg-muted)', fontFamily: 'inherit', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="plus" size={11} />추가</button>
            </div>
            <div className="v-stack gap-2">
              {draft.agendas.map((agenda, idx) =>
              <div key={idx} className="h-stack gap-2">
                  <span style={{ width: 24, height: 24, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-inset)', color: 'var(--fg-subtle)', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>{idx + 1}</span>
                  <input className="input" value={agenda} onChange={(e) => updateAgenda(idx, e.target.value)} placeholder="아젠다 입력" style={{ height: 34 }} />
                  {draft.agendas.length > 1 && <button onClick={() => removeAgenda(idx)} className="icon-btn" style={{ width: 30, height: 30 }}><Icon name="x" size={12} /></button>}
                </div>
              )}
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
            {CS_TEAMS.map((team) => {
              const on = draft.teamIds.includes(team.id);
              return (
                <button key={team.id} onClick={() => toggleTeam(team.id)} className="h-stack between" style={{
                  width: '100%', padding: '10px 12px', borderRadius: 8, border: `1px solid ${on ? team.color : 'var(--border)'}`,
                  background: on ? `${team.color}18` : 'var(--bg-elev-2)', color: 'var(--fg)', fontFamily: 'inherit', cursor: 'pointer', gap: 10
                }}>
                  <div className="h-stack gap-2" style={{ minWidth: 0 }}>
                    <Avatar initials={team.short} color={team.color} size={26} />
                    <div style={{ textAlign: 'left', minWidth: 0 }}>
                      <div className="u-truncate" style={{ fontSize: 12.5, fontWeight: 700 }}>{team.name}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)', marginTop: 1 }}>{team.lead} · {team.lang}</div>
                    </div>
                  </div>
                  <span style={{ width: 18, height: 18, borderRadius: 999, border: `1.5px solid ${on ? team.color : 'var(--border-strong)'}`, background: on ? team.color : 'transparent', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{on && <Icon name="check" size={11} color="#fff" />}</span>
                </button>);

            })}
          </div>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <div className="h-stack between" style={{ marginBottom: 12 }}>
            <div className="section-title">진행 스텝 설정</div>
            <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{steps.filter((s) => s.active).length}/{steps.length} 활성</span>
          </div>

          {/* C안: 플로우 다이어그램 */}
          <div style={{ overflowX: 'auto', marginBottom: 14, paddingBottom: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 0, minWidth: 'max-content' }}>
              {steps.filter((s) => s.active).map((step, i, arr) =>
              <React.Fragment key={step.id}>
                  <div style={{
                  padding: '6px 11px', borderRadius: 7, textAlign: 'center', minWidth: 90,
                  border: `1px solid ${i === 0 ? 'var(--primary)' : 'var(--border)'}`,
                  background: i === 0 ? 'var(--primary-soft)' : 'var(--bg-elev-2)'
                }}>
                    <div style={{ fontSize: 9.5, color: 'var(--fg-subtle)', marginBottom: 1 }}>Step {i + 1}</div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: i === 0 ? 'var(--primary-soft-fg)' : 'var(--fg)', whiteSpace: 'nowrap' }}>{step.label}</div>
                  </div>
                  {i < arr.length - 1 && <div style={{ color: 'var(--fg-subtle)', fontSize: 11, padding: '0 3px', flexShrink: 0 }}>→</div>}
                </React.Fragment>
              )}
            </div>
          </div>

          {/* B안: 카드 + 토글 + 순서 변경 */}
          <div className="v-stack gap-2" style={{ marginBottom: 12 }}>
            {steps.map((step, i) =>
            <div key={step.id} style={{
              display: 'flex', gap: 8, alignItems: 'center', padding: '8px 10px',
              borderRadius: 8, border: `1px solid ${step.active ? 'var(--border)' : 'var(--border)'}`,
              background: step.active ? 'var(--bg-elev-2)' : 'var(--bg-inset)',
              opacity: step.active ? 1 : 0.55
            }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <button onClick={() => {if (i === 0) return;const n = [...steps];[n[i], n[i - 1]] = [n[i - 1], n[i]];setSteps(n);}} style={{ background: 'none', border: 'none', cursor: i === 0 ? 'default' : 'pointer', padding: '1px 3px', color: 'var(--fg-subtle)', lineHeight: 1, fontSize: 9, opacity: i === 0 ? 0.3 : 1 }}>▲</button>
                  <button onClick={() => {if (i === steps.length - 1) return;const n = [...steps];[n[i], n[i + 1]] = [n[i + 1], n[i]];setSteps(n);}} style={{ background: 'none', border: 'none', cursor: i === steps.length - 1 ? 'default' : 'pointer', padding: '1px 3px', color: 'var(--fg-subtle)', lineHeight: 1, fontSize: 9, opacity: i === steps.length - 1 ? 0.3 : 1 }}>▼</button>
                </div>
                <span style={{ width: 18, height: 18, borderRadius: 999, flexShrink: 0, background: step.active ? 'var(--primary-soft)' : 'var(--bg-elev-1)', color: step.active ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 9.5, fontWeight: 800 }}>{i + 1}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>{step.label}</div>
                  <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 1 }}>{step.desc}</div>
                </div>
                {step.fixed ?
              <span style={{ fontSize: 10, color: 'var(--fg-subtle)', padding: '2px 7px', borderRadius: 4, border: '1px solid var(--border)' }}>필수</span> :
              <div onClick={() => setSteps((prev) => prev.map((s) => s.id === step.id ? { ...s, active: !s.active } : s))} style={{ cursor: 'pointer' }}>
                      <div style={{ width: 28, height: 16, borderRadius: 999, background: step.active ? 'var(--primary)' : 'var(--bg-elev-1)', border: '1px solid var(--border)', position: 'relative', transition: 'background 150ms' }}>
                        <div style={{ width: 10, height: 10, borderRadius: 999, background: '#fff', position: 'absolute', top: 2, left: step.active ? 15 : 3, transition: 'left 150ms', boxShadow: '0 1px 2px rgba(0,0,0,0.3)' }} />
                      </div>
                    </div>
              }
              </div>
            )}
          </div>

          <Button icon={publishing ? null : 'send'} disabled={!draft.title.trim() || draft.teamIds.length === 0 || publishing} onClick={onPublish} style={{ width: '100%', justifyContent: 'center' }}>
            {publishing ? <span className="h-stack gap-2"><span className="cs-spinner" style={{ width: 13, height: 13 }} />회의실 생성 중</span> : '회의실 생성'}
          </Button>
        </div>
      </div>
    </div>);

};

const CSTeamQueue = ({ rooms, joiningKey, onJoin, onStart }) => {
  const queueRows = CS_TEAMS.map((team) => {
    const targets = rooms.filter((room) => {
      const st = room.teams[team.id];
      return st && st !== 'none';
    });
    return { team, targets };
  });

  return (
    <div className="v-stack gap-4">
      {queueRows.map(({ team, targets }) =>
      <div key={team.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="h-stack between" style={{ padding: '13px 16px', borderBottom: '1px solid var(--border)' }}>
            <div className="h-stack gap-2">
              <Avatar initials={team.short} color={team.color} size={28} />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800 }}>{team.name}</div>
                <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 1 }}>{team.lead} · 참여해야 할 회의 {targets.length}개</div>
              </div>
            </div>
            <Badge tone={targets.some((room) => room.teams[team.id] === 'required') ? 'danger' : 'info'}>{targets.length} rooms</Badge>
          </div>
          <div>
            {targets.length === 0 ?
          <div style={{ padding: 18, color: 'var(--fg-subtle)', fontSize: 12.5, textAlign: 'center' }}>현재 참여할 회의가 없습니다.</div> :
          targets.map((room, i) => {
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
                </div>);

          })}
          </div>
        </div>
      )}
    </div>);

};

const CSDocPanel = ({ docs }) =>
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
        </div>);

  })}
  </div>;


/* ━━ ACTIVE DOCS 선택 (A안: Split Panel) ━━ */
const CSActiveDocsPicker = ({ agendas, docs, onAddDoc, roomId, selectedTeam }) => {
  const { useState: useSt } = React;
  const [selDocId, setSelDocId] = useSt(CS_ACTIVE_DOCS[0]?.id || null);
  const [uploading, setUploading] = useSt(false);
  const selDoc = CS_ACTIVE_DOCS.find((d) => d.id === selDocId);
  const alreadyAdded = new Set(docs.filter((d) => d.teamId === selectedTeam.id).map((d) => d.title));

  const addDoc = () => {
    if (!selDoc || uploading) return;
    setUploading(true);
    setTimeout(() => {
      onAddDoc({
        id: `d-${Date.now().toString().slice(-5)}`,
        roomId,
        agenda: agendas[0] || '아젠다 미정',
        type: selDoc.type,
        emoji: '📄',
        title: selDoc.title,
        team: selectedTeam.name,
        teamId: selectedTeam.id,
        updated: '방금',
        status: '검토 대기',
        note: '',
        size: '—'
      });
      setUploading(false);
    }, 500);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '190px 1fr', gap: 0, border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', flexShrink: 0 }}>
      {/* Doc list */}
      <div style={{ borderRight: '1px solid var(--border)', background: 'var(--bg-elev-2)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '9px 12px', borderBottom: '1px solid var(--border)' }}>
          <div className="section-title" style={{ fontSize: 10 }}>ACTIVE DOCS</div>
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {CS_ACTIVE_DOCS.map((d) => {
            const active = selDocId === d.id;
            const added = alreadyAdded.has(d.title);
            const typeColors = { Notion: '#8E97E8', PRD: '#4C8DF6', Spec: '#5BA86B', QA: '#E5A23A' };
            const tc = typeColors[d.type] || '#6B7280';
            return (
              <button key={d.id} onClick={() => setSelDocId(d.id)} style={{
                width: '100%', textAlign: 'left', padding: '8px 10px',
                borderBottom: '1px solid var(--border)',
                background: active ? 'var(--primary-soft)' : 'transparent',
                border: 'none', borderBottom: '1px solid var(--border)',
                cursor: 'pointer', fontFamily: 'inherit'
              }}>
                <div className="h-stack gap-2">
                  <div style={{ width: 24, height: 24, borderRadius: 6, flexShrink: 0, background: `${tc}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8.5, fontWeight: 800, color: tc }}>{d.type?.slice(0, 2)}</div>
                  <div style={{ minWidth: 0 }}>
                    <div className="u-truncate" style={{ fontSize: 12, fontWeight: active ? 700 : 500, color: active ? 'var(--primary-soft-fg)' : 'var(--fg)' }}>{d.title}</div>
                    <div style={{ fontSize: 10, color: 'var(--fg-subtle)', marginTop: 1 }}>{d.updated}{added ? ' · 추가됨' : ''}</div>
                  </div>
                </div>
              </button>);

          })}
        </div>
      </div>
      {/* Preview */}
      <div style={{ background: 'var(--bg-elev-1)', display: 'flex', flexDirection: 'column' }}>
        <div className="h-stack between" style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <div className="u-truncate" style={{ fontSize: 13, fontWeight: 800 }}>{selDoc?.title}</div>
            <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 1 }}>{selDoc?.type} · {selDoc?.updated}</div>
          </div>
          <Button size="sm" disabled={uploading || !selDoc || alreadyAdded.has(selDoc?.title)} onClick={addDoc}>
            {uploading ? '추가 중' : '회의에 추가'}
          </Button>
        </div>
        <div style={{ flex: 1, padding: 14, overflowY: 'auto' }}>
          <pre style={{ fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.75, whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0 }}>{selDoc?.preview}</pre>
        </div>
      </div>
    </div>);

};

/* ━━ 제출 문서 목록 (C안: Table) ━━ */
const CSDocTable = ({ docs, agendas, onUpdateDoc }) => {
  if (docs.length === 0) return (
    <div style={{ padding: '16px 14px', textAlign: 'center', color: 'var(--fg-subtle)', fontSize: 12.5, border: '1px solid var(--border)', borderRadius: 10 }}>
      아직 제출된 문서가 없습니다.
    </div>);

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-elev-2)' }}>
            {['문서명', '유형', '아젠다', '상태'].map((h) =>
            <th key={h} style={{ padding: '7px 12px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: 'var(--fg-subtle)', letterSpacing: '0.05em', whiteSpace: 'nowrap', textTransform: 'uppercase' }}>{h}</th>
            )}
          </tr>
        </thead>
        <tbody>
          {docs.map((doc, i) =>
          <tr key={doc.id} style={{ borderBottom: i < docs.length - 1 ? '1px solid var(--border)' : 'none', background: 'var(--bg-elev-1)' }}>
              <td style={{ padding: '9px 12px' }}>
                <div className="h-stack gap-2">
                  <Icon name="file" size={13} color="var(--fg-subtle)" />
                  <span className="u-truncate" style={{ fontSize: 12.5, fontWeight: 600, maxWidth: 180 }}>{doc.title}</span>
                </div>
              </td>
              <td style={{ padding: '9px 12px', fontSize: 11.5, color: 'var(--fg-muted)', whiteSpace: 'nowrap' }}>{doc.type}</td>
              <td style={{ padding: '9px 12px' }}>
                <select className="input" value={doc.agenda} onChange={(e) => onUpdateDoc(doc.id, { agenda: e.target.value, status: '연결됨' })}
              style={{ height: 26, fontSize: 11.5, padding: '0 8px', minWidth: 160 }}>
                  {agendas.map((a) => <option key={a} value={a}>{a.slice(0, 28)}{a.length > 28 ? '…' : ''}</option>)}
                </select>
              </td>
              <td style={{ padding: '9px 12px', fontSize: 11, color: doc.status === '연결됨' ? 'var(--success)' : 'var(--fg-subtle)', whiteSpace: 'nowrap', fontWeight: doc.status === '연결됨' ? 700 : 400 }}>
                {doc.status}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>);

};

/* ━━ CSDocPrep: ACTIVE DOCS 선택 + 제출 문서 목록 ━━ */
const CSDocPrep = ({ rooms, selectedRoomId, onSelectRoom, onStart, docs, onAddDoc, onUpdateDoc }) => {
  const selectedRoom = rooms.find((room) => room.id === selectedRoomId) || rooms[0];
  const roomTeams = CS_TEAMS.filter((team) => {
    const st = selectedRoom.teams[team.id];
    return st === 'host' || st === 'joined';
  });
  const [selectedTeamId, setSelectedTeamId] = useStateCS(selectedRoom.owner || roomTeams[0]?.id || 'product');
  const selectedTeam = CS_TEAMS.find((t) => t.id === selectedTeamId) || CS_TEAMS[0];
  const roomDocs = docs.filter((d) => d.roomId === selectedRoom.id);
  const teamDocs = roomDocs.filter((d) => d.teamId === selectedTeamId);
  const pendingTeams = roomTeams.filter((t) => !roomDocs.some((d) => d.teamId === t.id));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: 14, height: '100%', minHeight: 0 }}>
      {/* 팀 목록 */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
          <div className="section-title">참가 확정 팀</div>
          <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2 }}>팀을 선택해 자료를 관리합니다.</div>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
          {roomTeams.map((team) => {
            const joinStatus = selectedRoom.teams[team.id];
            const tDocs = roomDocs.filter((d) => d.teamId === team.id);
            const active = selectedTeamId === team.id;
            return (
              <button key={team.id} onClick={() => setSelectedTeamId(team.id)} style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 9,
                padding: '9px 10px', borderRadius: 8,
                border: `1px solid ${active ? 'var(--primary)' : 'transparent'}`,
                background: active ? 'var(--primary-soft)' : 'transparent',
                color: 'var(--fg)', fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left', marginBottom: 2
              }}>
                <Avatar initials={team.short} color={team.color} size={26} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="u-truncate" style={{ fontSize: 12.5, fontWeight: 700 }}>{team.name}</div>
                  <div style={{ fontSize: 10.5, color: active ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)', marginTop: 1 }}>
                    {joinStatus === 'host' ? '호스트' : '참가 확정'} · {tDocs.length}개
                  </div>
                </div>
                {tDocs.length > 0 && <Icon name="check" size={12} color="var(--success)" />}
              </button>);

          })}
        </div>
      </div>

      {/* 우측: ACTIVE DOCS + 제출 문서 */}
      <div className="v-stack gap-3" style={{ minHeight: 0, overflowY: 'auto' }}>
        <div>
          <div className="h-stack between" style={{ marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800 }}>{selectedTeam.name} 문서 선택</div>
              <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginTop: 1 }}>팀의 ACTIVE DOCS에서 회의 참고 문서를 선택합니다.</div>
            </div>
          </div>
          <CSActiveDocsPicker
            agendas={selectedRoom.agendas}
            docs={docs}
            onAddDoc={onAddDoc}
            roomId={selectedRoom.id}
            selectedTeam={selectedTeam} />
          
        </div>

        {/* 제출 문서 테이블 */}
        <div>
          <div className="h-stack between" style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>제출 문서</div>
            <span style={{ fontSize: 11.5, color: pendingTeams.length ? 'var(--warn)' : 'var(--success)', fontWeight: 600 }}>
              {pendingTeams.length ? `${pendingTeams.length}개 팀 미제출` : '모든 팀 제출 완료'}
            </span>
          </div>
          <CSDocTable docs={teamDocs} agendas={selectedRoom.agendas} onUpdateDoc={onUpdateDoc} />
        </div>
      </div>
    </div>);

};

/* ━━ Host 운영자 UI (A안: 3-Column Dashboard) ━━ */
const CSHostDashboard = ({ room, rooms, docs, joiningKey, onJoin, onStart }) => {
  const roomTeams = CS_TEAMS.filter((t) => (room.teams[t.id] || 'none') !== 'none');
  const roomDocs = docs.filter((d) => d.roomId === room.id);
  const checklist = [
  { label: '모든 팀 참가 확정', done: roomTeams.every((t) => ['host', 'joined'].includes(room.teams[t.id])) },
  { label: '자료 제출 완료', done: roomTeams.filter((t) => t.id !== 'none').every((t) => roomDocs.some((d) => d.teamId === t.id)) },
  { label: '아젠다 매핑', done: roomDocs.length > 0 && roomDocs.every((d) => d.status === '연결됨') }];

  const checkDone = checklist.filter((c) => c.done).length;
  const canStart = checkDone >= 2;

  return (
    <div className="v-stack gap-4" style={{ height: '100%', minHeight: 0 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 240px', gap: 14, flex: 1, minHeight: 0 }}>
        {/* Col 1: 팀 참석 현황 */}
        <div className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '11px 14px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elev-2)' }}>
            <div className="section-title">참석 현황</div>
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {roomTeams.map((team) => {
              const st = room.teams[team.id];
              const stMeta = CS_JOIN_STATUS[st] || CS_JOIN_STATUS.none;
              const key = `${room.id}:${team.id}`;
              const canJoin = st === 'required' || st === 'invited' || st === 'requested' || st === 'optional';
              const statusColors = { host: 'var(--primary-soft-fg)', joined: 'var(--success)', requested: 'var(--warn)', invited: 'var(--fg-subtle)' };
              return (
                <div key={team.id} className="h-stack between" style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', gap: 10 }}>
                  <div className="h-stack gap-2" style={{ minWidth: 0 }}>
                    <Avatar initials={team.short} color={team.color} size={26} status={st === 'joined' || st === 'host' ? 'active' : st === 'requested' ? 'busy' : null} />
                    <div style={{ minWidth: 0 }}>
                      <div className="u-truncate" style={{ fontSize: 12.5, fontWeight: 700 }}>{team.name}</div>
                      <span style={{ fontSize: 11, color: statusColors[st] || 'var(--fg-subtle)', fontWeight: 600 }}>{stMeta.label}</span>
                    </div>
                  </div>
                  {joiningKey === key ?
                  <span style={{ fontSize: 11, color: 'var(--primary-soft-fg)' }}>처리 중</span> :
                  canJoin ?
                  <div className="h-stack gap-1">
                      <Button size="sm" variant="ghost" style={{ height: 24, padding: '0 8px', fontSize: 11, color: 'var(--danger)' }} onClick={() => {}}>거절</Button>
                      <Button size="sm" style={{ height: 24, padding: '0 10px', fontSize: 11 }} onClick={() => onJoin(room.id, team.id)}>수락</Button>
                    </div> :
                  null}
                </div>);

            })}
          </div>
        </div>

        {/* Col 2: 제출 문서 */}
        <div className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div className="h-stack between" style={{ padding: '11px 14px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elev-2)' }}>
            <div className="section-title">제출 문서</div>
            <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{roomDocs.length}개</span>
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {roomTeams.filter((t) => t.id !== 'none').map((team) => {
              const tDocs = roomDocs.filter((d) => d.teamId === team.id);
              return (
                <div key={team.id} style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
                  <div className="h-stack between" style={{ marginBottom: tDocs.length ? 7 : 0 }}>
                    <div className="h-stack gap-2">
                      <span style={{ width: 7, height: 7, borderRadius: 999, background: team.color, flexShrink: 0, marginTop: 1 }} />
                      <span style={{ fontSize: 12.5, fontWeight: 700 }}>{team.name}</span>
                    </div>
                    {tDocs.length === 0 && <span style={{ fontSize: 11, color: 'var(--warn)' }}>미제출</span>}
                  </div>
                  {tDocs.map((doc) =>
                  <div key={doc.id} className="h-stack gap-2" style={{ padding: '5px 8px', borderRadius: 7, background: 'var(--bg-elev-2)', marginBottom: 4 }}>
                      <Icon name="file" size={12} color="var(--fg-subtle)" />
                      <span className="u-truncate" style={{ fontSize: 12, flex: 1 }}>{doc.title}</span>
                      <span style={{ fontSize: 10.5, color: doc.status === '연결됨' ? 'var(--success)' : 'var(--fg-subtle)', fontWeight: 600 }}>{doc.status}</span>
                    </div>
                  )}
                </div>);

            })}
          </div>
        </div>

        {/* Col 3: 체크리스트 */}
        <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <div className="section-title">시작 체크리스트</div>
            <div style={{ marginTop: 6, height: 3, borderRadius: 2, background: 'var(--bg-inset)' }}>
              <div style={{ height: '100%', width: `${checkDone / checklist.length * 100}%`, borderRadius: 2, background: 'var(--primary)', transition: 'width 300ms' }} />
            </div>
            <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 4 }}>{checkDone} / {checklist.length} 완료</div>
          </div>
          <div className="v-stack gap-2" style={{ flex: 1 }}>
            {checklist.map((item, i) =>
            <div key={i} className="h-stack between" style={{ padding: '9px 11px', borderRadius: 8, border: '1px solid var(--border)', background: item.done ? 'var(--success-soft)' : 'var(--bg-elev-2)', gap: 8 }}>
                <div className="h-stack gap-2" style={{ minWidth: 0 }}>
                  <span style={{ width: 16, height: 16, borderRadius: 4, flexShrink: 0, border: `1.5px solid ${item.done ? 'var(--success)' : 'var(--border-strong)'}`, background: item.done ? 'var(--success)' : 'transparent', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    {item.done && <Icon name="check" size={10} color="#fff" />}
                  </span>
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>{item.label}</span>
                </div>
                {item.done && <span style={{ fontSize: 10.5, color: 'var(--success)', fontWeight: 700 }}>완료</span>}
              </div>
            )}
          </div>
          <Button icon="play" disabled={!canStart} onClick={() => onStart(room.id)} style={{ width: '100%', justifyContent: 'center' }}>
            회의 시작
          </Button>
        </div>
      </div>
    </div>);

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
    teamIds: ['product', 'platform', 'backend', 'qa']
  });

  const stats = useMemoCS(() => {
    const forming = rooms.filter((r) => r.status === 'forming' || r.status === 'scheduled').length;
    const live = rooms.filter((r) => r.status === 'live').length;
    const pendingTeams = rooms.reduce((sum, room) => sum + Object.values(room.teams).filter((st) => st === 'required' || st === 'requested' || st === 'invited').length, 0);
    const readyDocTeams = new Set(docs.map((doc) => `${doc.roomId}:${doc.teamId}`));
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
      setRooms((prev) => prev.map((room) => {
        if (room.id !== roomId) return room;
        const nextTeams = { ...room.teams, [teamId]: 'joined' };
        const requiredLeft = Object.values(nextTeams).some((st) => st === 'required' || st === 'requested' || st === 'invited');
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
        agendas: draft.agendas.map((a) => a.trim()).filter(Boolean).length ? draft.agendas.map((a) => a.trim()).filter(Boolean) : ['아젠다 미정'],
        teams: CS_TEAMS.reduce((acc, team) => {
          acc[team.id] = draft.teamIds.includes(team.id) ? team.id === owner ? 'host' : 'invited' : 'none';
          return acc;
        }, {}),
        docs: 0,
        unread: draft.teamIds.length - 1
      };
      setRooms((prev) => [next, ...prev]);
      setSelectedRoomId(next.id);
      setActiveTab('prep');
      setPublishing(false);
    }, 900);
    timers.current.push(t);
  };

  const addDoc = (doc) => {
    setDocs((prev) => [doc, ...prev]);
    setRooms((prev) => prev.map((room) => room.id === doc.roomId ? { ...room, docs: room.docs + 1, unread: room.unread + 1 } : room));
  };

  const updateDoc = (docId, patch) => {
    setDocs((prev) => prev.map((doc) => doc.id === docId ? { ...doc, ...patch, updated: '방금' } : doc));
  };

  const openRoom = (roomId) => {
    setSelectedRoomId(roomId);
    onStart?.();
  };

  const openPrep = (roomId) => {
    setSelectedRoomId(roomId);
    setActiveTab('prep');
  };

  const openHostDash = (roomId) => {
    setSelectedRoomId(roomId);
    setActiveTab('host');
  };

  return (
    <div className="v-stack gap-5" style={{ height: '100%', minHeight: 0, overflowY: 'auto' }}>
      <div className="h-stack between" style={{ alignItems: 'flex-start', gap: 18, flexShrink: 0 }}>
        <div className="h-stack gap-2" style={{ alignItems: 'flex-start' }}>
          <button
            onClick={activeTab === 'prep' || activeTab === 'create' || activeTab === 'host' ? () => setActiveTab('rooms') : onCancel}
            className="icon-btn" title={activeTab === 'prep' || activeTab === 'create' || activeTab === 'host' ? '회의실 목록으로' : '대시보드로'}
            style={{ marginTop: 2 }}>
            <Icon name="chevron" size={15} style={{ transform: 'rotate(180deg)' }} />
          </button>
          <div>
            <div className="h-stack gap-2">
              <Icon name="users" size={20} color="var(--primary)" />
              <h2 style={{ fontSize: 23, fontWeight: 800, letterSpacing: '-0.02em' }}>
                {activeTab === 'prep' ?
                rooms.find((r) => r.id === selectedRoomId)?.title || '자료 준비' :
                activeTab === 'host' ? rooms.find((r) => r.id === selectedRoomId)?.title || '회의 준비' :
                activeTab === 'create' ? '새 회의실 준비' : '회의실 준비'}
              </h2>
            </div>
            {activeTab === 'prep' &&
            <div className="h-stack gap-1" style={{ marginTop: 4 }}>
                <span style={{ fontSize: 12, color: 'var(--fg-subtle)', cursor: 'pointer' }} onClick={() => setActiveTab('rooms')}>회의실 준비</span>
                <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>/</span>
                <span style={{ fontSize: 12, color: 'var(--fg-muted)', fontWeight: 600 }}>자료 준비</span>
              </div>
            }
            {activeTab === 'host' &&
            <div className="h-stack gap-1" style={{ marginTop: 4 }}>
                <span style={{ fontSize: 12, color: 'var(--fg-subtle)', cursor: 'pointer' }} onClick={() => setActiveTab('rooms')}>회의실 준비</span>
                <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>/</span>
                <span style={{ fontSize: 12, color: 'var(--fg-muted)', fontWeight: 600 }}>회의 준비 (Host)</span>
              </div>
            }
            {activeTab !== 'prep' && activeTab !== 'host' &&
            <div style={{ color: 'var(--fg-muted)', fontSize: 13.5, marginTop: 4 }}>생성된 회의실을 살펴볼 수 있습니다.

            </div>
            }
          </div>
        </div>
        <div className="h-stack gap-2">
          {activeTab === 'rooms' && <Button variant="secondary" icon="plus" onClick={() => setActiveTab('create')}>회의실 생성</Button>}
          {activeTab === 'prep' ?
          <Button icon="play" onClick={() => openRoom(selectedRoomId)}>회의실 입장</Button> :
          activeTab === 'host' ?
          <Button icon="play" onClick={() => openRoom(selectedRoomId)}>회의 시작</Button> :
          <Button icon="play" onClick={() => openRoom(selectedRoomId)}>선택 회의 입장</Button>}
        </div>
      </div>



      <div style={{ flex: 1, minHeight: 0, height: '100%' }}>
        {activeTab === 'rooms' &&
        <CSRoomList
          rooms={rooms}
          selectedRoomId={selectedRoomId}
          joiningKey={joiningKey}
          onSelect={setSelectedRoomId}
          onJoin={acceptJoin}
          onStart={openRoom}
          onPrepare={openPrep}
          onHostDash={openHostDash} />

        }
        {activeTab === 'create' && <CSCreateRoom draft={draft} setDraft={setDraft} onPublish={publishRoom} publishing={publishing} />}
        {activeTab === 'prep' &&
        <CSDocPrep
          rooms={rooms}
          selectedRoomId={selectedRoomId}
          onSelectRoom={setSelectedRoomId}
          onStart={openRoom}
          docs={docs}
          onAddDoc={addDoc}
          onUpdateDoc={updateDoc} />

        }
        {activeTab === 'queue' && <CSTeamQueue rooms={rooms} joiningKey={joiningKey} onJoin={acceptJoin} onStart={openRoom} />}
        {activeTab === 'host' && (() => {
          const hostRoom = rooms.find((r) => r.id === selectedRoomId) || rooms[0];
          return <CSHostDashboard room={hostRoom} rooms={rooms} docs={docs} joiningKey={joiningKey} onJoin={acceptJoin} onStart={openRoom} />;
        })()}
      </div>
    </div>);

};

Object.assign(window, { CollabSetup });