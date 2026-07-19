#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize, relative, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { moduleBoundaries } from '../module-boundaries/module-boundary-map.mjs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outputJson = 'resources/fixtures/metrics/refactor-coupling-report.json';
const outputMarkdown = 'resources/fixtures/metrics/refactor-coupling-report.md';
const governanceOutputJson = '.tmp/governance/refactor-coupling/report.json';
const governanceOutputMarkdown = '.tmp/governance/refactor-coupling/report.md';
const baselinePath = 'resources/fixtures/metrics/refactor-coupling-baseline.json';
const observerPublicJson = 'apps/web/metrix-observer/public/metrics/refactor-coupling-report.json';
const scope = optionValue('--scope') ?? 'all';

const coreModuleKeys = [
  'feature-conversation',
  'feature-agent-runtime',
  'app-chat-gateway',
  'app-web-react',
  'app-metrix-observer',
];

const localBoundaries = discoverModuleBoundaries();

const ignoredDirectoryNames = new Set([
  '.git',
  '.turbo',
  'dist',
  'node_modules',
  'coverage',
  'rag_storage',
]);
const sourceExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs']);
const importPattern =
  /\b(import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const generatedSourcePatterns = [/\/design-system\/app\/assets\/.+\.(?:js|jsx|mjs)$/];

main();

function main() {
  const modules = modulesForScope(scope);
  const files = modules.flatMap(module => collectSourceFiles(module.currentPath));
  const fileSet = new Set(files);
  const importsByFile = new Map(files.map(file => [file, parseImports(file)]));
  const edges = [];

  for (const [fromFile, imports] of importsByFile) {
    for (const imported of imports) {
      const edge = edgeForImport({ fromFile, imported, fileSet });
      if (edge) edges.push(edge);
    }
  }

  const fileCycles = detectCycles(
    files,
    edges
      .filter(edge => edge.toFile && edge.fromFile !== edge.toFile)
      .map(edge => [edge.fromFile, edge.toFile]),
  );
  const moduleCycles = detectCycles(
    modules.map(module => module.key),
    edges
      .filter(
        edge =>
          edge.fromModule !== edge.toModule &&
          edge.toModule !== 'external' &&
          edge.toModule !== 'unknown',
      )
      .map(edge => [edge.fromModule, edge.toModule]),
  );
  const violations = edges.filter(
    edge => edge.boundary === 'forbidden_external' || edge.layerViolation,
  );
  const moduleMetrics = modules.map(module =>
    moduleMetric({
      module,
      files: files.filter(file => moduleForFile(file)?.key === module.key),
      edges,
      fileCycles,
      moduleCycles,
      violations,
    }),
  );
  const hotspots = hotspotRecords({
    modules,
    files,
    edges,
    fileCycles,
    moduleCycles,
    violations,
    moduleMetrics,
  });
  const cycles = [
    ...moduleCycles.map(cycle => ({
      kind: 'module',
      modules: cycle,
      files: [],
      severity: 'blocking',
    })),
    ...fileCycles.slice(0, 25).map(cycle => ({
      kind: 'file',
      modules: [...new Set(cycle.map(file => moduleForFile(file)?.key ?? 'unknown'))],
      files: cycle,
      severity: cycle.some(file => /\/domain\//.test(file)) ? 'warning' : 'info',
    })),
  ];
  const baseline = readJsonIfExists(baselinePath);
  const baselineRegressions = baseline ? baselineRegressionsFor(moduleMetrics, baseline) : [];
  const report = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    baseline: baseline
      ? {
          path: baselinePath,
          generatedAt: baseline.generatedAt,
        }
      : undefined,
    summary: {
      ...summaryFor(moduleMetrics, hotspots, cycles),
      baselineRegressionCount: baselineRegressions.length,
    },
    modules: moduleMetrics,
    edges: edges.slice(0, 1000),
    cycles,
    hotspots: [
      ...baselineRegressions.map(regression => ({
        moduleId: regression.moduleId,
        file: regression.moduleId,
        reason: 'fitness_violation',
        severity: regression.severity,
        value: regression.current,
        threshold: regression.previous,
        suggestion: regression.summary,
      })),
      ...hotspots,
    ].slice(0, 100),
    baselineRegressions,
    fitness: [],
    scope,
    references: [
      'https://en.wikipedia.org/wiki/Software_package_metrics',
      'https://learn.microsoft.com/en-us/visualstudio/code-quality/code-metrics-values?view=vs-2022',
      'https://docs.sonarsource.com/sonarqube-server/user-guide/code-metrics/metrics-definition',
      'https://en.wikipedia.org/wiki/Circular_dependency',
      'https://github.com/pahen/madge',
    ],
  };

  ensureDirectory(dirname(absolute(outputJson)));
  writeFileSync(absolute(outputJson), `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(absolute(outputMarkdown), markdownFor(report));
  ensureDirectory(dirname(absolute(governanceOutputJson)));
  writeFileSync(absolute(governanceOutputJson), `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(absolute(governanceOutputMarkdown), markdownFor(report));
  ensureDirectory(dirname(absolute(observerPublicJson)));
  writeFileSync(absolute(observerPublicJson), `${JSON.stringify(report, null, 2)}\n`);
  console.log(`Refactor coupling report written: ${outputJson}`);
  console.log(`Refactor coupling summary written: ${outputMarkdown}`);
  console.log(`Governance refactor coupling report written: ${governanceOutputJson}`);
  console.log(`Metrix observer public report written: ${observerPublicJson}`);
}

function moduleForKey(key) {
  return localBoundaries.find(boundary => boundary.key === key);
}

function moduleForFile(file) {
  const normalizedFile = slash(file);
  return localBoundaries
    .filter(
      boundary =>
        normalizedFile === boundary.currentPath ||
        normalizedFile.startsWith(`${boundary.currentPath}/`),
    )
    .sort((left, right) => right.currentPath.length - left.currentPath.length)[0];
}

function moduleForPackage(specifier) {
  return localBoundaries.find(
    boundary =>
      specifier === boundary.packageName ||
      specifier.startsWith(`${boundary.packageName}/`) ||
      (boundary.deprecatedPackageNames ?? []).some(
        name => specifier === name || specifier.startsWith(`${name}/`),
      ),
  );
}

function discoverModuleBoundaries() {
  const packageJson = readJsonIfExists('package.json') ?? {};
  const workspaces = Array.isArray(packageJson.workspaces) ? packageJson.workspaces : [];
  const officialByPath = new Map(
    moduleBoundaries.map(boundary => [
      boundary.currentPath,
      {
        ...boundary,
        boundarySource: 'module-boundary-map',
        workspaceName: packageNameAt(boundary.currentPath),
        packageScripts: packageScriptsAt(boundary.currentPath),
        hasPackageJson: existsSync(absolute(`${boundary.currentPath}/package.json`)),
      },
    ]),
  );
  for (const workspace of workspaces) {
    if (officialByPath.has(workspace)) continue;
    const packageName = packageNameAt(workspace);
    officialByPath.set(workspace, {
      key: keyForWorkspace(workspace, packageName),
      layer: layerForWorkspace(workspace),
      currentPath: workspace,
      targetPath: workspace,
      packageName,
      deprecatedPackageNames: [],
      boundarySource: 'workspace-discovered',
      workspaceName: packageName,
      packageScripts: packageScriptsAt(workspace),
      hasPackageJson: existsSync(absolute(`${workspace}/package.json`)),
    });
  }
  return [...officialByPath.values()].sort((left, right) =>
    left.currentPath.localeCompare(right.currentPath),
  );
}

function modulesForScope(selectedScope) {
  if (selectedScope === 'core') return coreModuleKeys.map(moduleForKey).filter(Boolean);
  if (selectedScope === 'boundary') {
    return localBoundaries.filter(boundary => boundary.boundarySource === 'module-boundary-map');
  }
  if (selectedScope === 'workspace') {
    return localBoundaries.filter(boundary => boundary.hasPackageJson);
  }
  const explicitModules = optionValues('--module');
  if (explicitModules.length > 0) return explicitModules.map(moduleForKey).filter(Boolean);
  return localBoundaries.filter(boundary => existsSync(absolute(boundary.currentPath)));
}

function keyForWorkspace(workspace, packageName) {
  if (packageName?.startsWith('@collab/')) {
    return packageName.slice('@collab/'.length).replaceAll('/', '-').replaceAll('_', '-');
  }
  return workspace.replaceAll('/', '-').replaceAll('_', '-');
}

function layerForWorkspace(workspace) {
  if (workspace === 'engine') return 'engine';
  if (workspace === 'e2e') return 'test';
  if (workspace.startsWith('features/')) return 'feature';
  if (workspace.startsWith('services/')) return 'service';
  if (workspace.startsWith('apps/components/')) return 'app-service';
  if (workspace === 'apps/web/shared') return 'web-lib';
  if (workspace.startsWith('apps/web/')) return 'web-app';
  return 'workspace';
}

function packageNameAt(workspace) {
  const path = absolute(`${workspace}/package.json`);
  if (!existsSync(path)) return undefined;
  return JSON.parse(readFileSync(path, 'utf8')).name;
}

function packageScriptsAt(workspace) {
  const path = absolute(`${workspace}/package.json`);
  if (!existsSync(path)) return [];
  return Object.keys(JSON.parse(readFileSync(path, 'utf8')).scripts ?? {});
}

function collectSourceFiles(root) {
  const directory = absolute(root);
  if (!existsSync(directory)) return [];
  return walk(directory)
    .map(file => slash(relative(projectRoot, file)))
    .filter(file => sourceExtensions.has(extname(file)))
    .filter(file => !isGeneratedSourceFile(file))
    .filter(file => !file.endsWith('.d.ts'));
}

function generatedSourceFileCount(root) {
  const directory = absolute(root);
  if (!existsSync(directory)) return 0;
  return walk(directory)
    .map(file => slash(relative(projectRoot, file)))
    .filter(file => sourceExtensions.has(extname(file)))
    .filter(isGeneratedSourceFile).length;
}

function isGeneratedSourceFile(file) {
  return generatedSourcePatterns.some(pattern => pattern.test(file));
}

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (ignoredDirectoryNames.has(entry.name)) return [];
    const next = join(directory, entry.name);
    if (entry.isDirectory()) return walk(next);
    if (!entry.isFile()) return [];
    return [next];
  });
}

