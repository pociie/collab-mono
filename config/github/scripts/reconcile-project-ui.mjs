#!/usr/bin/env node

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const manifestPath = resolve(projectRoot, 'config/github/project-ui.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const args = parseArgs(process.argv.slice(2));
const expectedConfirmation = `${manifest.target.repository}#${manifest.target.projectNumber}`;

if (args.apply && args.confirm !== expectedConfirmation) {
  fail(`--apply requires --confirm ${expectedConfirmation}`);
}

const startedAt = new Date().toISOString();
const before = readProject();
assertTarget(before);
const beforePlan = buildPlan(before);
const operations = [];

if (args.apply) {
  applyProjectHeader(before, operations);
  applyMissingFields(before, operations);
  const withFields = readProject();
  applyViews(withFields, operations);
}

const after = args.apply ? readProject() : before;
const afterPlan = buildPlan(after);
const receipt = {
  schemaVersion: 'github-project-ui-reconciliation/v1',
  target: manifest.target,
  mode: args.apply ? 'apply' : 'report-only',
  startedAt,
  completedAt: new Date().toISOString(),
  before: normalize(before),
  operations,
  after: normalize(after),
  remainingDrift: afterPlan,
  limitations: manifest.limitations,
  authorityEffect: 'none',
};

if (args.output) {
  const outputPath = resolve(projectRoot, args.output);
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, `${JSON.stringify(receipt, null, 2)}\n`);
}

console.log(JSON.stringify(receipt, null, 2));
if (args.strict && hasAutomatableDrift(afterPlan)) process.exitCode = 1;

function parseArgs(argv) {
  const parsed = { apply: false, strict: false, confirm: null, output: null };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === '--apply') parsed.apply = true;
    else if (value === '--strict') parsed.strict = true;
    else if (value === '--confirm') parsed.confirm = argv[++index];
    else if (value === '--output') parsed.output = argv[++index];
    else fail(`unknown argument: ${value}`);
  }
  return parsed;
}

function readProject() {
  const query = `
    query ProjectUi($login: String!, $number: Int!) {
      organization(login: $login) {
        projectV2(number: $number) {
          id number title url public shortDescription readme updatedAt viewerCanUpdate
          fields(first: 100) {
            nodes {
              __typename
              ... on ProjectV2FieldCommon { id name dataType }
              ... on ProjectV2SingleSelectField { options { id name } }
            }
          }
          views(first: 30) {
            nodes {
              id number name layout filter
              fields(first: 100) {
                nodes { ... on ProjectV2FieldCommon { id name dataType } }
              }
              groupByFields(first: 20) {
                nodes { ... on ProjectV2FieldCommon { id name dataType } }
              }
              verticalGroupByFields(first: 20) {
                nodes { ... on ProjectV2FieldCommon { id name dataType } }
              }
              sortByFields(first: 20) {
                nodes { field { ... on ProjectV2FieldCommon { id name dataType } } direction }
              }
            }
          }
          workflows(first: 50) { nodes { id name enabled } }
          teams(first: 50) { nodes { id name slug } }
          repositories(first: 50) { nodes { id nameWithOwner } }
        }
      }
    }
  `;
  const data = graphQL(query, {
    login: manifest.target.organization,
    number: manifest.target.projectNumber,
  });
  return data.organization?.projectV2 ?? fail('target Project was not found');
}

function graphQL(query, variables) {
  const command = spawnSync('gh', ['api', 'graphql', '--input', '-'], {
    cwd: projectRoot,
    encoding: 'utf8',
    input: JSON.stringify({ query, variables }),
    maxBuffer: 10 * 1024 * 1024,
  });
  if (command.error) fail(`failed to execute gh: ${command.error.message}`);
  if (command.status !== 0) fail(command.stderr.trim() || 'gh api graphql failed');
  const response = JSON.parse(command.stdout);
  if (response.errors?.length) fail(JSON.stringify(response.errors));
  return response.data;
}

