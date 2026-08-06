import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DesignConversationIdempotencyConflictError,
  DesignConversationRevisionConflictError,
  appendDesignConversationTurn,
  beginDesignConversationTurn,
  finalizeDesignConversationTurn,
  linkDesignConversationVariantSet,
  readDesignConversationArtifact,
  recoverInterruptedDesignConversationTurn,
} from './design-conversation-store.js';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('design conversation store', () => {
  it('user-recovers an interrupted queued turn exactly once before retry', async () => {
    const context = await testContext();
    await beginDesignConversationTurn(context, beginInput());
    const recoveryInput = {
      expectedRevision: 1,
      expectedTurnRevision: 1,
      idempotencyKey: 'recover-turn-a',
      threadId: 'thread-a',
      turnId: 'turn-a',
      recovery: 'retry' as const,
      recoveredAt: '2026-07-27T00:01:00.000Z',
    };

    const recovered = await recoverInterruptedDesignConversationTurn(context, recoveryInput);
    const replay = await recoverInterruptedDesignConversationTurn(context, recoveryInput);

    expect(recovered).toMatchObject({
      status: 'committed',
      revision: 2,
      turn: {
        revision: 2,
        assistantState: 'cancelled',
        assistantMessage: {
          id: 'message-assistant-a',
          content: expect.stringContaining('새 turn으로 다시 시도'),
        },
      },
    });
    expect(replay).toMatchObject({
      status: 'replayed',
      revision: 2,
      turn: { assistantState: 'cancelled' },
    });
    await expect(
      recoverInterruptedDesignConversationTurn(context, {
        ...recoveryInput,
        expectedRevision: 2,
        idempotencyKey: 'recover-turn-a-again',
      }),
    ).rejects.toThrow('already terminal');
  });

  it('reserves a turn before dispatch and finalizes it exactly once', async () => {
    const context = await testContext();
    const begin = beginInput();
    const reserved = await beginDesignConversationTurn(context, begin);
    const replayedReservation = await beginDesignConversationTurn(context, begin);
    const finalized = await finalizeDesignConversationTurn(context, {
      expectedRevision: 1,
      expectedTurnRevision: 1,
      idempotencyKey: 'finalize-turn-a',
      threadId: 'thread-a',
      turnId: 'turn-a',
      assistantMessage: {
        id: 'message-assistant-a',
        content: '완료된 응답',
        createdAt: '2026-07-27T00:00:01.000Z',
      },
      assistantState: 'completed',
      completedAt: '2026-07-27T00:00:01.000Z',
    });

    expect(reserved).toMatchObject({
      status: 'committed',
      revision: 1,
      turn: { assistantState: 'queued' },
    });
    expect(reserved.turn).not.toHaveProperty('completedAt');
    expect(replayedReservation).toMatchObject({ status: 'replayed', revision: 1 });
    expect(finalized).toMatchObject({
      status: 'committed',
      revision: 2,
      turn: { assistantState: 'completed', completedAt: '2026-07-27T00:00:01.000Z' },
    });

    await expect(
      finalizeDesignConversationTurn(context, {
        expectedRevision: 2,
        expectedTurnRevision: 1,
        idempotencyKey: 'late-failure',
        threadId: 'thread-a',
        turnId: 'turn-a',
        assistantMessage: {
          id: 'message-assistant-a',
          content: 'late failure',
          createdAt: '2026-07-27T00:00:02.000Z',
        },
        assistantState: 'failed',
        completedAt: '2026-07-27T00:00:02.000Z',
      }),
    ).rejects.toThrow('already terminal');
  });

  it('persists and replays a completed turn with its frozen target snapshot', async () => {
    const context = await testContext();
    const input = turnInput();
    const committed = await appendDesignConversationTurn(context, input);
    const replayed = await appendDesignConversationTurn(context, input);
    const artifact = await readDesignConversationArtifact(context);

    expect(committed).toMatchObject({
      status: 'committed',
      revision: 1,
      sourceApplyAllowed: false,
      turn: {
        id: 'turn-a',
        assistantState: 'completed',
        targetSnapshot: { nodeId: 'runtime-static-correlation' },
        variantSetRefs: [],
      },
    });
    expect(replayed).toMatchObject({ status: 'replayed', revision: 1 });
    expect(artifact.threads).toHaveLength(1);
    expect(artifact.threads[0]?.turns).toHaveLength(1);
  });

  it('rejects stale revisions and conflicting reuse of an idempotency key', async () => {
    const context = await testContext();
    await appendDesignConversationTurn(context, turnInput());

    await expect(
      appendDesignConversationTurn(context, {
        ...turnInput(),
        expectedRevision: 0,
        idempotencyKey: 'append-turn-b',
        turnId: 'turn-b',
      }),
    ).rejects.toBeInstanceOf(DesignConversationRevisionConflictError);

    await expect(
      appendDesignConversationTurn(context, {
        ...turnInput(),
        assistantMessage: {
          ...turnInput().assistantMessage,
          content: 'different answer',
        },
      }),
    ).rejects.toBeInstanceOf(DesignConversationIdempotencyConflictError);
  });

  it('links an immutable concept-set causal reference and rejects missing turns', async () => {
    const context = await testContext();
    await appendDesignConversationTurn(context, turnInput());
    const linkInput = {
      expectedRevision: 1,
      idempotencyKey: 'link-concept-a',
      threadId: 'thread-a',
      turnId: 'turn-a',
      conceptSetId: 'concept-set-a',
      conceptSetArtifactRevision: 3,
      planFingerprint: 'plan-a',
      requestId: 'request-a',
    };
    const linked = await linkDesignConversationVariantSet(context, linkInput);
    const replayed = await linkDesignConversationVariantSet(context, linkInput);

    expect(linked).toMatchObject({
      status: 'committed',
      revision: 2,
      turn: {
        variantSetRefs: [
          {
            conceptSetId: 'concept-set-a',
            conceptSetArtifactRevision: 3,
            planFingerprint: 'plan-a',
            requestId: 'request-a',
          },
        ],
      },
    });
    expect(replayed).toMatchObject({ status: 'replayed', revision: 2 });

    await expect(
      linkDesignConversationVariantSet(context, {
        ...linkInput,
        expectedRevision: 2,
        idempotencyKey: 'missing-turn-link',
        turnId: 'missing',
      }),
    ).rejects.toThrow('turn not found');
  });

  it('persists terminal failure state without treating it as a successful reply', async () => {
    const context = await testContext();
    const result = await appendDesignConversationTurn(context, {
      ...turnInput(),
      assistantState: 'unavailable',
      assistantMessage: {
        ...turnInput().assistantMessage,
        content: 'chat-gateway-unavailable',
      },
    });

    expect(result.turn).toMatchObject({
      assistantState: 'unavailable',
      assistantMessage: { content: 'chat-gateway-unavailable' },
    });
    expect(result.sourceApplyAllowed).toBe(false);
  });
});