function parseImports(file) {
  const source = readFileSync(absolute(file), 'utf8');
  const imports = [];
  for (const match of source.matchAll(importPattern)) {
    const specifier = match[2] ?? match[3];
    if (!specifier) continue;
    const prefix = match[0].slice(0, Math.min(match[0].length, 80));
    imports.push({
      specifier,
      importKind: match[3]
        ? 'dynamic'
        : /\bimport\s+type\b|\bexport\s+type\b/.test(prefix)
          ? 'type'
          : /^\s*import\s*['"]/.test(prefix)
            ? 'side_effect'
            : 'value',
    });
  }
  return imports;
}

function edgeForImport({ fromFile, imported, fileSet }) {
  const fromModule = moduleForFile(fromFile);
  if (!fromModule) return undefined;
  const resolved = resolveSpecifier(fromFile, imported.specifier, fileSet);
  const toModule = resolved.file ? moduleForFile(resolved.file) : resolved.module;
  const toModuleKey = toModule?.key ?? (resolved.external ? 'external' : 'unknown');
  const layerViolation = layerViolationFor({
    fromFile,
    toFile: resolved.file,
    fromModule,
    toModule,
    specifier: imported.specifier,
  });
  return {
    fromModule: fromModule.key,
    toModule: toModuleKey,
    fromFile,
    toFile: resolved.file,
    specifier: imported.specifier,
    importKind: imported.importKind,
    boundary: boundaryFor(fromModule, toModule, layerViolation),
    layerViolation,
  };
}

function resolveSpecifier(fromFile, specifier, fileSet) {
  if (specifier.startsWith('.')) {
    const fromDirectory = dirname(fromFile);
    const base = slash(normalize(join(fromDirectory, specifier)));
    const file = resolveSourceFile(base, fileSet);
    return file ? { file } : { external: false };
  }
  if (specifier.startsWith('@/')) {
    const webFile = resolveSourceFile(`apps/web/react/src/${specifier.slice(2)}`, fileSet);
    return webFile ? { file: webFile } : { external: false };
  }
  const module = moduleForPackage(specifier);
  if (module) return { module };
  return { external: true };
}

function resolveSourceFile(base, fileSet) {
  const candidates = [
    base,
    ...[...sourceExtensions].map(ext => `${base}${ext}`),
    ...[...sourceExtensions].map(ext => `${base}/index${ext}`),
  ].map(slash);
  return candidates.find(candidate => fileSet.has(candidate));
}

function layerViolationFor({ fromFile, toFile, fromModule, toModule, specifier }) {
  if (!toFile && toModule?.key !== fromModule.key) {
    const deprecated = (toModule?.deprecatedPackageNames ?? []).some(
      name => specifier === name || specifier.startsWith(`${name}/`),
    );
    return deprecated ? `deprecated package import: ${specifier}` : undefined;
  }
  if (!toFile) return undefined;
  const fromLayer = localLayer(fromFile, fromModule);
  const toLayer = localLayer(toFile, toModule);
  if (fromModule.key === toModule?.key) {
    if (fromLayer === 'domain' && ['application', 'adapters', 'apps'].includes(toLayer)) {
      return `domain imports ${toLayer}`;
    }
    if (fromLayer === 'application' && toLayer === 'adapters') {
      return 'application imports adapters';
    }
    return undefined;
  }
  if (fromLayer === 'domain' && /\/domain\//.test(toFile)) {
    return 'cross-module domain internal import';
  }
  if (fromLayer === 'application' && /\/adapters\//.test(toFile)) {
    return 'cross-module adapter import from application';
  }
  return undefined;
}

function localLayer(file, module) {
  if (!module) return 'external';
  const relativePath = file.slice(module.currentPath.length + 1);
  if (relativePath.startsWith('domain/')) return 'domain';
  if (relativePath.startsWith('application/')) return 'application';
  if (relativePath.startsWith('adapters/')) return 'adapters';
  if (relativePath.startsWith('apps/')) return 'apps';
  if (relativePath.startsWith('src/')) return 'ui';
  return 'root';
}

function boundaryFor(fromModule, toModule, layerViolation) {
  if (layerViolation) return 'forbidden_external';
  if (!toModule || toModule.key === 'external' || toModule.key === 'unknown')
    return 'allowed_external';
  if (fromModule.key === toModule.key) return 'internal';
  return 'allowed_external';
}

function moduleMetric({ module, files, edges, fileCycles, moduleCycles, violations }) {
  const outgoingModules = new Set(
    edges
      .filter(
        edge =>
          edge.fromModule === module.key &&
          edge.toModule !== module.key &&
          edge.toModule !== 'external' &&
          edge.toModule !== 'unknown',
      )
      .map(edge => edge.toModule),
  );
  const incomingModules = new Set(
    edges
      .filter(edge => edge.toModule === module.key && edge.fromModule !== module.key)
      .map(edge => edge.fromModule),
  );
  const fanOut = outgoingModules.size;
  const fanIn = incomingModules.size;
  const instability = fanIn + fanOut === 0 ? 0 : round(fanOut / (fanIn + fanOut), 3);
  const sourceStats = files.map(file => fileStats(file));
  const totals = sourceStats.reduce(
    (sum, stats) => ({
      sourceLineCount: sum.sourceLineCount + stats.sourceLineCount,
      interfaceCount: sum.interfaceCount + stats.interfaceCount,
      typeAliasCount: sum.typeAliasCount + stats.typeAliasCount,
      classCount: sum.classCount + stats.classCount,
      abstractClassCount: sum.abstractClassCount + stats.abstractClassCount,
      functionExportCount: sum.functionExportCount + stats.functionExportCount,
      deprecatedAliasCount: sum.deprecatedAliasCount + stats.deprecatedAliasCount,
      compatibilityWrapperCount: sum.compatibilityWrapperCount + stats.compatibilityWrapperCount,
      branchComplexity: sum.branchComplexity + stats.branchComplexity,
    }),
    emptySourceTotals(),
  );
  const abstractish =
    totals.interfaceCount +
    totals.abstractClassCount +
    contractTypeWeight(files, totals.typeAliasCount);
  const exportedThings =
    totals.interfaceCount + totals.typeAliasCount + totals.classCount + totals.functionExportCount;
  const abstractness = exportedThings === 0 ? 0 : round(abstractish / exportedThings, 3);
  const distanceFromMainSequence = round(Math.abs(abstractness + instability - 1), 3);
  const circularDependencyCount =
    fileCycles.filter(cycle => cycle.some(file => moduleForFile(file)?.key === module.key)).length +
    moduleCycles.filter(cycle => cycle.includes(module.key)).length;
  const forbiddenDependencyCount = violations.filter(
    edge => edge.fromModule === module.key && edge.boundary === 'forbidden_external',
  ).length;
  const encapsulationViolationCount = violations.filter(
    edge => edge.fromModule === module.key && edge.layerViolation,
  ).length;
  const hotspotCount = sourceStats.filter(stats => stats.hotspotScore > 40).length;
  const score = scoreFor({
    fanOut,
    distanceFromMainSequence,
    circularDependencyCount,
    forbiddenDependencyCount,
    encapsulationViolationCount,
    deprecatedAliasCount: totals.deprecatedAliasCount,
    blockingFitnessCount: 0,
    warningFitnessCount: 0,
  });
  return {
    id: module.key,
    layer: module.layer,
    root: module.currentPath,
    packageName: module.packageName,
    workspaceName: module.workspaceName,
    boundarySource: module.boundarySource ?? 'module-boundary-map',
    hasPackageJson: Boolean(module.hasPackageJson),
    hasFitness: false,
    packageScripts: module.packageScripts ?? [],
    fileCount: files.length,
    generatedSourceFileCount: generatedSourceFileCount(module.currentPath),
    sourceLineCount: totals.sourceLineCount,
    testFileCount: files.filter(file => /\.test\./.test(file)).length,
    domainFileCount: files.filter(file => /\/domain\//.test(file)).length,
    applicationFileCount: files.filter(file => /\/application\//.test(file)).length,
    adapterFileCount: files.filter(file => /\/adapters\//.test(file)).length,
    fanIn,
    fanOut,
    instability,
    abstractness,
    distanceFromMainSequence,
    circularDependencyCount,
    forbiddenDependencyCount,
    encapsulationViolationCount,
    deprecatedAliasCount: totals.deprecatedAliasCount,
    compatibilityWrapperCount: totals.compatibilityWrapperCount,
    hotspotCount,
    fitnessStatus: score >= 85 ? 'pass' : score >= 70 ? 'warn' : 'fail',
    score,
  };
}

function fileStats(file) {
  const source = readFileSync(absolute(file), 'utf8');
  const lines = source.split(/\r?\n/);
  const sourceLineCount = lines.filter(line => line.trim() && !line.trim().startsWith('//')).length;
  const branchComplexity = countMatches(source, /\b(if|for|while|catch|case)\b|\?|&&|\|\|/g);
  const fromImports = parseImports(file).length;
  return {
    file,
    sourceLineCount,
    interfaceCount: countMatches(source, /\bexport\s+interface\b|\binterface\s+\w+/g),
    typeAliasCount: countMatches(source, /\bexport\s+type\b|\btype\s+\w+\s*=/g),
    classCount: countMatches(source, /\bexport\s+class\b|\bclass\s+\w+/g),
    abstractClassCount: countMatches(source, /\babstract\s+class\b/g),
    functionExportCount: countMatches(source, /\bexport\s+(?:function|const)\b/g),
    deprecatedAliasCount: countMatches(
      source,
      /@deprecated|ChannelAggregate|Aggregate\b|Manager\b|ValueObject\b/g,
    ),
    compatibilityWrapperCount: countMatches(
      source,
      /\bexport\s+function\b|\bexport\s+const\s+\w+\s*=\s*\(/g,
    ),
    branchComplexity,
    hotspotScore: fromImports * 3 + branchComplexity + Math.max(0, sourceLineCount - 220) / 4,
  };
}

function hotspotRecords({
  modules,
  files,
  edges,
  fileCycles,
  moduleCycles,
  violations,
  moduleMetrics,
}) {
  const cycleFiles = new Set(fileCycles.flat());
  const moduleCycleMembers = new Set(moduleCycles.flat());
  const incomingByFile = groupCount(edges.filter(edge => edge.toFile).map(edge => edge.toFile));
  const outgoingByFile = groupCount(edges.map(edge => edge.fromFile));
  const result = [];
  for (const file of files) {
    const module = moduleForFile(file);
    if (!module) continue;
    const stats = fileStats(file);
    const outgoing = outgoingByFile.get(file) ?? 0;
    const incoming = incomingByFile.get(file) ?? 0;
    if (outgoing > 12)
      result.push(
        hotspot(
          module.key,
          file,
          'high_fan_out',
          'warning',
          outgoing,
          12,
          'Split orchestration or introduce a port/interface boundary.',
        ),
      );
    if (incoming > 12)
      result.push(
        hotspot(
          module.key,
          file,
          'high_fan_in',
          'warning',
          incoming,
          12,
          'Treat this file as stable API; avoid concrete implementation churn.',
        ),
      );
    if (cycleFiles.has(file))
      result.push(
        hotspot(
          module.key,
          file,
          'cycle_member',
          'warning',
          1,
          0,
          'Break the import cycle, often by moving shared contract to a lower-level module.',
        ),
      );
    if (stats.sourceLineCount > 320)
      result.push(
        hotspot(
          module.key,
          file,
          'large_file',
          'warning',
          stats.sourceLineCount,
          320,
          'Split responsibilities while preserving public wrappers.',
        ),
      );
    if (stats.branchComplexity > 45)
      result.push(
        hotspot(
          module.key,
          file,
          'branch_complexity',
          'warning',
          stats.branchComplexity,
          45,
          'Move branching rules into domain objects or policy rules.',
        ),
      );
    if (stats.deprecatedAliasCount > 0)
      result.push(
        hotspot(
          module.key,
          file,
          'deprecated_alias',
          'info',
          stats.deprecatedAliasCount,
          0,
          'Remove deprecated DDD component-name aliases from new code.',
        ),
      );
  }
  for (const edge of violations) {
    result.push(
      hotspot(
        edge.fromModule,
        edge.fromFile,
        'layer_violation',
        'blocking',
        1,
        0,
        edge.layerViolation ?? 'Forbidden dependency boundary.',
      ),
    );
  }
  for (const metric of moduleMetrics) {
    if (moduleCycleMembers.has(metric.id)) {
      result.push(
        hotspot(
          metric.id,
          modules.find(module => module.key === metric.id)?.currentPath ?? metric.id,
          'cycle_member',
          'blocking',
          metric.circularDependencyCount,
          0,
          'Remove module-level circular dependencies.',
        ),
      );
    }
    if (metric.compatibilityWrapperCount > 45) {
      result.push(
        hotspot(
          metric.id,
          metric.root,
          'compatibility_wrapper',
          'info',
          metric.compatibilityWrapperCount,
          45,
          'Track wrapper count as migration debt; prefer object APIs in new code.',
        ),
      );
    }
  }
  return result
    .sort(
      (left, right) =>
        severityRank(right.severity) - severityRank(left.severity) || right.value - left.value,
    )
    .slice(0, 80);
}

function hotspot(moduleId, file, reason, severity, value, threshold, suggestion) {
  return { moduleId, file, reason, severity, value: round(value, 2), threshold, suggestion };
}

function scoreFor(input) {
  const raw =
    100 -
    input.forbiddenDependencyCount * 15 -
    input.circularDependencyCount * 20 -
    input.encapsulationViolationCount * 12 -
    Math.max(0, input.fanOut - 6) * 3 -
    Math.max(0, input.distanceFromMainSequence - 0.35) * 30 -
    input.deprecatedAliasCount * 3 -
    input.blockingFitnessCount * 20 -
    input.warningFitnessCount * 5;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

function detectCycles(nodes, edges) {
  const adjacency = new Map(nodes.map(node => [node, []]));
  for (const [from, to] of edges) {
    if (!from || !to || from === to) continue;
    if (!adjacency.has(from)) adjacency.set(from, []);
    adjacency.get(from).push(to);
    if (!adjacency.has(to)) adjacency.set(to, []);
  }
  let index = 0;
  const stack = [];
  const onStack = new Set();
  const indexes = new Map();
  const lowlinks = new Map();
  const cycles = [];

  const strongConnect = node => {
    indexes.set(node, index);
    lowlinks.set(node, index);
    index += 1;
    stack.push(node);
    onStack.add(node);

    for (const next of adjacency.get(node) ?? []) {
      if (!indexes.has(next)) {
        strongConnect(next);
        lowlinks.set(node, Math.min(lowlinks.get(node), lowlinks.get(next)));
      } else if (onStack.has(next)) {
        lowlinks.set(node, Math.min(lowlinks.get(node), indexes.get(next)));
      }
    }

    if (lowlinks.get(node) === indexes.get(node)) {
      const component = [];
      let current;
      do {
        current = stack.pop();
        onStack.delete(current);
        component.push(current);
      } while (current !== node);
      if (component.length > 1) cycles.push(component.sort());
    }
  };

  for (const node of adjacency.keys()) {
    if (!indexes.has(node)) strongConnect(node);
  }
  return cycles;
}

function summaryFor(modules, hotspots, cycles) {
  const averageScore = modules.length
    ? Math.round(modules.reduce((sum, module) => sum + module.score, 0) / modules.length)
    : 0;
  return {
    moduleCount: modules.length,
    officialBoundaryCount: modules.filter(module => module.boundarySource === 'module-boundary-map')
      .length,
    discoveredWorkspaceCount: modules.filter(
      module => module.boundarySource === 'workspace-discovered',
    ).length,
    modulesWithFitnessCount: modules.filter(module => module.hasFitness).length,
    modulesMissingFitnessCount: modules.filter(module => !module.hasFitness).length,
    generatedSourceFileCount: modules.reduce(
      (sum, module) => sum + (module.generatedSourceFileCount ?? 0),
      0,
    ),
    averageScore,
    failCount: modules.filter(module => module.fitnessStatus === 'fail').length,
    warnCount: modules.filter(module => module.fitnessStatus === 'warn').length,
    cycleCount: cycles.length,
    forbiddenDependencyCount: modules.reduce(
      (sum, module) => sum + module.forbiddenDependencyCount,
      0,
    ),
    encapsulationViolationCount: modules.reduce(
      (sum, module) => sum + module.encapsulationViolationCount,
      0,
    ),
    hotspotCount: hotspots.length,
    blockingHotspotCount: hotspots.filter(item => item.severity === 'blocking').length,
  };
}

function baselineRegressionsFor(modules, baseline) {
  const previousModules = new Map((baseline.modules ?? []).map(module => [module.id, module]));
  const regressions = [];
  for (const current of modules) {
    const previous = previousModules.get(current.id);
    if (!previous) continue;
    pushIfWorse({
      regressions,
      moduleId: current.id,
      metric: 'score',
      previous: previous.score,
      current: current.score,
      worse: current.score < previous.score - 2,
      severity: current.score < previous.score - 10 ? 'blocking' : 'warning',
      summary: `Module score decreased from ${previous.score} to ${current.score}.`,
    });
    pushIfWorse({
      regressions,
      moduleId: current.id,
      metric: 'fanOut',
      previous: previous.fanOut,
      current: current.fanOut,
      worse: current.fanOut > previous.fanOut,
      severity: 'warning',
      summary: `Fan-out increased from ${previous.fanOut} to ${current.fanOut}.`,
    });
    pushIfWorse({
      regressions,
      moduleId: current.id,
      metric: 'circularDependencyCount',
      previous: previous.circularDependencyCount,
      current: current.circularDependencyCount,
      worse: current.circularDependencyCount > previous.circularDependencyCount,
      severity: 'blocking',
      summary: `Circular dependency count increased from ${previous.circularDependencyCount} to ${current.circularDependencyCount}.`,
    });
    pushIfWorse({
      regressions,
      moduleId: current.id,
      metric: 'encapsulationViolationCount',
      previous: previous.encapsulationViolationCount,
      current: current.encapsulationViolationCount,
      worse: current.encapsulationViolationCount > previous.encapsulationViolationCount,
      severity: 'blocking',
      summary: `Encapsulation violations increased from ${previous.encapsulationViolationCount} to ${current.encapsulationViolationCount}.`,
    });
    pushIfWorse({
      regressions,
      moduleId: current.id,
      metric: 'forbiddenDependencyCount',
      previous: previous.forbiddenDependencyCount,
      current: current.forbiddenDependencyCount,
      worse: current.forbiddenDependencyCount > previous.forbiddenDependencyCount,
      severity: 'blocking',
      summary: `Forbidden dependencies increased from ${previous.forbiddenDependencyCount} to ${current.forbiddenDependencyCount}.`,
    });
  }
  return regressions;
}

function pushIfWorse(input) {
  if (!input.worse) return;
  input.regressions.push({
    moduleId: input.moduleId,
    metric: input.metric,
    previous: input.previous,
    current: input.current,
    severity: input.severity,
    summary: input.summary,
  });
}

function markdownFor(report) {
  const lines = [
    '# Refactor Coupling Report',
    '',
    `Generated: ${report.generatedAt}`,
    '',
    '## Summary',
    '',
    `- Average score: ${report.summary.averageScore}`,
    `- Modules: ${report.summary.moduleCount}`,
    `- Official boundaries: ${report.summary.officialBoundaryCount}`,
    `- Discovered workspaces: ${report.summary.discoveredWorkspaceCount}`,
    `- Missing fitness: ${report.summary.modulesMissingFitnessCount}`,
    `- Generated source files ignored: ${report.summary.generatedSourceFileCount ?? 0}`,
    `- Cycles: ${report.summary.cycleCount}`,
    `- Forbidden dependencies: ${report.summary.forbiddenDependencyCount}`,
    `- Encapsulation violations: ${report.summary.encapsulationViolationCount}`,
    `- Hotspots: ${report.summary.hotspotCount}`,
    '',
    '## Modules',
    '',
    '| Module | Layer | Source | Score | Fan-in | Fan-out | Instability | Abstractness | Distance | Cycles | Violations |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...report.modules.map(
      module =>
        `| ${module.id} | ${module.layer} | ${module.boundarySource} | ${module.score} | ${module.fanIn} | ${module.fanOut} | ${module.instability} | ${module.abstractness} | ${module.distanceFromMainSequence} | ${module.circularDependencyCount} | ${module.encapsulationViolationCount} |`,
    ),
    '',
    '## Hotspots',
    '',
    ...report.hotspots
      .slice(0, 30)
      .map(
        item =>
          `- **${item.severity}** ${item.moduleId}: \`${item.file}\` ${item.reason} ${item.value}/${item.threshold} - ${item.suggestion}`,
      ),
    '',
  ];
  return `${lines.join('\n')}\n`;
}

function contractTypeWeight(files, typeAliasCount) {
  const contractFileCount = files.filter(file =>
    /\.(?:port|inbound-port|outbound-port)\.ts$/.test(file),
  ).length;
  return Math.min(typeAliasCount, contractFileCount * 3 + Math.floor(typeAliasCount * 0.35));
}

function countMatches(source, pattern) {
  return [...source.matchAll(pattern)].length;
}

function groupCount(values) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

function emptySourceTotals() {
  return {
    sourceLineCount: 0,
    interfaceCount: 0,
    typeAliasCount: 0,
    classCount: 0,
    abstractClassCount: 0,
    functionExportCount: 0,
    deprecatedAliasCount: 0,
    compatibilityWrapperCount: 0,
    branchComplexity: 0,
  };
}

function readJsonIfExists(path) {
  const file = absolute(path);
  if (!existsSync(file)) return undefined;
  return JSON.parse(readFileSync(file, 'utf8'));
}

function optionValue(name) {
  const index = process.argv.indexOf(name);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

function optionValues(name) {
  const values = [];
  for (let index = 0; index < process.argv.length; index += 1) {
    if (process.argv[index] === name && process.argv[index + 1])
      values.push(process.argv[index + 1]);
  }
  return values;
}

function ensureDirectory(directory) {
  if (!existsSync(directory)) mkdirSync(directory, { recursive: true });
}

function absolute(path) {
  return resolve(projectRoot, path);
}

function slash(path) {
  return path.replaceAll('\\', '/');
}

function round(value, digits = 3) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function severityRank(severity) {
  if (severity === 'blocking') return 3;
  if (severity === 'warning') return 2;
  return 1;
}
