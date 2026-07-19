import type { Tone } from '../../observerModel';

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';
export type MonitoringMode = 'combined' | 'harness' | 'refactor';

export type GlobalCommandBarProps = {
  connectionStatus: ConnectionStatus;
  connectionMessage: string;
  socketUrl: string;
  workspacePath: string;
  monitoringMode: MonitoringMode;
  sourceLabel: string;
  updatedAtLabel: string;
  alertCount: number;
  searchValue: string;
  onSearchValueChange(value: string): void;
  onSocketUrlChange(value: string): void;
  onWorkspacePathChange(value: string): void;
  onMonitoringModeChange(value: MonitoringMode): void;
  onConnect(): void;
  onRequestSnapshot(): void;
  onAnalyzeWorkspace(): void;
  onDisconnect(): void;
  importValue: string;
  importErrors: string[];
  onImportValueChange(value: string): void;
  onImport(): void;
  onReset(): void;
};

const MONITORING_MODES: Array<{ id: MonitoringMode; label: string; helper: string }> = [
  { id: 'combined', label: 'Combined', helper: 'Harness workflow quality + refactor priority' },
  {
    id: 'harness',
    label: 'Harness',
    helper: 'Confidence, handoff, evidence, approval, trace health',
  },
  {
    id: 'refactor',
    label: 'Refactor',
    helper: 'Static module quality, cycles, tests, migration debt',
  },
];

