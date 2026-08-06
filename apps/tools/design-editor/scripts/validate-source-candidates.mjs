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
const artifactPath = path.join(runDir, 'source-candidates.json');
const schemaPath = path.join(
  repoRoot,
  'docs/plan/design/editor-model/source-candidates.schema.json',
);
const reportPath = path.join(runDir, 'source-candidates-schema-validation-report.json');
const markdownPath = path.join(runDir, 'source-candidates-schema-validation-report.md');

await mkdir(runDir, { recursive: true });

const errors = [];
let artifact = null;
let schema = null;

try {
  artifact = JSON.parse(await readFile(artifactPath, 'utf8'));
} catch (error) {
  errors.push(errorAt('$', `source-candidates artifact parse failed: ${messageFrom(error)}`));
}

try {
  schema = JSON.parse(await readFile(schemaPath, 'utf8'));
} catch (error) {
  errors.push(errorAt('$schema', `source-candidates schema parse failed: ${messageFrom(error)}`));
}

if (artifact) {
  validateSourceCandidates(artifact, errors);
}

const status = errors.length === 0 ? 'pass' : 'fail';
const report = {
  schemaVersion: 'schema-validation-report/v1',
  id: `source-candidates-schema-validation-${runId}`,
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
      id: 'source-candidates',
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
  },
  notes: [
    'Source candidates are diagnostics and planning artifacts only.',
    'The validation asserts sourceApplyAllowed remains false at document and candidate level.',
  ],
};

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
await writeFile(markdownPath, markdownReport(report), 'utf8');

if (status !== 'pass') {
  console.error(`source candidates schema validation failed: ${errors.length} error(s)`);
  process.exitCode = 1;
} else {
  console.log(`source candidates schema validation passed: ${path.relative(repoRoot, reportPath)}`);
}

function validateSourceCandidates(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(value.schemaVersion, 'design-editor/source-candidates/v1', '$.schemaVersion', sink);
  requireString(value.id, '$.id', sink);
  requireString(value.appId, '$.appId', sink);
  requireString(value.runId, '$.runId', sink);
  requireString(value.generatedAt, '$.generatedAt', sink);
  requireEqual(value.sourceApplyAllowed, false, '$.sourceApplyAllowed', sink);
  requireArray(value.candidates, '$.candidates', sink);
  requireObject(value.summary, '$.summary', sink);
  requireArray(value.notes, '$.notes', sink);

  const candidates = Array.isArray(value.candidates) ? value.candidates : [];
  for (const [index, candidate] of candidates.entries()) {
    validateCandidate(candidate, `$.candidates[${index}]`, sink);
  }

  const approvalRequired = candidates.filter(
    candidate => candidate?.status === 'approval-required',
  ).length;
  const blocked = candidates.filter(candidate => candidate?.status === 'blocked').length;
  if (value.summary) {
    requireEqual(value.summary.total, candidates.length, '$.summary.total', sink);
    requireEqual(
      value.summary.approvalRequired,
      approvalRequired,
      '$.summary.approvalRequired',
      sink,
    );
    requireEqual(value.summary.blocked, blocked, '$.summary.blocked', sink);
  }
}

