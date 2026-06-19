/* global React, Icon, Button, Badge, Avatar, AgentAvatar, TONE_COL */
const { useState: useStateOut } = React;

// Output — report-shaped artifact review

const REPORT_META = [
  ['담당', 'PMO 에이전트'],
  ['진행', '3 / 5'],
  ['검토자', '3 / 4'],
  ['상태', '검토중'],
];

const REVIEW_ITEMS = [
  {
    id: 'pay-flow',
    section: '1. 검토 범위 및 자료',
    title: '결제 생성 책임 · Stripe + 토스 SDK 분석',
    badge: ['success', '반영 가능'],
    agent: 'report',
    context: 'Stripe Elements, TossPayments 위젯, webhook 검증 흐름을 비교하고 결제 실패/취소 응답 케이스를 정리했습니다.',
    decision: 'Server-side prepare를 우선안으로 선택했습니다.',
    selected: ['서버 prepare 우선', 'webhook 검증 서버 책임', 'orderId 멱등성 보장'],
    aiComment: [
      '이 작업은 Stripe Elements와 TossPayments 위젯의 책임 범위를 비교하면서, 결제 생성 시점과 최종 승인 확정 시점이 서로 어긋날 수 있다는 전제를 두고 진행되었습니다. 공유 단계에서 “단일 단계 결제”라는 표현이 사용자 화면 기준인지, SDK 내부 처리 기준인지 불명확하다는 피드백이 있었기 때문에 문서에서는 UX 단계와 서버 처리 단계를 분리해 설명해야 합니다.',
      '현재 선택한 Server-side prepare 방식은 서버가 결제 준비, orderId 발급, webhook 검증, 멱등성 보장을 담당하고 클라이언트는 위젯 렌더링과 사용자 입력만 담당하도록 역할을 나눕니다. 이 구조는 장애 상황에서 승인 상태를 서버 기준으로 복구하기 쉽고, 중복 결제나 잘못된 fallback 전환을 줄이는 데 유리합니다.',
      '추가로 유의할 점은 Hybrid SDK 통합 방식이 아직 완전히 확정되지 않았다는 점입니다. 최종 산출물에는 “서버 확정 전 클라이언트 성공 응답을 완료로 간주하지 않는다”, “webhook 지연 시 조회 API로 상태를 재확인한다”, “orderId는 UNIQUE 제약과 재시도 정책을 함께 가진다”는 문장을 반드시 포함하는 편이 안전합니다.',
    ],
    discussion: [
      ['PM', '“단일 단계 결제”라는 표현이 사용자 여정인지 SDK 내부 처리인지 모호하다고 지적했습니다.'],
      ['Backend', '승인 완료 후 webhook 지연이 생길 수 있어 서버 확정 상태와 클라이언트 응답을 분리해야 한다고 덧붙였습니다.'],
      ['AI', '문서에는 UX 단계와 시스템 처리 단계를 별도 문장으로 분리하는 후처리를 추천했습니다.'],
    ],
  },
  {
    id: 'design-flow',
    section: '2. 디자인 시안 조정 결과',
    title: '결제 실패 복구 화면 · before -> after',
    badge: ['primary', 'A안 채택'],
    agent: 'design',
    context: '결제 실패 후 사용자가 같은 화면에서 승인 확인, 재시도, 결제 수단 변경을 이어갈 수 있는 복구 플로우를 검토했습니다.',
    decision: 'A안 “한 화면 내 복구”를 채택했습니다.',
    selected: ['같은 화면 내 복구', '승인 결과 확인 CTA 추가', '결제 수단 변경 보조 CTA 유지'],
    aiComment: [
      '이 디자인 조정은 결제 실패 화면을 단순 안내 페이지로 남길지, 사용자가 같은 화면에서 복구 행동을 이어갈 수 있게 할지 결정하는 작업이었습니다. 공유 피드백에서는 실패 사유를 알려주는 것만으로는 충분하지 않고, 승인 상태 확인과 재시도 경로가 명확해야 한다는 의견이 반복되었습니다.',
      '채택된 A안은 before 화면의 “결제가 실패했습니다” 안내를 after 화면에서 “승인 상태를 확인하고 있어요”로 바꾸고, 사용자가 같은 화면 안에서 승인 확인, 재시도, 결제 수단 변경을 선택할 수 있게 합니다. 즉, 실패를 종료 상태로 보여주기보다 복구 가능한 진행 상태로 다루는 방향입니다.',
      '추가로 유의할 점은 after 시안이 아직 기본 실패 상태만 표현한다는 점입니다. 실제 구현 전에는 “승인 확인 중”, “승인 실패 확정”, “재시도 중”, “재시도 실패”, “상담 연결 필요” 상태를 별도 화면 또는 상태 컴포넌트로 확장해야 합니다. CTA가 많아질수록 사용자의 다음 행동이 흐려질 수 있으므로 기본 CTA와 보조 CTA의 시각적 위계도 함께 점검해야 합니다.',
    ],
    discussion: [
      ['Designer', '복구 CTA가 너무 많아 보이지 않도록 기본 CTA와 보조 CTA의 시각적 위계를 분리해야 한다고 제안했습니다.'],
      ['Frontend', '승인 상태 확인 API가 느릴 때 로딩 상태와 중복 클릭 방지가 필요하다고 코멘트했습니다.'],
      ['AI', 'after 시안에는 “확인 중” 상태와 실패 재시도 상태를 추가 산출물로 남기는 것이 좋다고 판단했습니다.'],
    ],
    type: 'design',
  },
  {
    id: 'code-diff',
    section: '3. 코드 산출물 검토',
    title: 'payments fallback patch · diff 포함 여부',
    badge: ['warn', '선택 필요'],
    agent: 'code',
    context: '국내 카드 결제 실패 또는 글로벌 카드 감지 시 Stripe fallback으로 분기하고, 서버 검증 API에서 orderId 멱등성을 보장하는 패치를 검토했습니다.',
    decision: 'PR 본문에는 요약을 두고, PDF appendix에는 핵심 diff를 포함하는 방식이 권장됩니다.',
    selected: ['diff appendix 포함', 'PR 본문은 변경 요약 중심', '테스트 파일 포함'],
    aiComment: [
      '이 코드 검토는 payments fallback patch를 최종 산출물에 어떤 방식으로 포함할지 정하는 작업이었습니다. 공유 과정에서 fallback 조건이 넓어질 경우 중복 결제 위험이 커질 수 있다는 의견이 있었고, QA 관점에서는 webhook 지연과 중복 요청 테스트가 반드시 필요하다는 피드백이 있었습니다.',
      '현재 diff는 orderId 멱등성 확인과 Stripe fallback 분기 추가가 핵심입니다. 다만 전체 diff를 PR 본문에 길게 노출하면 리뷰어가 변경 의도보다 코드 블록을 먼저 읽게 되어 검토 흐름이 무거워질 수 있습니다. 따라서 보고서에는 핵심 diff를 보존하되, GitHub PR에는 변경 목적, 위험, 테스트 결과를 먼저 보여주는 방식이 적절합니다.',
      '추가로 유의할 점은 shouldUseStripeFallback 조건의 범위입니다. 국제 카드 여부, 에러 타입, 이미 승인된 주문인지 여부를 함께 확인하지 않으면 fallback 중복 호출이 발생할 수 있습니다. PR 전에는 “국제 카드 fallback 성공”, “국내 카드 실패 후 fallback 미실행”, “webhook 지연 후 상태 조회”, “동일 orderId 재요청 차단” 테스트가 포함되어야 합니다.',
    ],
    discussion: [
      ['Backend', 'fallback 조건이 너무 넓으면 중복 결제 위험이 있어 에러 타입과 카드 권역을 함께 확인해야 한다고 남겼습니다.'],
      ['QA', '중복 요청, webhook 지연, Stripe fallback 성공 케이스를 테스트 시나리오에 추가해야 한다고 요청했습니다.'],
      ['AI', 'diff는 appendix에 남기되 테스트 커버리지 요약을 산출물 처리 단계에 포함하는 것을 추천했습니다.'],
    ],
    type: 'code',
  },
];

