/* global React, Icon, Button, Badge, Avatar, AgentAvatar, AGENTS */
const { useState: useStateDec } = React;

// =====================================================================
// Decision card templates — 3 종류
//
//   template: 'simple' | 'code' | 'design'
//
// 모든 카드는 한 번 응답하면 잠기고, 다음 메시지로 에이전트의 후속 작업
// (어떤 답을 받았는지 확인 + 이후 단계)이 자동으로 채워집니다.
// =====================================================================

// ---------------- Shared header ----------------
const DecisionHeader = ({ agent, label = '결정 요청', priority = 'normal', ago = '방금' }) => (
  <div className="h-stack gap-2" style={{marginBottom: 10}}>
    <AgentAvatar kind={agent} size={18}/>
    <span style={{fontSize: 11, fontWeight: 600, color: 'var(--primary-soft-fg)', letterSpacing: '0.06em', textTransform: 'uppercase'}}>
      ⏵ {label}
    </span>
    {priority === 'urgent' && <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--warn)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--warn)',flexShrink:0}}/>긴급</span>}
    <span style={{marginLeft: 'auto', fontSize: 11, color: 'var(--fg-subtle)'}}>{ago}</span>
  </div>
);

const ConfirmedAnswer = ({ option, onUndo }) => (
  <div style={{
    background: 'var(--success-soft)',
    border: '1px solid rgba(59,179,113,0.3)',
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
  }}>
    <div className="h-stack gap-2" style={{fontSize: 12, color: 'var(--success)', fontWeight: 500}}>
      <Icon name="check" size={13}/>
      적용됨: <span style={{color: 'var(--fg-strong)'}}>{option.label}</span>
      <button onClick={onUndo} style={{
        marginLeft: 'auto', background: 'transparent', border: 'none',
        color: 'var(--fg-muted)', fontSize: 11, cursor: 'pointer', fontFamily: 'inherit',
      }}>되돌리기</button>
    </div>
  </div>
);

