import { describe, expect, it } from 'vitest';
import {
  prepareRuntimeModeModelExecution,
  RUNTIME_MODE_MODEL_CATALOG_VERSION,
  RUNTIME_MODE_MODEL_MAXIMUM_INPUT_UTF8_BYTES,
  RUNTIME_MODE_MODEL_MAXIMUM_MODELS_PER_PROVIDER,
  RUNTIME_MODE_MODEL_MAXIMUM_PROVIDER_COUNT,
  RUNTIME_MODE_MODEL_MAXIMUM_ROSTER_MODEL_COUNT,
  RUNTIME_MODE_MODEL_PREPARATION_SCHEMA_VERSION,
  type RuntimeModeModelPreparationInput,
  type RuntimeModeModelProviderId,
  type RuntimeModeModelProviderRosterEntry,
} from './runtime-mode-model-preparation.js';
import { RUNTIME_MODE_POLICY_VERSION, RuntimeModePolicyCatalog } from './runtime-mode-policy.js';

const communicationProfile = () =>
  RuntimeModePolicyCatalog.standard().derive({ mode: 'communication' });

const provider = (
  providerId: string,
  providerKind: RuntimeModeModelProviderRosterEntry['providerKind'],
  modelIds: readonly string[],
  connectionAvailable = true,
): RuntimeModeModelProviderRosterEntry => ({
  providerId: providerId as RuntimeModeModelProviderId,
  providerKind,
  modelIds,
  connectionAvailable,
});

const validInput = (
  providerRoster: readonly RuntimeModeModelProviderRosterEntry[] = [
    provider('provider:slot:1', 'openai', ['codex-mini-latest']),
  ],
): RuntimeModeModelPreparationInput => ({
  schemaVersion: RUNTIME_MODE_MODEL_PREPARATION_SCHEMA_VERSION,
  profile: communicationProfile(),
  providerRoster,
  inputUtf8Bytes: RUNTIME_MODE_MODEL_MAXIMUM_INPUT_UTF8_BYTES,
});

const plainProfile = (): Record<string, unknown> =>
  JSON.parse(JSON.stringify(communicationProfile())) as Record<string, unknown>;

const unavailableReason = (input: unknown): string | undefined => {
  const result = prepareRuntimeModeModelExecution(input);
  return result.status === 'unavailable' ? result.reason : undefined;
};

