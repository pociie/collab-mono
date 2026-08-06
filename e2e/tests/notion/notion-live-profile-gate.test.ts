import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  assertNotionLiveEvidenceIsRedacted,
  createNotionLiveScenarioIdentity,
  NOTION_LIVE_PROFILE_ENV,
  NotionLiveProfileGateError,
  notionLiveProfileEnabled,
  requireConfirmedNotionLiveProfile,
  withConfirmedNotionLiveProfile,
} from '../../lib/notion/notion-live-profile.js';

const PARENT = '11111111-2222-3333-4444-555555555555';
const TOKEN = 'notion-live-token-never-released';
const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map(directory => rm(directory, { recursive: true, force: true })),
  );
});

describe('Phase 8 Notion live profile gate', () => {
  it('[P0] skips by default and ignores every generic live opt-in', async () => {
    const construct = vi.fn();
    const environment = { COLLAB_E2E_LIVE: '1' };

    expect(notionLiveProfileEnabled(environment)).toBe(false);
    await expect(withConfirmedNotionLiveProfile(environment, construct)).rejects.toMatchObject({
      code: 'opt-in-required',
    });
    expect(construct).not.toHaveBeenCalled();
  });

  it.each([
    ['token-required', { [NOTION_LIVE_PROFILE_ENV.token]: '' }],
    ['parent-required', { [NOTION_LIVE_PROFILE_ENV.parentId]: 'not-a-notion-id' }],
    ['confirmation-required', { [NOTION_LIVE_PROFILE_ENV.confirmedParentId]: '' }],
    [
      'parent-confirmation-mismatch',
      { [NOTION_LIVE_PROFILE_ENV.confirmedParentId]: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' },
    ],
    ['run-id-required', { [NOTION_LIVE_PROFILE_ENV.runId]: '../unbounded' }],
  ] as const)(
    '[P0] rejects %s before constructing a mutating provisioner',
    async (code, overrides) => {
      const construct = vi.fn();
      const environment = validEnvironment(overrides);

      await expect(withConfirmedNotionLiveProfile(environment, construct)).rejects.toMatchObject({
        code,
      });
      expect(construct).not.toHaveBeenCalled();
    },
  );

  it('[P0] requires exact separate parent confirmation and a bounded caller run ID', () => {
    const profile = requireConfirmedNotionLiveProfile(validEnvironment());
    const identity = createNotionLiveScenarioIdentity(profile.runId);

    expect(profile.parentId).toBe(PARENT);
    expect(identity).toEqual({
      operationId: 'phase8-live-run-7',
      credentialHandleId: 'notion-live-live-run-7',
      teamId: 'team-live-run-7',
      ownerUserId: 'owner-live-run-7',
      invitedUserId: 'invitee-live-run-7',
      projectId: 'project-live-run-7',
      invitationId: 'invite-live-run-7',
      redemptionId: 'redeem-live-run-7',
      workAreaIds: ['engineering', 'review'],
    });
  });

  it('[P0] holds an exclusive hashed parent lock before construction and removes it afterward', async () => {
    const lockDirectory = await createTemporaryDirectory();
    let observedLockCount = 0;

    const result = await withConfirmedNotionLiveProfile(
      validEnvironment(),
      async profile => {
        observedLockCount = (await readdir(lockDirectory)).length;
        return { runId: profile.runId };
      },
      { lockDirectory },
    );

    expect(result).toEqual({ runId: 'live-run-7' });
    expect(observedLockCount).toBe(1);
    expect(await readdir(lockDirectory)).toEqual([]);
  });

  it('[P0] gives compact, hyphenated, and case-varied spellings one parent lock identity', async () => {
    const lockDirectory = await createTemporaryDirectory();
    const compactUppercase = PARENT.replaceAll('-', '').toUpperCase();
    const competingConstruct = vi.fn();

    await withConfirmedNotionLiveProfile(
      validEnvironment({
        [NOTION_LIVE_PROFILE_ENV.parentId]: compactUppercase,
        [NOTION_LIVE_PROFILE_ENV.confirmedParentId]: compactUppercase,
      }),
      async profile => {
        expect(profile.parentId).toBe(PARENT);
        await expect(
          withConfirmedNotionLiveProfile(validEnvironment(), competingConstruct, { lockDirectory }),
        ).rejects.toMatchObject({ code: 'parent-lock-unavailable' });
      },
      { lockDirectory },
    );

    expect(competingConstruct).not.toHaveBeenCalled();
    expect(await readdir(lockDirectory)).toEqual([]);
  });

  it('[P0] reports only bounded gate/redaction errors', () => {
    const profile = requireConfirmedNotionLiveProfile(validEnvironment());

    expect(() => assertNotionLiveEvidenceIsRedacted({ receipt: 'safe' }, profile)).not.toThrow();
    expect(() =>
      assertNotionLiveEvidenceIsRedacted({ receipt: TOKEN, parent: PARENT }, profile),
    ).toThrow('Notion live evidence violated the redaction boundary');

    const error = new NotionLiveProfileGateError('parent-confirmation-mismatch');
    expect(
      JSON.stringify({ name: error.name, code: error.code, message: error.message }),
    ).not.toMatch(/notion-live-token-never-released|11111111-2222/i);
  });
});

function validEnvironment(overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return {
    [NOTION_LIVE_PROFILE_ENV.optIn]: '1',
    [NOTION_LIVE_PROFILE_ENV.token]: TOKEN,
    [NOTION_LIVE_PROFILE_ENV.parentId]: PARENT,
    [NOTION_LIVE_PROFILE_ENV.confirmedParentId]: PARENT,
    [NOTION_LIVE_PROFILE_ENV.runId]: 'live-run-7',
    ...overrides,
  };
}

async function createTemporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'collab-notion-live-gate-'));
  temporaryDirectories.push(directory);
  return directory;
}
