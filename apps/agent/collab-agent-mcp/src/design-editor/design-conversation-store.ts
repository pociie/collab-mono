import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { resolveDesignEditorRunArtifact } from './app-adapter.js';
import {
  DESIGN_CONVERSATION_ARTIFACT_VERSION,
  DESIGN_CONVERSATION_THREAD_VERSION,
  DESIGN_CONVERSATION_TURN_VERSION,
  type BeginDesignConversationTurnInput,
  type CommitDesignConversationTurnInput,
  type DesignConversationArtifact,
  type DesignConversationCommandResult,
  type DesignConversationThread,
  type DesignConversationTurn,
  type FinalizeDesignConversationTurnInput,
  type LinkDesignConversationVariantSetInput,
  type RecoverDesignConversationTurnInput,
} from './design-conversation-contracts.js';

export const DESIGN_CONVERSATION_ARTIFACT = 'design-conversations.json';

const LOCK_RETRY_MS = 20;
const DEFAULT_LOCK_TIMEOUT_MS = 2_000;
const DEFAULT_STALE_LOCK_MS = 30_000;

export class DesignConversationRevisionConflictError extends Error {
  constructor(
    readonly expectedRevision: number,
    readonly currentRevision: number,
  ) {
    super(
      `design conversation revision conflict: expected ${expectedRevision}, current ${currentRevision}`,
    );
    this.name = 'DesignConversationRevisionConflictError';
  }
}

export class DesignConversationIdempotencyConflictError extends Error {
  constructor(readonly idempotencyKey: string) {
    super(`design conversation idempotency conflict: ${idempotencyKey}`);
    this.name = 'DesignConversationIdempotencyConflictError';
  }
}

export function emptyDesignConversationArtifact(input: {
  appId: string;
  runId: string;
  now?: string;
}): DesignConversationArtifact {
  return {
    schemaVersion: DESIGN_CONVERSATION_ARTIFACT_VERSION,
    appId: input.appId,
    runId: input.runId,
    revision: 0,
    generatedAt: input.now ?? new Date().toISOString(),
    threads: [],
    idempotencyRecords: [],
    sourceApplyAllowed: false,
    notes: [
      'Conversation turns are additive design context artifacts.',
      'A conversation or linked variant set does not approve preview or source changes.',
    ],
  };
}

export async function readDesignConversationArtifact(input: {
  workspaceRoot: string;
  runId: string;
  appId: string;
}): Promise<DesignConversationArtifact> {
  const path = artifactPath(input);
  try {
    const artifact = JSON.parse(await readFile(path, 'utf8')) as DesignConversationArtifact;
    assertArtifact(artifact, input);
    return artifact;
  } catch (error) {
    if (isMissingFile(error)) return emptyDesignConversationArtifact(input);
    throw error;
  }
}

export async function appendDesignConversationTurn(
  context: { workspaceRoot: string; runId: string; appId: string },
  input: CommitDesignConversationTurnInput,
): Promise<DesignConversationCommandResult> {
  assertCommandIdentity(input);
  const path = artifactPath(context);
  await mkdir(dirname(path), { recursive: true });
  return withArtifactLock(path, async () => {
    const current = await readDesignConversationArtifact(context);
    const fingerprint = fingerprintConversationCommand({
      command: 'append-turn',
      ...input,
      notes: undefined,
    });
    const replay = replayRecord(current, input.idempotencyKey, fingerprint);
    if (replay) return replayResult(current, replay.threadId, replay.turnId);
    assertExpectedRevision(input.expectedRevision, current.revision);
    if (findTurn(current, input.threadId, input.turnId)) {
      throw new Error(`design conversation turn already exists: ${input.threadId}/${input.turnId}`);
    }
    const turn: DesignConversationTurn = {
      schemaVersion: DESIGN_CONVERSATION_TURN_VERSION,
      id: input.turnId,
      threadId: input.threadId,
      revision: 1,
      userMessage: {
        ...input.userMessage,
        role: 'user',
        content: input.userMessage.content.trim(),
      },
      assistantMessage: {
        ...input.assistantMessage,
        role: 'assistant',
      },
      assistantState: input.assistantState,
      targetSnapshot: input.targetSnapshot ?? null,
      variantSetRefs: [],
      createdAt: input.createdAt,
      completedAt: input.completedAt,
    };
    assertTurn(turn);
    const timestamp = input.completedAt;
    const existingThread = current.threads.find(thread => thread.id === input.threadId);
    const thread: DesignConversationThread = existingThread
      ? { ...existingThread, turns: [...existingThread.turns, turn], updatedAt: timestamp }
      : {
          schemaVersion: DESIGN_CONVERSATION_THREAD_VERSION,
          id: input.threadId,
          turns: [turn],
          createdAt: input.createdAt,
          updatedAt: timestamp,
        };
    const next = nextArtifact(current, {
      timestamp,
      threads: existingThread
        ? current.threads.map(candidate => (candidate.id === thread.id ? thread : candidate))
        : [...current.threads, thread],
      idempotencyRecord: {
        key: input.idempotencyKey,
        fingerprint,
        command: 'append-turn',
        threadId: input.threadId,
        turnId: input.turnId,
        createdAt: timestamp,
      },
      note: input.notes,
    });
    await atomicWriteJson(path, next);
    return commandResult('committed', next, thread, turn);
  });
}

