#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const PACKAGE = path.resolve(__dirname, '..');
const ROOT = path.resolve(PACKAGE, '../../../..');
const REGISTRY_REF = 'artifacts/loop-architecture/registry/loop-artifact-index.md';
const COVERAGE_REF =
  'artifacts/loop-architecture/package/architecture-domain-research-contract/vocabularies/architecture-domain-coverage-index.json';
const PATTERN_VOCABULARY_REF =
  'artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-pattern-selection-vocabulary.json';
const KERNEL_REGISTRY_REF =
  'artifacts/loop-architecture/package/workflow-pattern-registry-contract/registries/workflow-pattern-kernels.json';
const STRATEGY_REGISTRY_REF =
  'artifacts/loop-architecture/package/workflow-pattern-registry-contract/registries/execution-strategies.json';
const DELIVERY_REGISTRY_REF =
  'artifacts/loop-architecture/package/workflow-pattern-registry-contract/registries/delivery-adapters.json';
const CATALOG_REF =
  'artifacts/loop-architecture/package/documentation-surface-contract/vocabularies/documentation-surface-catalog.json';
const OVERRIDES_REF =
  'artifacts/loop-architecture/package/documentation-surface-contract/vocabularies/documentation-surface-overrides.json';
const PROTOCOL_REF =
  'artifacts/agent-loop/operation/workflow-pattern-execution/skill/execute-workflow-pattern/references/execution-protocol.md';
const VIEW_REFS = {
  start: 'artifacts/loop-architecture/registry/start-here.md',
  intent: 'artifacts/loop-architecture/registry/by-intent.md',
  lifecycle: 'artifacts/loop-architecture/registry/by-lifecycle.md',
  pattern: 'artifacts/loop-architecture/registry/by-pattern.md',
  strategy: 'artifacts/loop-architecture/registry/by-execution-strategy.md',
};
const formatCache = new Map();

function formattingConfigLookupPath() {
  const candidates = [
    process.env.COLLAB_ROOT,
    ROOT,
    ...(process.env.NODE_PATH || '').split(path.delimiter).map(entry => path.dirname(entry)),
  ].filter(Boolean);
  const ownerRoot = candidates.find(candidate =>
    fs.existsSync(path.join(candidate, 'node_modules/@collab/config')),
  );
  if (!ownerRoot) {
    throw new Error('generated output formatting requires the repository formatting dependencies');
  }
  return path.join(ownerRoot, 'prettier.config.js');
}

function formatContent(content, filepath) {
  const key = `${filepath}\0${content}`;
  if (formatCache.has(key)) return formatCache.get(key);
  const formatter = [
    "const fs = require('node:fs');",
    "const prettier = require('prettier');",
    '(async () => {',
    "  const input = fs.readFileSync(0, 'utf8');",
    '  const filepath = process.argv[1];',
    '  const configLookupPath = process.argv[2];',
    '  const config = (await prettier.resolveConfig(configLookupPath)) || {};',
    '  process.stdout.write(await prettier.format(input, { ...config, filepath }));',
    '})().catch(error => { console.error(error); process.exitCode = 1; });',
  ].join('\n');
  const result = childProcess.spawnSync(
    process.execPath,
    ['-e', formatter, path.resolve(ROOT, filepath), formattingConfigLookupPath()],
    {
      cwd: ROOT,
      encoding: 'utf8',
      input: content,
    },
  );
  if (result.status !== 0) {
    throw new Error(
      `generated output formatting failed for ${filepath}: ${result.stderr || result.error}`,
    );
  }
  formatCache.set(key, result.stdout);
  return result.stdout;
}

function loadJson(ref) {
  return JSON.parse(fs.readFileSync(path.resolve(ROOT, ref), 'utf8'));
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function sha256(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function fileDigest(ref) {
  return sha256(fs.readFileSync(path.resolve(ROOT, ref)));
}

function computedDigest(record) {
  const copy = JSON.parse(JSON.stringify(record));
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.digest;
  return sha256(JSON.stringify(canonicalize(copy)));
}

function resolveRegistryTarget(target) {
  const bare = target.split('#', 1)[0];
  if (/^[a-z]+:/i.test(bare) || bare.startsWith('/')) return null;
  const resolved = path.posix.normalize(
    path.posix.join('artifacts/loop-architecture/registry', bare),
  );
  return resolved.startsWith('artifacts/') ? resolved : null;
}

function registryEntries(markdown = fs.readFileSync(path.resolve(ROOT, REGISTRY_REF), 'utf8')) {
  const entries = [];
  const seen = new Set();
  for (const line of markdown.split(/\r?\n/)) {
    if (!line.trimStart().startsWith('|')) continue;
    const match = line.match(/\[([^\]]+)\]\(([^)]+)\)/);
    if (!match) continue;
    const artifactRef = resolveRegistryTarget(match[2]);
    if (!artifactRef || seen.has(artifactRef)) continue;
    seen.add(artifactRef);
    entries.push({ artifactRef, title: match[1].trim() });
  }
  return entries;
}

