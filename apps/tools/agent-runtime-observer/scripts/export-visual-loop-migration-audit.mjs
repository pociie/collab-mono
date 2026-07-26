import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv.find((arg, index) => index > 1 && !arg.startsWith('--')) || defaultRunId;
const sourceRoot = 'resources/plan/observer/visual-design-loop';
const migrationMapPath = 'resources/plan/design/frontend-design-source-loop/migration-map.md';
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const activeContractFiles = new Set([
  '00-brief.md',
  '02-design-system/component-foundation/option-e-information-and-typography-contract.md',
  '03-layout/option-e-responsive-layout-contract.md',
  '03-option-e-component-extraction/option-e-component-registry.md',
  '03-option-e-component-extraction/option-e-component-tree.md',
  '03-option-e-component-extraction/option-e-data-contract.md',
  '03-option-e-component-extraction/option-e-design-token-map.md',
  '04-components/option-e-component-contracts.md',
  '04-components/option-e-repeated-components.md',
  '04-components/option-e-state-interaction-contract.md',
  '06-implementation-handoff/implementation-contract.md',
  '06-implementation-handoff/validation-checklist.md',
]);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function walk(relativeDir) {
  const absoluteDir = path.join(repoRoot, relativeDir);
  const entries = await readdir(absoluteDir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relativePath = path.join(relativeDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(relativePath)));
    } else {
      files.push(relativePath);
    }
  }
  return files;
}

function classify(relativePath) {
  const localPath = relativePath.slice(`${sourceRoot}/`.length);
  const extension = path.extname(localPath);

  if (activeContractFiles.has(localPath)) {
    return {
      status: 'active',
      reason:
        'Stable Option E contract or handoff document suitable for normalized source loop promotion.',
      allowedUse: 'May seed source-loop contracts after dynamic data policy is preserved.',
      targetAction: 'Keep indexed in migration map and active contract index when promoted.',
    };
  }

  if (
    localPath.startsWith('07-browser-review/component-comparison/') ||
    localPath.startsWith('07-browser-review/component-comparison/current/') ||
    localPath.startsWith('07-browser-review/component-comparison/target') ||
    localPath.startsWith('07-browser-review/component-comparison/component-remediation-packets/') ||
    (localPath.startsWith('07-browser-review/') && ['.png', '.json'].includes(extension))
  ) {
    return {
      status: 'generated',
      reason: 'Browser review or component comparison output is run-specific visual evidence.',
      allowedUse:
        'May be referenced by validation artifacts, score deltas, or dispatch integration only.',
      targetAction: 'Keep as evidence; do not promote as source design truth.',
    };
  }

  if (['.png', '.html'].includes(extension)) {
    return {
      status: 'generated',
      reason: 'Rendered visual/workbench artifact rather than stable source contract text.',
      allowedUse: 'May help visual review or manual comparison.',
      targetAction: 'Keep outside active source contracts.',
    };
  }

  if (localPath.includes('/scripts/') || ['.cjs', '.css', '.js'].includes(extension)) {
    return {
      status: 'archive',
      reason:
        'Legacy generation helper or workbench implementation detail from the observer visual archive.',
      allowedUse: 'Do not use during normal design editor execution unless explicitly migrated.',
      targetAction: 'Leave archived or replace with design-editor owned tooling.',
    };
  }

  if (
    localPath.startsWith('01-style-directions/option-e.') ||
    localPath.startsWith('02-direction-synthesis/selected-direction-summary') ||
    localPath.startsWith('02-design-system/') ||
    localPath.startsWith('03-layout/') ||
    localPath.startsWith('03-option-e-component-extraction/') ||
    localPath.startsWith('04-components/') ||
    localPath.startsWith('08-loop-quality-improvement/')
  ) {
    return {
      status: 'reference',
      reason:
        'Useful Option E rationale, taxonomy, review, or remediation history that needs normalization before promotion.',
      allowedUse: 'May inform a new source-loop contract through the promotion rule.',
      targetAction:
        'Reference only unless converted into a stable contract with owner, gap type, and validation evidence.',
    };
  }

  return {
    status: 'archive',
    reason: 'Discarded direction, prompt history, legacy note, or broad observer loop context.',
    allowedUse: 'Do not use during normal execution.',
    targetAction: 'Keep for project history only.',
  };
}

