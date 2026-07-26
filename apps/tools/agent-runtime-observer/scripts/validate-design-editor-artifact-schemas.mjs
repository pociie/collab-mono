import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const runId = process.argv[2] || '2026-07-09-module-priority-preview-scaffold';
const runDir = `resources/artifacts/design-editor/runs/${runId}`;
const schemaRoot = 'resources/plan/design/editor-model';
const outputJsonPath = `${runDir}/schema-validation-report.json`;
const outputMdPath = `${runDir}/schema-validation-report.md`;

const validations = [
  [
    'edit-requests',
    `${runDir}/edit-requests.json`,
    `${schemaRoot}/design-edit-request.schema.json`,
    'array-items',
  ],
  [
    'edit-tasks',
    `${runDir}/edit-tasks.json`,
    `${schemaRoot}/design-edit-task.schema.json`,
    'array-items',
  ],
  [
    'edit-batches',
    `${runDir}/batches.json`,
    `${schemaRoot}/design-edit-batch.schema.json`,
    'array-items',
  ],
  [
    'editable-design-model',
    `${runDir}/editable-design-model.json`,
    `${schemaRoot}/editable-design-model.schema.json`,
    'document',
  ],
  [
    'preview-patches',
    `${runDir}/preview-patches.json`,
    `${schemaRoot}/preview-patch.schema.json`,
    'array-items',
  ],
  [
    'preview-review-report',
    `${runDir}/preview-review-report.json`,
    `${schemaRoot}/preview-review-report.schema.json`,
    'document',
  ],
  [
    'source-patch-plan',
    `${runDir}/source-patch-plan.json`,
    `${schemaRoot}/source-patch-plan.schema.json`,
    'document',
  ],
  [
    'source-apply-approval',
    `${runDir}/source-apply-approval.json`,
    `${schemaRoot}/source-apply-approval.schema.json`,
    'document',
  ],
  [
    'source-apply-report',
    `${runDir}/source-apply-report.json`,
    `${schemaRoot}/source-apply-report.schema.json`,
    'document',
  ],
  [
    'source-revert-report',
    `${runDir}/source-revert-report.json`,
    `${schemaRoot}/source-apply-report.schema.json`,
    'document',
  ],
  [
    'source-apply-guard-report',
    `${runDir}/source-apply-guard-report.json`,
    `${schemaRoot}/source-apply-guard-report.schema.json`,
    'document',
  ],
  [
    'source-approval-readiness-report',
    `${runDir}/source-approval-readiness-report.json`,
    `${schemaRoot}/source-approval-readiness-report.schema.json`,
    'document',
  ],
  [
    'source-approval-decision-packet',
    `${runDir}/source-approval-decision-packet.json`,
    `${schemaRoot}/source-approval-decision-packet.schema.json`,
    'document',
  ],
  [
    'current-source-apply-approval-decision-packet',
    `${runDir}/current-source-apply-approval-decision-packet.json`,
    `${schemaRoot}/current-source-apply-approval-decision-packet.schema.json`,
    'document',
  ],
  [
    'current-source-apply-approval-decision-validation-report',
    `${runDir}/current-source-apply-approval-decision-validation-report.json`,
    `${schemaRoot}/schema-validation-report.schema.json`,
    'document',
  ],
  [
    'source-approval-update-proposal',
    `${runDir}/source-approval-update-proposal.json`,
    `${schemaRoot}/source-approval-update-proposal.schema.json`,
    'document',
  ],
  [
    'source-approval-update-apply-report',
    `${runDir}/source-approval-update-apply-report.json`,
    `${schemaRoot}/source-approval-update-apply-report.schema.json`,
    'document',
  ],
  [
    'source-apply-work-packets',
    `${runDir}/source-apply-work-packets.json`,
    `${schemaRoot}/source-apply-work-packets.schema.json`,
    'document',
  ],
  [
    'source-apply-work-report',
    `${runDir}/source-apply-work-report.json`,
    `${schemaRoot}/source-apply-work-report.schema.json`,
    'document',
  ],
  [
    'source-apply-work-revert-report',
    `${runDir}/source-apply-work-revert-report.json`,
    `${schemaRoot}/source-apply-work-report.schema.json`,
    'document',
  ],
  [
    'source-candidates',
    `${runDir}/source-candidates.json`,
    `${schemaRoot}/source-candidates.schema.json`,
    'document',
  ],
  [
    'source-candidate-plan',
    `${runDir}/source-candidate-plan.json`,
    `${schemaRoot}/source-candidate-plan.schema.json`,
    'document',
  ],
  [
    'source-candidate-work-packets',
    `${runDir}/source-candidate-work-packets.json`,
    `${schemaRoot}/source-candidate-work-packets.schema.json`,
    'document',
  ],
  [
    'source-candidate-merge-proposal',
    `${runDir}/source-candidate-merge-proposal.json`,
    `${schemaRoot}/source-candidate-merge-proposal.schema.json`,
    'document',
  ],
  [
    'source-candidate-merge-approval',
    `${runDir}/source-candidate-merge-approval.json`,
    `${schemaRoot}/source-candidate-merge-approval.schema.json`,
    'document',
  ],
  [
    'source-candidate-merge-apply-report',
    `${runDir}/source-candidate-merge-apply-report.json`,
    `${schemaRoot}/source-candidate-merge-apply-report.schema.json`,
    'document',
  ],
  [
    'source-structure-map',
    `${runDir}/source-structure-map.json`,
    `${schemaRoot}/source-structure-map.schema.json`,
    'document',
  ],
  [
    'source-structure-packet',
    `${runDir}/source-structure-packet.json`,
    `${schemaRoot}/source-structure-packet.schema.json`,
    'document',
  ],
  [
    'source-structure-decision-packet',
    `${runDir}/source-structure-decision-packet.json`,
    `${schemaRoot}/source-structure-decision-packet.schema.json`,
    'document',
  ],
  [
    'source-structure-operation-plan',
    `${runDir}/source-structure-operation-plan.json`,
    `${schemaRoot}/source-structure-operation-plan.schema.json`,
    'document',
  ],
  [
    'source-structure-work-packets',
    `${runDir}/source-structure-work-packets.json`,
    `${schemaRoot}/source-structure-work-packets.schema.json`,
    'document',
  ],
  [
    'source-structure-patch-proposal',
    `${runDir}/source-structure-patch-proposal.json`,
    `${schemaRoot}/source-structure-patch-proposal.schema.json`,
    'document',
  ],
  [
    'source-structure-patch-decision-packet',
    `${runDir}/source-structure-patch-decision-packet.json`,
    `${schemaRoot}/source-structure-patch-decision-packet.schema.json`,
    'document',
  ],
  [
    'source-structure-apply-plan',
    `${runDir}/source-structure-apply-plan.json`,
    `${schemaRoot}/source-structure-apply-plan.schema.json`,
    'document',
  ],
  [
    'source-structure-apply-guard-report',
    `${runDir}/source-structure-apply-guard-report.json`,
    `${schemaRoot}/source-structure-apply-guard-report.schema.json`,
    'document',
  ],
  [
    'source-structure-artifacts-schema-validation-report',
    `${runDir}/source-structure-artifacts-schema-validation-report.json`,
    `${schemaRoot}/schema-validation-report.schema.json`,
    'document',
  ],
  [
    'dispatch-integration',
    `${runDir}/design-dispatch-integration.json`,
    `${schemaRoot}/design-dispatch-integration.schema.json`,
    'document',
  ],
  [
    'dispatch-execution-report',
    `${runDir}/design-dispatch-execution-report.json`,
    `${schemaRoot}/design-dispatch-execution-report.schema.json`,
    'document',
  ],
  [
    'visual-loop-migration-audit',
    `${runDir}/visual-loop-migration-audit.json`,
    `${schemaRoot}/visual-loop-migration-audit.schema.json`,
    'document',
  ],
  [
    'component-contract-promotion-audit',
    `${runDir}/component-contract-promotion-audit.json`,
    `${schemaRoot}/component-contract-promotion-audit.schema.json`,
    'document',
  ],
  [
    'responsibility-extension-report',
    `${runDir}/responsibility-extension-report.json`,
    `${schemaRoot}/responsibility-extension-report.schema.json`,
    'document',
  ],
  [
    'lifecycle-support-report',
    `${runDir}/lifecycle-support-report.json`,
    `${schemaRoot}/lifecycle-support-report.schema.json`,
    'document',
  ],
  [
    'visual-audit-run',
    `${runDir}/visual-audit-run.json`,
    `${schemaRoot}/visual-audit-run.schema.json`,
    'document',
  ],
  [
    'score-delta-baseline',
    `${runDir}/score-delta-baseline.json`,
    `${schemaRoot}/score-delta-baseline.schema.json`,
    'document',
  ],
  [
    'score-delta-summary',
    `${runDir}/score-delta-summary.json`,
    `${schemaRoot}/score-delta-summary.schema.json`,
    'document',
  ],
  [
    'score-delta-comparison',
    `${runDir}/score-delta-comparison.json`,
    `${schemaRoot}/score-delta-comparison.schema.json`,
    'document',
  ],
  [
    'design-overlay-smoke',
    `${runDir}/design-editor-overlay-smoke.json`,
    `${schemaRoot}/design-editor-overlay-smoke.schema.json`,
    'document',
  ],
  [
    'design-settings-label-leak-audit',
    `${runDir}/design-settings-label-leak-audit.json`,
    `${schemaRoot}/design-settings-label-leak-audit.schema.json`,
    'document',
  ],
  [
    'live-queue-snapshot',
    `${runDir}/live-queue-snapshot.json`,
    `${schemaRoot}/design-queue-snapshot.schema.json`,
    'document',
  ],
  [
    'live-preview-review-snapshot',
    `${runDir}/live-preview-review-snapshot.json`,
    `${schemaRoot}/live-preview-review-snapshot.schema.json`,
    'document',
  ],
  [
    'validation-result',
    `${runDir}/validation-result.json`,
    `${schemaRoot}/validation-result.schema.json`,
    'document',
  ],
  [
    'run-manifest',
    `${runDir}/run-manifest.json`,
    `${schemaRoot}/design-editor-run-manifest.schema.json`,
    'document',
  ],
  [
    'refresh-report',
    `${runDir}/refresh-report.json`,
    `${schemaRoot}/design-editor-refresh-report.schema.json`,
    'document',
  ],
  [
    'next-action-report',
    `${runDir}/next-action-report.json`,
    `${schemaRoot}/next-action-report.schema.json`,
    'document',
  ],
  [
    'post-approval-execution-plan',
    `${runDir}/post-approval-execution-plan.json`,
    `${schemaRoot}/post-approval-execution-plan.schema.json`,
    'document',
  ],
  [
    'post-approval-execution-plan-validation-report',
    `${runDir}/post-approval-execution-plan-validation-report.json`,
    `${schemaRoot}/schema-validation-report.schema.json`,
    'document',
  ],
  [
    'post-apply-visual-validation-readiness',
    `${runDir}/post-apply-visual-validation-readiness.json`,
    `${schemaRoot}/post-apply-visual-validation-readiness.schema.json`,
    'document',
  ],
  [
    'plan-completion-audit',
    `${runDir}/plan-completion-audit.json`,
    `${schemaRoot}/plan-completion-audit.schema.json`,
    'document',
  ],
  [
    'run-index',
    'resources/artifacts/design-editor/run-index.json',
    `${schemaRoot}/design-editor-run-index.schema.json`,
    'document',
  ],
  [
    'run-comparison-report',
    'resources/artifacts/design-editor/run-comparison-report.json',
    `${schemaRoot}/design-editor-run-comparison-report.schema.json`,
    'document',
  ],
];

