import { useModelConnectionStore } from '@/pages/preset/store/model-connection-store';
import { MODEL_PROVIDER_CONFIG_BY_ID } from '../model-provider-config';
import { CliTab } from './ConnectionTabs';
import { ToolPolicyPanel } from './ToolPolicyPanel';

export function ClaudeConnectionDetail() {
  const { providers, loginCli, submitCliCode, disconnect, selectModel } = useModelConnectionStore();
  const conn = providers['claude']!;
  const config = MODEL_PROVIDER_CONFIG_BY_ID.claude;

  const connectedHere = conn.status === 'connected' && conn.connMethod === 'cli';
  const isPending = conn.status === 'detecting';

  return (
    <div className="eng-detail-form">
      <CliTab
        cliInfo={conn.cliInfo}
        isPending={isPending}
        error={conn.error}
        installCmd={config.installCommands}
        loginLabel={config.primaryAction}
        authUrl={conn.authUrl}
        awaitingCode={conn.awaitingCode}
        onLogin={() => loginCli('claude')}
        onSubmitCode={code => submitCliCode('claude', code)}
      />

      {connectedHere && (
        <label className="eng-detail-field">
          <span>사용 모델</span>
          <select
            className="eng-select"
            value={conn.selectedModel}
            onChange={e => selectModel('claude', e.target.value)}
          >
            {config.models.map(m => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
      )}

      {connectedHere && <ToolPolicyPanel providerId="claude" />}

      {connectedHere && (
        <div className="eng-detail-actions">
          <button
            type="button"
            className="eng-btn eng-btn--danger"
            onClick={() => disconnect('claude')}
          >
            연결 해제
          </button>
        </div>
      )}
    </div>
  );
}
