/* global React */
const { useState: useSketchState } = React;

/* ─── Mock data ─── */
const ACTIVE_DOCS = [
  { id:'d1', title:'Sprint Notes · 2026-W22', type:'Notion', updated:'오늘 1:24',
    preview:'이번 스프린트는 결제 모듈 v2와 온보딩 리워크가 핵심. PG는 토스 메인 / Stripe fallback으로 합의됨.\n\n· 결제 모듈 PRD 섹션 3 보강\n· 토스 SDK 하이브리드 통합 스파이크\n· 결제 실패 시나리오 6종 QA 시나리오 작성' },
  { id:'d2', title:'결제 모듈 PRD v0.2', type:'PRD', updated:'어제 6:12',
    preview:'v0.2는 토스 메인 + Stripe fallback 결정 반영본. 검토 의견 2건 미해결.\n\n결제 흐름: 장바구니 → 결제 페이지 (단일 단계)\n\n미정 항목: 에러 케이스 6종 명세 추가, 국제 카드 분기 알고리즘' },
  { id:'d3', title:'API Spec v2.1 변경점', type:'Spec', updated:'2일 전',
    preview:'변경 API 분류, 요청/응답 예시, 마이그레이션 노트.\n\n주요 변경:\n· POST /pay: Idempotency-Key 헤더 필수\n· GET /pay/{id}: PENDING 상태 추가\n· webhook: signature v2 적용' },
  { id:'d4', title:'QA 시나리오 초안', type:'QA', updated:'3일 전',
    preview:'네트워크 단절, 중복 결제, 카드사 오류 케이스 초안.\n\n· 정상 결제 후 영수증 발급\n· 카드사 거절 후 대체 수단 안내\n· 네트워크 단절 후 상태 폴링' },
];

const S_AGENDAS = [
  'PRD §3 에러 케이스 4~6 보강 범위',
  'E004~E006 API 스키마 네이밍',
  'QA 시나리오 공동 작성 범위',
];

const SUBMITTED = [
  { id:'s1', title:'결제 모듈 PRD §3 보강 초안', type:'PRD', size:'1.8 MB', time:'14:08', agenda:0, status:'검토 대기' },
  { id:'s2', title:'Sprint Notes W22 발췌', type:'Notion', size:'0.4 MB', time:'13:55', agenda:1, status:'연결됨' },
];

const S_TEAMS = [
  { short:'PT', name:'Product Team', color:'#8E97E8', role:'host',     docs:2 },
  { short:'PA', name:'Platform API', color:'#4C8DF6', role:'joined',   docs:1 },
  { short:'BE', name:'Backend',      color:'#5BA86B', role:'joined',   docs:1 },
  { short:'QA', name:'QA Team',      color:'#E5A23A', role:'requested',docs:0 },
  { short:'DT', name:'Design Team',  color:'#E5687F', role:'invited',  docs:0 },
];

const STEPS_INIT = [
  { id:'s1', label:'팀별 참여 초대',   desc:'선택 팀에 비동기 초대 발송',       active:true,  fixed:true  },
  { id:'s2', label:'참여 수락 확인',   desc:'팀별 담당자 비동기 수락',           active:true,  fixed:false },
  { id:'s3', label:'자료 업로드',      desc:'팀별 사전 회의 문서 제출',          active:true,  fixed:false },
  { id:'s4', label:'아젠다 매핑',      desc:'제출 문서를 논의 항목에 연결',      active:true,  fixed:false },
  { id:'s5', label:'문서 상호 검토',   desc:'참석 팀 간 교차 검토 요청',        active:false, fixed:false },
  { id:'s6', label:'실시간 번역 설정', desc:'다국어 자동 번역 모드 활성화',      active:false, fixed:false },
  { id:'s7', label:'AI 회의록 작성',   desc:'회의록 자동 작성 에이전트 연결',   active:false, fixed:false },
  { id:'s8', label:'입장 최종 승인',   desc:'호스트 수동 승인 후 입장 허가',    active:false, fixed:false },
];

/* ─── Sketch primitives ─── */
const SBtn = ({ variant='primary', size='sm', children, onClick, style }) => (
  <button onClick={onClick} style={{
    display:'inline-flex', alignItems:'center', gap:4,
    height: size==='sm' ? 28 : 34, padding: size==='sm' ? '0 12px' : '0 16px',
    borderRadius:7, cursor:'pointer', fontFamily:'Inter,sans-serif',
    fontSize: size==='sm' ? 12 : 13, fontWeight:700,
    border: variant==='primary' ? 'none' : variant==='ghost' ? 'none' : '1px solid var(--border)',
    background: variant==='primary' ? 'var(--primary)' : variant==='ghost' ? 'transparent' : 'var(--bg-elev-2)',
    color: variant==='primary' ? '#fff' : variant==='ghost' ? 'var(--fg-muted)' : 'var(--fg-muted)',
    ...style,
  }}>{children}</button>
);

const Dot = ({ color }) => <span style={{ width:7, height:7, borderRadius:999, background:color, flexShrink:0, display:'inline-block' }}/>;

const SLabel = ({ children, color='var(--fg-subtle)' }) => (
  <span style={{ fontSize:10.5, fontWeight:700, letterSpacing:'0.05em', color, textTransform:'uppercase' }}>{children}</span>
);