function assertTarget(project) {
  const repositoryNames = new Set(project.repositories.nodes.map(node => node.nameWithOwner));
  if (project.id !== manifest.target.projectId) fail(`Project id drift: ${project.id}`);
  if (project.number !== manifest.target.projectNumber)
    fail(`Project number drift: ${project.number}`);
  if (project.title !== manifest.target.title) fail(`Project title drift: ${project.title}`);
  if (!repositoryNames.has(manifest.target.repository)) {
    fail(`Project is not linked to ${manifest.target.repository}`);
  }
  if (args.apply && !project.viewerCanUpdate)
    fail('authenticated viewer cannot update the Project');
}

function buildPlan(project) {
  const fields = new Map(project.fields.nodes.map(field => [field.name, field]));
  const views = new Map(project.views.nodes.map(view => [view.name, view]));
  const workflows = new Map(project.workflows.nodes.map(workflow => [workflow.name, workflow]));
  const missingFields = manifest.requiredFields
    .filter(field => !fields.has(field.name))
    .map(field => ({
      surfaceId: field.surfaceId,
      name: field.name,
      createIfMissing: field.createIfMissing === true,
    }));
  const fieldTypeDrift = manifest.requiredFields.flatMap(expected => {
    const actual = fields.get(expected.name);
    if (!actual || actual.dataType === expected.dataType) return [];
    return [
      {
        surfaceId: expected.surfaceId,
        name: expected.name,
        expected: expected.dataType,
        actual: actual.dataType,
      },
    ];
  });
  const viewDrift = manifest.views.flatMap(expected => {
    const actual =
      views.get(expected.name) ??
      project.views.nodes.find(view => view.number === expected.adoptViewNumber);
    if (!actual) return [{ surfaceId: expected.surfaceId, name: expected.name, change: 'create' }];
    const visibleFields = actual.fields.nodes.map(field => field.name);
    const expectedFields = expected.visibleFields;
    const changes = [];
    if (actual.name !== expected.name) changes.push('name');
    if (actual.layout !== expected.layout) changes.push('layout');
    if ((actual.filter ?? '') !== expected.filter) changes.push('filter');
    if (!sameSet(visibleFields, expectedFields)) changes.push('visibleFields');
    return changes.length
      ? [{ surfaceId: expected.surfaceId, name: expected.name, change: 'update', changes }]
      : [];
  });
  const workflowDrift = manifest.workflows.flatMap(expected => {
    const actual = workflows.get(expected.name);
    if (!actual)
      return [
        {
          surfaceId: expected.surfaceId,
          name: expected.name,
          state: 'missing',
          mutationMode: expected.mutationMode,
        },
      ];
    if (actual.enabled !== expected.enabled) {
      return [
        {
          surfaceId: expected.surfaceId,
          name: expected.name,
          state: 'enabled-drift',
          mutationMode: expected.mutationMode,
        },
      ];
    }
    return [];
  });
  return {
    projectHeader: {
      shortDescription:
        project.shortDescription === manifest.project.shortDescription ? 'converged' : 'drift',
      readme: project.readme === manifest.project.readme ? 'converged' : 'drift',
    },
    missingFields,
    fieldTypeDrift,
    viewDrift,
    workflowDrift,
    manualUi: manifest.views.map(view => ({ surfaceId: view.surfaceId, ...view.uiOnly })),
  };
}

function applyProjectHeader(project, operations) {
  if (
    project.shortDescription === manifest.project.shortDescription &&
    project.readme === manifest.project.readme
  )
    return;
  const mutation = `
    mutation UpdateProject($input: UpdateProjectV2Input!) {
      updateProjectV2(input: $input) { projectV2 { id updatedAt } }
    }
  `;
  graphQL(mutation, {
    input: {
      projectId: project.id,
      shortDescription: manifest.project.shortDescription,
      readme: manifest.project.readme,
    },
  });
  operations.push({ surfaceId: manifest.project.surfaceId, operation: 'update-project-header' });
}

function applyMissingFields(project, operations) {
  const fields = new Map(project.fields.nodes.map(field => [field.name, field]));
  for (const expected of manifest.requiredFields) {
    if (fields.has(expected.name)) continue;
    if (!expected.createIfMissing)
      fail(`required field is missing and not creatable: ${expected.name}`);
    const mutation = `
      mutation CreateField($input: CreateProjectV2FieldInput!) {
        createProjectV2Field(input: $input) { projectV2Field { ... on ProjectV2FieldCommon { id name dataType } } }
      }
    `;
    graphQL(mutation, {
      input: { projectId: project.id, dataType: expected.dataType, name: expected.name },
    });
    operations.push({
      surfaceId: expected.surfaceId,
      operation: 'create-field',
      name: expected.name,
    });
  }
}