export function GlobalCommandBar(props: GlobalCommandBarProps) {
  const liveConnected = props.connectionStatus === 'connected';
  const localAnalysis = props.sourceLabel.startsWith('Local ');
  const operatingTone: Tone =
    liveConnected || localAnalysis ? 'good' : toneFromConnection(props.connectionStatus);
  const environmentLabel = liveConnected
    ? 'Production'
    : localAnalysis
      ? 'Local Analysis'
      : 'Standby';
  const streamLabel = liveConnected
    ? 'Live'
    : localAnalysis
      ? 'Local'
      : titleCase(props.connectionStatus);
  const projectLabel = liveConnected ? 'Vite Proxy' : compactPath(props.workspacePath);
  const statusTimeLabel = compactTimeLabel(props.updatedAtLabel);
  const mode =
    MONITORING_MODES.find(item => item.id === props.monitoringMode) ?? MONITORING_MODES[0];
  const workspaceReady = props.workspacePath.trim().length > 0;
  const connectionLabel = liveConnected
    ? 'Connected'
    : props.connectionStatus === 'connecting'
      ? 'Connecting'
      : props.connectionStatus === 'error'
        ? 'Error'
        : 'Disconnected';

  return (
    <header className="top-control-bar" data-component="shell-command-bar">
      <div
        className="command-select workspace-command"
        data-component="command-project-control"
        aria-label="Project selector"
      >
        <span>프로젝트</span>
        <strong data-slot="command-project-value" title={props.workspacePath}>
          {projectLabel}
        </strong>
      </div>
      <div
        className="command-select gateway-command"
        data-component="command-environment-control"
        aria-label="Environment selector"
      >
        <span>환경</span>
        <strong data-slot="command-environment-value">{environmentLabel}</strong>
      </div>
      <div
        className={`live-state tone-${operatingTone}`}
        data-component="command-live-state"
        role="status"
        aria-label={`${streamLabel}. Updated ${props.updatedAtLabel}`}
      >
        <span data-slot="command-live-mode">{streamLabel}</span>
        <strong data-slot="command-live-time">{statusTimeLabel}</strong>
        <span className="sr-only">{props.connectionStatus}</span>
      </div>
      <div
        className="auto-refresh-control"
        data-component="command-refresh-control"
        aria-label={
          liveConnected
            ? 'Auto refresh enabled for live stream'
            : localAnalysis
              ? 'Auto refresh follows local analysis snapshots'
              : 'Auto refresh paused'
        }
      >
        <span>Auto refresh</span>
        <i
          aria-hidden="true"
          className={liveConnected || localAnalysis ? 'toggle-switch on' : 'toggle-switch'}
          data-component="command-refresh-toggle"
        />
      </div>
      <label className="global-search" data-component="command-search">
        <span aria-hidden="true">⌕</span>
        <input
          data-slot="command-search-placeholder"
          aria-label="Search modules, services, and traces"
          placeholder="Search modules, services, traces..."
          value={props.searchValue}
          onChange={event => props.onSearchValueChange(event.target.value)}
        />
        <kbd aria-hidden="true">/</kbd>
      </label>
      <div
        className="topbar-actions"
        data-component="command-action-cluster"
        aria-label="Global command actions"
      >
        <div className="source-summary sr-only" data-component="command-source-summary">
          <span>{props.sourceLabel}</span>
          <strong>{props.connectionMessage}</strong>
        </div>
        <span className="command-divider" aria-hidden="true" />
        <a
          className="help-command"
          href="#system-status"
          data-component="command-help-action"
          aria-label="Observer help and status"
        >
          ?
        </a>
        <a
          className="notification-command"
          href="#system-status"
          data-component="command-notification-action"
          aria-label={`${props.alertCount} active notifications. View status details`}
        >
          <span aria-hidden="true">!</span>
          <strong>{props.alertCount}</strong>
        </a>
        <span
          className="user-avatar"
          data-component="command-user-avatar"
          aria-label="Local observer session"
          title="Local observer session"
        >
          LO
        </span>
        <details className="advanced-control-drawer" data-component="command-advanced-drawer">
          <summary aria-label="Settings" title="Settings">
            ⚙
          </summary>
          <div className="advanced-control-panel">
            <section
              className="settings-section gateway-settings"
              aria-labelledby="gateway-settings-title"
            >
              <div className="settings-section-head">
                <div>
                  <span>Gateway Connection</span>
                  <strong id="gateway-settings-title">Socket runtime stream</strong>
                </div>
                <em className={`setting-status tone-${toneFromConnection(props.connectionStatus)}`}>
                  {connectionLabel}
                </em>
              </div>
              <label className="socket-field">
                <span>Socket URL</span>
                <input
                  value={props.socketUrl}
                  onChange={event => props.onSocketUrlChange(event.target.value)}
                  placeholder="비워두면 Vite proxy /chat"
                />
              </label>
              <p className="setting-message">{props.connectionMessage}</p>
              <div className="top-actions" aria-label="Live gateway controls">
                <button type="button" className="control-button primary" onClick={props.onConnect}>
                  Connect
                </button>
                <button type="button" className="control-button" onClick={props.onDisconnect}>
                  Disconnect
                </button>
              </div>
            </section>
            <section
              className="settings-section workspace-settings"
              aria-labelledby="workspace-settings-title"
            >
              <div className="settings-section-head">
                <div>
                  <span>워크스페이스 범위</span>
                  <strong id="workspace-settings-title">분석 대상</strong>
                </div>
                <em className={`setting-status tone-${workspaceReady ? 'good' : 'warn'}`}>
                  {workspaceReady ? '준비됨' : '경로 없음'}
                </em>
              </div>
              <label className="socket-field workspace-path-field">
                <span>워크스페이스 경로</span>
                <input
                  value={props.workspacePath}
                  onChange={event => props.onWorkspacePathChange(event.target.value)}
                  placeholder="/Users/judangs/project/personal/front/collab-mono"
                />
              </label>
              <div className="monitoring-mode-control" aria-label="모니터링 모드">
                {MONITORING_MODES.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    className={
                      props.monitoringMode === item.id ? 'mode-button active' : 'mode-button'
                    }
                    aria-pressed={props.monitoringMode === item.id}
                    title={item.helper}
                    onClick={() => props.onMonitoringModeChange(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="setting-message">{mode.helper}</p>
              <div className="top-actions" aria-label="워크스페이스 제어">
                <button
                  type="button"
                  className="control-button"
                  onClick={props.onRequestSnapshot}
                  disabled={!liveConnected}
                  title={
                    !liveConnected
                      ? '라이브 게이트웨이를 연결한 뒤 스냅샷을 요청할 수 있습니다.'
                      : undefined
                  }
                >
                  스냅샷 요청
                </button>
                <button
                  type="button"
                  className="control-button primary"
                  onClick={props.onAnalyzeWorkspace}
                  title={
                    !workspaceReady
                      ? '분석할 워크스페이스 경로를 입력하세요.'
                      : '채팅 소켓 연결 없이 로컬 observer 스냅샷을 생성합니다.'
                  }
                >
                  워크스페이스 분석
                </button>
              </div>
            </section>
            <section
              className="settings-section data-settings"
              aria-labelledby="data-settings-title"
            >
              <div className="settings-section-head">
                <div>
                  <span>데이터 가져오기</span>
                  <strong id="data-settings-title">오프라인 근거</strong>
                </div>
                <em
                  className={`setting-status tone-${props.importErrors.length > 0 ? 'danger' : 'neutral'}`}
                >
                  {props.importErrors.length > 0 ? '잘못된 JSON' : '선택 사항'}
                </em>
              </div>
              <details className="import-drawer">
                <summary>JSON 가져오기</summary>
                <div className="import-panel">
                  <label className="json-field">
                    <span>런타임 JSON</span>
                    <textarea
                      value={props.importValue}
                      onChange={event => props.onImportValueChange(event.target.value)}
                      placeholder="run_status_snapshot, trace event 배열, static module report 등을 붙여 넣으세요."
                      rows={10}
                    />
                  </label>
                  {props.importErrors.length > 0 && (
                    <div className="error-message" role="alert">
                      {props.importErrors.join(', ')}
                    </div>
                  )}
                  <div className="drawer-actions">
                    <button
                      type="button"
                      className="control-button primary"
                      onClick={props.onImport}
                      disabled={!props.importValue.trim()}
                      title={
                        !props.importValue.trim()
                          ? '가져오기 전에 런타임 JSON을 붙여 넣으세요.'
                          : undefined
                      }
                    >
                      가져오기
                    </button>
                    <button type="button" className="control-button" onClick={props.onReset}>
                      초기화
                    </button>
                  </div>
                </div>
              </details>
            </section>
          </div>
        </details>
      </div>
    </header>
  );
}

function compactPath(path: string) {
  const trimmed = path.trim();
  if (!trimmed) return 'No workspace selected';
  const parts = trimmed.split('/').filter(Boolean);
  if (parts.length <= 2) return trimmed;
  return `${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
}

function compactTimeLabel(label: string) {
  if (!label || label === '아직 수집된 데이터 없음') return 'No snapshot';
  return label.replace(/^(오전|오후)\s+/, '');
}

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function toneFromConnection(status: ConnectionStatus): Tone {
  if (status === 'connected') return 'good';
  if (status === 'connecting') return 'info';
  if (status === 'error') return 'danger';
  if (status === 'disconnected') return 'warn';
  return 'neutral';
}