const FINAL_AI_REVIEW = [
  '현재 리포트는 결제 책임 경계, 실패 복구 UX, 코드 변경 근거를 한 문서 안에서 추적할 수 있어 산출물 승인용으로 충분한 구조를 갖추고 있습니다.',
  '다만 Hybrid SDK 통합 방식은 아직 보류 상태이므로, PDF와 Notion 저장본에는 “최종 확정 전” 배지를 유지하는 것이 안전합니다.',
  '디자인 산출물은 before -> after 비교가 설득력을 만들고, 코드 산출물은 diff보다 테스트/리스크 요약을 먼저 노출할 때 이해 비용이 낮아집니다.',
];

const ReportBlock = ({ children, style }) => (
  <div style={{
    border: '1px solid var(--border)',
    borderRadius: 9,
    background: 'var(--bg-subtle)',
    padding: 14,
    ...style,
  }}>
    {children}
  </div>
);

const SaveSettingsPanel = ({ repo, onRepo, branch, onBranch }) => (
  <div style={{
    position: 'absolute',
    top: 52,
    right: 20,
    width: 'min(520px, calc(100% - 40px))',
    zIndex: 20,
    border: '1px solid var(--border-strong)',
    borderRadius: 10,
    background: 'var(--bg-elev-1)',
    boxShadow: 'var(--shadow-lg)',
    overflow: 'hidden',
  }}>
    <div className="h-stack between" style={{padding: '13px 14px', borderBottom: '1px solid var(--border)', gap: 12}}>
      <div>
        <div style={{fontSize: 13.5, fontWeight: 850}}>GitHub push 설정</div>
        <div style={{fontSize: 11.5, color: 'var(--fg-subtle)', marginTop: 3}}>산출물을 push할 저장소, 브랜치, 저장 경로를 확인합니다.</div>
      </div>
    </div>

    <div style={{padding: 14}}>
      <div className="h-stack gap-3" style={{alignItems: 'flex-start', marginBottom: 14}}>
        <span style={{
          width: 30,
          height: 30,
          borderRadius: 8,
          background: 'var(--primary-soft)',
          color: 'var(--primary-soft-fg)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Icon name="branch" size={15}/>
        </span>
        <div style={{fontSize: 12.4, color: 'var(--fg-muted)', lineHeight: 1.6}}>
          보고서와 관련 산출물을 아래 대상에 push합니다. 필요한 경우 브랜치를 새로 만들거나 저장 경로를 조정하세요.
        </div>
      </div>

      <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 8, marginBottom: 8}}>
        <div>
          <div className="section-title" style={{fontSize: 10, marginBottom: 6}}>저장소</div>
          <select className="select" value={repo} onChange={event => onRepo(event.target.value)} style={{width: '100%'}}>
            <option>pebble-app/spec</option>
            <option>pebble-app/web</option>
            <option>pebble-app/ios</option>
          </select>
        </div>
        <div>
          <div className="section-title" style={{fontSize: 10, marginBottom: 6}}>브랜치</div>
          <select className="select" value={branch} onChange={event => onBranch(event.target.value)} style={{width: '100%'}}>
            <option>spec/payments-v2</option>
            <option>main</option>
            <option>report/payment-output-review</option>
            <option>new branch...</option>
          </select>
        </div>
      </div>
      <div>
        <div className="section-title" style={{fontSize: 10, marginBottom: 6}}>저장 경로</div>
        <input className="input" defaultValue="docs/payments/output-review.md" style={{height: 32, fontSize: 12.5}}/>
      </div>
    </div>
  </div>
);

