import type {
  InvitationSecurityRecord,
  InvitationSecurityRepository,
} from '@collab/feature-team-collaboration/composition';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { openControlDatabase } from './sqlite-control-database.js';

interface InvitationSecurityRow {
  invite_id: string;
  team_id: string;
  prospective_user_id: string;
  display_name: string;
  role: InvitationSecurityRecord['role'];
  title: string | null;
  code_prefix: string;
  code_digest: string;
  code_key_id: string;
  digest_algorithm: InvitationSecurityRecord['protectedCode']['digestAlgorithm'];
  status: InvitationSecurityRecord['status'];
  issued_at: string;
  expires_at: string;
  issued_by: string;
  redemption_id: string | null;
  claimed_at: string | null;
  redeemed_at: string | null;
  revoked_at: string | null;
  revoked_by: string | null;
  rotated_at: string | null;
  rotated_by: string | null;
  revision: number | bigint;
}

const COLUMNS = `
  invite_id, team_id, prospective_user_id, display_name, role, title,
  code_prefix, code_digest, code_key_id, digest_algorithm, status, issued_at,
  expires_at, issued_by, redemption_id, claimed_at, redeemed_at, revoked_at,
  revoked_by, rotated_at, rotated_by, revision
`;

export interface SqliteInvitationSecurityRepositoryOptions {
  readonly databasePath: string;
}

/**
 * Durable Team invitation security adapter hosted by the existing Admin
 * control database. SQLite's unique constraints and revision-qualified UPDATE
 * are the one-winner boundary; no plaintext invitation code enters this
 * adapter.
 */
export class SqliteInvitationSecurityRepository implements InvitationSecurityRepository {
  private readonly database: DatabaseSync;
  private closed = false;

  constructor(options: SqliteInvitationSecurityRepositoryOptions) {
    this.database = openControlDatabase(options.databasePath);
  }