function validateCandidate(candidate, pointer, sink) {
  requireObject(candidate, pointer, sink);
  requireString(candidate.id, `${pointer}.id`, sink);
  requireString(candidate.nodeId, `${pointer}.nodeId`, sink);
  requireString(candidate.targetSelector, `${pointer}.targetSelector`, sink);
  requireString(candidate.operationKind, `${pointer}.operationKind`, sink);
  requireOneOf(
    candidate.status,
    ['candidate', 'blocked', 'approval-required'],
    `${pointer}.status`,
    sink,
  );
  requireEqual(candidate.sourceApplyAllowed, false, `${pointer}.sourceApplyAllowed`, sink);
  requireString(candidate.reason, `${pointer}.reason`, sink);
  optionalString(candidate.property, `${pointer}.property`, sink);
  optionalString(candidate.value, `${pointer}.value`, sink);
  optionalString(candidate.targetFile, `${pointer}.targetFile`, sink);
  optionalString(candidate.sourceAdapter, `${pointer}.sourceAdapter`, sink);
  optionalString(candidate.tokenPath, `${pointer}.tokenPath`, sink);
  optionalString(candidate.editStrategy, `${pointer}.editStrategy`, sink);
  optionalString(candidate.layoutContextSummary, `${pointer}.layoutContextSummary`, sink);
  optionalEditPatchIntent(
    candidate.editPatchIntent,
    `${pointer}.editPatchIntent`,
    candidate.id,
    sink,
  );
  const registeredComponentRecipe = validateComponentRecipeSourceProjection(
    candidate,
    pointer,
    candidate.id,
    sink,
  );
  requireOneOf(
    candidate.guardrailLevel,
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
  requireArray(candidate.guardrailChecks, `${pointer}.guardrailChecks`, sink);
  requireOneOf(candidate.sourceRisk, ['low', 'medium', 'high'], `${pointer}.sourceRisk`, sink);
  const guardrailChecks = Array.isArray(candidate.guardrailChecks) ? candidate.guardrailChecks : [];
  for (const [index, check] of guardrailChecks.entries()) {
    requireString(check, `${pointer}.guardrailChecks[${index}]`, sink);
  }
  if (candidate.sourceApplyAllowed !== false) {
    sink.push(
      errorAt(`${pointer}.sourceApplyAllowed`, 'Source candidates must remain apply-blocked.'),
    );
  }
  if (candidate.status === 'blocked' && candidate.sourceRisk !== 'high') {
    sink.push(
      errorAt(`${pointer}.sourceRisk`, 'Blocked candidates must declare high source risk.'),
    );
  }
  if (
    candidate.status === 'approval-required' &&
    !guardrailChecks.includes('source-approval-required')
  ) {
    sink.push(
      errorAt(
        `${pointer}.guardrailChecks`,
        'Approval-required candidates must include source-approval-required guardrail check.',
      ),
    );
  }
  if (candidate.guardrailLevel === 'token-reference') {
    if (candidate.sourceAdapter !== 'token-reference') {
      sink.push(
        errorAt(
          `${pointer}.sourceAdapter`,
          'Token reference candidates must use sourceAdapter=token-reference.',
        ),
      );
    }
    if (typeof candidate.tokenPath !== 'string' || candidate.tokenPath.length === 0) {
      sink.push(
        errorAt(
          `${pointer}.tokenPath`,
          'Token reference candidates must preserve a non-empty tokenPath.',
        ),
      );
    }
    if (!guardrailChecks.includes('token-reference-preserved')) {
      sink.push(
        errorAt(
          `${pointer}.guardrailChecks`,
          'Token reference candidates must include token-reference-preserved guardrail check.',
        ),
      );
    }
    if (candidate.status !== 'approval-required') {
      sink.push(
        errorAt(`${pointer}.status`, 'Token reference candidates must remain approval-required.'),
      );
    }
  }
  if (candidate.guardrailLevel === 'structural-review') {
    if (
      registeredComponentRecipe
        ? candidate.status !== 'blocked' && candidate.status !== 'approval-required'
        : candidate.status !== 'blocked'
    ) {
      sink.push(
        errorAt(
          `${pointer}.status`,
          registeredComponentRecipe
            ? 'Registered component recipe candidates must remain blocked or approval-required.'
            : 'Structural review candidates must remain blocked until coordinator approval maps source work.',
        ),
      );
    }
    if (!guardrailChecks.includes('structural-change-reviewed')) {
      sink.push(
        errorAt(
          `${pointer}.guardrailChecks`,
          'Structural review candidates must include structural-change-reviewed guardrail check.',
        ),
      );
    }
    if (!guardrailChecks.includes('coordinator-approval-required')) {
      sink.push(
        errorAt(
          `${pointer}.guardrailChecks`,
          'Structural review candidates must include coordinator-approval-required guardrail check.',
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

function requireString(value, pointer, sink) {
  if (typeof value !== 'string' || value.length === 0) {
    sink.push(errorAt(pointer, 'Expected non-empty string.'));
  }
}

function optionalString(value, pointer, sink) {
  if (value !== undefined && typeof value !== 'string') {
    sink.push(errorAt(pointer, 'Expected string when present.'));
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
    '# Source Candidates Schema Validation',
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
      : 'All source candidate schema checks passed.',
    '',
  ].join('\n');
}
