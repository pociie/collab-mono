#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const projectRoot = resolve('.');
const ignoredSegments = new Set([
  '.collab',
  '.git',
  '.turbo',
  'coverage',
  'dist',
  'node_modules',
]);
const failures = [];

const rootManifest = readJson('package.json');
const rootManifestSource = readFileSync(join(projectRoot, 'package.json'), 'utf8');
const rootManifestKeyOrder = rootManifestSource
  .match(/^\s{2}"([^"]+)":/gm)
  ?.map(line => line.match(/"([^"]+)"/)?.[1])
  .filter(Boolean);
const workspaceDirs = rootManifest.workspaces ?? [];
const workspaceDirSet = new Set(workspaceDirs);
const packageManifests = findPackageManifests(projectRoot).map(file => {
  const relativePath = relative(projectRoot, file);
  return {
    file: relativePath,
    dir: dirname(relativePath) === '.' ? '.' : dirname(relativePath),
    manifest: readJson(relativePath),
  };
});
const workspaceManifests = packageManifests.filter(pkg => pkg.dir !== '.');
const packageNames = new Set(packageManifests.map(pkg => pkg.manifest.name).filter(Boolean));
const expectedRootManifestKeys = [
  'name',
  'version',
  'private',
  'type',
  'engines',
  'workspaces',
  'scripts',
  'devDependencies',
  'overrides',
  'packageManager',
];
const expectedRootCoreScripts = [
  'build',
  'typecheck',
  'test',
  'lint',
  'lint:fix',
  'format',
  'format:check',
  'fitness',
];

assertWorkspaceCoverage();
assertRootScriptReferences();
assertMakefileScriptReferences();
assertPackageLockShape();
assertRootManifestShape();
assertPackageRoleShape();
assertConfigPackageShape();
assertRuntimeCompositionAppShape();

