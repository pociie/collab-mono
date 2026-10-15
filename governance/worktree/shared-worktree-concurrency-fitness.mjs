#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const failures = [];

const refs = {
  agents: 'AGENTS.md',
  loop: 'artifacts/agent-loop/work/shared-worktree-coordination/loop.yaml',
  governanceStructure:
    'artifacts/agent-loop/work/shared-worktree-coordination/shared-worktree-coordination-governance-structure.md',
  preflight:
    'artifacts/agent-loop/work/shared-worktree-coordination/scripts/shared_worktree_preflight.py',
  preflightSchema:
    'artifacts/agent-loop/work/shared-worktree-coordination/schemas/shared-worktree-preflight.schema.json',
  settlement:
    'artifacts/agent-loop/work/shared-worktree-coordination/scripts/worktree_settlement.py',
  settlementSchema:
    'artifacts/agent-loop/work/shared-worktree-coordination/schemas/worktree-settlement.schema.json',
  claimRegistry:
    'artifacts/agent-loop/work/shared-worktree-coordination/scripts/worktree_claim_registry.py',
  planner: 'artifacts/agent-loop/work/issue-worktree-orchestration/scripts/bounded_lane_planner.py',
  plannerSchema:
    'artifacts/agent-loop/work/issue-worktree-orchestration/schemas/bounded-lane-plan-input.schema.json',
  sourceRubric: 'artifacts/plugins/tooling/source-collaboration/plugin-use-rubric.json',
  sourceProfile:
    'artifacts/plugins/tooling/source-collaboration/skills/operate-source-collaboration-tools/references/source-collaboration-capability-profile.md',
  workspaceRubric: 'artifacts/plugins/tooling/workspace-agent-operations/plugin-use-rubric.json',
  workspaceProfile:
    'artifacts/plugins/tooling/workspace-agent-operations/skills/operate-workspace-agent-tools/references/workspace-agent-capability-profile.md',
  containerRubric: 'artifacts/plugins/tooling/container-build-delivery/plugin-use-rubric.json',
  containerProfile:
    'artifacts/plugins/tooling/container-build-delivery/skills/operate-container-build-tools/references/container-build-capability-profile.md',
};

const sources = Object.fromEntries(Object.entries(refs).map(([id, ref]) => [id, read(ref)]));

requireFragments('agents', [
  'atomic scoped claim per writer',
  'Conflict-free writers may share a verified worktree',
  'serialize Git index/ref',
]);
requireFragments('loop', [
  'default: task_root_scoped_writers',
  'shared_disjoint_writers',
  'conflict_graph_and_runtime_backpressure',
  'serializedEffectClasses:',
]);
requireFragments('governanceStructure', [
  '## Policy Conflict Inventory',
  'one writer for the entire worktree',
  'delegated_single_writer',
]);
forbidFragments('loop', ['sharedWriterLimit:', 'chatSessionWriterLimit:']);

requireFragments('preflight', [
  'allow_disjoint_writer',
  'deny_read_write_overlap',
  'deny_resource_overlap',
  'require_shared_resource_serialization',
  'generatedOutputGroups',
  'toolEffectClass',
]);
requireFragments('settlement', [
  'allow_disjoint_writer',
  'require_shared_resource_serialization',
  'read_write_conflict',
  'mutable_resources',
  'generated_output_groups',
]);
requireFragments('claimRegistry', [
  'readWriteConflicts',
  'resourceConflicts',
  'generatedOutputConflicts',
  'shared_disjoint_writers',
]);
requireFragments('planner', ['allowDisjointWriters', 'scoped_dirty']);
forbidFragments('plannerSchema', ['sourceWritersRequireIsolationWhenConcurrent']);

assertSchemaVersion('preflightSchema', 5);
assertSchemaVersion('settlementSchema', 4);
assertSchemaFields('preflightSchema', [
  'readPaths',
  'writePaths',
  'conflictDomains',
  'mutableResources',
  'generatedOutputGroups',
  'toolEffectClass',
]);
assertSchemaFields('settlementSchema', [
  'readPaths',
  'writePaths',
  'conflictDomains',
  'mutableResources',
  'generatedOutputGroups',
  'toolEffectClass',
]);

assertRubricAxes('sourceRubric', [
  'scope_collision',
  'tool_effect_concurrency',
  'dirty_state_attribution',
]);
assertRubricAxes('workspaceRubric', [
  'source_scope_admission',
  'placement_collision',
  'shared_effect_serialization',
]);
assertRubricAxes('containerRubric', [
  'build_resource_claim',
  'generated_output_boundary',
  'shared_effect_serialization',
]);
requireFragments('sourceProfile', [
  '`path_scoped_write`',
  '`generated_scoped_write`',
  '`git_index_write`',
  '`git_ref_write`',
  '`workspace_global_write`',
  '`external_effect`',
]);
requireFragments('workspaceProfile', [
  'does not grant a global writer lease',
  'multiple disjoint scoped claims',
]);
requireFragments('containerProfile', [
  '`generated_scoped_write`',
  'Different worktrees and source paths do not prove those',
]);

const obsoletePolicyFragments = [
  'one physical checkout has one current writer',
  'route a known disjoint writer to a child',
  'concurrent source writers require isolated child worktrees',
  'direct shared-checkout writes remain denied',
];
for (const id of ['agents', 'loop', 'preflight', 'settlement', 'planner']) {
  forbidFragments(id, obsoletePolicyFragments);
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`[shared-worktree concurrency fitness] ${failure}`);
  process.exitCode = 1;
} else {
  console.log('[shared-worktree concurrency fitness] ok');
}

function read(ref) {
  const path = resolve(projectRoot, ref);
  if (!existsSync(path)) {
    failures.push(`${ref}: missing required owner or projection`);
    return '';
  }
  return readFileSync(path, 'utf8');
}

function requireFragments(id, fragments) {
  for (const fragment of fragments) {
    if (!sources[id].includes(fragment))
      failures.push(`${refs[id]}: missing required contract fragment ${JSON.stringify(fragment)}`);
  }
}

function forbidFragments(id, fragments) {
  for (const fragment of fragments) {
    if (sources[id].toLowerCase().includes(fragment.toLowerCase()))
      failures.push(`${refs[id]}: retains obsolete policy fragment ${JSON.stringify(fragment)}`);
  }
}

function parseJson(id) {
  try {
    return JSON.parse(sources[id]);
  } catch (error) {
    failures.push(`${refs[id]}: invalid JSON (${error.message})`);
    return null;
  }
}

function assertSchemaVersion(id, version) {
  const schema = parseJson(id);
  if (!schema) return;
  const serialized = JSON.stringify(schema);
  if (!serialized.includes(`\"schemaVersion\"`) || !serialized.includes(String(version)))
    failures.push(`${refs[id]}: schema version ${version} is not represented`);
}

function assertSchemaFields(id, fields) {
  const schema = parseJson(id);
  if (!schema) return;
  const serialized = JSON.stringify(schema);
  for (const field of fields)
    if (!serialized.includes(`\"${field}\"`))
      failures.push(`${refs[id]}: missing conflict field ${field}`);
}

function assertRubricAxes(id, expected) {
  const rubric = parseJson(id);
  if (!rubric) return;
  if (rubric.scoringPolicy !== 'non_compensatory_axes')
    failures.push(`${refs[id]}: rubric must remain non_compensatory_axes`);
  const axes = new Set((rubric.mandatoryCriteria ?? []).map(item => item.id));
  for (const axis of expected)
    if (!axes.has(axis)) failures.push(`${refs[id]}: missing mandatory rubric axis ${axis}`);
}