const SelectedOption = ({ children }) => (
  <div style={{
    height: 32,
    border: '1px solid var(--border)',
    borderRadius: 7,
    background: 'var(--bg-elev-1)',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '0 10px',
    fontSize: 12.5,
    color: 'var(--fg)',
  }}>
    <Icon name="check" size={12} color="var(--success)"/>
    {children}
  </div>
);

const DiscussionLine = ({ role, body }) => (
  <div className="h-stack gap-2" style={{alignItems: 'flex-start'}}>
    <span style={{
      minWidth: 58,
      height: 22,
      borderRadius: 999,
      background: role === 'AI' ? 'var(--primary-soft)' : 'var(--bg-elev-1)',
      color: role === 'AI' ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
      border: '1px solid var(--border)',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 10.5,
      fontWeight: 800,
      flexShrink: 0,
    }}>
      {role}
    </span>
    <div style={{fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.6}}>{body}</div>
  </div>
);

const DesignEvidence = () => (
  <ReportBlock style={{marginTop: 12, padding: 0, overflow: 'hidden'}}>
    <div className="h-stack between" style={{padding: '11px 13px', borderBottom: '1px solid var(--border)'}}>
      <div style={{fontSize: 12.5, fontWeight: 850}}>디자인 시안 렌더링</div>
    </div>
    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr'}}>
      <div style={{padding: 14, borderRight: '1px solid var(--border)'}}>
        <div className="section-title" style={{marginBottom: 9}}>Before · v0.2</div>
        <div style={{border: '1px solid var(--border)', borderRadius: 8, background: 'var(--bg-elev-1)', minHeight: 164, padding: 16}}>
          <div style={{fontSize: 11, color: 'var(--fg-subtle)', marginBottom: 10}}>결제 실패</div>
          <div style={{fontSize: 18, fontWeight: 850, marginBottom: 8}}>결제가 실패했습니다</div>
          <div style={{fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.55}}>카드사 오류가 발생했습니다. 잠시 후 다시 시도해주세요.</div>
          <div style={{height: 32, borderRadius: 7, background: 'var(--bg-inset)', marginTop: 18}}/>
        </div>
      </div>
      <div style={{padding: 14}}>
        <div className="section-title" style={{marginBottom: 9, color: 'var(--primary-soft-fg)'}}>After · v0.3 후보</div>
        <div style={{border: '1px solid var(--border)', borderRadius: 8, background: 'var(--bg-elev-1)', minHeight: 164, padding: 16}}>
          <div style={{fontSize: 11, color: 'var(--primary-soft-fg)', fontWeight: 850, marginBottom: 10}}>결제 상태 확인</div>
          <div style={{fontSize: 18, fontWeight: 850, marginBottom: 8}}>승인 상태를 확인하고 있어요</div>
          <div style={{fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.55}}>승인 결과를 먼저 확인한 뒤 같은 화면에서 재시도하거나 결제 수단을 변경합니다.</div>
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 18}}>
            <div style={{height: 32, borderRadius: 7, background: 'var(--primary)'}}/>
            <div style={{height: 32, borderRadius: 7, background: 'var(--bg-inset)', border: '1px solid var(--border)'}}/>
          </div>
        </div>
      </div>
    </div>
  </ReportBlock>
);

