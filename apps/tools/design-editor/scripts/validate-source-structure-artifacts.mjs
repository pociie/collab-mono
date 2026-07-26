import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const args = process.argv.slice(2);
const runId =
  args.find(arg => !arg.startsWith('--')) || '2026-07-11-figma-settings-evidence-discovery';
const runDir = path.join(repoRoot, '.collab.artifact/tools/design-editor/runs', runId);
const schemaRoot = path.join(repoRoot, 'docs/plan/design/editor-model');
const reportPath = path.join(runDir, 'source-structure-artifacts-schema-validation-report.json');
const markdownPath = path.join(runDir, 'source-structure-artifacts-schema-validation-report.md');

const artifacts = [
  {
    id: 'source-structure-map',
    artifact: 'source-structure-map.json',
    schema: 'source-structure-map.schema.json',
    validate: validateSourceStructureMap,
  },
  {
    id: 'source-structure-packet',
    artifact: 'source-structure-packet.json',
    schema: 'source-structure-packet.schema.json',
    validate: validateSourceStructurePacket,
  },
  {
    id: 'source-structure-decision-packet',
    artifact: 'source-structure-decision-packet.json',
    schema: 'source-structure-decision-packet.schema.json',
    validate: validateSourceStructureDecisionPacket,
  },
  {
    id: 'source-structure-operation-plan',
    artifact: 'source-structure-operation-plan.json',
    schema: 'source-structure-operation-plan.schema.json',
    validate: validateSourceStructureOperationPlan,
  },
  {
    id: 'source-structure-work-packets',
    artifact: 'source-structure-work-packets.json',
    schema: 'source-structure-work-packets.schema.json',
    validate: validateSourceStructureWorkPackets,
  },
  {
    id: 'source-structure-patch-proposal',
    artifact: 'source-structure-patch-proposal.json',
    schema: 'source-structure-patch-proposal.schema.json',
    validate: validateSourceStructurePatchProposal,
  },
  {
    id: 'source-structure-patch-decision-packet',
    artifact: 'source-structure-patch-decision-packet.json',
    schema: 'source-structure-patch-decision-packet.schema.json',
    validate: validateSourceStructurePatchDecisionPacket,
  },
  {
    id: 'source-structure-apply-plan',
    artifact: 'source-structure-apply-plan.json',
    schema: 'source-structure-apply-plan.schema.json',
    validate: validateSourceStructureApplyPlan,
  },
  {
    id: 'source-structure-apply-guard-report',
    artifact: 'source-structure-apply-guard-report.json',
    schema: 'source-structure-apply-guard-report.schema.json',
    validate: validateSourceStructureApplyGuardReport,
  },
];

await mkdir(runDir, { recursive: true });

const validations = [];
const documents = new Map();

for (const item of artifacts) {
  const errors = [];
  const artifactPath = path.join(runDir, item.artifact);
  const schemaPath = path.join(schemaRoot, item.schema);
  let artifact = null;
  let schema = null;

  try {
    artifact = JSON.parse(await readFile(artifactPath, 'utf8'));
    documents.set(item.id, artifact);
  } catch (error) {
    errors.push(errorAt('$', `${item.artifact} parse failed: ${messageFrom(error)}`));
  }

  try {
    schema = JSON.parse(await readFile(schemaPath, 'utf8'));
  } catch (error) {
    errors.push(errorAt('$schema', `${item.schema} parse failed: ${messageFrom(error)}`));
  }

  if (artifact) {
    item.validate(artifact, errors);
  }

  validations.push({
    id: item.id,
    artifact: path.relative(repoRoot, artifactPath),
    schema: path.relative(repoRoot, schemaPath),
    mode: 'document',
    status: errors.length ? 'fail' : 'pass',
    errorCount: errors.length,
    errors,
    schemaParsed: Boolean(schema),
    artifactParsed: Boolean(artifact),
  });
}

validateCrossReferences(documents, validations);