  async insert(record: InvitationSecurityRecord): Promise<boolean> {
    this.assertOpen();
    assertRecord(record);
    try {
      const result = this.database
        .prepare(
          `INSERT INTO invitation_security (${COLUMNS})
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(...recordValues(record));
      return Number(result.changes) === 1;
    } catch (error) {
      if (isConstraintError(error)) return false;
      throw error;
    }
  }

  async findByInviteId(inviteId: string): Promise<InvitationSecurityRecord | undefined> {
    return this.findOne('invite_id', inviteId);
  }

  async findByCodePrefix(codePrefix: string): Promise<InvitationSecurityRecord | undefined> {
    return this.findOne('code_prefix', codePrefix);
  }

  async findByRedemptionId(redemptionId: string): Promise<InvitationSecurityRecord | undefined> {
    return this.findOne('redemption_id', redemptionId);
  }

  async listByTeam(teamId: string): Promise<readonly InvitationSecurityRecord[]> {
    this.assertOpen();
    const rows = this.database
      .prepare(
        `SELECT ${COLUMNS}
         FROM invitation_security
         WHERE team_id = ?
         ORDER BY issued_at DESC, invite_id`,
      )
      .all(teamId) as unknown as InvitationSecurityRow[];
    return rows.map(toRecord);
  }

  async findRedeemingBefore(
    claimedAtInclusive: Date,
  ): Promise<readonly InvitationSecurityRecord[]> {
    this.assertOpen();
    const rows = this.database
      .prepare(
        `SELECT ${COLUMNS}
         FROM invitation_security
         WHERE status = 'redeeming' AND claimed_at <= ?
         ORDER BY claimed_at, invite_id`,
      )
      .all(toIso(claimedAtInclusive)) as unknown as InvitationSecurityRow[];
    return rows.map(toRecord);
  }

  async compareAndSet(
    inviteId: string,
    expectedRevision: number,
    next: InvitationSecurityRecord,
  ): Promise<boolean> {
    this.assertOpen();
    assertRecord(next);
    if (
      next.inviteId !== inviteId ||
      next.revision !== expectedRevision + 1 ||
      !Number.isSafeInteger(expectedRevision) ||
      expectedRevision < 1
    ) {
      return false;
    }

    const current = await this.findByInviteId(inviteId);
    if (!current || !sameImmutableIntent(current, next)) return false;

    try {
      const result = this.database
        .prepare(
          `UPDATE invitation_security
           SET code_prefix = ?, code_digest = ?, code_key_id = ?,
               digest_algorithm = ?, status = ?, expires_at = ?,
               redemption_id = ?, claimed_at = ?, redeemed_at = ?,
               revoked_at = ?, revoked_by = ?, rotated_at = ?, rotated_by = ?,
               revision = ?
           WHERE invite_id = ? AND revision = ?`,
        )
        .run(
          next.protectedCode.codePrefix,
          next.protectedCode.digest,
          next.protectedCode.keyId,
          next.protectedCode.digestAlgorithm,
          next.status,
          toIso(next.expiresAt),
          next.redemptionId ?? null,
          optionalIso(next.claimedAt),
          optionalIso(next.redeemedAt),
          optionalIso(next.revokedAt),
          next.revokedBy ?? null,
          optionalIso(next.rotatedAt),
          next.rotatedBy ?? null,
          next.revision,
          inviteId,
          expectedRevision,
        );
      return Number(result.changes) === 1;
    } catch (error) {
      if (isConstraintError(error)) return false;
      throw error;
    }
  }

  close(): void {
    if (this.closed) return;
    this.database.close();
    this.closed = true;
  }

  private findOne(
    column: 'invite_id' | 'code_prefix' | 'redemption_id',
    value: string,
  ): InvitationSecurityRecord | undefined {
    this.assertOpen();
    const row = this.database
      .prepare(`SELECT ${COLUMNS} FROM invitation_security WHERE ${column} = ?`)
      .get(value) as unknown as InvitationSecurityRow | undefined;
    return row ? toRecord(row) : undefined;
  }

  private assertOpen(): void {
    if (this.closed) throw new Error('Admin invitation security repository is closed');
  }
}

function recordValues(record: InvitationSecurityRecord): readonly SQLInputValue[] {
  return [
    record.inviteId,
    record.teamId,
    record.prospectiveUserId,
    record.displayName,
    record.role,
    record.title ?? null,
    record.protectedCode.codePrefix,
    record.protectedCode.digest,
    record.protectedCode.keyId,
    record.protectedCode.digestAlgorithm,
    record.status,
    toIso(record.issuedAt),
    toIso(record.expiresAt),
    record.issuedBy,
    record.redemptionId ?? null,
    optionalIso(record.claimedAt),
    optionalIso(record.redeemedAt),
    optionalIso(record.revokedAt),
    record.revokedBy ?? null,
    optionalIso(record.rotatedAt),
    record.rotatedBy ?? null,
    record.revision,
  ];
}

function toRecord(row: InvitationSecurityRow): InvitationSecurityRecord {
  return {
    inviteId: row.invite_id,
    teamId: row.team_id,
    prospectiveUserId: row.prospective_user_id,
    displayName: row.display_name,
    role: row.role,
    ...(row.title ? { title: row.title } : {}),
    protectedCode: {
      codePrefix: row.code_prefix,
      digest: row.code_digest,
      keyId: row.code_key_id,
      digestAlgorithm: row.digest_algorithm,
    },
    status: row.status,
    issuedAt: fromIso(row.issued_at),
    expiresAt: fromIso(row.expires_at),
    issuedBy: row.issued_by,
    ...(row.redemption_id ? { redemptionId: row.redemption_id } : {}),
    ...(row.claimed_at ? { claimedAt: fromIso(row.claimed_at) } : {}),
    ...(row.redeemed_at ? { redeemedAt: fromIso(row.redeemed_at) } : {}),
    ...(row.revoked_at ? { revokedAt: fromIso(row.revoked_at) } : {}),
    ...(row.revoked_by ? { revokedBy: row.revoked_by } : {}),
    ...(row.rotated_at ? { rotatedAt: fromIso(row.rotated_at) } : {}),
    ...(row.rotated_by ? { rotatedBy: row.rotated_by } : {}),
    revision: Number(row.revision),
  };
}

function sameImmutableIntent(
  current: InvitationSecurityRecord,
  next: InvitationSecurityRecord,
): boolean {
  return (
    current.teamId === next.teamId &&
    current.prospectiveUserId === next.prospectiveUserId &&
    current.displayName === next.displayName &&
    current.role === next.role &&
    current.title === next.title &&
    current.issuedAt.getTime() === next.issuedAt.getTime() &&
    current.issuedBy === next.issuedBy
  );
}

function assertRecord(record: InvitationSecurityRecord): void {
  if (
    !safeText(record.inviteId) ||
    !safeText(record.teamId) ||
    !safeText(record.prospectiveUserId) ||
    !safeText(record.displayName) ||
    !safeText(record.issuedBy) ||
    (record.title !== undefined && !safeText(record.title)) ||
    (record.role !== 'member' && record.role !== 'observer') ||
    record.protectedCode.digestAlgorithm !== 'hmac-sha256' ||
    !safeText(record.protectedCode.codePrefix) ||
    !safeText(record.protectedCode.digest) ||
    !safeText(record.protectedCode.keyId) ||
    !Number.isSafeInteger(record.revision) ||
    record.revision < 1
  ) {
    throw new Error('Refusing unsafe invitation security record');
  }
  toIso(record.issuedAt);
  toIso(record.expiresAt);
  optionalIso(record.claimedAt);
  optionalIso(record.redeemedAt);
  optionalIso(record.revokedAt);
  optionalIso(record.rotatedAt);
}

function safeText(value: string): boolean {
  return value.length >= 1 && value.length <= 200 && !hasControlCharacter(value);
}

function hasControlCharacter(value: string): boolean {
  return [...value].some(character => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}

function toIso(value: Date): string {
  if (!Number.isFinite(value.getTime())) throw new Error('Invitation timestamp is invalid');
  return value.toISOString();
}

function optionalIso(value: Date | undefined): string | null {
  return value ? toIso(value) : null;
}

function fromIso(value: string): Date {
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) throw new Error('Invitation timestamp is invalid');
  return parsed;
}

function isConstraintError(error: unknown): boolean {
  return error instanceof Error && /constraint/i.test(error.message);
}
