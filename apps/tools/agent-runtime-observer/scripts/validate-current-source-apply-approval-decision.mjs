import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const runId =
  process.argv.slice(2).find(arg => !arg.startsWith('--')) ||
  '2026-07-11-figma-settings-evidence-discovery';
const runDir = `resources/artifacts/design-editor/runs/${runId}`;
const schemaRoot = 'resources/plan/design/editor-model';
const outputJsonPath = `${runDir}/current-source-apply-approval-decision-validation-report.json`;
const outputMdPath = `${runDir}/current-source-apply-approval-decision-validation-report.md`;

const validations = [
  [
    'current-source-apply-approval-decision-packet',
    `${runDir}/current-source-apply-approval-decision-packet.json`,
    `${schemaRoot}/current-source-apply-approval-decision-packet.schema.json`,
  ],
  [
    'source-approval-update-proposal',
    `${runDir}/source-approval-update-proposal.json`,
    `${schemaRoot}/source-approval-update-proposal.schema.json`,
  ],
  [
    'source-approval-update-apply-report',
    `${runDir}/source-approval-update-apply-report.json`,
    `${schemaRoot}/source-approval-update-apply-report.schema.json`,
  ],
  [
    'post-apply-visual-validation-readiness',
    `${runDir}/post-apply-visual-validation-readiness.json`,
    `${schemaRoot}/post-apply-visual-validation-readiness.schema.json`,
  ],
  [
    'source-apply-approval',
    `${runDir}/source-apply-approval.json`,
    `${schemaRoot}/source-apply-approval.schema.json`,
  ],
];

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(repoRoot, relativePath), 'utf8'));
}

function actualTypeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (Number.isInteger(value)) return 'integer';
  return typeof value;
}

function allowsType(schemaType, actualType) {
  const allowed = Array.isArray(schemaType) ? schemaType : [schemaType];
  return allowed.includes(actualType);
}

function formatPath(parts) {
  return parts.length ? parts.join('.') : '$';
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
    if (schema.items) {
      value.forEach((item, index) => {
        errors.push(...validateValue(item, schema.items, [...parts, `[${index}]`]));
      });
    }
  }

  return errors;
}

function crossReferenceErrors(documents) {
  const errors = [];
  const decision = documents.get('current-source-apply-approval-decision-packet');
  const proposal = documents.get('source-approval-update-proposal');
  const applyReport = documents.get('source-approval-update-apply-report');
  const readiness = documents.get('post-apply-visual-validation-readiness');
  const approval = documents.get('source-apply-approval');

  if (!decision || !proposal || !applyReport || !readiness || !approval) {
    errors.push({
      path: '$',
      message:
        'all current source apply approval decision artifacts must parse before cross-reference validation',
    });
    return errors;
  }

  const approveApply = decision.availableDecisions?.find(item => item.id === 'approve-apply');
  const approvalOrValidationNextAction = readiness.nextActions?.find(
    item =>
      item.id === 'coordinator-approve-current-run-source-apply' ||
      item.id === 'validate-current-run-source-apply-approval-decision',
  );
  const approvalPending = approval.status === 'pending';
  const approvalApplied =
    approval.status === 'approved' && approval.approvedModes?.includes('apply');
  const approvalUpdateReportMatchesState = approvalPending
    ? applyReport.mode === 'dry-run' && applyReport.wroteApproval === false
    : applyReport.mode === 'apply' &&
      applyReport.wroteApproval === true &&
      applyReport.destructiveWriteAllowed === true;
  const sourceApprovalStateMatchesPhase = approvalPending
    ? Array.isArray(approval.approvedModes) && approval.approvedModes.length === 0
    : approvalApplied;
  const readinessMatchesPhase = approvalPending
    ? Boolean(approvalOrValidationNextAction)
    : readiness.status === 'ready' &&
      readiness.missingArtifacts?.length === 0 &&
      readiness.nextActions?.length === 0;
  const packetStatusMatchesPhase = approvalPending
    ? decision.packetStatus === 'ready-for-manual-decision'
    : approvalApplied && decision.packetStatus === 'post-apply-complete';
  const approveApplyAllowedMatchesPhase = approvalPending
    ? approveApply?.allowed === true
    : approveApply?.allowed === false;

  const checks = [
    [decision.runId === runId, '$.runId', 'decision packet must reference the current run id'],
    [
      decision.sourceApprovalId === approval.id,
      '$.sourceApprovalId',
      'decision packet must reference source-apply-approval.json',
    ],
    [
      decision.postApplyVisualValidationReadinessId === readiness.id,
      '$.postApplyVisualValidationReadinessId',
      'decision packet must reference post-apply readiness',
    ],
    [
      packetStatusMatchesPhase,
      '$.packetStatus',
      'decision packet status must match pending approval or completed post-apply state',
    ],
    [
      decision.assertions?.preApplyEvidenceReady === true,
      '$.assertions.preApplyEvidenceReady',
      'pre-apply evidence must be ready',
    ],
    [
      decision.assertions?.decisionPacketDoesNotMutateApproval === true,
      '$.assertions.decisionPacketDoesNotMutateApproval',
      'decision packet must not mutate approval',
    ],
    [
      decision.assertions?.decisionPacketDoesNotWriteSource === true,
      '$.assertions.decisionPacketDoesNotWriteSource',
      'decision packet must not write source',
    ],
    [
      approveApplyAllowedMatchesPhase,
      '$.availableDecisions.approve-apply.allowed',
      'approve-apply decision availability must match the current approval phase',
    ],
    [
      proposal.selectedDecisionId === 'approve-apply',
      '$.selectedDecisionId',
      'proposal should target approve-apply for the current continuation packet',
    ],
    [
      proposal.sourceApprovalDecisionPacketId === decision.id,
      '$.sourceApprovalDecisionPacketId',
      'proposal must reference the current decision packet',
    ],
    [
      proposal.assertions?.proposalDoesNotMutateApproval === true,
      '$.assertions.proposalDoesNotMutateApproval',
      'proposal must not mutate approval',
    ],
    [
      proposal.assertions?.proposalDoesNotWriteSource === true,
      '$.assertions.proposalDoesNotWriteSource',
      'proposal must not write source',
    ],
    [
      applyReport.sourceApprovalUpdateProposalId === proposal.id,
      '$.sourceApprovalUpdateProposalId',
      'dry-run apply report must reference the proposal',
    ],
    [
      approvalUpdateReportMatchesState,
      '$.mode',
      'approval update report must be dry-run before approval or applied after explicit coordinator approval',
    ],
    [
      sourceApprovalStateMatchesPhase,
      '$.status',
      'source-apply-approval.json must match the current approval phase',
    ],
    [
      sourceApprovalStateMatchesPhase,
      '$.approvedModes',
      'approved modes must match the current approval phase',
    ],
    [
      readinessMatchesPhase,
      '$.nextActions',
      'readiness must name approval next before approval or have no next actions after completion',
    ],
  ];

  for (const [passed, pathValue, message] of checks) {
    if (!passed) errors.push({ path: pathValue, message });
  }

  return errors;
}