function surfaceMetadata(artifactRef, candidateRefs) {
  const isJson = artifactRef.endsWith('.json');
  const lifecycleStatus = candidateRefs.has(artifactRef) ? 'candidate' : 'operating';
  if (
    artifactRef.startsWith('artifacts/loop-architecture/core/') ||
    artifactRef.startsWith('artifacts/loop-architecture/lifecycle/')
  ) {
    return {
      documentRole: 'normative_governance',
      authorityClass: 'normative_governance',
      lifecycleStatus,
      disclosureTier: 'owner_contract',
      audienceIds: ['loop_worker', 'package_owner'],
      defaultContext: false,
    };
  }
  if (artifactRef.startsWith('artifacts/agent-loop/')) {
    return {
      documentRole: 'execution_package_entry',
      authorityClass: 'execution_governance',
      lifecycleStatus,
      disclosureTier: 'owner_contract',
      audienceIds: ['coordinator', 'workflow_operator'],
      defaultContext: false,
    };
  }
  if (artifactRef.startsWith('artifacts/agents/')) {
    return {
      documentRole: 'agent_package_entry',
      authorityClass: 'agent_governance',
      lifecycleStatus,
      disclosureTier: 'owner_contract',
      audienceIds: ['agent_author', 'coordinator'],
      defaultContext: false,
    };
  }
  if (artifactRef.startsWith('artifacts/knowledge/')) {
    return {
      documentRole: 'knowledge_entry',
      authorityClass: 'curated_knowledge',
      lifecycleStatus,
      disclosureTier: 'owner_contract',
      audienceIds: ['knowledge_consumer', 'researcher'],
      defaultContext: false,
    };
  }
  return {
    documentRole: isJson ? 'machine_vocabulary' : 'contract_entry',
    authorityClass: isJson ? 'machine_contract' : 'structural_contract',
    lifecycleStatus,
    disclosureTier: isJson ? 'implementation_detail' : 'owner_contract',
    audienceIds: ['loop_worker', 'package_owner'],
    defaultContext: false,
  };
}

function buildCatalog() {
  const coverage = loadJson(COVERAGE_REF);
  const kernels = loadJson(KERNEL_REGISTRY_REF);
  const overrides = loadJson(OVERRIDES_REF);
  const primaryDomains = new Map();
  for (const group of coverage.domainCoverage) {
    for (const artifactRef of group.artifactRefs) primaryDomains.set(artifactRef, group.domainId);
  }
  const candidateRefs = new Set(overrides.candidateRegisteredRefs);
  const registered = registryEntries().map(entry => ({
    ...entry,
    registered: true,
    ...surfaceMetadata(entry.artifactRef, candidateRefs),
    primaryDomainId:
      primaryDomains.get(entry.artifactRef) || 'architecture_language_and_boundaries',
  }));
  const additional = overrides.additionalSurfaces.map(surface => ({
    ...surface,
    registered: false,
  }));
  const catalog = {
    kind: 'documentation-surface-catalog/v1',
    schemaVersion: 1,
    status: 'report_only',
    authorityEffect: 'none',
    bindings: {
      registryRef: REGISTRY_REF,
      registryDigest: fileDigest(REGISTRY_REF),
      coverageIndexRef: COVERAGE_REF,
      coverageIndexDigest: computedDigest(coverage),
      patternVocabularyRef: PATTERN_VOCABULARY_REF,
      patternVocabularyDigest: fileDigest(PATTERN_VOCABULARY_REF),
      kernelRegistryRef: KERNEL_REGISTRY_REF,
      kernelRegistryDigest: fileDigest(KERNEL_REGISTRY_REF),
      strategyRegistryRef: STRATEGY_REGISTRY_REF,
      strategyRegistryDigest: fileDigest(STRATEGY_REGISTRY_REF),
      deliveryRegistryRef: DELIVERY_REGISTRY_REF,
      deliveryRegistryDigest: fileDigest(DELIVERY_REGISTRY_REF),
    },
    surfaces: [...registered, ...additional].sort((a, b) =>
      a.artifactRef.localeCompare(b.artifactRef),
    ),
    responsibilityBindings: overrides.responsibilityBindings,
    intentRoutes: overrides.intentRoutes,
    patternRepresentation: {
      selectionOwnerRef: 'artifacts/loop-architecture/core/pre-route-workflow-resolution.md',
      executionOwnerRef:
        'artifacts/agent-loop/operation/workflow-pattern-execution/workflow-pattern-execution-governance-structure.md',
      profiles: kernels.kernels.map(kernel => ({
        patternId: kernel.kernelId,
        protocolRef: PROTOCOL_REF,
        exampleRef: kernel.canonicalV2ExampleRef,
        selectionSignal:
          overrides.patternProfiles.find(profile => profile.patternId === kernel.kernelId)
            ?.selectionSignal || kernel.summary,
      })),
    },
    validation: {
      checkerRef:
        'artifacts/loop-architecture/package/documentation-surface-contract/scripts/check_documentation_surface_catalog.cjs',
      controlStrength: 'report_only',
      limitations: [
        'Structural metadata and generated views do not prove semantic clarity, owner acceptance, runtime use, or reader success.',
        'Version 1 preserves the Markdown registry as the compatibility identity source; catalog inversion requires separate migration and owner acceptance.',
      ],
    },
    integrity: {
      algorithm: 'sha256',
      canonicalization: 'sorted-json-without-integrity-digest/v1',
      digest: `sha256:${'0'.repeat(64)}`,
    },
  };
  catalog.integrity.digest = computedDigest(catalog);
  return catalog;
}

