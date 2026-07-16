#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';

function assertIncludes(text, needle, label, failures) {
  if (!text.includes(needle)) {
    failures.push(`${label} must include: ${needle}`);
  }
}

function stepBlock(text, stepName) {
  const pattern = new RegExp(
    `(^|\\n)\\s*- name: ${stepName}\\n([\\s\\S]*?)(?=\\n\\s*- name: |\\n\\S|$)`,
  );
  return text.match(pattern)?.[0] ?? '';
}

function assertStep(text, stepName, failures) {
  const block = stepBlock(text, stepName);
  if (!block) {
    failures.push(`missing Woodpecker step: ${stepName}`);
  }
  return block;
}

function assertStepIncludes(text, stepName, needle, failures) {
  const block = assertStep(text, stepName, failures);
  if (block && !block.includes(needle)) {
    failures.push(`step ${stepName} must include: ${needle}`);
  }
}

function assertTurboRemoteCacheEnv(text, stepName, failures) {
  const block = assertStep(text, stepName, failures);
  if (!block) return;
  for (const needle of [
    'TURBO_TOKEN:',
    'from_secret: turbo_token',
    'TURBO_TEAM:',
    'from_secret: turbo_team',
  ]) {
    if (!block.includes(needle)) {
      failures.push(`step ${stepName} must include Turborepo Remote Cache env: ${needle}`);
    }
  }
}

function assertOnlyInstallRunsNpmCi(ciWorkflow, failures) {
  const npmCiSteps = [
    ...ciWorkflow.matchAll(/\n\s*- name: ([^\n]+)\n[\s\S]*?(?=\n\s*- name: |\n\S|$)/g),
  ]
    .filter(match => match[0].includes('- npm ci'))
    .map(match => match[1].trim());

  const unexpected = npmCiSteps.filter(step => step !== 'install');
  if (unexpected.length > 0) {
    failures.push(
      `only the install step may run npm ci in ci.yml; found in: ${unexpected.join(', ')}`,
    );
  }
}

function commandExists(command) {
  const result = spawnSync('sh', ['-lc', `command -v ${command}`], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return result.status === 0;
}

function lintWithWoodpeckerCli(filePath, failures, warnings, requireCliLint) {
  if (!commandExists('woodpecker-cli')) {
    const message = 'woodpecker-cli is not installed; skipped provider lint.';
    if (requireCliLint) failures.push(message);
    else warnings.push(message);
    return;
  }

  const result = spawnSync('woodpecker-cli', ['lint', filePath], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (result.status !== 0) {
    failures.push(
      `woodpecker-cli lint failed for ${filePath}: ${result.stderr.trim() || result.stdout.trim() || `exit code ${result.status}`}`,
    );
  }
}

const failures = [];
const warnings = [];
const requireCliLint = process.argv.includes('--require-cli-lint');
const ciWorkflow = await readFile('.woodpecker/ci.yml', 'utf8');
const smokeWorkflow = await readFile('.woodpecker/main-local-smoke.yml', 'utf8');
const runtimeReadinessWorkflow = await readFile(
  '.woodpecker/runtime-component-readiness.yml',
  'utf8',
);

for (const stepName of [
  'install',
  'loop-architecture',
  'quality',
  'fitness',
  'typecheck',
  'test',
  'build',
]) {
  assertStep(ciWorkflow, stepName, failures);
}

assertIncludes(ciWorkflow, 'event: [push, pull_request, manual]', 'ci.yml', failures);
assertStepIncludes(ciWorkflow, 'install', 'image: node:22', failures);
assertStepIncludes(ciWorkflow, 'install', '- npm ci', failures);
assertStepIncludes(ciWorkflow, 'quality', '- install', failures);
assertStepIncludes(ciWorkflow, 'fitness', '- install', failures);
assertStepIncludes(ciWorkflow, 'typecheck', '- quality', failures);
assertStepIncludes(ciWorkflow, 'test', '- typecheck', failures);
assertStepIncludes(ciWorkflow, 'test', '- fitness', failures);
assertStepIncludes(ciWorkflow, 'test', 'node config/ci/scripts/run-test.mjs', failures);
assertStepIncludes(ciWorkflow, 'build', '- test', failures);
assertStepIncludes(ciWorkflow, 'build', '- loop-architecture', failures);
assertStepIncludes(ciWorkflow, 'build', 'node config/ci/scripts/run-build.mjs', failures);
assertOnlyInstallRunsNpmCi(ciWorkflow, failures);

for (const stepName of ['quality', 'fitness', 'typecheck', 'test', 'build']) {
  assertTurboRemoteCacheEnv(ciWorkflow, stepName, failures);
}

assertIncludes(smokeWorkflow, 'event: push', 'main-local-smoke.yml', failures);
assertIncludes(smokeWorkflow, 'branch: main', 'main-local-smoke.yml', failures);
assertIncludes(smokeWorkflow, 'backend: local', 'main-local-smoke.yml', failures);
assertStepIncludes(smokeWorkflow, 'main-local-smoke', 'image: bash', failures);
assertTurboRemoteCacheEnv(smokeWorkflow, 'main-local-smoke', failures);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'node config/ci/scripts/check-local-prerequisites.mjs --profile local-smoke --target macbook-local',
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'node config/ci/scripts/deploy-local-runtime.mjs --target macbook-local --profile runtime-full',
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'node config/ci/scripts/validate-local-deploy-report.mjs --target macbook-local --profile runtime-full',
  failures,
);

assertIncludes(runtimeReadinessWorkflow, 'event: manual', 'runtime-component-readiness.yml', failures);
assertIncludes(runtimeReadinessWorkflow, 'backend: local', 'runtime-component-readiness.yml', failures);
assertStepIncludes(runtimeReadinessWorkflow, 'install', 'image: bash', failures);
assertStepIncludes(runtimeReadinessWorkflow, 'install', '- npm ci', failures);
assertStepIncludes(
  runtimeReadinessWorkflow,
  'plugin-runtime-contract',
  'npm run ci:validate-plugin-runtime:strict',
  failures,
);
assertStepIncludes(
  runtimeReadinessWorkflow,
  'web-readiness',
  'npm run ci:audit-local-smoke:report:strict',
  failures,
);
assertStepIncludes(
  runtimeReadinessWorkflow,
  'components-lite-readiness',
  'npm run ci:audit-components-lite-smoke:report:strict',
  failures,
);
assertStepIncludes(
  runtimeReadinessWorkflow,
  'components-full-readiness',
  'npm run ci:audit-components-full-smoke:report:strict',
  failures,
);
assertStepIncludes(
  runtimeReadinessWorkflow,
  'components-grpc-readiness',
  'npm run ci:audit-components-grpc-smoke:report:strict',
  failures,
);
assertStepIncludes(
  runtimeReadinessWorkflow,
  'tools-ui-readiness',
  'npm run ci:audit-tools-ui-smoke:report:strict',
  failures,
);

lintWithWoodpeckerCli('.woodpecker/ci.yml', failures, warnings, requireCliLint);
lintWithWoodpeckerCli('.woodpecker/main-local-smoke.yml', failures, warnings, requireCliLint);
lintWithWoodpeckerCli(
  '.woodpecker/runtime-component-readiness.yml',
  failures,
  warnings,
  requireCliLint,
);

if (failures.length > 0) {
  for (const failure of failures) {
    console.error(`[validate-woodpecker-workflows] ${failure}`);
  }
  process.exit(1);
}

for (const warning of warnings) {
  console.warn(`[validate-woodpecker-workflows] warning: ${warning}`);
}

console.log('[validate-woodpecker-workflows] ok');