export async function beginDesignConversationTurn(
  context: { workspaceRoot: string; runId: string; appId: string },
  input: BeginDesignConversationTurnInput,
): Promise<DesignConversationCommandResult> {
  assertCommandIdentity(input);
  if (!input.assistantMessageId.trim()) {
    throw new Error('conversation assistantMessageId must not be empty');
  }
  const path = artifactPath(context);
  await mkdir(dirname(path), { recursive: true });
  return withArtifactLock(path, async () => {
    const current = await readDesignConversationArtifact(context);
    const fingerprint = fingerprintConversationCommand({
      command: 'begin-turn',
      ...input,
      notes: undefined,
    });
    const replay = replayRecord(current, input.idempotencyKey, fingerprint);
    if (replay) return replayResult(current, replay.threadId, replay.turnId);
    assertExpectedRevision(input.expectedRevision, current.revision);
    if (findTurn(current, input.threadId, input.turnId)) {
      throw new Error(`design conversation turn already exists: ${input.threadId}/${input.turnId}`);
    }
    const turn: DesignConversationTurn = {
      schemaVersion: DESIGN_CONVERSATION_TURN_VERSION,
      id: input.turnId,
      threadId: input.threadId,
      revision: 1,
      userMessage: {
        ...input.userMessage,
        role: 'user',
        content: input.userMessage.content.trim(),
      },
      assistantMessage: {
        id: input.assistantMessageId,
        role: 'assistant',
        content: '',
        createdAt: input.createdAt,
      },
      assistantState: 'queued',
      targetSnapshot: input.targetSnapshot ?? null,
      variantSetRefs: [],
      createdAt: input.createdAt,
    };
    assertTurn(turn);
    const existingThread = current.threads.find(thread => thread.id === input.threadId);
    const thread: DesignConversationThread = existingThread
      ? {
          ...existingThread,
          turns: [...existingThread.turns, turn],
          updatedAt: input.createdAt,
        }
      : {
          schemaVersion: DESIGN_CONVERSATION_THREAD_VERSION,
          id: input.threadId,
          turns: [turn],
          createdAt: input.createdAt,
          updatedAt: input.createdAt,
        };
    const next = nextArtifact(current, {
      timestamp: input.createdAt,
      threads: existingThread
        ? current.threads.map(candidate => (candidate.id === thread.id ? thread : candidate))
        : [...current.threads, thread],
      idempotencyRecord: {
        key: input.idempotencyKey,
        fingerprint,
        command: 'begin-turn',
        threadId: input.threadId,
        turnId: input.turnId,
        createdAt: input.createdAt,
      },
      note: input.notes,
    });
    await atomicWriteJson(path, next);
    return commandResult('committed', next, thread, turn);
  });
}