const failedCount = validations.filter(validation => validation.status === 'fail').length;
const errorCount = validations.reduce((total, validation) => total + validation.errorCount, 0);
const report = {
  schemaVersion: 'schema-validation-report/v1',
  id: `source-structure-artifacts-schema-validation-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  summary: {
    artifactCount: artifacts.length,
    schemaCount: validations.filter(validation => validation.schemaParsed).length,
    passedCount: validations.length - failedCount,
    failedCount,
    errorCount,
  },
  validations: validations.map(
    ({ schemaParsed: _schemaParsed, artifactParsed: _artifactParsed, ...validation }) => validation,
  ),
  assertions: {
    allArtifactsParsed: validations.every(validation => validation.artifactParsed),
    allMappedArtifactsValidated: failedCount === 0,
    allSchemasParsed: validations.every(validation => validation.schemaParsed),
    allValidationsPassed: failedCount === 0,
    noSourceOperationsBeforeOperationPlan:
      documents.get('source-structure-map')?.summary?.sourceOperationCount === 0 &&
      documents.get('source-structure-packet')?.summary?.sourceOperationCount === 0,
    decisionDoesNotCreateOperations:
      documents.get('source-structure-decision-packet')?.assertions
        ?.approvedDecisionDoesNotCreateSourceOperations === true,
    operationPlanDoesNotWriteSource:
      documents.get('source-structure-operation-plan')?.assertions?.noSourceWrites === true,
    operationPlanPreservesDynamicData:
      documents.get('source-structure-operation-plan')?.assertions?.dynamicDataPreserved === true,
    workPacketsDoNotWriteSource:
      documents.get('source-structure-work-packets')?.assertions?.noSourceWrites === true,
    workPacketsRequirePatchAuthoring:
      documents.get('source-structure-work-packets')?.assertions
        ?.allPacketsRequirePatchAuthoring === true,
    patchProposalDoesNotWriteSource:
      documents.get('source-structure-patch-proposal')?.assertions?.noSourceWrites === true,
    patchProposalHasRevertSnippet:
      documents.get('source-structure-patch-proposal')?.assertions
        ?.allProposalsHaveRevertSnippet === true,
    patchDecisionDoesNotWriteSource:
      documents.get('source-structure-patch-decision-packet')?.assertions
        ?.decisionPacketDoesNotWriteSource === true,
    patchDecisionDoesNotCreateSourceApplyPacket:
      documents.get('source-structure-patch-decision-packet')?.assertions
        ?.approvedDecisionDoesNotCreateSourceApplyPacket === true,
    applyPlanDoesNotWriteSource:
      documents.get('source-structure-apply-plan')?.assertions?.noSourceWrites === true,
    applyPlanCommandsRemainBlocked:
      documents.get('source-structure-apply-plan')?.assertions?.allCommandsRemainBlocked === true,
    applyGuardBlocksDestructiveCommands:
      documents.get('source-structure-apply-guard-report')?.assertions?.allApplyCommandsBlocked ===
        true &&
      documents.get('source-structure-apply-guard-report')?.assertions?.allRevertCommandsBlocked ===
        true,
    applyGuardDoesNotWriteSource:
      documents.get('source-structure-apply-guard-report')?.assertions?.noSourceWrites === true,
  },
  notes: [
    'Source structure artifacts are a staged coordinator workflow.',
    'Map, packet, and decision artifacts must not expose source operations.',
    'Operation plans may draft source-edit intent, but source apply and source-apply-work mutation remain blocked.',
  ],
};

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
await writeFile(markdownPath, markdownReport(report), 'utf8');

if (failedCount > 0) {
  console.error(`source structure artifact validation failed: ${errorCount} error(s)`);
  process.exitCode = 1;
} else {
  console.log(
    `source structure artifact validation passed: ${path.relative(repoRoot, reportPath)}`,
  );
}

function validateSourceStructureMap(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/source-structure-map/v1',
    '$.schemaVersion',
    sink,
  );
  requireString(value.id, '$.id', sink);
  requireString(value.runId, '$.runId', sink);
  requireString(value.generatedAt, '$.generatedAt', sink);
  requireEqual(value.sourceApplyAllowed, false, '$.sourceApplyAllowed', sink);
  requireEqual(value.writesSource, false, '$.writesSource', sink);
  requireArray(value.entries, '$.entries', sink);
  requireObject(value.summary, '$.summary', sink);
  requireObject(value.assertions, '$.assertions', sink);
  requireArray(value.notes, '$.notes', sink);

  const entries = Array.isArray(value.entries) ? value.entries : [];
  for (const [index, entry] of entries.entries()) {
    const pointer = `$.entries[${index}]`;
    requireString(entry.candidateId, `${pointer}.candidateId`, sink);
    requireString(entry.nodeId, `${pointer}.nodeId`, sink);
    requireString(entry.targetSelector, `${pointer}.targetSelector`, sink, { allowEmpty: true });
    requireString(entry.targetFile, `${pointer}.targetFile`, sink);
    requireEqual(entry.guardrailLevel, 'structural-review', `${pointer}.guardrailLevel`, sink);
    requireEqual(entry.sourceRisk, 'high', `${pointer}.sourceRisk`, sink);
    requireEqual(entry.status, 'review-only', `${pointer}.status`, sink);
    requireOneOf(
      entry.sourceAnchorStatus,
      ['found', 'partial', 'missing'],
      `${pointer}.sourceAnchorStatus`,
      sink,
    );
    requireEqual(
      entry.recommendedNextPacket,
      'source-structure-review',
      `${pointer}.recommendedNextPacket`,
      sink,
    );
    requireArray(entry.sourceOperations, `${pointer}.sourceOperations`, sink);
    if (Array.isArray(entry.sourceOperations) && entry.sourceOperations.length !== 0) {
      sink.push(
        errorAt(
          `${pointer}.sourceOperations`,
          'Source structure map entries must expose zero source operations.',
        ),
      );
    }
  }

  if (value.summary) {
    requireEqual(value.summary.entryCount, entries.length, '$.summary.entryCount', sink);
    requireEqual(value.summary.sourceOperationCount, 0, '$.summary.sourceOperationCount', sink);
  }
  if (value.assertions) {
    requireEqual(
      value.assertions.allEntriesAreStructuralReview,
      true,
      '$.assertions.allEntriesAreStructuralReview',
      sink,
    );
    requireEqual(
      value.assertions.allEntriesRemainReviewOnly,
      true,
      '$.assertions.allEntriesRemainReviewOnly',
      sink,
    );
    requireEqual(
      value.assertions.noSourceOperationsExposed,
      true,
      '$.assertions.noSourceOperationsExposed',
      sink,
    );
    requireEqual(
      value.assertions.sourceApplyRemainsApprovalGated,
      true,
      '$.assertions.sourceApplyRemainsApprovalGated',
      sink,
    );
  }
}

function validateSourceStructurePacket(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/source-structure-packet/v1',
    '$.schemaVersion',
    sink,
  );
  requireString(value.id, '$.id', sink);
  requireString(value.runId, '$.runId', sink);
  requireEqual(value.status, 'requires-coordinator-approval', '$.status', sink);
  requireEqual(value.sourceApplyAllowed, false, '$.sourceApplyAllowed', sink);
  requireEqual(value.writesSource, false, '$.writesSource', sink);
  requireString(value.proposalReviewId, '$.proposalReviewId', sink);
  requireString(value.sourceStructureMapId, '$.sourceStructureMapId', sink);
  requireArray(value.records, '$.records', sink);
  requireObject(value.summary, '$.summary', sink);
  requireObject(value.decisionBoundary, '$.decisionBoundary', sink);
  requireObject(value.assertions, '$.assertions', sink);

  const records = Array.isArray(value.records) ? value.records : [];
  for (const [index, record] of records.entries()) {
    const pointer = `$.records[${index}]`;
    requireString(record.candidateId, `${pointer}.candidateId`, sink);
    requireString(record.nodeId, `${pointer}.nodeId`, sink);
    requireString(record.targetFile, `${pointer}.targetFile`, sink);
    requireEqual(record.proposalStatus, 'blocked', `${pointer}.proposalStatus`, sink);
    requireOneOf(
      record.sourceAnchorStatus,
      ['found', 'partial', 'missing'],
      `${pointer}.sourceAnchorStatus`,
      sink,
    );
    requireOneOf(
      record.anchorConfidence,
      ['high', 'medium', 'low'],
      `${pointer}.anchorConfidence`,
      sink,
    );
    requireOneOf(
      record.requiredDecision,
      ['source-structure-mapping-required', 'coordinator-approval-required'],
      `${pointer}.requiredDecision`,
      sink,
    );
    requireEqual(
      record.recommendedNextPacket,
      'source-structure-approval',
      `${pointer}.recommendedNextPacket`,
      sink,
    );
    requireArray(record.sourceOperations, `${pointer}.sourceOperations`, sink);
    if (Array.isArray(record.sourceOperations) && record.sourceOperations.length !== 0) {
      sink.push(
        errorAt(
          `${pointer}.sourceOperations`,
          'Source structure packet records must expose zero source operations.',
        ),
      );
    }
  }
  if (value.summary) {
    requireEqual(value.summary.recordCount, records.length, '$.summary.recordCount', sink);
    requireEqual(value.summary.sourceOperationCount, 0, '$.summary.sourceOperationCount', sink);
  }
  if (value.decisionBoundary) {
    requireEqual(
      value.decisionBoundary.requiredCoordinatorAction,
      'map-accepted-structure-to-source-operations',
      '$.decisionBoundary.requiredCoordinatorAction',
      sink,
    );
    requireArray(value.decisionBoundary.blockedActions, '$.decisionBoundary.blockedActions', sink);
    const blockedActions = Array.isArray(value.decisionBoundary.blockedActions)
      ? value.decisionBoundary.blockedActions
      : [];
    for (const blockedAction of [
      'write-source',
      'mutate-source-apply-work',
      'auto-approve-preview-structure',
    ]) {
      if (!blockedActions.includes(blockedAction)) {
        sink.push(
          errorAt('$.decisionBoundary.blockedActions', `Missing blocked action: ${blockedAction}`),
        );
      }
    }
  }
  if (value.assertions) {
    requireEqual(
      value.assertions.allRecordsRequireCoordinatorDecision,
      true,
      '$.assertions.allRecordsRequireCoordinatorDecision',
      sink,
    );
    requireEqual(
      value.assertions.noSourceOperationsExposed,
      true,
      '$.assertions.noSourceOperationsExposed',
      sink,
    );
    requireEqual(
      value.assertions.sourceApplyRemainsApprovalGated,
      true,
      '$.assertions.sourceApplyRemainsApprovalGated',
      sink,
    );
  }
}

function validateSourceStructureDecisionPacket(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/source-structure-decision-packet/v1',
    '$.schemaVersion',
    sink,
  );
  requireString(value.id, '$.id', sink);
  requireString(value.runId, '$.runId', sink);
  requireString(value.sourceStructurePacketId, '$.sourceStructurePacketId', sink);
  requireOneOf(
    value.packetStatus,
    ['ready-for-manual-decision', 'blocked-missing-anchor-evidence'],
    '$.packetStatus',
    sink,
  );
  requireOneOf(
    value.recommendedDecision,
    ['manual-review-required', 'defer-until-anchor-evidence-passes'],
    '$.recommendedDecision',
    sink,
  );
  requireArray(value.availableDecisions, '$.availableDecisions', sink);
  requireObject(value.assertions, '$.assertions', sink);

  const decisions = Array.isArray(value.availableDecisions) ? value.availableDecisions : [];
  const expected = [
    'approve-source-structure-mapping',
    'defer-source-structure-mapping',
    'reject-source-structure-mapping',
  ];
  for (const id of expected) {
    if (!decisions.some(decision => decision?.id === id)) {
      sink.push(errorAt('$.availableDecisions', `Missing decision option: ${id}`));
    }
  }
  for (const [index, decision] of decisions.entries()) {
    const pointer = `$.availableDecisions[${index}]`;
    requireOneOf(decision.id, expected, `${pointer}.id`, sink);
    requireBoolean(decision.allowed, `${pointer}.allowed`, sink);
    requireBoolean(
      decision.requiresManualCoordinatorAction,
      `${pointer}.requiresManualCoordinatorAction`,
      sink,
    );
    requireEqual(decision.writesSource, false, `${pointer}.writesSource`, sink);
    requireEqual(decision.mutatesSourceApplyWork, false, `${pointer}.mutatesSourceApplyWork`, sink);
    requireEqual(
      decision.createsSourceOperations,
      false,
      `${pointer}.createsSourceOperations`,
      sink,
    );
    requireArray(decision.reviewArtifacts, `${pointer}.reviewArtifacts`, sink);
  }
  if (value.assertions) {
    requireEqual(
      value.assertions.referencesSourceStructurePacket,
      true,
      '$.assertions.referencesSourceStructurePacket',
      sink,
    );
    requireEqual(
      value.assertions.decisionPacketDoesNotWriteSource,
      true,
      '$.assertions.decisionPacketDoesNotWriteSource',
      sink,
    );
    requireEqual(
      value.assertions.decisionPacketDoesNotMutateSourceApplyWork,
      true,
      '$.assertions.decisionPacketDoesNotMutateSourceApplyWork',
      sink,
    );
    requireEqual(
      value.assertions.approvedDecisionDoesNotCreateSourceOperations,
      true,
      '$.assertions.approvedDecisionDoesNotCreateSourceOperations',
      sink,
    );
    requireEqual(
      value.assertions.approvedDecisionRequiresManualCoordinatorAction,
      true,
      '$.assertions.approvedDecisionRequiresManualCoordinatorAction',
      sink,
    );
  }
}

function validateSourceStructureOperationPlan(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/source-structure-operation-plan/v1',
    '$.schemaVersion',
    sink,
  );
  requireString(value.id, '$.id', sink);
  requireString(value.runId, '$.runId', sink);
  requireOneOf(
    value.status,
    ['ready-for-coordinator-review', 'blocked-by-decision'],
    '$.status',
    sink,
  );
  requireString(value.sourceStructureDecisionPacketId, '$.sourceStructureDecisionPacketId', sink);
  requireString(value.sourceStructurePacketId, '$.sourceStructurePacketId', sink);
  requireEqual(value.sourceApplyAllowed, false, '$.sourceApplyAllowed', sink);
  requireEqual(value.writesSource, false, '$.writesSource', sink);
  requireEqual(value.mutatesSourceApplyWork, false, '$.mutatesSourceApplyWork', sink);
  requireArray(value.operations, '$.operations', sink);
  requireObject(value.summary, '$.summary', sink);
  requireObject(value.assertions, '$.assertions', sink);

  const operations = Array.isArray(value.operations) ? value.operations : [];
  for (const [index, operation] of operations.entries()) {
    const pointer = `$.operations[${index}]`;
    requireString(operation.id, `${pointer}.id`, sink);
    requireString(operation.candidateId, `${pointer}.candidateId`, sink);
    requireString(operation.targetFile, `${pointer}.targetFile`, sink);
    requireOneOf(
      operation.operationType,
      ['remove-jsx-subtree-by-anchor', 'manual-structure-edit'],
      `${pointer}.operationType`,
      sink,
    );
    requireEqual(operation.status, 'draft', `${pointer}.status`, sink);
    requireArray(operation.anchorSearch, `${pointer}.anchorSearch`, sink);
    requireArray(operation.implementationSteps, `${pointer}.implementationSteps`, sink);
    requireObject(operation.revertPlan, `${pointer}.revertPlan`, sink);
    requireEqual(
      operation.dynamicDataPolicy,
      'preserve-runtime-values',
      `${pointer}.dynamicDataPolicy`,
      sink,
    );
    requireEqual(operation.sourceApplyAllowed, false, `${pointer}.sourceApplyAllowed`, sink);
    requireEqual(operation.writesSource, false, `${pointer}.writesSource`, sink);
    requireEqual(
      operation.mutatesSourceApplyWork,
      false,
      `${pointer}.mutatesSourceApplyWork`,
      sink,
    );
    if (operation.revertPlan) {
      requireEqual(operation.revertPlan.required, true, `${pointer}.revertPlan.required`, sink);
      requireEqual(
        operation.revertPlan.strategy,
        'restore-recorded-source-snippet-before-apply',
        `${pointer}.revertPlan.strategy`,
        sink,
      );
    }
  }
  if (value.summary) {
    requireEqual(value.summary.operationCount, operations.length, '$.summary.operationCount', sink);
    requireEqual(
      value.summary.reversibleOperationCount,
      operations.filter(operation => operation?.revertPlan?.required === true).length,
      '$.summary.reversibleOperationCount',
      sink,
    );
    requireEqual(value.summary.sourceWriteCount, 0, '$.summary.sourceWriteCount', sink);
  }
  if (value.assertions) {
    requireEqual(
      value.assertions.referencesDecisionPacket,
      true,
      '$.assertions.referencesDecisionPacket',
      sink,
    );
    requireEqual(
      value.assertions.referencesSourceStructurePacket,
      true,
      '$.assertions.referencesSourceStructurePacket',
      sink,
    );
    requireEqual(value.assertions.noSourceWrites, true, '$.assertions.noSourceWrites', sink);
    requireEqual(
      value.assertions.noSourceApplyWorkMutation,
      true,
      '$.assertions.noSourceApplyWorkMutation',
      sink,
    );
    requireEqual(
      value.assertions.allOperationsHaveRevertPlan,
      true,
      '$.assertions.allOperationsHaveRevertPlan',
      sink,
    );
    requireEqual(
      value.assertions.dynamicDataPreserved,
      true,
      '$.assertions.dynamicDataPreserved',
      sink,
    );
  }
}

function validateSourceStructureWorkPackets(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/source-structure-work-packets/v1',
    '$.schemaVersion',
    sink,
  );
  requireString(value.id, '$.id', sink);
  requireString(value.runId, '$.runId', sink);
  requireString(value.sourceStructureOperationPlanId, '$.sourceStructureOperationPlanId', sink);
  requireEqual(value.sourceApplyAllowed, false, '$.sourceApplyAllowed', sink);
  requireEqual(value.writesSource, false, '$.writesSource', sink);
  requireEqual(value.mutatesSourceApplyWork, false, '$.mutatesSourceApplyWork', sink);
  requireArray(value.packets, '$.packets', sink);
  requireObject(value.summary, '$.summary', sink);
  requireObject(value.assertions, '$.assertions', sink);

  const packets = Array.isArray(value.packets) ? value.packets : [];
  for (const [index, packet] of packets.entries()) {
    const pointer = `$.packets[${index}]`;
    requireEqual(
      packet.schemaVersion,
      'design-editor/source-structure-work-packet/v1',
      `${pointer}.schemaVersion`,
      sink,
    );
    requireString(packet.id, `${pointer}.id`, sink);
    requireString(packet.operationPlanId, `${pointer}.operationPlanId`, sink);
    requireString(packet.operationId, `${pointer}.operationId`, sink);
    requireString(packet.candidateId, `${pointer}.candidateId`, sink);
    requireString(packet.targetFile, `${pointer}.targetFile`, sink);
    requireOneOf(
      packet.operationType,
      ['remove-jsx-subtree-by-anchor', 'manual-structure-edit'],
      `${pointer}.operationType`,
      sink,
    );
    requireOneOf(
      packet.status,
      ['ready-for-exact-patch-authoring', 'blocked-by-operation-plan'],
      `${pointer}.status`,
      sink,
    );
    requireEqual(
      packet.requiredNextPacket,
      'exact-source-patch-authoring',
      `${pointer}.requiredNextPacket`,
      sink,
    );
    requireArray(packet.requiredApprovalModes, `${pointer}.requiredApprovalModes`, sink);
    requireArray(packet.sourceAnchors, `${pointer}.sourceAnchors`, sink);
    requireArray(packet.implementationSteps, `${pointer}.implementationSteps`, sink);
    requireArray(packet.patchAuthoringRequirements, `${pointer}.patchAuthoringRequirements`, sink);
    requireObject(packet.revertPlan, `${pointer}.revertPlan`, sink);
    requireEqual(
      packet.dynamicDataPolicy,
      'preserve-runtime-values',
      `${pointer}.dynamicDataPolicy`,
      sink,
    );
    requireEqual(packet.sourceApplyAllowed, false, `${pointer}.sourceApplyAllowed`, sink);
    requireEqual(packet.writesSource, false, `${pointer}.writesSource`, sink);
    requireEqual(packet.mutatesSourceApplyWork, false, `${pointer}.mutatesSourceApplyWork`, sink);
    if (packet.revertPlan) {
      requireEqual(packet.revertPlan.required, true, `${pointer}.revertPlan.required`, sink);
      requireEqual(
        packet.revertPlan.strategy,
        'restore-recorded-source-snippet-before-apply',
        `${pointer}.revertPlan.strategy`,
        sink,
      );
    }
    if (
      Array.isArray(packet.patchAuthoringRequirements) &&
      packet.patchAuthoringRequirements.length < 3
    ) {
      sink.push(
        errorAt(
          `${pointer}.patchAuthoringRequirements`,
          'Expected at least three exact patch authoring requirements.',
        ),
      );
    }
  }

  if (value.summary) {
    requireEqual(value.summary.packetCount, packets.length, '$.summary.packetCount', sink);
    requireEqual(
      value.summary.readyForPatchAuthoringCount,
      packets.filter(packet => packet?.status === 'ready-for-exact-patch-authoring').length,
      '$.summary.readyForPatchAuthoringCount',
      sink,
    );
    requireEqual(value.summary.sourceWriteCount, 0, '$.summary.sourceWriteCount', sink);
  }
  if (value.assertions) {
    requireEqual(
      value.assertions.referencesOperationPlan,
      true,
      '$.assertions.referencesOperationPlan',
      sink,
    );
    requireEqual(
      value.assertions.operationPlanReadyForReview,
      true,
      '$.assertions.operationPlanReadyForReview',
      sink,
    );
    requireEqual(
      value.assertions.allPacketsPreserveDynamicData,
      true,
      '$.assertions.allPacketsPreserveDynamicData',
      sink,
    );
    requireEqual(
      value.assertions.allPacketsRequirePatchAuthoring,
      true,
      '$.assertions.allPacketsRequirePatchAuthoring',
      sink,
    );
    requireEqual(
      value.assertions.allPacketsHaveRevertRequirement,
      true,
      '$.assertions.allPacketsHaveRevertRequirement',
      sink,
    );
    requireEqual(value.assertions.noSourceWrites, true, '$.assertions.noSourceWrites', sink);
    requireEqual(
      value.assertions.noSourceApplyWorkMutation,
      true,
      '$.assertions.noSourceApplyWorkMutation',
      sink,
    );
  }
}

function validateSourceStructurePatchProposal(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/source-structure-patch-proposal/v1',
    '$.schemaVersion',
    sink,
  );
  requireString(value.id, '$.id', sink);
  requireString(value.runId, '$.runId', sink);
  requireString(value.sourceStructureWorkPacketsId, '$.sourceStructureWorkPacketsId', sink);
  requireOneOf(
    value.status,
    ['ready-for-coordinator-review', 'blocked-by-work-packet'],
    '$.status',
    sink,
  );
  requireEqual(value.sourceApplyAllowed, false, '$.sourceApplyAllowed', sink);
  requireEqual(value.writesSource, false, '$.writesSource', sink);
  requireEqual(value.mutatesSourceApplyWork, false, '$.mutatesSourceApplyWork', sink);
  requireArray(value.proposals, '$.proposals', sink);
  requireObject(value.summary, '$.summary', sink);
  requireObject(value.assertions, '$.assertions', sink);

  const proposals = Array.isArray(value.proposals) ? value.proposals : [];
  for (const [index, proposal] of proposals.entries()) {
    const pointer = `$.proposals[${index}]`;
    requireString(proposal.id, `${pointer}.id`, sink);
    requireString(proposal.workPacketId, `${pointer}.workPacketId`, sink);
    requireString(proposal.operationId, `${pointer}.operationId`, sink);
    requireString(proposal.candidateId, `${pointer}.candidateId`, sink);
    requireString(proposal.targetFile, `${pointer}.targetFile`, sink);
    requireOneOf(
      proposal.patchKind,
      ['remove-jsx-line-by-anchor', 'manual-structure-patch-required'],
      `${pointer}.patchKind`,
      sink,
    );
    requireEqual(proposal.status, 'draft', `${pointer}.status`, sink);
    requireString(proposal.beforeSnippet, `${pointer}.beforeSnippet`, sink, {
      allowEmpty: proposal.patchKind === 'manual-structure-patch-required',
    });
    requireString(proposal.afterSnippet, `${pointer}.afterSnippet`, sink, { allowEmpty: true });
    requireString(proposal.revertSnippet, `${pointer}.revertSnippet`, sink, {
      allowEmpty: proposal.patchKind === 'manual-structure-patch-required',
    });
    requireBoolean(
      proposal.sourceContainsBeforeSnippet,
      `${pointer}.sourceContainsBeforeSnippet`,
      sink,
    );
    requireNumber(
      proposal.selectedTargetRuntimeExpressionCount,
      `${pointer}.selectedTargetRuntimeExpressionCount`,
      sink,
    );
    requireBoolean(
      proposal.requiresDynamicDataAcknowledgement,
      `${pointer}.requiresDynamicDataAcknowledgement`,
      sink,
    );
    requireEqual(
      proposal.dynamicDataPolicy,
      'preserve-runtime-values-outside-selected-target',
      `${pointer}.dynamicDataPolicy`,
      sink,
    );
    requireEqual(proposal.sourceApplyAllowed, false, `${pointer}.sourceApplyAllowed`, sink);
    requireEqual(proposal.writesSource, false, `${pointer}.writesSource`, sink);
    requireEqual(proposal.mutatesSourceApplyWork, false, `${pointer}.mutatesSourceApplyWork`, sink);
    if (proposal.patchKind === 'remove-jsx-line-by-anchor') {
      requireEqual(
        proposal.sourceContainsBeforeSnippet,
        true,
        `${pointer}.sourceContainsBeforeSnippet`,
        sink,
      );
      if (proposal.beforeSnippet.length === 0 || proposal.revertSnippet.length === 0) {
        sink.push(errorAt(pointer, 'Exact line patches must include before and revert snippets.'));
      }
    }
    if (proposal.selectedTargetRuntimeExpressionCount > 0) {
      requireEqual(
        proposal.requiresDynamicDataAcknowledgement,
        true,
        `${pointer}.requiresDynamicDataAcknowledgement`,
        sink,
      );
    }
  }

  if (value.summary) {
    requireEqual(value.summary.proposalCount, proposals.length, '$.summary.proposalCount', sink);
    requireEqual(
      value.summary.exactPatchProposalCount,
      proposals.filter(proposal => proposal?.patchKind === 'remove-jsx-line-by-anchor').length,
      '$.summary.exactPatchProposalCount',
      sink,
    );
    requireEqual(value.summary.sourceWriteCount, 0, '$.summary.sourceWriteCount', sink);
  }
  if (value.assertions) {
    requireEqual(
      value.assertions.referencesWorkPackets,
      true,
      '$.assertions.referencesWorkPackets',
      sink,
    );
    requireEqual(
      value.assertions.allProposalsHaveBeforeSnippet,
      true,
      '$.assertions.allProposalsHaveBeforeSnippet',
      sink,
    );
    requireEqual(
      value.assertions.allProposalsHaveRevertSnippet,
      true,
      '$.assertions.allProposalsHaveRevertSnippet',
      sink,
    );
    requireEqual(
      value.assertions.allSourceSnippetsFound,
      true,
      '$.assertions.allSourceSnippetsFound',
      sink,
    );
    requireEqual(value.assertions.noSourceWrites, true, '$.assertions.noSourceWrites', sink);
    requireEqual(
      value.assertions.noSourceApplyWorkMutation,
      true,
      '$.assertions.noSourceApplyWorkMutation',
      sink,
    );
    requireEqual(
      value.assertions.sourceApplyBlocked,
      true,
      '$.assertions.sourceApplyBlocked',
      sink,
    );
  }
}

function validateSourceStructurePatchDecisionPacket(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/source-structure-patch-decision-packet/v1',
    '$.schemaVersion',
    sink,
  );
  requireString(value.id, '$.id', sink);
  requireString(value.runId, '$.runId', sink);
  requireString(value.sourceStructurePatchProposalId, '$.sourceStructurePatchProposalId', sink);
  requireOneOf(
    value.packetStatus,
    ['ready-for-manual-decision', 'blocked-missing-exact-patch'],
    '$.packetStatus',
    sink,
  );
  requireOneOf(
    value.recommendedDecision,
    ['manual-review-required', 'defer-until-exact-patch-evidence-passes'],
    '$.recommendedDecision',
    sink,
  );
  requireArray(value.availableDecisions, '$.availableDecisions', sink);
  requireObject(value.assertions, '$.assertions', sink);

  const decisions = Array.isArray(value.availableDecisions) ? value.availableDecisions : [];
  const expected = [
    'approve-source-structure-patch-text',
    'defer-source-structure-patch-text',
    'reject-source-structure-patch-text',
  ];
  for (const id of expected) {
    if (!decisions.some(decision => decision?.id === id)) {
      sink.push(errorAt('$.availableDecisions', `Missing decision option: ${id}`));
    }
  }
  for (const [index, decision] of decisions.entries()) {
    const pointer = `$.availableDecisions[${index}]`;
    requireOneOf(decision.id, expected, `${pointer}.id`, sink);
    requireBoolean(decision.allowed, `${pointer}.allowed`, sink);
    requireOneOf(
      decision.resultingStatus,
      ['approved-for-apply-planning', 'deferred', 'rejected'],
      `${pointer}.resultingStatus`,
      sink,
    );
    requireOneOf(
      decision.resultingNextPacket,
      ['source-structure-apply-plan', 'source-structure-patch-revision-task', 'none'],
      `${pointer}.resultingNextPacket`,
      sink,
    );
    requireEqual(
      decision.requiresManualCoordinatorAction,
      true,
      `${pointer}.requiresManualCoordinatorAction`,
      sink,
    );
    requireBoolean(
      decision.acknowledgesRuntimeExpressionImpact,
      `${pointer}.acknowledgesRuntimeExpressionImpact`,
      sink,
    );
    requireEqual(decision.writesSource, false, `${pointer}.writesSource`, sink);
    requireEqual(decision.mutatesSourceApplyWork, false, `${pointer}.mutatesSourceApplyWork`, sink);
    requireEqual(
      decision.createsSourceApplyPacket,
      false,
      `${pointer}.createsSourceApplyPacket`,
      sink,
    );
    requireArray(decision.reviewArtifacts, `${pointer}.reviewArtifacts`, sink);
    if (decision.id === 'approve-source-structure-patch-text' && decision.allowed) {
      requireEqual(
        decision.acknowledgesRuntimeExpressionImpact,
        true,
        `${pointer}.acknowledgesRuntimeExpressionImpact`,
        sink,
      );
    }
  }
  if (value.assertions) {
    requireEqual(
      value.assertions.referencesPatchProposal,
      true,
      '$.assertions.referencesPatchProposal',
      sink,
    );
    requireEqual(
      value.assertions.exactPatchEvidencePassed,
      true,
      '$.assertions.exactPatchEvidencePassed',
      sink,
    );
    requireEqual(
      value.assertions.decisionPacketDoesNotWriteSource,
      true,
      '$.assertions.decisionPacketDoesNotWriteSource',
      sink,
    );
    requireEqual(
      value.assertions.decisionPacketDoesNotMutateSourceApplyWork,
      true,
      '$.assertions.decisionPacketDoesNotMutateSourceApplyWork',
      sink,
    );
    requireEqual(
      value.assertions.approvedDecisionDoesNotCreateSourceApplyPacket,
      true,
      '$.assertions.approvedDecisionDoesNotCreateSourceApplyPacket',
      sink,
    );
    requireEqual(
      value.assertions.approvedDecisionRequiresManualCoordinatorAction,
      true,
      '$.assertions.approvedDecisionRequiresManualCoordinatorAction',
      sink,
    );
  }
}

function validateSourceStructureApplyPlan(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/source-structure-apply-plan/v1',
    '$.schemaVersion',
    sink,
  );
  requireString(value.id, '$.id', sink);
  requireString(value.runId, '$.runId', sink);
  requireString(
    value.sourceStructurePatchDecisionPacketId,
    '$.sourceStructurePatchDecisionPacketId',
    sink,
  );
  requireString(value.sourceStructurePatchProposalId, '$.sourceStructurePatchProposalId', sink);
  requireOneOf(
    value.status,
    ['requires-explicit-approval', 'blocked-by-decision'],
    '$.status',
    sink,
  );
  requireOneOf(
    value.selectedDecisionId,
    ['approve-source-structure-patch-text', null],
    '$.selectedDecisionId',
    sink,
  );
  requireEqual(value.sourceApplyAllowed, false, '$.sourceApplyAllowed', sink);
  requireEqual(value.writesSource, false, '$.writesSource', sink);
  requireEqual(value.mutatesSourceApplyWork, false, '$.mutatesSourceApplyWork', sink);
  requireEqual(value.createsSourceApplyPacket, false, '$.createsSourceApplyPacket', sink);
  requireArray(value.plannedActions, '$.plannedActions', sink);
  requireObject(value.summary, '$.summary', sink);
  requireObject(value.assertions, '$.assertions', sink);

  const actions = Array.isArray(value.plannedActions) ? value.plannedActions : [];
  for (const [index, action] of actions.entries()) {
    const pointer = `$.plannedActions[${index}]`;
    requireString(action.id, `${pointer}.id`, sink);
    requireString(action.proposalId, `${pointer}.proposalId`, sink);
    requireString(action.targetFile, `${pointer}.targetFile`, sink);
    requireString(action.beforeSnippet, `${pointer}.beforeSnippet`, sink);
    requireString(action.afterSnippet, `${pointer}.afterSnippet`, sink, { allowEmpty: true });
    requireString(action.revertSnippet, `${pointer}.revertSnippet`, sink);
    requireString(action.applyCommand, `${pointer}.applyCommand`, sink);
    requireString(action.revertCommand, `${pointer}.revertCommand`, sink);
    requireArray(action.blockedCommands, `${pointer}.blockedCommands`, sink);
    requireArray(action.requiredApprovalEvidence, `${pointer}.requiredApprovalEvidence`, sink);
    requireBoolean(
      action.runtimeExpressionAcknowledgementRequired,
      `${pointer}.runtimeExpressionAcknowledgementRequired`,
      sink,
    );
    requireEqual(
      action.dynamicDataPolicy,
      'preserve-runtime-values-outside-selected-target',
      `${pointer}.dynamicDataPolicy`,
      sink,
    );
    requireEqual(action.sourceApplyAllowed, false, `${pointer}.sourceApplyAllowed`, sink);
    requireEqual(action.writesSource, false, `${pointer}.writesSource`, sink);
    requireEqual(action.mutatesSourceApplyWork, false, `${pointer}.mutatesSourceApplyWork`, sink);
    if (Array.isArray(action.blockedCommands) && action.blockedCommands.length < 2) {
      sink.push(
        errorAt(
          `${pointer}.blockedCommands`,
          'Apply and revert command shapes must remain blocked.',
        ),
      );
    }
    if (!action.revertSnippet || action.revertSnippet.length === 0) {
      sink.push(
        errorAt(`${pointer}.revertSnippet`, 'Planned apply actions must include a revert snippet.'),
      );
    }
  }
  if (value.summary) {
    requireEqual(value.summary.actionCount, actions.length, '$.summary.actionCount', sink);
    requireEqual(
      value.summary.blockedCommandCount,
      actions.reduce(
        (total, action) =>
          total + (Array.isArray(action?.blockedCommands) ? action.blockedCommands.length : 0),
        0,
      ),
      '$.summary.blockedCommandCount',
      sink,
    );
    requireEqual(value.summary.sourceWriteCount, 0, '$.summary.sourceWriteCount', sink);
  }
  if (value.assertions) {
    requireEqual(
      value.assertions.referencesPatchDecisionPacket,
      true,
      '$.assertions.referencesPatchDecisionPacket',
      sink,
    );
    requireEqual(
      value.assertions.referencesPatchProposal,
      true,
      '$.assertions.referencesPatchProposal',
      sink,
    );
    requireEqual(
      value.assertions.approveDecisionAvailable,
      true,
      '$.assertions.approveDecisionAvailable',
      sink,
    );
    requireEqual(value.assertions.noSourceWrites, true, '$.assertions.noSourceWrites', sink);
    requireEqual(
      value.assertions.noSourceApplyWorkMutation,
      true,
      '$.assertions.noSourceApplyWorkMutation',
      sink,
    );
    requireEqual(
      value.assertions.noSourceApplyPacketCreated,
      true,
      '$.assertions.noSourceApplyPacketCreated',
      sink,
    );
    requireEqual(
      value.assertions.allCommandsRemainBlocked,
      true,
      '$.assertions.allCommandsRemainBlocked',
      sink,
    );
    requireEqual(
      value.assertions.allActionsHaveRevertSnippet,
      true,
      '$.assertions.allActionsHaveRevertSnippet',
      sink,
    );
    requireEqual(
      value.assertions.runtimeExpressionImpactAcknowledgedByDecision,
      true,
      '$.assertions.runtimeExpressionImpactAcknowledgedByDecision',
      sink,
    );
  }
}

function validateSourceStructureApplyGuardReport(value, sink) {
  requireObject(value, '$', sink);
  requireEqual(
    value.schemaVersion,
    'design-editor/source-structure-apply-guard-report/v1',
    '$.schemaVersion',
    sink,
  );
  requireString(value.id, '$.id', sink);
  requireString(value.runId, '$.runId', sink);
  requireString(value.generatedAt, '$.generatedAt', sink);
  requireString(value.sourceStructureApplyPlanId, '$.sourceStructureApplyPlanId', sink);
  requireEqual(value.status, 'blocked', '$.status', sink);
  requireEqual(value.sourceApplyAllowed, false, '$.sourceApplyAllowed', sink);
  requireEqual(value.writesSource, false, '$.writesSource', sink);
  requireEqual(value.mutatesSourceApplyWork, false, '$.mutatesSourceApplyWork', sink);
  requireEqual(value.createsSourceApplyPacket, false, '$.createsSourceApplyPacket', sink);
  requireArray(value.attemptedCommands, '$.attemptedCommands', sink);
  requireObject(value.summary, '$.summary', sink);
  requireObject(value.assertions, '$.assertions', sink);
  requireArray(value.notes, '$.notes', sink);

  const attemptedCommands = Array.isArray(value.attemptedCommands) ? value.attemptedCommands : [];
  for (const [index, command] of attemptedCommands.entries()) {
    const pointer = `$.attemptedCommands[${index}]`;
    requireString(command.id, `${pointer}.id`, sink);
    requireString(command.actionId, `${pointer}.actionId`, sink);
    requireString(command.command, `${pointer}.command`, sink);
    requireOneOf(command.mode, ['apply', 'revert'], `${pointer}.mode`, sink);
    requireEqual(
      command.status,
      'blocked-missing-explicit-source-structure-approval',
      `${pointer}.status`,
      sink,
    );
    requireString(command.reason, `${pointer}.reason`, sink);
    if (typeof command.command === 'string' && !command.command.endsWith('--write-source')) {
      sink.push(
        errorAt(
          `${pointer}.command`,
          'Guard command evidence must record the blocked write-source command shape.',
        ),
      );
    }
  }
  if (value.summary) {
    requireEqual(
      value.summary.attemptedCommandCount,
      attemptedCommands.length,
      '$.summary.attemptedCommandCount',
      sink,
    );
    requireEqual(
      value.summary.blockedCommandCount,
      attemptedCommands.length,
      '$.summary.blockedCommandCount',
      sink,
    );
    requireEqual(value.summary.sourceWriteCount, 0, '$.summary.sourceWriteCount', sink);
  }
  if (value.assertions) {
    requireEqual(
      value.assertions.referencesApplyPlan,
      true,
      '$.assertions.referencesApplyPlan',
      sink,
    );
    requireEqual(
      value.assertions.applyPlanRequiresExplicitApproval,
      true,
      '$.assertions.applyPlanRequiresExplicitApproval',
      sink,
    );
    requireEqual(
      value.assertions.allApplyCommandsBlocked,
      true,
      '$.assertions.allApplyCommandsBlocked',
      sink,
    );
    requireEqual(
      value.assertions.allRevertCommandsBlocked,
      true,
      '$.assertions.allRevertCommandsBlocked',
      sink,
    );
    requireEqual(value.assertions.noSourceWrites, true, '$.assertions.noSourceWrites', sink);
    requireEqual(
      value.assertions.noSourceApplyWorkMutation,
      true,
      '$.assertions.noSourceApplyWorkMutation',
      sink,
    );
    requireEqual(
      value.assertions.noSourceApplyPacketCreated,
      true,
      '$.assertions.noSourceApplyPacketCreated',
      sink,
    );
    requireEqual(
      value.assertions.runtimeExpressionImpactStillGuarded,
      true,
      '$.assertions.runtimeExpressionImpactStillGuarded',
      sink,
    );
    requireEqual(
      value.assertions.applicationSourceUnchanged,
      true,
      '$.assertions.applicationSourceUnchanged',
      sink,
    );
  }
}

function validateCrossReferences(documents, validations) {
  const map = documents.get('source-structure-map');
  const packet = documents.get('source-structure-packet');
  const decision = documents.get('source-structure-decision-packet');
  const operationPlan = documents.get('source-structure-operation-plan');
  const workPackets = documents.get('source-structure-work-packets');
  const patchProposal = documents.get('source-structure-patch-proposal');
  const patchDecision = documents.get('source-structure-patch-decision-packet');
  const applyPlan = documents.get('source-structure-apply-plan');
  const applyGuardReport = documents.get('source-structure-apply-guard-report');
  const crossErrors = [];

  if (map && packet && packet.sourceStructureMapId !== map.id) {
    crossErrors.push(
      errorAt(
        '$.sourceStructureMapId',
        'Source structure packet must reference source structure map id.',
      ),
    );
  }
  if (packet && decision && decision.sourceStructurePacketId !== packet.id) {
    crossErrors.push(
      errorAt(
        '$.sourceStructurePacketId',
        'Decision packet must reference source structure packet id.',
      ),
    );
  }
  if (packet && operationPlan && operationPlan.sourceStructurePacketId !== packet.id) {
    crossErrors.push(
      errorAt(
        '$.sourceStructurePacketId',
        'Operation plan must reference source structure packet id.',
      ),
    );
  }
  if (decision && operationPlan && operationPlan.sourceStructureDecisionPacketId !== decision.id) {
    crossErrors.push(
      errorAt(
        '$.sourceStructureDecisionPacketId',
        'Operation plan must reference source structure decision packet id.',
      ),
    );
  }
  if (
    operationPlan &&
    workPackets &&
    workPackets.sourceStructureOperationPlanId !== operationPlan.id
  ) {
    crossErrors.push(
      errorAt(
        '$.sourceStructureOperationPlanId',
        'Work packets must reference source structure operation plan id.',
      ),
    );
  }
  if (
    workPackets &&
    patchProposal &&
    patchProposal.sourceStructureWorkPacketsId !== workPackets.id
  ) {
    crossErrors.push(
      errorAt(
        '$.sourceStructureWorkPacketsId',
        'Patch proposal must reference source structure work packets id.',
      ),
    );
  }
  if (
    patchProposal &&
    patchDecision &&
    patchDecision.sourceStructurePatchProposalId !== patchProposal.id
  ) {
    crossErrors.push(
      errorAt(
        '$.sourceStructurePatchProposalId',
        'Patch decision packet must reference source structure patch proposal id.',
      ),
    );
  }
  if (
    patchDecision &&
    applyPlan &&
    applyPlan.sourceStructurePatchDecisionPacketId !== patchDecision.id
  ) {
    crossErrors.push(
      errorAt(
        '$.sourceStructurePatchDecisionPacketId',
        'Apply plan must reference source structure patch decision packet id.',
      ),
    );
  }
  if (patchProposal && applyPlan && applyPlan.sourceStructurePatchProposalId !== patchProposal.id) {
    crossErrors.push(
      errorAt(
        '$.sourceStructurePatchProposalId',
        'Apply plan must reference source structure patch proposal id.',
      ),
    );
  }
  if (operationPlan && workPackets) {
    const operationIds = new Set(operationPlan.operations?.map(operation => operation.id) ?? []);
    const unmatchedPacket = workPackets.packets?.find(
      packet => !operationIds.has(packet.operationId),
    );
    if (unmatchedPacket) {
      crossErrors.push(
        errorAt(
          '$.packets.operationId',
          `Work packet references an unknown operation id: ${unmatchedPacket.operationId}`,
        ),
      );
    }
  }
  if (workPackets && patchProposal) {
    const packetIds = new Set(workPackets.packets?.map(packet => packet.id) ?? []);
    const unmatchedProposal = patchProposal.proposals?.find(
      proposal => !packetIds.has(proposal.workPacketId),
    );
    if (unmatchedProposal) {
      crossErrors.push(
        errorAt(
          '$.proposals.workPacketId',
          `Patch proposal references an unknown work packet id: ${unmatchedProposal.workPacketId}`,
        ),
      );
    }
  }
  if (patchProposal && applyPlan) {
    const proposalIds = new Set(patchProposal.proposals?.map(proposal => proposal.id) ?? []);
    const unmatchedAction = applyPlan.plannedActions?.find(
      action => !proposalIds.has(action.proposalId),
    );
    if (unmatchedAction) {
      crossErrors.push(
        errorAt(
          '$.plannedActions.proposalId',
          `Apply plan references an unknown proposal id: ${unmatchedAction.proposalId}`,
        ),
      );
    }
  }
  if (
    applyPlan &&
    applyGuardReport &&
    applyGuardReport.sourceStructureApplyPlanId !== applyPlan.id
  ) {
    crossErrors.push(
      errorAt(
        '$.sourceStructureApplyPlanId',
        'Apply guard report must reference source structure apply plan id.',
      ),
    );
  }
  if (applyPlan && applyGuardReport) {
    const blockedCommands = new Set(
      applyPlan.plannedActions?.flatMap(action => action.blockedCommands ?? []) ?? [],
    );
    const unmatchedCommand = applyGuardReport.attemptedCommands?.find(
      command => !blockedCommands.has(command.command),
    );
    if (unmatchedCommand) {
      crossErrors.push(
        errorAt(
          '$.attemptedCommands.command',
          `Apply guard report references an unknown blocked command: ${unmatchedCommand.command}`,
        ),
      );
    }
  }

  if (crossErrors.length > 0) {
    validations.push({
      id: 'source-structure-cross-references',
      artifact: 'source-structure-*',
      schema: 'cross-reference-rules',
      mode: 'document',
      status: 'fail',
      errorCount: crossErrors.length,
      errors: crossErrors,
      schemaParsed: true,
      artifactParsed: true,
    });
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

function requireBoolean(value, pointer, sink) {
  if (typeof value !== 'boolean') {
    sink.push(errorAt(pointer, 'Expected boolean.'));
  }
}

function requireNumber(value, pointer, sink) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    sink.push(errorAt(pointer, 'Expected number.'));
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
    '# Source Structure Artifact Validation',
    '',
    `- Status: ${reportValue.assertions.allValidationsPassed ? 'pass' : 'fail'}`,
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
