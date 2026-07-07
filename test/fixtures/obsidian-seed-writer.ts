/**
 * Obsidian seed writer — Phase 3 item 5 (SSD-9)
 *
 * Converts a CollabFixture into Obsidian vault files via the Local REST API.
 * Idempotent: running multiple times updates existing files without creating
 * duplicates. Reads OBSIDIAN_API_URL and OBSIDIAN_API_KEY from process.env.
 *
 * Usage (from project root):
 *   npx tsx test/fixtures/obsidian-seed-writer.ts
 *
 * The seed writer does NOT hardcode credentials. Set env vars before running:
 *   OBSIDIAN_API_URL=https://127.0.0.1:27124
 *   OBSIDIAN_API_KEY=<your local key>
 */

import { stringify } from 'yaml';
import { ObsidianApiClient } from '../../core-domain/workspace/adapters/outbound/obsidian/obsidian-api-client.js';
import type {
  CollabFixture,
  FixtureTeam,
  FixtureProject,
  FixtureDocument,
} from './collab-fixture.js';
import { defaultFixture } from './default.fixture.js';

// ── Client setup ──────────────────────────────────────────────────────────────

function createClient(): ObsidianApiClient {
  const apiUrl = process.env['OBSIDIAN_API_URL']?.trim();
  const apiKey  = process.env['OBSIDIAN_API_KEY']?.trim();
  if (!apiUrl) throw new Error('OBSIDIAN_API_URL is not set');
  if (!apiKey)  throw new Error('OBSIDIAN_API_KEY is not set');
  return new ObsidianApiClient(apiUrl, apiKey);
}

// ── Settings YAML writers ─────────────────────────────────────────────────────

async function writeSettingsFiles(client: ObsidianApiClient, fixture: CollabFixture): Promise<void> {
  const { users, teams, personalSettings } = fixture;

  const usersYaml = stringify({
    kind: 'collab-users',
    version: 1,
    users: users.map(u => ({ userId: u.userId, displayName: u.displayName })),
  });

  const teamsYaml = stringify({
    kind: 'collab-teams',
    version: 1,
    teams: teams.map(t => ({
      teamId: t.teamId,
      name: t.name,
      short: t.short,
      accent: t.accent,
      language: t.language,
      status: t.status,
    })),
  });

  const memberships = teams.flatMap(t =>
    t.members.map(m => ({ teamId: t.teamId, userId: m.userId, role: m.role })),
  );
  const membershipsYaml = stringify({
    kind: 'collab-memberships',
    version: 1,
    memberships,
  });

  const projects = teams.flatMap(t =>
    t.projects.map(p => ({
      projectId: p.projectId,
      teamId: t.teamId,
      name: p.name,
      description: p.description,
      color: p.color,
      status: p.status,
      activeWorkAreaIds: p.workAreas.filter(wa => wa.active).map(wa => wa.workAreaId),
    })),
  );
  const projectsYaml = stringify({
    kind: 'collab-projects',
    version: 1,
    projects,
  });

  const personalSettingsYaml = stringify({
    kind: 'collab-personal-settings',
    version: 1,
    settings: personalSettings.map(s => ({
      userId: s.userId,
      activeTeamId: s.teamId,
      activeProjectId: s.activeProjectId,
      assignedWorkAreaIds: s.assignedWorkAreaIds,
    })),
  });

  // Deduplicate work area definitions across all projects (last-write wins for same ID)
  const workAreaMap = new Map<string, { workAreaId: string; label: string; color?: string; order?: number }>();
  for (const team of teams) {
    for (const project of team.projects) {
      for (const wa of project.workAreas) {
        if (!workAreaMap.has(wa.workAreaId)) {
          workAreaMap.set(wa.workAreaId, {
            workAreaId: wa.workAreaId,
            label: wa.label,
            color: wa.color,
            order: wa.order,
          });
        }
      }
    }
  }
  const workAreasYaml = stringify({
    kind: 'collab-work-areas',
    version: 1,
    workAreas: [...workAreaMap.values()].sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
  });

  await Promise.all([
    client.writeFile('collab/settings/users.collab.yaml', usersYaml),
    client.writeFile('collab/settings/teams.collab.yaml', teamsYaml),
    client.writeFile('collab/settings/memberships.collab.yaml', membershipsYaml),
    client.writeFile('collab/settings/projects.collab.yaml', projectsYaml),
    client.writeFile('collab/settings/personal-settings.collab.yaml', personalSettingsYaml),
    client.writeFile('collab/settings/work-areas.collab.yaml', workAreasYaml),
  ]);

  console.log('  ✓ settings files written (6 files)');
}

