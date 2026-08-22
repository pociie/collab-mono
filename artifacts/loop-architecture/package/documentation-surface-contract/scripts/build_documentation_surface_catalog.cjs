#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { buildPhase30, digestBytes } = require('./phase30_documentation_model.cjs');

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
  domain: 'artifacts/loop-architecture/registry/by-domain.md',
  relationship: 'artifacts/loop-architecture/registry/by-cross-domain-relationship.md',
  responsibility: 'artifacts/loop-architecture/registry/by-responsibility-owner.md',
  stage: 'artifacts/loop-architecture/registry/by-stage.md',
  mode: 'artifacts/loop-architecture/registry/by-effective-mode.md',
  role: 'artifacts/loop-architecture/registry/by-role.md',
  riskEffect: 'artifacts/loop-architecture/registry/by-risk-effect.md',
  tool: 'artifacts/loop-architecture/registry/by-tool-family.md',
  conformance: 'artifacts/loop-architecture/registry/by-conformance.md',
  runtimeConsumer: 'artifacts/loop-architecture/registry/by-runtime-consumer.md',
  reportTopic: 'artifacts/loop-architecture/registry/by-report-topic.md',
  admission: 'artifacts/loop-architecture/registry/by-admission.md',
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
    "  const input = fs.readFileSync(process.argv[1], 'utf8');",
    '  const filepath = process.argv[2];',
    '  const configLookupPath = process.argv[3];',
    '  const config = (await prettier.resolveConfig(configLookupPath)) || {};',
    '  process.stdout.write(await prettier.format(input, { ...config, filepath }));',
    '})().catch(error => { console.error(error); process.exitCode = 1; });',
  ].join('\n');
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'phase30-format-'));
  const temporaryInput = path.join(temporaryDirectory, 'input');
  fs.writeFileSync(temporaryInput, content);
  let result;
  try {
    result = childProcess.spawnSync(
      process.execPath,
      ['-e', formatter, temporaryInput, path.resolve(ROOT, filepath), formattingConfigLookupPath()],
      { cwd: ROOT, encoding: 'utf8' },
    );
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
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
  const generatedSurfaceRefs = new Set(additional.map(surface => surface.artifactRef));
  for (const ref of Object.values(VIEW_REFS)) {
    if (generatedSurfaceRefs.has(ref)) continue;
    additional.push({
      artifactRef: ref,
      title: path.posix.basename(ref, '.md').replaceAll('-', ' '),
      documentRole: 'generated_navigation',
      authorityClass: 'generated_projection',
      lifecycleStatus: 'candidate',
      disclosureTier: 'overview',
      audienceIds: ['loop_worker'],
      primaryDomainId: 'architecture_language_and_boundaries',
      defaultContext: false,
      registered: false,
    });
  }
  const surfaces = [...registered, ...additional].sort((a, b) =>
    a.artifactRef.localeCompare(b.artifactRef),
  );
  const phase30 = buildPhase30(surfaces, overrides.intentRoutes);
  const facets = new Map(phase30.surfaceFacets.map(item => [item.artifactRef, item]));
  const enrichedSurfaces = surfaces.map(surface => ({
    ...surface,
    ...facets.get(surface.artifactRef),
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
    surfaces: enrichedSurfaces,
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
    phase30,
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
  const sourceNotice = [
    '> Generated projection; lifecycle `report_only_candidate`; authority effect `none`. Generated pages never own meaning.',
    ...catalog.phase30.sourceBindings.map(
      binding =>
        `> Source: \`${binding.ref}\` projection \`${binding.projectionFields.join(', ')}\` (${binding.digestKind}) @ \`${binding.digest}\`.`,
    ),
  ].join('\n');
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
    sourceNotice,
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
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.domain, 'By domain')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.relationship, 'By cross-domain relationship')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.responsibility, 'By responsibility owner')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.stage, 'By operation stage')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.mode, 'By effective mode')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.role, 'By role')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.riskEffect, 'By risk/effect class')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.tool, 'By tool family')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.conformance, 'By conformance')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.runtimeConsumer, 'By runtime consumer')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.reportTopic, 'By report topic')}`,
    `- ${markdownLink(VIEW_REFS.start, VIEW_REFS.admission, 'Tracked-file admission diagnostics')}`,
    `- ${markdownLink(VIEW_REFS.start, REGISTRY_REF, 'Exhaustive compatibility registry')}`,
    '',
  ].join('\n');
  const intent = [
    '# Loop Architecture By Intent',
    '',
    sourceNotice,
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
    sourceNotice,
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
    sourceNotice,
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
    sourceNotice,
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
  const terminalText = item =>
    item.terminal?.status === 'canonical_owner'
      ? markdownLink(
          VIEW_REFS.domain,
          item.terminal.ownerContractRef,
          item.terminal.ownerId || 'canonical owner',
        )
      : `\`${item.terminal?.status || 'missing'}\` (${item.terminal?.limitationRefs?.join(', ') || 'typed source disposition'})`;
  const domain = [
    '# Loop Architecture By Domain',
    '',
    sourceNotice,
    '',
    '| Domain | Secondary domains | Relationships | Limitations | Terminal |',
    '| --- | --- | --- | --- | --- |',
    ...catalog.phase30.domainRoutes.map(
      item =>
        `| \`${item.domainId}\` | ${item.secondaryDomainIds.map(id => `\`${id}\``).join(', ') || 'none represented'} | ${item.relationshipRefs.length} | ${item.limitationRefs.join(', ') || 'none'} | ${terminalText(item)} |`,
    ),
    '',
  ].join('\n');
  const relationship = [
    '# Loop Architecture By Cross-Domain Relationship',
    '',
    sourceNotice,
    '',
    '| Relationship | Boundary | Contracts | Translation | Terminal |',
    '| --- | --- | --- | --- | --- |',
    ...catalog.phase30.relationshipRoutes.map(
      item =>
        `| \`${item.relationshipRef}\` | \`${item.sourceDomainId}\` → \`${item.targetDomainId}\` (\`${item.relationshipKind}\`) | provided \`${item.providedContract?.status || 'missing'}\`; consumed \`${item.consumedContract?.status || 'missing'}\` | \`${item.translationBoundary?.kind || 'missing'}\` / \`${item.translationBoundary?.ownerDisposition?.status || 'missing'}\` | ${terminalText(item)} |`,
    ),
    '',
  ].join('\n');
  const responsibility = [
    '# Loop Architecture By Responsibility Owner',
    '',
    sourceNotice,
    '',
    '| Responsibility | Subject | Consumers | Terminal |',
    '| --- | --- | ---: | --- |',
    ...catalog.phase30.responsibilityRoutes.map(
      item =>
        `| \`${item.responsibilityId}\` | \`${item.subjectRef}\` | ${item.consumerRefs.length} | ${terminalText(item)} |`,
    ),
    '',
  ].join('\n');
  const familyView = (title, rows) =>
    [
      `# ${title}`,
      '',
      sourceNotice,
      '',
      '| Route | Subjects | Terminal |',
      '| --- | ---: | --- |',
      ...rows.map(
        item => `| \`${item.routeId}\` | ${item.subjectRefs.length} | ${terminalText(item)} |`,
      ),
      '',
    ].join('\n');
  const reportTopic = [
    '# Loop Architecture By Report Topic',
    '',
    sourceNotice,
    '',
    'Each `solution.md` is the canonical topic narrative only; runtime, phase, review, acceptance, and settlement truth stays with its owner.',
    '',
    '| Topic | Problem IDs | Index | Narrative | Terminal |',
    '| --- | ---: | --- | --- | --- |',
    ...catalog.phase30.reportTopics.map(
      item =>
        `| \`${item.topicId}\` | ${item.stableProblemIds.length} | \`${item.indexDisposition}\` | ${item.canonicalNarrativeRef ? markdownLink(VIEW_REFS.reportTopic, item.canonicalNarrativeRef, 'solution') : 'missing'} | \`${item.terminalStatus}\` |`,
    ),
    '',
  ].join('\n');
  const admission = [
    '# Tracked-File Admission Diagnostics',
    '',
    sourceNotice,
    '',
    'Deprecated roots are never default, current, or new-output destinations. Findings preserve compatibility sources without admitting new content.',
    '',
    '| Path | Finding | Disposition |',
    '| --- | --- | --- |',
    ...catalog.phase30.admissionFindings.map(
      item => `| \`${item.path}\` | \`${item.finding}\` | \`${item.disposition}\` |`,
    ),
    '',
  ].join('\n');
  return Object.fromEntries(
    Object.entries({
      [VIEW_REFS.start]: start,
      [VIEW_REFS.intent]: intent,
      [VIEW_REFS.lifecycle]: lifecycle,
      [VIEW_REFS.pattern]: pattern,
      [VIEW_REFS.strategy]: strategy,
      [VIEW_REFS.domain]: domain,
      [VIEW_REFS.relationship]: relationship,
      [VIEW_REFS.responsibility]: responsibility,
      [VIEW_REFS.stage]: familyView(
        'Loop Architecture By Operation Stage',
        catalog.phase30.routeFamilies.byStage,
      ),
      [VIEW_REFS.mode]: familyView(
        'Loop Architecture By Effective Mode',
        catalog.phase30.routeFamilies.byEffectiveMode,
      ),
      [VIEW_REFS.role]: familyView(
        'Loop Architecture By Role',
        catalog.phase30.routeFamilies.byRole,
      ),
      [VIEW_REFS.riskEffect]: familyView(
        'Loop Architecture By Risk And Effect',
        catalog.phase30.routeFamilies.byRiskEffect,
      ),
      [VIEW_REFS.tool]: familyView(
        'Loop Architecture By Tool Family',
        catalog.phase30.routeFamilies.byToolFamily,
      ),
      [VIEW_REFS.conformance]: familyView(
        'Loop Architecture By Conformance',
        catalog.phase30.routeFamilies.byConformance,
      ),
      [VIEW_REFS.runtimeConsumer]: familyView(
        'Loop Architecture By Runtime Consumer',
        catalog.phase30.routeFamilies.byRuntimeConsumer,
      ),
      [VIEW_REFS.reportTopic]: reportTopic,
      [VIEW_REFS.admission]: admission,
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
  const views = generatedViews(catalog);
  const evidenceRef = path.resolve(
    PACKAGE,
    'vocabularies/documentation-surface-generation-evidence.json',
  );
  const generated = Object.entries(views).map(([ref, content]) => ({
    ref,
    bytes: Buffer.byteLength(content),
    digest: digestBytes(content),
  }));
  const evidence = {
    kind: 'documentation-surface-generation-evidence/v1',
    status: 'report_only_candidate',
    authorityEffect: 'none',
    catalogDigest: catalog.integrity.digest,
    sourceBindings: catalog.phase30.sourceBindings,
    generated,
    generatedBytes: generated.reduce((sum, item) => sum + item.bytes, 0),
    candidateDigest: digestBytes(generated.map(item => `${item.ref}:${item.digest}`).join('\n')),
    deterministicTokenEstimate: Math.ceil(generated.reduce((sum, item) => sum + item.bytes, 0) / 4),
  };
  fs.writeFileSync(
    evidenceRef,
    formatContent(`${JSON.stringify(evidence, null, 2)}\n`, path.relative(ROOT, evidenceRef)),
  );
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
