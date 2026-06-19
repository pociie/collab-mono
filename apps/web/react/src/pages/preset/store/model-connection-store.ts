import { create } from 'zustand';

// ── Types ─────────────────────────────────────────────────────────────────────

export type ConnectionStatus =
  | 'disconnected'
  | 'detecting'
  | 'connected'
  | 'error';

export type ConnMethod = 'cli' | 'local' | 'signin';

export interface CliInfo {
  found:            boolean;
  version?:         string;
  authenticated:    boolean;
  user?:            string;
  loginInProgress?: boolean;
}

export interface ProviderConnection {
  status:          ConnectionStatus;
  connMethod:      ConnMethod;
  cliInfo?:        CliInfo;
  selectedModel:   string;
  availableModels: string[];
  error?:          string;
  /** Auth URL captured from the CLI's stdout while a login is in progress. */
  authUrl?:        string;
  /** True while the CLI is blocked waiting for a pasted authorization code (Claude). */
  awaitingCode?:   boolean;
  checkedAt?:      number;
}

interface OllamaCliModel {
  name: string;
  paramSize?: string;
  sizeGb?: string;
}

const DEFAULT_MODELS: Record<string, string[]> = {
  claude: ['claude-sonnet-4-6', 'claude-opus-4-8', 'claude-haiku-4-5-20251001'],
  codex:  ['codex-mini-latest', 'o3', 'o4-mini'],
  ollama: ['gemma4:31b-cloud'],
};

const DEFAULT_CONN_METHOD: Record<string, ConnMethod> = {
  claude: 'cli',
  codex:  'cli',
  ollama: 'signin',
};

function initialConnection(providerId: string): ProviderConnection {
  return {
    status:          'disconnected',
    connMethod:      DEFAULT_CONN_METHOD[providerId] ?? 'cli',
    selectedModel:   DEFAULT_MODELS[providerId]?.[0] ?? '',
    availableModels: DEFAULT_MODELS[providerId] ?? [],
  };
}

// ── Store ─────────────────────────────────────────────────────────────────────

interface ModelConnectionStore {
  providers: Record<string, ProviderConnection>;

  /** Checks installed-CLI auth status for all providers (called on mount). */
  detectAll: () => Promise<void>;

  /** Re-checks CLI status for a single provider. */
  detectCliStatus: (providerId: string) => Promise<void>;

  /** Reads locally available Ollama cloud models from `ollama list`. */
  syncOllamaModels: () => Promise<void>;

  /** Spawns the CLI's browser login (`claude auth login` / `codex login` / `ollama signin`) and polls until authenticated. */
  loginCli: (providerId: string) => Promise<void>;

  /** Submits a pasted authorization code to a CLI login waiting on stdin (Claude's manual-paste flow). */
  submitCliCode: (providerId: string, code: string) => Promise<void>;

