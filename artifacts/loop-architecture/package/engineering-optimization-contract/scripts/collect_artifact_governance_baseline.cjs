#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');

function sha256(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function filesBelow(root) {
  const result = [];
  const visit = directory => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue;
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(absolute);
      if (entry.isFile()) result.push(absolute);
    }
  };
  visit(root);
  return result.sort();
}

function fileText(file) {
  return fs.readFileSync(file, 'utf8');
}

function lineCount(text) {
  if (text.length === 0) return 0;
  return text.split(/\r?\n/).length;
}

function git(root, args, encoding = 'utf8') {
  return execFileSync('git', args, { cwd: root, encoding });
}

function countSignalFiles(files, pattern) {
  return files.filter(item => pattern.test(item.content)).length;
}

function digestFile(file) {
  return sha256(fs.readFileSync(file));
}

function classify(relative) {
  const parts = relative.split('/');
  if (parts.includes('schemas')) return 'schema';
  if (parts.includes('examples')) return 'example';
  if (parts.includes('fixtures')) return 'fixture';
  if (parts.includes('scripts')) return 'script';
  if (parts.includes('vocabularies')) return 'vocabulary';
  if (parts.includes('registry')) return 'registry';
  if (relative.endsWith('.md')) return 'owner_document';
  return 'implementation_detail';
}

function dirtyContentManifest(repoRoot) {
  const changed = git(repoRoot, ['ls-files', '-m', '-o', '--exclude-standard', '-z'], null)
    .toString('utf8')
    .split('\0')
    .filter(Boolean);
  const deleted = git(repoRoot, ['diff', '--name-only', '--diff-filter=D', '-z'], null)
    .toString('utf8')
    .split('\0')
    .filter(Boolean);
  const paths = [...new Set([...changed, ...deleted])].sort();
  const entries = paths.map(relative => {
    const absolute = path.join(repoRoot, relative);
    const contentDigest = fs.existsSync(absolute) ? sha256(fs.readFileSync(absolute)) : 'deleted';
    return `${relative}\0${contentDigest}`;
  });
  return { paths, digest: sha256(entries.join('\0')) };
}

