import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  InMemoryRuntimeExecutionCompatibilityAuthority,
} from '../adapters/outbound/runtime-execution/in-memory-runtime-execution-compatibility-authority.js';
import {
  runtimeExecutionPreparationUseCases,
} from '../composition/runtime-execution-preparation.js';
import {
  Configuration,
} from '../domain/execution-configuration/configuration.js';
import {
  Grant,
} from '../domain/execution-configuration/grant.js';
import {
  RuntimeExecutionCompatibilityError,
} from '../domain/execution-configuration/runtime-route-session.js';

function configuration(id: string): Configuration {
  return Configuration.create({ id });
}

describe('runtime execution compatibility admission', () => {
  it('keeps compatibility views private while issuing a frozen opaque session', () => {
    const authority = new InMemoryRuntimeExecutionCompatibilityAuthority();
    const session = authority.openRouteSession();

    expect(Object.isFrozen(session)).toBe(true);

    authority.assertRouteCompatibility({
      session,
      edge: 'route_model_generate_structured',
    });
    const fullConfiguration = configuration('full-binding');
    authority.bindFullExecution({
      session,
      configuration: fullConfiguration,
    });

    authority.assertRouteCompatibility({
      session,
      edge: 'route_model_generate_text',
    });
    authority.assertFullExecutionCompatibility({
      session,
      edge: 'driver_stream',
    });
    expect(() => authority.bindFullExecution({
      session,
      configuration: fullConfiguration,
    })).not.toThrow();
    expect(() => authority.bindFullExecution({
      session,
      configuration: configuration('second-configuration'),
    })).toThrow(RuntimeExecutionCompatibilityError);
  });

  it('rejects copied, wrong-edge, foreign, and disposed views without affecting another submission', () => {
    const authority = new InMemoryRuntimeExecutionCompatibilityAuthority();
    const first = authority.openRouteSession();
    const second = authority.openRouteSession();
    const copied = Object.freeze({}) as typeof first;

    expect(() => authority.assertRouteCompatibility({
      session: copied,
      edge: 'route_model_generate_text',
    })).toThrow(RuntimeExecutionCompatibilityError);
    expect(() => authority.assertRouteCompatibility({
      session: first,
      edge: 'driver_stream' as never,
    })).toThrow(RuntimeExecutionCompatibilityError);
    expect(() => authority.assertRouteCompatibility({
      session: second,
      edge: 'route_model_generate_text',
    })).not.toThrow();

    authority.closeRouteSession(first);
    authority.closeRouteSession(first);
    expect(() => authority.assertRouteCompatibility({
      session: first,
      edge: 'route_model_generate_text',
    })).toThrow(RuntimeExecutionCompatibilityError);
    expect(() => authority.assertRouteCompatibility({
      session: second,
      edge: 'route_model_generate_text',
    })).not.toThrow();
  });

  it('keeps grant-backed full edges unavailable after binding configuration state', () => {
    const authority = new InMemoryRuntimeExecutionCompatibilityAuthority();
    const session = authority.openRouteSession();
    const grantBacked = Configuration.create({
      id: 'grant-backed',
      grants: [Grant.of({ id: 'tool-1', kind: 'tool', name: 'disabled-tool' })],
    });

    expect(() => authority.bindFullExecution({
      session,
      configuration: grantBacked,
    })).not.toThrow();
    expect(() => authority.assertFullExecutionCompatibility({
      session,
      edge: 'provider_tool_invoke',
    })).toThrow(RuntimeExecutionCompatibilityError);
    expect(() => authority.assertRouteCompatibility({
      session,
      edge: 'route_model_generate_text',
    })).not.toThrow();
  });

  it('checks route client creation and each route model edge before a fake client', async () => {
    let factoryCalls = 0;
    let textCalls = 0;
    let streamCalls = 0;
    const composition = runtimeExecutionPreparationUseCases({
      runtimeModelAdapterCollaborators: {
        workflowAIClientFactory: {
        create() {
          factoryCalls += 1;
          return {
            ok: true as const,
            config: {
              providerId: 'test',
              providerKind: 'openai' as const,
              model: 'test',
              connection: { method: 'cli' as const, authenticated: true },
            },
            client: {
              async generateStructured<T>() { return {} as T; },
              async generateText() { textCalls += 1; return 'ok'; },
              async *streamText() {
                streamCalls += 1;
                yield { type: 'completed' as const, text: 'ok' };
              },
            },
          };
        },
      },
      },
    });
    const session = composition.openRuntimeRouteSession.open();
    const foreign = Object.freeze({}) as typeof session;
    const adapters = composition.runtimeModelAdapters;

    const missing = adapters.createWorkflowAIClient({ providers: [], credentials: [] });
    expect(missing).toMatchObject({ ok: false, reason: 'runtime_execution_compatibility_unavailable' });
    expect(adapters.createWorkflowAIClient({
      providers: [],
      credentials: [],
      runtimeRouteSession: foreign,
    })).toMatchObject({ ok: false, reason: 'runtime_execution_compatibility_unavailable' });
    expect(factoryCalls).toBe(0);

    const created = adapters.createWorkflowAIClient({
      providers: [],
      credentials: [],
      runtimeRouteSession: session,
    });
    expect(created.ok).toBe(true);
    expect(factoryCalls).toBe(1);
    if (!created.ok) throw new Error('expected guarded client');

    await expect(created.client.generateText({ messages: [] })).resolves.toBe('ok');
    expect(textCalls).toBe(1);
    const stream = created.client.streamText?.({ messages: [] });
    expect(stream).toBeDefined();
    expect(streamCalls).toBe(0);
    await stream?.[Symbol.asyncIterator]().next();
    expect(streamCalls).toBe(1);

    composition.closeRuntimeRouteSession.close(session);
    await expect(created.client.generateText({ messages: [] })).rejects.toBeInstanceOf(
      RuntimeExecutionCompatibilityError,
    );
    expect(textCalls).toBe(1);
  });

  it('does not construct an injected driver until the same session has full binding', () => {
    let builderCalls = 0;
    let fakeStreamCalls = 0;
    let fakeRunCalls = 0;
    const fakeDriver = {
      surface: 'local_cli' as const,
      capabilities: {
        nativeHandoff: false,
        nativeMcp: false,
        nativeGuardrails: false,
        dynamicWorkflow: false,
        structuredOutput: false,
        streaming: false,
      },
      async *stream() {
        fakeStreamCalls += 1;
        yield { type: 'text_delta' as const, text: 'fake' };
      },
      async run() {
        fakeRunCalls += 1;
        return {
          runId: 'fake',
          surface: 'local_cli' as const,
          output: { kind: 'text' as const, content: '' },
          events: [],
        };
      },
    };
    const composition = runtimeExecutionPreparationUseCases({
      runtimeModelAdapterCollaborators: {
        agentRuntimeDriverFactoryDependencies: {
          modelResolver: {
            resolve: () => ({
              ok: true as const,
              config: {
                providerId: 'test',
                providerKind: 'openai' as const,
                model: 'test',
                connection: { method: 'cli' as const, authenticated: true },
              },
            }),
          },
          executionSelector: {
            select: () => ({
              surface: 'local_cli' as const,
              modelProviderId: 'test',
              model: 'test',
              fallbackSurfaces: [],
              reason: 'test',
            }),
          },
          driverBuilder: {
            build: () => {
              builderCalls += 1;
              return { ok: true as const, driver: fakeDriver };
            },
          },
        },
      },
    });
    const session = composition.openRuntimeRouteSession.open();
    const foreign = Object.freeze({}) as typeof session;
    const request = {
      providers: [],
      credentials: [],
    };

    expect(composition.runtimeModelAdapters.createAgentRuntimeDriver(request)).toMatchObject({ ok: false });
    expect(composition.runtimeModelAdapters.createAgentRuntimeDriver({
      ...request,
      runtimeRouteSession: foreign,
    })).toMatchObject({ ok: false });
    expect(composition.runtimeModelAdapters.createAgentRuntimeDriver({
      ...request,
      runtimeRouteSession: session,
    })).toMatchObject({ ok: false });
    expect(builderCalls).toBe(0);

    composition.prepareRuntimeExecution.conduct({
      id: 'full-bind',
      requestRefId: 'request-full-bind',
      runId: 'run-full-bind',
      manifestId: 'manifest-full-bind',
      route: 'model_response',
      content: 'bind full session',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'primary',
      agentSource: 'dynamic-fallback',
      toolPolicy: {},
      runtimeRouteSession: session,
    });
    const created = composition.runtimeModelAdapters.createAgentRuntimeDriver({
      ...request,
      runtimeRouteSession: session,
    });
    expect(created).toMatchObject({ ok: true });
    expect(builderCalls).toBe(1);
    if (!created.ok) throw new Error('expected admitted fake driver');

    composition.closeRuntimeRouteSession.close(session);
    expect(composition.runtimeModelAdapters.createAgentRuntimeDriver({
      ...request,
      runtimeRouteSession: session,
    })).toMatchObject({ ok: false });
    expect(builderCalls).toBe(1);
    const stream = created.driver.stream({ runtimeRouteSession: session } as never);
    return Promise.all([
      expect(stream[Symbol.asyncIterator]().next()).rejects.toBeInstanceOf(RuntimeExecutionCompatibilityError),
      expect(created.driver.run({ runtimeRouteSession: session } as never)).rejects.toBeInstanceOf(
        RuntimeExecutionCompatibilityError,
      ),
    ]).then(() => {
      expect(fakeStreamCalls).toBe(0);
      expect(fakeRunCalls).toBe(0);
    });
  });

  it('keeps compatibility views and edge taxonomy out of public entries', () => {
    const runtimeOrchestration = readFileSync(
      new URL('../runtime-orchestration.ts', import.meta.url),
      'utf8',
    );
    const inbound = readFileSync(new URL('../inbound.ts', import.meta.url), 'utf8');
    const driverContract = readFileSync(
      new URL('../application/ports/outbound/agent-runtime-driver.ts', import.meta.url),
      'utf8',
    );
    const preparationContract = readFileSync(
      new URL('../application/ports/inbound/prepare-runtime-execution.ts', import.meta.url),
      'utf8',
    );
    const modelAdapters = readFileSync(
      new URL('../composition/runtime-model-adapters.ts', import.meta.url),
      'utf8',
    );

    for (const privateName of [
      'RuntimeExecutionCompatibility',
      'RuntimeRouteCompatibility',
      'RuntimeFullExecutionCompatibility',
      'RuntimeRouteModelEdge',
      'RuntimeFullExecutionEdge',
      'OpenRuntimeRouteSessionResult',
    ]) {
      expect(runtimeOrchestration).not.toContain(privateName);
      expect(inbound).not.toContain(privateName);
      expect(driverContract).not.toContain(privateName);
      expect(preparationContract).not.toContain(privateName);
    }
    expect(inbound).toContain('RuntimeRouteSession');
    const publicOptions = modelAdapters.slice(
      modelAdapters.indexOf('export interface RuntimeModelAdapterCollaborators'),
      modelAdapters.indexOf('interface RuntimeModelAdaptersCompositionOptions'),
    );
    expect(publicOptions).not.toContain('compatibilityPreflight');
  });
});
