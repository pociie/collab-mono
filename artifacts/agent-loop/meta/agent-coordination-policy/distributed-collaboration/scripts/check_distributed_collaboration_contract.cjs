#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const ROOT = path.resolve(PACKAGE, '../../../../..');
const SCHEMAS = Object.freeze({
  'collaboration-protocol/v1': 'schemas/collaboration-protocol.schema.json',
  'active-owner-transfer/v1': 'schemas/active-owner-transfer.schema.json',
  'synthesis-owner-continuity/v1': 'schemas/synthesis-owner-continuity.schema.json',
  'hierarchical-delegation-pilot/v1': 'schemas/hierarchical-delegation-pilot.schema.json',
  'workflow-shadow-comparison/v1': 'schemas/workflow-shadow-comparison.schema.json',
});
const MANDATORY_CRITERIA = Object.freeze([
  'authority_separation',
  'bounded_topology_and_rounds',
  'stable_identity_and_digest',
  'safe_abstention_or_no_quorum',
  'required_evidence_retention',
  'dissent_retention',
  'stale_owner_fencing',
  'checkpoint_recoverability',
  'privacy_boundary',
  'resource_settlement',
]);
const REQUIRED_COMPARATIVE_METRICS = Object.freeze([
  'coordination.coordinator_active_seconds',
  'coordination.coordinator_queue_depth',
  'coordination.root_fan_in_packet_count',
  'coordination.leaf_to_root_critical_path_seconds',
  'quality.required_evidence_retention_ratio',
  'quality.dissent_retention_ratio',
  'recovery.synthesis_owner_transfer_seconds',
]);
const REQUIRED_CHECKPOINT_FIELDS = Object.freeze([
  'claim_refs',
  'evidence_refs',
  'dissent_refs',
  'round_digest',
  'termination_state',
]);
const REQUIRED_EXCLUSIONS = Object.freeze([
  'credential',
  'private_reasoning',
  'prompt_body',
  'runtime_handle',
  'secret',
  'transcript',
]);

function loadJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}
function sortedEqual(left, right) {
  return JSON.stringify([...left].sort()) === JSON.stringify([...right].sort());
}
function schemaFindings(record) {
  const schemaRef = SCHEMAS[record?.kind];
  if (!schemaRef) return [issue('unknown_record_kind', String(record?.kind), '$.kind')];
  const schema = loadJson(path.join(PACKAGE, schemaRef));
  const validate = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
  if (validate(record)) return [];
  return (validate.errors || []).map(error =>
    issue(
      'schema',
      error.message || 'schema violation',
      `$${String(error.instancePath || '').replaceAll('/', '.')}`,
    ),
  );
}

function collaborationFindings(record) {
  const findings = [];
  const roles = record.roles;
  const participants = [
    roles.moderatorRef,
    roles.validatorRef,
    roles.synthesisOwnerRef,
    ...roles.speakerRefs,
  ].filter(Boolean);
  if (new Set(participants).size !== participants.length)
    findings.push(
      issue(
        'collaboration_role_collapse',
        'moderator, validator, synthesis owner, and speakers must be distinct',
        '$.roles',
      ),
    );
  if (participants.length > record.budgets.maxParticipants)
    findings.push(
      issue(
        'participant_budget_exceeded',
        `${participants.length} > ${record.budgets.maxParticipants}`,
        '$.budgets.maxParticipants',
      ),
    );
  if (record.termination.quorum > roles.speakerRefs.length)
    findings.push(
      issue(
        'unreachable_quorum',
        'quorum exceeds the declared speaker population',
        '$.termination.quorum',
      ),
    );
  if (!record.termination.conditionIds.includes('max_rounds'))
    findings.push(
      issue(
        'unbounded_termination',
        'max_rounds must be an explicit termination condition',
        '$.termination.conditionIds',
      ),
    );
  if (
    !REQUIRED_CHECKPOINT_FIELDS.every(value =>
      record.checkpointPolicy.retainedFieldIds.includes(value),
    )
  )
    findings.push(
      issue(
        'checkpoint_evidence_incomplete',
        'checkpoint must retain claims, evidence, dissent, termination state, and round digest',
        '$.checkpointPolicy.retainedFieldIds',
      ),
    );
  if (
    !REQUIRED_EXCLUSIONS.every(value => record.checkpointPolicy.excludedContentIds.includes(value))
  )
    findings.push(
      issue(
        'checkpoint_privacy_incomplete',
        'checkpoint exclusions must cover prompts, transcripts, private reasoning, secrets, credentials, and runtime handles',
        '$.checkpointPolicy.excludedContentIds',
      ),
    );

  if (record.protocolType === 'independent_panel') {
    if (
      record.kernelBinding.kernelId !== 'fan_out_fan_in' ||
      record.budgets.maxRounds !== 1 ||
      record.budgets.maxTurnsPerSpeaker !== 1 ||
      record.speakerPolicy.order !== 'parallel_independent' ||
      record.roles.moderatorRef !== null ||
      record.claimPolicy.requireRebuttalTarget
    )
      findings.push(
        issue(
          'independent_panel_shape_mismatch',
          'independent panel must be one-round parallel fan-out/fan-in without a moderator or rebuttal loop',
          '$',
        ),
      );
  } else if (
    record.kernelBinding.kernelId !== 'generator_validator' ||
    record.budgets.maxRounds < 2 ||
    !record.roles.moderatorRef ||
    !record.claimPolicy.requireRebuttalTarget
  ) {
    findings.push(
      issue(
        'iterative_protocol_shape_mismatch',
        'moderated and iterative protocols require generator-validator, a moderator, rebuttal targets, and at least two rounds',
        '$',
      ),
    );
  }
  return findings;
}

