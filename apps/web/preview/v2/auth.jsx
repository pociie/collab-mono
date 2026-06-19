/* global React, Icon, Button, Avatar, CollabMark, TEAM_ACCOUNTS */
const { useState: useStateAuth } = React;

// =====================================================================
// Auth flow — 로그인 / 회원가입 / 팀 선택 (간단 버전)
// =====================================================================

const AUTH_TEAMS = (typeof TEAM_ACCOUNTS !== 'undefined' && TEAM_ACCOUNTS) ? TEAM_ACCOUNTS : [
  { id: 'product', name: 'Product Team', lang: '한국어', members: [{ initials: 'JL', color: '#8E97E8' }, { initials: 'MK', color: '#D070BC' }, { initials: 'YS', color: '#6671C7' }] },
  { id: 'platform', name: 'Platform API', lang: 'English', members: [{ initials: 'PS', color: '#3BB371' }, { initials: 'KD', color: '#2C7CD1' }] },
  { id: 'growth', name: 'Growth', lang: '한국어', members: [{ initials: 'Sh', color: '#E3A53A' }, { initials: 'YC', color: '#6FB5B2' }] },
];

const AuthField = ({ label, type = 'text', value, onChange, placeholder, icon, autoFocus }) => (
  <label style={{ display: 'block' }}>
    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fg-muted)', marginBottom: 6 }}>{label}</div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 40, padding: '0 12px', background: 'var(--bg-elev-2)', border: '1px solid var(--border)', borderRadius: 8, transition: 'border-color 120ms var(--ease)' }}
      onFocusCapture={(e) => { e.currentTarget.style.borderColor = 'var(--primary)'; }}
      onBlurCapture={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; }}>
      {icon && <Icon name={icon} size={14} color="var(--fg-subtle)" />}
      <input
        type={type}
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', color: 'var(--fg)', fontSize: 13.5, fontFamily: 'inherit' }} />
    </div>
  </label>
);

const AuthShell = ({ children }) => (
  <div className="dot-canvas" style={{
    position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'var(--bg)', padding: 24, overflow: 'auto'
  }}>
    <div style={{ width: '100%', maxWidth: 384 }}>
      <div className="h-stack gap-2" style={{ justifyContent: 'center', marginBottom: 22 }}>
        <CollabMark size={26} />
        <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}><b>Collab</b><span style={{ color: 'var(--fg-muted)' }}>.AI</span></div>
      </div>
      <div style={{ background: 'var(--bg-elev-1)', border: '1px solid var(--border)', borderRadius: 14, padding: 28, boxShadow: 'var(--shadow-md)' }}>
        {children}
      </div>
    </div>
  </div>
);

const LinkBtn = ({ children, onClick }) => (
  <button onClick={onClick} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary-soft-fg)', fontWeight: 600, fontFamily: 'inherit', fontSize: 'inherit', padding: 0 }}>
    {children}
  </button>
);

// ---------- Login ----------
const LoginScreen = ({ onLogin, onGotoSignup }) => {
  const [id, setId] = useStateAuth('');
  const [pw, setPw] = useStateAuth('');
  return (
    <AuthShell>
      <h1 style={{ fontSize: 19, fontWeight: 700, marginBottom: 4 }}>다시 오신 걸 환영해요</h1>
      <p style={{ fontSize: 12.5, color: 'var(--fg-muted)', marginBottom: 22, lineHeight: 1.6 }}>아이디로 로그인하고 팀 작업을 이어가세요.</p>
      <div className="v-stack gap-4">
        <AuthField label="아이디" icon="users" value={id} onChange={setId} placeholder="아이디 입력" autoFocus />
        <AuthField label="패스워드" type="password" icon="settings" value={pw} onChange={setPw} placeholder="패스워드 입력" />
      </div>
      <Button size="lg" icon="chevron" onClick={onLogin} style={{ width: '100%', justifyContent: 'center', marginTop: 22 }}>로그인</Button>
      <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', textAlign: 'center', marginTop: 18 }}>
        계정이 없으신가요? <LinkBtn onClick={onGotoSignup}>회원가입</LinkBtn>
      </div>
    </AuthShell>
  );
};

