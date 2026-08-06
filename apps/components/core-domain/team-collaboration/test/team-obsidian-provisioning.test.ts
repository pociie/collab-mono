import { parse, stringify } from 'yaml';
import { describe, expect, it } from 'vitest';
import { ObsidianApiClient } from '../adapters/outbound/obsidian/obsidian-api-client.js';
import { TeamObsidianAdapter } from '../adapters/outbound/obsidian/team-obsidian.adapter.js';
import {
  ObsidianVaultTransport,
  ObsidianVaultTransportError,
} from '../adapters/outbound/obsidian/obsidian-vault-transport.js';
import {
  COLLAB_TEAM_CANONICAL_FILES,
  COLLAB_TEAM_SCHEMA_VERSION,
} from '../adapters/outbound/storage/team-contracts.js';
import type {
  CollabAgentsFile,
  CollabMembershipsFile,
  CollabPersonalSettingsFile,
  CollabProjectsFile,
  CollabTeamsFile,
  CollabUsersFile,
  CollabWorkAreasFile,
} from '../adapters/outbound/storage/team-contracts.js';
import type { TeamDirectoryReconciliationRequest } from '../application/ports/outbound/team-directory.js';

const fullRequest: TeamDirectoryReconciliationRequest = {
  users: [{ userId: 'user-1', displayName: 'Example User' }],
  teams: [
    {
      teamId: 'team-1',
      name: 'Example Team',
      handle: 'EXT',
      color: '#4f46e5',
      language: 'English',
      status: 'active',
    },
  ],
  memberships: [
    {
      teamId: 'team-1',
      userId: 'user-1',
      role: 'owner',
      enrolledAt: new Date('2026-07-27T00:00:00.000Z'),
    },
  ],
  projects: [
    {
      projectId: 'project-1',
      teamId: 'team-1',
      name: 'Example Project',
      description: 'Bounded provisioning fixture',
      color: '#0ea5e9',
      status: 'active',
      activeWorkAreaIds: ['review'],
    },
  ],
  workAreas: [
    {
      workAreaId: 'review',
      label: 'Review',
      description: 'Review bounded changes',
      color: '#f59e0b',
      order: 1,
    },
  ],
};

