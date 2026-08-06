import type {
  PrepareRuntimeModeModelExecution,
  RuntimeModeModelPreparationInput,
  RuntimeModeModelPreparationReady,
  RuntimeModeModelPreparationResult,
  RuntimeRouteSession,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  ModelAuthEntry,
  ModelProvider,
} from '../../../../../domain/prompt-run/runtime/prompt-run-runtime-settings.js';
import { PromptRunCommunicationModelPreparation } from './prompt-run-communication-model-preparation.js';
import type {
  PreparedPromptRunCommunicationModel,
  PromptRunCommunicationModelPreparationInput,
  PromptRunCommunicationSelectedModelMaterial,
} from './prompt-run-communication-model-preparation.js';

const EMPTY = Object.freeze([]);
const EXECUTION_LIMITS = Object.freeze({
  maximumInputUtf8Bytes: 8_000 as const,
  maximumChargedModelInvocationAttempts: 1 as const,
  maximumRetryCount: 0 as const,
  maximumWorkerCount: 0 as const,
  maximumLoopCount: 0 as const,
  maximumParallelism: 1 as const,
  invocationAllowanceConsumption: 'immediately_before_conduct' as const,
  cancellationRefund: 'forbidden' as const,
  fallbackGeneration: 'forbidden' as const,
});
const COMMUNICATION_PROFILE: RuntimeModeModelPreparationInput['profile'] = Object.freeze({
  execution: Object.freeze({
    policyVersion: 'runtime-mode-policy-v1',
    mode: 'communication',
    modelTier: 'small',
    reasoningEffort: 'low',
    workflow: 'direct',
    workspaceRequirement: 'none',
    capabilityRequests: EMPTY,
    budget: Object.freeze({
      contextTokenBudget: 8_000,
      costBudget: 1,
      workerBudget: 0,
      retryBudget: 0,
      loopBudget: 0,
      parallelismBudget: 1,
    }),
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  }),
  workstreams: EMPTY,
  enforcementPosture: 'enforced',
  workspace: Object.freeze({ status: 'not_requested' }),
  capabilityDecision: Object.freeze({
    decision: 'allow',
    allowedCapabilityIds: EMPTY,
    degradedCapabilityIds: EMPTY,
    deniedCapabilityIds: EMPTY,
    requiredActions: EMPTY,
    zeroGrant: true,
  }),
  zeroGrant: true,
  hardSafety: 'preserved',
  finalEdgeEnforcement: 'required',
});

const communicationProfile = () => COMMUNICATION_PROFILE;

const LOCAL_CATALOG: readonly Readonly<{
  priority: number;
  providerKind: RuntimeModeModelPreparationReady['providerKind'];
  modelId: RuntimeModeModelPreparationReady['modelId'];
}>[] = Object.freeze([
  Object.freeze({
    priority: 10,
    providerKind: 'anthropic',
    modelId: 'claude-haiku-4-5-20251001',
  }),
  Object.freeze({ priority: 20, providerKind: 'openai', modelId: 'codex-mini-latest' }),
  Object.freeze({ priority: 30, providerKind: 'openai', modelId: 'o4-mini' }),
]);

function localOwnerConduct(
  input: RuntimeModeModelPreparationInput,
): RuntimeModeModelPreparationResult {
  if (input.inputUtf8Bytes > 8_000) return localUnavailable('input_limit_exceeded');
  const candidates: Array<{
    providerId: RuntimeModeModelPreparationReady['providerId'];
    catalog: (typeof LOCAL_CATALOG)[number];
  }> = [];
  for (const provider of input.providerRoster) {
    if (!provider.connectionAvailable) continue;
    for (const catalog of LOCAL_CATALOG) {
      if (
        provider.providerKind === catalog.providerKind &&
        provider.modelIds.includes(catalog.modelId)
      ) {
        candidates.push({ providerId: provider.providerId, catalog });
      }
    }
  }
  candidates.sort(
    (left, right) =>
      left.catalog.priority - right.catalog.priority ||
      (left.providerId < right.providerId ? -1 : left.providerId > right.providerId ? 1 : 0),
  );
  const selected = candidates[0];
  if (!selected) return localUnavailable('catalog_model_unavailable');
  return Object.freeze({
    status: 'ready',
    policyVersion: 'runtime-mode-policy-v1',
    catalogVersion: 'runtime-mode-model-catalog-v1',
    providerId: selected.providerId,
    providerKind: selected.catalog.providerKind,
    modelId: selected.catalog.modelId,
    modelTier: 'small',
    reasoningEffort: 'low',
    workflow: 'direct',
    enforcementPosture: 'enforced',
    workspace: Object.freeze({ status: 'not_requested' }),
    capabilityIds: Object.freeze(['model.generate'] as const),
    limits: EXECUTION_LIMITS,
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  });
}

function localUnavailable(
  reason:
    | 'input_material_invalid'
    | 'owner_profile_invalid'
    | 'provider_roster_invalid'
    | 'input_limit_exceeded'
    | 'catalog_model_unavailable',
): RuntimeModeModelPreparationResult {
  return Object.freeze({
    status: 'unavailable',
    reason,
    policyVersion: 'runtime-mode-policy-v1',
    catalogVersion: 'runtime-mode-model-catalog-v1',
  });
}

const LOCAL_OWNER: PrepareRuntimeModeModelExecution = Object.freeze({
  conduct: localOwnerConduct,
});

const provider = (
  id = 'configured-openai-secret',
  kind: ModelProvider['kind'] = 'openai',
  models: readonly string[] = ['codex-mini-latest'],
  baseUrl?: string,
): ModelProvider => ({ id, kind, models, ...(baseUrl === undefined ? {} : { baseUrl }) });

