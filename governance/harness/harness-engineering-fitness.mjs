#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const failures = [];

const harnessEngineeringPackage = 'artifacts/loop-architecture/components/harness-engineering';
const harnessPhaseContractPackage =
  'artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase';
const harnessScriptDir = `${harnessEngineeringPackage}/scripts`;
const githubHookSet =
  'artifacts/agent-loop/work/github-issue-planning/hooks/github-work-item-hook-set.json';
const githubIssuePlanningPackage = 'artifacts/agent-loop/work/github-issue-planning';
const shadowPilotScript = `${githubIssuePlanningPackage}/scripts/check_shadow_pilot_record.py`;
const shadowPilotTest = `${githubIssuePlanningPackage}/scripts/test_check_shadow_pilot_record.py`;
const shadowPilotExample = `${githubIssuePlanningPackage}/examples/github-shadow-pilot-pre-entry.example.json`;
const phaseContractScriptDir = `${harnessPhaseContractPackage}/scripts`;
const phaseVocabularyDir = `${harnessPhaseContractPackage}/vocabularies`;
const selectedPhasePlan = 'docs/plan/harness/phase-transition-stabilization';
const removedHarnessPath = ['resources', 'harness'].join('/');
const removedHarnessScriptSurface = `${removedHarnessPath}/scripts`;
const oldHarnessPlanPath = ['resources', 'plan', 'harness'].join('/');
const oldChatGatewayOperationalPath =
  /apps\/components\/chat-gateway\/(?:dist|src|adapters|application|domain|test|package\.json)/;

main();

function main() {
  assertAbsent(removedHarnessPath);
  assertExists(`${harnessEngineeringPackage}/harness-engineering-governance-structure.md`);
  assertExists(`${harnessPhaseContractPackage}/harness-phase-contract-governance-structure.md`);
  assertPhaseContractSurfacesExist();
  assertExists(harnessScriptDir);
  assertExists(phaseVocabularyDir);
  assertNoModuleLocalFitness();
  assertHarnessScriptsUseCurrentPaths();
  assertHarnessVocabulariesExist();
  assertHookContractSurfacesExist();
  assertShadowPilotSurfacesExist();
  assertPythonCompiles();
  assertHarnessPlanPacketsPass();
  assertPhaseContractChecksPass();
  assertHookContractChecksPass();
  assertShadowPilotChecksPass();
  assertRegistryIncludesHarnessPackages();

  if (failures.length > 0) {
    for (const failure of failures) console.error(`[harness fitness] ${failure}`);
    process.exitCode = 1;
    return;
  }
  console.log('[harness fitness] ok');
}

function assertExists(path) {
  if (!existsSync(resolve(projectRoot, path))) {
    failures.push(`missing required harness path: ${path}`);
  }
}

function assertAbsent(path) {
  if (existsSync(resolve(projectRoot, path))) {
    failures.push(`removed harness path must not exist as a live surface: ${path}`);
  }
}

function assertNoModuleLocalFitness() {
  for (const packageJson of sourceFiles(resolve(projectRoot, 'apps'), file =>
    file.endsWith('package.json'),
  )) {
    const pkg = JSON.parse(readFileSync(packageJson, 'utf8'));
    if (pkg.scripts?.fitness) {
      failures.push(
        `module package must not define local fitness script: ${relative(projectRoot, packageJson)}`,
      );
    }
  }
}

function assertHarnessScriptsUseCurrentPaths() {
  const files = [
    ...sourceFiles(resolve(projectRoot, harnessScriptDir), file => file.endsWith('.py')),
    ...sourceFiles(resolve(projectRoot, phaseContractScriptDir), file => file.endsWith('.py')),
  ];

  for (const file of files) {
    const relativePath = relative(projectRoot, file);
    const text = readFileSync(file, 'utf8');
    if (oldChatGatewayOperationalPath.test(text)) {
      failures.push(`harness script uses old chat-gateway path: ${relativePath}`);
    }
    if (text.includes(oldHarnessPlanPath)) {
      failures.push(`harness script uses old harness plan path: ${relativePath}`);
    }
    if (text.includes(removedHarnessScriptSurface)) {
      failures.push(`harness script references removed script surface: ${relativePath}`);
    }
  }
}