if (failures.length > 0) {
  console.error('[package manifest] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('[package manifest] ok');

function assertWorkspaceCoverage() {
  if (!Array.isArray(rootManifest.workspaces)) {
    failures.push('package.json: root workspaces must be an array.');
    return;
  }

  for (const workspace of workspaceDirs) {
    if (!existsSync(join(projectRoot, workspace, 'package.json'))) {
      failures.push(`package.json: workspace does not contain package.json: ${workspace}`);
    }
  }

  for (const pkg of workspaceManifests) {
    if (!workspaceDirSet.has(pkg.dir)) {
      failures.push(`${pkg.file}: package directory is missing from root workspaces`);
    }
  }

  const duplicates = workspaceDirs.filter(
    (workspace, index) => workspaceDirs.indexOf(workspace) !== index,
  );
  for (const duplicate of new Set(duplicates)) {
    failures.push(`package.json: duplicate workspace entry: ${duplicate}`);
  }
}

function assertRootScriptReferences() {
  for (const [scriptName, script] of Object.entries(rootManifest.scripts ?? {})) {
    for (const match of script.matchAll(/--filter=([^\s]+)/g)) {
      const filter = match[1].replace(/\.\.\.$/, '');
      if (filter.startsWith('@') && !packageNames.has(filter)) {
        failures.push(`package.json scripts.${scriptName}: unknown turbo filter package ${filter}`);
      }
    }

    for (const match of script.matchAll(/(?:^|&&|\s)cd\s+([^\s&]+)/g)) {
      if (!existsSync(join(projectRoot, match[1]))) {
        failures.push(`package.json scripts.${scriptName}: cd target does not exist: ${match[1]}`);
      }
    }

    for (const match of script.matchAll(/npm\s+--workspace\s+([^\s]+)\s+run/g)) {
      const workspaceName = match[1];
      if (!packageNames.has(workspaceName)) {
        failures.push(`package.json scripts.${scriptName}: unknown npm workspace ${workspaceName}`);
      }
    }
  }
}

function assertMakefileScriptReferences() {
  const makefilePath = join(projectRoot, 'Makefile');
  if (!existsSync(makefilePath)) return;

  const makefile = readFileSync(makefilePath, 'utf8');
  const scriptNames = new Set(Object.keys(rootManifest.scripts ?? {}));
  for (const match of makefile.matchAll(/npm run ([^\s]+)/g)) {
    const scriptName = match[1].replace(/^['"]|['"]$/g, '');
    if (!scriptNames.has(scriptName)) {
      failures.push(`Makefile: references missing root npm script ${scriptName}`);
    }
  }
}

function assertPackageLockShape() {
  const lockPath = join(projectRoot, 'package-lock.json');
  if (!existsSync(lockPath)) return;

  const lock = readJson('package-lock.json');
  const lockedRootWorkspaces = lock.packages?.['']?.workspaces ?? [];
  if (JSON.stringify(lockedRootWorkspaces) !== JSON.stringify(workspaceDirs)) {
    failures.push('package-lock.json: root workspace list must match package.json workspaces');
  }

  for (const [key, value] of Object.entries(lock.packages ?? {})) {
    if (value?.extraneous) {
      failures.push(`package-lock.json: extraneous package entry must be removed: ${key}`);
    }
  }

  for (const pkg of workspaceManifests) {
    if (!lock.packages?.[pkg.dir]) {
      failures.push(`package-lock.json: missing workspace package entry ${pkg.dir}`);
    }
    const linkKey = `node_modules/${pkg.manifest.name}`;
    if (!lock.packages?.[linkKey]?.link) {
      failures.push(`package-lock.json: missing workspace link entry ${linkKey}`);
    }
  }
}

function assertRootManifestShape() {
  assertArrayEquals(
    'package.json: root top-level fields must follow the package manifest contract order',
    rootManifestKeyOrder,
    expectedRootManifestKeys,
  );

  assertArrayPrefix(
    'package.json: root scripts must start with repository core commands',
    Object.keys(rootManifest.scripts ?? {}),
    expectedRootCoreScripts,
  );

  if (rootManifest.private !== true) {
    failures.push('package.json: root manifest must stay private');
  }

  if (rootManifest.packageManager !== 'npm@10.9.2') {
    failures.push('package.json: packageManager must stay pinned to npm@10.9.2');
  }

  if (rootManifest.dependencies) {
    failures.push('package.json: runtime dependencies belong to workspace package manifests');
  }

  for (const field of ['peerDependencies', 'optionalDependencies']) {
    if (rootManifest[field]) {
      failures.push(`package.json: ${field} must not be declared at the repository root`);
    }
  }
}

function assertArrayEquals(label, actual, expected) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    failures.push(`${label}: expected ${expected.join(', ')}`);
  }
}

function assertArrayPrefix(label, actual, expectedPrefix) {
  const actualPrefix = actual.slice(0, expectedPrefix.length);
  if (JSON.stringify(actualPrefix) !== JSON.stringify(expectedPrefix)) {
    failures.push(`${label}: expected ${expectedPrefix.join(', ')}`);
  }
}

function assertPackageRoleShape() {
  for (const pkg of workspaceManifests) {
    const { manifest } = pkg;
    const isPrivate = manifest.private === true;
    const hasExports = Boolean(manifest.exports);
    const hasMain = Boolean(manifest.main);
    const hasTypes = Boolean(manifest.types);

    if (!isPrivate && !hasExports) {
      failures.push(`${pkg.file}: public workspace packages must declare package.json exports`);
    }

    if (!isPrivate && hasMain && !hasTypes) {
      failures.push(`${pkg.file}: public package with main must also declare types`);
    }

    if (isRuntimeOnlyApp(pkg) && !isPrivate) {
      failures.push(`${pkg.file}: runtime-only app package must be private`);
    }
  }
}

function assertConfigPackageShape() {
  const pkg = packageForDir('config');
  if (!pkg) {
    failures.push('config/package.json: @collab/config workspace package is required');
    return;
  }

  const { manifest } = pkg;
  const expectedExports = {
    './formatting': './formatting/prettier.config.js',
    './linting': './linting/eslint.config.js',
    './linting/react-app': './linting/react-app.config.js',
    './linting/rules/*': './linting/rules/*.js',
  };

  if (manifest.name !== '@collab/config') {
    failures.push(`${pkg.file}: config package must be named @collab/config`);
  }

  if (manifest.private !== true) {
    failures.push(`${pkg.file}: config package must stay private`);
  }

  for (const field of [
    'main',
    'types',
    'scripts',
    'dependencies',
    'devDependencies',
    'peerDependencies',
  ]) {
    if (manifest[field]) {
      failures.push(`${pkg.file}: private config package must not declare ${field}`);
    }
  }

  assertObjectEquals(pkg, 'exports', manifest.exports, expectedExports);
}

function assertRuntimeCompositionAppShape() {
  const apps = [
    {
      dir: 'apps/components/generic-sub-domain/admin',
      name: '@collab/app-admin',
    },
    {
      dir: 'apps/components/generic-sub-domain/board',
      name: '@collab/app-board',
    },
  ];

  for (const expected of apps) {
    const pkg = packageForDir(expected.dir);
    if (!pkg) {
      failures.push(`${expected.dir}/package.json: runtime composition app package is required`);
      continue;
    }

    const { manifest } = pkg;
    if (manifest.name !== expected.name) {
      failures.push(`${pkg.file}: runtime composition app must be named ${expected.name}`);
    }

    if (manifest.private !== true) {
      failures.push(`${pkg.file}: runtime composition app package must stay private`);
    }

    if (manifest.main !== './dist/main.js') {
      failures.push(`${pkg.file}: runtime composition app main must point to ./dist/main.js`);
    }

    if (manifest.types !== './dist/index.d.ts') {
      failures.push(`${pkg.file}: runtime composition app types must point to ./dist/index.d.ts`);
    }

    assertExportTarget(pkg, '.', './dist/index.js', './dist/index.d.ts');
    assertExportTarget(
      pkg,
      './composition',
      './dist/composition/index.js',
      './dist/composition/index.d.ts',
    );

    for (const scriptName of ['build', 'start', 'serve', 'typecheck']) {
      if (!manifest.scripts?.[scriptName]) {
        failures.push(`${pkg.file}: runtime composition app must declare scripts.${scriptName}`);
      }
    }
  }
}

function isRuntimeOnlyApp(pkg) {
  const { manifest } = pkg;
  if (manifest.exports) return false;
  if (!manifest.name?.startsWith('@collab/app-')) return false;
  return Boolean(manifest.scripts?.start || manifest.scripts?.serve || manifest.scripts?.dev);
}

function assertExportTarget(pkg, key, expectedImport, expectedTypes) {
  const target = pkg.manifest.exports?.[key];
  if (!target || target.import !== expectedImport || target.types !== expectedTypes) {
    failures.push(
      `${pkg.file}: exports.${key} must expose import ${expectedImport} and types ${expectedTypes}`,
    );
  }
}

function assertObjectEquals(pkg, field, actual, expected) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    failures.push(`${pkg.file}: ${field} must match the configured private package surface`);
  }
}

function packageForDir(dir) {
  return packageManifests.find(pkg => pkg.dir === dir);
}

function readJson(relativePath) {
  return JSON.parse(readFileSync(join(projectRoot, relativePath), 'utf8'));
}

function findPackageManifests(root) {
  return visit(root).filter(file => file.endsWith('package.json'));
}

function visit(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (ignoredSegments.has(entry.name)) return [];
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return visit(path);
    if (!entry.isFile()) return [];
    return [path];
  });
}