const auth = (
  providerId = 'configured-openai-secret',
  overrides: Partial<ModelAuthEntry> = {},
): ModelAuthEntry => ({
  providerId,
  connectionMethod: 'apiKey',
  authenticated: true,
  apiKey: 'sk-private-secret',
  ...overrides,
});

const input = (
  overrides: Partial<PromptRunCommunicationModelPreparationInput> = {},
): PromptRunCommunicationModelPreparationInput => ({
  profile: communicationProfile(),
  modelProviders: [provider()],
  modelAuth: [auth()],
  transcript: {
    system: 'system',
    messages: [
      { role: 'user', content: 'hello' },
      { role: 'assistant', content: 'hi' },
    ],
  },
  ...overrides,
});

function collaboration(owner: PrepareRuntimeModeModelExecution = LOCAL_OWNER) {
  return PromptRunCommunicationModelPreparation.from(owner);
}

function observedOwner() {
  const conduct = vi.fn((value: RuntimeModeModelPreparationInput) => LOCAL_OWNER.conduct(value));
  return { owner: { conduct }, conduct };
}

function expectUnavailable(
  result: ReturnType<PromptRunCommunicationModelPreparation['prepare']>,
  reason?: string,
) {
  expect(result.status).toBe('unavailable');
  if (result.status === 'unavailable' && reason !== undefined) expect(result.reason).toBe(reason);
}

function readyResult(
  value = input(),
  owner: PrepareRuntimeModeModelExecution = LOCAL_OWNER,
): PreparedPromptRunCommunicationModel {
  const result = collaboration(owner).prepare(value);
  expect(result.status).toBe('ready');
  return result as PreparedPromptRunCommunicationModel;
}