function assertHarnessVocabulariesExist() {
  const required = [
    'phase-agent-capability-vocabulary.json',
    'phase-artifact-integration-vocabulary.json',
    'phase-communication-policy-vocabulary.json',
    'phase-configuration-resolution-vocabulary.json',
    'phase-interruption-vocabulary.json',
    'phase-lifecycle-envelope-vocabulary.json',
    'phase-lifecycle-prompt-run-mapping-vocabulary.json',
    'phase-lifecycle-rollback-vocabulary.json',
    'phase-lifecycle-transition-vocabulary.json',
    'phase-observation-vocabulary.json',
    'phase-pattern-selection-vocabulary.json',
  ];
  for (const name of required) {
    assertExists(`${phaseVocabularyDir}/${name}`);
  }
}

function assertPhaseContractSurfacesExist() {
  for (const path of [
    `${harnessPhaseContractPackage}/README.md`,
    `${harnessPhaseContractPackage}/references/phase-operation-protocol.md`,
    `${harnessPhaseContractPackage}/references/phase-runtime-projection.md`,
    `${harnessPhaseContractPackage}/references/phase-runtime-evidence-policy.md`,
    `${harnessPhaseContractPackage}/examples/phase-runtime-evidence-policy.example.json`,
    `${harnessPhaseContractPackage}/schemas/phase-runtime-evidence-policy.schema.json`,
    `${harnessPhaseContractPackage}/scripts/check_phase_runtime_evidence_policy.py`,
    `${harnessPhaseContractPackage}/scripts/test_check_phase_runtime_evidence_policy.py`,
    `${harnessPhaseContractPackage}/schemas/phase-operation-snapshot.schema.json`,
    `${harnessPhaseContractPackage}/schemas/phase-runtime-observation.schema.json`,
    `${harnessPhaseContractPackage}/schemas/phase-transition-record.schema.json`,
    `${harnessPhaseContractPackage}/schemas/phase-transition-record-v2.schema.json`,
    `${harnessPhaseContractPackage}/templates/phase-execution-plan.md`,
  ]) {
    assertExists(path);
  }
}

function assertHookContractSurfacesExist() {
  for (const path of [
    `${harnessEngineeringPackage}/references/harness-pre-post-hook-contract.md`,
    `${harnessEngineeringPackage}/schemas/harness-hook-set.schema.json`,
    `${harnessScriptDir}/check_harness_hook_set.py`,
    `${harnessScriptDir}/test_check_harness_hook_set.py`,
    'artifacts/gates/hooks/harness-pre-hook/hook.json',
    'artifacts/gates/hooks/harness-post-hook/hook.json',
    githubHookSet,
  ]) {
    assertExists(path);
  }
}

function assertShadowPilotSurfacesExist() {
  for (const path of [
    `${githubIssuePlanningPackage}/references/github-shadow-pilot-protocol.md`,
    `${githubIssuePlanningPackage}/schemas/github-shadow-pilot-record.schema.json`,
    shadowPilotScript,
    shadowPilotTest,
    shadowPilotExample,
    'docs/report/github-work-item-shadow-pilot-pre-entry.md',
  ]) {
    assertExists(path);
  }
}

