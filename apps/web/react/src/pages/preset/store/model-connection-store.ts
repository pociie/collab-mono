import { create } from 'zustand';
import {
  MODEL_CONNECTION_PROVIDER_IDS,
  cliModelCatalogPatch,
  cliLoginMethod,
  connectionErrorMessage,
  initialConnection,
  ollamaModelPatch,
  openAuthPopup,
  readCliLoginInfo,
  readCliStatus,
  readOllamaCloudModels,
  sleep,
  startCliLogin,
  submitCliCode as submitCliCodeRequest,
  type ProviderConnection,
} from '@/application/services/model-connection-service.js';

export type {
  CliInfo,
  ConnMethod,
  ConnectionStatus,
  ProviderConnection,
} from '@/application/services/model-connection-service.js';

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

  disconnect: (providerId: string) => void;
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
      [id]: { ...(state.providers[id] ?? initialConnection(id)), ...patch },
    },
  };
}

// ── Store factory ─────────────────────────────────────────────────────────────

export const useModelConnectionStore = create<ModelConnectionStore>()((set, get) => ({
  providers: {
    claude: initialConnection('claude'),
    codex: initialConnection('codex'),
    ollama: initialConnection('ollama'),
  },

  detectAll: async () => {
    for (const id of MODEL_CONNECTION_PROVIDER_IDS) {
      try {
        const cliInfo = await readCliStatus(id);
        const modelPatch =
          id === 'ollama'
            ? ollamaModelPatch(get().providers[id], await readOllamaCloudModels().catch(() => []))
            : cliModelCatalogPatch(id, get().providers[id], cliInfo);

        const current = get().providers[id];
        if (current?.status === 'connected') {
          set(s => patchProvider(s, id, { cliInfo, checkedAt: Date.now(), ...modelPatch }));
          continue;
        }

        if (cliInfo.authenticated) {
          set(s =>
            patchProvider(s, id, {
              status: 'connected',
              connMethod: cliLoginMethod(id),
              cliInfo,
              checkedAt: Date.now(),
              ...modelPatch,
            }),
          );
        } else {
          set(s => patchProvider(s, id, { cliInfo, checkedAt: Date.now(), ...modelPatch }));
        }
      } catch {
        /* team service unreachable — leave state as-is */
      }
    }
  },

  detectCliStatus: async providerId => {
    set(s => patchProvider(s, providerId, { error: undefined }));
    try {
      const cliInfo = await readCliStatus(providerId);
      const modelPatch =
        providerId === 'ollama'
          ? ollamaModelPatch(
              get().providers[providerId],
              await readOllamaCloudModels().catch(() => []),
            )
          : cliModelCatalogPatch(providerId, get().providers[providerId], cliInfo);
      const authenticatedPatch = cliInfo.authenticated
        ? { status: 'connected' as const, connMethod: cliLoginMethod(providerId) }
        : { status: 'disconnected' as const };
      set(s =>
        patchProvider(s, providerId, {
          cliInfo,
          checkedAt: Date.now(),
          ...modelPatch,
          ...authenticatedPatch,
        }),
      );
    } catch (err) {
      set(s =>
        patchProvider(s, providerId, {
          error: connectionErrorMessage(err),
        }),
      );
    }
  },

  syncOllamaModels: async () => {
    try {
      const models = await readOllamaCloudModels();
      set(s =>
        patchProvider(s, 'ollama', {
          ...ollamaModelPatch(s.providers.ollama, models),
          error: models.length > 0 ? undefined : '사용 가능한 Ollama Cloud 모델이 없습니다.',
          checkedAt: Date.now(),
        }),
      );
    } catch (err) {
      set(s =>
        patchProvider(s, 'ollama', {
          error: connectionErrorMessage(err),
        }),
      );
    }
  },

  loginCli: async providerId => {
    const inProgress = get().providers[providerId]?.status === 'detecting';
    if (inProgress) return;

    const connMethod = cliLoginMethod(providerId);
    set(s =>
      patchProvider(s, providerId, {
        status: 'detecting',
        connMethod,
        error: undefined,
        authUrl: undefined,
        awaitingCode: false,
      }),
    );

    let popupOpened = false;

    try {
      const before = await readCliStatus(providerId);
      set(s =>
        patchProvider(s, providerId, {
          cliInfo: before,
          checkedAt: Date.now(),
          ...cliModelCatalogPatch(providerId, get().providers[providerId], before),
        }),
      );
      if (!before.found) {
        throw new Error('CLI를 찾을 수 없습니다. 설치 후 설정 화면을 다시 열어 주세요.');
      }
      if (before.authenticated) {
        const modelPatch =
          providerId === 'ollama'
            ? ollamaModelPatch(
                get().providers[providerId],
                await readOllamaCloudModels().catch(() => []),
              )
            : cliModelCatalogPatch(providerId, get().providers[providerId], before);
        set(s =>
          patchProvider(s, providerId, {
            status: 'connected',
            connMethod,
            cliInfo: before,
            error: undefined,
            checkedAt: Date.now(),
            ...modelPatch,
          }),
        );
        return;
      }

      await startCliLogin(providerId);

      const deadline = Date.now() + 5 * 60 * 1000;
      while (Date.now() < deadline) {
        await sleep(1500);

        const [statusResult, loginInfo] = await Promise.all([
          readCliStatus(providerId).then(
            cliInfo => ({ ok: true as const, cliInfo }),
            () => ({ ok: false as const }),
          ),
          readCliLoginInfo(providerId),
        ]);

        if (loginInfo) {
          set(s =>
            patchProvider(s, providerId, {
              authUrl: loginInfo.authUrl,
              awaitingCode: loginInfo.awaitingCode,
            }),
          );

          if (loginInfo.authUrl && !popupOpened) {
            popupOpened = true;
            openAuthPopup(loginInfo.authUrl);
          }
        }

        if (!statusResult.ok) continue;
        const { cliInfo } = statusResult;
        set(s => patchProvider(s, providerId, { cliInfo, checkedAt: Date.now() }));

        if (cliInfo.authenticated) {
          const modelPatch =
            providerId === 'ollama'
              ? ollamaModelPatch(
                  get().providers[providerId],
                  await readOllamaCloudModels().catch(() => []),
                )
              : cliModelCatalogPatch(providerId, get().providers[providerId], cliInfo);
          set(s =>
            patchProvider(s, providerId, {
              status: 'connected',
              connMethod,
              error: undefined,
              awaitingCode: false,
              checkedAt: Date.now(),
              ...modelPatch,
            }),
          );
          return;
        }
      }

      throw new Error('CLI 로그인 시간이 초과되었습니다. 터미널에서 직접 로그인해 주세요.');
    } catch (err) {
      set(s =>
        patchProvider(s, providerId, {
          status: 'error',
          error: connectionErrorMessage(err),
        }),
      );
    }
  },

  submitCliCode: async (providerId, code) => {
    if (!code.trim()) return;
    try {
      await submitCliCodeRequest(providerId, code);
      set(s => patchProvider(s, providerId, { awaitingCode: false }));
    } catch (err) {
      set(s =>
        patchProvider(s, providerId, {
          error: connectionErrorMessage(err),
        }),
      );
    }
  },

  disconnect: providerId => {
    set(s =>
      patchProvider(s, providerId, {
        ...initialConnection(providerId),
        status: 'disconnected',
      }),
    );
  },

  selectModel: (providerId, model) => {
    set(s => patchProvider(s, providerId, { selectedModel: model }));
  },
}));