export async function finalizeDesignConversationTurn(
  context: { workspaceRoot: string; runId: string; appId: string },
  input: FinalizeDesignConversationTurnInput,
): Promise<DesignConversationCommandResult> {
  assertCommandIdentity(input);
  const path = artifactPath(context);
  await mkdir(dirname(path), { recursive: true });
  return withArtifactLock(path, async () => {
    const current = await readDesignConversationArtifact(context);
    const fingerprint = fingerprintConversationCommand({
      command: 'finalize-turn',
      ...input,
      notes: undefined,
    });
    const replay = replayRecord(current, input.idempotencyKey, fingerprint);
    if (replay) return replayResult(current, replay.threadId, replay.turnId);
    assertExpectedRevision(input.expectedRevision, current.revision);
    const found = findTurn(current, input.threadId, input.turnId);
    if (!found) {
      throw new Error(`design conversation turn not found: ${input.threadId}/${input.turnId}`);
    }
    if (found.turn.assistantState !== 'queued') {
      throw new Error(
        `design conversation turn is already terminal: ${input.threadId}/${input.turnId}/${found.turn.assistantState}`,
      );
    }
    if (found.turn.revision !== input.expectedTurnRevision) {
      throw new Error(
        `design conversation turn revision conflict: expected ${input.expectedTurnRevision}, current ${found.turn.revision}`,
      );
    }
    if (found.turn.assistantMessage.id !== input.assistantMessage.id) {
      throw new Error(`design conversation assistant identity mismatch: ${input.turnId}`);
    }
    const turn: DesignConversationTurn = {
      ...found.turn,
      revision: found.turn.revision + 1,
      assistantMessage: {
        ...input.assistantMessage,
        role: 'assistant',
      },
      assistantState: input.assistantState,
      completedAt: input.completedAt,
    };
    assertTurn(turn);
    const thread: DesignConversationThread = {
      ...found.thread,
      turns: found.thread.turns.map(candidate => (candidate.id === turn.id ? turn : candidate)),
      updatedAt: input.completedAt,
    };
    const next = nextArtifact(current, {
      timestamp: input.completedAt,
      threads: current.threads.map(candidate => (candidate.id === thread.id ? thread : candidate)),
      idempotencyRecord: {
        key: input.idempotencyKey,
        fingerprint,
        command: 'finalize-turn',
        threadId: input.threadId,
        turnId: input.turnId,
        createdAt: input.completedAt,
      },
      note: input.notes,
    });
    await atomicWriteJson(path, next);
    return commandResult('committed', next, thread, turn);
  });
}

export async function recoverInterruptedDesignConversationTurn(
  context: { workspaceRoot: string; runId: string; appId: string },
  input: RecoverDesignConversationTurnInput,
): Promise<DesignConversationCommandResult> {
  const artifact = await readDesignConversationArtifact(context);
  const found = findTurn(artifact, input.threadId, input.turnId);
  if (!found) {
    throw new Error(`design conversation turn not found: ${input.threadId}/${input.turnId}`);
  }
  return finalizeDesignConversationTurn(context, {
    expectedRevision: input.expectedRevision,
    expectedTurnRevision: input.expectedTurnRevision,
    idempotencyKey: input.idempotencyKey,
    threadId: input.threadId,
    turnId: input.turnId,
    assistantMessage: {
      id: found.turn.assistantMessage.id,
      content:
        input.recovery === 'retry'
          ? '이전 응답이 중단되어 사용자가 새 turn으로 다시 시도했습니다.'
          : '중단된 응답을 사용자가 취소했습니다.',
      createdAt: input.recoveredAt,
    },
    assistantState: 'cancelled',
    completedAt: input.recoveredAt,
    notes:
      input.notes ??
      `Recovered interrupted queued conversation turn with disposition ${input.recovery}.`,
  });
}