const currentSourceApplyRequiredValidationIds = new Set([
  'source-patch-plan',
  'source-apply-approval',
  'current-source-apply-approval-decision-packet',
  'current-source-apply-approval-decision-validation-report',
  'source-approval-update-proposal',
  'source-approval-update-apply-report',
  'source-apply-work-packets',
  'source-apply-work-report',
  'source-structure-map',
  'source-structure-packet',
  'source-structure-decision-packet',
  'source-structure-operation-plan',
  'source-structure-work-packets',
  'source-structure-patch-proposal',
  'source-structure-patch-decision-packet',
  'source-structure-apply-plan',
  'source-structure-apply-guard-report',
  'source-structure-artifacts-schema-validation-report',
  'design-settings-label-leak-audit',
  'live-queue-snapshot',
  'post-approval-execution-plan',
  'post-approval-execution-plan-validation-report',
  'post-apply-visual-validation-readiness',
  'plan-completion-audit',
]);

function formatPath(parts) {
  return parts.length ? parts.join('.') : '$';
}

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(repoRoot, relativePath), 'utf8'));
}

async function fileExists(relativePath) {
  try {
    await access(path.join(repoRoot, relativePath));
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

function allowsType(schemaType, actualType) {
  const allowed = Array.isArray(schemaType) ? schemaType : [schemaType];
  return allowed.includes(actualType);
}

function actualTypeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (Number.isInteger(value)) return 'integer';
  return typeof value;
}

function validateValue(value, schema, parts = []) {
  if (!schema || typeof schema !== 'object') return [];
  const errors = [];

  if (Object.prototype.hasOwnProperty.call(schema, 'const') && value !== schema.const) {
    errors.push({
      path: formatPath(parts),
      message: `expected const ${JSON.stringify(schema.const)}, received ${JSON.stringify(value)}`,
    });
  }

  if (schema.enum && !schema.enum.includes(value)) {
    errors.push({
      path: formatPath(parts),
      message: `expected one of ${schema.enum.map(item => JSON.stringify(item)).join(', ')}, received ${JSON.stringify(value)}`,
    });
  }

  if (schema.type) {
    const actualType = actualTypeOf(value);
    const matches =
      actualType === 'integer'
        ? allowsType(schema.type, 'integer') || allowsType(schema.type, 'number')
        : allowsType(schema.type, actualType);
    if (!matches) {
      errors.push({
        path: formatPath(parts),
        message: `expected type ${JSON.stringify(schema.type)}, received ${actualType}`,
      });
      return errors;
    }
  }

  if (
    schema.type === 'object' ||
    (schema.properties && value && typeof value === 'object' && !Array.isArray(value))
  ) {
    const required = schema.required || [];
    for (const key of required) {
      if (!Object.prototype.hasOwnProperty.call(value, key)) {
        errors.push({ path: formatPath([...parts, key]), message: 'missing required property' });
      }
    }

    const properties = schema.properties || {};
    for (const [key, childSchema] of Object.entries(properties)) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        errors.push(...validateValue(value[key], childSchema, [...parts, key]));
      }
    }

    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.prototype.hasOwnProperty.call(properties, key)) {
          errors.push({
            path: formatPath([...parts, key]),
            message: 'unexpected additional property',
          });
        }
      }
    }
  }

  if (schema.type === 'array' || Array.isArray(value)) {
    if (schema.minItems && value.length < schema.minItems) {
      errors.push({
        path: formatPath(parts),
        message: `expected at least ${schema.minItems} items, received ${value.length}`,
      });
    }
    if (schema.items) {
      value.forEach((item, index) => {
        errors.push(...validateValue(item, schema.items, [...parts, `[${index}]`]));
      });
    }
  }

  return errors;
}