function markdownLink(fromRef, toRef, label) {
  const relative = path.posix.relative(path.posix.dirname(fromRef), toRef);
  return `[${label}](${relative.startsWith('.') ? relative : `./${relative}`})`;
}

function generatedViews(catalog) {
  const candidates = catalog.surfaces.filter(surface => surface.lifecycleStatus === 'candidate');
  const lifecycleCounts = Object.entries(
    catalog.surfaces.reduce((counts, surface) => {
      counts[surface.lifecycleStatus] = (counts[surface.lifecycleStatus] || 0) + 1;
      return counts;
    }, {}),
  ).sort(([left], [right]) => left.localeCompare(right));
  const start = [
    '# Loop Architecture Start Here',
    '',
    '> Generated from `documentation-surface-catalog/v1`. Do not edit this projection directly.',
    '',
    'Choose one intent. Each route names one entry owner, optional next contracts, and a stop condition.',
    '',
    '| Intent | Entry owner | Stop condition |',
    '| --- | --- | --- |',
    ...catalog.intentRoutes.map(
      route =>
        `| \`${route.intentId}\` | ${markdownLink(VIEW_REFS.start, route.entryRef, route.entryRef)} | ${route.stopCondition} |`,
    ),
    '',
    '## Current Lifecycle Projection',
    '',
    lifecycleCounts.map(([status, count]) => `- \`${status}\`: ${count}`).join('\n'),
    '',
    'Candidate means reviewable metadata, not acceptance or integration readiness.',
    '',
    '## Deeper Views',
    '',
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.intent, 'By intent')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.lifecycle, 'By lifecycle')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.pattern, 'By workflow pattern')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.strategy, 'By execution strategy')}`,
    `- ${markdownLink(VIEW_REFS.start, REGISTRY_REF, 'Exhaustive compatibility registry')}`,
    '',
  ].join('\n');
  const intent = [
    '# Loop Architecture By Intent',
    '',
    '> Generated projection. Entry order grants no authority.',
    '',
    ...catalog.intentRoutes.flatMap(route => [
      `## \`${route.intentId}\``,
      '',
      `- Entry: ${markdownLink(VIEW_REFS.intent, route.entryRef, route.entryRef)}`,
      `- Next: ${route.nextRefs.length ? route.nextRefs.map(ref => markdownLink(VIEW_REFS.intent, ref, ref)).join(', ') : 'none'}`,
      `- Stop: ${route.stopCondition}`,
      '',
    ]),
  ].join('\n');
  const lifecycle = [
    '# Loop Architecture By Lifecycle',
    '',
    '> Generated projection. Lifecycle metadata is report-only until accepted by its owner.',
    '',
    ...['candidate', 'draft', 'operating', 'hardening', 'superseded', 'retired'].flatMap(status => {
      const surfaces = catalog.surfaces.filter(surface => surface.lifecycleStatus === status);
      return [
        `## \`${status}\` (${surfaces.length})`,
        '',
        ...(surfaces.length
          ? surfaces.map(
              surface =>
                `- ${markdownLink(VIEW_REFS.lifecycle, surface.artifactRef, surface.title)} — \`${surface.documentRole}\`, \`${surface.disclosureTier}\`${surface.defaultContext ? ', default context' : ''}`,
            )
          : ['- None declared.']),
        '',
      ];
    }),
  ].join('\n');
  const pattern = [
    '# Workflow Patterns',
    '',
    '> Generated projection. Pattern names are selection hypotheses, not execution evidence.',
    '',
    '| Pattern | Select when | Protocol | Checked example |',
    '| --- | --- | --- | --- |',
    ...catalog.patternRepresentation.profiles.map(
      profile =>
        `| \`${profile.patternId}\` | ${profile.selectionSignal} | ${markdownLink(VIEW_REFS.pattern, profile.protocolRef, 'protocol')} | ${markdownLink(VIEW_REFS.pattern, profile.exampleRef, 'example')} |`,
    ),
    '',
    `Selection owner: ${markdownLink(VIEW_REFS.pattern, catalog.patternRepresentation.selectionOwnerRef, catalog.patternRepresentation.selectionOwnerRef)}.`,
    '',
    `Execution owner: ${markdownLink(VIEW_REFS.pattern, catalog.patternRepresentation.executionOwnerRef, catalog.patternRepresentation.executionOwnerRef)}.`,
    '',
    '## Extension Decision Boundary',
    '',
    'The six rows above are the closed canonical kernel set for this framework revision. Context delivery adapters may extend a compatible canonical parent; providers, runtimes, transports, and composition modifiers are not additional patterns.',
    '',
  ].join('\n');
  const strategies = loadJson(STRATEGY_REGISTRY_REF).strategies;
  const extensions = loadJson(DELIVERY_REGISTRY_REF).adapters.filter(
    adapter => adapter.parentAdapterId,
  );
  const strategy = [
    '# Execution Strategies',
    '',
    '> Generated projection. Strategy registration grants no capability, authority, validation, acceptance, delivery, or settlement effect.',
    '',
    '| Strategy | Surface category | Supported canonical kernels | Fallback | Example |',
    '| --- | --- | --- | --- | --- |',
    ...strategies.map(item => {
      const fallback = item.fallback.routes.length
        ? item.fallback.routes
            .map(
              route =>
                `\`${route.strategyId}\` (${route.kernelIds.map(id => `\`${id}\``).join(', ')})`,
            )
            .join('; ')
        : 'none';
      return `| \`${item.strategyId}\` | \`${item.executionSurfaceCategory}\` | ${item.supportedKernelIds.map(id => `\`${id}\``).join(', ')} | ${fallback} | ${markdownLink(VIEW_REFS.strategy, item.canonicalExampleRef, 'example')} |`;
    }),
    '',
    '## Registered Context Extensions',
    '',
    ...(extensions.length
      ? extensions.map(
          item =>
            `- \`${item.adapterId}\` extends \`${item.parentAdapterId}\` for kernel \`${item.kernelId}\` on \`${item.executionSurfaceCategory}\`.`,
        )
      : ['- None registered.']),
    '',
  ].join('\n');
  return Object.fromEntries(
    Object.entries({
      [VIEW_REFS.start]: start,
      [VIEW_REFS.intent]: intent,
      [VIEW_REFS.lifecycle]: lifecycle,
      [VIEW_REFS.pattern]: pattern,
      [VIEW_REFS.strategy]: strategy,
    }).map(([ref, content]) => [ref, formatContent(`${content}\n`, ref)]),
  );
}

