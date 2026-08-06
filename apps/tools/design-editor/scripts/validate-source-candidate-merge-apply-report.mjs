import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const args = process.argv.slice(2);
const runId =
  args.find(arg => !arg.startsWith('--')) || '2026-07-09-module-priority-preview-scaffold';
const runDir = path.join(repoRoot, '.collab.artifact/tools/design-editor/runs', runId);
const artifactPath = path.join(runDir, 'source-candidate-merge-apply-report.json');
const schemaPath = path.join(
  repoRoot,
  'docs/plan/design/editor-model/source-candidate-merge-apply-report.schema.json',
);
const reportPath = path.join(
  runDir,
  'source-candidate-merge-apply-report-schema-validation-report.json',
);
const markdownPath = path.join(
  runDir,
  'source-candidate-merge-apply-report-schema-validation-report.md',
);

await mkdir(runDir, { recursive: true });

const errors = [];
let artifact = null;
let schema = null;

try {
  artifact = JSON.parse(await readFile(artifactPath, 'utf8'));
} catch (error) {
  errors.push(
    errorAt(
      '$',
      `source-candidate-merge-apply-report artifact parse failed: ${messageFrom(error)}`,
    ),
  );
}

try {
  schema = JSON.parse(await readFile(schemaPath, 'utf8'));
} catch (error) {
  errors.push(
    errorAt(
      '$schema',
      `source-candidate-merge-apply-report schema parse failed: ${messageFrom(error)}`,
    ),
  );
}

if (artifact) {
  validateMergeApplyReport(artifact, errors);
}

const status = errors.length === 0 ? 'pass' : 'fail';
const report = {
  schemaVersion: 'schema-validation-report/v1',
  id: `source-candidate-merge-apply-report-schema-validation-${runId}`,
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
      id: 'source-candidate-merge-apply-report',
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
    reportDidNotWriteSource: artifact?.writesSource === false,
    sourceApplyWorkPacketsWriteMatchesMode:
      artifact?.mode === 'apply'
        ? artifact?.wroteSourceApplyWorkPackets === true
        : artifact?.wroteSourceApplyWorkPackets === false,
  },
  notes: [
    'Source candidate merge apply report is a dry-run artifact only.',
    'The validation asserts source-apply-work-packets.json is not mutated.',
    'The validation asserts only proposed ready packets appear in proposedPackets.',
  ],
};

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
await writeFile(markdownPath, markdownReport(report), 'utf8');

if (status !== 'pass') {
  console.error(
    `source candidate merge apply report schema validation failed: ${errors.length} error(s)`,
  );
  process.exitCode = 1;
} else {
  console.log(
    `source candidate merge apply report schema validation passed: ${path.relative(repoRoot, reportPath)}`,
  );
}

