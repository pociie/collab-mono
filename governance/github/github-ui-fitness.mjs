#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const manifestPath = resolve(projectRoot, 'config/github/project-ui.json');
const failures = [];

if (!existsSync(manifestPath)) fail('missing config/github/project-ui.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const requiredDocs = [
  manifest.authority.semanticOwner,
  manifest.authority.operatorGuide,
  manifest.authority.surfaceMap,
  'docs/reference/operations/github-ui/project-fields.md',
  'docs/reference/operations/github-ui/project-views-and-workflows.md',
  'docs/reference/operations/github-ui/change-procedure.md',
];

assert(
  manifest.schemaVersion === 'github-project-ui/v1',
  'schemaVersion must be github-project-ui/v1',
);
assert(manifest.target.organization === 'pociie', 'target organization must remain explicit');
assert(
  manifest.target.repository === 'pociie/collab-mono',
  'target repository must remain explicit',
);
assert(Number.isInteger(manifest.target.projectNumber), 'target projectNumber must be an integer');
assert(
  manifest.authority.providerDesiredStateOnly === true,
  'manifest must remain provider desired state only',
);
assert(manifest.authority.authorityEffect === 'none', 'manifest must not grant effect authority');

for (const filePath of requiredDocs) {
  assert(
    typeof filePath === 'string' && existsSync(resolve(projectRoot, filePath)),
    `missing UI contract document: ${filePath}`,
  );
}
for (const surface of manifest.repositorySurfaces) {
  assert(
    existsSync(resolve(projectRoot, surface.source)),
    `missing repository UI source: ${surface.source}`,
  );
}

const surfaces = [
  ...manifest.organizationTeams,
  ...manifest.repositorySurfaces,
  manifest.project,
  ...manifest.requiredFields,
  ...manifest.views,
  ...manifest.workflows,
];
const surfaceIds = surfaces.map(surface => surface.surfaceId);
assert(surfaceIds.length === new Set(surfaceIds).size, 'UI surface IDs must be unique');
for (const surfaceId of surfaceIds) {
  assert(/^GH-[A-Z0-9-]+$/.test(surfaceId), `invalid UI surface ID: ${surfaceId}`);
}

const fieldDefinitions = [...manifest.requiredFields, ...manifest.existingFieldDependencies];
const fieldNames = new Set(fieldDefinitions.map(field => field.name));
assert(fieldNames.size === fieldDefinitions.length, 'field dependency names must be unique');
for (const view of manifest.views) {
  assert(
    ['TABLE_LAYOUT', 'BOARD_LAYOUT', 'ROADMAP_LAYOUT'].includes(view.layout),
    `invalid layout for ${view.name}`,
  );
  assert(typeof view.filter === 'string', `view ${view.name} must declare a filter`);
  assert(
    view.visibleFields.length === new Set(view.visibleFields).size,
    `view ${view.name} has duplicate fields`,
  );
  for (const fieldName of view.visibleFields) {
    assert(fieldNames.has(fieldName), `view ${view.name} references undeclared field ${fieldName}`);
  }
}

const viewNames = manifest.views.map(view => view.name);
assert(viewNames.length === new Set(viewNames).size, 'view names must be unique');
assert(viewNames[0] === '01 Portfolio', 'first view must be 01 Portfolio');
assert(viewNames.at(-1) === '99 History', 'last view must be 99 History');
assert(
  manifest.requiredFields.some(field => field.name === 'Effect Owner'),
  'Effect Owner field is required',
);
for (const fieldName of [
  'Assignment Mode',
  'Admission Decision',
  'Capacity State',
  'Schedule Health',
  'Missing Requirement',
  'Execution Ref',
]) {
  assert(
    manifest.requiredFields.some(field => field.name === fieldName),
    `${fieldName} field is required`,
  );
}
assert(
  manifest.organizationTeams.length === 8,
  'exactly eight domain/platform ownership cells are required',
);
assert(
  manifest.organizationTeams.filter(team => team.repositoryRole === 'maintain').length === 1,
  'only one ownership cell may receive maintain',
);
assert(
  manifest.organizationTeams.find(team => team.slug === 'platform-engineering')?.repositoryRole ===
    'maintain',
  'platform-engineering must own maintain access',
);
assert(
  manifest.views.some(
    view => view.name === '06 Operations & Recovery' && view.visibleFields.includes('Effect Owner'),
  ),
  'operations view must expose Effect Owner',
);
assert(
  manifest.views.some(
    view =>
      view.name === '09 Staffing & Capacity Gaps' &&
      view.visibleFields.includes('Missing Requirement') &&
      view.visibleFields.includes('Schedule Health'),
  ),
  'staffing/capacity gap view must expose blocker and schedule state',
);
assert(
  manifest.views.some(
    view =>
      view.name === '10 Local Execution Queue' &&
      view.visibleFields.includes('Admission Decision') &&
      view.visibleFields.includes('Execution Ref'),
  ),
  'local execution queue must expose admission and actual execution reference',
);
assert(
  manifest.project.readme.includes('GitHub UI is a provider projection'),
  'Project README must preserve the non-authority boundary',
);
assert(
  !manifest.project.readme.toLowerCase().includes('individual productivity'),
  'Project README must not introduce individual productivity ranking',
);
assert(
  manifest.project.readme.includes('/task-assignment') &&
    manifest.project.readme.includes('requester-owned') &&
    manifest.project.readme.includes('webhook'),
  'Project README must expose explicit assignment, requester-owned fallback, and no-webhook boundary',
);