const files = (await walk(sourceRoot)).sort();
const migrationMap = await readFile(path.join(repoRoot, migrationMapPath), 'utf8');
const entries = files.map(sourcePath => {
  const classification = classify(sourcePath);
  return { sourcePath, ...classification };
});

const summary = entries.reduce(
  (counts, entry) => {
    counts[entry.status] += 1;
    return counts;
  },
  { active: 0, reference: 0, archive: 0, generated: 0 },
);

const report = {
  schemaVersion: 'visual-loop-migration-audit/v1',
  id: 'visual-loop-migration-audit-initial-preview-scaffold',
  runId,
  generatedAt: new Date().toISOString(),
  sourceRoot,
  migrationMapPath,
  fileCount: entries.length,
  summary,
  entries,
  assertions: {
    allFilesClassified: entries.length === files.length && entries.every(entry => entry.status),
    activeEntriesAreMarkdownOrContracts: entries
      .filter(entry => entry.status === 'active')
      .every(entry => entry.sourcePath.endsWith('.md')),
    generatedArtifactsNotPromotedAsSourceTruth: entries
      .filter(entry => entry.status === 'generated')
      .every(entry => !activeContractFiles.has(entry.sourcePath.slice(`${sourceRoot}/`.length))),
    optionEReferenceSeparatedFromDynamicValues: entries
      .filter(entry => entry.sourcePath.includes('option-e'))
      .every(entry => entry.status !== 'active' || entry.reason.includes('contract')),
    migrationMapRemainsSourceContract:
      migrationMap.includes('## Promotion Rule') && migrationMap.includes('dynamic data policy'),
  },
  notes: [
    'This audit is generated evidence for DEL-001 and does not replace migration-map.md as the source contract.',
    'Generated browser review artifacts remain validation evidence only.',
    'Reference items must be normalized before promotion into active source-loop contracts.',
  ],
};

assert(report.assertions.allFilesClassified, 'Every visual-design-loop file must be classified.');
assert(
  report.assertions.activeEntriesAreMarkdownOrContracts,
  'Active migration entries must be contract-like markdown files.',
);
assert(
  report.assertions.generatedArtifactsNotPromotedAsSourceTruth,
  'Generated artifacts must not be promoted as source truth.',
);
assert(
  report.assertions.migrationMapRemainsSourceContract,
  'migration-map.md must keep the promotion rule.',
);

const outputPath = path.join(runDir, 'visual-loop-migration-audit.json');
const markdownPath = path.join(runDir, 'visual-loop-migration-audit.md');
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`);
await writeFile(
  markdownPath,
  [
    '# Visual Loop Migration Audit',
    '',
    `Run: \`${runId}\``,
    '',
    `Source root: \`${sourceRoot}\``,
    '',
    `Files classified: ${report.fileCount}`,
    '',
    '## Summary',
    '',
    '| Status | Count |',
    '|---|---:|',
    `| active | ${summary.active} |`,
    `| reference | ${summary.reference} |`,
    `| archive | ${summary.archive} |`,
    `| generated | ${summary.generated} |`,
    '',
    '## Active Entries',
    '',
    '| Source | Target Action |',
    '|---|---|',
    ...entries
      .filter(entry => entry.status === 'active')
      .map(entry => `| \`${entry.sourcePath}\` | ${entry.targetAction} |`),
    '',
    '## Reference Entries To Normalize',
    '',
    '| Source | Reason |',
    '|---|---|',
    ...entries
      .filter(entry => entry.status === 'reference')
      .slice(0, 40)
      .map(entry => `| \`${entry.sourcePath}\` | ${entry.reason} |`),
    '',
    entries.filter(entry => entry.status === 'reference').length > 40
      ? `_Reference list truncated in markdown; see visual-loop-migration-audit.json for all entries._`
      : '',
    '',
  ].join('\n'),
);

console.log(`visual loop migration audit exported: ${path.relative(repoRoot, outputPath)}`);