function renderMarkdown(report) {
  const rows = report.validations
    .map(
      validation =>
        `| \`${validation.id}\` | ${validation.status} | ${validation.errorCount} | \`${validation.artifact}\` | \`${validation.schema}\` |`,
    )
    .join('\n');
  const failed = report.validations
    .filter(validation => validation.status === 'fail')
    .flatMap(validation =>
      validation.errors.map(error => `- \`${validation.id}\` ${error.path}: ${error.message}`),
    );

  return `# Schema Validation Report

## Summary

| Field | Value |
|---|---:|
| artifact count | ${report.summary.artifactCount} |
| schema count | ${report.summary.schemaCount} |
| passed | ${report.summary.passedCount} |
| failed | ${report.summary.failedCount} |
| errors | ${report.summary.errorCount} |

## Validations

| Id | Status | Errors | Artifact | Schema |
|---|---|---:|---|---|
${rows}

## Failures

${failed.length ? failed.join('\n') : '- none'}
`;
}

const results = [];
const parsedSchemas = new Set();
let parseErrorCount = 0;
const skippedValidations = [];
const currentSourceApplyProfile = await fileExists(
  `${runDir}/current-source-apply-approval-decision-packet.json`,
);
const requiredValidationIds = currentSourceApplyProfile
  ? currentSourceApplyRequiredValidationIds
  : new Set(validations.map(([id]) => id));