const surfaceMapPath = resolve(projectRoot, manifest.authority.surfaceMap);
if (existsSync(surfaceMapPath)) {
  const surfaceMap = readFileSync(surfaceMapPath, 'utf8');
  for (const surfaceId of surfaceIds) {
    assert(surfaceMap.includes(`\`${surfaceId}\``), `surface map is missing ${surfaceId}`);
  }
}

const snapshotArgument = process.argv.indexOf('--snapshot');
if (snapshotArgument >= 0) {
  const snapshotPath = process.argv[snapshotArgument + 1];
  assert(Boolean(snapshotPath), '--snapshot requires a receipt path');
  if (snapshotPath) compareReceipt(resolve(projectRoot, snapshotPath));
}

if (failures.length) {
  console.error('GitHub UI fitness failed.');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('[github-ui-fitness] ok');

function compareReceipt(receiptPath) {
  if (!existsSync(receiptPath)) {
    fail(`snapshot receipt does not exist: ${receiptPath}`);
    return;
  }
  const receipt = JSON.parse(readFileSync(receiptPath, 'utf8'));
  assert(
    receipt.schemaVersion === 'github-project-ui-reconciliation/v1',
    'unexpected receipt schemaVersion',
  );
  const project = receipt.after;
  assert(project.id === manifest.target.projectId, 'receipt Project id drift');
  assert(
    project.shortDescription === manifest.project.shortDescription,
    'live shortDescription drift',
  );
  assert(project.readme === manifest.project.readme, 'live README drift');
  const fields = new Map(project.fields.map(field => [field.name, field]));
  for (const expected of fieldDefinitions) {
    const actual = fields.get(expected.name);
    assert(Boolean(actual), `live Project field missing: ${expected.name}`);
    if (actual)
      assert(actual.dataType === expected.dataType, `live field type drift: ${expected.name}`);
  }
  const views = new Map(project.views.map(view => [view.name, view]));
  for (const expected of manifest.views) {
    const actual = views.get(expected.name);
    assert(Boolean(actual), `live Project view missing: ${expected.name}`);
    if (!actual) continue;
    assert(actual.layout === expected.layout, `live view layout drift: ${expected.name}`);
    assert((actual.filter ?? '') === expected.filter, `live view filter drift: ${expected.name}`);
    assert(
      sameSet(actual.visibleFields, expected.visibleFields),
      `live visible-field drift: ${expected.name}`,
    );
  }
  const workflows = new Map(project.workflows.map(workflow => [workflow.name, workflow]));
  for (const expected of manifest.workflows.filter(
    workflow => workflow.mutationMode === 'read-back-only',
  )) {
    const actual = workflows.get(expected.name);
    assert(Boolean(actual), `live workflow missing: ${expected.name}`);
    if (actual)
      assert(actual.enabled === expected.enabled, `live workflow enabled drift: ${expected.name}`);
  }
  const expectedTeamSlugs = manifest.organizationTeams.map(team => team.slug).sort();
  const actualTeamSlugs = project.teams.map(team => team.slug).sort();
  assert(sameSet(actualTeamSlugs, expectedTeamSlugs), 'live linked Project team drift');
  assert(project.repositories.includes(manifest.target.repository), 'live linked repository drift');
}

function sameSet(left, right) {
  return left.length === right.length && left.every(value => right.includes(value));
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function fail(message) {
  failures.push(message);
}