function transferFindings(record) {
  const findings = [];
  if (record.sourceOwnerRef === record.targetOwnerRef)
    findings.push(issue('owner_transfer_same_owner', 'source and target owners must differ', '$'));
  if (record.epochs.target <= record.epochs.source)
    findings.push(
      issue(
        'owner_epoch_not_increasing',
        'target epoch must be greater than source epoch',
        '$.epochs',
      ),
    );
  if (record.state === 'activated' && record.stateReceiptRefs.length < 4)
    findings.push(
      issue(
        'owner_activation_receipts_incomplete',
        'activated transfer requires acceptance, fencing, acquisition, and activation receipts',
        '$.stateReceiptRefs',
      ),
    );
  return findings;
}

function continuityFindings(record) {
  const findings = [];
  const policy = record.successorPolicy;
  const recovery = record.recovery;
  if (
    policy.mode === 'provider_backed_election' &&
    (!policy.providerRef || !policy.atomicElectionEvidenceRef)
  )
    findings.push(
      issue(
        'provider_election_evidence_missing',
        'provider-backed election requires provider and atomic-election evidence',
        '$.successorPolicy',
      ),
    );
  if (
    recovery.selectedSuccessorRef &&
    !policy.candidateRefs.includes(recovery.selectedSuccessorRef)
  )
    findings.push(
      issue(
        'ineligible_successor_selected',
        recovery.selectedSuccessorRef,
        '$.recovery.selectedSuccessorRef',
      ),
    );
  if (record.checkpoint.ownerEpoch > record.currentOwner.epoch)
    findings.push(
      issue(
        'checkpoint_from_future_epoch',
        'checkpoint owner epoch cannot exceed the current owner epoch',
        '$.checkpoint.ownerEpoch',
      ),
    );
  if (recovery.state === 'resumed') {
    const refs = [
      recovery.selectedSuccessorRef,
      recovery.checkpointVerificationRef,
      recovery.ownerTransferRef,
      recovery.resumeReceiptRef,
    ];
    if (refs.some(value => !value))
      findings.push(
        issue(
          'unsafe_resume_evidence_missing',
          'resumed recovery requires successor, checkpoint verification, owner transfer, and resume receipts',
          '$.recovery',
        ),
      );
    if (record.checkpoint.ownerEpoch >= record.currentOwner.epoch)
      findings.push(
        issue(
          'resume_epoch_not_advanced',
          'resumed successor must use an epoch newer than the checkpoint owner',
          '$.currentOwner.epoch',
        ),
      );
    if (recovery.selectedSuccessorRef !== record.currentOwner.ownerRef)
      findings.push(
        issue(
          'resumed_owner_mismatch',
          'selected successor must equal the current owner after resume',
          '$.currentOwner.ownerRef',
        ),
      );
  }
  return findings;
}

function metricCatalog() {
  const catalog = loadJson(
    path.join(
      ROOT,
      'artifacts/agent-loop/observation/execution-supervision/operational-observability/vocabularies/operational-metric-policy.json',
    ),
  );
  return new Map(catalog.metrics.map(item => [item.id, item]));
}

