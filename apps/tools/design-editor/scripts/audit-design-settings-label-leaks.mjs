import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const args = process.argv.slice(2);
const runId =
  args.find(arg => !arg.startsWith('--')) || '2026-07-11-figma-settings-evidence-discovery';
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const reportPath = path.join(runDir, 'design-settings-label-leak-audit.json');
const markdownPath = path.join(runDir, 'design-settings-label-leak-audit.md');

const reportChecks = [
  {
    id: 'figma-settings-dedicated-controls',
    artifact: 'figma-settings-dedicated-controls-smoke.json',
    requiredStatus: 'pass',
    checks: [
      [
        'result.sourceInternalsHidden',
        'Source adapter/token/source fields are hidden in dedicated controls.',
      ],
      [
        'result.rawIdsHidden',
        'Raw runtime-control ids and CSS variables are hidden in runtime controls.',
      ],
      ['result.stateInternalsHidden', 'State preview ids and data attributes are hidden.'],
      ['result.variablesInternalsHidden', 'Token paths, token ids, and CSS variables are hidden.'],
      [
        'result.strokeInternalsHidden',
        'Stroke registry ids, data attributes, and CSS variables are hidden.',
      ],
      ['result.effectInternalsHidden', 'Effect registry ids and CSS variables are hidden.'],
      ['result.fillInternalsHidden', 'Fill registry ids and CSS variables are hidden.'],
      ['result.positionInternalsHidden', 'Position registry ids and CSS variables are hidden.'],
      [
        'result.autoLayoutInternalsHidden',
        'Auto Layout registry ids and CSS variables are hidden.',
      ],
      ['result.typographyInternalsHidden', 'Typography registry ids and CSS variables are hidden.'],
      [
        'result.componentPropertyInternalsHidden',
        'Component property ids and data attributes are hidden.',
      ],
    ],
  },
  {
    id: 'tools-design-editor-shell',
    artifact: 'tools-design-editor-shell-smoke.json',
    requiredStatus: 'pass',
    checks: [
      ['result.componentTreeHidden', 'Component tree diagnostics are hidden by default.'],
      ['result.anatomyPanelHidden', 'Anatomy and Selected element copy are hidden by default.'],
      ['result.editableModelHidden', 'Editable model copy is hidden by default.'],
      ['result.diagnosticsHidden', 'Diagnostics copy is hidden by default.'],
      ['result.mcpAdapterHidden', 'MCP adapter copy is hidden by default.'],
      [
        'result.internalClassificationHidden',
        'Internal component classification labels are hidden.',
      ],
      ['result.sourceMappingInternalsHidden', 'Source-mapping planning state is hidden.'],
      ['result.rawIdLabelsHidden', 'Raw node/property ids are hidden.'],
      ['result.sourcePlanDiagnosticsHidden', 'Source plan diagnostics are hidden by default.'],
    ],
  },
  {
    id: 'tools-design-editor-preview-host',
    artifact: 'tools-design-editor-preview-host-smoke.json',
    requiredStatus: 'pass',
    checks: [
      [
        'result.internalPanelsHidden',
        'Internal panels are hidden during preview-host interaction.',
      ],
      ['result.rawIdLabelsHidden', 'Raw ids are hidden during preview-host interaction.'],
    ],
  },
  {
    id: 'post-apply-validation-bridge',
    artifact: 'post-apply-validation-bridge-smoke.json',
    requiredStatus: 'pass',
    checks: [
      [
        'assertions.currentDesignSettingsSmokePassed',
        'Current Design settings smoke is included in post-apply bridge evidence.',
      ],
      [
        'assertions.implementationMetadataHidden',
        'Implementation metadata is hidden in post-apply bridge evidence.',
      ],
      [
        'assertions.componentPropertiesRemainApprovalGated',
        'Component property source mapping remains approval gated.',
      ],
    ],
  },
];

function getPath(value, dottedPath) {
  return dottedPath
    .split('.')
    .reduce(
      (current, key) => (current && typeof current === 'object' ? current[key] : undefined),
      value,
    );
}

function errorAt(source, checkPath, message) {
  return { source, path: checkPath, message };
}

await mkdir(runDir, { recursive: true });

