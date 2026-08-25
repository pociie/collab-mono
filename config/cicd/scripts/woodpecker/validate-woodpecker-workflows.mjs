#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { cicdScripts } from '../../script-paths.mjs';

const TURBOREPO_REMOTE_CACHE_WORKFLOW_COMMAND = `node ${cicdScripts.remoteCache.verifyTurborepoRemoteCache} --woodpecker --require-remote-cache`;
const GITHUB_WOODPECKER_STATUS_COMMAND = `node ${cicdScripts.woodpecker.verifyGithubStatus} --strict --required-group pullRequestMerge --require-success --skip-branch-protection --wait-ms 1800000 --poll-ms 15000`;
const GOVERNANCE_POLICY_WORKFLOW_COMMAND =
  'node governance/ci/run-governance-policy-tooling.mjs --woodpecker --require-live-openssf';
const BRANCH_POLICY_WORKFLOW_COMMAND = `node ${cicdScripts.woodpecker.validateBranchFlowPolicy}`;
const CATEGORY_WORKFLOW_CONDITION = `when:
  - event: pull_request
    branch: [integration, main]
  - event: push
    branch: main
  - event: manual`;
const BRANCH_POLICY_WORKFLOW_CONDITION = `when:
  - event: pull_request
    branch: [integration, main]
  - event: push
    branch: [integration, main]`;
const MAIN_WORKFLOW_CONDITION = `when:
  - event: push
    branch: main
  - event: manual
    branch: main`;

const CATEGORY_WORKFLOWS = [
  {
    file: '.woodpecker/ci-loop-architecture.yml',
    step: 'loop-architecture',
    image: 'node:22.22.0-bookworm',
    command: 'python3 artifacts/loop-architecture/scripts/check_loop_architecture.py',
    needsTurboEnv: false,
    needsNpmCi: true,
    cloneIncludes: ['partial: false', 'depth: 0'],
    stepIncludes: [
      'node --version',
      'python3 --version',
      '- npm ci --ignore-scripts',
      'python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/loop-architecture',
      'python3 artifacts/loop-architecture/scripts/check_loop_registry.py',
    ],
  },
  {
    file: '.woodpecker/ci-quality.yml',
    step: 'quality',
    image: 'node:22',
    command: 'node config/cicd/scripts/core/run-quality.mjs',
    needsTurboEnv: true,
    needsNpmCi: true,
  },
  {
    file: '.woodpecker/ci-fitness.yml',
    step: 'fitness',
    image: 'node:22',
    command: 'npm run fitness',
    needsTurboEnv: true,
    needsNpmCi: true,
  },
  {
    file: '.woodpecker/ci-typecheck.yml',
    step: 'typecheck',
    image: 'node:22',
    command: 'node config/cicd/scripts/core/run-typecheck.mjs',
    needsTurboEnv: true,
    needsNpmCi: true,
  },
  {
    file: '.woodpecker/ci-test.yml',
    step: 'test',
    image: 'node:22',
    command: 'node config/cicd/scripts/core/run-test.mjs',
    needsTurboEnv: true,
    needsNpmCi: true,
  },
  {
    file: '.woodpecker/ci-coverage.yml',
    step: 'coverage',
    image: 'node:22',
    command:
      'node config/cicd/scripts/reports/audit-test-coverage-readiness.mjs --require-coverage-gate --strict',
    needsTurboEnv: true,
    needsNpmCi: true,
  },
  {
    file: '.woodpecker/ci-build.yml',
    step: 'build',
    image: 'node:22',
    command: 'node config/cicd/scripts/core/run-build.mjs',
    needsTurboEnv: true,
    needsNpmCi: true,
  },
  {
    file: '.woodpecker/ci-turborepo-remote-cache.yml',
    step: 'turborepo-remote-cache',
    image: 'node:22',
    command: TURBOREPO_REMOTE_CACHE_WORKFLOW_COMMAND,
    needsTurboEnv: true,
    needsNpmCi: true,
    turborepoRemoteCache: true,
  },
  {
    file: '.woodpecker/ci-governance-policy.yml',
    step: 'governance-policy',
    image: 'node:22',
    command: GOVERNANCE_POLICY_WORKFLOW_COMMAND,
    needsTurboEnv: true,
    needsNpmCi: true,
    governancePolicy: true,
  },
];

