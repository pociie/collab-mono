import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const args = process.argv.slice(2);
const runId =
  args.find(arg => !arg.startsWith('--')) || '2026-07-09-module-priority-preview-scaffold';
const runDir = path.join(repoRoot, '.collab.artifact/tools/design-editor/runs', runId);
const artifactPath = path.join(runDir, 'source-candidate-work-packets.json');
const schemaPath = path.join(
  repoRoot,
  'docs/plan/design/editor-model/source-candidate-work-packets.schema.json',
);
const reportPath = path.join(runDir, 'source-candidate-work-packets-schema-validation-report.json');
const markdownPath = path.join(runDir, 'source-candidate-work-packets-schema-validation-report.md');

await mkdir(runDir, { recursive: true });

const errors = [];
let artifact = null;
let schema = null;

try {
  artifact = JSON.parse(await readFile(artifactPath, 'utf8'));
} catch (error) {
  errors.push(
    errorAt('$', `source-candidate-work-packets artifact parse failed: ${messageFrom(error)}`),
  );
}

try {
  schema = JSON.parse(await readFile(schemaPath, 'utf8'));
} catch (error) {
  errors.push(
    errorAt('$schema', `source-candidate-work-packets schema parse failed: ${messageFrom(error)}`),
  );
}

if (artifact) {
  validateSourceCandidateWorkPackets(artifact, errors);
}

const status = errors.length === 0 ? 'pass' : 'fail';
const report = {
  schemaVersion: 'schema-validation-report/v1',
  id: `source-candidate-work-packets-schema-validation-${runId}`,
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
      id: 'source-candidate-work-packets',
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
    unsafeMappingsRemainBlocked: artifact?.assertions?.unsafeMappingsRemainBlocked === true,
  },
  notes: [
    'Source candidate work packets are post-approval planning drafts only.',
    'The validation asserts sourceApplyAllowed remains false at document level.',
    'The validation asserts operations that still need source mapping do not become ready work packets.',
  ],
};

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
await writeFile(markdownPath, markdownReport(report), 'utf8');

if (status !== 'pass') {
  console.error(
    `source candidate work packets schema validation failed: ${errors.length} error(s)`,
  );
  process.exitCode = 1;
} else {
  console.log(
    `source candidate work packets schema validation passed: ${path.relative(repoRoot, reportPath)}`,
  );
}