describe('PromptRunCommunicationModelPreparation', () => {
  it('prepares a private OpenAI selection through the owner exactly once', () => {
    const { owner, conduct } = observedOwner();
    const prepared = readyResult(input(), owner);

    expect(conduct).toHaveBeenCalledOnce();
    expect(conduct.mock.calls[0]?.[0]).toEqual({
      schemaVersion: 1,
      profile: communicationProfile(),
      providerRoster: [
        {
          providerId: 'provider:slot:1',
          providerKind: 'openai',
          modelIds: ['codex-mini-latest'],
          connectionAvailable: true,
        },
      ],
      inputUtf8Bytes: 13,
    });
    expect(prepared.ownerDecision).toMatchObject({
      status: 'ready',
      providerId: 'provider:slot:1',
      providerKind: 'openai',
      modelId: 'codex-mini-latest',
      modelTier: 'small',
      reasoningEffort: 'low',
      workflow: 'direct',
      capabilityIds: ['model.generate'],
      workspace: { status: 'not_requested' },
    });
  });

  it('uses provider-kind/configured-ID code-point order and sorted model IDs for slots', () => {
    const { owner, conduct } = observedOwner();
    const modelProviders = [
      provider('😀-openai', 'openai', ['o4-mini', 'codex-mini-latest']),
      provider('z-ollama', 'ollama', ['z-model']),
      provider('z-anthropic', 'anthropic', ['claude-haiku-4-5-20251001']),
      provider('\uE000-openai', 'openai', ['o4-mini']),
    ];
    const modelAuth = modelProviders.map(item => auth(item.id));

    const result = collaboration(owner).prepare(input({ modelProviders, modelAuth }));

    expect(result.status).toBe('ready');
    expect(conduct.mock.calls[0]?.[0].providerRoster).toEqual([
      {
        providerId: 'provider:slot:1',
        providerKind: 'anthropic',
        modelIds: ['claude-haiku-4-5-20251001'],
        connectionAvailable: false,
      },
      {
        providerId: 'provider:slot:2',
        providerKind: 'ollama',
        modelIds: ['z-model'],
        connectionAvailable: false,
      },
      {
        providerId: 'provider:slot:3',
        providerKind: 'openai',
        modelIds: ['o4-mini'],
        connectionAvailable: true,
      },
      {
        providerId: 'provider:slot:4',
        providerKind: 'openai',
        modelIds: ['codex-mini-latest', 'o4-mini'],
        connectionAvailable: true,
      },
    ]);
    expect((result as PreparedPromptRunCommunicationModel).ownerDecision).toMatchObject({
      providerId: 'provider:slot:4',
      modelId: 'codex-mini-latest',
    });
  });

  it('preserves the owner catalog provider:slot:10 lexical tie-break', () => {
    const modelProviders = Array.from({ length: 10 }, (_, index) =>
      provider(`provider-${String(index + 1).padStart(2, '0')}`),
    );
    const result = collaboration().prepare(
      input({
        modelProviders,
        modelAuth: [auth('provider-02'), auth('provider-10')],
      }),
    );

    expect(result.status).toBe('ready');
    expect((result as PreparedPromptRunCommunicationModel).ownerDecision).toMatchObject({
      providerId: 'provider:slot:10',
      modelId: 'codex-mini-latest',
    });
  });

  it('keeps slot assignment stable for every provider permutation', () => {
    const providers = [
      provider('z', 'openai', ['codex-mini-latest']),
      provider('a', 'openai', ['o4-mini']),
      provider('m', 'ollama', ['local']),
    ];
    const expected = [
      providers,
      [providers[2]!, providers[0]!, providers[1]!],
      [...providers].reverse(),
    ];
    const rosters = expected.map(modelProviders => {
      const { owner, conduct } = observedOwner();
      collaboration(owner).prepare(
        input({ modelProviders, modelAuth: modelProviders.map(item => auth(item.id)) }),
      );
      return conduct.mock.calls[0]?.[0].providerRoster;
    });

    expect(rosters[1]).toEqual(rosters[0]);
    expect(rosters[2]).toEqual(rosters[0]);
  });

  it('enforces provider, per-provider model, and total model bounds before the owner call', () => {
    const cases: readonly ModelProvider[][] = [
      Array.from({ length: 33 }, (_, index) => provider(`p-${index}`, 'openai', [])),
      [
        provider(
          'p',
          'openai',
          Array.from({ length: 65 }, (_, index) => `m-${index}`),
        ),
      ],
      [
        ...Array.from({ length: 4 }, (_, providerIndex) =>
          provider(
            `p-${providerIndex}`,
            'openai',
            Array.from({ length: 64 }, (_, modelIndex) => `m-${providerIndex}-${modelIndex}`),
          ),
        ),
        provider('overflow', 'openai', ['overflow-model']),
      ],
    ];

    for (const modelProviders of cases) {
      const conduct = vi.fn();
      expectUnavailable(
        collaboration({ conduct }).prepare(input({ modelProviders, modelAuth: [] })),
        'provider_material_invalid',
      );
      expect(conduct).not.toHaveBeenCalled();
    }
  });

  it('accepts exact 32/64/256 bounds and passes them once to the owner', () => {
    const modelProviders = Array.from({ length: 4 }, (_, providerIndex) =>
      provider(
        `p-${providerIndex}`,
        'openai',
        Array.from({ length: 64 }, (_, modelIndex) => `m-${providerIndex}-${modelIndex}`),
      ),
    );
    modelProviders.push(
      ...Array.from({ length: 28 }, (_, index) => provider(`empty-${index}`, 'ollama', [])),
    );
    const { owner, conduct } = observedOwner();

    expectUnavailable(collaboration(owner).prepare(input({ modelProviders, modelAuth: [] })));
    expect(conduct).toHaveBeenCalledOnce();
    expect(conduct.mock.calls[0]?.[0].providerRoster).toHaveLength(32);
  });

  it('rejects duplicate configured provider and per-provider model IDs and unsupported kinds', () => {
    for (const modelProviders of [
      [provider('duplicate'), provider('duplicate', 'ollama')],
      [provider('p', 'openai', ['same', 'same'])],
      [{ id: 'p', kind: 'bedrock', models: ['m'] } as unknown as ModelProvider],
    ]) {
      const conduct = vi.fn();
      expectUnavailable(
        collaboration({ conduct }).prepare(input({ modelProviders, modelAuth: [] })),
        'provider_material_invalid',
      );
      expect(conduct).not.toHaveBeenCalled();
    }
  });

  it('marks only one exact authenticated OpenAI apiKey connection available', () => {
    const modelProviders = [
      provider('ready'),
      provider('anthropic', 'anthropic', ['claude-haiku-4-5-20251001']),
      provider('ollama', 'ollama', ['codex-mini-latest']),
      provider('cli'),
      provider('cloud'),
      provider('local'),
      provider('missing'),
      provider('duplicate'),
      provider('empty'),
      provider('whitespace'),
      provider('unauthenticated'),
    ];
    const modelAuth: readonly ModelAuthEntry[] = [
      auth('ready'),
      auth('anthropic'),
      auth('ollama'),
      auth('cli', { connectionMethod: 'cli' }),
      auth('cloud', { connectionMethod: 'cloudSignin' }),
      auth('local', { connectionMethod: 'localHttp' }),
      auth('duplicate'),
      auth('duplicate', { apiKey: 'second-secret' }),
      auth('empty', { apiKey: '' }),
      auth('whitespace', { apiKey: '   ' }),
      auth('unauthenticated', { authenticated: false }),
    ];
    const { owner, conduct } = observedOwner();

    const result = collaboration(owner).prepare(input({ modelProviders, modelAuth }));

    expect(result.status).toBe('ready');
    const roster = conduct.mock.calls[0]?.[0].providerRoster ?? [];
    expect(roster.filter(item => item.connectionAvailable)).toEqual([
      expect.objectContaining({ providerKind: 'openai', connectionAvailable: true }),
    ]);
  });

  it('computes exact UTF-8 bytes across system and every message', () => {
    const cases = [
      { system: undefined, messages: [], bytes: 0 },
      {
        system: 'a'.repeat(7_998),
        messages: [{ role: 'user' as const, content: 'ab' }],
        bytes: 8_000,
      },
      {
        system: 'a'.repeat(7_999),
        messages: [{ role: 'user' as const, content: 'ab' }],
        bytes: 8_001,
      },
      {
        system: '한',
        messages: [
          { role: 'user' as const, content: '😀' },
          { role: 'assistant' as const, content: 'é' },
        ],
        bytes: 9,
      },
    ];

    for (const testCase of cases) {
      const { owner, conduct } = observedOwner();
      collaboration(owner).prepare(
        input({ transcript: { system: testCase.system, messages: testCase.messages } }),
      );
      expect(conduct.mock.calls[0]?.[0].inputUtf8Bytes).toBe(testCase.bytes);
    }
  });

  it('returns owner-unavailable at 8001 bytes without changing the exact byte count', () => {
    const { owner, conduct } = observedOwner();
    const result = collaboration(owner).prepare(
      input({ transcript: { messages: [{ role: 'user', content: 'a'.repeat(8_001) }] } }),
    );

    expectUnavailable(result, 'owner_preparation_unavailable');
    expect(conduct).toHaveBeenCalledOnce();
    expect(conduct.mock.calls[0]?.[0].inputUtf8Bytes).toBe(8_001);

    const lyingOwner = {
      conduct: vi.fn((ownerInput: RuntimeModeModelPreparationInput) =>
        LOCAL_OWNER.conduct({ ...ownerInput, inputUtf8Bytes: 8_000 }),
      ),
    };
    expectUnavailable(
      collaboration(lyingOwner).prepare(
        input({ transcript: { messages: [{ role: 'user', content: 'a'.repeat(8_001) }] } }),
      ),
      'owner_result_invalid',
    );
    expect(lyingOwner.conduct).toHaveBeenCalledOnce();
  });

  it('binds the exact admitted transcript snapshot at the 8000-byte boundary', () => {
    const sourceMessage = { role: 'user' as const, content: 'a'.repeat(7_996) };
    const sourceTranscript = {
      system: '😀',
      messages: [sourceMessage],
    };
    const { owner, conduct } = observedOwner();
    const preparation = collaboration(owner);
    const prepared = preparation.prepare(input({ transcript: sourceTranscript }));
    expect(prepared.status).toBe('ready');
    if (prepared.status !== 'ready') throw new Error('expected ready preparation');

    sourceTranscript.system = 'changed after admission';
    sourceMessage.content = 'changed after admission';
    sourceTranscript.messages.push({ role: 'user', content: 'late message' });
    let selected: PromptRunCommunicationSelectedModelMaterial | undefined;
    expect(
      preparation.claimSelectedModelMaterialForRuntimeRouteSession(
        prepared.selectionReceipt,
        Object.freeze({}) as RuntimeRouteSession,
        material => {
          selected = material;
        },
      ),
    ).toBe(true);

    expect(conduct.mock.calls[0]?.[0].inputUtf8Bytes).toBe(8_000);
    expect(selected?.transcript).toEqual({
      system: '😀',
      messages: [{ role: 'user', content: 'a'.repeat(7_996) }],
    });
    expect(selected?.transcript).not.toBe(sourceTranscript);
    expect(selected?.transcript.messages).not.toBe(sourceTranscript.messages);
    expect(selected?.transcript.messages[0]).not.toBe(sourceMessage);
    expect(Object.isFrozen(selected?.transcript)).toBe(true);
    expect(Object.isFrozen(selected?.transcript.messages)).toBe(true);
    expect(Object.isFrozen(selected?.transcript.messages[0])).toBe(true);
  });

  it('never invokes provider, model, auth, or message iterators before indexed snapshots', () => {
    const iteratorReads: ReturnType<typeof vi.fn>[] = [];
    const withPoisonedIterator = <T extends readonly unknown[]>(value: T): T => {
      const iteratorRead = vi.fn();
      iteratorReads.push(iteratorRead);
      return new Proxy(value, {
        get(target, key, receiver) {
          if (key === Symbol.iterator) {
            iteratorRead();
            throw new Error('must not iterate');
          }
          return Reflect.get(target, key, receiver);
        },
      });
    };
    const models = withPoisonedIterator(['codex-mini-latest']);
    const modelProviders = withPoisonedIterator([provider('p', 'openai', models)]);
    const modelAuth = withPoisonedIterator([auth('p')]);
    const messages = withPoisonedIterator([{ role: 'user' as const, content: 'hello' }]);

    const result = collaboration().prepare(
      input({ modelProviders, modelAuth, transcript: { messages } }),
    );

    expect(result.status).toBe('ready');
    for (const iteratorRead of iteratorReads) expect(iteratorRead).not.toHaveBeenCalled();
  });

  it('rejects accessors, non-enumerable fields, symbols, extras, and custom prototypes', () => {
    const accessor = provider();
    const getter = vi.fn(() => 'configured-openai-secret');
    Object.defineProperty(accessor, 'id', { get: getter, enumerable: true });

    const nonEnumerable = provider();
    Object.defineProperty(nonEnumerable, 'id', {
      value: nonEnumerable.id,
      enumerable: false,
    });

    const symbol = provider() as ModelProvider & { [key: symbol]: string };
    Object.defineProperty(symbol, Symbol('secret'), { value: 'hidden', enumerable: true });

    const extra = { ...provider(), unexpected: 'authority' } as unknown as ModelProvider;
    const customPrototype = Object.assign(
      Object.create({ inherited: true }),
      provider(),
    ) as ModelProvider;

    for (const candidate of [accessor, nonEnumerable, symbol, extra, customPrototype]) {
      const conduct = vi.fn();
      expectUnavailable(
        collaboration({ conduct }).prepare(input({ modelProviders: [candidate] })),
        'provider_material_invalid',
      );
      expect(conduct).not.toHaveBeenCalled();
    }
    expect(getter).not.toHaveBeenCalled();
  });

  it('rejects malformed top-level, auth, transcript, and message descriptors without owner calls', () => {
    const invalidInputs: PromptRunCommunicationModelPreparationInput[] = [];

    invalidInputs.push({
      ...input(),
      extra: true,
    } as unknown as PromptRunCommunicationModelPreparationInput);

    const badAuth = auth();
    Object.defineProperty(badAuth, 'apiKey', { get: () => 'secret', enumerable: true });
    invalidInputs.push(input({ modelAuth: [badAuth] }));

    const badMessage = { role: 'user', content: 'hello' };
    Object.defineProperty(badMessage, 'content', { value: 'hello', enumerable: false });
    invalidInputs.push(
      input({
        transcript: {
          messages: [badMessage],
        } as PromptRunCommunicationModelPreparationInput['transcript'],
      }),
    );

    const transcript = Object.assign(Object.create(null), { messages: [] });
    invalidInputs.push(input({ transcript }));

    for (const invalid of invalidInputs) {
      const conduct = vi.fn();
      expectUnavailable(collaboration({ conduct }).prepare(invalid));
      expect(conduct).not.toHaveBeenCalled();
    }
  });

  it('rejects transcript and message accessors and throwing transcript proxies', () => {
    const transcriptMessagesGetter = vi.fn(() => []);
    const transcriptAccessor = {} as PromptRunCommunicationModelPreparationInput['transcript'];
    Object.defineProperty(transcriptAccessor, 'messages', {
      get: transcriptMessagesGetter,
      enumerable: true,
    });

    const messageContentGetter = vi.fn(() => 'private');
    const messageAccessor = { role: 'user' } as { role: 'user'; content: string };
    Object.defineProperty(messageAccessor, 'content', {
      get: messageContentGetter,
      enumerable: true,
    });

    const transcriptProxy = new Proxy(
      { messages: [] },
      {
        ownKeys() {
          throw new Error('hostile transcript proxy');
        },
      },
    );

    for (const transcript of [
      transcriptAccessor,
      { messages: [messageAccessor] },
      transcriptProxy,
    ]) {
      const conduct = vi.fn();
      expectUnavailable(collaboration({ conduct }).prepare(input({ transcript })));
      expect(conduct).not.toHaveBeenCalled();
    }
    expect(transcriptMessagesGetter).not.toHaveBeenCalled();
    expect(messageContentGetter).not.toHaveBeenCalled();
  });

  it('fail-contains throwing proxies without calling the owner', () => {
    const throwing = new Proxy(provider(), {
      ownKeys() {
        throw new Error('hostile proxy');
      },
    });
    const conduct = vi.fn();

    expectUnavailable(collaboration({ conduct }).prepare(input({ modelProviders: [throwing] })));
    expect(conduct).not.toHaveBeenCalled();
  });

  it('passes only slot/kind/models/availability to the owner and no configured or auth material', () => {
    const secretId = 'configured-provider-private-id';
    const secretUrl = 'https://private.example/v1';
    const secretKey = 'sk-never-cross-owner';
    const { owner, conduct } = observedOwner();

    collaboration(owner).prepare(
      input({
        modelProviders: [provider(secretId, 'openai', ['codex-mini-latest'], secretUrl)],
        modelAuth: [auth(secretId, { apiKey: secretKey, baseUrl: secretUrl })],
      }),
    );

    const ownerJson = JSON.stringify(conduct.mock.calls[0]?.[0]);
    expect(ownerJson).not.toContain(secretId);
    expect(ownerJson).not.toContain(secretUrl);
    expect(ownerJson).not.toContain(secretKey);
    expect(Object.keys(conduct.mock.calls[0]?.[0].providerRoster[0] ?? {})).toEqual([
      'providerId',
      'providerKind',
      'modelIds',
      'connectionAvailable',
    ]);
  });

  it('reverse-validates malicious owner ready material and fail-contains owner throws', () => {
    const canonical = LOCAL_OWNER.conduct({
      schemaVersion: 1,
      profile: communicationProfile(),
      providerRoster: [
        {
          providerId: 'provider:slot:1',
          providerKind: 'openai',
          modelIds: ['codex-mini-latest'],
          connectionAvailable: true,
        },
      ],
      inputUtf8Bytes: 1,
    });
    expect(canonical.status).toBe('ready');
    if (canonical.status !== 'ready') throw new Error('expected local ready decision');

    const attacks: RuntimeModeModelPreparationResult[] = [
      {
        ...canonical,
        providerId: 'provider:slot:2',
      },
      {
        ...canonical,
        providerKind: 'anthropic',
      },
      { ...canonical, modelId: 'o4-mini' },
      {
        ...canonical,
        reasoningEffort: 'high',
      } as unknown as RuntimeModeModelPreparationResult,
    ];
    for (const attack of attacks) {
      const conduct = vi.fn(() => attack);
      expectUnavailable(collaboration({ conduct }).prepare(input()), 'owner_result_invalid');
      expect(conduct).toHaveBeenCalledOnce();
    }

    const statusGetter = vi.fn(() => 'ready');
    const accessor = { ...(canonical as object) } as Record<string, unknown>;
    Object.defineProperty(accessor, 'status', { get: statusGetter, enumerable: true });
    expectUnavailable(
      collaboration({
        conduct: vi.fn(() => accessor as RuntimeModeModelPreparationResult),
      }).prepare(input()),
      'owner_result_invalid',
    );
    expect(statusGetter).not.toHaveBeenCalled();

    const throwingOwner = {
      conduct: vi.fn(() => {
        throw new Error('private provider error');
      }),
    };
    expectUnavailable(
      collaboration(throwingOwner).prepare(input()),
      'owner_preparation_unavailable',
    );
    expect(throwingOwner.conduct).toHaveBeenCalledOnce();
  });

  it('converts a valid owner unavailable result into a stable value-free frozen result', () => {
    const result = collaboration().prepare(
      input({ modelProviders: [provider('p', 'openai', ['unknown'])], modelAuth: [auth('p')] }),
    );

    expect(result).toEqual({ status: 'unavailable', reason: 'owner_preparation_unavailable' });
    expect(Object.isFrozen(result)).toBe(true);
    expect(JSON.stringify(result)).not.toContain('unknown');
  });

  it('admits only trim-stable control-free keys and consistent non-local HTTPS endpoints', () => {
    const safeEndpoint = 'https://api.example.test/v1';
    const cases: readonly {
      readonly id: string;
      readonly providerBaseUrl?: string;
      readonly authBaseUrl?: string;
      readonly apiKey?: string;
      readonly organization?: string;
      readonly available: boolean;
    }[] = [
      { id: 'valid-none', available: true },
      { id: 'valid-provider', providerBaseUrl: safeEndpoint, available: true },
      { id: 'valid-auth', authBaseUrl: safeEndpoint, available: true },
      {
        id: 'valid-matching',
        providerBaseUrl: safeEndpoint,
        authBaseUrl: safeEndpoint,
        organization: 'bounded-org',
        available: true,
      },
      { id: 'invalid-relative', providerBaseUrl: '../private', available: false },
      { id: 'invalid-unix', providerBaseUrl: '/tmp/private', available: false },
      { id: 'invalid-windows', providerBaseUrl: 'C:\\Users\\private', available: false },
      { id: 'invalid-http', providerBaseUrl: 'http://api.example.test', available: false },
      { id: 'invalid-file', providerBaseUrl: 'file:///tmp/private', available: false },
      { id: 'invalid-ftp', providerBaseUrl: 'ftp://api.example.test', available: false },
      { id: 'invalid-postgres', providerBaseUrl: 'postgres://database', available: false },
      { id: 'invalid-s3', providerBaseUrl: 's3://bucket', available: false },
      { id: 'invalid-localhost', providerBaseUrl: 'https://localhost:11434', available: false },
      { id: 'invalid-loopback', providerBaseUrl: 'https://127.0.0.1', available: false },
      {
        id: 'invalid-userinfo',
        providerBaseUrl: 'https://user:password@api.example.test',
        available: false,
      },
      {
        id: 'invalid-conflict',
        providerBaseUrl: safeEndpoint,
        authBaseUrl: 'https://other.example.test/v1',
        available: false,
      },
      { id: 'invalid-key-leading-space', apiKey: ' private-key', available: false },
      { id: 'invalid-key-control', apiKey: 'private\nkey', available: false },
      { id: 'invalid-organization-control', organization: 'private\norg', available: false },
    ];
    const modelProviders = cases.map(item =>
      provider(item.id, 'openai', ['codex-mini-latest'], item.providerBaseUrl),
    );
    const modelAuth = cases.map(item =>
      auth(item.id, {
        apiKey: item.apiKey ?? 'safe-private-key',
        ...(item.authBaseUrl === undefined ? {} : { baseUrl: item.authBaseUrl }),
        ...(item.organization === undefined ? {} : { organization: item.organization }),
      }),
    );
    const { owner, conduct } = observedOwner();

    expect(collaboration(owner).prepare(input({ modelProviders, modelAuth })).status).toBe('ready');
    const expected = [...cases].sort((left, right) =>
      left.id < right.id ? -1 : left.id > right.id ? 1 : 0,
    );
    expect(conduct.mock.calls[0]?.[0].providerRoster.map(item => item.connectionAvailable)).toEqual(
      expected.map(item => item.available),
    );
  });

  it('admits global IPv4 literals and rejects every special-use IPv4 class', () => {
    const cases = [
      { id: 'global', endpoint: 'https://8.8.8.8/v1', available: true },
      { id: 'unspecified', endpoint: 'https://0.0.0.0', available: false },
      { id: 'private-10', endpoint: 'https://10.0.0.1', available: false },
      { id: 'private-172', endpoint: 'https://172.16.0.1', available: false },
      { id: 'private-192', endpoint: 'https://192.168.0.1', available: false },
      { id: 'loopback', endpoint: 'https://127.0.0.1', available: false },
      { id: 'link-local', endpoint: 'https://169.254.1.1', available: false },
      { id: 'shared-reviewer', endpoint: 'https://100.64.0.1', available: false },
      { id: 'protocol-assignment', endpoint: 'https://192.0.0.1', available: false },
      { id: 'documentation-1', endpoint: 'https://192.0.2.1', available: false },
      { id: 'documentation-2', endpoint: 'https://198.51.100.1', available: false },
      { id: 'documentation-3', endpoint: 'https://203.0.113.1', available: false },
      { id: 'deprecated-relay', endpoint: 'https://192.88.99.1', available: false },
      { id: 'benchmark-reviewer', endpoint: 'https://198.18.0.1', available: false },
      { id: 'multicast-reviewer', endpoint: 'https://224.0.0.1', available: false },
      { id: 'future-reserved', endpoint: 'https://240.0.0.1', available: false },
      { id: 'limited-broadcast', endpoint: 'https://255.255.255.255', available: false },
    ] as const;
    const { owner, conduct } = observedOwner();

    expect(
      collaboration(owner).prepare(
        input({
          modelProviders: cases.map(item =>
            provider(item.id, 'openai', ['codex-mini-latest'], item.endpoint),
          ),
          modelAuth: cases.map(item => auth(item.id)),
        }),
      ).status,
    ).toBe('ready');

    const availabilityById = new Map(cases.map(item => [item.id, item.available] as const));
    const sortedIds = [...cases].map(item => item.id).sort();
    expect(conduct.mock.calls[0]?.[0].providerRoster.map(item => item.connectionAvailable)).toEqual(
      sortedIds.map(id => availabilityById.get(id)),
    );
  });

  it('admits global IPv6 literals and rejects non-global and special-use IPv6 classes', () => {
    const cases = [
      { id: 'global-google', endpoint: 'https://[2001:4860:4860::8888]/v1', available: true },
      { id: 'global-cloudflare', endpoint: 'https://[2606:4700:4700::1111]', available: true },
      { id: 'unspecified', endpoint: 'https://[::]', available: false },
      { id: 'loopback', endpoint: 'https://[::1]', available: false },
      { id: 'ipv4-mapped', endpoint: 'https://[::ffff:192.0.2.1]', available: false },
      { id: 'translation-well-known', endpoint: 'https://[64:ff9b::c000:201]', available: false },
      { id: 'translation-local', endpoint: 'https://[64:ff9b:1::1]', available: false },
      { id: 'discard-only', endpoint: 'https://[100::1]', available: false },
      { id: 'teredo-special', endpoint: 'https://[2001::1]', available: false },
      { id: 'benchmark', endpoint: 'https://[2001:2::1]', available: false },
      { id: 'orchid', endpoint: 'https://[2001:10::1]', available: false },
      { id: 'orchid-v2', endpoint: 'https://[2001:20::1]', available: false },
      { id: 'documentation', endpoint: 'https://[2001:db8::1]', available: false },
      { id: 'documentation-2', endpoint: 'https://[3fff::1]', available: false },
      { id: 'six-to-four', endpoint: 'https://[2002:c000:201::1]', available: false },
      { id: 'unique-local', endpoint: 'https://[fc00::1]', available: false },
      { id: 'link-local', endpoint: 'https://[fe80::1]', available: false },
      { id: 'site-local-reviewer', endpoint: 'https://[fec0::1]', available: false },
      { id: 'multicast', endpoint: 'https://[ff02::1]', available: false },
      { id: 'outside-global-unicast', endpoint: 'https://[4000::1]', available: false },
    ] as const;
    const { owner, conduct } = observedOwner();

    expect(
      collaboration(owner).prepare(
        input({
          modelProviders: cases.map(item =>
            provider(item.id, 'openai', ['codex-mini-latest'], item.endpoint),
          ),
          modelAuth: cases.map(item => auth(item.id)),
        }),
      ).status,
    ).toBe('ready');

    const availabilityById = new Map(cases.map(item => [item.id, item.available] as const));
    const sortedIds = [...cases].map(item => item.id).sort();
    expect(conduct.mock.calls[0]?.[0].providerRoster.map(item => item.connectionAvailable)).toEqual(
      sortedIds.map(id => availabilityById.get(id)),
    );
  });

  it('enforces exact private API-key and organization UTF-8 bounds', () => {
    expect(
      collaboration().prepare(
        input({
          modelAuth: [
            auth('configured-openai-secret', {
              apiKey: 'k'.repeat(4_096),
              organization: 'o'.repeat(512),
            }),
          ],
        }),
      ).status,
    ).toBe('ready');

    for (const overrides of [{ apiKey: 'k'.repeat(4_097) }, { organization: 'o'.repeat(513) }]) {
      const conduct = vi.fn();
      expectUnavailable(
        collaboration({ conduct }).prepare(
          input({ modelAuth: [auth('configured-openai-secret', overrides)] }),
        ),
        'auth_material_invalid',
      );
      expect(conduct).not.toHaveBeenCalled();
    }
  });

  it('exposes only status, value-free owner decision, and an empty frozen receipt', () => {
    const secretId = 'private-configured-provider';
    const secretUrl = 'https://private.example/v1';
    const secretKey = 'sk-private-api-key';
    const secretSystem = 'private-transcript-system';
    const secretMessage = 'private-transcript-message';
    const prepared = readyResult(
      input({
        modelProviders: [provider(secretId, 'openai', ['codex-mini-latest'], secretUrl)],
        modelAuth: [
          auth(secretId, {
            apiKey: secretKey,
            baseUrl: secretUrl,
            organization: 'private-org',
            selectedModel: 'o4-mini',
            reasoningEffort: 'high',
            toolPolicy: { shellCommand: 'allowed', workspaceEdit: 'allowed' },
            checkedAt: 'private-time',
          }),
        ],
        transcript: {
          system: secretSystem,
          messages: [{ role: 'user', content: secretMessage }],
        },
      }),
    );

    expect(Reflect.ownKeys(prepared)).toEqual(['status', 'ownerDecision', 'selectionReceipt']);
    expect(Reflect.ownKeys(prepared.selectionReceipt)).toEqual([]);
    expect(Object.isFrozen(prepared.selectionReceipt)).toBe(true);
    expect({ ...prepared.selectionReceipt }).toEqual({});
    expect(JSON.stringify(prepared.selectionReceipt)).toBe('{}');

    const projections = [
      JSON.stringify(prepared),
      JSON.stringify({ ...prepared }),
      String(prepared),
    ];
    for (const secret of [
      secretId,
      secretUrl,
      secretKey,
      'private-org',
      'private-time',
      secretSystem,
      secretMessage,
    ]) {
      for (const projection of projections) expect(projection).not.toContain(secret);
    }
    for (const projection of projections) {
      expect(projection).not.toContain('auth');
      expect(projection).not.toContain('toolPolicy');
    }
  });

  it('claims one deeply frozen sanitized provider/auth pair through a synchronous callback', () => {
    const providerId = 'private-configured-provider';
    const apiKey = 'sk-private-api-key';
    const providerBaseUrl = 'https://configured-provider.example/v1';
    const preparation = collaboration();
    const prepared = preparation.prepare(
      input({
        modelProviders: [
          provider(providerId, 'openai', ['o4-mini', 'codex-mini-latest'], providerBaseUrl),
        ],
        modelAuth: [
          auth(providerId, {
            apiKey,
            selectedModel: 'o4-mini',
            reasoningEffort: 'high',
            toolPolicy: { providerNativeTools: 'allowed' },
            baseUrl: providerBaseUrl,
            organization: 'bounded-org',
            checkedAt: 'ignored',
          }),
        ],
      }),
    );
    expect(prepared.status).toBe('ready');
    if (prepared.status !== 'ready') throw new Error('expected ready preparation');
    const session = Object.freeze({}) as RuntimeRouteSession;
    let selected: PromptRunCommunicationSelectedModelMaterial | undefined;
    const consume = vi.fn(material => {
      selected = material;
    });

    const claimed = preparation.claimSelectedModelMaterialForRuntimeRouteSession(
      prepared.selectionReceipt,
      session,
      consume,
    );

    expect(claimed).toBe(true);
    expect(consume).toHaveBeenCalledOnce();
    expect(selected).toEqual({
      providers: [
        {
          id: providerId,
          kind: 'openai',
          models: ['codex-mini-latest'],
          baseUrl: providerBaseUrl,
        },
      ],
      auth: [
        {
          providerId,
          connectionMethod: 'apiKey',
          authenticated: true,
          apiKey,
          baseUrl: providerBaseUrl,
          organization: 'bounded-org',
        },
      ],
      preferredProviderId: providerId,
      preferredModel: 'codex-mini-latest',
      preferredReasoningEffort: 'low',
      transcript: {
        system: 'system',
        messages: [
          { role: 'user', content: 'hello' },
          { role: 'assistant', content: 'hi' },
        ],
      },
      runtimeRouteSession: session,
    });
    if (!selected) throw new Error('expected selected material');
    expect(Object.keys(selected.auth[0])).toEqual([
      'providerId',
      'connectionMethod',
      'authenticated',
      'apiKey',
      'baseUrl',
      'organization',
    ]);
    for (const value of [
      prepared,
      prepared.ownerDecision,
      prepared.ownerDecision.workspace,
      prepared.ownerDecision.capabilityIds,
      prepared.ownerDecision.limits,
      prepared.selectionReceipt,
      selected,
      selected.providers,
      selected.providers[0],
      selected.providers[0].models,
      selected.auth,
      selected.auth[0],
      selected.transcript,
      selected.transcript.messages,
      selected.transcript.messages[0],
      selected.transcript.messages[1],
      selected.runtimeRouteSession,
    ]) {
      expect(Object.isFrozen(value)).toBe(true);
    }
    expect(Reflect.set(selected.providers[0], 'id', 'changed')).toBe(false);
    expect(Reflect.set(prepared.ownerDecision.limits, 'maximumRetryCount', 99)).toBe(false);
  });

  it('rejects copied, cross-instance, invalid, and replayed receipts without invoking callbacks', () => {
    const owner = LOCAL_OWNER;
    const first = collaboration(owner);
    const second = collaboration(owner);
    const prepared = first.prepare(input());
    expect(prepared.status).toBe('ready');
    if (prepared.status !== 'ready') throw new Error('expected ready preparation');
    const session = Object.freeze({}) as RuntimeRouteSession;
    const consume = vi.fn();
    const copiedReceipt = Object.freeze({ ...prepared.selectionReceipt });
    const hostileSession = new Proxy(
      {},
      {
        isExtensible() {
          throw new Error('private-session-proxy');
        },
      },
    ) as RuntimeRouteSession;

    expect(
      second.claimSelectedModelMaterialForRuntimeRouteSession(
        prepared.selectionReceipt,
        session,
        consume,
      ),
    ).toBe(false);
    expect(
      first.claimSelectedModelMaterialForRuntimeRouteSession(
        copiedReceipt as typeof prepared.selectionReceipt,
        session,
        consume,
      ),
    ).toBe(false);
    expect(
      first.claimSelectedModelMaterialForRuntimeRouteSession(
        null as unknown as typeof prepared.selectionReceipt,
        session,
        consume,
      ),
    ).toBe(false);
    expect(
      first.claimSelectedModelMaterialForRuntimeRouteSession(
        prepared.selectionReceipt,
        hostileSession,
        consume,
      ),
    ).toBe(false);
    expect(
      first.claimSelectedModelMaterialForRuntimeRouteSession(
        prepared.selectionReceipt,
        {} as RuntimeRouteSession,
        consume,
      ),
    ).toBe(false);
    expect(consume).not.toHaveBeenCalled();

    expect(
      first.claimSelectedModelMaterialForRuntimeRouteSession(
        prepared.selectionReceipt,
        session,
        consume,
      ),
    ).toBe(true);
    expect(consume).toHaveBeenCalledOnce();
    expect(
      first.claimSelectedModelMaterialForRuntimeRouteSession(
        prepared.selectionReceipt,
        session,
        consume,
      ),
    ).toBe(false);
    expect(consume).toHaveBeenCalledOnce();
  });

  it('consumes the receipt before callback invocation and catches callback throws as false', () => {
    const preparation = collaboration();
    const prepared = preparation.prepare(input());
    expect(prepared.status).toBe('ready');
    if (prepared.status !== 'ready') throw new Error('expected ready preparation');
    const session = Object.freeze({}) as RuntimeRouteSession;
    const nested = vi.fn();
    const throwing = vi.fn(() => {
      expect(
        preparation.claimSelectedModelMaterialForRuntimeRouteSession(
          prepared.selectionReceipt,
          session,
          nested,
        ),
      ).toBe(false);
      throw new Error('consumer failed');
    });

    expect(
      preparation.claimSelectedModelMaterialForRuntimeRouteSession(
        prepared.selectionReceipt,
        session,
        throwing,
      ),
    ).toBe(false);
    expect(throwing).toHaveBeenCalledOnce();
    expect(nested).not.toHaveBeenCalled();
    expect(
      preparation.claimSelectedModelMaterialForRuntimeRouteSession(
        prepared.selectionReceipt,
        session,
        nested,
      ),
    ).toBe(false);
  });
});