for (const [id, artifact, schemaPath, mode] of validations) {
  try {
    const artifactExists = await fileExists(artifact);
    if (!artifactExists && !requiredValidationIds.has(id)) {
      skippedValidations.push({
        id,
        artifact,
        reason: currentSourceApplyProfile
          ? 'not required for current-source-apply profile'
          : 'not required',
      });
      continue;
    }
    const [document, schema] = await Promise.all([readJson(artifact), readJson(schemaPath)]);
    parsedSchemas.add(schemaPath);
    const values = mode === 'array-items' ? document : [document];
    const errors =
      mode === 'array-items' && !Array.isArray(document)
        ? [
            {
              path: '$',
              message: 'expected artifact root to be an array for array-items validation',
            },
          ]
        : values.flatMap((value, index) =>
            validateValue(value, schema, mode === 'array-items' ? [`[${index}]`] : []),
          );
    results.push({
      id,
      artifact,
      schema: schemaPath,
      mode,
      status: errors.length ? 'fail' : 'pass',
      errorCount: errors.length,
      errors,
    });
  } catch (error) {
    parseErrorCount += 1;
    results.push({
      id,
      artifact,
      schema: schemaPath,
      mode,
      status: 'fail',
      errorCount: 1,
      errors: [{ path: '$', message: error.message }],
    });
  }
}