// ── Document writers ──────────────────────────────────────────────────────────

function buildSidecarYaml(doc: FixtureDocument): string {
  const sidecar: Record<string, unknown> = {
    id: doc.slug,
    title: doc.title,
    team: doc.teamId,
    projectId: doc.projectId,
    workAreaId: doc.workAreaId,
    dueDate: doc.dueDate,
    bodyFormat: doc.bodyFormat ?? 'markdown',
    syncedAt: new Date().toISOString().slice(0, 10),
  };

  if (doc.goals?.length) {
    sidecar['goals'] = doc.goals.map(g => ({
      id: g.goalId,
      title: g.title,
      description: g.description,
    }));
  }

  if (doc.missions?.length) {
    sidecar['missions'] = doc.missions.map(m => ({
      id: m.missionId,
      title: m.title,
      status: m.status,
      assigneeUserId: m.assigneeUserId,
      estimatedDays: m.estimatedDays,
      dueDate: m.dueDate,
      goalId: m.goalId,
    }));
  }

  return stringify(sidecar);
}

function buildIndexMd(doc: FixtureDocument): string {
  const header = `---\ntitle: ${doc.title}\nstatus: ${doc.status}\n---\n\n`;
  return header + (doc.body ?? `# ${doc.title}\n`);
}

async function writeDocument(client: ObsidianApiClient, doc: FixtureDocument): Promise<void> {
  const basePath = `collab/documents/${doc.projectId}/${doc.workAreaId}/${doc.slug}`;

  await Promise.all([
    client.writeFile(`${basePath}/index.md`, buildIndexMd(doc)),
    client.writeFile(`${basePath}/${doc.slug}.collab.yaml`, buildSidecarYaml(doc)),
  ]);
}

async function writeDocuments(client: ObsidianApiClient, fixture: CollabFixture): Promise<void> {
  let count = 0;
  for (const doc of fixture.documents) {
    await writeDocument(client, doc);
    count++;
  }
  console.log(`  ✓ ${count} documents written`);
}

// ── WorkArea placeholder directories ─────────────────────────────────────────

async function ensureWorkAreaPlaceholders(
  client: ObsidianApiClient,
  teams: FixtureTeam[],
): Promise<void> {
  let count = 0;
  for (const team of teams) {
    for (const project of team.projects) {
      for (const wa of project.workAreas.filter(w => w.active)) {
        const keepPath = `collab/documents/${project.projectId}/${wa.workAreaId}/.keep`;
        const exists = await client.fileExists(keepPath);
        if (!exists) {
          await client.writeFile(keepPath, '');
          count++;
        }
      }
    }
  }
  if (count > 0) console.log(`  ✓ ${count} WorkArea placeholder directories created`);
}

// ── Entry point ───────────────────────────────────────────────────────────────

async function seed(fixture: CollabFixture = defaultFixture): Promise<void> {
  const client = createClient();

  console.log('Pinging Obsidian Local REST API...');
  await client.ping();
  console.log('  ✓ connected');

  console.log('Writing settings files...');
  await writeSettingsFiles(client, fixture);

  console.log('Ensuring WorkArea placeholder directories...');
  await ensureWorkAreaPlaceholders(client, fixture.teams);

  console.log('Writing documents...');
  await writeDocuments(client, fixture);

  console.log('\nSeed complete.');
}

seed().catch(err => {
  console.error('Seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
