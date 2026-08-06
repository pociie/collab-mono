import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const args = process.argv.slice(2);
const runId =
  args.find(arg => !arg.startsWith('--')) || '2026-07-09-module-priority-preview-scaffold';
const runDir = path.join(repoRoot, '.collab.artifact/tools/design-editor/runs', runId);
const artifactPath = path.join(runDir, 'source-candidate-merge-proposal.json');
const schemaPath = path.join(
  repoRoot,
  'docs/plan/design/editor-model/source-candidate-merge-proposal.schema.json',
);
const reportPath = path.join(
  runDir,
  'source-candidate-merge-proposal-schema-validation-report.json',
);
const markdownPath = path.join(
  runDir,
  'source-candidate-merge-proposal-schema-validation-report.md',
);

await mkdir(runDir, { recursive: true });

const errors = [];
let artifact = null;
let schema = null;

try {
  artifact = JSON.parse(await readFile(artifactPath, 'utf8'));
} catch (error) {
  errors.push(
    errorAt('$', `source-candidate-merge-proposal artifact parse failed: ${messageFrom(error)}`),
  );
}

try {
  schema = JSON.parse(await readFile(schemaPath, 'utf8'));
} catch (error) {
  errors.push(
    errorAt(
      '$schema',
      `source-candidate-merge-proposal schema parse failed: ${messageFrom(error)}`,
    ),
  );
}

if (artifact) {
  validateMergeProposal(artifact, errors);
}

const status = errors.length === 0 ? 'pass' : 'fail';
const report = {
  schemaVersion: 'schema-validation-report/v1',
  id: `source-candidate-merge-proposal-schema-validation-${runId}`,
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
      id: 'source-candidate-merge-proposal',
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
    proposalDoesNotWriteSource: artifact?.writesSource === false,
    sourceApplyBlockedAtDocumentLevel: artifact?.sourceApplyAllowed === false,
  },
  notes: [
    'Source candidate merge proposal is a non-mutating planning artifact.',
    'The validation asserts only ready packets are proposed for merge.',
    'The validation asserts blocked packets remain excluded from executable source work.',
  ],
};

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
await writeFile(markdownPath, markdownReport(report), 'utf8');

if (status !== 'pass') {
  console.error(
    `source candidate merge proposal schema validation failed: ${errors.length} error(s)`,
  );
  process.exitCode = 1;
} else {
  console.log(
    `source candidate merge proposal schema validation passed: ${path.relative(repoRoot, reportPath)}`,
  );
}