function writeOutputs() {
  const catalog = buildCatalog();
  fs.mkdirSync(path.dirname(path.resolve(ROOT, CATALOG_REF)), { recursive: true });
  fs.writeFileSync(
    path.resolve(ROOT, CATALOG_REF),
    formatContent(`${JSON.stringify(catalog, null, 2)}\n`, CATALOG_REF),
  );
  for (const [ref, content] of Object.entries(generatedViews(catalog))) {
    fs.writeFileSync(path.resolve(ROOT, ref), content);
  }
  return catalog;
}

function main(argv) {
  if (!argv.includes('--write')) {
    process.stdout.write(`${JSON.stringify(buildCatalog(), null, 2)}\n`);
    return 0;
  }
  const catalog = writeOutputs();
  process.stdout.write(`${catalog.integrity.digest}\n`);
  return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {
  CATALOG_REF,
  COVERAGE_REF,
  PATTERN_VOCABULARY_REF,
  KERNEL_REGISTRY_REF,
  STRATEGY_REGISTRY_REF,
  DELIVERY_REGISTRY_REF,
  REGISTRY_REF,
  VIEW_REFS,
  buildCatalog,
  computedDigest,
  fileDigest,
  formatContent,
  generatedViews,
  registryEntries,
  writeOutputs,
};