describe('TeamObsidianAdapter canonical provisioning', () => {
  it('reconciles empty compatible content across exactly seven canonical envelopes', async () => {
    const transport = new FakeVaultTransport(emptyCanonicalDocuments());
    const receipt = await new TeamObsidianAdapter(transport).reconcileDirectory(fullRequest);

    expect(receipt).toMatchObject({
      status: 'succeeded',
      retryable: false,
    });
    expect(receipt.files.map(file => file.file)).toEqual([
      'teams',
      'users',
      'memberships',
      'projects',
      'work-areas',
      'personal-settings',
      'agents',
    ]);
    expect(transport.readPaths).toEqual(Object.values(COLLAB_TEAM_CANONICAL_FILES));
    expect(transport.patchAttempts.map(attempt => attempt.path)).toEqual([
      COLLAB_TEAM_CANONICAL_FILES.teams,
      COLLAB_TEAM_CANONICAL_FILES.users,
      COLLAB_TEAM_CANONICAL_FILES.memberships,
      COLLAB_TEAM_CANONICAL_FILES.projects,
      COLLAB_TEAM_CANONICAL_FILES['work-areas'],
    ]);
    expect(receipt.files.filter(file => file.status === 'updated').map(file => file.file)).toEqual([
      'teams',
      'users',
      'memberships',
      'projects',
      'work-areas',
    ]);
    expect(receipt.files.find(file => file.file === 'agents')).toMatchObject({
      status: 'matched',
      entities: [],
    });
    expect(recordsAt(transport, 'teams', 'teams')).toHaveLength(1);
    expect(recordsAt(transport, 'users', 'users')).toHaveLength(1);
    expect(recordsAt(transport, 'memberships', 'memberships')).toHaveLength(1);
    expect(recordsAt(transport, 'projects', 'projects')).toHaveLength(1);
    expect(recordsAt(transport, 'work-areas', 'workAreas')).toHaveLength(1);
  });

  it('treats complete existing files as idempotent matches and validates agents', async () => {
    const transport = new FakeVaultTransport(completeCanonicalDocuments());
    const receipt = await new TeamObsidianAdapter(transport).reconcileDirectory(fullRequest);

    expect(receipt.status).toBe('succeeded');
    expect(transport.patchAttempts).toEqual([]);
    expect(receipt.files.every(file => file.status === 'matched')).toBe(true);
    expect(
      receipt.files.flatMap(file => file.entities).every(entity => entity.status === 'matched'),
    ).toBe(true);
    expect(receipt.files.find(file => file.file === 'agents')).toMatchObject({
      status: 'matched',
      revision: 'revision-agents-1',
    });
  });

  it('returns the physical-404 model blocker with zero canonical mutation', async () => {
    const documents = emptyCanonicalDocuments();
    documents.delete(COLLAB_TEAM_CANONICAL_FILES.agents);
    const transport = new FakeVaultTransport(documents);

    const receipt = await new TeamObsidianAdapter(transport).reconcileDirectory(fullRequest);

    expect(receipt).toMatchObject({
      status: 'stopped',
      retryable: false,
      blocker: 'atomic_create_if_absent_unproven',
    });
    expect(receipt.files.find(file => file.file === 'agents')).toMatchObject({
      status: 'stopped',
      failureCode: 'not_found',
      blocker: 'atomic_create_if_absent_unproven',
    });
    expect(transport.patchAttempts).toEqual([]);
  });

  it.each([
    ['malformed YAML', 'projects', 'kind: collab-projects\nversion: 1\nprojects: [\n', 'malformed'],
    [
      'wrong envelope kind',
      'users',
      stringify({ kind: 'collab-teams', version: 1, users: [] }),
      'malformed',
    ],
    [
      'missing stable ID',
      'work-areas',
      stringify({
        kind: 'collab-work-areas',
        version: 1,
        workAreas: [{ label: 'Review' }],
      }),
      'malformed',
    ],
  ] as const)('stops before mutation for %s', async (_label, file, content, failureCode) => {
    const documents = emptyCanonicalDocuments();
    replaceDocumentContent(documents, file, content);
    const transport = new FakeVaultTransport(documents);

    const receipt = await new TeamObsidianAdapter(transport).reconcileDirectory(fullRequest);

    expect(receipt.status).toBe('stopped');
    expect(receipt.files.find(candidate => candidate.file === file)).toMatchObject({
      status: 'stopped',
      failureCode,
    });
    expect(transport.patchAttempts).toEqual([]);
  });

  it('stops on duplicate stable IDs, including the agents envelope', async () => {
    const documents = emptyCanonicalDocuments();
    replaceEnvelope(documents, 'agents', {
      ...validAgentsEnvelope(),
      agents: [validAgentsEnvelope().agents[0]!, validAgentsEnvelope().agents[0]!],
    });
    const transport = new FakeVaultTransport(documents);

    const receipt = await new TeamObsidianAdapter(transport).reconcileDirectory(fullRequest);

    expect(receipt.status).toBe('stopped');
    expect(receipt.files.find(file => file.file === 'agents')).toMatchObject({
      status: 'stopped',
      failureCode: 'duplicate_id',
    });
    expect(transport.patchAttempts).toEqual([]);
  });

  it('stops on an unknown canonical schema version', async () => {
    const documents = emptyCanonicalDocuments();
    replaceDocumentContent(
      documents,
      'personal-settings',
      stringify({
        kind: 'collab-personal-settings',
        version: 2,
        settings: [],
      }),
    );
    const transport = new FakeVaultTransport(documents);

    const receipt = await new TeamObsidianAdapter(transport).reconcileDirectory(fullRequest);

    expect(receipt.status).toBe('stopped');
    expect(receipt.files.find(file => file.file === 'personal-settings')).toMatchObject({
      status: 'stopped',
      failureCode: 'unknown_version',
    });
    expect(transport.patchAttempts).toEqual([]);
  });

  it('stops when the transport omits the read revision', async () => {
    const documents = emptyCanonicalDocuments();
    documents.set(COLLAB_TEAM_CANONICAL_FILES.memberships, {
      ...documents.get(COLLAB_TEAM_CANONICAL_FILES.memberships)!,
      revision: '',
    });
    const transport = new FakeVaultTransport(documents);

    const receipt = await new TeamObsidianAdapter(transport).reconcileDirectory(fullRequest);

    expect(receipt.status).toBe('stopped');
    expect(receipt.files.find(file => file.file === 'memberships')).toMatchObject({
      status: 'stopped',
      failureCode: 'invalid_response',
    });
    expect(transport.patchAttempts).toEqual([]);
  });

  it('reports divergent immutable identity as conflict before any patch', async () => {
    const transport = new FakeVaultTransport(completeCanonicalDocuments());
    const receipt = await new TeamObsidianAdapter(transport).reconcileDirectory({
      ...fullRequest,
      teams: [{ ...fullRequest.teams![0]!, name: 'Different Team' }],
    });

    expect(receipt.status).toBe('conflict');
    expect(receipt.files.find(file => file.file === 'teams')).toMatchObject({
      status: 'conflict',
      failureCode: 'identity_conflict',
      entities: [
        {
          stableId: 'team-1',
          status: 'conflict',
          failureCode: 'identity_conflict',
        },
      ],
    });
    expect(transport.patchAttempts).toEqual([]);
  });

  it('keeps a conditional revision conflict distinct and does not blind-retry', async () => {
    const transport = new FakeVaultTransport(emptyCanonicalDocuments());
    transport.failNextPatch(
      COLLAB_TEAM_CANONICAL_FILES.teams,
      new ObsidianVaultTransportError('conflict', 412),
    );

    const receipt = await new TeamObsidianAdapter(transport).reconcileDirectory(fullRequest);

    expect(receipt.status).toBe('conflict');
    expect(receipt.retryable).toBe(false);
    expect(receipt.files.find(file => file.file === 'teams')).toMatchObject({
      status: 'conflict',
      failureCode: 'conflict',
      entities: [{ stableId: 'team-1', status: 'conflict' }],
    });
    expect(transport.patchAttempts).toHaveLength(1);
  });

  it('stops on read-only state without attempting later file mutations', async () => {
    const transport = new FakeVaultTransport(emptyCanonicalDocuments());
    transport.failNextPatch(
      COLLAB_TEAM_CANONICAL_FILES.users,
      new ObsidianVaultTransportError('read_only', 403),
    );

    const receipt = await new TeamObsidianAdapter(transport).reconcileDirectory(fullRequest);

    expect(receipt).toMatchObject({
      status: 'partial',
      retryable: false,
    });
    expect(receipt.files.find(file => file.file === 'teams')?.status).toBe('updated');
    expect(receipt.files.find(file => file.file === 'users')).toMatchObject({
      status: 'stopped',
      failureCode: 'read_only',
      retryable: false,
    });
    expect(receipt.files.find(file => file.file === 'memberships')?.status).toBe('pending');
    expect(transport.patchAttempts.map(attempt => attempt.path)).toEqual([
      COLLAB_TEAM_CANONICAL_FILES.teams,
      COLLAB_TEAM_CANONICAL_FILES.users,
    ]);
  });

  it('preserves bounded partial receipts after a mid-sequence retryable failure', async () => {
    const transport = new FakeVaultTransport(emptyCanonicalDocuments());
    transport.failNextPatch(
      COLLAB_TEAM_CANONICAL_FILES.projects,
      new ObsidianVaultTransportError('unavailable', 503),
    );

    const receipt = await new TeamObsidianAdapter(transport).reconcileDirectory(fullRequest);

    expect(receipt).toMatchObject({
      status: 'partial',
      retryable: true,
    });
    expect(receipt.files.find(file => file.file === 'teams')?.status).toBe('updated');
    expect(receipt.files.find(file => file.file === 'users')?.status).toBe('updated');
    expect(receipt.files.find(file => file.file === 'memberships')?.status).toBe('updated');
    expect(receipt.files.find(file => file.file === 'projects')).toMatchObject({
      status: 'failed',
      retryable: true,
      failureCode: 'unavailable',
      entities: [
        {
          stableId: 'project-1',
          status: 'failed',
          retryable: true,
          failureCode: 'unavailable',
        },
      ],
    });
    expect(receipt.files.find(file => file.file === 'work-areas')?.status).toBe('pending');
    expect(receipt.files.find(file => file.file === 'agents')?.status).toBe('matched');
  });

  it('resumes the same stable IDs after failure without duplicate records', async () => {
    const transport = new FakeVaultTransport(emptyCanonicalDocuments());
    transport.failNextPatch(
      COLLAB_TEAM_CANONICAL_FILES.projects,
      new ObsidianVaultTransportError('unavailable', 503),
    );
    const adapter = new TeamObsidianAdapter(transport);

    const first = await adapter.reconcileDirectory(fullRequest);
    const second = await adapter.reconcileDirectory(fullRequest);

    expect(first.status).toBe('partial');
    expect(second.status).toBe('succeeded');
    expect(second.files.find(file => file.file === 'teams')?.entities[0]?.status).toBe('matched');
    expect(second.files.find(file => file.file === 'users')?.entities[0]?.status).toBe('matched');
    expect(second.files.find(file => file.file === 'memberships')?.entities[0]?.status).toBe(
      'matched',
    );
    expect(recordsAt(transport, 'teams', 'teams')).toHaveLength(1);
    expect(recordsAt(transport, 'users', 'users')).toHaveLength(1);
    expect(recordsAt(transport, 'memberships', 'memberships')).toHaveLength(1);
    expect(recordsAt(transport, 'projects', 'projects')).toHaveLength(1);
    expect(recordsAt(transport, 'work-areas', 'workAreas')).toHaveLength(1);
    expect(
      transport.patchAttempts.filter(attempt => attempt.path === COLLAB_TEAM_CANONICAL_FILES.teams),
    ).toHaveLength(1);
    expect(
      transport.patchAttempts.filter(
        attempt => attempt.path === COLLAB_TEAM_CANONICAL_FILES.projects,
      ),
    ).toHaveLength(2);
  });

  it('replaces mutable state in place by stable ID', async () => {
    const transport = new FakeVaultTransport(completeCanonicalDocuments());
    const receipt = await new TeamObsidianAdapter(transport).reconcileDirectory({
      memberships: [
        {
          ...fullRequest.memberships![0]!,
          role: 'observer',
        },
      ],
      projects: [
        {
          ...fullRequest.projects![0]!,
          status: 'archived',
          activeWorkAreaIds: [],
        },
      ],
    });

    expect(receipt.status).toBe('succeeded');
    expect(receipt.files.find(file => file.file === 'memberships')?.entities[0]?.status).toBe(
      'updated',
    );
    expect(receipt.files.find(file => file.file === 'projects')?.entities[0]?.status).toBe(
      'updated',
    );
    expect(recordsAt(transport, 'memberships', 'memberships')).toEqual([
      {
        teamId: 'team-1',
        userId: 'user-1',
        role: 'observer',
      },
    ]);
    expect(recordsAt(transport, 'projects', 'projects')).toHaveLength(1);
  });

  it('fails closed when plugin negotiation is unsupported', async () => {
    const transport = new FakeVaultTransport(emptyCanonicalDocuments());
    transport.negotiationFailure = new ObsidianVaultTransportError('unsupported_version');

    const receipt = await new TeamObsidianAdapter(transport).reconcileDirectory(fullRequest);

    expect(receipt.status).toBe('stopped');
    expect(receipt.files[0]).toMatchObject({
      status: 'stopped',
      failureCode: 'unsupported_transport',
    });
    expect(transport.readPaths).toEqual([]);
    expect(transport.patchAttempts).toEqual([]);
  });
});