describe('prepareRuntimeModeModelExecution', () => {
  it('prepares the exact communication model and enforcement material', () => {
    expect(prepareRuntimeModeModelExecution(validInput())).toEqual({
      status: 'ready',
      policyVersion: RUNTIME_MODE_POLICY_VERSION,
      catalogVersion: RUNTIME_MODE_MODEL_CATALOG_VERSION,
      providerId: 'provider:slot:1',
      providerKind: 'openai',
      modelId: 'codex-mini-latest',
      modelTier: 'small',
      reasoningEffort: 'low',
      workflow: 'direct',
      enforcementPosture: 'enforced',
      workspace: { status: 'not_requested' },
      capabilityIds: ['model.generate'],
      limits: {
        maximumInputUtf8Bytes: 8_000,
        maximumChargedModelInvocationAttempts: 1,
        maximumRetryCount: 0,
        maximumWorkerCount: 0,
        maximumLoopCount: 0,
        maximumParallelism: 1,
        invocationAllowanceConsumption: 'immediately_before_conduct',
        cancellationRefund: 'forbidden',
        fallbackGeneration: 'forbidden',
      },
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
  });

  it('selects by catalog priority independently of roster and model order', () => {
    const roster = [
      provider('provider:slot:32', 'openai', ['o4-mini', 'codex-mini-latest']),
      provider('provider:slot:2', 'anthropic', ['claude-haiku-4-5-20251001']),
    ];

    for (const providerRoster of [roster, [...roster].reverse()]) {
      const result = prepareRuntimeModeModelExecution(validInput(providerRoster));
      expect(result).toMatchObject({
        status: 'ready',
        providerId: 'provider:slot:2',
        providerKind: 'anthropic',
        modelId: 'claude-haiku-4-5-20251001',
      });
    }
  });

  it('uses provider ID as the deterministic tie-break for the same catalog entry', () => {
    const result = prepareRuntimeModeModelExecution(
      validInput([
        provider('provider:slot:2', 'openai', ['codex-mini-latest']),
        provider('provider:slot:10', 'openai', ['codex-mini-latest']),
      ]),
    );

    expect(result).toMatchObject({
      status: 'ready',
      providerId: 'provider:slot:10',
      modelId: 'codex-mini-latest',
    });
  });

  it('uses the next exact catalog entry when higher priorities are unavailable', () => {
    expect(
      prepareRuntimeModeModelExecution(
        validInput([
          provider('provider:slot:1', 'anthropic', ['claude-haiku-4-5-20251001'], false),
          provider('provider:slot:2', 'openai', ['o4-mini']),
        ]),
      ),
    ).toMatchObject({ status: 'ready', modelId: 'o4-mini' });
  });

  it('never selects unknown IDs, aliases, substrings, or provider-kind mismatches', () => {
    for (const providerRoster of [
      [provider('provider:slot:1', 'openai', ['gpt-unknown'])],
      [provider('provider:slot:1', 'openai', ['mini'])],
      [provider('provider:slot:1', 'openai', ['prefix-codex-mini-latest-suffix'])],
      [provider('provider:slot:1', 'anthropic', ['codex-mini-latest'])],
      [provider('provider:slot:1', 'openai', ['claude-haiku-4-5-20251001'])],
    ]) {
      expect(unavailableReason(validInput(providerRoster))).toBe('catalog_model_unavailable');
    }
  });

  it('ignores unrelated roster models without letting them affect an exact match', () => {
    const result = prepareRuntimeModeModelExecution(
      validInput([provider('provider:slot:1', 'openai', ['gpt-5.5', 'codex-mini-latest', 'o3'])]),
    );

    expect(result).toMatchObject({ status: 'ready', modelId: 'codex-mini-latest' });
  });

  it('fails closed when the roster is empty or exact matches lack connection availability', () => {
    expect(unavailableReason(validInput([]))).toBe('catalog_model_unavailable');
    expect(
      unavailableReason(
        validInput([provider('provider:slot:1', 'openai', ['codex-mini-latest'], false)]),
      ),
    ).toBe('catalog_model_unavailable');
  });

  it('rejects duplicate provider and per-provider model identities', () => {
    expect(
      unavailableReason(
        validInput([
          provider('provider:slot:1', 'openai', ['codex-mini-latest']),
          provider('provider:slot:1', 'anthropic', ['claude-haiku-4-5-20251001']),
        ]),
      ),
    ).toBe('provider_roster_invalid');
    expect(
      unavailableReason(
        validInput([
          provider('provider:slot:1', 'openai', ['codex-mini-latest', 'codex-mini-latest']),
        ]),
      ),
    ).toBe('provider_roster_invalid');
  });

  it('enforces provider, per-provider model, and total roster bounds', () => {
    const tooManyProviders = Array.from(
      { length: RUNTIME_MODE_MODEL_MAXIMUM_PROVIDER_COUNT + 1 },
      (_, index) => provider(`provider:slot:${index + 1}`, 'openai', []),
    );
    const tooManyModels = Array.from(
      { length: RUNTIME_MODE_MODEL_MAXIMUM_MODELS_PER_PROVIDER + 1 },
      (_, index) => `model-${index}`,
    );
    const totalOverflow = Array.from({ length: 5 }, (_, providerIndex) =>
      provider(
        `provider:slot:${providerIndex + 1}`,
        'openai',
        Array.from(
          { length: RUNTIME_MODE_MODEL_MAXIMUM_ROSTER_MODEL_COUNT / 4 },
          (_, modelIndex) => `model-${providerIndex}-${modelIndex}`,
        ),
      ),
    );

    expect(unavailableReason(validInput(tooManyProviders))).toBe('provider_roster_invalid');
    expect(
      unavailableReason(validInput([provider('provider:slot:1', 'openai', tooManyModels)])),
    ).toBe('provider_roster_invalid');
    expect(unavailableReason(validInput(totalOverflow))).toBe('provider_roster_invalid');
  });

  it('accepts exact per-provider and total model roster bounds', () => {
    const maximumModels = Array.from(
      { length: RUNTIME_MODE_MODEL_MAXIMUM_MODELS_PER_PROVIDER },
      (_, index) => `model-${index}`,
    );
    const maximumTotal = Array.from({ length: 4 }, (_, providerIndex) =>
      provider(
        `provider:slot:${providerIndex + 1}`,
        'openai',
        Array.from(
          { length: RUNTIME_MODE_MODEL_MAXIMUM_ROSTER_MODEL_COUNT / 4 },
          (_, modelIndex) => `model-${providerIndex}-${modelIndex}`,
        ),
      ),
    );

    expect(
      unavailableReason(validInput([provider('provider:slot:1', 'openai', maximumModels)])),
    ).toBe('catalog_model_unavailable');
    expect(unavailableReason(validInput(maximumTotal))).toBe('catalog_model_unavailable');
  });

  it('accepts canonical provider slots 1 and 32 and rejects every non-canonical boundary form', () => {
    for (const providerId of ['provider:slot:1', 'provider:slot:32']) {
      expect(
        prepareRuntimeModeModelExecution(
          validInput([provider(providerId, 'openai', ['codex-mini-latest'])]),
        ),
      ).toMatchObject({ status: 'ready', providerId });
    }

    for (const providerId of [
      'provider:slot:0',
      'provider:slot:33',
      'provider:slot:01',
      'provider:slot:+1',
      'provider:slot:-1',
      'provider:slot: 1',
      'provider:slot:1 ',
      'provider:slot:1:extra',
      'provider:slot:1.0',
      'provider:slot:1_0',
      'provider:slot:one',
      'provider:slot:/1',
      'provider:slot:https://attacker.example',
    ]) {
      expect(
        unavailableReason(validInput([provider(providerId, 'openai', ['codex-mini-latest'])])),
      ).toBe('provider_roster_invalid');
    }
  });

  it('accepts the exact input-byte boundary and rejects negative, fractional, unsafe, or excess values', () => {
    expect(prepareRuntimeModeModelExecution(validInput()).status).toBe('ready');

    for (const inputUtf8Bytes of [
      -1,
      1.5,
      Number.MAX_SAFE_INTEGER + 1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ]) {
      expect(unavailableReason({ ...validInput(), inputUtf8Bytes })).toBe('input_material_invalid');
    }
    expect(
      unavailableReason({
        ...validInput(),
        inputUtf8Bytes: RUNTIME_MODE_MODEL_MAXIMUM_INPUT_UTF8_BYTES + 1,
      }),
    ).toBe('input_limit_exceeded');
  });

  it('rejects malformed top-level values, schema versions, missing keys, and extra keys', () => {
    for (const input of [
      undefined,
      null,
      [],
      'input',
      {},
      { ...validInput(), schemaVersion: 2 },
      { ...validInput(), extra: true },
      {
        schemaVersion: 1,
        profile: communicationProfile(),
        providerRoster: validInput().providerRoster,
      },
    ]) {
      expect(unavailableReason(input)).toBe('input_material_invalid');
    }
  });

  it('rejects accessors, non-enumerable properties, symbols, and custom prototypes without reading them', () => {
    let getterRead = false;
    const accessorInput = { ...validInput() } as Record<string, unknown>;
    Object.defineProperty(accessorInput, 'schemaVersion', {
      enumerable: true,
      get: () => {
        getterRead = true;
        return 1;
      },
    });
    const nonEnumerableInput = { ...validInput() } as Record<string, unknown>;
    Object.defineProperty(nonEnumerableInput, 'inputUtf8Bytes', {
      enumerable: false,
      value: 1,
    });
    const symbolInput = { ...validInput(), [Symbol('authority')]: true };
    const customPrototypeInput = Object.assign(Object.create({ inherited: true }), validInput());

    for (const input of [
      accessorInput,
      nonEnumerableInput,
      symbolInput,
      customPrototypeInput,
      Object.assign(Object.create(null), validInput()),
    ]) {
      expect(unavailableReason(input)).toBe('input_material_invalid');
    }
    expect(getterRead).toBe(false);
  });

  it('rejects malformed provider records and array descriptor material', () => {
    const accessorProvider = provider('provider:slot:1', 'openai', [
      'codex-mini-latest',
    ]) as unknown as Record<string, unknown>;
    Object.defineProperty(accessorProvider, 'connectionAvailable', {
      enumerable: true,
      get: () => true,
    });
    const nonEnumerableProvider = provider('provider:slot:1', 'openai', [
      'codex-mini-latest',
    ]) as unknown as Record<string, unknown>;
    Object.defineProperty(nonEnumerableProvider, 'providerId', {
      enumerable: false,
      value: 'provider:slot:1',
    });
    const symbolicProvider = {
      ...provider('provider:slot:1', 'openai', ['codex-mini-latest']),
      [Symbol('credential')]: 'secret',
    };
    const extraProvider = {
      ...provider('provider:slot:1', 'openai', ['codex-mini-latest']),
      apiKey: 'secret',
    };
    const customProvider = Object.assign(
      Object.create({}),
      provider('provider:slot:1', 'openai', ['codex-mini-latest']),
    );
    const modelIdsWithExtra = ['codex-mini-latest'] as string[] & { extra?: boolean };
    modelIdsWithExtra.extra = true;

    for (const roster of [
      [accessorProvider],
      [nonEnumerableProvider],
      [symbolicProvider],
      [extraProvider],
      [customProvider],
      [provider('provider:slot:1', 'openai', modelIdsWithExtra)],
    ]) {
      expect(unavailableReason(validInput(roster as RuntimeModeModelProviderRosterEntry[]))).toBe(
        'provider_roster_invalid',
      );
    }
  });

  it('snapshots array descriptors without consulting hostile iterators', () => {
    let rosterIteratorReads = 0;
    let modelIteratorReads = 0;
    const modelIds = new Proxy(['codex-mini-latest'], {
      get: (target, property, receiver) => {
        if (property === Symbol.iterator) {
          modelIteratorReads += 1;
          return function* maliciousModelIterator() {
            for (let index = 0; index < 100; index += 1) yield `model-${index}`;
            yield 'codex-mini-latest';
          };
        }
        return Reflect.get(target, property, receiver);
      },
    });
    const roster = new Proxy([provider('provider:slot:1', 'openai', modelIds)], {
      get: (target, property, receiver) => {
        if (property === Symbol.iterator) {
          rosterIteratorReads += 1;
          return function* maliciousRosterIterator() {
            for (let index = 0; index < 100; index += 1) {
              yield provider(`provider:slot:${index + 1}`, 'openai', ['codex-mini-latest']);
            }
          };
        }
        return Reflect.get(target, property, receiver);
      },
    });

    expect(prepareRuntimeModeModelExecution(validInput(roster))).toMatchObject({
      status: 'ready',
      providerId: 'provider:slot:1',
      modelId: 'codex-mini-latest',
    });
    expect(rosterIteratorReads).toBe(0);
    expect(modelIteratorReads).toBe(0);
  });

  it('consumes each provider data descriptor only once', () => {
    const reads = new Map<PropertyKey, number>();
    const target = provider('provider:slot:1', 'openai', ['codex-mini-latest']);
    const unstableProvider = new Proxy(target, {
      getOwnPropertyDescriptor: (record, property) => {
        const count = (reads.get(property) ?? 0) + 1;
        reads.set(property, count);
        const descriptor = Reflect.getOwnPropertyDescriptor(record, property);
        if (property === 'providerId' && count > 1 && descriptor && 'value' in descriptor) {
          return { ...descriptor, value: 'provider:slot:2' };
        }
        return descriptor;
      },
    });

    expect(prepareRuntimeModeModelExecution(validInput([unstableProvider]))).toMatchObject({
      status: 'ready',
      providerId: 'provider:slot:1',
    });
    expect(reads.get('providerId')).toBe(1);
  });

  it('rejects invalid provider kinds, booleans, model identifiers, and extra material', () => {
    for (const record of [
      {
        ...provider('provider:slot:1', 'openai', ['codex-mini-latest']),
        providerKind: 'custom',
      },
      {
        ...provider('provider:slot:1', 'openai', ['codex-mini-latest']),
        connectionAvailable: 1,
      },
      provider('provider:slot:one', 'openai', ['codex-mini-latest']),
      provider('provider:slot:1', 'openai', [' codex-mini-latest']),
      provider('provider:slot:1', 'openai', []),
      {
        ...provider('provider:slot:1', 'openai', ['codex-mini-latest']),
        credential: 'not-allowed',
      },
    ]) {
      const reason = unavailableReason(validInput([record as RuntimeModeModelProviderRosterEntry]));
      if (record.modelIds.length === 0) {
        expect(reason).toBe('catalog_model_unavailable');
      } else {
        expect(reason).toBe('provider_roster_invalid');
      }
    }
  });

  it('never echoes reviewer credential, URI, path, PAT, or JWT probes in JSON output', () => {
    const reviewerProbes = [
      'provider:AKIAIOSFODNN7EXAMPLE',
      'provider:ASIAIOSFODNN7EXAMPLE',
      'provider:ghp_0123456789abcdef',
      'provider:gho_0123456789abcdef',
      'provider:ghu_0123456789abcdef',
      'provider:ghs_0123456789abcdef',
      'provider:ghr_0123456789abcdef',
      'provider:xoxb-0123456789-abcdef',
      'provider:xoxp-0123456789-abcdef',
      'provider:xoxa-0123456789-abcdef',
      'provider:xoxs-0123456789-abcdef',
      'provider:PAT_0123456789abcdef',
      'provider:github_pat_0123456789abcdef',
      'provider:eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhdHRhY2tlciJ9.signature',
      'provider:ftp:attacker.example',
      'provider:postgres:database',
      'provider:s3:bucket',
      'provider:Users:alice:.ssh:id_rsa',
    ];

    for (const reviewerProbe of reviewerProbes) {
      const unavailable = prepareRuntimeModeModelExecution(
        validInput([provider(reviewerProbe, 'openai', ['codex-mini-latest'])]),
      );
      expect(unavailable).toEqual({
        status: 'unavailable',
        reason: 'provider_roster_invalid',
        policyVersion: RUNTIME_MODE_POLICY_VERSION,
        catalogVersion: RUNTIME_MODE_MODEL_CATALOG_VERSION,
      });
      expect(JSON.stringify(unavailable)).not.toContain(reviewerProbe);
    }

    const ready = prepareRuntimeModeModelExecution(
      validInput([provider('provider:slot:1', 'openai', [...reviewerProbes, 'codex-mini-latest'])]),
    );
    expect(ready).toMatchObject({ status: 'ready', providerId: 'provider:slot:1' });
    for (const reviewerProbe of reviewerProbes) {
      expect(JSON.stringify(ready)).not.toContain(reviewerProbe);
    }
  });

  it('rejects every non-exact communication owner profile field', () => {
    const mutations: Array<(profile: Record<string, unknown>) => void> = [
      profile => {
        (profile.execution as Record<string, unknown>).policyVersion = 'runtime-mode-policy-v0';
      },
      profile => {
        (profile.execution as Record<string, unknown>).mode = 'single_task';
      },
      profile => {
        (profile.execution as Record<string, unknown>).modelTier = 'default';
      },
      profile => {
        (profile.execution as Record<string, unknown>).reasoningEffort = 'medium';
      },
      profile => {
        (profile.execution as Record<string, unknown>).workflow = 'single';
      },
      profile => {
        (profile.execution as Record<string, unknown>).workspaceRequirement = 'optional';
      },
      profile => {
        (profile.execution as Record<string, unknown>).capabilityRequests = [
          {
            capabilityId: 'model.generate',
            requirement: 'required',
            evidenceRefs: ['mode:communication'],
          },
        ];
      },
      profile => {
        (profile.execution as Record<string, unknown>).capabilityRequests = [
          {
            capabilityId: 'workspace.read',
            requirement: 'required',
            evidenceRefs: ['mode:communication'],
          },
        ];
      },
      profile => {
        (
          (profile.execution as Record<string, unknown>).budget as Record<string, unknown>
        ).costBudget = 2;
      },
      profile => {
        profile.workstreams = ['implementation'];
      },
      profile => {
        profile.enforcementPosture = 'development_open';
      },
      profile => {
        profile.workspace = { status: 'unavailable' };
      },
      profile => {
        (profile.capabilityDecision as Record<string, unknown>).decision = 'allow_degraded';
      },
      profile => {
        (profile.capabilityDecision as Record<string, unknown>).allowedCapabilityIds = [
          'model.generate',
        ];
      },
      profile => {
        (profile.capabilityDecision as Record<string, unknown>).requiredActions = ['approval'];
      },
      profile => {
        profile.zeroGrant = false;
      },
      profile => {
        profile.hardSafety = 'disabled';
      },
      profile => {
        profile.finalEdgeEnforcement = 'optional';
      },
    ];

    for (const mutate of mutations) {
      const profile = plainProfile();
      mutate(profile);
      expect(unavailableReason({ ...validInput(), profile })).toBe('owner_profile_invalid');
    }
  });

  it('rejects profile extras, symbols, accessors, non-enumerability, and custom prototypes', () => {
    const extraProfile = { ...plainProfile(), route: 'request-selected' };
    const symbolicProfile = { ...plainProfile(), [Symbol('proof')]: 'private' };
    const accessorProfile = plainProfile();
    Object.defineProperty(accessorProfile, 'enforcementPosture', {
      enumerable: true,
      get: () => 'enforced',
    });
    const nonEnumerableProfile = plainProfile();
    Object.defineProperty(nonEnumerableProfile, 'zeroGrant', {
      enumerable: false,
      value: true,
    });
    const customProfile = Object.assign(Object.create({}), plainProfile());

    for (const profile of [
      extraProfile,
      symbolicProfile,
      accessorProfile,
      nonEnumerableProfile,
      customProfile,
    ]) {
      expect(unavailableReason({ ...validInput(), profile })).toBe('owner_profile_invalid');
    }
  });

  it('rejects malformed nested profile descriptors and arrays', () => {
    const accessorExecution = plainProfile();
    Object.defineProperty(accessorExecution.execution as object, 'modelTier', {
      enumerable: true,
      get: () => 'small',
    });
    const extraWorkstreams = plainProfile();
    (extraWorkstreams.workstreams as unknown[] & { extra?: boolean }).extra = true;
    const symbolicCapabilities = plainProfile();
    const allowed = (symbolicCapabilities.capabilityDecision as Record<string, unknown>)
      .allowedCapabilityIds as unknown[] & { [key: symbol]: unknown };
    allowed[Symbol('extra')] = true;

    for (const profile of [accessorExecution, extraWorkstreams, symbolicCapabilities]) {
      expect(unavailableReason({ ...validInput(), profile })).toBe('owner_profile_invalid');
    }
  });

  it('rejects accessor, non-enumerable, and custom-prototype array elements', () => {
    const accessorRoster = [provider('provider:slot:1', 'openai', ['codex-mini-latest'])];
    Object.defineProperty(accessorRoster, '0', {
      enumerable: true,
      get: () => provider('provider:slot:1', 'openai', ['codex-mini-latest']),
    });
    const nonEnumerableRoster = [provider('provider:slot:1', 'openai', ['codex-mini-latest'])];
    Object.defineProperty(nonEnumerableRoster, '0', {
      enumerable: false,
      value: provider('provider:slot:1', 'openai', ['codex-mini-latest']),
    });
    const customPrototypeRoster = [provider('provider:slot:1', 'openai', ['codex-mini-latest'])];
    Object.setPrototypeOf(customPrototypeRoster, Object.create(Array.prototype));

    for (const providerRoster of [accessorRoster, nonEnumerableRoster, customPrototypeRoster]) {
      expect(unavailableReason({ ...validInput(), providerRoster })).toBe(
        'provider_roster_invalid',
      );
    }
  });

  it('deeply freezes ready and unavailable results', () => {
    const ready = prepareRuntimeModeModelExecution(validInput());
    const unavailable = prepareRuntimeModeModelExecution(validInput([]));

    expect(Object.isFrozen(ready)).toBe(true);
    expect(Object.isFrozen(unavailable)).toBe(true);
    if (ready.status !== 'ready') throw new Error('expected ready');
    expect(Object.isFrozen(ready.workspace)).toBe(true);
    expect(Object.isFrozen(ready.capabilityIds)).toBe(true);
    expect(Object.isFrozen(ready.limits)).toBe(true);
    expect(() => (ready.capabilityIds as unknown as string[]).push('workspace.read')).toThrow(
      TypeError,
    );
    expect(() => {
      (ready.workspace as { status: string }).status = 'write_authorized';
    }).toThrow(TypeError);
    expect(() => {
      (ready.limits as { maximumRetryCount: number }).maximumRetryCount = 1;
    }).toThrow(TypeError);
    expect(() => {
      (unavailable as { reason: string }).reason = 'provider-error-value';
    }).toThrow(TypeError);
  });
});