function collect(repoRoot, options = {}) {
  const started = performance.now();
  const loopRoot = path.join(repoRoot, 'artifacts/loop-architecture');
  const planRef =
    'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/00-roadmap.md';
  const phaseRef =
    'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/00-baseline-and-checker-coverage.md';
  const catalogRef =
    'artifacts/loop-architecture/package/documentation-surface-contract/vocabularies/documentation-surface-catalog.json';
  const domainRef =
    'artifacts/loop-architecture/package/architecture-domain-research-contract/vocabularies/architecture-domain-catalog.json';
  const allFiles = filesBelow(loopRoot);
  const texts = allFiles.map(file => {
    const content = fileText(file);
    const relative = path.relative(repoRoot, file).split(path.sep).join('/');
    return {
      file,
      relative,
      content,
      bytes: Buffer.byteLength(content),
      lines: lineCount(content),
      classification: classify(relative),
      digest: sha256(content),
    };
  });
  const sourceFiles = texts.filter(item => /\.(?:cjs|mjs|js|py)$/.test(item.file));
  const documentationCatalogText = fileText(path.join(repoRoot, catalogRef));
  const documentationCatalog = JSON.parse(documentationCatalogText);
  const domainCatalogText = fileText(path.join(repoRoot, domainRef));
  const domainCatalog = JSON.parse(domainCatalogText);
  const defaultContextRefs = documentationCatalog.surfaces
    .filter(surface => surface.defaultContext === true)
    .map(surface => surface.artifactRef)
    .sort();
  const defaultContextBytes = defaultContextRefs.reduce((total, ref) => {
    const file = path.join(repoRoot, ref);
    return total + (fs.existsSync(file) ? fs.statSync(file).size : 0);
  }, 0);
  const dirtyManifest = dirtyContentManifest(repoRoot);
  const governanceFitness = fileText(path.join(repoRoot, 'governance/governance-fitness.mjs'));
  const inventory = {
    totalFiles: allFiles.length,
    totalBytes: texts.reduce((total, item) => total + item.bytes, 0),
    totalLines: texts.reduce((total, item) => total + item.lines, 0),
    manifestRef: 'artifact:phase-00-loop-architecture-inventory',
    manifestDigest: sha256(
      JSON.stringify(
        texts.map(item => ({
          path: item.relative,
          classification: item.classification,
          bytes: item.bytes,
          lines: item.lines,
          digest: item.digest,
        })),
      ),
    ),
    classificationCounts: Object.fromEntries(
      [
        'schema',
        'example',
        'fixture',
        'script',
        'vocabulary',
        'registry',
        'owner_document',
        'implementation_detail',
      ].map(classification => [
        classification,
        texts.filter(item => item.classification === classification).length,
      ]),
    ),
    schemaFiles: allFiles.filter(file => file.includes(`${path.sep}schemas${path.sep}`)).length,
    exampleFiles: allFiles.filter(file => file.includes(`${path.sep}examples${path.sep}`)).length,
    scriptFiles: allFiles.filter(file => file.includes(`${path.sep}scripts${path.sep}`)).length,
    markdownFiles: allFiles.filter(file => file.endsWith('.md')).length,
    jsonFiles: allFiles.filter(file => file.endsWith('.json')).length,
  };
  const stableResult = JSON.stringify({
    inventory,
    documentationDigest: sha256(documentationCatalogText),
    domainDigest: sha256(domainCatalogText),
  });

  const result = {
    kind: 'artifact-governance-baseline/v1',
    schemaVersion: 1,
    status: 'report_only',
    authorityEffect: 'none',
    objective: {
      planRef,
      planDigest: digestFile(path.join(repoRoot, planRef)),
      phaseRef,
      phaseDigest: digestFile(path.join(repoRoot, phaseRef)),
      phaseRevision: 2,
      head: git(repoRoot, ['rev-parse', 'HEAD']).trim(),
      tree: git(repoRoot, ['rev-parse', 'HEAD^{tree}']).trim(),
      dirtyPathCount: dirtyManifest.paths.length,
      dirtyManifestDigest: dirtyManifest.digest,
    },
    measurement: {
      capturedAt: options.capturedAt || new Date().toISOString(),
      condition: options.condition || 'mixed',
      environmentRef: options.environmentRef || 'environment:local-repository-snapshot',
      commandRefs: ['command:collect-artifact-governance-baseline'],
    },
    inventory,
    documentation: {
      surfaceCount: documentationCatalog.surfaces.length,
      responsibilityBindingCount: documentationCatalog.responsibilityBindings.length,
      intentRouteCount: documentationCatalog.intentRoutes.length,
      catalogBytes: Buffer.byteLength(documentationCatalogText),
      defaultContext: {
        surfaceRefs: defaultContextRefs,
        bytes: defaultContextBytes,
        tokenEstimate: Math.ceil(defaultContextBytes / 4),
        hopCount: null,
      },
    },
    domainModel: {
      domainCount: domainCatalog.domains.length,
      edgeCount: domainCatalog.crossDomainEdges.length,
      catalogBytes: Buffer.byteLength(domainCatalogText),
    },
    implementationSignals: {
      ajvSchemaConsumerFiles: countSignalFiles(sourceFiles, /\bAjv(?:2020)?\b|ajv\/dist/),
      canonicalizationFiles: countSignalFiles(
        sourceFiles,
        /canonicali[sz]e|canonical_json|sorted-json/i,
      ),
      hashFiles: countSignalFiles(sourceFiles, /createHash|hashlib|sha256/i),
      deepCloneFiles: countSignalFiles(
        sourceFiles,
        /JSON\.parse\(\s*JSON\.stringify|structuredClone|deepcopy/,
      ),
      governanceConfiguredCheckCount: (governanceFitness.match(/\n\s*command:\s*\[/g) || []).length,
      governanceSpawnSyncOccurrences: (governanceFitness.match(/spawnSync\s*\(/g) || []).length,
    },
    checkerObservations: [
      {
        id: 'check:artifact-governance-inventory',
        condition: options.condition || 'mixed',
        status: 'passed',
        wallMs: Math.ceil(performance.now() - started),
        cpuMs: null,
        maxRssBytes: null,
        processCount: 1,
        filesRead: allFiles.length + 5 + dirtyManifest.paths.length,
        parseCount: 2,
        hashCount: 6 + allFiles.length + dirtyManifest.paths.length,
        resultDigest: sha256(stableResult),
      },
    ],
    operationReconciliation: {
      status: 'unavailable',
      worktreeCount: null,
      dirtyWorktreeCount: null,
      liveTerminalCount: null,
      staleProjectionCount: null,
      unsettledResourceCount: null,
      evidenceRefs: [],
    },
    guardrails: ['correctness', 'authority', 'privacy', 'semantic_closure', 'recoverability'].map(
      id => ({ id, status: 'not_evaluated', evidenceRef: `guardrail:${id}:pending` }),
    ),
    limitations: [
      'default-context hop count requires representative reader-route execution',
      'CPU and maximum RSS require an external platform-specific measurement wrapper',
      'Orca, Git worktree, terminal and workspace-memory reconciliation require their owner contracts',
      'static implementation-signal counts are discovery candidates, not redundancy findings',
    ],
    disposition: 'baseline_available',
  };

  if (options.manifestOutput) {
    const manifest = {
      kind: 'artifact-governance-inventory/v1',
      status: 'report_only',
      authorityEffect: 'none',
      sourceBaselineDigest: result.inventory.manifestDigest,
      entries: texts.map(item => ({
        path: item.relative,
        classification: item.classification,
        bytes: item.bytes,
        lines: item.lines,
        digest: item.digest,
      })),
    };
    fs.mkdirSync(path.dirname(options.manifestOutput), { recursive: true });
    fs.writeFileSync(options.manifestOutput, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  }

  return result;
}

function parseArgs(argv) {
  const result = {
    root: process.cwd(),
    output: null,
    manifestOutput: null,
    pretty: false,
    capturedAt: null,
    condition: 'mixed',
  };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--root') result.root = path.resolve(argv[++index]);
    if (argv[index] === '--output') result.output = path.resolve(argv[++index]);
    if (argv[index] === '--manifest-output') result.manifestOutput = path.resolve(argv[++index]);
    if (argv[index] === '--captured-at') result.capturedAt = argv[++index];
    if (argv[index] === '--condition') result.condition = argv[++index];
    if (argv[index] === '--pretty') result.pretty = true;
  }
  return result;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const result = collect(args.root, args);
  const serialized = `${JSON.stringify(result, null, args.pretty ? 2 : 0)}\n`;
  if (args.output) {
    fs.mkdirSync(path.dirname(args.output), { recursive: true });
    fs.writeFileSync(args.output, serialized, 'utf8');
  } else {
    process.stdout.write(serialized);
  }
}

if (require.main === module) main();

module.exports = { collect, sha256 };