function assertIncludes(text, needle, label, failures) {
  if (!text.includes(needle)) {
    failures.push(`${label} must include: ${needle}`);
  }
}

function stepBlock(text, stepName) {
  const escapedStepName = stepName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `(^|\\n)\\s*- name: ${escapedStepName}\\n([\\s\\S]*?)(?=\\n\\s*- name: |\\n\\S|$)`,
  );
  return text.match(pattern)?.[0] ?? '';
}

function assertStep(text, stepName, label, failures) {
  const block = stepBlock(text, stepName);
  if (!block) {
    failures.push(`${label} missing Woodpecker step: ${stepName}`);
  }
  return block;
}

function assertStepIncludes(text, stepName, needle, label, failures) {
  const block = assertStep(text, stepName, label, failures);
  if (block && !block.includes(needle)) {
    failures.push(`${label} step ${stepName} must include: ${needle}`);
  }
}

function assertStepCommandSequence(text, stepName, sequence, label, failures) {
  const block = assertStep(text, stepName, label, failures);
  if (!block) return;
  let cursor = 0;
  for (const needle of sequence) {
    const index = block.indexOf(needle, cursor);
    if (index < 0) {
      failures.push(`${label} step ${stepName} must run after previous command: ${needle}`);
      return;
    }
    cursor = index + needle.length;
  }
}

function assertTurboRemoteCacheEnv(text, stepName, label, failures) {
  const block = assertStep(text, stepName, label, failures);
  if (!block) return;
  for (const needle of [
    'TURBO_TOKEN:',
    'from_secret: turbo_token',
    'TURBO_TEAM:',
    'from_secret: turbo_team',
  ]) {
    if (!block.includes(needle)) {
      failures.push(`${label} step ${stepName} must include Turborepo Remote Cache env: ${needle}`);
    }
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
      `woodpecker-cli lint failed for ${filePath}: ${
        result.stderr.trim() || result.stdout.trim() || `exit code ${result.status}`
      }`,
    );
  }
}

const failures = [];
const warnings = [];
const requireCliLint = process.argv.includes('--require-cli-lint');
const workflowTexts = new Map();

async function readWorkflow(filePath) {
  if (!workflowTexts.has(filePath)) {
    workflowTexts.set(filePath, await readFile(filePath, 'utf8'));
  }
  return workflowTexts.get(filePath);
}

for (const workflow of CATEGORY_WORKFLOWS) {
  const text = await readWorkflow(workflow.file);
  assertIncludes(text, CATEGORY_WORKFLOW_CONDITION, workflow.file, failures);
  assertIncludes(text, 'image: woodpeckerci/plugin-git', workflow.file, failures);
  assertIncludes(text, 'lfs: false', workflow.file, failures);
  assertIncludes(text, 'merge-pull-request: true', workflow.file, failures);
  assertIncludes(text, 'git-user-name: woodpecker-ci', workflow.file, failures);
  assertIncludes(text, 'git-user-email: woodpecker-ci@localhost', workflow.file, failures);
  assertIncludes(text, 'backend: docker', workflow.file, failures);
  for (const needle of workflow.cloneIncludes ?? []) {
    assertIncludes(text, needle, workflow.file, failures);
  }
  assertStepIncludes(text, workflow.step, `image: ${workflow.image}`, workflow.file, failures);
  assertStepIncludes(text, workflow.step, workflow.command, workflow.file, failures);
  for (const needle of workflow.stepIncludes ?? []) {
    assertStepIncludes(text, workflow.step, needle, workflow.file, failures);
  }
  if (workflow.needsNpmCi) {
    assertStepIncludes(text, workflow.step, '- npm ci', workflow.file, failures);
  }
  if (workflow.needsTurboEnv) {
    assertTurboRemoteCacheEnv(text, workflow.step, workflow.file, failures);
  }
  if (workflow.governancePolicy) {
    assertGovernancePolicyStep(text, workflow.step, workflow.file, failures);
  }
  if (workflow.turborepoRemoteCache) {
    assertTurborepoRemoteCacheStep(text, workflow.step, workflow.file, failures);
  }
  lintWithWoodpeckerCli(workflow.file, failures, warnings, requireCliLint);
}