  disconnect:  (providerId: string) => void;
  selectModel: (providerId: string, model: string) => void;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function patchProvider(
  state: ModelConnectionStore,
  id: string,
  patch: Partial<ProviderConnection>,
): Partial<ModelConnectionStore> {
  return {
    providers: {
      ...state.providers,
      [id]: { ...state.providers[id] ?? initialConnection(id), ...patch },
    },
  };
}

function openAuthPopup(authUrl: string): Window | null {
  const w = 520, h = 660;
  const left = Math.max(0, (screen.width  - w) / 2);
  const top  = Math.max(0, (screen.height - h) / 2);
  return window.open(
    authUrl,
    'collab-cli-auth',
    `width=${w},height=${h},left=${left},top=${top},scrollbars=yes,resizable=yes`,
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise(r => setTimeout(r, ms));
}

function cliLoginMethod(providerId: string): ConnMethod {
  return providerId === 'ollama' ? 'signin' : 'cli';
}

async function readCliStatus(providerId: string): Promise<CliInfo> {
  const res = await fetch(`/local-tools/cli/${providerId}/status`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`감지 실패 (${res.status})`);
  return res.json() as Promise<CliInfo>;
}

async function readOllamaCloudModels(): Promise<string[]> {
  const res = await fetch('/local-tools/ollama/models?cloudOnly=true', { cache: 'no-store' });
  if (!res.ok) throw new Error(`Ollama 모델 조회 실패 (${res.status})`);
  const data = await res.json() as { ok: boolean; models?: OllamaCliModel[]; error?: string };
  if (!data.ok) throw new Error(data.error ?? 'Ollama 모델 조회 실패');
  return [...new Set((data.models ?? []).map(model => model.name).filter(Boolean))];
}

function ollamaModelPatch(current: ProviderConnection | undefined, models: string[]): Partial<ProviderConnection> {
  if (models.length === 0) return { availableModels: DEFAULT_MODELS.ollama };
  const selectedModel = current?.selectedModel && models.includes(current.selectedModel)
    ? current.selectedModel
    : models[0];
  return { availableModels: models, selectedModel };
}

// ── Store factory ─────────────────────────────────────────────────────────────

export const useModelConnectionStore = create<ModelConnectionStore>()((set, get) => ({
  providers: {
    claude: initialConnection('claude'),
    codex:  initialConnection('codex'),
    ollama: initialConnection('ollama'),
  },

  detectAll: async () => {
    for (const id of ['claude', 'codex', 'ollama']) {
      try {
        const cliInfo = await readCliStatus(id);
        const modelPatch = id === 'ollama'
          ? ollamaModelPatch(get().providers[id], await readOllamaCloudModels().catch(() => []))
          : {};

        const current = get().providers[id];
        if (current?.status === 'connected') {
          set(s => patchProvider(s, id, { cliInfo, checkedAt: Date.now(), ...modelPatch }));
          continue;
        }

        if (cliInfo.authenticated) {
          set(s => patchProvider(s, id, {
            status: 'connected', connMethod: cliLoginMethod(id), cliInfo, checkedAt: Date.now(), ...modelPatch,
          }));
        } else {
          set(s => patchProvider(s, id, { cliInfo, checkedAt: Date.now(), ...modelPatch }));
        }
      } catch { /* team service unreachable — leave state as-is */ }
    }
  },

  detectCliStatus: async (providerId) => {
    set(s => patchProvider(s, providerId, { error: undefined }));
    try {
      const cliInfo = await readCliStatus(providerId);
      const modelPatch = providerId === 'ollama'
        ? ollamaModelPatch(get().providers[providerId], await readOllamaCloudModels().catch(() => []))
        : {};
      const authenticatedPatch =
        cliInfo.authenticated
          ? { status: 'connected' as const, connMethod: cliLoginMethod(providerId) }
          : { status: 'disconnected' as const };
      set(s => patchProvider(s, providerId, {
        cliInfo,
        checkedAt: Date.now(),
        ...modelPatch,
        ...authenticatedPatch,
      }));
    } catch (err) {
      set(s => patchProvider(s, providerId, {
        error: err instanceof Error ? err.message : String(err),
      }));
    }
  },

  syncOllamaModels: async () => {
    try {
      const models = await readOllamaCloudModels();
      set(s => patchProvider(s, 'ollama', {
        ...ollamaModelPatch(s.providers.ollama, models),
        error: models.length > 0 ? undefined : '사용 가능한 Ollama Cloud 모델이 없습니다.',
        checkedAt: Date.now(),
      }));
    } catch (err) {
      set(s => patchProvider(s, 'ollama', {
        error: err instanceof Error ? err.message : String(err),
      }));
    }
  },

  loginCli: async (providerId) => {
    const inProgress = get().providers[providerId]?.status === 'detecting';
    if (inProgress) return;

    const connMethod = cliLoginMethod(providerId);
    set(s => patchProvider(s, providerId, {
      status: 'detecting', connMethod, error: undefined, authUrl: undefined, awaitingCode: false,
    }));

    let popupOpened = false;

    try {
      const before = await readCliStatus(providerId);
      set(s => patchProvider(s, providerId, { cliInfo: before, checkedAt: Date.now() }));
      if (!before.found) {
        throw new Error('CLI를 찾을 수 없습니다. 설치 후 설정 화면을 다시 열어 주세요.');
      }
      if (before.authenticated) {
        const modelPatch = providerId === 'ollama'
          ? ollamaModelPatch(get().providers[providerId], await readOllamaCloudModels().catch(() => []))
          : {};
        set(s => patchProvider(s, providerId, {
          status: 'connected', connMethod, cliInfo: before, error: undefined, checkedAt: Date.now(), ...modelPatch,
        }));
        return;
      }

      const startRes = await fetch(`/local-tools/cli/${providerId}/login`, { method: 'POST' });
      if (!startRes.ok) {
        const err = await startRes.json().catch(() => ({})) as { message?: string };
        throw new Error(err.message ?? `CLI 실행 실패 (${startRes.status})`);
      }

      const deadline = Date.now() + 5 * 60 * 1000;
      while (Date.now() < deadline) {
        await sleep(1500);

        const [statusRes, loginInfoRes] = await Promise.all([
          fetch(`/local-tools/cli/${providerId}/status`, { cache: 'no-store' }),
          fetch(`/local-tools/cli/${providerId}/login-info`, { cache: 'no-store' }),
        ]);

        if (loginInfoRes.ok) {
          const info = await loginInfoRes.json() as { running: boolean; authUrl?: string; awaitingCode: boolean };
          set(s => patchProvider(s, providerId, { authUrl: info.authUrl, awaitingCode: info.awaitingCode }));

          if (info.authUrl && !popupOpened) {
            popupOpened = true;
            openAuthPopup(info.authUrl);
          }
        }

        if (!statusRes.ok) continue;

        const cliInfo = await statusRes.json() as CliInfo;
        set(s => patchProvider(s, providerId, { cliInfo, checkedAt: Date.now() }));

        if (cliInfo.authenticated) {
          const modelPatch = providerId === 'ollama'
            ? ollamaModelPatch(get().providers[providerId], await readOllamaCloudModels().catch(() => []))
            : {};
          set(s => patchProvider(s, providerId, {
            status: 'connected', connMethod, error: undefined, awaitingCode: false, checkedAt: Date.now(), ...modelPatch,
          }));
          return;
        }
      }

      throw new Error('CLI 로그인 시간이 초과되었습니다. 터미널에서 직접 로그인해 주세요.');
    } catch (err) {
      set(s => patchProvider(s, providerId, {
        status: 'error',
        error:  err instanceof Error ? err.message : String(err),
      }));
    }
  },

  submitCliCode: async (providerId, code) => {
    if (!code.trim()) return;
    try {
      const res = await fetch(`/local-tools/cli/${providerId}/submit-code`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ code: code.trim() }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({})) as { message?: string };
        throw new Error(err.message ?? `코드 제출 실패 (${res.status})`);
      }
      set(s => patchProvider(s, providerId, { awaitingCode: false }));
    } catch (err) {
      set(s => patchProvider(s, providerId, {
        error: err instanceof Error ? err.message : String(err),
      }));
    }
  },

  disconnect: (providerId) => {
    set(s => patchProvider(s, providerId, {
      ...initialConnection(providerId),
      status: 'disconnected',
    }));
  },

  selectModel: (providerId, model) => {
    set(s => patchProvider(s, providerId, { selectedModel: model }));
  },
}));