function renderMarkdown(report) {
  const rows = report.validations
    .map(
      validation =>
        `| \`${validation.id}\` | ${validation.status} | ${validation.errorCount} | \`${validation.artifact}\` |`,
    )
    .join('\n');
  const failures = report.validations
    .filter(validation => validation.status === 'fail')
    .flatMap(validation =>
      validation.errors.map(error => `- \`${validation.id}\` ${error.path}: ${error.message}`),
    );

  return `# Current Source Apply Approval Decision Validation

Run: \`${report.runId}\`

## Summary

| Field | Value |
|---|---:|
| artifact count | ${report.summary.artifactCount} |
| passed | ${report.summary.passedCount} |
| failed | ${report.summary.failedCount} |
| errors | ${report.summary.errorCount} |

## Validations

| Id | Status | Errors | Artifact |
|---|---|---:|---|
${rows}

## Failures

${failures.length ? failures.join('\n') : '- none'}

## Notes

${report.notes.map(note => `- ${note}`).join('\n')}
`;
}

const documents = new Map();
const results = [];
let parseErrorCount = 0;

for (const [id, artifact, schemaPath] of validations) {
  try {
    const [document, schema] = await Promise.all([readJson(artifact), readJson(schemaPath)]);
    documents.set(id, document);
    const errors = validateValue(document, schema);
    results.push({
      id,
      artifact,
      schema: schemaPath,
      mode: 'document',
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
      mode: 'document',
      status: 'fail',
      errorCount: 1,
      errors: [{ path: '$', message: error.message }],
    });
  }
}

const crossErrors = crossReferenceErrors(documents);
results.push({
  id: 'current-source-apply-approval-cross-references',
  artifact: `${runDir}/current-source-apply-approval-decision-packet.json`,
  schema: `${schemaRoot}/current-source-apply-approval-decision-packet.schema.json`,
  mode: 'document',
  status: crossErrors.length ? 'fail' : 'pass',
  errorCount: crossErrors.length,
  errors: crossErrors,
});

const failedCount = results.filter(result => result.status === 'fail').length;
const errorCount = results.reduce((total, result) => total + result.errorCount, 0);
const report = {
  schemaVersion: 'schema-validation-report/v1',
  id: `current-source-apply-approval-decision-validation-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  summary: {
    artifactCount: results.length,
    schemaCount: validations.length,
    passedCount: results.length - failedCount,
    failedCount,
    errorCount,
  },
  validations: results,
  assertions: {
    allArtifactsParsed: parseErrorCount === 0,
    allMappedArtifactsValidated: results.length === validations.length + 1,
    allSchemasParsed: parseErrorCount === 0,
    allValidationsPassed: failedCount === 0,
  },
  notes: [
    'This validator is scoped to the current-run approval decision path for Figma settings.',
    'It verifies that approval decision, proposal, and dry-run proposal apply artifacts remain non-mutating.',
    'It intentionally does not approve source apply or write source files.',
  ],
};

await writeFile(path.join(repoRoot, outputJsonPath), `${JSON.stringify(report, null, 2)}\n`);
await writeFile(path.join(repoRoot, outputMdPath), renderMarkdown(report));

if (failedCount > 0) {
  throw new Error(
    `current source apply approval decision validation failed: ${errorCount} error(s); see ${outputJsonPath}`,
  );
}

console.log(`current source apply approval decision validation passed: ${outputJsonPath}`);