interface FakeDocument {
  readonly content: string;
  readonly revision: string;
}

class FakeVaultTransport extends ObsidianVaultTransport {
  readonly readPaths: string[] = [];
  readonly patchAttempts: Array<{
    readonly path: string;
    readonly expectedRevision: string;
    readonly content: string;
  }> = [];
  negotiationFailure?: unknown;
  private readonly patchFailures = new Map<string, unknown[]>();
  private revisionSequence = 1;

  constructor(private readonly documents: Map<string, FakeDocument>) {
    super(new ObsidianApiClient('http://127.0.0.1:1', 'fake-test-key'));
  }

  override async negotiate(): Promise<{
    pluginVersion: '5.0.2';
    markdownPatchVersion: '2';
  }> {
    if (this.negotiationFailure) throw this.negotiationFailure;
    return {
      pluginVersion: '5.0.2',
      markdownPatchVersion: '2',
    };
  }

  override async readDocument(path: string): Promise<FakeDocument> {
    this.readPaths.push(path);
    const document = this.documents.get(path);
    if (!document) throw new ObsidianVaultTransportError('not_found', 404);
    return document;
  }

  override async replaceDocumentRoot(
    path: string,
    content: string,
    expectedRevision: string,
  ): Promise<void> {
    this.patchAttempts.push({ path, content, expectedRevision });
    const failures = this.patchFailures.get(path);
    const failure = failures?.shift();
    if (failure) throw failure;

    const current = this.documents.get(path);
    if (!current) throw new ObsidianVaultTransportError('not_found', 404);
    if (current.revision !== expectedRevision) {
      throw new ObsidianVaultTransportError('conflict', 412);
    }
    this.documents.set(path, {
      content,
      revision: `revision-updated-${this.revisionSequence++}`,
    });
  }