export async function linkDesignConversationVariantSet(
  context: { workspaceRoot: string; runId: string; appId: string },
  input: LinkDesignConversationVariantSetInput,
): Promise<DesignConversationCommandResult> {
  assertCommandIdentity(input);
  if (
    !input.conceptSetId.trim() ||
    !input.planFingerprint.trim() ||
    !input.requestId.trim() ||
    !Number.isSafeInteger(input.conceptSetArtifactRevision) ||
    input.conceptSetArtifactRevision < 1
  ) {
    throw new Error('invalid design conversation variant-set reference');
  }
  const path = artifactPath(context);
  await mkdir(dirname(path), { recursive: true });
  return withArtifactLock(path, async () => {
    const current = await readDesignConversationArtifact(context);
    const fingerprint = fingerprintConversationCommand({
      command: 'link-variant-set',
      ...input,
      notes: undefined,
    });
    const replay = replayRecord(current, input.idempotencyKey, fingerprint);
    if (replay) return replayResult(current, replay.threadId, replay.turnId);
    assertExpectedRevision(input.expectedRevision, current.revision);
    const found = findTurn(current, input.threadId, input.turnId);
    if (!found) {
      throw new Error(`design conversation turn not found: ${input.threadId}/${input.turnId}`);
    }
    const timestamp = new Date().toISOString();
    const duplicate = found.turn.variantSetRefs.some(
      reference =>
        reference.conceptSetId === input.conceptSetId &&
        reference.conceptSetArtifactRevision === input.conceptSetArtifactRevision &&
        reference.planFingerprint === input.planFingerprint,
    );
    const turn: DesignConversationTurn = {
      ...found.turn,
      revision: found.turn.revision + 1,
      variantSetRefs: duplicate
        ? found.turn.variantSetRefs
        : [
            ...found.turn.variantSetRefs,
            {
              conceptSetId: input.conceptSetId,
              conceptSetArtifactRevision: input.conceptSetArtifactRevision,
              planFingerprint: input.planFingerprint,
              requestId: input.requestId,
              linkedAt: timestamp,
            },
          ],
    };
    const thread: DesignConversationThread = {
      ...found.thread,
      turns: found.thread.turns.map(candidate => (candidate.id === turn.id ? turn : candidate)),
      updatedAt: timestamp,
    };
    const next = nextArtifact(current, {
      timestamp,
      threads: current.threads.map(candidate => (candidate.id === thread.id ? thread : candidate)),
      idempotencyRecord: {
        key: input.idempotencyKey,
        fingerprint,
        command: 'link-variant-set',
        threadId: input.threadId,
        turnId: input.turnId,
        createdAt: timestamp,
      },
      note: input.notes,
    });
    await atomicWriteJson(path, next);
    return commandResult('committed', next, thread, turn);
  });
}

export function summarizeDesignConversations(artifact: DesignConversationArtifact) {
  return {
    revision: artifact.revision,
    threadCount: artifact.threads.length,
    turnCount: artifact.threads.reduce((total, thread) => total + thread.turns.length, 0),
    threads: artifact.threads,
    sourceApplyAllowed: false as const,
    notes: artifact.notes,
  };
}

export function fingerprintConversationCommand(value: unknown) {
  return createHash('sha256')
    .update(JSON.stringify(sortJson(value)))
    .digest('hex');
}

function replayRecord(artifact: DesignConversationArtifact, key: string, fingerprint: string) {
  const record = artifact.idempotencyRecords.find(candidate => candidate.key === key);
  if (record && record.fingerprint !== fingerprint) {
    throw new DesignConversationIdempotencyConflictError(key);
  }
  return record;
}

function replayResult(artifact: DesignConversationArtifact, threadId: string, turnId: string) {
  const found = findTurn(artifact, threadId, turnId);
  if (!found) throw new Error(`design conversation replay target missing: ${threadId}/${turnId}`);
  return commandResult('replayed', artifact, found.thread, found.turn);
}

function findTurn(artifact: DesignConversationArtifact, threadId: string, turnId: string) {
  const thread = artifact.threads.find(candidate => candidate.id === threadId);
  const turn = thread?.turns.find(candidate => candidate.id === turnId);
  return thread && turn ? { thread, turn } : undefined;
}

function assertExpectedRevision(expected: number | undefined, current: number) {
  if (expected !== undefined && expected !== current) {
    throw new DesignConversationRevisionConflictError(expected, current);
  }
}

function assertCommandIdentity(input: {
  idempotencyKey: string;
  threadId: string;
  turnId: string;
}) {
  if (!input.idempotencyKey.trim() || !input.threadId.trim() || !input.turnId.trim()) {
    throw new Error('conversation idempotencyKey, threadId, and turnId must not be empty');
  }
}

function nextArtifact(
  current: DesignConversationArtifact,
  input: {
    timestamp: string;
    threads: DesignConversationThread[];
    idempotencyRecord: DesignConversationArtifact['idempotencyRecords'][number];
    note?: string;
  },
): DesignConversationArtifact {
  return {
    ...current,
    revision: current.revision + 1,
    generatedAt: input.timestamp,
    threads: input.threads,
    idempotencyRecords: [...current.idempotencyRecords, input.idempotencyRecord],
    notes: input.note ? [...current.notes, input.note] : current.notes,
  };
}