const CodeEvidence = ({ mode, onMode }) => (
  <ReportBlock style={{marginTop: 12, padding: 0, overflow: 'hidden'}}>
    <div className="h-stack between" style={{padding: '11px 13px', borderBottom: '1px solid var(--border)'}}>
      <div>
        <div style={{fontSize: 12.5, fontWeight: 850}}>코드 변경 표시 방식</div>
        <div style={{fontSize: 11.5, color: 'var(--fg-subtle)', marginTop: 3}}>보고서에는 diff 또는 요약 중 하나를 선택해 노출합니다.</div>
      </div>
      <div className="tab-rail" style={{width: 184}}>
        {[
          ['diff', 'Diff'],
          ['summary', '요약'],
        ].map(([id, label]) => (
          <button key={id} className={`tab${mode === id ? ' on' : ''}`} onClick={() => onMode(id)}>
            {label}
          </button>
        ))}
      </div>
    </div>
    <pre className="mono" style={{
      margin: 0,
      padding: 15,
      background: 'var(--bg-inset)',
      color: 'var(--fg-muted)',
      fontSize: 12,
      lineHeight: 1.7,
      whiteSpace: 'pre-wrap',
    }}>{mode === 'diff'
      ? `diff --git a/payments/processor.ts b/payments/processor.ts
+ import { stripeFallback } from './stripe';
+ import { ensureIdempotentOrder } from './orders';

export async function processPayment(order: Order) {
+ await ensureIdempotentOrder(order.id);
  try {
    return await toss.requestPayment(order);
  } catch (error) {
+   if (shouldUseStripeFallback(order, error)) {
+     return stripeFallback(order);
+   }
    throw error;
  }
}`
      : `표시 가이드
- PR 본문: 변경 의도, 위험, 테스트 결과를 먼저 요약합니다.
- PDF appendix: 핵심 diff만 포함합니다.
- Notion 저장본: 변경 파일 목록과 관련 결정 링크를 함께 남깁니다.

변경 파일
- payments/processor.ts
- payments/orders.ts
- payments/processor.test.ts`}</pre>
  </ReportBlock>
);