function validateMergeApplyReport(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/source-candidate-merge-apply-report/v1',
    '$.schemaVersion',
    sink,
  );
  requireString(value.id, '$.id', sink);
  requireString(value.appId, '$.appId', sink);
  requireString(value.runId, '$.runId', sink);
  requireString(value.generatedAt, '$.generatedAt', sink);
  requireString(value.sourceCandidateMergeProposalId, '$.sourceCandidateMergeProposalId', sink);
  requireString(value.sourceCandidateWorkPacketsId, '$.sourceCandidateWorkPacketsId', sink);
  requireString(value.sourceApplyWorkPacketsId, '$.sourceApplyWorkPacketsId', sink);
  requireString(value.sourceApprovalId, '$.sourceApprovalId', sink);
  requireOneOf(value.mode, ['dry-run', 'apply'], '$.mode', sink);
  requireOneOf(value.status, ['pass', 'blocked'], '$.status', sink);
  requireString(value.writeTarget, '$.writeTarget', sink);
  requireEqual(value.sourceApplyAllowed, false, '$.sourceApplyAllowed', sink);
  requireEqual(value.writesSource, false, '$.writesSource', sink);
  requireEqual(
    value.wroteSourceApplyWorkPackets,
    value.mode === 'apply',
    '$.wroteSourceApplyWorkPackets',
    sink,
  );
  requireArray(value.proposedPackets, '$.proposedPackets', sink);
  requireArray(value.excludedPackets, '$.excludedPackets', sink);
  requireObject(value.assertions, '$.assertions', sink);
  requireArray(value.notes, '$.notes', sink);

  const proposedPackets = Array.isArray(value.proposedPackets) ? value.proposedPackets : [];
  const excludedPackets = Array.isArray(value.excludedPackets) ? value.excludedPackets : [];
  for (const [index, packet] of proposedPackets.entries()) {
    validateProposedPacket(packet, `$.proposedPackets[${index}]`, sink);
  }
  for (const [index, packet] of excludedPackets.entries()) {
    validateExcludedPacket(packet, `$.excludedPackets[${index}]`, sink);
  }
  const sourceOperationCount = proposedPackets.reduce(
    (total, packet) =>
      total + (Array.isArray(packet?.sourceOperations) ? packet.sourceOperations.length : 0),
    0,
  );
  const tokenProposedPackets = proposedPackets.filter(
    packet =>
      Array.isArray(packet?.sourceOperations) &&
      packet.sourceOperations.some(
        operation => typeof operation?.tokenPath === 'string' && operation.tokenPath.length > 0,
      ),
  );
  requireEqual(value.mergePacketCount, proposedPackets.length, '$.mergePacketCount', sink);
  requireEqual(value.excludedPacketCount, excludedPackets.length, '$.excludedPacketCount', sink);
  requireEqual(value.sourceOperationCount, sourceOperationCount, '$.sourceOperationCount', sink);
  requireEqual(
    value.wouldMutateSourceApplyWorkPackets,
    value.status === 'pass' && proposedPackets.length > 0,
    '$.wouldMutateSourceApplyWorkPackets',
    sink,
  );

  if (value.assertions) {
    requireEqual(
      value.assertions.referencesMergeProposal,
      true,
      '$.assertions.referencesMergeProposal',
      sink,
    );
    requireEqual(
      value.assertions.dryRunDoesNotMutateSourceApplyWorkPackets,
      value.mode === 'dry-run',
      '$.assertions.dryRunDoesNotMutateSourceApplyWorkPackets',
      sink,
    );
    requireEqual(
      value.assertions.dryRunDoesNotWriteSource,
      true,
      '$.assertions.dryRunDoesNotWriteSource',
      sink,
    );
    requireEqual(
      value.assertions.onlyReadyPacketsBecomeProposedPackets,
      proposedPackets.every(
        packet => Array.isArray(packet?.sourceOperations) && packet.sourceOperations.length > 0,
      ),
      '$.assertions.onlyReadyPacketsBecomeProposedPackets',
      sink,
    );
    requireEqual(
      value.assertions.blockedPacketsRemainExcluded,
      excludedPackets.every(packet => packet?.status !== 'ready-for-approval'),
      '$.assertions.blockedPacketsRemainExcluded',
      sink,
    );
    requireEqual(
      value.assertions.dynamicDataPreserved,
      true,
      '$.assertions.dynamicDataPreserved',
      sink,
    );
    requireEqual(
      value.assertions.explicitCoordinatorApplyStillRequired,
      value.mode === 'dry-run',
      '$.assertions.explicitCoordinatorApplyStillRequired',
      sink,
    );
  }

  for (const [index, packet] of tokenProposedPackets.entries()) {
    if (packet.sourceAdapter !== 'token-reference') {
      sink.push(
        errorAt(
          `$.proposedPackets[token:${index}].sourceAdapter`,
          'Proposed packets with tokenPath source operations must use sourceAdapter=token-reference.',
        ),
      );
    }
  }
}