const StatusText = ({ role }) => {
  const map = { host:'호스트', joined:'참가 확정', requested:'참여 요청', invited:'초대 발송' };
  const colors = { host:'var(--primary-soft-fg)', joined:'var(--success)', requested:'var(--warn)', invited:'var(--fg-muted)' };
  return <span style={{ fontSize:11, fontWeight:600, color: colors[role] || 'var(--fg-subtle)' }}>{map[role] || role}</span>;
};

const Toggle = ({ on }) => (
  <div style={{
    width:28, height:16, borderRadius:999, background: on ? 'var(--primary)' : 'var(--bg-elev-2)',
    border:'1px solid var(--border)', position:'relative', cursor:'pointer', flexShrink:0, transition:'background 150ms',
  }}>
    <div style={{
      width:10, height:10, borderRadius:999, background:'#fff',
      position:'absolute', top:2, left: on ? 15 : 3, transition:'left 150ms',
      boxShadow:'0 1px 2px rgba(0,0,0,0.3)',
    }}/>
  </div>
);

const DocIcon = ({ type }) => {
  const colors = { Notion:'#8E97E8', PRD:'#4C8DF6', Spec:'#5BA86B', QA:'#E5A23A', Brief:'#E5687F' };
  return (
    <div style={{
      width:28, height:28, borderRadius:7, flexShrink:0,
      background:`${colors[type] || '#6B7280'}20`,
      border:`1px solid ${colors[type] || '#6B7280'}30`,
      display:'flex', alignItems:'center', justifyContent:'center',
      fontSize:9, fontWeight:800, color: colors[type] || '#6B7280',
    }}>{type?.slice(0,2)}</div>
  );
};

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   SECTION 1: ACTIVE DOCS 선택
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

