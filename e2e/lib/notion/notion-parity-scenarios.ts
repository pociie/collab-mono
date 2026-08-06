export type NotionParityScenarioId =
  | 'bootstrap'
  | 'invitation'
  | 'restart'
  | 'authorization'
  | 'conflict'
  | 'redaction';

export interface NotionParityEvidenceReference {
  readonly file: string;
  readonly contains: readonly string[];
}

export interface NotionParityScenario {
  readonly id: NotionParityScenarioId;
  readonly phase8WorkItems: readonly number[];
  readonly liveStage: 'mutating' | 'read-only';
  readonly evidence: readonly NotionParityEvidenceReference[];
}

export const NOTION_PARITY_SCENARIOS: readonly NotionParityScenario[] = [
  {
    id: 'bootstrap',
    phase8WorkItems: [1, 2, 3, 4, 6, 8],
    liveStage: 'mutating',
    evidence: [
      {
        file: 'apps/components/core-domain/team-collaboration/test/team-notion-directory-provisioning.test.ts',
        contains: [
          'separates storage provisioning from first-directory writes and keeps both replay-safe',
          "scope: 'storage'",
          "scope: 'directory'",
        ],
      },
      {
        file: 'apps/components/core-domain/workspace/test/workspace-notion-provisioning.test.ts',
        contains: [
          'creates only under an explicitly selected page and never adopts a title mismatch',
          "parent: { type: 'page_id', page_id: 'parent-page' }",
        ],
      },
      {
        file: 'apps/components/generic-sub-domain/admin/application/security-control/bootstrap-provider-orchestration.service.test.ts',
        contains: [
          'executes the three provider steps serially and replays without provider writes',
        ],
      },
    ],
  },
  {
    id: 'invitation',
    phase8WorkItems: [3, 6, 8],
    liveStage: 'mutating',
    evidence: [
      {
        file: 'apps/components/core-domain/team-collaboration/test/team-notion-invitation-membership.test.ts',
        contains: [
          'creates the exact user and relation-backed membership with a redacted receipt',
          'matches replayed exact records and returns the same deterministic receipt',
          'unknown create',
        ],
      },
    ],
  },
  {
    id: 'restart',
    phase8WorkItems: [6, 8],
    liveStage: 'mutating',
    evidence: [
      {
        file: 'apps/components/core-domain/team-collaboration/test/team-notion-directory-provisioning.test.ts',
        contains: ['keeps both replay-safe', 'receiptId).toBe'],
      },
      {
        file: 'apps/components/core-domain/workspace/test/workspace-notion-provisioning.test.ts',
        contains: ['replays stable evidence for the same validated provider state'],
      },
      {
        file: 'apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-store.test.ts',
        contains: [
          'durably persists exact Team resource bindings and rejects identity drift',
          'restores every explicit operation field and partial receipts after restart',
        ],
      },
      {
        file: 'apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-invitation-security-repository.test.ts',
        contains: ['persists protected member intent across restart and keeps one CAS winner'],
      },
    ],
  },
  {
    id: 'authorization',
    phase8WorkItems: [8],
    liveStage: 'read-only',
    evidence: [
      {
        file: 'e2e/tests/authorization/authorization-matrix.test.ts',
        contains: [
          'separates Team ownership from storage administration',
          'requires exact service capability, audience, and verified OBO scope',
        ],
      },
      {
        file: 'e2e/tests/authorization/http-rsc-authorization.transport.test.ts',
        contains: [
          're-resolves browser sessions, isolates principals, and rejects a revoked session',
          'enforces exact Origin and independent storage:manage on Admin routes',
        ],
      },
    ],
  },
  {
    id: 'conflict',
    phase8WorkItems: [1, 2, 5, 7],
    liveStage: 'read-only',
    evidence: [
      {
        file: 'apps/components/core-domain/team-collaboration/test/team-notion-directory-provisioning.test.ts',
        contains: [
          'rejects multiple marker matches without selecting the first resource',
          'stops every schema mutation when any canonical property has a conflicting type',
        ],
      },
      {
        file: 'apps/components/core-domain/workspace/test/workspace-notion-provisioning.test.ts',
        contains: ['stops before reconciliation on a property type mismatch'],
      },
    ],
  },
  {
    id: 'redaction',
    phase8WorkItems: [7, 8],
    liveStage: 'read-only',
    evidence: [
      {
        file: 'apps/components/core-domain/team-collaboration/test/team-notion-directory-provisioning.test.ts',
        contains: ['without leaking the provider error', 'sanitizes malformed provider outcomes'],
      },
      {
        file: 'apps/components/core-domain/workspace/test/workspace-notion-provisioning.test.ts',
        contains: ['never copies a raw provider exception or credential into a failure'],
      },
      {
        file: 'apps/components/core-domain/team-collaboration/test/team-notion-invitation-membership.test.ts',
        contains: ['never discloses provider errors'],
      },
    ],
  },
] as const;