  failNextPatch(path: string, error: unknown): void {
    const failures = this.patchFailures.get(path) ?? [];
    failures.push(error);
    this.patchFailures.set(path, failures);
  }

  document(path: string): FakeDocument {
    return this.documents.get(path)!;
  }
}

function emptyCanonicalDocuments(): Map<string, FakeDocument> {
  const envelopes = {
    teams: {
      kind: 'collab-teams',
      version: COLLAB_TEAM_SCHEMA_VERSION,
      teams: [],
    } satisfies CollabTeamsFile,
    users: {
      kind: 'collab-users',
      version: COLLAB_TEAM_SCHEMA_VERSION,
      users: [],
    } satisfies CollabUsersFile,
    memberships: {
      kind: 'collab-memberships',
      version: COLLAB_TEAM_SCHEMA_VERSION,
      memberships: [],
    } satisfies CollabMembershipsFile,
    projects: {
      kind: 'collab-projects',
      version: COLLAB_TEAM_SCHEMA_VERSION,
      projects: [],
    } satisfies CollabProjectsFile,
    'work-areas': {
      kind: 'collab-work-areas',
      version: COLLAB_TEAM_SCHEMA_VERSION,
      workAreas: [],
    } satisfies CollabWorkAreasFile,
    'personal-settings': {
      kind: 'collab-personal-settings',
      version: COLLAB_TEAM_SCHEMA_VERSION,
      settings: [],
    } satisfies CollabPersonalSettingsFile,
    agents: validAgentsEnvelope(),
  };

  return new Map(
    Object.entries(envelopes).map(([file, envelope]) => [
      COLLAB_TEAM_CANONICAL_FILES[file as keyof typeof COLLAB_TEAM_CANONICAL_FILES],
      {
        content: stringify(envelope),
        revision: `revision-${file}-1`,
      },
    ]),
  );
}

