import { useModelConnectionStore } from '@/pages/preset/store/model-connection-store';
import { MODEL_PROVIDER_CONFIG_BY_ID } from '../model-provider-config';
import { CliTab } from './ConnectionTabs';
import { ToolPolicyPanel } from './ToolPolicyPanel';

export function OllamaConnectionDetail() {
  const { providers, loginCli, submitCliCode, disconnect, selectModel, syncOllamaModels } =
    useModelConnectionStore();
  const conn = providers['ollama']!;
  const config = MODEL_PROVIDER_CONFIG_BY_ID.ollama;
  const models = conn.availableModels.length > 0 ? conn.availableModels : config.models;

  const connectedHere = conn.status === 'connected' && conn.connMethod === 'signin';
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
        onLogin={() => loginCli('ollama')}
        onSubmitCode={code => submitCliCode('ollama', code)}
      />

      {connectedHere && (
        <label className="eng-detail-field">
          <span>사용 모델</span>
          <select
            className="eng-select"
            value={conn.selectedModel}
            onChange={e => selectModel('ollama', e.target.value)}
          >
            {models.map(m => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
      )}

      {connectedHere && (
        <div className="eng-detail-actions">
          <button
            type="button"
            className="eng-btn eng-btn--ghost"
            onClick={() => void syncOllamaModels()}
          >
            설치된 Cloud 모델 동기화
          </button>
        </div>
      )}

      {connectedHere && <ToolPolicyPanel providerId="ollama" />}

      {connectedHere && (
        <div className="eng-detail-actions">
          <button
            type="button"
            className="eng-btn eng-btn--danger"
            onClick={() => disconnect('ollama')}
          >
            연결 해제
          </button>
        </div>
      )}
    </div>
  );
}