function validateProposedPacket(packet, pointer, sink) {
  requireObject(packet, pointer, sink);
  requireString(packet.sourceCandidateWorkPacketId, `${pointer}.sourceCandidateWorkPacketId`, sink);
  requireString(packet.proposedSourceApplyPacketId, `${pointer}.proposedSourceApplyPacketId`, sink);
  requireString(packet.targetNodeId, `${pointer}.targetNodeId`, sink);
  requireArray(packet.writeScopes, `${pointer}.writeScopes`, sink);
  requireString(packet.sourceAdapter, `${pointer}.sourceAdapter`, sink);
  requireArray(packet.sourceOperations, `${pointer}.sourceOperations`, sink);
  requireEqual(
    packet.operationCount,
    Array.isArray(packet.sourceOperations) ? packet.sourceOperations.length : 0,
    `${pointer}.operationCount`,
    sink,
  );
  if (packet.sourceAdapter === 'unmapped-source-candidate') {
    sink.push(
      errorAt(`${pointer}.sourceAdapter`, 'Proposed packets must use a mapped source adapter.'),
    );
  }
  const sourceOperations = Array.isArray(packet.sourceOperations) ? packet.sourceOperations : [];
  for (const [index, operation] of sourceOperations.entries()) {
    validateSourceOperation(operation, `${pointer}.sourceOperations[${index}]`, sink);
  }
}

function validateSourceOperation(operation, pointer, sink) {
  requireObject(operation, pointer, sink);
  if (operation?.kind === 'set-registered-component-recipe-default') {
    requireString(operation.adapterId, `${pointer}.adapterId`, sink);
    requireString(operation.targetFile, `${pointer}.targetFile`, sink);
    requireString(operation.recipeId, `${pointer}.recipeId`, sink);
    requireObject(operation.compiledProps, `${pointer}.compiledProps`, sink);
    requireHash(operation.operationHash, `${pointer}.operationHash`, sink);
    validateCompiledProps(operation.compiledProps, `${pointer}.compiledProps`, sink);
    return;
  }
  if (operation?.kind !== undefined) {
    requireEqual(operation.kind, 'css-variable', `${pointer}.kind`, sink);
  }
  requireString(operation?.variable, `${pointer}.variable`, sink);
  requireString(operation?.value, `${pointer}.value`, sink, { allowEmpty: true });
  requireString(operation?.targetFile, `${pointer}.targetFile`, sink);
  optionalString(operation?.tokenPath, `${pointer}.tokenPath`, sink);
}

function validateCompiledProps(value, pointer, sink) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  if (Object.keys(value).length === 0) {
    sink.push(errorAt(pointer, 'Expected at least one compiled prop.'));
  }
  for (const [key, child] of Object.entries(value)) {
    if (
      !['string', 'number', 'boolean'].includes(typeof child) ||
      (typeof child === 'number' && !Number.isFinite(child))
    ) {
      sink.push(errorAt(`${pointer}.${key}`, 'Expected a JSON primitive.'));
    }
  }
}

function requireHash(value, pointer, sink) {
  if (typeof value !== 'string' || !/^sha256:[a-f0-9]{64}$/.test(value)) {
    sink.push(errorAt(pointer, 'Expected canonical sha256 hash.'));
  }
}

function validateExcludedPacket(packet, pointer, sink) {
  requireObject(packet, pointer, sink);
  requireString(packet.sourceCandidateWorkPacketId, `${pointer}.sourceCandidateWorkPacketId`, sink);
  requireString(packet.targetNodeId, `${pointer}.targetNodeId`, sink);
  requireOneOf(
    packet.status,
    ['blocked-source-mapping', 'blocked-pending-approval', 'blocked-no-source-operations'],
    `${pointer}.status`,
    sink,
  );
  requireArray(packet.candidateOperationIds, `${pointer}.candidateOperationIds`, sink);
  requireString(packet.reason, `${pointer}.reason`, sink);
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
    '# Source Candidate Merge Apply Report Schema Validation',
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
      : 'All source candidate merge apply report schema checks passed.',
    '',
  ].join('\n');
}
