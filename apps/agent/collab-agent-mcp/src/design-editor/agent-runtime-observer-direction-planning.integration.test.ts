import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { Server as SocketIoServer } from 'socket.io';
import { afterEach, describe, expect, it } from 'vitest';
import type { RuntimeContext } from '../context/runtime-context.js';
import { agentRuntimeObserverDesignEditorAdapter } from './agent-runtime-observer-adapter.js';
import type { DesignIdeationBrief } from './design-concept-contracts.js';

const closeCallbacks: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(closeCallbacks.splice(0).map(close => close()));
});

describe('agent runtime observer structured direction planning integration', () => {
  it('streams a strict direction plan through the Chat Gateway Socket.IO protocol', async () => {
    const gateway = await serveDirectionPlannerGateway();
    const workspaceRoot = resolve(import.meta.dirname, '../../../../../');
    const result = await agentRuntimeObserverDesignEditorAdapter.planDesignDirections!(
      {
        workspaceRoot,
        runId: 'direction-integration',
        ctx: {
          env: {
            userId: 'design-editor',
            teamId: 'product',
            webApp: 'http://127.0.0.1',
            teamApi: 'http://127.0.0.1',
            workspaceApi: 'http://127.0.0.1',
            chatApi: gateway.baseUrl,
            workspaceRoots: [workspaceRoot],
          },
        } as unknown as RuntimeContext,
      },
      {
        brief: brief(),
        targetCount: 4,
      },
    );

    expect(result).toMatchObject({
      status: 'completed',
      providerId: 'chat-gateway:codex',
      modelId: 'runtime-default',
      promptProfileVersion: 'design-editor/direction-planner/v1',
    });
    if (result.status !== 'completed') throw new Error(result.reason);
    expect(result.directions).toHaveLength(2);
    expect(result.directions.reduce((sum, item) => sum + (item.candidateAllocation ?? 0), 0)).toBe(
      4,
    );
    expect(gateway.openedSessionCount).toBe(1);
    expect(gateway.receivedPrompt).toContain('design-editor/direction-planner/v1');
    expect(gateway.receivedPrompt).toContain('INPUT_AS_DATA');
  });
});

async function serveDirectionPlannerGateway() {
  const server = createServer();
  const socketServer = new SocketIoServer(server, { path: '/socket.io' });
  let openedSessionCount = 0;
  let receivedPrompt = '';
  socketServer.of('/chat').on('connection', socket => {
    socket.on('open_session', () => {
      openedSessionCount += 1;
    });
    socket.on('send_chat_prompt', payload => {
      receivedPrompt = String((payload as { content?: unknown }).content ?? '');
      const requestRef = (payload as { requestRef?: unknown }).requestRef;
      const content = JSON.stringify({
        directions: [
          direction('provider-distribution', 'core', 'scatter', 2),
          direction('provider-density', 'divergent', 'heatmap-matrix', 2),
        ],
      });
      const midpoint = Math.floor(content.length / 2);
      socket.emit('chat_reply_delta', {
        delta: content.slice(0, midpoint),
        requestRef,
      });
      socket.emit('chat_reply_delta', {
        delta: content.slice(midpoint),
        requestRef,
      });
      socket.emit('chat_reply', {
        content,
        requestRef,
        completedAt: Date.now(),
      });
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address() as AddressInfo;
  closeCallbacks.push(
    () =>
      new Promise<void>((resolve, reject) => {
        socketServer.close(() => {
          server.close(error => {
            if (error && (error as NodeJS.ErrnoException).code !== 'ERR_SERVER_NOT_RUNNING') {
              reject(error);
              return;
            }
            resolve();
          });
        });
      }),
  );
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    get openedSessionCount() {
      return openedSessionCount;
    },
    get receivedPrompt() {
      return receivedPrompt;
    },
  };
}

function brief(): DesignIdeationBrief {
  return {
    schemaVersion: 'design-editor/ideation-brief/v1',
    request: '현재 표시되는 그래프 모양을 변경해줘.',
    targetSnapshot: {
      nodeId: 'runtime-static-correlation',
      selector: "[data-component='runtime-static-correlation']",
      propertyIds: ['correlation-chart-grid-opacity'],
    },
    preserve: ['runtime data', 'labels'],
    change: ['graph grammar'],
    avoid: ['invented values'],
    usageContext: 'analysis workspace',
    requestedCount: 4,
  };
}

function direction(
  id: string,
  family: 'core' | 'divergent',
  grammar: string,
  candidateAllocation: number,
) {
  return {
    id,
    family,
    feasibility: 'executable',
    axes: ['visual-metaphor-chart-grammar'],
    userGoalHypothesis: `${grammar}을 통해 데이터 관계를 더 빠르게 파악하려는 요청입니다.`,
    hypothesis: `${grammar} 문법은 런타임 값을 유지하면서 관계 해석을 도울 수 있습니다.`,
    promptIntent: `${grammar} 표현을 사용하되 모든 축, 레이블, 데이터 값을 보존합니다.`,
    visualGrammarCandidates: [grammar],
    preservationContract: ['runtime data', 'labels'],
    risks: [`${grammar} 표현의 과밀 가능성`],
    candidateAllocation,
    whyThisDiffers: `${grammar}은 서로 다른 시각 부호화 채널을 우선합니다.`,
  };
}