function assertPythonCompiles() {
  const files = [
    ...sourceFiles(resolve(projectRoot, harnessScriptDir), file => file.endsWith('.py')),
    ...sourceFiles(resolve(projectRoot, phaseContractScriptDir), file => file.endsWith('.py')),
    resolve(projectRoot, shadowPilotScript),
    resolve(projectRoot, shadowPilotTest),
  ].map(file => relative(projectRoot, file));

  if (files.length === 0) {
    failures.push('no harness Python scripts found to compile');
    return;
  }

  const result = spawnSync('python3', ['-m', 'py_compile', ...files], {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    failures.push(`harness Python compilation failed:\n${result.stderr || result.stdout}`);
  }
}

function assertHarnessPlanPacketsPass() {
  const result = spawnSync(
    'python3',
    [`${harnessScriptDir}/check_harness_plan_packets.py`, 'docs/plan/harness', '--strict'],
    {
      cwd: projectRoot,
      encoding: 'utf8',
    },
  );
  if (result.status !== 0) {
    failures.push(`harness plan packet check failed:\n${result.stdout || result.stderr}`);
  }
}

function assertPhaseContractChecksPass() {
  const commands = [
    ['python3', [`${phaseContractScriptDir}/test_phase_operation_decision.py`]],
    ['python3', [`${phaseContractScriptDir}/test_phase_runtime_projection.py`]],
    ['python3', [`${phaseContractScriptDir}/test_phase_transition_record_report.py`]],
    ['python3', [`${phaseContractScriptDir}/test_phase_plan_documents.py`]],
    ['python3', [`${phaseContractScriptDir}/test_check_phase_runtime_evidence_policy.py`]],
    [
      'python3',
      [
        `${phaseContractScriptDir}/check_phase_runtime_evidence_policy.py`,
        '--input',
        `${harnessPhaseContractPackage}/examples/phase-runtime-evidence-policy.example.json`,
        '--strict',
      ],
    ],
    ['node', [`${phaseContractScriptDir}/test_phase_operation_schemas.cjs`]],
    ['python3', [`${phaseContractScriptDir}/check_phase_plan_documents.py`, selectedPhasePlan]],
  ];

  for (const [command, args] of commands) {
    const result = spawnSync(command, args, {
      cwd: projectRoot,
      encoding: 'utf8',
    });
    if (result.status !== 0) {
      failures.push(
        `phase contract check failed (${command} ${args.join(' ')}):\n${
          result.stdout || result.stderr
        }`,
      );
    }
  }
}

function assertHookContractChecksPass() {
  const commands = [
    ['python3', [`${harnessScriptDir}/test_check_harness_hook_set.py`]],
    ['python3', [`${harnessScriptDir}/check_harness_hook_set.py`, githubHookSet, '--strict']],
  ];

  for (const [command, args] of commands) {
    const result = spawnSync(command, args, {
      cwd: projectRoot,
      encoding: 'utf8',
    });
    if (result.status !== 0) {
      failures.push(
        `hook contract check failed (${command} ${args.join(' ')}):\n${
          result.stdout || result.stderr
        }`,
      );
    }
  }
}

function assertShadowPilotChecksPass() {
  const commands = [
    ['python3', [shadowPilotTest]],
    ['python3', [shadowPilotScript, shadowPilotExample, '--strict']],
  ];

  for (const [command, args] of commands) {
    const result = spawnSync(command, args, {
      cwd: projectRoot,
      encoding: 'utf8',
    });
    if (result.status !== 0) {
      failures.push(
        `shadow pilot check failed (${command} ${args.join(' ')}):\n${
          result.stdout || result.stderr
        }`,
      );
    }
  }
}

function assertRegistryIncludesHarnessPackages() {
  const inventory = JSON.parse(
    readFileSync(
      resolve(projectRoot, 'artifacts/loop-architecture/registry/reusable-artifact-inventory.json'),
      'utf8',
    ),
  );
  const sourceMembers = [
    ...(inventory.units ?? []).flatMap(unit => unit.sourceMembers ?? []),
    ...(inventory.unresolvedSourceMembers ?? []),
  ];
  for (const packagePath of [harnessEngineeringPackage, harnessPhaseContractPackage]) {
    if (!sourceMembers.some(member => member.startsWith(`${packagePath}/`))) {
      failures.push(`reusable artifact inventory does not include ${packagePath}/`);
    }
  }
}

function sourceFiles(root, predicate) {
  if (!existsSync(root)) return [];
  const files = [];
  const visit = current => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      if (
        entry.name === 'node_modules' ||
        entry.name === 'dist' ||
        entry.name === '.git' ||
        entry.name === '.tmp'
      ) {
        continue;
      }
      const path = resolve(current, entry.name);
      if (entry.isDirectory()) {
        visit(path);
      } else if (entry.isFile() && predicate(path)) {
        files.push(path);
      }
    }
  };
  visit(root);
  return files;
}