/* 1-A: Split Panel */
const DocsPickerA = () => {
  const [sel, setSel] = useSketchState('d1');
  const doc = ACTIVE_DOCS.find(d => d.id === sel);
  return (
    <div style={{ display:'grid', gridTemplateColumns:'180px 1fr', gap:0, height:340, border:'1px solid var(--border)', borderRadius:10, overflow:'hidden' }}>
      {/* Left list */}
      <div style={{ borderRight:'1px solid var(--border)', background:'var(--bg-elev-2)', display:'flex', flexDirection:'column' }}>
        <div style={{ padding:'10px 12px', borderBottom:'1px solid var(--border)' }}>
          <SLabel>ACTIVE DOCS</SLabel>
        </div>
        <div style={{ flex:1, overflowY:'auto' }}>
          {ACTIVE_DOCS.map(d => (
            <button key={d.id} onClick={() => setSel(d.id)} style={{
              width:'100%', textAlign:'left', padding:'9px 12px',
              borderBottom:'1px solid var(--border)',
              background: sel === d.id ? 'var(--primary-soft)' : 'transparent',
              border:'none', borderBottom:'1px solid var(--border)',
              cursor:'pointer', fontFamily:'Inter,sans-serif',
            }}>
              <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                <DocIcon type={d.type}/>
                <div style={{ minWidth:0 }}>
                  <div style={{ fontSize:12, fontWeight: sel===d.id ? 700 : 500, color: sel===d.id ? 'var(--primary-soft-fg)' : 'var(--fg)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:110 }}>{d.title}</div>
                  <div style={{ fontSize:10.5, color:'var(--fg-subtle)', marginTop:1 }}>{d.updated}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
      {/* Right preview */}
      <div style={{ background:'var(--bg-elev-1)', display:'flex', flexDirection:'column' }}>
        <div style={{ padding:'12px 14px', borderBottom:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div>
            <div style={{ fontSize:13, fontWeight:800 }}>{doc?.title}</div>
            <div style={{ fontSize:11, color:'var(--fg-subtle)', marginTop:2 }}>{doc?.type} · {doc?.updated}</div>
          </div>
          <SBtn>회의에 추가</SBtn>
        </div>
        <div style={{ flex:1, padding:'14px', overflowY:'auto' }}>
          <pre style={{ fontSize:12, color:'var(--fg-muted)', lineHeight:1.7, whiteSpace:'pre-wrap', fontFamily:'inherit' }}>{doc?.preview}</pre>
        </div>
      </div>
    </div>
  );
};

/* 1-B: Inline Expandable */
const DocsPickerB = () => {
  const [expanded, setExpanded] = useSketchState(null);
  const [added, setAdded] = useSketchState([]);
  return (
    <div style={{ border:'1px solid var(--border)', borderRadius:10, overflow:'hidden' }}>
      <div style={{ padding:'10px 14px', borderBottom:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <SLabel>ACTIVE DOCS</SLabel>
        <span style={{ fontSize:11, color:'var(--fg-subtle)' }}>{added.length}개 추가됨</span>
      </div>
      {ACTIVE_DOCS.map((d, i) => {
        const isOpen = expanded === d.id;
        const isAdded = added.includes(d.id);
        return (
          <div key={d.id} style={{ borderBottom: i < ACTIVE_DOCS.length-1 ? '1px solid var(--border)' : 'none' }}>
            <button onClick={() => setExpanded(isOpen ? null : d.id)} style={{
              width:'100%', display:'flex', alignItems:'center', gap:10, padding:'10px 14px',
              background: isOpen ? 'var(--bg-elev-2)' : 'var(--bg-elev-1)', border:'none',
              cursor:'pointer', fontFamily:'Inter,sans-serif',
            }}>
              <DocIcon type={d.type}/>
              <div style={{ flex:1, textAlign:'left' }}>
                <div style={{ fontSize:12.5, fontWeight:600, color:'var(--fg)' }}>{d.title}</div>
                <div style={{ fontSize:11, color:'var(--fg-subtle)', marginTop:1 }}>{d.type} · {d.updated}</div>
              </div>
              {isAdded && <Dot color="var(--success)"/>}
              <div style={{ fontSize:11, color:'var(--fg-subtle)', transform: isOpen ? 'rotate(180deg)' : 'none', transition:'transform 150ms' }}>▾</div>
            </button>
            {isOpen && (
              <div style={{ padding:'0 14px 12px 52px', background:'var(--bg-elev-2)' }}>
                <pre style={{ fontSize:11.5, color:'var(--fg-muted)', lineHeight:1.65, whiteSpace:'pre-wrap', fontFamily:'inherit', marginBottom:10 }}>{d.preview}</pre>
                <SBtn onClick={() => { setAdded(p => isAdded ? p.filter(x=>x!==d.id) : [...p,d.id]); }} variant={isAdded ? 'secondary' : 'primary'}>
                  {isAdded ? '추가 취소' : '회의에 추가'}
                </SBtn>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

/* 1-C: Grid Select + preview strip */
const DocsPickerC = () => {
  const [sel, setSel] = useSketchState([]);
  const toggle = (id) => setSel(p => p.includes(id) ? p.filter(x=>x!==id) : [...p,id]);
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <SLabel>회의에 추가할 문서 선택</SLabel>
        {sel.length > 0 && <SBtn size="sm">선택 {sel.length}개 추가</SBtn>}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
        {ACTIVE_DOCS.map(d => {
          const on = sel.includes(d.id);
          return (
            <button key={d.id} onClick={() => toggle(d.id)} style={{
              padding:12, borderRadius:9, textAlign:'left',
              border:`1px solid ${on ? 'var(--primary)' : 'var(--border)'}`,
              background: on ? 'var(--primary-soft)' : 'var(--bg-elev-1)',
              cursor:'pointer', fontFamily:'Inter,sans-serif',
            }}>
              <div style={{ display:'flex', gap:8, alignItems:'flex-start', marginBottom:6 }}>
                <DocIcon type={d.type}/>
                <div style={{ minWidth:0 }}>
                  <div style={{ fontSize:12, fontWeight:700, color: on ? 'var(--primary-soft-fg)' : 'var(--fg)', lineHeight:1.35 }}>{d.title}</div>
                  <div style={{ fontSize:10.5, color:'var(--fg-subtle)', marginTop:2 }}>{d.type} · {d.updated}</div>
                </div>
              </div>
              <div style={{ fontSize:11.5, color:'var(--fg-muted)', lineHeight:1.55, overflow:'hidden', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical' }}>{d.preview.split('\n')[0]}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   SECTION 2: 제출 문서 목록
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

const AgendaSel = ({ value, onChange }) => (
  <select value={value} onChange={e => onChange(Number(e.target.value))} style={{
    height:26, padding:'0 8px', borderRadius:6, border:'1px solid var(--border)',
    background:'var(--bg-elev-2)', color:'var(--fg)', fontFamily:'Inter,sans-serif', fontSize:11.5, cursor:'pointer',
  }}>
    {S_AGENDAS.map((a,i) => <option key={i} value={i}>{i+1}. {a.slice(0,20)}…</option>)}
  </select>
);

/* 2-A: List + agenda selector per row */
const DocListA = () => {
  const [docs, setDocs] = useSketchState(SUBMITTED);
  return (
    <div style={{ border:'1px solid var(--border)', borderRadius:10, overflow:'hidden' }}>
      <div style={{ padding:'10px 14px', borderBottom:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <SLabel>제출 문서</SLabel>
        <span style={{ fontSize:11, color:'var(--fg-subtle)' }}>Product Team · {docs.length}개</span>
      </div>
      {docs.map((doc,i) => (
        <div key={doc.id} style={{
          display:'flex', gap:10, alignItems:'center', padding:'10px 14px',
          borderBottom: i<docs.length-1 ? '1px solid var(--border)' : 'none',
          background:'var(--bg-elev-1)',
        }}>
          <DocIcon type={doc.type}/>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:12.5, fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{doc.title}</div>
            <div style={{ fontSize:11, color:'var(--fg-subtle)', marginTop:2 }}>{doc.type} · {doc.size} · {doc.time}</div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
            <span style={{ fontSize:11, color: doc.status==='연결됨' ? 'var(--success)' : 'var(--fg-subtle)' }}>{doc.status}</span>
            <AgendaSel value={doc.agenda} onChange={v => setDocs(prev => prev.map(d => d.id===doc.id ? {...d,agenda:v} : d))}/>
          </div>
        </div>
      ))}
      {docs.length === 0 && (
        <div style={{ padding:20, textAlign:'center', color:'var(--fg-subtle)', fontSize:12 }}>제출된 문서가 없습니다</div>
      )}
    </div>
  );
};

/* 2-B: Grouped by agenda */
const DocListB = () => {
  const [docs, setDocs] = useSketchState(SUBMITTED);
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
      {S_AGENDAS.map((agenda, ai) => {
        const agDocs = docs.filter(d => d.agenda === ai);
        return (
          <div key={ai} style={{ border:'1px solid var(--border)', borderRadius:9, overflow:'hidden' }}>
            <div style={{ padding:'8px 12px', background:'var(--bg-elev-2)', display:'flex', justifyContent:'space-between', alignItems:'center', borderBottom:'1px solid var(--border)' }}>
              <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                <span style={{ width:18, height:18, borderRadius:999, background:'var(--primary-soft)', color:'var(--primary-soft-fg)', display:'inline-flex', alignItems:'center', justifyContent:'center', fontSize:9.5, fontWeight:800 }}>{ai+1}</span>
                <span style={{ fontSize:12, fontWeight:700, color:'var(--fg)' }}>{agenda}</span>
              </div>
              <span style={{ fontSize:11, color:'var(--fg-subtle)' }}>{agDocs.length}개 문서</span>
            </div>
            {agDocs.length === 0 ? (
              <div style={{ padding:'8px 12px', fontSize:11.5, color:'var(--fg-subtle)', fontStyle:'italic' }}>연결된 문서 없음</div>
            ) : agDocs.map(doc => (
              <div key={doc.id} style={{ display:'flex', gap:8, alignItems:'center', padding:'8px 12px', borderTop:'1px solid var(--border)' }}>
                <DocIcon type={doc.type}/>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:12, fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{doc.title}</div>
                  <div style={{ fontSize:10.5, color:'var(--fg-subtle)', marginTop:1 }}>{doc.size} · {doc.time}</div>
                </div>
                <span style={{ fontSize:11, color:'var(--success)' }}>{doc.status}</span>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
};

/* 2-C: Compact table */
const DocListC = () => {
  const [docs, setDocs] = useSketchState(SUBMITTED);
  return (
    <div style={{ border:'1px solid var(--border)', borderRadius:10, overflow:'hidden' }}>
      <table style={{ width:'100%', borderCollapse:'collapse' }}>
        <thead>
          <tr style={{ borderBottom:'1px solid var(--border)', background:'var(--bg-elev-2)' }}>
            {['문서명','유형','아젠다','상태'].map(h => (
              <th key={h} style={{ padding:'8px 12px', textAlign:'left', fontSize:10.5, fontWeight:700, color:'var(--fg-subtle)', letterSpacing:'0.04em', whiteSpace:'nowrap' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {docs.map((doc,i) => (
            <tr key={doc.id} style={{ borderBottom: i<docs.length-1 ? '1px solid var(--border)' : 'none', background:'var(--bg-elev-1)' }}>
              <td style={{ padding:'9px 12px' }}>
                <div style={{ display:'flex', gap:7, alignItems:'center' }}>
                  <DocIcon type={doc.type}/>
                  <span style={{ fontSize:12.5, fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:140 }}>{doc.title}</span>
                </div>
              </td>
              <td style={{ padding:'9px 12px', fontSize:11.5, color:'var(--fg-muted)', whiteSpace:'nowrap' }}>{doc.type}</td>
              <td style={{ padding:'9px 12px' }}>
                <AgendaSel value={doc.agenda} onChange={v => setDocs(prev => prev.map(d => d.id===doc.id ? {...d,agenda:v} : d))}/>
              </td>
              <td style={{ padding:'9px 12px', fontSize:11, color: doc.status==='연결됨' ? 'var(--success)' : 'var(--fg-subtle)', whiteSpace:'nowrap' }}>{doc.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {docs.length === 0 && <div style={{ padding:20, textAlign:'center', color:'var(--fg-subtle)', fontSize:12 }}>제출된 문서가 없습니다</div>}
    </div>
  );
};

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   SECTION 3: Host 운영자 UI
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

const TeamRow = ({ team, onAccept, onReject }) => (
  <div style={{ display:'flex', gap:10, alignItems:'center', padding:'10px 14px', borderBottom:'1px solid var(--border)' }}>
    <div style={{ width:28, height:28, borderRadius:999, background:`${team.color}22`, color:team.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:800, flexShrink:0 }}>{team.short}</div>
    <div style={{ flex:1, minWidth:0 }}>
      <div style={{ fontSize:12.5, fontWeight:700, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{team.name}</div>
      <StatusText role={team.role}/>
    </div>
    {team.role === 'requested' && (
      <div style={{ display:'flex', gap:6, flexShrink:0 }}>
        <SBtn variant="ghost" style={{ height:24, padding:'0 8px', fontSize:11, color:'var(--danger)' }}>거절</SBtn>
        <SBtn size="sm" style={{ height:24, padding:'0 10px', fontSize:11 }}>수락</SBtn>
      </div>
    )}
    {(team.role === 'joined' || team.role === 'host') && (
      <div style={{ display:'flex', alignItems:'center', gap:5 }}>
        <Dot color="var(--success)"/>
        <span style={{ fontSize:11, color:'var(--fg-subtle)' }}>{team.docs}개 문서</span>
      </div>
    )}
    {team.role === 'invited' && <span style={{ fontSize:11, color:'var(--fg-subtle)' }}>응답 대기</span>}
  </div>
);

/* 3-A: Three column dashboard */
const HostDashA = () => (
  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 180px', gap:10, height:380 }}>
    {/* Col 1: Teams */}
    <div style={{ border:'1px solid var(--border)', borderRadius:10, overflow:'hidden', display:'flex', flexDirection:'column' }}>
      <div style={{ padding:'10px 14px', borderBottom:'1px solid var(--border)', background:'var(--bg-elev-2)' }}>
        <SLabel>참석 현황</SLabel>
      </div>
      <div style={{ flex:1, overflowY:'auto' }}>
        {S_TEAMS.map(t => <TeamRow key={t.short} team={t}/>)}
      </div>
    </div>
    {/* Col 2: Docs */}
    <div style={{ border:'1px solid var(--border)', borderRadius:10, overflow:'hidden', display:'flex', flexDirection:'column' }}>
      <div style={{ padding:'10px 14px', borderBottom:'1px solid var(--border)', background:'var(--bg-elev-2)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <SLabel>제출 문서</SLabel>
        <span style={{ fontSize:11, color:'var(--fg-subtle)' }}>4 / 7</span>
      </div>
      <div style={{ flex:1, overflowY:'auto' }}>
        {S_TEAMS.filter(t => t.docs > 0).map(team => (
          <div key={team.short} style={{ padding:'10px 14px', borderBottom:'1px solid var(--border)' }}>
            <div style={{ display:'flex', gap:7, alignItems:'center', marginBottom:5 }}>
              <Dot color={team.color}/>
              <span style={{ fontSize:11.5, fontWeight:700 }}>{team.name}</span>
              <span style={{ fontSize:11, color:'var(--fg-subtle)', marginLeft:'auto' }}>{team.docs}개</span>
            </div>
            {SUBMITTED.filter((_,i)=>i<team.docs).map(doc => (
              <div key={doc.id} style={{ padding:'5px 8px', borderRadius:6, background:'var(--bg-elev-2)', marginBottom:4, display:'flex', gap:6, alignItems:'center' }}>
                <DocIcon type={doc.type}/>
                <span style={{ fontSize:11.5, flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{doc.title}</span>
              </div>
            ))}
          </div>
        ))}
        {S_TEAMS.filter(t => t.docs === 0 && (t.role==='joined' || t.role==='host')).map(team => (
          <div key={team.short} style={{ padding:'10px 14px', borderBottom:'1px solid var(--border)' }}>
            <div style={{ display:'flex', gap:7, alignItems:'center' }}>
              <Dot color={team.color}/>
              <span style={{ fontSize:11.5, fontWeight:700, color:'var(--fg-muted)' }}>{team.name}</span>
              <span style={{ fontSize:11, color:'var(--warn)', marginLeft:'auto' }}>미제출</span>
            </div>
          </div>
        ))}
      </div>
    </div>
    {/* Col 3: Checklist */}
    <div style={{ border:'1px solid var(--border)', borderRadius:10, overflow:'hidden', display:'flex', flexDirection:'column' }}>
      <div style={{ padding:'10px 12px', borderBottom:'1px solid var(--border)', background:'var(--bg-elev-2)' }}>
        <SLabel>체크리스트</SLabel>
      </div>
      <div style={{ flex:1, padding:'10px 12px', display:'flex', flexDirection:'column', gap:8 }}>
        {[
          { label:'참석 확정', done:true },
          { label:'자료 제출', done:false },
          { label:'아젠다 매핑', done:false },
          { label:'회의 시작 승인', done:false },
        ].map((item,i) => (
          <div key={i} style={{ display:'flex', gap:7, alignItems:'center' }}>
            <div style={{ width:14, height:14, borderRadius:4, flexShrink:0, border:`1.5px solid ${item.done ? 'var(--success)' : 'var(--border-strong)'}`, background: item.done ? 'var(--success)' : 'transparent', display:'flex', alignItems:'center', justifyContent:'center' }}>
              {item.done && <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>}
            </div>
            <span style={{ fontSize:12, color: item.done ? 'var(--fg)' : 'var(--fg-muted)' }}>{item.label}</span>
          </div>
        ))}
      </div>
      <div style={{ padding:'10px 12px', borderTop:'1px solid var(--border)' }}>
        <SBtn style={{ width:'100%', justifyContent:'center', opacity:0.5 }}>회의 시작</SBtn>
      </div>
    </div>
  </div>
);

/* 3-B: Sectioned page */
const HostDashB = () => {
  const [tab, setTab] = useSketchState('teams');
  return (
    <div style={{ border:'1px solid var(--border)', borderRadius:10, overflow:'hidden', display:'flex', flexDirection:'column' }}>
      {/* Header */}
      <div style={{ padding:'12px 16px', background:'var(--bg-elev-2)', borderBottom:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <div>
          <div style={{ fontSize:14, fontWeight:800 }}>글로벌 결제 용어 싱크</div>
          <div style={{ fontSize:11, color:'var(--fg-subtle)', marginTop:2 }}>진행 42분 · 4개 팀 참석</div>
        </div>
        <SBtn>회의 시작</SBtn>
      </div>
      {/* Tabs */}
      <div style={{ display:'flex', gap:0, borderBottom:'1px solid var(--border)', background:'var(--bg-elev-1)' }}>
        {[['teams','참석 현황'],['docs','제출 문서'],['steps','진행 설정']].map(([id,label]) => (
          <button key={id} onClick={() => setTab(id)} style={{
            padding:'9px 16px', border:'none', borderBottom:`2px solid ${tab===id ? 'var(--primary)' : 'transparent'}`,
            background:'transparent', color: tab===id ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
            fontFamily:'Inter,sans-serif', fontSize:12.5, fontWeight: tab===id ? 700 : 500, cursor:'pointer',
          }}>{label}</button>
        ))}
      </div>
      {/* Content */}
      <div style={{ flex:1, overflowY:'auto', maxHeight:260 }}>
        {tab === 'teams' && S_TEAMS.map(t => <TeamRow key={t.short} team={t}/>)}
        {tab === 'docs' && (
          <div style={{ padding:14, display:'flex', flexDirection:'column', gap:8 }}>
            {S_TEAMS.filter(t=>t.docs>0).map(team => (
              <div key={team.short} style={{ padding:'10px 12px', borderRadius:8, border:'1px solid var(--border)', background:'var(--bg-elev-2)' }}>
                <div style={{ display:'flex', gap:7, alignItems:'center', marginBottom:6 }}>
                  <Dot color={team.color}/><span style={{ fontSize:12.5, fontWeight:700 }}>{team.name}</span>
                  <span style={{ marginLeft:'auto', fontSize:11, color:'var(--fg-subtle)' }}>{team.docs}개 제출</span>
                </div>
                <div style={{ fontSize:12, color:'var(--fg-muted)' }}>Sprint Notes 발췌 · API Spec v2.1</div>
              </div>
            ))}
          </div>
        )}
        {tab === 'steps' && (
          <div style={{ padding:14, display:'flex', flexDirection:'column', gap:6 }}>
            {STEPS_INIT.slice(0,5).map((step,i) => (
              <div key={step.id} style={{ display:'flex', gap:10, alignItems:'center', padding:'9px 12px', borderRadius:7, border:'1px solid var(--border)', background:'var(--bg-elev-2)' }}>
                <span style={{ width:18, height:18, borderRadius:999, background: step.active ? 'var(--primary-soft)' : 'var(--bg-inset)', color: step.active ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)', display:'inline-flex', alignItems:'center', justifyContent:'center', fontSize:9.5, fontWeight:800, flexShrink:0 }}>{i+1}</span>
                <span style={{ flex:1, fontSize:12.5, color: step.active ? 'var(--fg)' : 'var(--fg-subtle)' }}>{step.label}</span>
                <Toggle on={step.active}/>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* 3-C: Team cards + doc summary */
const HostDashC = () => (
  <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
      <div>
        <div style={{ fontSize:14, fontWeight:800 }}>글로벌 결제 용어 싱크</div>
        <div style={{ fontSize:11.5, color:'var(--fg-subtle)', marginTop:2 }}>진행 42분 · Host 전용 운영 화면</div>
      </div>
      <SBtn>회의 시작</SBtn>
    </div>
    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
      {S_TEAMS.map(team => (
        <div key={team.short} style={{ padding:'10px 12px', borderRadius:9, border:`1px solid ${team.role==='requested' ? 'var(--warn)' : 'var(--border)'}`, background:'var(--bg-elev-1)' }}>
          <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:6 }}>
            <div style={{ width:26, height:26, borderRadius:999, background:`${team.color}22`, color:team.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:9.5, fontWeight:800, flexShrink:0 }}>{team.short}</div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:12, fontWeight:700, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{team.name}</div>
              <StatusText role={team.role}/>
            </div>
          </div>
          {team.role==='requested' ? (
            <div style={{ display:'flex', gap:6 }}>
              <SBtn variant="ghost" style={{ flex:1, justifyContent:'center', height:24, fontSize:11, color:'var(--danger)' }}>거절</SBtn>
              <SBtn style={{ flex:1, justifyContent:'center', height:24, fontSize:11 }}>수락</SBtn>
            </div>
          ) : (
            <div style={{ fontSize:11, color:'var(--fg-subtle)' }}>
              {team.docs > 0 ? `문서 ${team.docs}개 제출` : (team.role==='invited' ? '응답 대기 중' : '문서 미제출')}
            </div>
          )}
        </div>
      ))}
    </div>
  </div>
);

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   SECTION 4: 스텝 편집
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

/* 4-A: Checklist with toggle */
const StepEditorA = () => {
  const [steps, setSteps] = useSketchState(STEPS_INIT);
  const toggleStep = id => setSteps(prev => prev.map(s => s.id===id && !s.fixed ? {...s, active:!s.active} : s));
  return (
    <div style={{ border:'1px solid var(--border)', borderRadius:10, overflow:'hidden' }}>
      <div style={{ padding:'10px 14px', borderBottom:'1px solid var(--border)', background:'var(--bg-elev-2)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <SLabel>진행 스텝 설정</SLabel>
        <span style={{ fontSize:11, color:'var(--fg-subtle)' }}>{steps.filter(s=>s.active).length}개 활성</span>
      </div>
      {steps.map((step, i) => (
        <div key={step.id} style={{ display:'flex', gap:10, alignItems:'center', padding:'10px 14px', borderBottom: i<steps.length-1 ? '1px solid var(--border)' : 'none', background:'var(--bg-elev-1)', opacity: step.active ? 1 : 0.5 }}>
          <div style={{ color:'var(--fg-subtle)', fontSize:12, cursor:'grab', userSelect:'none', letterSpacing:'-0.05em' }}>⣿</div>
          <span style={{ width:20, height:20, borderRadius:999, background:'var(--bg-elev-2)', color:'var(--fg-subtle)', display:'inline-flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, flexShrink:0 }}>{i+1}</span>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:12.5, fontWeight:700, color:'var(--fg)' }}>{step.label}</div>
            <div style={{ fontSize:11, color:'var(--fg-subtle)', marginTop:1 }}>{step.desc}</div>
          </div>
          {step.fixed && <span style={{ fontSize:10.5, color:'var(--fg-subtle)' }}>필수</span>}
          <div onClick={() => toggleStep(step.id)}><Toggle on={step.active}/></div>
        </div>
      ))}
    </div>
  );
};

/* 4-B: Cards with up/down reorder */
const StepEditorB = () => {
  const [steps, setSteps] = useSketchState(STEPS_INIT);
  const move = (id, dir) => {
    const idx = steps.findIndex(s=>s.id===id);
    if ((dir===-1 && idx===0) || (dir===1 && idx===steps.length-1)) return;
    const next = [...steps];
    [next[idx], next[idx+dir]] = [next[idx+dir], next[idx]];
    setSteps(next);
  };
  const toggle = id => setSteps(prev => prev.map(s => s.id===id && !s.fixed ? {...s, active:!s.active} : s));
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:4 }}>
        <SLabel>진행 스텝 설정</SLabel>
        <span style={{ fontSize:11, color:'var(--fg-subtle)' }}>{steps.filter(s=>s.active).length}/{steps.length} 활성</span>
      </div>
      {steps.map((step, i) => (
        <div key={step.id} style={{
          display:'flex', gap:10, alignItems:'center', padding:'10px 12px',
          borderRadius:9, border:`1px solid ${step.active ? 'var(--border)' : 'var(--border)'}`,
          background: step.active ? 'var(--bg-elev-1)' : 'var(--bg-inset)',
          opacity: step.active ? 1 : 0.55,
        }}>
          <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
            <button onClick={() => move(step.id,-1)} style={{ background:'none', border:'none', cursor:'pointer', padding:'1px 3px', color:'var(--fg-subtle)', lineHeight:1, fontSize:9 }}>▲</button>
            <button onClick={() => move(step.id,1)}  style={{ background:'none', border:'none', cursor:'pointer', padding:'1px 3px', color:'var(--fg-subtle)', lineHeight:1, fontSize:9 }}>▼</button>
          </div>
          <span style={{ width:20, height:20, borderRadius:999, background: step.active ? 'var(--primary-soft)' : 'var(--bg-elev-2)', color: step.active ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)', display:'inline-flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:800, flexShrink:0 }}>{i+1}</span>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:12.5, fontWeight:700 }}>{step.label}</div>
            <div style={{ fontSize:11, color:'var(--fg-subtle)', marginTop:1 }}>{step.desc}</div>
          </div>
          {step.fixed ? <span style={{ fontSize:10, color:'var(--fg-subtle)', padding:'2px 7px', borderRadius:4, border:'1px solid var(--border)' }}>필수</span>
                      : <div onClick={() => toggle(step.id)}><Toggle on={step.active}/></div>}
        </div>
      ))}
    </div>
  );
};

/* 4-C: Visual horizontal flow */
const StepEditorC = () => {
  const [steps, setSteps] = useSketchState(STEPS_INIT);
  const active = steps.filter(s=>s.active);
  const toggle = id => setSteps(prev => prev.map(s => s.id===id && !s.fixed ? {...s, active:!s.active} : s));
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      {/* Flow preview */}
      <div style={{ overflowX:'auto', paddingBottom:4 }}>
        <div style={{ display:'flex', alignItems:'center', gap:0, minWidth:'max-content' }}>
          {active.map((step,i) => (
            <React.Fragment key={step.id}>
              <div style={{
                padding:'8px 12px', borderRadius:8, border:`1px solid ${i===0 ? 'var(--primary)' : 'var(--border)'}`,
                background: i===0 ? 'var(--primary-soft)' : 'var(--bg-elev-1)',
                textAlign:'center', minWidth:100,
              }}>
                <div style={{ fontSize:10, color:'var(--fg-subtle)', marginBottom:2 }}>Step {i+1}</div>
                <div style={{ fontSize:11.5, fontWeight:700, color: i===0 ? 'var(--primary-soft-fg)' : 'var(--fg)', whiteSpace:'nowrap' }}>{step.label}</div>
              </div>
              {i < active.length-1 && <div style={{ color:'var(--fg-subtle)', fontSize:12, padding:'0 4px', flexShrink:0 }}>→</div>}
            </React.Fragment>
          ))}
        </div>
      </div>
      {/* Toggle list */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6 }}>
        {steps.map(step => (
          <div key={step.id} onClick={() => toggle(step.id)} style={{
            display:'flex', gap:8, alignItems:'center', padding:'8px 10px', borderRadius:8,
            border:`1px solid ${step.active ? 'var(--primary)' : 'var(--border)'}`,
            background: step.active ? 'var(--primary-soft)' : 'var(--bg-elev-2)',
            cursor: step.fixed ? 'default' : 'pointer',
          }}>
            <Toggle on={step.active}/>
            <div style={{ minWidth:0 }}>
              <div style={{ fontSize:11.5, fontWeight:700, color: step.active ? 'var(--primary-soft-fg)' : 'var(--fg-muted)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{step.label}</div>
              {step.fixed && <div style={{ fontSize:10, color:'var(--fg-subtle)', marginTop:1 }}>필수 스텝</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ─── Export all sections as one component ─── */
const SketchSections = () => (
  <>
    {/* Section 1 */}
    <DCSection id="docs-picker" title="① ACTIVE DOCS 선택" subtitle="팀 문서 탐색 후 회의에 추가 · 3가지 인터랙션 패턴">
      <DCArtboard id="dp-a" label="A · Split Panel" width={480}>
        <div style={{ padding:20, background:'var(--bg)', fontFamily:'Inter,sans-serif' }}>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--fg-subtle)', marginBottom:12, letterSpacing:'0.06em' }}>A · 좌우 분할 — 목록 선택 + 미리보기 + 추가</div>
          <DocsPickerA/>
        </div>
      </DCArtboard>
      <DCArtboard id="dp-b" label="B · Inline Expand" width={400}>
        <div style={{ padding:20, background:'var(--bg)', fontFamily:'Inter,sans-serif' }}>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--fg-subtle)', marginBottom:12, letterSpacing:'0.06em' }}>B · 인라인 펼치기 — 클릭으로 본문 확인 후 추가</div>
          <DocsPickerB/>
        </div>
      </DCArtboard>
      <DCArtboard id="dp-c" label="C · Grid Select" width={380}>
        <div style={{ padding:20, background:'var(--bg)', fontFamily:'Inter,sans-serif' }}>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--fg-subtle)', marginBottom:12, letterSpacing:'0.06em' }}>C · 그리드 선택 — 카드 선택 후 일괄 추가</div>
          <DocsPickerC/>
        </div>
      </DCArtboard>
    </DCSection>

    {/* Section 2 */}
    <DCSection id="doc-list" title="② 제출 문서 목록" subtitle="현재 팀의 제출 문서 + 아젠다 매핑 · 3가지 레이아웃">
      <DCArtboard id="dl-a" label="A · Row + Agenda Selector" width={480}>
        <div style={{ padding:20, background:'var(--bg)', fontFamily:'Inter,sans-serif' }}>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--fg-subtle)', marginBottom:12, letterSpacing:'0.06em' }}>A · 행 리스트 — 우측 아젠다 드롭다운</div>
          <DocListA/>
        </div>
      </DCArtboard>
      <DCArtboard id="dl-b" label="B · Grouped by Agenda" width={400}>
        <div style={{ padding:20, background:'var(--bg)', fontFamily:'Inter,sans-serif' }}>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--fg-subtle)', marginBottom:12, letterSpacing:'0.06em' }}>B · 아젠다별 그룹핑</div>
          <DocListB/>
        </div>
      </DCArtboard>
      <DCArtboard id="dl-c" label="C · Table" width={480}>
        <div style={{ padding:20, background:'var(--bg)', fontFamily:'Inter,sans-serif' }}>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--fg-subtle)', marginBottom:12, letterSpacing:'0.06em' }}>C · 테이블 행 — 컬럼 구조</div>
          <DocListC/>
        </div>
      </DCArtboard>
    </DCSection>

    {/* Section 3 */}
    <DCSection id="host-ui" title="③ Host 운영자 UI" subtitle="'회의 준비' 버튼 클릭 시 Host 전용 화면 · 참석 수락·거절 / 문서 확인 / 진행 설정">
      <DCArtboard id="hu-a" label="A · 3-Column Dashboard" width={640}>
        <div style={{ padding:20, background:'var(--bg)', fontFamily:'Inter,sans-serif' }}>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--fg-subtle)', marginBottom:12, letterSpacing:'0.06em' }}>A · 3단 대시보드 — 참석 현황 | 제출 문서 | 체크리스트</div>
          <HostDashA/>
        </div>
      </DCArtboard>
      <DCArtboard id="hu-b" label="B · Tab-based" width={460}>
        <div style={{ padding:20, background:'var(--bg)', fontFamily:'Inter,sans-serif' }}>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--fg-subtle)', marginBottom:12, letterSpacing:'0.06em' }}>B · 탭 전환 — 참석 현황 / 제출 문서 / 진행 설정</div>
          <HostDashB/>
        </div>
      </DCArtboard>
      <DCArtboard id="hu-c" label="C · Team Card Grid" width={460}>
        <div style={{ padding:20, background:'var(--bg)', fontFamily:'Inter,sans-serif' }}>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--fg-subtle)', marginBottom:12, letterSpacing:'0.06em' }}>C · 팀 카드 그리드 — 수락/거절 인라인</div>
          <HostDashC/>
        </div>
      </DCArtboard>
    </DCSection>

    {/* Section 4 */}
    <DCSection id="step-editor" title="④ 스텝 편집" subtitle="회의 생성 시 스텝 순서 변경 · 활성/비활성 토글 · 8가지 스텝 제공">
      <DCArtboard id="se-a" label="A · Toggle Checklist" width={400}>
        <div style={{ padding:20, background:'var(--bg)', fontFamily:'Inter,sans-serif' }}>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--fg-subtle)', marginBottom:12, letterSpacing:'0.06em' }}>A · 토글 체크리스트 — 드래그 핸들 포함</div>
          <StepEditorA/>
        </div>
      </DCArtboard>
      <DCArtboard id="se-b" label="B · Cards + Reorder" width={400}>
        <div style={{ padding:20, background:'var(--bg)', fontFamily:'Inter,sans-serif' }}>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--fg-subtle)', marginBottom:12, letterSpacing:'0.06em' }}>B · 카드 + 상하 이동 버튼</div>
          <StepEditorB/>
        </div>
      </DCArtboard>
      <DCArtboard id="se-c" label="C · Flow Diagram" width={500}>
        <div style={{ padding:20, background:'var(--bg)', fontFamily:'Inter,sans-serif' }}>
          <div style={{ fontSize:10, fontWeight:700, color:'var(--fg-subtle)', marginBottom:12, letterSpacing:'0.06em' }}>C · 플로우 다이어그램 — 활성 스텝 시각화</div>
          <StepEditorC/>
        </div>
      </DCArtboard>
    </DCSection>
  </>
);

Object.assign(window, {
  SketchSections,
  DocsPickerA, DocsPickerB, DocsPickerC,
  DocListA, DocListB, DocListC,
  HostDashA, HostDashB, HostDashC,
  StepEditorA, StepEditorB, StepEditorC,
  ACTIVE_DOCS, S_AGENDAS, SUBMITTED, S_TEAMS, STEPS_INIT,
  SBtn, Dot, SLabel, StatusText, Toggle, DocIcon, AgendaSel, TeamRow,
});