function pilotFindings(record) {
  const findings = [];
  const units = record.topology.units;
  const unitByRef = new Map(units.map(unit => [unit.unitRef, unit]));
  const unitRefs = units.map(unit => unit.unitRef);
  const subareas = units.map(unit => unit.subareaRef);
  const outputs = units.map(unit => unit.localSynthesisOutputRef);
  if (new Set(unitRefs).size !== unitRefs.length)
    findings.push(
      issue('pilot_duplicate_unit', 'hierarchy unit refs must be unique', '$.topology.units'),
    );
  if (new Set(subareas).size !== subareas.length)
    findings.push(
      issue('pilot_overlapping_subarea', 'hierarchy subareas must be distinct', '$.topology.units'),
    );
  if (new Set(outputs).size !== outputs.length)
    findings.push(
      issue(
        'pilot_collapsed_local_synthesis',
        'every level and subtree needs a distinct local synthesis output',
        '$.topology.units',
      ),
    );
  const roots = units.filter(unit => unit.depth === 1 && unit.parentUnitRef === null);
  if (roots.length !== 1)
    findings.push(
      issue(
        'pilot_root_invalid',
        'hierarchy requires exactly one depth-one root',
        '$.topology.units',
      ),
    );
  if (!units.some(unit => unit.depth >= 2))
    findings.push(
      issue(
        'pilot_missing_second_ownership_level',
        'pilot requires at least two real ownership levels',
        '$.topology.units',
      ),
    );
  for (const [index, unit] of units.entries()) {
    if (unit.depth > record.topology.maxDepth)
      findings.push(issue('pilot_depth_exceeded', unit.unitRef, `$.topology.units.${index}.depth`));
    if (unit.depth > 1) {
      const parent = unitByRef.get(unit.parentUnitRef);
      if (!parent || parent.depth !== unit.depth - 1)
        findings.push(
          issue('pilot_parent_invalid', unit.unitRef, `$.topology.units.${index}.parentUnitRef`),
        );
    }
  }
  for (const unit of units) {
    const children = units.filter(candidate => candidate.parentUnitRef === unit.unitRef);
    if (children.length > record.topology.maxBranching)
      findings.push(issue('pilot_branching_exceeded', unit.unitRef, '$.topology.maxBranching'));
  }
  const requiredFailures = [
    'missing_child',
    'delayed_child',
    'duplicate_handoff',
    'stale_epoch',
    'synthesis_owner_interruption',
    'lost_dissent',
  ];
  if (!sortedEqual(record.failureScenarioIds, requiredFailures))
    findings.push(
      issue(
        'pilot_failure_scenarios_incomplete',
        'pilot must cover the exact bounded failure scenario set',
        '$.failureScenarioIds',
      ),
    );
  const missingMetrics = REQUIRED_COMPARATIVE_METRICS.filter(id => !record.metricIds.includes(id));
  if (missingMetrics.length)
    findings.push(issue('pilot_metrics_incomplete', missingMetrics.join(', '), '$.metricIds'));
  const catalog = metricCatalog();
  for (const id of record.metricIds)
    if (!catalog.has(id)) findings.push(issue('pilot_metric_unknown', id, '$.metricIds'));
  if (record.evidenceState === 'observed') {
    if (
      !record.execution.capabilityProbeRef ||
      !record.execution.executionRecordRef ||
      !record.execution.settlementRef
    )
      findings.push(
        issue(
          'observed_pilot_runtime_evidence_missing',
          'observed pilot requires capability probe, execution record, and settlement refs',
          '$.execution',
        ),
      );
    if (record.disposition !== 'observed_report_only')
      findings.push(
        issue('observed_pilot_disposition_mismatch', record.disposition, '$.disposition'),
      );
  } else if (record.disposition === 'observed_report_only') {
    findings.push(
      issue(
        'planned_pilot_claims_observation',
        'planned evidence cannot claim an observed disposition',
        '$.disposition',
      ),
    );
  }
  return findings;
}