function applyViews(project, operations) {
  const fields = new Map(project.fields.nodes.map(field => [field.name, field]));
  const viewsByName = new Map(project.views.nodes.map(view => [view.name, view]));
  for (const expected of manifest.views) {
    const visibleFieldIds = expected.visibleFields.map(name => {
      const field = fields.get(name);
      if (!field) fail(`view ${expected.name} references missing field ${name}`);
      return field.id;
    });
    let actual =
      viewsByName.get(expected.name) ??
      project.views.nodes.find(view => view.number === expected.adoptViewNumber);
    if (!actual) {
      const mutation = `
        mutation CreateView($input: CreateProjectV2ViewInput!) {
          createProjectV2View(input: $input) { projectV2View { id number name layout } }
        }
      `;
      const input = {
        projectId: project.id,
        name: expected.name,
        layout: expected.layout,
      };
      if (expected.layout !== 'ROADMAP_LAYOUT') input.configuration = { visibleFieldIds };
      const result = graphQL(mutation, { input });
      actual = result.createProjectV2View.projectV2View;
      operations.push({
        surfaceId: expected.surfaceId,
        operation: 'create-view',
        name: expected.name,
      });
    }
    const actualVisibleFields = actual.fields?.nodes?.map(field => field.name) ?? [];
    const needsUpdate =
      actual.name !== expected.name ||
      actual.layout !== expected.layout ||
      (actual.filter ?? '') !== expected.filter ||
      !sameSet(actualVisibleFields, expected.visibleFields);
    if (!needsUpdate) continue;
    const mutation = `
      mutation UpdateView($input: UpdateProjectV2ViewInput!) {
        updateProjectV2View(input: $input) { projectV2View { id number name layout filter } }
      }
    `;
    const input = {
      viewId: actual.id,
      name: expected.name,
      layout: expected.layout,
      filter: expected.filter,
    };
    if (expected.layout !== 'ROADMAP_LAYOUT') input.configuration = { visibleFieldIds };
    graphQL(mutation, { input });
    operations.push({
      surfaceId: expected.surfaceId,
      operation: 'update-view',
      name: expected.name,
    });
  }
}

function normalize(project) {
  return {
    id: project.id,
    number: project.number,
    title: project.title,
    url: project.url,
    public: project.public,
    shortDescription: project.shortDescription,
    readme: project.readme,
    updatedAt: project.updatedAt,
    fields: project.fields.nodes.map(field => ({
      id: field.id,
      name: field.name,
      dataType: field.dataType,
    })),
    views: project.views.nodes.map(view => ({
      id: view.id,
      number: view.number,
      name: view.name,
      layout: view.layout,
      filter: view.filter,
      visibleFields: view.fields.nodes.map(field => field.name),
      groupByFields: view.groupByFields.nodes.map(field => field.name),
      verticalGroupByFields: view.verticalGroupByFields.nodes.map(field => field.name),
      sortByFields: view.sortByFields.nodes.map(entry => ({
        name: entry.field.name,
        direction: entry.direction,
      })),
    })),
    workflows: project.workflows.nodes.map(workflow => ({
      id: workflow.id,
      name: workflow.name,
      enabled: workflow.enabled,
    })),
    teams: project.teams.nodes.map(team => ({ id: team.id, name: team.name, slug: team.slug })),
    repositories: project.repositories.nodes.map(repository => repository.nameWithOwner),
  };
}

function hasAutomatableDrift(plan) {
  return (
    plan.projectHeader.shortDescription === 'drift' ||
    plan.projectHeader.readme === 'drift' ||
    plan.missingFields.length > 0 ||
    plan.fieldTypeDrift.length > 0 ||
    plan.viewDrift.length > 0 ||
    plan.workflowDrift.some(workflow => workflow.mutationMode !== 'manual-ui-pending')
  );
}

function sameSet(left, right) {
  return left.length === right.length && left.every(value => right.includes(value));
}

function fail(message) {
  throw new Error(message);
}
