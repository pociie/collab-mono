const LANG_OPTIONS = [
  { value: 'ko', label: '한국어' },
  { value: 'en', label: 'English' },
  { value: 'ja', label: '日本語' },
];

export function GeneralPanel() {
  return (
    <>
      <div className="stm-section">언어</div>

      <div className="stm-row">
        <div className="stm-row-meta">
          <div className="stm-row-label">인터페이스 언어</div>
          <div className="stm-row-desc">앱 전체 UI에 적용됩니다.</div>
        </div>
        <select className="sp-field" style={{ width: 120 }} defaultValue="ko">
          {LANG_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="stm-row">
        <div className="stm-row-meta">
          <div className="stm-row-label">발화 언어</div>
          <div className="stm-row-desc">음성 입력 인식 언어를 설정합니다.</div>
        </div>
        <select className="sp-field" style={{ width: 120 }} defaultValue="ko">
          {LANG_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="stm-section">알림</div>

      <div className="stm-row">
        <div className="stm-row-meta">
          <div className="stm-row-label">에이전트 완료 알림</div>
          <div className="stm-row-desc">서브에이전트 작업이 완료되면 알려줍니다.</div>
        </div>
        <ToggleButton defaultOn />
      </div>

      <div className="stm-row">
        <div className="stm-row-meta">
          <div className="stm-row-label">미션 블로킹 알림</div>
          <div className="stm-row-desc">진행이 멈춘 미션이 있을 때 알려줍니다.</div>
        </div>
        <ToggleButton defaultOn />
      </div>

      <div className="stm-row">
        <div className="stm-row-meta">
          <div className="stm-row-label">팀 멤버 활동 알림</div>
          <div className="stm-row-desc">팀원이 문서를 수정하거나 댓글을 달 때 알려줍니다.</div>
        </div>
        <ToggleButton />
      </div>

      <div className="stm-section">데이터</div>

      <div className="stm-row">
        <div className="stm-row-meta">
          <div className="stm-row-label">사용 통계 수집</div>
          <div className="stm-row-desc">앱 품질 개선을 위한 익명 통계를 전송합니다.</div>
        </div>
        <ToggleButton defaultOn />
      </div>
    </>
  );
}

function ToggleButton({ defaultOn = false }: { defaultOn?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      className={`sp-toggle${defaultOn ? '' : ''}`}
      data-on={defaultOn ? '1' : '0'}
      onClick={e => {
        const btn = e.currentTarget;
        const next = btn.dataset.on === '1' ? '0' : '1';
        btn.dataset.on = next;
      }}
    >
      <i />
    </button>
  );
}