const ReviewItem = ({ item, diffMode, onDiffMode }) => (
  <section style={{marginTop: 26}}>
    <h2 style={{fontSize: 15.5, fontWeight: 850, marginBottom: 8}}>{item.section}</h2>
    <p style={{fontSize: 12.8, color: 'var(--fg-muted)', lineHeight: 1.65, marginBottom: 12}}>{item.context}</p>

    <ReportBlock>
      <div className="h-stack between" style={{alignItems: 'flex-start', gap: 12, marginBottom: 12}}>
        <div className="h-stack gap-3" style={{alignItems: 'flex-start'}}>
          <AgentAvatar kind={item.agent} size={28}/>
          <div>
            <div style={{fontSize: 13.5, fontWeight: 850, marginBottom: 4}}>{item.title}</div>
            <div style={{fontSize: 11.5, color: 'var(--fg-subtle)'}}>선택 결과 · {item.decision}</div>
          </div>
        </div>
        <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:TONE_COL[item.badge[0]]}}><span style={{width:6,height:6,borderRadius:'50%',background:TONE_COL[item.badge[0]],flexShrink:0}}/>{item.badge[1]}</span>
      </div>

      <div style={{display: 'grid', gap: 7, marginBottom: 12}}>
        {item.selected.map(option => <SelectedOption key={option}>{option}</SelectedOption>)}
      </div>

      <ReportBlock style={{background: 'var(--primary-soft)', marginBottom: 12}}>
        <div className="h-stack gap-2" style={{marginBottom: 7}}>
          <Icon name="sparkles" size={13} color="var(--primary-soft-fg)"/>
          <div style={{fontSize: 12.5, fontWeight: 850}}>AI 코멘트</div>
        </div>
        <div className="v-stack gap-2">
          {item.aiComment.map((line, index) => (
            <div key={`${item.id}-ai-${index}`} style={{fontSize: 12.5, color: 'var(--fg)', lineHeight: 1.7}}>
              {line}
            </div>
          ))}
        </div>
      </ReportBlock>

      <div className="section-title" style={{marginBottom: 9}}>논의 요약</div>
      <div className="v-stack gap-2">
        {item.discussion.map(([role, body]) => <DiscussionLine key={`${item.id}-${role}`} role={role} body={body}/>)}
      </div>

      {item.type === 'design' && <DesignEvidence/>}
      {item.type === 'code' && <CodeEvidence mode={diffMode} onMode={onDiffMode}/>}
    </ReportBlock>
  </section>
);