// ---------- Signup ----------
const SignupScreen = ({ onSignup, onGotoLogin }) => {
  const [name, setName] = useStateAuth('');
  const [id, setId] = useStateAuth('');
  const [pw, setPw] = useStateAuth('');
  return (
    <AuthShell>
      <h1 style={{ fontSize: 19, fontWeight: 700, marginBottom: 4 }}>계정 만들기</h1>
      <p style={{ fontSize: 12.5, color: 'var(--fg-muted)', marginBottom: 22, lineHeight: 1.6 }}>이름, 아이디, 패스워드만 입력하면 시작할 수 있어요.</p>
      <div className="v-stack gap-4">
        <AuthField label="이름" icon="users" value={name} onChange={setName} placeholder="이름 입력" autoFocus />
        <AuthField label="아이디" icon="sparkles" value={id} onChange={setId} placeholder="사용할 아이디" />
        <AuthField label="패스워드" type="password" icon="settings" value={pw} onChange={setPw} placeholder="패스워드 입력" />
      </div>
      <Button size="lg" icon="check" onClick={onSignup} style={{ width: '100%', justifyContent: 'center', marginTop: 22 }}>가입하고 시작하기</Button>
      <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', textAlign: 'center', marginTop: 18 }}>
        이미 계정이 있으신가요? <LinkBtn onClick={onGotoLogin}>로그인</LinkBtn>
      </div>
    </AuthShell>
  );
};

// ---------- Team select ----------
const TeamSelectScreen = ({ onEnter }) => {
  const [picked, setPicked] = useStateAuth(AUTH_TEAMS[0] ? AUTH_TEAMS[0].id : null);
  return (
    <AuthShell>
      <h1 style={{ fontSize: 19, fontWeight: 700, marginBottom: 4 }}>팀 선택</h1>
      <p style={{ fontSize: 12.5, color: 'var(--fg-muted)', marginBottom: 20, lineHeight: 1.6 }}>작업을 이어갈 팀을 선택하세요.</p>
      <div className="v-stack gap-2">
        {AUTH_TEAMS.map((t) => {
          const on = picked === t.id;
          return (
            <button key={t.id} onClick={() => setPicked(t.id)} style={{
              display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '12px 14px',
              borderRadius: 10, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
              background: on ? 'var(--primary-soft)' : 'var(--bg-elev-2)',
              border: '1px solid ' + (on ? 'var(--primary)' : 'var(--border)'),
              transition: 'all 120ms var(--ease)'
            }}>
              <div style={{ width: 34, height: 34, borderRadius: 9, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: on ? 'var(--primary)' : 'var(--bg-inset)', color: on ? 'var(--fg-on-primary)' : 'var(--fg-muted)', fontSize: 13, fontWeight: 800 }}>
                {t.name.slice(0, 1)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: on ? 'var(--primary-soft-fg)' : 'var(--fg)' }}>{t.name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--fg-subtle)', marginTop: 1 }}>{(t.members || []).length}명{t.lang ? ' · ' + t.lang : ''}</div>
              </div>
              <div className="avatar-stack h-stack">
                {(t.members || []).slice(0, 3).map((m, i) => <Avatar key={i} initials={m.initials} color={m.color} size={20} />)}
              </div>
              {on && <Icon name="check" size={16} color="var(--primary)" />}
            </button>
          );
        })}
        <button style={{
          display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '11px 14px',
          borderRadius: 10, cursor: 'pointer', fontFamily: 'inherit',
          background: 'transparent', border: '1px dashed var(--border)', color: 'var(--fg-subtle)',
          fontSize: 12.5, transition: 'all 120ms var(--ease)'
        }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.color = 'var(--primary-soft-fg)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--fg-subtle)'; }}>
          <Icon name="plus" size={14} />새 팀 만들기
        </button>
      </div>
      <Button size="lg" icon="chevron" disabled={!picked} onClick={onEnter} style={{ width: '100%', justifyContent: 'center', marginTop: 22 }}>시작하기</Button>
    </AuthShell>
  );
};

// ---------- Flow ----------
const AuthFlow = ({ onEnter }) => {
  const [step, setStep] = useStateAuth('login');
  if (step === 'signup') return <SignupScreen onSignup={() => setStep('team')} onGotoLogin={() => setStep('login')} />;
  if (step === 'team')   return <TeamSelectScreen onEnter={onEnter} />;
  return <LoginScreen onLogin={() => setStep('team')} onGotoSignup={() => setStep('signup')} />;
};

Object.assign(window, { AuthFlow });
