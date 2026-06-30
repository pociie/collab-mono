/**
 * Development bootstrap parser — Phase 1 item 10 (SSD-21, SSD-22)
 *
 * Reads ACTIVE_USER_ID, ACTIVE_TEAM_ID, DASHBOARD_WORKLOAD_CAPACITY_DAYS
 * from process.env, validates their format, and then validates their
 * relationship against loaded Team store records.
 *
 * No hardcoded fallbacks (e.g. 'product', first user). Missing or invalid
 * values produce bootstrap diagnostics instead.
 */

import type { TeamStoreRecord } from '@collab/feature-team-collaboration/read-model';

// ── Types ─────────────────────────────────────────────────────────────────────

export type BootstrapDiagnosticCode =
  | 'bootstrap.missing_active_user_id'
  | 'bootstrap.missing_active_team_id'
  | 'bootstrap.invalid_capacity_days'
  | 'bootstrap.team_not_found'
  | 'bootstrap.team_not_active'
  | 'bootstrap.user_not_in_membership';

export interface BootstrapDiagnostic {
  code: BootstrapDiagnosticCode;
  detail?: string;
}

export interface DevBootstrapEnv {
  activeUserId: string | undefined;
  activeTeamId: string | undefined;
  workloadCapacityDays: number | undefined;
  envDiagnostics: BootstrapDiagnostic[];
}

export interface DevBootstrapContext {
  activeUserId: string;
  activeTeamId: string;
  workloadCapacityDays: number | undefined;
}

export type DevBootstrapResult =
  | { ok: true; context: DevBootstrapContext }
  | { ok: false; diagnostics: BootstrapDiagnostic[] };

// ── Step 1: parse env vars ────────────────────────────────────────────────────

export function parseDevBootstrapEnv(env: NodeJS.ProcessEnv = process.env): DevBootstrapEnv {
  const diagnostics: BootstrapDiagnostic[] = [];

  const activeUserId = trimOrUndefined(env['ACTIVE_USER_ID']);
  if (!activeUserId) {
    diagnostics.push({ code: 'bootstrap.missing_active_user_id' });
  }

  const activeTeamId = trimOrUndefined(env['ACTIVE_TEAM_ID']);
  if (!activeTeamId) {
    diagnostics.push({ code: 'bootstrap.missing_active_team_id' });
  }

  const rawCapacity = trimOrUndefined(env['DASHBOARD_WORKLOAD_CAPACITY_DAYS']);
  let workloadCapacityDays: number | undefined;
  if (rawCapacity !== undefined) {
    const parsed = Number(rawCapacity);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      diagnostics.push({
        code: 'bootstrap.invalid_capacity_days',
        detail: `"${rawCapacity}" is not a positive finite number`,
      });
    } else {
      workloadCapacityDays = parsed;
    }
  }

  return { activeUserId, activeTeamId, workloadCapacityDays, envDiagnostics: diagnostics };
}

// ── Step 2: validate against Team store records ───────────────────────────────

export function validateDevBootstrap(
  env: DevBootstrapEnv,
  teams: TeamStoreRecord[],
): DevBootstrapResult {
  const diagnostics: BootstrapDiagnostic[] = [...env.envDiagnostics];

  if (!env.activeUserId || !env.activeTeamId) {
    return { ok: false, diagnostics };
  }

  const team = teams.find(t => t.id === env.activeTeamId);
  if (!team) {
    diagnostics.push({
      code: 'bootstrap.team_not_found',
      detail: `Team "${env.activeTeamId}" not found in store`,
    });
    return { ok: false, diagnostics };
  }

  const isMember = team.members.some(m => m.userId === env.activeUserId);
  if (!isMember) {
    diagnostics.push({
      code: 'bootstrap.user_not_in_membership',
      detail: `User "${env.activeUserId}" is not a member of team "${env.activeTeamId}"`,
    });
    return { ok: false, diagnostics };
  }

  return {
    ok: true,
    context: {
      activeUserId: env.activeUserId,
      activeTeamId: env.activeTeamId,
      workloadCapacityDays: env.workloadCapacityDays,
    },
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function trimOrUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed?.length ? trimmed : undefined;
}
