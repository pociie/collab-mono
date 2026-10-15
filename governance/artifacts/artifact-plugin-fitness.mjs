#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const pluginsRoot = resolve(projectRoot, 'artifacts/plugins');
const agentLoopsRoot = resolve(projectRoot, 'artifacts/agent-loop');
const checkerRegistryRef =
  'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/vocabularies/loop-architecture-checker-registry.json';
const failures = [];
const packageCommands = [];
const requiredManagementCommands = [
  [
    'node',
    'artifacts/agent-loop/management/artifact-plugin-lifecycle/scripts/check_plugin_boundary_assessment.cjs',
  ],
  [
    'node',
    'artifacts/agent-loop/management/artifact-plugin-lifecycle/scripts/test_check_plugin_boundary_assessment.cjs',
  ],
  [
    'python3',
    'artifacts/agent-loop/management/artifact-plugin-lifecycle/scripts/check_artifact_plugin_lifecycle.py',
    '--plugins-root',
    'artifacts/plugins',
    '--request',
    'artifacts/agent-loop/management/artifact-plugin-lifecycle/examples/artifact-plugin-operation-request.example.json',
    '--decision',
    'artifacts/agent-loop/management/artifact-plugin-lifecycle/examples/artifact-plugin-lifecycle-decision.example.json',
  ],
  [
    'python3',
    'artifacts/agent-loop/management/artifact-plugin-lifecycle/scripts/test_check_artifact_plugin_lifecycle.py',
  ],
  [
    'node',
    'artifacts/agent-loop/spec/scripts/check_agent_loops.cjs',
    '--loop',
    'artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml',
  ],
  [
    'node',
    'artifacts/workflows/spec/scripts/check_workflow_composition_v2.cjs',
    'artifacts/workflows/plugin-management/artifact-plugin-lifecycle-round/workflow.json',
  ],
  [
    'python3',
    'artifacts/agent-loop/execution-preparation/plugin-capability-resolution/scripts/check_plugin_capability_resolution.py',
    '--request',
    'artifacts/agent-loop/execution-preparation/plugin-capability-resolution/examples/plugin-capability-resolution-request.example.json',
    '--result',
    'artifacts/agent-loop/execution-preparation/plugin-capability-resolution/examples/plugin-capability-resolution.example.json',
  ],
  [
    'python3',
    'artifacts/agent-loop/execution-preparation/plugin-capability-resolution/scripts/test_check_plugin_capability_resolution.py',
  ],
  [
    'node',
    'artifacts/agent-loop/spec/scripts/check_agent_loops.cjs',
    '--loop',
    'artifacts/agent-loop/execution-preparation/plugin-capability-resolution/loop.yaml',
  ],
  [
    'node',
    'artifacts/workflows/spec/scripts/check_workflow_composition_v2.cjs',
    'artifacts/workflows/execution-preparation/plugin-capability-resolution-round/workflow.json',
  ],
];
const requiredCompatibilityCommands = [
  ['node', 'governance/artifacts/codex-plugin-consumer-compatibility-fitness.mjs'],
  ['node', 'governance/artifacts/test-codex-plugin-consumer-compatibility-fitness.mjs'],
];

if (!existsSync(pluginsRoot)) {
  fail('artifacts/plugins: missing Plugin package root');
  finish();
} else {
  assertNoCentralPluginContractRoots();
  assertNoPluginLocalGeneratedDirectories();
  assertNoNativePluginBackReferences();
  assertNoPluginMaintenanceCheckerRegistration();
  discoverPackageChecks();

  for (const { label, command } of packageCommands) run(label, command);
  for (const command of requiredCompatibilityCommands) run(command[1], command);
  for (const command of requiredManagementCommands) run(command.slice(1, 2).join(' '), command);
  finish();
}

function assertNoPluginMaintenanceCheckerRegistration() {
  const path = resolve(projectRoot, checkerRegistryRef);
  if (!existsSync(path)) {
    fail(`${checkerRegistryRef}: missing Tool Capability Resolution checker registry`);
    return;
  }

  let registry;
  try {
    registry = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    fail(`${checkerRegistryRef}: invalid JSON (${error.message})`);
    return;
  }

  for (const entry of registry.entries ?? []) {
    if (
      entry.ownerPackageRef?.startsWith('artifacts/plugins/') ||
      entry.ownerPackageRef === 'artifacts/agent-loop/management/artifact-plugin-lifecycle' ||
      entry.ownerPackageRef ===
        'artifacts/agent-loop/execution-preparation/plugin-capability-resolution' ||
      entry.checkerId?.startsWith('checker:artifact-plugin')
    ) {
      fail(
        `${checkerRegistryRef}: ${entry.checkerId ?? 'unknown checker'} is Plugin maintenance governance, not a selectable Tool capability`,
      );
    }
  }
}

function assertNoNativePluginBackReferences() {
  for (const path of files(agentLoopsRoot, candidate => candidate.endsWith('/loop.yaml'))) {
    const source = readFileSync(path, 'utf8');
    if (/^pluginRefs\s*:/m.test(source)) {
      fail(
        `${toProjectRef(path)}: native Loops must not reference the Plugin package that projects them; use Plugin Capability Resolution at the Workflow boundary`,
      );
    }
  }
}

function assertNoCentralPluginContractRoots() {
  for (const name of ['spec', 'protocol', 'catalog']) {
    const path = resolve(pluginsRoot, name);
    if (existsSync(path) && files(path, () => true).length > 0) {
      fail(
        `artifacts/plugins/${name}: central Plugin contracts or catalogs are prohibited; keep versioned contracts inside each Plugin package`,
      );
    }
  }
}

