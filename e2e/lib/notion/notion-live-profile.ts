import { createHash } from 'node:crypto';
import { mkdir, open, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const NOTION_LIVE_PROFILE_ENV = {
  optIn: 'COLLAB_E2E_LIVE_NOTION',
  token: 'COLLAB_E2E_NOTION_TOKEN',
  parentId: 'COLLAB_E2E_NOTION_DISPOSABLE_PARENT_ID',
  confirmedParentId: 'COLLAB_E2E_NOTION_CONFIRM_PARENT_ID',
  runId: 'COLLAB_E2E_NOTION_RUN_ID',
} as const;

const NOTION_ID = /^(?:[A-Fa-f0-9]{32}|[A-Fa-f0-9]{8}(?:-[A-Fa-f0-9]{4}){3}-[A-Fa-f0-9]{12})$/;
const RUN_ID = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/;
const TOKEN = /^\S{20,2048}$/;

export type NotionLiveProfileGateCode =
  | 'opt-in-required'
  | 'token-required'
  | 'parent-required'
  | 'confirmation-required'
  | 'parent-confirmation-mismatch'
  | 'run-id-required'
  | 'parent-lock-unavailable';

export class NotionLiveProfileGateError extends Error {
  readonly name = 'NotionLiveProfileGateError';

  constructor(readonly code: NotionLiveProfileGateCode) {
    super(`Notion live profile rejected: ${code}`);
  }
}

export interface ConfirmedNotionLiveProfile {
  readonly token: string;
  readonly parentId: string;
  readonly runId: string;
}

export interface NotionLiveScenarioIdentity {
  readonly operationId: string;
  readonly credentialHandleId: string;
  readonly teamId: string;
  readonly ownerUserId: string;
  readonly invitedUserId: string;
  readonly projectId: string;
  readonly invitationId: string;
  readonly redemptionId: string;
  readonly workAreaIds: readonly ['engineering', 'review'];
}

export function notionLiveProfileEnabled(environment: NodeJS.ProcessEnv): boolean {
  return environment[NOTION_LIVE_PROFILE_ENV.optIn] === '1';
}

export function requireConfirmedNotionLiveProfile(
  environment: NodeJS.ProcessEnv,
): ConfirmedNotionLiveProfile {
  if (!notionLiveProfileEnabled(environment)) {
    throw new NotionLiveProfileGateError('opt-in-required');
  }

  const token = environment[NOTION_LIVE_PROFILE_ENV.token] ?? '';
  if (!TOKEN.test(token)) {
    throw new NotionLiveProfileGateError('token-required');
  }

  const parentId = environment[NOTION_LIVE_PROFILE_ENV.parentId] ?? '';
  if (!NOTION_ID.test(parentId)) {
    throw new NotionLiveProfileGateError('parent-required');
  }

  const confirmedParentId = environment[NOTION_LIVE_PROFILE_ENV.confirmedParentId] ?? '';
  if (!NOTION_ID.test(confirmedParentId)) {
    throw new NotionLiveProfileGateError('confirmation-required');
  }
  if (confirmedParentId !== parentId) {
    throw new NotionLiveProfileGateError('parent-confirmation-mismatch');
  }

  const runId = environment[NOTION_LIVE_PROFILE_ENV.runId] ?? '';
  if (!RUN_ID.test(runId) || runId.length < 3 || runId.length > 40) {
    throw new NotionLiveProfileGateError('run-id-required');
  }

  return { token, parentId: canonicalNotionId(parentId), runId };
}

/**
 * This is the only entry to live mutation. Every environment gate and the
 * cross-process parent lock are satisfied before `constructAndRun` is called.
 */
export async function withConfirmedNotionLiveProfile<T>(
  environment: NodeJS.ProcessEnv,
  constructAndRun: (profile: ConfirmedNotionLiveProfile) => Promise<T>,
  options: { readonly lockDirectory?: string } = {},
): Promise<T> {
  const profile = requireConfirmedNotionLiveProfile(environment);
  const lockDirectory = options.lockDirectory ?? tmpdir();
  await mkdir(lockDirectory, { recursive: true });
  const parentDigest = createHash('sha256').update(profile.parentId).digest('hex');
  const lockPath = join(lockDirectory, `collab-notion-live-${parentDigest}.lock`);

  let lock: Awaited<ReturnType<typeof open>>;
  try {
    lock = await open(lockPath, 'wx', 0o600);
  } catch {
    throw new NotionLiveProfileGateError('parent-lock-unavailable');
  }

  try {
    await lock.writeFile(profile.runId, { encoding: 'utf8' });
    return await constructAndRun(profile);
  } finally {
    await lock.close();
    await unlink(lockPath).catch(() => undefined);
  }
}

export function createNotionLiveScenarioIdentity(runId: string): NotionLiveScenarioIdentity {
  if (!RUN_ID.test(runId) || runId.length < 3 || runId.length > 40) {
    throw new NotionLiveProfileGateError('run-id-required');
  }
  return {
    operationId: `phase8-${runId}`,
    credentialHandleId: `notion-live-${runId}`,
    teamId: `team-${runId}`,
    ownerUserId: `owner-${runId}`,
    invitedUserId: `invitee-${runId}`,
    projectId: `project-${runId}`,
    invitationId: `invite-${runId}`,
    redemptionId: `redeem-${runId}`,
    workAreaIds: ['engineering', 'review'],
  };
}

export function assertNotionLiveEvidenceIsRedacted(
  value: unknown,
  profile: ConfirmedNotionLiveProfile,
): void {
  const released = JSON.stringify(value);
  if (
    released.includes(profile.token) ||
    released.includes(profile.parentId) ||
    /https?:\/\//i.test(released) ||
    /request[_-]?id|provider.{0,12}(body|response)/i.test(released)
  ) {
    throw new Error('Notion live evidence violated the redaction boundary');
  }
}

function canonicalNotionId(value: string): string {
  const compact = value.replaceAll('-', '').toLowerCase();
  return [
    compact.slice(0, 8),
    compact.slice(8, 12),
    compact.slice(12, 16),
    compact.slice(16, 20),
    compact.slice(20),
  ].join('-');
}