const validations = [];
for (const item of reportChecks) {
  const artifactPath = path.join(runDir, item.artifact);
  const errors = [];
  let artifact = null;

  try {
    artifact = JSON.parse(await readFile(artifactPath, 'utf8'));
  } catch (error) {
    errors.push(
      errorAt(
        item.artifact,
        '$',
        `Artifact parse failed: ${error instanceof Error ? error.message : String(error)}`,
      ),
    );
  }

  if (artifact) {
    if (artifact.runId !== runId) {
      errors.push(
        errorAt(
          item.artifact,
          '$.runId',
          `Expected runId ${runId}, received ${String(artifact.runId)}.`,
        ),
      );
    }
    if (item.requiredStatus && artifact.status !== item.requiredStatus) {
      errors.push(
        errorAt(
          item.artifact,
          '$.status',
          `Expected status ${item.requiredStatus}, received ${String(artifact.status)}.`,
        ),
      );
    }
    for (const [checkPath, message] of item.checks) {
      if (getPath(artifact, checkPath) !== true) {
        errors.push(errorAt(item.artifact, `$.${checkPath}`, message));
      }
    }
  }

  validations.push({
    id: item.id,
    artifact: path.relative(repoRoot, artifactPath),
    status: errors.length ? 'fail' : 'pass',
    errorCount: errors.length,
    errors,
    checkedPaths: item.checks.map(([checkPath]) => checkPath),
  });
}

const failedCount = validations.filter(validation => validation.status === 'fail').length;
const errorCount = validations.reduce((total, validation) => total + validation.errorCount, 0);
const report = {
  schemaVersion: 'design-editor/design-settings-label-leak-audit/v1',
  id: `design-settings-label-leak-audit-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  status: failedCount === 0 ? 'pass' : 'fail',
  summary: {
    artifactCount: validations.length,
    passedCount: validations.length - failedCount,
    failedCount,
    errorCount,
  },
  validations,
  assertions: {
    allArtifactsParsed: validations.every(
      validation => !validation.errors.some(error => error.path === '$'),
    ),
    allRequiredReportsPassed: validations.every(
      validation => !validation.errors.some(error => error.path === '$.status'),
    ),
    allInternalMetadataHidden: failedCount === 0,
    allRawLabelsHidden: validations.every(
      validation =>
        validation.status === 'pass' ||
        !validation.errors.some(error => /raw|id|CSS|registry|data attribute/i.test(error.message)),
    ),
    diagnosticsHiddenByDefault:
      validations.find(validation => validation.id === 'tools-design-editor-shell')?.status ===
      'pass',
    componentPropertiesRemainApprovalGated:
      validations.find(validation => validation.id === 'post-apply-validation-bridge')?.status ===
      'pass',
  },
  notes: [
    'This audit fans in existing browser smoke reports so label-leak checks can run quickly without reopening Playwright.',
    'It is intentionally stricter than a source grep: user-facing rendered smoke evidence must prove implementation metadata is hidden.',
    'Run the browser smokes first when changing Design settings labels or control surfaces.',
  ],
};

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
await writeFile(markdownPath, markdownReport(report), 'utf8');

if (report.status !== 'pass') {
  console.error(`design settings label leak audit failed: ${errorCount} error(s)`);
  process.exitCode = 1;
} else {
  console.log(`design settings label leak audit passed: ${path.relative(repoRoot, reportPath)}`);
}

function markdownReport(reportValue) {
  const rows = reportValue.validations
    .map(
      validation =>
        `| \`${validation.id}\` | ${validation.status} | ${validation.errorCount} | \`${validation.artifact}\` |`,
    )
    .join('\n');
  const failures = reportValue.validations
    .filter(validation => validation.status === 'fail')
    .flatMap(validation =>
      validation.errors.map(error => `- \`${validation.id}\` ${error.path}: ${error.message}`),
    );

  return [
    '# Design Settings Label Leak Audit',
    '',
    `- Status: ${reportValue.status}`,
    `- Run: ${reportValue.runId}`,
    `- Artifacts: ${reportValue.summary.artifactCount}`,
    `- Errors: ${reportValue.summary.errorCount}`,
    '',
    '| Artifact | Status | Errors | Path |',
    '|---|---|---:|---|',
    rows,
    '',
    '## Failures',
    '',
    failures.length ? failures.join('\n') : '- none',
    '',
  ].join('\n');
}