const branchPolicyWorkflowPath = '.woodpecker/ci-branch-policy.yml';
const branchPolicyWorkflow = await readWorkflow(branchPolicyWorkflowPath);
assertIncludes(
  branchPolicyWorkflow,
  BRANCH_POLICY_WORKFLOW_CONDITION,
  branchPolicyWorkflowPath,
  failures,
);
assertIncludes(
  branchPolicyWorkflow,
  'image: woodpeckerci/plugin-git',
  branchPolicyWorkflowPath,
  failures,
);
assertIncludes(branchPolicyWorkflow, 'lfs: false', branchPolicyWorkflowPath, failures);
assertIncludes(
  branchPolicyWorkflow,
  'merge-pull-request: true',
  branchPolicyWorkflowPath,
  failures,
);
assertIncludes(
  branchPolicyWorkflow,
  'git-user-name: woodpecker-ci',
  branchPolicyWorkflowPath,
  failures,
);
assertIncludes(
  branchPolicyWorkflow,
  'git-user-email: woodpecker-ci@localhost',
  branchPolicyWorkflowPath,
  failures,
);
assertIncludes(branchPolicyWorkflow, 'backend: docker', branchPolicyWorkflowPath, failures);
assertStepIncludes(
  branchPolicyWorkflow,
  'branch-policy',
  'image: node:22',
  branchPolicyWorkflowPath,
  failures,
);
assertStepIncludes(
  branchPolicyWorkflow,
  'branch-policy',
  'GITHUB_AUTH_TOKEN:',
  branchPolicyWorkflowPath,
  failures,
);
assertStepIncludes(
  branchPolicyWorkflow,
  'branch-policy',
  'from_secret: github_token',
  branchPolicyWorkflowPath,
  failures,
);
assertStepIncludes(
  branchPolicyWorkflow,
  'branch-policy',
  BRANCH_POLICY_WORKFLOW_COMMAND,
  branchPolicyWorkflowPath,
  failures,
);
lintWithWoodpeckerCli(branchPolicyWorkflowPath, failures, warnings, requireCliLint);

const smokeWorkflowPath = '.woodpecker/main-local-smoke.yml';
const smokeWorkflow = await readWorkflow(smokeWorkflowPath);
assertIncludes(smokeWorkflow, MAIN_WORKFLOW_CONDITION, smokeWorkflowPath, failures);
assertIncludes(smokeWorkflow, 'skip_clone: true', smokeWorkflowPath, failures);
assertStepIncludes(smokeWorkflow, 'main-local-smoke', 'when:', smokeWorkflowPath, failures);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'CI_COMMIT_BRANCH',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'CI_PIPELINE_EVENT',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'Skipping main-local-smoke for event',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  '[ "${CI_PIPELINE_EVENT:-}" != "manual" ]',
  smokeWorkflowPath,
  failures,
);
assertIncludes(smokeWorkflow, 'backend: local', smokeWorkflowPath, failures);
assertStepIncludes(smokeWorkflow, 'main-local-smoke', 'image: bash', smokeWorkflowPath, failures);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'COLLAB_GITHUB_TOKEN:',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'COLLAB_LOCAL_DEPLOY_ROOT:',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  '$${COLLAB_GITHUB_TOKEN',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  '$${COLLAB_LOCAL_DEPLOY_ROOT',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'Missing github_token secret',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'Missing local_deploy_root secret',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(smokeWorkflow, 'main-local-smoke', 'GIT_ASKPASS', smokeWorkflowPath, failures);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'git -c credential.helper= fetch --depth 1 origin',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'git -c credential.helper= clone --no-checkout --depth 1 --filter=blob:none --single-branch --branch "${CI_COMMIT_BRANCH}"',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'git -C "$${deploy_root}" -c credential.helper= fetch --depth 1 origin',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'cd "$${COLLAB_LOCAL_DEPLOY_ROOT}"',
  smokeWorkflowPath,
  failures,
);
assertTurboRemoteCacheEnv(smokeWorkflow, 'main-local-smoke', smokeWorkflowPath, failures);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'from_secret: github_token',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  GITHUB_WOODPECKER_STATUS_COMMAND,
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'node config/cicd/scripts/local-smoke/check-local-prerequisites.mjs --profile local-smoke --target macbook-local',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'node config/cicd/scripts/local-smoke/run-main-local-smoke.mjs --target macbook-local --profile runtime-full --mode deploy-local',
  smokeWorkflowPath,
  failures,
);
assertStepIncludes(
  smokeWorkflow,
  'main-local-smoke',
  'node config/cicd/scripts/report-validation/validate-main-local-smoke-report.mjs --target macbook-local --profile runtime-full',
  smokeWorkflowPath,
  failures,
);
lintWithWoodpeckerCli(smokeWorkflowPath, failures, warnings, requireCliLint);

