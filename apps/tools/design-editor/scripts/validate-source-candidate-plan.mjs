import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateComponentRecipeSourceProjection } from './component-recipe-source-artifact-validation.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const args = process.argv.slice(2);
const runId =
  args.find(arg => !arg.startsWith('--')) || '2026-07-09-module-priority-preview-scaffold';
const runDir = path.join(repoRoot, '.collab.artifact/tools/design-editor/runs', runId);
const artifactPath = path.join(runDir, 'source-candidate-plan.json');
const schemaPath = path.join(
  repoRoot,
  'docs/plan/design/editor-model/source-candidate-plan.schema.json',
);
const reportPath = path.join(runDir, 'source-candidate-plan-schema-validation-report.json');
const markdownPath = path.join(runDir, 'source-candidate-plan-schema-validation-report.md');

await mkdir(runDir, { recursive: true });

const errors = [];
let artifact = null;
let schema = null;

try {
  artifact = JSON.parse(await readFile(artifactPath, 'utf8'));
} catch (error) {
  errors.push(errorAt('$', `source-candidate-plan artifact parse failed: ${messageFrom(error)}`));
}

try {
  schema = JSON.parse(await readFile(schemaPath, 'utf8'));
} catch (error) {
  errors.push(
    errorAt('$schema', `source-candidate-plan schema parse failed: ${messageFrom(error)}`),
  );
}

if (artifact) {
  validateSourceCandidatePlan(artifact, errors);
}