const OutputReport = () => {
  const [diffMode, setDiffMode] = useStateOut('diff');
  const [savePanelOpen, setSavePanelOpen] = useStateOut(false);
  const [repo, setRepo] = useStateOut('pebble-app/spec');
  const [branch, setBranch] = useStateOut('spec/payments-v2');

  return (
    <div style={{
      height: '100%',
      minHeight: 0,
      overflow: 'auto',
      background: 'var(--bg-inset)',
    }} className="col-scroll">
      <div className="h-stack between" style={{
        padding: '13px 20px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg-elev-1)',
        position: 'sticky',
        top: 0,
        zIndex: 5,
      }}>
        <div className="h-stack gap-3">
          <span style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: 'var(--primary-soft)',
            color: 'var(--primary-soft-fg)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Icon name="file" size={16}/>
          </span>
          <div>
            <div style={{fontSize: 14, fontWeight: 850}}>Output · AI 리포트</div>
            <div style={{fontSize: 12, color: 'var(--fg-muted)', marginTop: 2}}>공유 & 피드백 결과 기반 최종 검토 문서</div>
          </div>
        </div>
        <div className="h-stack gap-2">
          <Button variant="secondary" icon="file">PDF</Button>
          <Button
            variant={savePanelOpen ? 'primary' : 'secondary'}
            icon="branch"
            onClick={() => setSavePanelOpen(open => !open)}
          >
            GitHub
          </Button>
          <Button icon="check">저장 실행</Button>
        </div>
        {savePanelOpen && (
          <SaveSettingsPanel
            repo={repo}
            onRepo={setRepo}
            branch={branch}
            onBranch={setBranch}
          />
        )}
      </div>

      <div style={{padding: '24px 0 46px'}}>
        <article style={{
          width: 780,
          margin: '0 auto',
          background: 'var(--bg-elev-1)',
          border: '1px solid var(--border)',
          borderRadius: 10,
          boxShadow: 'var(--shadow-sm)',
          padding: '34px 38px',
        }}>
          <header className="h-stack between" style={{alignItems: 'flex-start', gap: 18, marginBottom: 26}}>
            <div>
              <div className="section-title" style={{marginBottom: 10}}>PRD_NET-OUTPUT · v1.5</div>
              <h1 style={{fontSize: 25, lineHeight: 1.25, fontWeight: 850, marginBottom: 10}}>
                결제 모듈 산출물 후처리 검토 보고서
              </h1>
              <div style={{fontSize: 12.8, color: 'var(--fg-muted)', lineHeight: 1.65, maxWidth: 580}}>
                공유 & 피드백 탭에서 조정한 선택 결과와 이어진 논의를 AI가 다시 요약한 보고서입니다.
                디자인은 before → after로 렌더링하고, 코드는 diff 또는 요약 방식으로 확인할 수 있습니다.
              </div>
            </div>
            <div style={{textAlign: 'right', flexShrink: 0}}>
              <span style={{fontSize:11,fontWeight:500,color:'var(--primary)'}}>AI 검토 완료</span>
              <div style={{height: 7}}/>
              <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--warn)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--warn)',flexShrink:0}}/>보류 1건</span>
              <div className="mono" style={{fontSize: 11, color: 'var(--fg-subtle)', marginTop: 8}}>Updated 14:56</div>
            </div>
          </header>

          <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 26}}>
            {REPORT_META.map(([label, value]) => (
              <div key={label} style={{border: '1px solid var(--border)', borderRadius: 7, padding: '10px 11px', background: 'var(--bg-subtle)'}}>
                <div style={{fontSize: 10.5, color: 'var(--fg-subtle)', marginBottom: 5}}>{label}</div>
                <div style={{fontSize: 12.5, fontWeight: 850}}>{value}</div>
              </div>
            ))}
          </div>

          {REVIEW_ITEMS.map(item => (
            <ReviewItem key={item.id} item={item} diffMode={diffMode} onDiffMode={setDiffMode}/>
          ))}

          <section style={{marginTop: 30}}>
            <h2 style={{fontSize: 15.5, fontWeight: 850, marginBottom: 8}}>4. AI 리포트 검토 후 최종 견해</h2>
            <ReportBlock style={{background: 'var(--primary-soft)', borderColor: 'var(--border-strong)'}}>
              <div className="h-stack gap-3" style={{alignItems: 'flex-start', marginBottom: 12}}>
                <AgentAvatar kind="orchestrator" size={30}/>
                <div>
                  <div style={{fontSize: 13.5, fontWeight: 850, marginBottom: 4}}>AI Reviewer</div>
                  <div style={{fontSize: 11.5, color: 'var(--fg-subtle)'}}>보고서 전체, 선택 결과, 후처리 가능성을 종합해 작성</div>
                </div>
              </div>
              <div className="v-stack gap-2">
                {FINAL_AI_REVIEW.map(line => (
                  <div key={line} className="h-stack gap-2" style={{alignItems: 'flex-start'}}>
                    <Icon name="check" size={12} color="var(--primary-soft-fg)" style={{marginTop: 4}}/>
                    <div style={{fontSize: 12.8, lineHeight: 1.7, color: 'var(--fg)'}}>{line}</div>
                  </div>
                ))}
              </div>
            </ReportBlock>
          </section>

          <footer className="h-stack between" style={{
            marginTop: 28,
            paddingTop: 18,
            borderTop: '1px solid var(--border)',
            color: 'var(--fg-subtle)',
            fontSize: 11.5,
          }}>
            <span>Collab.AI Output Report</span>
            <span className="mono">PDF · GitHub · Notion ready</span>
          </footer>
        </article>
      </div>
    </div>
  );
};

const Output = () => <OutputReport/>;

Object.assign(window, { Output });