const runtimeReadinessWorkflowPath = '.woodpecker/runtime-component-readiness.yml';
const runtimeReadinessWorkflow = await readWorkflow(runtimeReadinessWorkflowPath);
assertIncludes(runtimeReadinessWorkflow, 'event: manual', runtimeReadinessWorkflowPath, failures);
assertIncludes(
  runtimeReadinessWorkflow,
  'image: woodpeckerci/plugin-git',
  runtimeReadinessWorkflowPath,
  failures,
);
assertIncludes(runtimeReadinessWorkflow, 'lfs: false', runtimeReadinessWorkflowPath, failures);
assertIncludes(runtimeReadinessWorkflow, 'backend: local', runtimeReadinessWorkflowPath, failures);
assertStepCommandSequence(
  runtimeReadinessWorkflow,
  'install',
  ['node --version', 'npm --version', 'npm ci'],
  runtimeReadinessWorkflowPath,
  failures,
);
for (const stepName of [
  'plugin-runtime-contract',
  'web-readiness',
  'components-lite-readiness',
  'components-full-readiness',
  'components-grpc-readiness',
  'tools-ui-readiness',
]) {
  assertStepIncludes(
    runtimeReadinessWorkflow,
    stepName,
    'depends_on:',
    runtimeReadinessWorkflowPath,
    failures,
  );
  assertStepIncludes(
    runtimeReadinessWorkflow,
    stepName,
    '- install',
    runtimeReadinessWorkflowPath,
    failures,
  );
}
lintWithWoodpeckerCli(runtimeReadinessWorkflowPath, failures, warnings, requireCliLint);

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

function assertGovernancePolicyStep(text, stepName, label, failures) {
  for (const needle of [
    'GITHUB_AUTH_TOKEN:',
    'from_secret: github_token',
    'GOVERNANCE_RUN_OPENSSF:',
    "GOVERNANCE_RUN_OPENSSF: '1'",
    'GOVERNANCE_REQUIRE_POLICY_CLI:',
    "GOVERNANCE_REQUIRE_POLICY_CLI: '1'",
    'GOVERNANCE_OPENSSF_RUN_CONTEXT:',
    "GOVERNANCE_OPENSSF_RUN_CONTEXT: 'woodpecker'",
    GOVERNANCE_POLICY_WORKFLOW_COMMAND,
  ]) {
    assertStepIncludes(text, stepName, needle, label, failures);
  }
  assertStepCommandSequence(text, stepName, [GOVERNANCE_POLICY_WORKFLOW_COMMAND], label, failures);
}

function assertTurborepoRemoteCacheStep(text, stepName, label, failures) {
  for (const needle of [
    TURBOREPO_REMOTE_CACHE_WORKFLOW_COMMAND,
    'TURBO_TOKEN:',
    'from_secret: turbo_token',
    'TURBO_TEAM:',
    'from_secret: turbo_team',
  ]) {
    assertStepIncludes(text, stepName, needle, label, failures);
  }
}