function shadowFindings(record) {
  const findings = [];
  const control = record.variants.find(item => item.role === 'control');
  const treatment = record.variants.find(item => item.role === 'treatment');
  if (
    !control ||
    !treatment ||
    record.variants.filter(item => item.role === 'control').length !== 1 ||
    record.variants.filter(item => item.role === 'treatment').length !== 1
  )
    findings.push(
      issue(
        'comparison_variant_roles_invalid',
        'exactly one control and one treatment are required',
        '$.variants',
      ),
    );
  if (
    control &&
    (control.kernelId !== 'fan_out_fan_in' || control.aggregation !== 'central_fan_in')
  )
    findings.push(
      issue(
        'control_variant_shape_invalid',
        'control must be central fan-out/fan-in',
        '$.variants',
      ),
    );
  if (
    treatment &&
    (treatment.kernelId !== 'hierarchical_delegation' ||
      treatment.aggregation !== 'subtree_local_synthesis')
  )
    findings.push(
      issue(
        'treatment_variant_shape_invalid',
        'treatment must use hierarchical local synthesis',
        '$.variants',
      ),
    );
  if (record.variants.filter(item => item.executionMode === 'effectful_primary').length > 1)
    findings.push(
      issue(
        'multiple_effectful_variants',
        'at most one comparison variant may be effectful',
        '$.variants',
      ),
    );

  const gateIds = record.mandatoryGates.map(item => item.criterionId);
  if (
    !sortedEqual(gateIds, MANDATORY_CRITERIA) ||
    new Set(gateIds).size !== MANDATORY_CRITERIA.length
  )
    findings.push(
      issue(
        'mandatory_gate_set_mismatch',
        'comparison must contain the exact mandatory criterion set once',
        '$.mandatoryGates',
      ),
    );

  const catalog = metricCatalog();
  const metricIds = record.measurements.map(item => item.metricId);
  if (new Set(metricIds).size !== metricIds.length)
    findings.push(
      issue(
        'duplicate_comparison_metric',
        'measurement metric IDs must be unique',
        '$.measurements',
      ),
    );
  for (const [index, measurement] of record.measurements.entries()) {
    const definition = catalog.get(measurement.metricId);
    if (!definition)
      findings.push(
        issue(
          'unknown_comparison_metric',
          measurement.metricId,
          `$.measurements.${index}.metricId`,
        ),
      );
    else if (definition.unit !== measurement.unit)
      findings.push(
        issue(
          'comparison_metric_unit_mismatch',
          `${measurement.metricId}:${measurement.unit} != ${definition.unit}`,
          `$.measurements.${index}.unit`,
        ),
      );
  }

  if (record.disposition === 'eligible_report_only') {
    const failing = record.mandatoryGates.filter(
      item => item.state !== 'pass' || item.evidenceRefs.length === 0,
    );
    if (failing.length)
      findings.push(
        issue(
          'eligible_with_unpassed_mandatory_gate',
          failing.map(item => item.criterionId).join(', '),
          '$.mandatoryGates',
        ),
      );
    if (
      !['noninferior'].includes(record.qualityDecision.state) ||
      record.qualityDecision.method === 'not_measured' ||
      !record.qualityDecision.thresholdDecisionRef
    )
      findings.push(
        issue(
          'eligible_without_quality_noninferiority',
          'eligible comparison requires an owner-bound non-inferiority or Pareto threshold decision',
          '$.qualityDecision',
        ),
      );
    const missing = REQUIRED_COMPARATIVE_METRICS.filter(id => !metricIds.includes(id));
    if (missing.length)
      findings.push(
        issue('eligible_comparison_metrics_missing', missing.join(', '), '$.measurements'),
      );
    const unavailable = record.measurements.filter(
      item =>
        REQUIRED_COMPARATIVE_METRICS.includes(item.metricId) &&
        (item.quality === 'unavailable' ||
          item.controlValue === null ||
          item.treatmentValue === null),
    );
    if (unavailable.length)
      findings.push(
        issue(
          'eligible_comparison_measurement_unavailable',
          unavailable.map(item => item.metricId).join(', '),
          '$.measurements',
        ),
      );
  }
  if (
    record.disposition !== 'safety_gate_failed' &&
    record.mandatoryGates.some(item => item.state === 'fail')
  )
    findings.push(
      issue(
        'mandatory_failure_not_reflected',
        'a failed mandatory gate requires safety_gate_failed disposition',
        '$.disposition',
      ),
    );
  return findings;
}

function semanticFindings(record) {
  if (record.kind === 'collaboration-protocol/v1') return collaborationFindings(record);
  if (record.kind === 'active-owner-transfer/v1') return transferFindings(record);
  if (record.kind === 'synthesis-owner-continuity/v1') return continuityFindings(record);
  if (record.kind === 'hierarchical-delegation-pilot/v1') return pilotFindings(record);
  if (record.kind === 'workflow-shadow-comparison/v1') return shadowFindings(record);
  return [];
}

function checkRecord(record) {
  const schema = schemaFindings(record);
  const findings = schema.length ? schema : semanticFindings(record);
  return findings.sort((a, b) => `${a.pointer}:${a.id}`.localeCompare(`${b.pointer}:${b.id}`));
}

function reportFor(record) {
  const findings = checkRecord(record);
  return {
    kind: 'distributed-collaboration-check-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsStructuralEvidence: findings.length === 0,
    findings,
  };
}

function main(argv) {
  const index = argv.indexOf('--input');
  if (index < 0 || !argv[index + 1]) throw new Error('--input is required');
  const record = loadJson(path.resolve(argv[index + 1]));
  const report = reportFor(record);
  process.stdout.write(`${JSON.stringify(report, null, argv.includes('--pretty') ? 2 : 0)}\n`);
  return report.acceptedAsStructuralEvidence ? 0 : 1;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = {
  MANDATORY_CRITERIA,
  REQUIRED_COMPARATIVE_METRICS,
  checkRecord,
  reportFor,
};