function commandResult(
  status: 'committed' | 'replayed',
  artifact: DesignConversationArtifact,
  thread: DesignConversationThread,
  turn: DesignConversationTurn,
): DesignConversationCommandResult {
  return {
    status,
    revision: artifact.revision,
    thread,
    turn,
    sourceApplyAllowed: false,
  };
}

function assertArtifact(
  artifact: DesignConversationArtifact,
  expected: { appId: string; runId: string },
) {
  if (
    artifact.schemaVersion !== DESIGN_CONVERSATION_ARTIFACT_VERSION ||
    artifact.appId !== expected.appId ||
    artifact.runId !== expected.runId ||
    !Number.isSafeInteger(artifact.revision) ||
    artifact.revision < 0 ||
    artifact.sourceApplyAllowed !== false ||
    !Array.isArray(artifact.threads) ||
    !Array.isArray(artifact.idempotencyRecords)
  ) {
    throw new Error('invalid design conversation artifact');
  }
  for (const thread of artifact.threads) {
    if (
      thread.schemaVersion !== DESIGN_CONVERSATION_THREAD_VERSION ||
      !thread.id ||
      !Array.isArray(thread.turns)
    ) {
      throw new Error(`invalid design conversation thread: ${thread.id}`);
    }
    thread.turns.forEach(assertTurn);
  }
}

function assertTurn(turn: DesignConversationTurn) {
  if (
    turn.schemaVersion !== DESIGN_CONVERSATION_TURN_VERSION ||
    !turn.id ||
    !turn.threadId ||
    !Number.isSafeInteger(turn.revision) ||
    turn.revision < 1 ||
    !turn.userMessage.id ||
    turn.userMessage.role !== 'user' ||
    !turn.userMessage.content.trim() ||
    !turn.assistantMessage.id ||
    turn.assistantMessage.role !== 'assistant' ||
    !['queued', 'completed', 'failed', 'cancelled', 'unavailable'].includes(turn.assistantState) ||
    (turn.assistantState === 'queued' && turn.completedAt !== undefined) ||
    (turn.assistantState !== 'queued' && !turn.completedAt) ||
    !Array.isArray(turn.variantSetRefs)
  ) {
    throw new Error(`invalid design conversation turn: ${turn.id}`);
  }
}

function artifactPath(input: { workspaceRoot: string; runId: string }) {
  return resolveDesignEditorRunArtifact(
    input.workspaceRoot,
    input.runId,
    DESIGN_CONVERSATION_ARTIFACT,
  );
}

async function withArtifactLock<T>(path: string, action: () => Promise<T>): Promise<T> {
  const lockPath = `${path}.lock`;
  const deadline = Date.now() + DEFAULT_LOCK_TIMEOUT_MS;
  while (true) {
    try {
      const handle = await open(lockPath, 'wx');
      try {
        return await action();
      } finally {
        await handle.close();
        await unlink(lockPath).catch(() => undefined);
      }
    } catch (error) {
      if (!isAlreadyExists(error)) throw error;
      if (await isStaleLock(lockPath)) {
        await unlink(lockPath).catch(() => undefined);
        continue;
      }
      if (Date.now() >= deadline) throw new Error(`conversation lock timeout: ${lockPath}`);
      await new Promise(resolve => setTimeout(resolve, LOCK_RETRY_MS));
    }
  }
}

async function isStaleLock(path: string) {
  try {
    return Date.now() - (await stat(path)).mtimeMs > DEFAULT_STALE_LOCK_MS;
  } catch (error) {
    if (isMissingFile(error)) return false;
    throw error;
  }
}

async function atomicWriteJson(path: string, value: unknown) {
  const temporaryPath = `${path}.${process.pid}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
    });
    await rename(temporaryPath, path);
  } catch (error) {
    await unlink(temporaryPath).catch(() => undefined);
    throw error;
  }
}

function sortJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJson);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, sortJson(child)]),
  );
}

function isMissingFile(error: unknown) {
  return (error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT';
}

function isAlreadyExists(error: unknown) {
  return (error as NodeJS.ErrnoException | undefined)?.code === 'EEXIST';
}