// ---------------- 1. Simple decision — with references & sources ----------------
const SimpleDecisionCard = ({ d, onChoose }) => {
  const [chosen, setChosen] = useStateDec(null);
  const [expanded, setExpanded] = useStateDec(null);

  return (
    <div style={{
      background: 'var(--bg-elev-2)',
      border: '1px solid var(--border)',
      borderRadius: 10,
      padding: 14,
    }}>
      <DecisionHeader agent={d.agent} priority={d.priority} ago={d.ago}/>
      <div style={{fontSize: 13, marginBottom: 12, lineHeight: 1.55, color: 'var(--fg)'}}>{d.question}</div>

      {d.context && (
        <div style={{
          fontSize: 12, color: 'var(--fg-muted)',
          background: 'var(--bg-inset)', borderRadius: 8, padding: '8px 10px',
          marginBottom: 10, lineHeight: 1.6,
          borderLeft: '2px solid var(--info)',
        }}>
          {d.context}
        </div>
      )}

      <div className="v-stack gap-2">
        {d.options.map((o, i) => {
          const isChosen = chosen === i;
          const isExpanded = expanded === i;
          return (
            <div key={i} className="option-card" style={{
              padding: 12,
              borderColor: isChosen ? 'var(--primary)' : 'var(--border)',
              background: isChosen ? 'var(--primary-soft)' : 'var(--bg-elev-1)',
              opacity: chosen !== null && !isChosen ? 0.5 : 1,
              cursor: chosen === null ? 'pointer' : 'default',
              transition: 'all 160ms var(--ease)',
            }} onClick={() => { if (chosen === null) { setChosen(i); onChoose?.(i, o); }}}>
              <div className="h-stack between" style={{marginBottom: 4}}>
                <div className="label">{o.label}</div>
                {o.source && (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    fontSize: 10.5, color: o.source.kind === 'verify' ? 'var(--warn)' : 'var(--fg-subtle)',
                    background: o.source.kind === 'verify' ? 'var(--warn-soft)' : 'var(--bg-subtle)',
                    padding: '2px 6px', borderRadius: 999, fontWeight: 500,
                  }}>
                    <Icon name={o.source.kind === 'verify' ? 'sparkles' : 'file'} size={9}/>
                    {o.source.text}
                  </span>
                )}
              </div>
              <div style={{fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.55, marginBottom: o.example ? 6 : 0}}>
                {o.desc}
              </div>
              {o.example && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); setExpanded(isExpanded ? null : i); }}
                    style={{
                      background: 'transparent', border: 'none', padding: 0,
                      color: 'var(--primary-soft-fg)', fontSize: 11, cursor: 'pointer',
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      fontFamily: 'inherit',
                      marginTop: 4,
                    }}>
                    <Icon name="chevron" size={10} style={{transform: isExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 120ms'}}/>
                    참고 예시 {isExpanded ? '접기' : '보기'}
                  </button>
                  {isExpanded && (
                    <div style={{
                      marginTop: 8, padding: '10px 12px',
                      background: 'var(--bg-inset)', borderRadius: 6,
                      fontSize: 11.5, lineHeight: 1.65, color: 'var(--fg-muted)',
                      borderLeft: '2px solid var(--border-strong)',
                    }}>
                      {o.example}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {chosen === null && (
        <div className="h-stack gap-2" style={{marginTop: 10}}>
          <Button variant="ghost" size="sm" icon="plus">직접 입력</Button>
          <Button variant="ghost" size="sm" icon="clock">나중에 결정</Button>
        </div>
      )}
      {chosen !== null && <ConfirmedAnswer option={d.options[chosen]} onUndo={() => setChosen(null)}/>}
    </div>
  );
};

// ---------------- 2. Code decision — with on-demand code examples ----------------
const CodeDecisionCard = ({ d, onChoose }) => {
  const [chosen, setChosen] = useStateDec(null);
  const [showCode, setShowCode] = useStateDec(null);

  return (
    <div style={{
      background: 'var(--bg-elev-2)',
      border: '1px solid var(--border)',
      borderRadius: 10,
      padding: 14,
    }}>
      <DecisionHeader agent={d.agent} label="코드 결정 요청" priority={d.priority} ago={d.ago}/>
      <div style={{fontSize: 13, marginBottom: 12, lineHeight: 1.55, color: 'var(--fg)'}}>{d.question}</div>

      {d.targetFile && (
        <div className="h-stack gap-2 mono" style={{
          fontSize: 11, color: 'var(--fg-muted)', marginBottom: 10,
          background: 'var(--bg-inset)', padding: '6px 10px', borderRadius: 6,
        }}>
          <Icon name="file" size={11}/>
          {d.targetFile}
        </div>
      )}

      <div className="v-stack gap-2">
        {d.options.map((o, i) => {
          const isChosen = chosen === i;
          const isShown  = showCode === i;
          return (
            <div key={i} style={{
              border: `1px solid ${isChosen ? 'var(--primary)' : 'var(--border)'}`,
              background: isChosen ? 'var(--primary-soft)' : 'var(--bg-elev-1)',
              borderRadius: 10, padding: 12,
              opacity: chosen !== null && !isChosen ? 0.5 : 1,
              transition: 'all 160ms var(--ease)',
            }}>
              <div className="h-stack between" style={{marginBottom: 6, cursor: chosen === null ? 'pointer' : 'default'}}
                   onClick={() => { if (chosen === null) { setChosen(i); onChoose?.(i, o); }}}>
                <div className="h-stack gap-2">
                  <span className="label" style={{color: 'var(--primary-soft-fg)', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase'}}>{o.label}</span>
                  {o.tags && o.tags.map((t, j) => (
                    <span key={j} className="chip" style={{height: 18, padding: '0 6px', fontSize: 10}}>{t}</span>
                  ))}
                </div>
                {o.complexity && (
                  <span style={{fontSize: 10.5, color: 'var(--fg-subtle)'}} className="mono">
                    복잡도 {'●'.repeat(o.complexity)}{'○'.repeat(5 - o.complexity)}
                  </span>
                )}
              </div>
              <div style={{fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.55, marginBottom: o.code ? 8 : 0}}>{o.desc}</div>
              {o.code && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); setShowCode(isShown ? null : i); }}
                    style={{
                      background: 'var(--bg-elev-2)', border: '1px dashed var(--border-strong)',
                      color: 'var(--fg-muted)', fontSize: 11, cursor: 'pointer',
                      borderRadius: 6, padding: '5px 10px',
                      display: 'inline-flex', alignItems: 'center', gap: 5,
                      fontFamily: 'inherit',
                    }}>
                    <Icon name="code" size={11}/>
                    {isShown ? '예시 코드 접기' : '예시 코드 요청'}
                  </button>
                  {isShown && (
                    <pre className="mono" style={{
                      margin: '8px 0 0', padding: 10,
                      background: 'var(--bg-inset)',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      fontSize: 11.5, lineHeight: 1.6, overflow: 'auto',
                      maxHeight: 180,
                    }}>{o.code}</pre>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {chosen === null && (
        <div className="h-stack gap-2" style={{marginTop: 10}}>
          <Button variant="ghost" size="sm" icon="plus">대안 제시</Button>
          <Button variant="ghost" size="sm" icon="sparkles">에이전트에게 다시 분석 요청</Button>
        </div>
      )}
      {chosen !== null && <ConfirmedAnswer option={d.options[chosen]} onUndo={() => { setChosen(null); setShowCode(null); }}/>}
    </div>
  );
};

// ---------------- 3. Design decision — visual previews ----------------
const DesignThumbnail = ({ kind }) => {
  // 작은 모킹 시안 — 옵션마다 다른 시각
  const previews = {
    'social-first': (
      <svg viewBox="0 0 160 110" width="100%" height="100%">
        <rect width="160" height="110" fill="var(--bg-elev-2)"/>
        <rect x="34" y="14" width="92" height="6" rx="2" fill="var(--fg-strong)" opacity="0.8"/>
        <rect x="44" y="24" width="72" height="4" rx="2" fill="var(--fg-muted)" opacity="0.6"/>
        {/* 3 social buttons */}
        <rect x="20" y="40" width="120" height="16" rx="3" fill="var(--primary)"/>
        <rect x="20" y="60" width="120" height="16" rx="3" fill="var(--bg-elev-1)" stroke="var(--border-strong)" strokeWidth="0.5"/>
        <rect x="20" y="80" width="120" height="16" rx="3" fill="var(--bg-elev-1)" stroke="var(--border-strong)" strokeWidth="0.5"/>
        <rect x="60" y="100" width="40" height="3" rx="1" fill="var(--fg-subtle)"/>
      </svg>
    ),
    'email-first': (
      <svg viewBox="0 0 160 110" width="100%" height="100%">
        <rect width="160" height="110" fill="var(--bg-elev-2)"/>
        <rect x="34" y="14" width="92" height="6" rx="2" fill="var(--fg-strong)" opacity="0.8"/>
        <rect x="20" y="32" width="120" height="14" rx="3" fill="var(--bg-elev-1)" stroke="var(--border-strong)" strokeWidth="0.5"/>
        <rect x="20" y="50" width="120" height="14" rx="3" fill="var(--bg-elev-1)" stroke="var(--border-strong)" strokeWidth="0.5"/>
        <rect x="20" y="70" width="120" height="14" rx="3" fill="var(--primary)"/>
        {/* divider with 'or' */}
        <line x1="20" y1="92" x2="65" y2="92" stroke="var(--border)" strokeWidth="0.5"/>
        <line x1="95" y1="92" x2="140" y2="92" stroke="var(--border)" strokeWidth="0.5"/>
        <text x="80" y="94" fontSize="4" fill="var(--fg-subtle)" textAnchor="middle">or</text>
        <circle cx="68"  cy="103" r="3" fill="var(--fg-muted)" opacity="0.6"/>
        <circle cx="80"  cy="103" r="3" fill="var(--fg-muted)" opacity="0.6"/>
        <circle cx="92"  cy="103" r="3" fill="var(--fg-muted)" opacity="0.6"/>
      </svg>
    ),
    'magic-link': (
      <svg viewBox="0 0 160 110" width="100%" height="100%">
        <rect width="160" height="110" fill="var(--bg-elev-2)"/>
        <rect x="40" y="16" width="80" height="6" rx="2" fill="var(--fg-strong)" opacity="0.8"/>
        <rect x="32" y="28" width="96" height="4" rx="2" fill="var(--fg-muted)" opacity="0.5"/>
        <rect x="20" y="46" width="120" height="14" rx="3" fill="var(--bg-elev-1)" stroke="var(--border-strong)" strokeWidth="0.5"/>
        <rect x="20" y="66" width="120" height="14" rx="3" fill="var(--primary)"/>
        <text x="80" y="76" fontSize="5" fill="var(--fg-on-primary)" textAnchor="middle" fontWeight="600">메일로 링크 받기</text>
        <rect x="40" y="92" width="80" height="3" rx="1" fill="var(--fg-subtle)"/>
      </svg>
    ),
  };
  return previews[kind] || (
    <svg viewBox="0 0 160 110" width="100%" height="100%">
      <rect width="160" height="110" fill="var(--bg-subtle)"/>
      <text x="80" y="60" fontSize="8" fill="var(--fg-subtle)" textAnchor="middle">미리보기</text>
    </svg>
  );
};

const DesignDecisionCard = ({ d, onChoose }) => {
  const [chosen, setChosen] = useStateDec(null);
  const [zoom, setZoom] = useStateDec(null);

  return (
    <div style={{
      background: 'var(--bg-elev-2)',
      border: '1px solid var(--border)',
      borderRadius: 10,
      padding: 14,
    }}>
      <DecisionHeader agent={d.agent} label="디자인 결정 요청" priority={d.priority} ago={d.ago}/>
      <div style={{fontSize: 13, marginBottom: 12, lineHeight: 1.55, color: 'var(--fg)'}}>{d.question}</div>

      {/* Side-by-side thumbnails */}
      <div style={{
        display: 'grid', gridTemplateColumns: `repeat(${d.options.length}, 1fr)`, gap: 10,
        marginBottom: 8,
      }}>
        {d.options.map((o, i) => {
          const isChosen = chosen === i;
          return (
            <button key={i}
                    onClick={() => {
                      if (chosen === null) { setChosen(i); onChoose?.(i, o); }
                      else if (chosen === i) { setZoom(zoom === i ? null : i); }
                    }}
                    disabled={false}
                    style={{
                      background: isChosen ? 'var(--primary-soft)' : 'var(--bg-elev-1)',
                      border: `1.5px solid ${isChosen ? 'var(--primary)' : 'var(--border)'}`,
                      borderRadius: 8, padding: 6,
                      cursor: 'pointer',
                      opacity: chosen !== null && !isChosen ? 0.45 : 1,
                      transition: 'all 160ms var(--ease)',
                      fontFamily: 'inherit',
                      textAlign: 'left',
                    }}>
              <div style={{
                aspectRatio: '160/110',
                background: 'var(--bg-elev-2)',
                borderRadius: 5,
                overflow: 'hidden',
                marginBottom: 6,
              }}>
                <DesignThumbnail kind={o.preview}/>
              </div>
              <div style={{fontSize: 11, fontWeight: 600, color: isChosen ? 'var(--primary-soft-fg)' : 'var(--fg)', marginBottom: 2}}>
                {o.label}
              </div>
              <div style={{fontSize: 10.5, color: 'var(--fg-muted)', lineHeight: 1.4}}>{o.short}</div>
            </button>
          );
        })}
      </div>

      {/* Expected outcome — preview of effects */}
      {(chosen !== null || zoom !== null) && (() => {
        const idx = zoom !== null ? zoom : chosen;
        const o = d.options[idx];
        return (
          <div style={{
            background: 'var(--bg-inset)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: 12,
            marginTop: 8,
          }}>
            <div className="h-stack between" style={{marginBottom: 8}}>
              <span style={{fontSize: 11, fontWeight: 600, color: 'var(--fg-muted)', letterSpacing: '0.06em', textTransform: 'uppercase'}}>
                결과 예상 · {o.label}
              </span>
              <button onClick={() => setZoom(null)} style={{background: 'transparent', border: 'none', color: 'var(--fg-subtle)', fontSize: 11, cursor: 'pointer', display: zoom !== null ? 'inline-flex' : 'none', fontFamily: 'inherit'}}>닫기</button>
            </div>
            <div className="v-stack gap-2" style={{fontSize: 12, color: 'var(--fg)', lineHeight: 1.6}}>
              {(o.outcomes || []).map((line, j) => (
                <div key={j} className="h-stack gap-2" style={{alignItems: 'flex-start'}}>
                  <span style={{
                    marginTop: 5, width: 5, height: 5, borderRadius: 999,
                    background: line.startsWith('-') ? 'var(--danger)' : 'var(--success)',
                    flexShrink: 0,
                  }}/>
                  <span>{line.replace(/^[+-]\s*/, '')}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {chosen === null && (
        <div className="h-stack gap-2" style={{marginTop: 10}}>
          <Button variant="ghost" size="sm" icon="image">고해상도 시안 보기</Button>
          <Button variant="ghost" size="sm" icon="plus">대안 요청</Button>
        </div>
      )}
      {chosen !== null && <ConfirmedAnswer option={d.options[chosen]} onUndo={() => { setChosen(null); setZoom(null); }}/>}
    </div>
  );
};

// ---------------- Dispatcher ----------------
const DecisionCard = ({ d, onChoose }) => {
  if (d.template === 'code')   return <CodeDecisionCard   d={d} onChoose={onChoose}/>;
  if (d.template === 'design') return <DesignDecisionCard d={d} onChoose={onChoose}/>;
  return <SimpleDecisionCard d={d} onChoose={onChoose}/>;
};

// ---------------- Sub-agent completion card ----------------
const AgentCompletionCard = ({ c }) => (
  <div style={{
    background: 'var(--bg-elev-1)',
    border: '1px solid rgba(59,179,113,0.4)',
    borderRadius: 10,
    padding: 14,
    boxShadow: '0 0 0 4px rgba(59,179,113,0.06)',
  }}>
    <div className="h-stack gap-2" style={{marginBottom: 10}}>
      <div style={{
        width: 28, height: 28, borderRadius: 999,
        background: 'var(--success-soft)',
        color: 'var(--success)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon name="check" size={14}/>
      </div>
      <div style={{flex: 1}}>
        <div className="h-stack gap-2">
          <AgentAvatar kind={c.agent} size={16}/>
          <span style={{fontSize: 12.5, fontWeight: 600}}>{AGENTS[c.agent].name} 작업 완료</span>
          <span style={{marginLeft: 'auto', fontSize: 11, color: 'var(--fg-subtle)'}}>{c.ago}</span>
        </div>
        <div style={{fontSize: 12, color: 'var(--fg-muted)', marginTop: 2}}>{c.task}</div>
      </div>
    </div>

    {c.summary && (
      <div className="v-stack gap-1" style={{
        background: 'var(--bg-elev-2)', borderRadius: 8, padding: '10px 12px', marginBottom: 10,
      }}>
        {c.summary.map((s, i) => (
          <div key={i} className="h-stack gap-2" style={{fontSize: 12, color: 'var(--fg)', alignItems: 'flex-start'}}>
            <Icon name="check" size={11} color="var(--success)" style={{marginTop: 3, flexShrink: 0}}/>
            <span style={{lineHeight: 1.55}}>{s}</span>
          </div>
        ))}
      </div>
    )}

    <div className="h-stack gap-2">
      <Button size="sm" variant="secondary" icon="file">결과 보기</Button>
      <Button size="sm" variant="ghost">수정 요청</Button>
      <Button size="sm" variant="ghost" icon="check">다음 단계</Button>
    </div>
  </div>
);

Object.assign(window, { DecisionCard, AgentCompletionCard, SimpleDecisionCard, CodeDecisionCard, DesignDecisionCard });
