import { errorMessage } from '@/application/errors/app-error.js';
import { httpJson, httpVoid } from '@/application/http/http-client.js';

export type ConnectionStatus = 'disconnected' | 'detecting' | 'connected' | 'error';

export type ConnMethod = 'cli' | 'local' | 'signin';

export interface CliInfo {
  found: boolean;
  version?: string;
  authenticated: boolean;
  user?: string;
  loginInProgress?: boolean;
  modelCatalog?: {
    availableModels: string[];
    selectedModel: string;
    revision: string;
  };
}

export interface ProviderConnection {
  status: ConnectionStatus;
  connMethod: ConnMethod;
  cliInfo?: CliInfo;
  selectedModel: string;
  availableModels: string[];
  modelCatalogRevision?: string;
  error?: string;
  /** Auth URL captured from the CLI's stdout while a login is in progress. */
  authUrl?: string;
  /** True while the CLI is blocked waiting for a pasted authorization code. */
  awaitingCode?: boolean;
  checkedAt?: number;
}

interface OllamaCliModel {
  name: string;
  paramSize?: string;
  sizeGb?: string;
}

export interface CliLoginInfo {
  running: boolean;
  authUrl?: string;
  awaitingCode: boolean;
}

export const MODEL_CONNECTION_PROVIDER_IDS = ['claude', 'codex', 'ollama'] as const;

export const DEFAULT_MODELS: Record<string, string[]> = {
  claude: ['claude-sonnet-4-6', 'claude-opus-4-8', 'claude-haiku-4-5-20251001'],
  codex: ['codex-mini-latest', 'o3', 'o4-mini'],
  ollama: ['gemma4:31b-cloud'],
};

export const DEFAULT_CONN_METHOD: Record<string, ConnMethod> = {
  claude: 'cli',
  codex: 'cli',
  ollama: 'signin',
};

export function initialConnection(providerId: string): ProviderConnection {
  return {
    status: 'disconnected',
    connMethod: DEFAULT_CONN_METHOD[providerId] ?? 'cli',
    selectedModel: DEFAULT_MODELS[providerId]?.[0] ?? '',
    availableModels: DEFAULT_MODELS[providerId] ?? [],
  };
}

export function cliLoginMethod(providerId: string): ConnMethod {
  return providerId === 'ollama' ? 'signin' : 'cli';
}

export function ollamaModelPatch(
  current: ProviderConnection | undefined,
  models: string[],
): Partial<ProviderConnection> {
  if (models.length === 0) return { availableModels: DEFAULT_MODELS.ollama };
  const selectedModel =
    current?.selectedModel && models.includes(current.selectedModel)
      ? current.selectedModel
      : models[0];
  return { availableModels: models, selectedModel };
}

export function cliModelCatalogPatch(
  providerId: string,
  current: ProviderConnection | undefined,
  cliInfo: CliInfo,
): Partial<ProviderConnection> {
  if (providerId !== 'codex' || !cliInfo.modelCatalog) return {};
  const { availableModels, selectedModel, revision } = cliInfo.modelCatalog;
  const currentModel = current?.selectedModel?.trim();
  return {
    availableModels,
    selectedModel:
      currentModel && availableModels.includes(currentModel) ? currentModel : selectedModel,
    modelCatalogRevision: revision,
  };
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function readCliStatus(providerId: string): Promise<CliInfo> {
  return httpJson<CliInfo>(`/local-tools/cli/${providerId}/status`, {
    cache: 'no-store',
    errorMessage: 'CLI 상태를 감지하지 못했습니다.',
  });
}

export async function readOllamaCloudModels(): Promise<string[]> {
  const data = await httpJson<{ ok: boolean; models?: OllamaCliModel[]; error?: string }>(
    '/local-tools/ollama/models?cloudOnly=true',
    { cache: 'no-store', errorMessage: 'Ollama 모델을 조회하지 못했습니다.' },
  );
  if (!data.ok) throw new Error(data.error ?? 'Ollama 모델 조회 실패');
  return [...new Set((data.models ?? []).map(model => model.name).filter(Boolean))];
}

export async function startCliLogin(providerId: string): Promise<void> {
  await httpVoid(`/local-tools/cli/${providerId}/login`, {
    method: 'POST',
    errorMessage: 'CLI 로그인을 시작하지 못했습니다.',
  });
}

export async function readCliLoginInfo(providerId: string): Promise<CliLoginInfo | undefined> {
  try {
    return await httpJson<CliLoginInfo>(`/local-tools/cli/${providerId}/login-info`, {
      cache: 'no-store',
      errorMessage: 'CLI 로그인 정보를 읽지 못했습니다.',
    });
  } catch {
    return undefined;
  }
}

export async function submitCliCode(providerId: string, code: string): Promise<void> {
  await httpVoid(`/local-tools/cli/${providerId}/submit-code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: code.trim() }),
    errorMessage: '인증 코드를 제출하지 못했습니다.',
  });
}

export function openAuthPopup(authUrl: string): Window | null {
  const width = 520;
  const height = 660;
  const left = Math.max(0, (screen.width - width) / 2);
  const top = Math.max(0, (screen.height - height) / 2);
  return window.open(
    authUrl,
    'collab-cli-auth',
    `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`,
  );
}

export function connectionErrorMessage(error: unknown): string {
  return errorMessage(error, '모델 연결 상태를 갱신하지 못했습니다.');
}