async function testContext() {
  const workspaceRoot = await mkdtemp(join(tmpdir(), 'design-conversation-'));
  roots.push(workspaceRoot);
  return {
    workspaceRoot,
    runId: 'conversation-run',
    appId: 'agent-runtime-observer',
  };
}

function turnInput() {
  return {
    expectedRevision: 0,
    idempotencyKey: 'append-turn-a',
    threadId: 'thread-a',
    turnId: 'turn-a',
    userMessage: {
      id: 'message-user-a',
      content: '그래프를 더 읽기 쉽게 바꿔줘',
      createdAt: '2026-07-27T00:00:00.000Z',
    },
    assistantMessage: {
      id: 'message-assistant-a',
      content: '데이터 보존 조건을 먼저 확인하겠습니다.',
      createdAt: '2026-07-27T00:00:01.000Z',
    },
    assistantState: 'completed' as const,
    targetSnapshot: {
      appId: 'agent-runtime-observer',
      nodeId: 'runtime-static-correlation',
      selector: "[data-component='runtime-static-correlation']",
      targetId: 'runtime-static-correlation/root',
      targetKind: 'root',
      label: 'Runtime + Static Correlation',
      propertyIds: ['correlation-chart-grid-opacity'],
    },
    createdAt: '2026-07-27T00:00:00.000Z',
    completedAt: '2026-07-27T00:00:01.000Z',
  };
}

function beginInput() {
  const terminal = turnInput();
  return {
    expectedRevision: terminal.expectedRevision,
    idempotencyKey: 'begin-turn-a',
    threadId: terminal.threadId,
    turnId: terminal.turnId,
    userMessage: terminal.userMessage,
    assistantMessageId: terminal.assistantMessage.id,
    targetSnapshot: terminal.targetSnapshot,
    createdAt: terminal.createdAt,
  };
}