const failedCount = results.filter(result => result.status === 'fail').length;
const errorCount = results.reduce((total, result) => total + result.errorCount, 0);
const report = {
  schemaVersion: 'schema-validation-report/v1',
  id: `schema-validation-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  summary: {
    artifactCount: validations.length,
    schemaCount: parsedSchemas.size,
    passedCount: results.length - failedCount,
    failedCount,
    errorCount,
  },
  validations: results,
  assertions: {
    allArtifactsParsed: parseErrorCount === 0,
    allMappedArtifactsValidated: failedCount === 0,
    allSchemasParsed: parseErrorCount === 0,
    allValidationsPassed: failedCount === 0,
    allRequiredArtifactsValidated: failedCount === 0,
    optionalArtifactsSkipped: skippedValidations.length > 0,
  },
  notes: [
    `Validation profile: ${currentSourceApplyProfile ? 'current-source-apply' : 'full-run'}.`,
    `Skipped optional artifacts: ${skippedValidations.length}.`,
    'This validator intentionally covers the JSON Schema subset used by the local design editor schemas.',
    'It strengthens the previous JSON.parse-only validation without adding an external package dependency.',
  ],
};

await writeFile(path.join(repoRoot, outputJsonPath), `${JSON.stringify(report, null, 2)}\n`);
await writeFile(path.join(repoRoot, outputMdPath), renderMarkdown(report));

if (failedCount > 0) {
  throw new Error(`schema validation failed for ${failedCount} artifacts; see ${outputJsonPath}`);
}

console.log(`schema validation report exported: ${outputJsonPath}`);