function completeCanonicalDocuments(): Map<string, FakeDocument> {
  const documents = emptyCanonicalDocuments();
  replaceEnvelope(documents, 'teams', {
    kind: 'collab-teams',
    version: COLLAB_TEAM_SCHEMA_VERSION,
    teams: [
      {
        teamId: 'team-1',
        name: 'Example Team',
        short: 'EXT',
        accent: '#4f46e5',
        language: 'English',
        status: 'active',
      },
    ],
  } satisfies CollabTeamsFile);
  replaceEnvelope(documents, 'users', {
    kind: 'collab-users',
    version: COLLAB_TEAM_SCHEMA_VERSION,
    users: [{ userId: 'user-1', displayName: 'Example User' }],
  } satisfies CollabUsersFile);
  replaceEnvelope(documents, 'memberships', {
    kind: 'collab-memberships',
    version: COLLAB_TEAM_SCHEMA_VERSION,
    memberships: [{ teamId: 'team-1', userId: 'user-1', role: 'owner' }],
  } satisfies CollabMembershipsFile);
  replaceEnvelope(documents, 'projects', {
    kind: 'collab-projects',
    version: COLLAB_TEAM_SCHEMA_VERSION,
    projects: [
      {
        projectId: 'project-1',
        teamId: 'team-1',
        name: 'Example Project',
        description: 'Bounded provisioning fixture',
        color: '#0ea5e9',
        status: 'active',
        activeWorkAreaIds: ['review'],
      },
    ],
  } satisfies CollabProjectsFile);
  replaceEnvelope(documents, 'work-areas', {
    kind: 'collab-work-areas',
    version: COLLAB_TEAM_SCHEMA_VERSION,
    workAreas: [
      {
        workAreaId: 'review',
        label: 'Review',
        description: 'Review bounded changes',
        color: '#f59e0b',
        order: 1,
      },
    ],
  } satisfies CollabWorkAreasFile);
  return documents;
}