function assertNoPluginLocalGeneratedDirectories() {
  for (const path of directories(pluginsRoot)) {
    if (path.split(sep).at(-1) === 'generated') {
      fail(
        `${toProjectRef(path)}: generated runtime state belongs to .collab/memory or sanitized .collab/artifacts evidence`,
      );
    }
  }
}

function discoverPackageChecks() {
  const descriptors = files(pluginsRoot, path => path.endsWith('/artifact-plugin.json'));
  const frontmatters = files(pluginsRoot, path => path.endsWith('/plugin.md'));
  const packageRoots = new Map();

  for (const path of descriptors) packageRoots.set(dirname(path), { descriptor: path });
  for (const path of frontmatters) {
    const packageRoot = dirname(path);
    const current = packageRoots.get(packageRoot) ?? {};
    current.frontmatter = path;
    packageRoots.set(packageRoot, current);
  }

  if (packageRoots.size === 0) {
    fail('artifacts/plugins: at least one independently qualified Plugin package is required');
    return;
  }

  for (const [packageRoot, packageFiles] of [...packageRoots].sort(([left], [right]) =>
    left.localeCompare(right),
  )) {
    const packageRef = toProjectRef(packageRoot);
    const relativeParts = relative(pluginsRoot, packageRoot).split(sep);
    if (relativeParts.length !== 2 || relativeParts.some(part => !part)) {
      fail(`${packageRef}: package path must be artifacts/plugins/<domain>/<plugin-id>`);
    }
    if (!packageFiles.descriptor) {
      fail(`${packageRef}: plugin.md requires an adjacent artifact-plugin.json`);
      continue;
    }
    if (!packageFiles.frontmatter) {
      fail(`${packageRef}: artifact-plugin.json requires an adjacent plugin.md`);
      continue;
    }

    let descriptor;
    try {
      descriptor = JSON.parse(readFileSync(packageFiles.descriptor, 'utf8'));
    } catch (error) {
      fail(`${toProjectRef(packageFiles.descriptor)}: invalid JSON (${error.message})`);
      continue;
    }

    const expectedId = relativeParts.join('/');
    if (descriptor.id !== expectedId) {
      fail(`${packageRef}: descriptor id must match package path (${expectedId})`);
    }

    const evidenceRefs = descriptor.qualification?.evidenceRefs;
    if (!Array.isArray(evidenceRefs)) {
      fail(`${packageRef}: qualification.evidenceRefs must declare package-local checks`);
      continue;
    }

    const checkRefs = evidenceRefs.filter(ref =>
      /\/scripts\/(?:check|validate)[-_][^/]+\.(?:c?js|mjs|py)$/.test(ref),
    );
    const testRefs = evidenceRefs.filter(ref =>
      /\/scripts\/(?:test|spec)[-_][^/]+\.(?:c?js|mjs|py)$/.test(ref),
    );
    if (checkRefs.length === 0) {
      fail(`${packageRef}: qualification evidence must include a package-local checker`);
    }
    if (testRefs.length === 0) {
      fail(`${packageRef}: qualification evidence must include package-local checker tests`);
    }

    for (const ref of [...new Set([...checkRefs, ...testRefs])]) {
      const command = commandForPackageEvidence(ref, packageRoot);
      if (command) packageCommands.push({ label: `${packageRef} ${ref}`, command });
    }
  }
}

function commandForPackageEvidence(ref, packageRoot) {
  if (
    typeof ref !== 'string' ||
    ref.startsWith('/') ||
    ref.includes('\\') ||
    ref.split('/').some(part => part === '.' || part === '..')
  ) {
    fail(`${ref}: package qualification evidence must use a portable repository-relative ref`);
    return null;
  }

  const path = resolve(projectRoot, ref);
  const packagePrefix = `${packageRoot}${sep}`;
  if (!path.startsWith(packagePrefix) || !path.startsWith(resolve(packageRoot, 'scripts') + sep)) {
    fail(`${ref}: Plugin checker and tests must remain inside the package scripts directory`);
    return null;
  }
  if (!existsSync(path) || !statSync(path).isFile()) {
    fail(`${ref}: declared Plugin checker evidence does not exist`);
    return null;
  }

  if (ref.endsWith('.py')) return ['python3', ref];
  if (/\.(?:c?js|mjs)$/.test(ref)) return ['node', ref];
  fail(`${ref}: unsupported Plugin checker runtime`);
  return null;
}

function run(label, command) {
  const result = spawnSync(command[0], command.slice(1), {
    cwd: projectRoot,
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });
  if (result.status !== 0) {
    fail(`${label} failed:\n${[result.stdout, result.stderr].filter(Boolean).join('\n').trim()}`);
  }
}

function directories(root) {
  const result = [];
  visit(root, entry => {
    if (entry.dirent.isDirectory()) result.push(entry.path);
  });
  return result;
}

function files(root, predicate) {
  const result = [];
  visit(root, entry => {
    if (entry.dirent.isFile() && predicate(entry.path.replaceAll('\\', '/'))) {
      result.push(entry.path);
    }
  });
  return result.sort();
}

function visit(root, accept) {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = resolve(root, entry.name);
    accept({ dirent: entry, path });
    if (entry.isDirectory()) visit(path, accept);
  }
}

function toProjectRef(path) {
  return relative(projectRoot, path).replaceAll('\\', '/');
}

function fail(message) {
  failures.push(message);
}

function finish() {
  if (failures.length > 0) {
    for (const failure of failures) console.error(`[artifact plugin fitness] ${failure}`);
    process.exitCode = 1;
  } else {
    console.log('[artifact plugin fitness] ok');
  }
}
