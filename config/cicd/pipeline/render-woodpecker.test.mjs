import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  ciPipeline,
  pipelineProfileForEnvironment,
  requiredTaskIds,
  taskById,
  taskCommand,
  taskUsesAffectedExecution,
  validatePipelineDefinition,
} from './definition.mjs';
import { renderWoodpeckerPipeline } from './render-woodpecker.mjs';

test('committed Woodpecker workflow is generated from the pipeline definition', () => {
  assert.deepEqual(validatePipelineDefinition(ciPipeline), []);
  const rendered = renderWoodpeckerPipeline(ciPipeline);
  assert.equal(readFileSync(ciPipeline.workflowPath, 'utf8'), rendered);
  assert.equal((rendered.match(/- npm ci$/gm) ?? []).length, 1);
  assert.match(rendered, /ref: \$\{CI_COMMIT_REF\}/);
  assert.match(rendered, /depth: 64/);
  assert.doesNotMatch(rendered, /depth: 0/);
  assert.match(
    rendered,
    /if \[ "\$\$\{CI_PIPELINE_EVENT\}" != "pull_request" \]; then git reset --hard "\$\$\{CI_COMMIT_SHA\}"; fi/,
  );
  assert.match(rendered, /- name: test[\s\S]*?depends_on:\n      - build/);
  assert.match(rendered, /- name: coverage[\s\S]*?depends_on:\n      - build/);
  assert.match(rendered, /- name: typecheck[\s\S]*?depends_on:\n      - build/);
  assert.match(rendered, /- name: governance[\s\S]*?depends_on:\n      - build/);
  assert.match(
    rendered,
    /- name: typecheck-references[\s\S]*?when:\n      - event: push\n        branch: main\n      - event: manual\n        branch: main/,
  );
  assert.match(
    rendered,
    /- name: governance-policy[\s\S]*?- name: typecheck-references\n        optional: true/,
  );
  assert.doesNotMatch(rendered, /GOVERNANCE_RUN_OPENSSF/);
  assert.match(rendered, /- name: governance-policy[\s\S]*?evaluate-pipeline-policy\.mjs --strict/);
});

test('pipeline profiles keep PR and promotion evidence requirements distinct', () => {
  assert.equal(pipelineProfileForEnvironment({ CI_PIPELINE_EVENT: 'pull_request' }).id, 'pr');
  assert.equal(
    pipelineProfileForEnvironment({ CI_PIPELINE_EVENT: 'push', CI_COMMIT_BRANCH: 'main' }).id,
    'promotion',
  );
  assert.equal(
    pipelineProfileForEnvironment({ CI_PIPELINE_EVENT: 'manual', CI_COMMIT_BRANCH: 'feature' }).id,
    'local',
  );
  assert.equal(pipelineProfileForEnvironment({}).id, 'local');
  assert.equal(requiredTaskIds('pr').includes('typecheck-references'), false);
  assert.equal(requiredTaskIds('promotion').includes('typecheck-references'), true);
  assert.equal(requiredTaskIds('pr').includes('branch-flow'), true);
  assert.equal(requiredTaskIds('promotion').includes('branch-flow'), true);
  assert.equal(requiredTaskIds('local').includes('branch-flow'), false);
  assert.equal(ciPipeline.profiles.pr.decisionKind, 'merge_admission');
  assert.equal(ciPipeline.profiles.promotion.decisionKind, 'promotion_admission');
  assert.equal(ciPipeline.profiles.promotion.openSsfEvidenceMaxAgeSeconds, 604800);
  assert.deepEqual(taskCommand(taskById('governance'), ciPipeline.profiles.pr), [
    'node',
    'governance/ci/run-governance-policy-tooling.mjs',
    '--woodpecker',
  ]);
  assert.deepEqual(taskCommand(taskById('governance'), ciPipeline.profiles.promotion), [
    'node',
    'governance/ci/run-governance-policy-tooling.mjs',
    '--woodpecker',
    '--require-live-openssf',
  ]);
  const coverageTask = taskById('coverage');
  const buildTask = taskById('build');
  const fitnessTask = taskById('fitness');
  assert.ok(coverageTask);
  assert.ok(buildTask);
  assert.ok(fitnessTask);
  assert.equal(coverageTask.globalImpactExecution, 'changed-packages');
  assert.equal(taskById('test')?.globalImpactExecution, 'full');
  assert.equal(
    taskUsesAffectedExecution(coverageTask, ciPipeline.profiles.promotion),
    true,
  );
  assert.equal(taskUsesAffectedExecution(buildTask, ciPipeline.profiles.promotion), false);
  assert.equal(
    taskUsesAffectedExecution(coverageTask, ciPipeline.profiles.promotion, 'full'),
    false,
  );
  assert.equal(
    taskUsesAffectedExecution(buildTask, ciPipeline.profiles.promotion, 'affected'),
    true,
  );
  assert.equal(taskUsesAffectedExecution(fitnessTask, ciPipeline.profiles.pr), false);
});

test('pipeline definition rejects duplicate ids and unknown dependencies', () => {
  const invalid = JSON.parse(JSON.stringify(ciPipeline));
  invalid.tasks[2].id = invalid.tasks[0].id;
  invalid.tasks[4].dependsOn = ['missing-task'];

  assert.deepEqual(validatePipelineDefinition(invalid), [
    'task id must be unique: ci-definition',
    'task typecheck has unknown dependency: missing-task',
  ]);
  assert.throws(() => renderWoodpeckerPipeline(invalid), /Invalid CI pipeline definition/);
});