function validateSourceCandidateWorkPackets(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/source-candidate-work-packets/v1',
    '$.schemaVersion',
    sink,
  );
  requireString(value.id, '$.id', sink);
  requireString(value.appId, '$.appId', sink);
  requireString(value.runId, '$.runId', sink);
  requireString(value.generatedAt, '$.generatedAt', sink);
  requireString(value.sourceCandidatePlanId, '$.sourceCandidatePlanId', sink);
  requireString(value.sourceApprovalId, '$.sourceApprovalId', sink);
  requireString(value.approvalStatus, '$.approvalStatus', sink);
  requireEqual(value.sourceApplyAllowed, false, '$.sourceApplyAllowed', sink);
  requireArray(value.packets, '$.packets', sink);
  requireObject(value.assertions, '$.assertions', sink);
  requireObject(value.summary, '$.summary', sink);
  requireArray(value.notes, '$.notes', sink);

  const packets = Array.isArray(value.packets) ? value.packets : [];
  for (const [index, packet] of packets.entries()) {
    validatePacket(packet, `$.packets[${index}]`, value, sink);
  }

  const readyForApproval = packets.filter(packet => packet?.status === 'ready-for-approval').length;
  const blockedSourceMapping = packets.filter(
    packet => packet?.status === 'blocked-source-mapping',
  ).length;
  const blockedPendingApproval = packets.filter(
    packet => packet?.status === 'blocked-pending-approval',
  ).length;
  const sourceOperationCount = packets.reduce(
    (total, packet) =>
      total + (Array.isArray(packet?.sourceOperations) ? packet.sourceOperations.length : 0),
    0,
  );
  const tokenOperationCount = packets.reduce(
    (total, packet) =>
      total +
      (Array.isArray(packet?.sourceOperations)
        ? packet.sourceOperations.filter(
            operation => typeof operation?.tokenPath === 'string' && operation.tokenPath.length > 0,
          ).length
        : 0),
    0,
  );
  if (value.summary) {
    requireEqual(value.summary.packetCount, packets.length, '$.summary.packetCount', sink);
    requireEqual(
      value.summary.readyForApproval,
      readyForApproval,
      '$.summary.readyForApproval',
      sink,
    );
    requireEqual(
      value.summary.blockedSourceMapping,
      blockedSourceMapping,
      '$.summary.blockedSourceMapping',
      sink,
    );
    requireEqual(
      value.summary.blockedPendingApproval,
      blockedPendingApproval,
      '$.summary.blockedPendingApproval',
      sink,
    );
    requireEqual(
      value.summary.sourceOperationCount,
      sourceOperationCount,
      '$.summary.sourceOperationCount',
      sink,
    );
  }

  if (value.assertions) {
    requireEqual(
      value.assertions.allPacketsReferenceCandidatePlan,
      packets.every(packet => packet?.sourceCandidatePlanId === value.sourceCandidatePlanId),
      '$.assertions.allPacketsReferenceCandidatePlan',
      sink,
    );
    requireEqual(
      value.assertions.allPacketsReferenceApproval,
      packets.every(packet => packet?.sourceApprovalId === value.sourceApprovalId),
      '$.assertions.allPacketsReferenceApproval',
      sink,
    );
    requireEqual(
      value.assertions.allPacketsPreserveDynamicData,
      packets.every(packet => packet?.dynamicDataPolicy === 'preserve-runtime-values'),
      '$.assertions.allPacketsPreserveDynamicData',
      sink,
    );
    requireEqual(
      value.assertions.unsafeMappingsRemainBlocked,
      true,
      '$.assertions.unsafeMappingsRemainBlocked',
      sink,
    );
    requireEqual(
      value.assertions.sourceApplyRemainsApprovalGated,
      true,
      '$.assertions.sourceApplyRemainsApprovalGated',
      sink,
    );
  }

  if (tokenOperationCount > 0) {
    const tokenPackets = packets.filter(
      packet =>
        Array.isArray(packet?.sourceOperations) &&
        packet.sourceOperations.some(
          operation => typeof operation?.tokenPath === 'string' && operation.tokenPath.length > 0,
        ),
    );
    for (const [index, packet] of tokenPackets.entries()) {
      if (packet.sourceAdapter !== 'token-reference') {
        sink.push(
          errorAt(
            `$.packets[token:${index}].sourceAdapter`,
            'Packets with tokenPath source operations must use sourceAdapter=token-reference.',
          ),
        );
      }
      if (
        !Array.isArray(packet.validationGates) ||
        !packet.validationGates.includes('token-reference-preserved')
      ) {
        sink.push(
          errorAt(
            `$.packets[token:${index}].validationGates`,
            'Packets with tokenPath source operations must include token-reference-preserved validation gate.',
          ),
        );
      }
    }
  }
}

