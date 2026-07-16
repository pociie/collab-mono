#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const failures = [];

runCommand('module names', ['node', 'fitness/governance/module-boundaries/module-naming-fitness.mjs']);
runCommand('package names', ['node', 'fitness/governance/module-boundaries/package-naming-fitness.mjs']);
runCommand('feature public imports', ['node', 'fitness/governance/public-surfaces/feature-public-import-fitness.mjs']);
runCommand('feature composition surfaces', ['node', 'fitness/governance/public-surfaces/feature-composition-surface-fitness.mjs']);
runCommand('hexagonal structure', ['node', 'fitness/governance/hexagonal-architecture/hexagonal-structure-fitness.mjs']);
runCommand('layer dependency', ['node', 'fitness/governance/hexagonal-architecture/layer-dependency-fitness.mjs']);
runCommand('composition boundary', ['node', 'fitness/governance/hexagonal-architecture/composition-boundary-fitness.mjs']);
runCommand('chat gateway port boundary', ['node', 'fitness/governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs']);
runCommand('web fitness', ['node', 'fitness/governance/web/web-fitness.mjs']);
runCommand('environment secret boundary', ['node', 'fitness/governance/environment/env-secret-boundary-fitness.mjs']);
runCommand('Vercel env ownership', ['node', 'fitness/governance/environment/vercel-env-ownership-fitness.mjs']);

assertNoModulePackageFitnessScripts();
assertNoModuleLocalFitnessFiles();
assertNoApplicationSocketEmit();
assertNoFeatureApplicationTestFiles();
assertAgentRuntimeApplicationTimePrimitivesStayInCollaborators();
assertNoAgentRuntimeUseCaseTimerPrimitives();
assertNoAgentRuntimePerRunCollaboratorFactories();
assertRefactorFitnessUsesRootGovernance();

if (failures.length > 0) {
  for (const failure of failures) console.error(`[governance fitness] ${failure}`);
  process.exitCode = 1;
} else {
  console.log('[governance fitness] ok');
}

function runCommand(label, command) {
  const result = spawnSync(command[0], command.slice(1), {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    failures.push(`${label} failed:\n${[result.stdout, result.stderr].filter(Boolean).join('\n').trim()}`);
  }
}

function assertNoModulePackageFitnessScripts() {
  for (const packageJson of sourceFiles(projectRoot, file => file.endsWith('package.json'))) {
    const relativePath = relative(projectRoot, packageJson);
    if (relativePath === 'package.json') continue;
    const pkg = JSON.parse(readFileSync(packageJson, 'utf8'));
    if (pkg.scripts?.fitness) {
      failures.push(`${relativePath} must not define a module-local fitness script.`);
    }
  }
}

function assertNoModuleLocalFitnessFiles() {
  const allowedPrefix = `${resolve(projectRoot, 'fitness/governance')}/`;
  const roots = [
    'apps',
    'engine',
    'features',
    'services',
  ];
  for (const root of roots) {
    for (const fitnessFile of sourceFiles(resolve(projectRoot, root), file => (
      file.includes('/fitness/') && file.endsWith('.mjs')
    ))) {
      if (fitnessFile.startsWith(allowedPrefix)) continue;
      failures.push(`module-local fitness file must move under fitness/governance: ${relative(projectRoot, fitnessFile)}`);
    }
  }
}

function assertNoApplicationSocketEmit() {
  const files = sourceFiles(resolve(projectRoot, 'apps/components/chat-gateway/application'), file => (
    file.endsWith('.ts') && !file.endsWith('.test.ts')
  ));
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    if (/client\.emit|ctx\.client\.emit/.test(text)) {
      failures.push(`application layer must publish through ports, not Socket.IO emit: ${relative(projectRoot, file)}`);
    }
  }
}

function assertNoFeatureApplicationTestFiles() {
  const files = sourceFiles(resolve(projectRoot, 'features'), file => (
    file.includes('/application/use-cases/') && file.endsWith('.test.ts')
  ));
  for (const file of files) {
    failures.push(`feature application use-case tests must live under the feature test directory: ${relative(projectRoot, file)}`);
  }
}

function assertAgentRuntimeApplicationTimePrimitivesStayInCollaborators() {
  const allowed = new Set([
    'core-domain/agent-runtime/application/runtime-clock.ts',
    'core-domain/agent-runtime/application/workflow-plan-generation-attempt-delay.ts',
  ]);
  const files = sourceFiles(resolve(projectRoot, 'core-domain/agent-runtime/application'), file => (
    file.endsWith('.ts') && !file.endsWith('.test.ts')
  ));
  for (const file of files) {
    const relativePath = relative(projectRoot, file);
    if (allowed.has(relativePath)) continue;

    const text = readFileSync(file, 'utf8');
    if (/\bDate\.now\s*\(|\bnew\s+Date\s*\(|\bsetTimeout\s*\(/.test(text)) {
      failures.push(
        `agent-runtime application time primitives must stay in dedicated collaborators: ${relativePath}`,
      );
    }
  }
}

function assertNoAgentRuntimeUseCaseTimerPrimitives() {
  const files = sourceFiles(resolve(projectRoot, 'core-domain/agent-runtime/application/use-cases'), file => (
    file.endsWith('-use-case.ts')
  ));
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    if (/\bsetTimeout\s*\(/.test(text)) {
      failures.push(
        `agent-runtime use-cases must delegate timer primitives to collaborators: ${relative(projectRoot, file)}`,
      );
    }
  }
}

function assertNoAgentRuntimePerRunCollaboratorFactories() {
  const files = sourceFiles(resolve(projectRoot, 'core-domain/agent-runtime/application/use-cases'), file => (
    file.endsWith('-use-case.ts')
  ));
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    if (/\b[A-Za-z0-9_]+ForRun\s*\(/.test(text)) {
      failures.push(
        `agent-runtime use-case collaborators must be selected during construction, not per run: ${relative(projectRoot, file)}`,
      );
    }
  }
}

function assertRefactorFitnessUsesRootGovernance() {
  const scriptPath = 'fitness/governance/refactor-coupling/refactor-coupling-fitness.mjs';
  const script = readFileSync(resolve(projectRoot, scriptPath), 'utf8');
  if (/features\/[^'"]+\/fitness|apps\/[^'"]+\/fitness|services\/[^'"]+\/fitness|engine\/[^'"]+\/fitness/.test(script)) {
    failures.push(`${scriptPath} must call root governance fitness, not module-local fitness files.`);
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
      ) continue;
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