function validAgentsEnvelope(): CollabAgentsFile {
  return {
    kind: 'collab-agents',
    version: COLLAB_TEAM_SCHEMA_VERSION,
    defaultModel: 'o4-mini',
    modelProviders: [{ id: 'codex', kind: 'openai', models: ['o4-mini'] }],
    agents: [
      {
        agent: {
          id: 'reviewer',
          name: 'Reviewer',
          tier: 'team',
          scope: ['review'],
          instructions: 'Review bounded changes',
        },
        policy: {
          allowModelOverride: false,
          allowInstructionAppend: true,
          requiresApproval: false,
          preferredModel: 'o4-mini',
          preferredProvider: 'codex',
        },
      },
    ],
    workflows: [
      {
        id: 'review-flow',
        fromAgentId: 'implementer',
        toAgentId: 'reviewer',
        spec: {
          trigger: 'implementation_complete',
          context: 'changed_files',
          autoRoute: true,
        },
        policy: { maxSessionWait: '5m', maxCoordination: 2 },
      },
    ],
  };
}

function replaceEnvelope(
  documents: Map<string, FakeDocument>,
  file: keyof typeof COLLAB_TEAM_CANONICAL_FILES,
  envelope: unknown,
): void {
  replaceDocumentContent(documents, file, stringify(envelope));
}

function replaceDocumentContent(
  documents: Map<string, FakeDocument>,
  file: keyof typeof COLLAB_TEAM_CANONICAL_FILES,
  content: string,
): void {
  const path = COLLAB_TEAM_CANONICAL_FILES[file];
  documents.set(path, {
    content,
    revision: documents.get(path)?.revision ?? `revision-${file}-1`,
  });
}

function recordsAt(
  transport: FakeVaultTransport,
  file: keyof typeof COLLAB_TEAM_CANONICAL_FILES,
  recordsKey: string,
): unknown[] {
  const envelope = parse(transport.document(COLLAB_TEAM_CANONICAL_FILES[file]).content) as Record<
    string,
    unknown
  >;
  return envelope[recordsKey] as unknown[];
}