function validatePacket(packet, pointer, root, sink) {
  requireObject(packet, pointer, sink);
  requireEqual(
    packet.schemaVersion,
    'design-editor/source-candidate-work-packet/v1',
    `${pointer}.schemaVersion`,
    sink,
  );
  requireString(packet.id, `${pointer}.id`, sink);
  requireEqual(
    packet.sourceCandidatePlanId,
    root.sourceCandidatePlanId,
    `${pointer}.sourceCandidatePlanId`,
    sink,
  );
  requireEqual(packet.sourceApprovalId, root.sourceApprovalId, `${pointer}.sourceApprovalId`, sink);
  requireOneOf(
    packet.status,
    [
      'ready-for-approval',
      'blocked-source-mapping',
      'blocked-pending-approval',
      'blocked-no-source-operations',
    ],
    `${pointer}.status`,
    sink,
  );
  requireString(packet.targetNodeId, `${pointer}.targetNodeId`, sink);
  requireArray(packet.candidateOperationIds, `${pointer}.candidateOperationIds`, sink);
  requireArray(packet.writeScopes, `${pointer}.writeScopes`, sink);
  requireString(packet.sourceAdapter, `${pointer}.sourceAdapter`, sink);
  requireArray(packet.requiredApprovalModes, `${pointer}.requiredApprovalModes`, sink);
  requireEqual(packet.sourceApplyAllowed, false, `${pointer}.sourceApplyAllowed`, sink);
  requireArray(packet.sourceOperations, `${pointer}.sourceOperations`, sink);
  requireArray(packet.validationGates, `${pointer}.validationGates`, sink);
  requireEqual(
    packet.dynamicDataPolicy,
    'preserve-runtime-values',
    `${pointer}.dynamicDataPolicy`,
    sink,
  );
  requireHash(packet.integrityHash, `${pointer}.integrityHash`, sink);
  requireArray(packet.notes, `${pointer}.notes`, sink);

  const operations = Array.isArray(packet.sourceOperations) ? packet.sourceOperations : [];
  for (const [index, operation] of operations.entries()) {
    validateSourceOperation(operation, `${pointer}.sourceOperations[${index}]`, sink);
  }

  if (packet.status === 'ready-for-approval' && operations.length === 0) {
    sink.push(
      errorAt(`${pointer}.status`, 'Ready packets must contain at least one source operation.'),
    );
  }
  if (
    packet.status === 'ready-for-approval' &&
    packet.sourceAdapter === 'unmapped-source-candidate'
  ) {
    sink.push(
      errorAt(
        `${pointer}.sourceAdapter`,
        'Ready packets must not use the unmapped source adapter.',
      ),
    );
  }
  if (packet.status === 'blocked-source-mapping' && operations.length > 0) {
    sink.push(
      errorAt(
        `${pointer}.sourceOperations`,
        'Blocked source mapping packets must not expose executable source operations.',
      ),
    );
  }
  if (
    [
      'layout-edit',
      'text-replace',
      'asset-replace',
      'icon-replace',
      'component-replace',
      'structural-preview',
    ].includes(packet.sourceAdapter)
  ) {
    if (packet.status !== 'blocked-source-mapping') {
      sink.push(
        errorAt(
          `${pointer}.status`,
          'Edit-mode source candidate packets must remain blocked-source-mapping until a responsive or structural source contract is approved.',
        ),
      );
    }
    if (operations.length > 0) {
      sink.push(
        errorAt(
          `${pointer}.sourceOperations`,
          'Edit-mode source candidate packets must not expose executable source operations before source mapping approval.',
        ),
      );
    }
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
    if (
      operation.compiledProps &&
      typeof operation.compiledProps === 'object' &&
      !Array.isArray(operation.compiledProps)
    ) {
      if (Object.keys(operation.compiledProps).length === 0) {
        sink.push(errorAt(`${pointer}.compiledProps`, 'Expected at least one compiled prop.'));
      }
      for (const [key, value] of Object.entries(operation.compiledProps)) {
        if (
          !['string', 'number', 'boolean'].includes(typeof value) ||
          (typeof value === 'number' && !Number.isFinite(value))
        ) {
          sink.push(errorAt(`${pointer}.compiledProps.${key}`, 'Expected a JSON primitive.'));
        }
      }
    }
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

function requireHash(value, pointer, sink) {
  if (typeof value !== 'string' || !/^sha256:[a-f0-9]{64}$/.test(value)) {
    sink.push(errorAt(pointer, 'Expected canonical sha256 hash.'));
  }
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
    '# Source Candidate Work Packets Schema Validation',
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
      : 'All source candidate work packet schema checks passed.',
    '',
  ].join('\n');
}
