import { useState } from 'react';
import type { CliInfo } from '@/pages/preset/store/model-connection-store';

// ── CLI tab (browser login via local CLI) ────────────────────────────────────

interface CliTabProps {
  cliInfo?: CliInfo;
  isPending: boolean;
  error?: string;
  installCmd: string[];
  loginLabel: string;
  authUrl?: string;
  awaitingCode?: boolean;
  onLogin: () => void;
  onSubmitCode?: (code: string) => void;
}

export function CliTab({
  cliInfo,
  isPending,
  error,
  installCmd,
  loginLabel,
  authUrl,
  awaitingCode,
  onLogin,
  onSubmitCode,
}: CliTabProps) {
  const [codeInput, setCodeInput] = useState('');

  if (isPending && awaitingCode) {
    return (
      <div className="eng-conn-status-box eng-conn-status-box--pending">
        <div className="eng-conn-status-body eng-conn-status-body--wide">
          <strong>인증 코드 입력 대기 중</strong>
          <span>
            열린 브라우저 창에서 로그인을 완료하면 인증 코드가 표시됩니다. 아래에 코드를 붙여넣어
            주세요.
          </span>
          {authUrl && (
            <a href={authUrl} target="_blank" rel="noreferrer" className="eng-conn-code">
              인증 페이지가 열리지 않았다면 여기를 클릭
            </a>
          )}
          <div className="eng-input-group">
            <input
              className="eng-input"
              type="text"
              placeholder="브라우저에 표시된 코드를 붙여넣으세요"
              value={codeInput}
              onChange={e => setCodeInput(e.target.value)}
            />
            <button
              type="button"
              className="eng-btn eng-btn--primary"
              disabled={!codeInput.trim()}
              onClick={() => {
                onSubmitCode?.(codeInput.trim());
                setCodeInput('');
              }}
            >
              제출
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="eng-conn-status-box eng-conn-status-box--pending">
        <span className="eng-conn-spinner eng-conn-spinner--lg" />
        <div className="eng-conn-status-body">
          <strong>브라우저 인증 대기 중</strong>
          <span>열린 브라우저 창에서 로그인을 완료해 주세요.</span>
          {authUrl && (
            <a href={authUrl} target="_blank" rel="noreferrer" className="eng-conn-code">
              브라우저가 열리지 않았다면 여기를 클릭
            </a>
          )}
        </div>
      </div>
    );
  }

  if (!cliInfo || !cliInfo.found) {
    return (
      <div className="eng-conn-install">
        <div className="eng-conn-status-box">
          <div className="eng-conn-status-body">
            <strong>CLI 설치가 필요합니다</strong>
            <span>아래 명령으로 설치한 뒤 설정 화면을 다시 열어 주세요.</span>
          </div>
        </div>
        <pre>{installCmd.map(c => `$ ${c}`).join('\n')}</pre>
      </div>
    );
  }

  if (cliInfo.authenticated) {
    return null;
  }

  return (
    <>
      {error && (
        <div className="eng-conn-status-box eng-conn-status-box--error">
          <div className="eng-conn-status-body">
            <span>{error}</span>
          </div>
        </div>
      )}
      <div className="eng-conn-oauth-box">
        <button
          type="button"
          className="eng-btn eng-btn--primary eng-conn-oauth-btn"
          onClick={onLogin}
        >
          {loginLabel}
        </button>
      </div>
    </>
  );
}