function validateMergeProposal(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/source-candidate-merge-proposal/v1',
    '$.schemaVersion',
    sink,
  );
  requireString(value.id, '$.id', sink);
  requireString(value.appId, '$.appId', sink);
  requireString(value.runId, '$.runId', sink);
  requireString(value.generatedAt, '$.generatedAt', sink);
  requireString(value.sourceCandidateWorkPacketsId, '$.sourceCandidateWorkPacketsId', sink);
  requireString(value.sourceApplyWorkPacketsId, '$.sourceApplyWorkPacketsId', sink);
  requireString(value.sourceApprovalId, '$.sourceApprovalId', sink);
  requireOneOf(value.proposalStatus, ['draft', 'blocked'], '$.proposalStatus', sink);
  requireEqual(value.sourceApplyAllowed, false, '$.sourceApplyAllowed', sink);
  requireEqual(value.writesSource, false, '$.writesSource', sink);
  requireArray(value.mergePackets, '$.mergePackets', sink);
  requireArray(value.excludedPackets, '$.excludedPackets', sink);
  requireObject(value.summary, '$.summary', sink);
  requireObject(value.assertions, '$.assertions', sink);
  requireArray(value.notes, '$.notes', sink);

  const mergePackets = Array.isArray(value.mergePackets) ? value.mergePackets : [];
  const excludedPackets = Array.isArray(value.excludedPackets) ? value.excludedPackets : [];
  for (const [index, packet] of mergePackets.entries()) {
    validateMergePacket(packet, `$.mergePackets[${index}]`, sink);
  }
  for (const [index, packet] of excludedPackets.entries()) {
    validateExcludedPacket(packet, `$.excludedPackets[${index}]`, sink);
  }

  const sourceOperationCount = mergePackets.reduce(
    (total, packet) =>
      total + (Array.isArray(packet?.sourceOperations) ? packet.sourceOperations.length : 0),
    0,
  );
  const targetWriteScopeCount = new Set(
    mergePackets.flatMap(packet => (Array.isArray(packet?.writeScopes) ? packet.writeScopes : [])),
  ).size;
  const tokenMergePackets = mergePackets.filter(
    packet =>
      Array.isArray(packet?.sourceOperations) &&
      packet.sourceOperations.some(
        operation => typeof operation?.tokenPath === 'string' && operation.tokenPath.length > 0,
      ),
  );
  if (value.summary) {
    requireEqual(
      value.summary.readyPacketCount,
      mergePackets.length,
      '$.summary.readyPacketCount',
      sink,
    );
    requireEqual(
      value.summary.excludedPacketCount,
      excludedPackets.length,
      '$.summary.excludedPacketCount',
      sink,
    );
    requireEqual(
      value.summary.sourceOperationCount,
      sourceOperationCount,
      '$.summary.sourceOperationCount',
      sink,
    );
    requireEqual(
      value.summary.targetWriteScopeCount,
      targetWriteScopeCount,
      '$.summary.targetWriteScopeCount',
      sink,
    );
  }

  if (value.assertions) {
    requireEqual(
      value.assertions.proposalDoesNotWriteSource,
      true,
      '$.assertions.proposalDoesNotWriteSource',
      sink,
    );
    requireEqual(
      value.assertions.proposalDoesNotMutateSourceApplyWorkPackets,
      true,
      '$.assertions.proposalDoesNotMutateSourceApplyWorkPackets',
      sink,
    );
    requireEqual(
      value.assertions.onlyReadyPacketsProposed,
      mergePackets.every(
        packet => Array.isArray(packet?.sourceOperations) && packet.sourceOperations.length > 0,
      ),
      '$.assertions.onlyReadyPacketsProposed',
      sink,
    );
    requireEqual(
      value.assertions.blockedPacketsExcluded,
      excludedPackets.every(packet => packet?.status !== 'ready-for-approval'),
      '$.assertions.blockedPacketsExcluded',
      sink,
    );
    requireEqual(
      value.assertions.allProposedPacketsPreserveDynamicData,
      mergePackets.every(packet => packet?.dynamicDataPolicy === 'preserve-runtime-values'),
      '$.assertions.allProposedPacketsPreserveDynamicData',
      sink,
    );
    requireEqual(
      value.assertions.sourceApplyRemainsApprovalGated,
      true,
      '$.assertions.sourceApplyRemainsApprovalGated',
      sink,
    );
  }

  for (const [index, packet] of tokenMergePackets.entries()) {
    if (packet.sourceAdapter !== 'token-reference') {
      sink.push(
        errorAt(
          `$.mergePackets[token:${index}].sourceAdapter`,
          'Merge packets with tokenPath source operations must use sourceAdapter=token-reference.',
        ),
      );
    }
  }
}

function validateMergePacket(packet, pointer, sink) {
  requireObject(packet, pointer, sink);
  requireString(packet.sourceCandidateWorkPacketId, `${pointer}.sourceCandidateWorkPacketId`, sink);
  requireString(packet.targetNodeId, `${pointer}.targetNodeId`, sink);
  requireString(packet.sourceAdapter, `${pointer}.sourceAdapter`, sink);
  requireArray(packet.writeScopes, `${pointer}.writeScopes`, sink);
  requireArray(packet.sourceOperations, `${pointer}.sourceOperations`, sink);
  requireArray(packet.requiredApprovalModes, `${pointer}.requiredApprovalModes`, sink);
  requireEqual(
    packet.dynamicDataPolicy,
    'preserve-runtime-values',
    `${pointer}.dynamicDataPolicy`,
    sink,
  );
  requireHash(
    packet.sourceCandidateWorkPacketIntegrityHash,
    `${pointer}.sourceCandidateWorkPacketIntegrityHash`,
    sink,
  );
  if (packet.sourceAdapter === 'unmapped-source-candidate') {
    sink.push(
      errorAt(`${pointer}.sourceAdapter`, 'Merge packets must use a mapped source adapter.'),
    );
  }
  if (!Array.isArray(packet.sourceOperations) || packet.sourceOperations.length === 0) {
    sink.push(
      errorAt(
        `${pointer}.sourceOperations`,
        'Merge packets must contain at least one source operation.',
      ),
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
    '# Source Candidate Merge Proposal Schema Validation',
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
      : 'All source candidate merge proposal schema checks passed.',
    '',
  ].join('\n');
}
