import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AgentRuntimeDriverExecutionInput } from '../application/ports/outbound/runtime/agent-runtime-driver.js';
import {
  createChatGatewayRuntimeExecutionPreparationUseCases,
} from './runtime-collaboration.providers.js';

const modelRequest = {
  providers: [],
  credentials: [],
};

async function streamEvents(input: AsyncIterable<unknown>): Promise<unknown[]> {
  const events: unknown[] = [];
  for await (const event of input) events.push(event);
  return events;
}

function bindFullExecution(
  composition: ReturnType<typeof createChatGatewayRuntimeExecutionPreparationUseCases>,
  runtimeRouteSession: Parameters<typeof composition.closeRuntimeRouteSession.close>[0],
): void {
  composition.prepareRuntimeExecution.conduct({
    id: 'runtime-preparation',
    requestRefId: 'request-1',
    runId: 'run-1',
    manifestId: 'manifest-1',
    route: 'model_response',
    content: 'test runtime',
    workAreaIds: [],
    boundFlowIds: [],
    primaryFlowId: 'flow-1',
    agentSource: 'dynamic-fallback',
    toolPolicy: {},
    runtimeRouteSession,
  });
}

function driverInput(runtimeRouteSession: Parameters<typeof bindFullExecution>[1]): AgentRuntimeDriverExecutionInput {
  return {
    runtimeRouteSession,
    instruction: 'test runtime',
    selection: {
      surface: 'local_cli',
      modelProviderId: 'test-runtime',
      model: 'test-runtime-model',
      fallbackSurfaces: [],
      reason: 'test',
    },
  } as AgentRuntimeDriverExecutionInput;
}

describe('Chat Gateway test-runtime collaborators', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('invokes deterministic fakes only after route/full admission and rejects invalid or disposed carriers first', async () => {
    vi.stubEnv('CHAT_GATEWAY_TEST_RUNTIME', '1');
    vi.stubEnv('NODE_ENV', 'test');
    const composition = createChatGatewayRuntimeExecutionPreparationUseCases();
    const routeSession = composition.openRuntimeRouteSession.open();
    const copied = Object.freeze({}) as typeof routeSession;

    expect(composition.runtimeModelAdapters.createWorkflowAIClient(modelRequest)).toMatchObject({ ok: false });
    expect(composition.runtimeModelAdapters.createWorkflowAIClient({
      ...modelRequest,
      runtimeRouteSession: copied,
    })).toMatchObject({ ok: false });

    const routeClientCreation = composition.runtimeModelAdapters.createWorkflowAIClient({
      ...modelRequest,
      runtimeRouteSession: routeSession,
    });
    expect(routeClientCreation).toMatchObject({ ok: true });
    const routeClient = routeClientCreation.ok ? routeClientCreation.client : undefined;
    expect(await routeClient?.generateText({ messages: [{ role: 'user', content: 'hello' }] })).toContain('작업 상태 보고');
    expect(await streamEvents(routeClient!.streamText!({ messages: [{ role: 'user', content: 'hello' }] }))).not.toHaveLength(0);

    bindFullExecution(composition, routeSession);
    const driverCreation = composition.runtimeModelAdapters.createAgentRuntimeDriver({
      ...modelRequest,
      runtimeRouteSession: routeSession,
    });
    expect(driverCreation).toMatchObject({ ok: true });
    const driver = driverCreation.ok ? driverCreation.driver : undefined;
    expect(await streamEvents(driver!.stream(driverInput(routeSession)))).not.toHaveLength(0);
    await expect(driver!.run(driverInput(routeSession))).resolves.toMatchObject({
      surface: 'local_cli',
    });

    composition.closeRuntimeRouteSession.close(routeSession);
    await expect(routeClient!.generateText({ messages: [{ role: 'user', content: 'closed' }] })).rejects.toThrow();
    await expect(streamEvents(routeClient!.streamText!({ messages: [{ role: 'user', content: 'closed' }] }))).rejects.toThrow();
    await expect(streamEvents(driver!.stream(driverInput(routeSession)))).rejects.toThrow();
    await expect(driver!.run(driverInput(routeSession))).rejects.toThrow();
  });

  it('rejects test-runtime enablement in production before composition is built', () => {
    vi.stubEnv('CHAT_GATEWAY_TEST_RUNTIME', '1');
    vi.stubEnv('NODE_ENV', 'production');

    expect(() => createChatGatewayRuntimeExecutionPreparationUseCases()).toThrow(
      'CHAT_GATEWAY_TEST_RUNTIME=1 is not allowed when NODE_ENV=production.',
    );
  });
});