const status = errors.length === 0 ? 'pass' : 'fail';
const report = {
  schemaVersion: 'schema-validation-report/v1',
  id: `source-candidate-plan-schema-validation-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  summary: {
    artifactCount: 1,
    schemaCount: schema ? 1 : 0,
    passedCount: status === 'pass' ? 1 : 0,
    failedCount: status === 'pass' ? 0 : 1,
    errorCount: errors.length,
  },
  validations: [
    {
      id: 'source-candidate-plan',
      artifact: path.relative(repoRoot, artifactPath),
      schema: path.relative(repoRoot, schemaPath),
      mode: 'document',
      status,
      errorCount: errors.length,
      errors,
    },
  ],
  assertions: {
    allArtifactsParsed: Boolean(artifact),
    allMappedArtifactsValidated: status === 'pass',
    allSchemasParsed: Boolean(schema),
    allValidationsPassed: status === 'pass',
    sourceApplyBlockedAtDocumentLevel: artifact?.sourceApplyAllowed === false,
    sourceApplyBlockedAtOperationLevel:
      Array.isArray(artifact?.operations) &&
      artifact.operations.every(operation => operation.sourceApplyAllowed === false),
  },
  notes: [
    'Source candidate plan is a planning artifact only.',
    'The validation asserts sourceApplyAllowed remains false at document and operation level.',
    'The validation also checks summary counts against the serialized operations.',
  ],
};

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
await writeFile(markdownPath, markdownReport(report), 'utf8');

if (status !== 'pass') {
  console.error(`source candidate plan schema validation failed: ${errors.length} error(s)`);
  process.exitCode = 1;
} else {
  console.log(
    `source candidate plan schema validation passed: ${path.relative(repoRoot, reportPath)}`,
  );
}

function validateSourceCandidatePlan(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/source-candidate-plan/v1',
    '$.schemaVersion',
    sink,
  );
  requireString(value.id, '$.id', sink);
  requireString(value.appId, '$.appId', sink);
  requireString(value.runId, '$.runId', sink);
  requireString(value.generatedAt, '$.generatedAt', sink);
  requireEqual(value.sourceApplyAllowed, false, '$.sourceApplyAllowed', sink);
  requireArray(value.acceptedPreviewPatchIds, '$.acceptedPreviewPatchIds', sink);
  requireArray(value.writeScopes, '$.writeScopes', sink);
  requireArray(value.operations, '$.operations', sink);
  requireObject(value.summary, '$.summary', sink);
  requireArray(value.notes, '$.notes', sink);

  const operations = Array.isArray(value.operations) ? value.operations : [];
  const writeScopes = Array.isArray(value.writeScopes) ? value.writeScopes : [];
  const acceptedPreviewPatchIds = Array.isArray(value.acceptedPreviewPatchIds)
    ? value.acceptedPreviewPatchIds
    : [];
  for (const [index, operation] of operations.entries()) {
    validateOperation(operation, `$.operations[${index}]`, sink);
  }

  if (value.summary) {
    requireEqual(value.summary.candidateCount, operations.length, '$.summary.candidateCount', sink);
    requireEqual(value.summary.operationCount, operations.length, '$.summary.operationCount', sink);
    requireEqual(
      value.summary.approvalRequired,
      operations.filter(operation => operation?.approvalRequired === true).length,
      '$.summary.approvalRequired',
      sink,
    );
    requireEqual(
      value.summary.blocked,
      operations.filter(operation => operation?.status === 'blocked').length,
      '$.summary.blocked',
      sink,
    );
    requireEqual(
      value.summary.writeScopeCount,
      writeScopes.length,
      '$.summary.writeScopeCount',
      sink,
    );
    requireEqual(
      value.summary.acceptedPreviewCount,
      acceptedPreviewPatchIds.length,
      '$.summary.acceptedPreviewCount',
      sink,
    );
  }
}

function validateOperation(operation, pointer, sink) {
  requireObject(operation, pointer, sink);
  requireString(operation.candidateId, `${pointer}.candidateId`, sink);
  requireString(operation.nodeId, `${pointer}.nodeId`, sink);
  requireString(operation.targetSelector, `${pointer}.targetSelector`, sink, { allowEmpty: true });
  requireString(operation.operationKind, `${pointer}.operationKind`, sink);
  requireOneOf(
    operation.status,
    ['candidate', 'blocked', 'approval-required'],
    `${pointer}.status`,
    sink,
  );
  requireOneOf(
    operation.planAction,
    ['propose-source-operation', 'needs-source-mapping', 'blocked'],
    `${pointer}.planAction`,
    sink,
  );
  requireBoolean(operation.approvalRequired, `${pointer}.approvalRequired`, sink);
  requireEqual(operation.sourceApplyAllowed, false, `${pointer}.sourceApplyAllowed`, sink);
  requireString(operation.reason, `${pointer}.reason`, sink);
  optionalString(operation.property, `${pointer}.property`, sink);
  optionalString(operation.value, `${pointer}.value`, sink);
  optionalString(operation.targetFile, `${pointer}.targetFile`, sink);
  optionalString(operation.sourceAdapter, `${pointer}.sourceAdapter`, sink);
  optionalString(operation.tokenPath, `${pointer}.tokenPath`, sink);
  optionalString(operation.editStrategy, `${pointer}.editStrategy`, sink);
  optionalString(operation.layoutContextSummary, `${pointer}.layoutContextSummary`, sink);
  optionalEditPatchIntent(
    operation.editPatchIntent,
    `${pointer}.editPatchIntent`,
    operation.candidateId,
    sink,
  );
  const registeredComponentRecipe = validateComponentRecipeSourceProjection(
    operation,
    pointer,
    operation.candidateId,
    sink,
  );
  requireOneOf(
    operation.guardrailLevel,
    [
      'safe-css-variable',
      'token-reference',
      'responsive-layout-review',
      'structural-review',
      'blocked',
    ],
    `${pointer}.guardrailLevel`,
    sink,
  );
  requireArray(operation.guardrailChecks, `${pointer}.guardrailChecks`, sink);
  requireOneOf(operation.sourceRisk, ['low', 'medium', 'high'], `${pointer}.sourceRisk`, sink);
  const guardrailChecks = Array.isArray(operation.guardrailChecks) ? operation.guardrailChecks : [];
  for (const [index, check] of guardrailChecks.entries()) {
    requireString(check, `${pointer}.guardrailChecks[${index}]`, sink);
  }

  if (operation.status === 'blocked' && operation.planAction !== 'blocked') {
    sink.push(errorAt(`${pointer}.planAction`, 'Blocked operations must use planAction=blocked.'));
  }
  if (operation.status === 'blocked' && operation.sourceRisk !== 'high') {
    sink.push(
      errorAt(`${pointer}.sourceRisk`, 'Blocked operations must declare high source risk.'),
    );
  }
  if (operation.status === 'approval-required' && operation.approvalRequired !== true) {
    sink.push(
      errorAt(
        `${pointer}.approvalRequired`,
        'Approval-required operations must set approvalRequired=true.',
      ),
    );
  }
  if (
    operation.status === 'approval-required' &&
    !guardrailChecks.includes('source-approval-required')
  ) {
    sink.push(
      errorAt(
        `${pointer}.guardrailChecks`,
        'Approval-required operations must include source-approval-required guardrail check.',
      ),
    );
  }
  if (operation.guardrailLevel === 'token-reference') {
    if (operation.sourceAdapter !== 'token-reference') {
      sink.push(
        errorAt(
          `${pointer}.sourceAdapter`,
          'Token reference operations must use sourceAdapter=token-reference.',
        ),
      );
    }
    if (typeof operation.tokenPath !== 'string' || operation.tokenPath.length === 0) {
      sink.push(
        errorAt(
          `${pointer}.tokenPath`,
          'Token reference operations must preserve a non-empty tokenPath.',
        ),
      );
    }
    if (!guardrailChecks.includes('token-reference-preserved')) {
      sink.push(
        errorAt(
          `${pointer}.guardrailChecks`,
          'Token reference operations must include token-reference-preserved guardrail check.',
        ),
      );
    }
    if (operation.planAction !== 'propose-source-operation') {
      sink.push(
        errorAt(
          `${pointer}.planAction`,
          'Token reference operations must remain source-operation proposals behind approval.',
        ),
      );
    }
  }
  if (operation.guardrailLevel === 'structural-review') {
    const validRegisteredDisposition =
      registeredComponentRecipe &&
      ((operation.status === 'approval-required' &&
        operation.planAction === 'propose-source-operation') ||
        (operation.status === 'blocked' && operation.planAction === 'blocked'));
    if (
      registeredComponentRecipe
        ? !validRegisteredDisposition
        : operation.status !== 'blocked' || operation.planAction !== 'blocked'
    ) {
      sink.push(
        errorAt(
          `${pointer}.planAction`,
          registeredComponentRecipe
            ? 'Registered component recipe operations must be approval-gated proposals or blocked stale mappings.'
            : 'Structural review operations must remain blocked in source candidate plans.',
        ),
      );
    }
    if (!guardrailChecks.includes('structural-change-reviewed')) {
      sink.push(
        errorAt(
          `${pointer}.guardrailChecks`,
          'Structural review operations must include structural-change-reviewed guardrail check.',
        ),
      );
    }
    if (!guardrailChecks.includes('coordinator-approval-required')) {
      sink.push(
        errorAt(
          `${pointer}.guardrailChecks`,
          'Structural review operations must include coordinator-approval-required guardrail check.',
        ),
      );
    }
  }
  if (
    [
      'layout-edit',
      'text-replace',
      'asset-replace',
      'icon-replace',
      'component-replace',
      'structural-preview',
    ].includes(operation.sourceAdapter)
  ) {
    if (operation.planAction !== 'needs-source-mapping' && operation.planAction !== 'blocked') {
      sink.push(
        errorAt(
          `${pointer}.planAction`,
          'Edit-mode source candidates must require source mapping or remain blocked before source work packets can expose executable operations.',
        ),
      );
    }
  }
}

function optionalEditPatchIntent(value, pointer, candidateId, sink) {
  if (value === undefined) return;
  requireObject(value, pointer, sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/edit-operation-source-intent/v1',
    `${pointer}.schemaVersion`,
    sink,
  );
  requireEqual(value.candidateId, candidateId, `${pointer}.candidateId`, sink);
  requireOneOf(
    value.family,
    [
      'css-layout',
      'jsx-text',
      'jsx-asset',
      'jsx-icon',
      'jsx-component',
      'jsx-structure',
      'preview-only',
    ],
    `${pointer}.family`,
    sink,
  );
  optionalString(value.strategy, `${pointer}.strategy`, sink);
  optionalString(value.targetFile, `${pointer}.targetFile`, sink);
  requireString(value.targetSelector, `${pointer}.targetSelector`, sink, { allowEmpty: true });
  requireEqual(value.exactPatchRequired, true, `${pointer}.exactPatchRequired`, sink);
  requireEqual(value.sourceApplyAllowed, false, `${pointer}.sourceApplyAllowed`, sink);
  requireEqual(value.writesSource, false, `${pointer}.writesSource`, sink);
  requireOneOf(
    value.requiredApproval,
    ['responsive-source-contract', 'coordinator-structural-review', 'runtime-data-review'],
    `${pointer}.requiredApproval`,
    sink,
  );
  requireString(value.sourcePatchBoundary, `${pointer}.sourcePatchBoundary`, sink);
}

function requireObject(value, pointer, sink) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    sink.push(errorAt(pointer, 'Expected object.'));
  }
}

function requireArray(value, pointer, sink) {
  if (!Array.isArray(value)) {
    sink.push(errorAt(pointer, 'Expected array.'));
  }
}

function requireString(value, pointer, sink, options = {}) {
  if (typeof value !== 'string' || (!options.allowEmpty && value.length === 0)) {
    sink.push(
      errorAt(pointer, options.allowEmpty ? 'Expected string.' : 'Expected non-empty string.'),
    );
  }
}

function optionalString(value, pointer, sink) {
  if (value !== undefined && typeof value !== 'string') {
    sink.push(errorAt(pointer, 'Expected string when present.'));
  }
}

function requireBoolean(value, pointer, sink) {
  if (typeof value !== 'boolean') {
    sink.push(errorAt(pointer, 'Expected boolean.'));
  }
}

function requireEqual(actual, expected, pointer, sink) {
  if (actual !== expected) {
    sink.push(
      errorAt(pointer, `Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}.`),
    );
  }
}

function requireOneOf(actual, values, pointer, sink) {
  if (!values.includes(actual)) {
    sink.push(
      errorAt(pointer, `Expected one of ${values.join(', ')}, received ${JSON.stringify(actual)}.`),
    );
  }
}

function errorAt(pathValue, message) {
  return { path: pathValue, message };
}

function messageFrom(error) {
  return error instanceof Error ? error.message : String(error);
}

function markdownReport(reportValue) {
  return [
    '# Source Candidate Plan Schema Validation',
    '',
    `- Status: ${reportValue.validations[0].status}`,
    `- Run: ${reportValue.runId}`,
    `- Artifact: ${reportValue.validations[0].artifact}`,
    `- Schema: ${reportValue.validations[0].schema}`,
    `- Errors: ${reportValue.summary.errorCount}`,
    '',
    reportValue.summary.errorCount > 0
      ? reportValue.validations[0].errors
          .map(error => `- ${error.path}: ${error.message}`)
          .join('\n')
      : 'All source candidate plan schema checks passed.',
    '',
  ].join('\n');
}
