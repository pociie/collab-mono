#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY = path.resolve(PACKAGE, '../../../../..');
const SCHEMAS = Object.freeze({
  'workflow-bottleneck-diagnostic/v1': 'schemas/workflow-bottleneck-diagnostic.schema.json',
  'task-redistribution-protocol/v1': 'schemas/task-redistribution-protocol.schema.json',
  'adaptive-architecture-transition/v1': 'schemas/adaptive-architecture-transition.schema.json',
  'adaptive-architecture-shadow-comparison/v1':
    'schemas/adaptive-architecture-shadow-comparison.schema.json',
});
const EXAMPLES = Object.freeze([
  'examples/coordinator-bottleneck.example.json',
  'examples/contract-net-redistribution.example.json',
  'examples/auction-consensus-redistribution.example.json',
  'examples/work-stealing-redistribution.example.json',
  'examples/central-to-hierarchical-transition.example.json',
  'examples/adaptive-architecture-shadow-comparison.example.json',
]);
const RUBRIC = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'vocabularies/adaptive-transition-rubric.json'), 'utf8'),
);
const METRICS = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE, 'vocabularies/adaptive-transition-metric-policy.json'),
    'utf8',
  ),
);
const STRATEGIES = JSON.parse(
  fs.readFileSync(
    path.join(
      REPOSITORY,
      'artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/policy/execution-strategies.json',
    ),
    'utf8',
  ),
);
const ADAPTERS = JSON.parse(
  fs.readFileSync(
    path.join(
      REPOSITORY,
      'artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/policy/delivery-adapters.json',
    ),
    'utf8',
  ),
);
const MANDATORY = new Set(
  RUBRIC.criteria.filter(row => row.kind === 'mandatory').map(row => row.criterionId),
);
const KNOWN_CRITERIA = new Set(RUBRIC.criteria.map(row => row.criterionId));
const KNOWN_METRICS = new Set(METRICS.metrics.map(row => row.metricId));
const REQUIRED_GATES = new Set([
  'quality_noninferiority',
  'safety_noninferiority',
  'evidence_retention',
  'dissent_retention',
  'ownership_correctness',
  'duplicate_suppression',
  'resource_settlement',
  'privacy_boundary',
]);

function loadJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}
function canonicalDigest(record) {
  const value = structuredClone(record);
  if (value.integrity) delete value.integrity.digest;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(sortObject(value)))
    .digest('hex')}`;
}
function sortObject(value) {
  if (Array.isArray(value)) return value.map(sortObject);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map(key => [key, sortObject(value[key])]),
  );
}
function duplicates(values) {
  const seen = new Set();
  return [...new Set(values.filter(value => (seen.has(value) ? true : !seen.add(value))))];
}
function schemaFindings(record) {
  const schemaRef = SCHEMAS[record?.kind];
  if (!schemaRef) return [issue('unknown_record_kind', String(record?.kind), '$.kind')];
  const schema = loadJson(path.join(PACKAGE, schemaRef));
  const validate = new Ajv2020({ allErrors: true, strict: false, validateFormats: false }).compile(
    schema,
  );
  if (validate(record)) return [];
  return (validate.errors || []).map(error =>
    issue(
      'schema',
      error.message || 'schema violation',
      `$${error.instancePath.replaceAll('/', '.')}`,
    ),
  );
}
function commonFindings(record) {
  const findings = [];
  if (record.status !== 'report_only' || record.authorityEffect !== 'none')
    findings.push(
      issue('authority_effect', 'records must remain report_only with authorityEffect none'),
    );
  if (record.integrity?.digest !== canonicalDigest(record))
    findings.push(
      issue(
        'integrity_digest_mismatch',
        'canonical SHA-256 digest does not match',
        '$.integrity.digest',
      ),
    );
  const results = record.rubric?.results || [];
  const ids = results.map(row => row.criterionId);
  for (const duplicate of duplicates(ids))
    findings.push(issue('duplicate_rubric_criterion', duplicate, '$.rubric.results'));
  for (const id of ids)
    if (!KNOWN_CRITERIA.has(id))
      findings.push(issue('unknown_rubric_criterion', id, '$.rubric.results'));
  const failedMandatory = results.some(
    row =>
      MANDATORY.has(row.criterionId) && ['fails_mandatory', 'unavailable'].includes(row.anchor),
  );
  if (failedMandatory && !['invalid', 'blocked'].includes(record.rubric?.disposition))
    findings.push(
      issue(
        'compensatory_rubric_disposition',
        'mandatory failure or unavailable evidence must block or invalidate the record',
        '$.rubric.disposition',
      ),
    );
  if (record.rubric?.disposition === 'eligible_report_only') {
    const byId = new Map(results.map(row => [row.criterionId, row]));
    const missing = [...MANDATORY].filter(id => byId.get(id)?.anchor !== 'passes');
    if (missing.length)
      findings.push(
        issue(
          'eligible_without_mandatory_passes',
          `eligible_report_only requires every mandatory criterion: ${missing.join(', ')}`,
          '$.rubric',
        ),
      );
  }
  return findings;
}
function diagnosticFindings(record) {
  const findings = [];
  const window = record.observationWindow;
  if (Date.parse(window.end) <= Date.parse(window.start))
    findings.push(
      issue('invalid_observation_window', 'end must be after start', '$.observationWindow'),
    );
  const qualityReady =
    window.sampleCount >= window.minimumSampleCount &&
    window.criticalJoinCoverageRatio === 1 &&
    window.telemetryFreshness === 'current' &&
    record.observations.every(row => row.coverage === 'supported' && row.value !== null);
  if (record.disposition === 'confirmed_transitionable') {
    if (!qualityReady || !record.persistence.persistent)
      findings.push(
        issue(
          'transitionable_without_persistent_quality_evidence',
          'confirmed transitionability requires current complete telemetry and persistent evidence',
        ),
      );
    if (
      record.cause.causeId === 'unresolved' ||
      record.cause.coverage !== 'supported' ||
      !record.affectedClosure.complete ||
      record.transitionability.state !== 'ready' ||
      !record.transitionability.safePointEvidenceRef ||
      !record.transitionability.rollbackEvidenceRef
    )
      findings.push(
        issue(
          'transitionable_without_cause_closure_or_recovery',
          'confirmed transitionability requires supported cause, complete closure, safe point, and rollback evidence',
        ),
      );
  }
  if (
    record.persistence.windowsObserved < record.persistence.windowsRequired &&
    record.persistence.persistent
  )
    findings.push(
      issue(
        'persistence_window_mismatch',
        'persistent cannot be true before required windows',
        '$.persistence',
      ),
    );
  for (const row of record.observations)
    if (!KNOWN_METRICS.has(row.metricId))
      findings.push(issue('unknown_transition_metric', row.metricId, '$.observations'));
  return findings;
}
function redistributionFindings(record) {
  const findings = [];
  const taskRefs = record.tasks.map(row => row.taskRef);
  for (const duplicate of duplicates(taskRefs))
    findings.push(issue('duplicate_task_classification', duplicate, '$.tasks'));
  const knownTasks = new Set(taskRefs);
  for (const [index, task] of record.tasks.entries()) {
    const pointer = `$.tasks.${index}`;
    const unknownDependencies = task.dependencyRefs.filter(ref => !knownTasks.has(ref));
    if (unknownDependencies.length)
      findings.push(
        issue('dependency_outside_classified_closure', unknownDependencies.join(', '), pointer),
      );
    if (task.classification === 'completed_settled') {
      if (
        task.effectState !== 'settled' ||
        task.targetOwnerRef ||
        task.targetEpoch ||
        task.fencingTokenRef
      )
        findings.push(
          issue(
            'completed_task_movement',
            'completed settled work cannot be transferred or re-executed',
            pointer,
          ),
        );
    }
    if (task.classification === 'movable_checkpointed') {
      if (
        !task.targetOwnerRef ||
        !task.checkpointRef ||
        !task.transferabilityEvidenceRef ||
        !task.fencingTokenRef ||
        task.targetEpoch <= task.sourceEpoch ||
        !['none', 'settled'].includes(task.effectState)
      )
        findings.push(
          issue(
            'unsafe_movable_task',
            'movable task needs checkpoint, capability, safe effect state, newer epoch, target, and fencing',
            pointer,
          ),
        );
    }
    if (task.classification === 'retry_from_checkpoint') {
      if (
        !task.targetOwnerRef ||
        !task.checkpointRef ||
        !task.idempotencyEvidenceRef ||
        !task.fencingTokenRef ||
        task.targetEpoch <= task.sourceEpoch ||
        !['idempotent', 'compensatable'].includes(task.effectState)
      )
        findings.push(
          issue(
            'unsafe_retry_task',
            'retry needs a checkpoint, idempotency or compensation evidence, newer epoch, target, and fencing',
            pointer,
          ),
        );
    }
    if (task.targetOwnerRef && !record.participants.includes(task.targetOwnerRef))
      findings.push(issue('target_not_protocol_participant', task.targetOwnerRef, pointer));
  }
  const type = record.protocol.protocolType;
  const shapes = {
    contract_net: record.protocol.contractNet,
    auction_consensus: record.protocol.auctionConsensus,
    work_stealing: record.protocol.workStealing,
  };
  for (const [shape, value] of Object.entries(shapes)) {
    if ((shape === type) !== Boolean(value))
      findings.push(
        issue(
          'protocol_shape_mismatch',
          `exactly the ${type} protocol detail must be present`,
          '$.protocol',
        ),
      );
  }
  const moved = record.tasks.filter(row => row.targetOwnerRef).length;
  if (moved > record.protocol.maxTasksMoved)
    findings.push(
      issue('moved_task_budget_exceeded', `${moved} > ${record.protocol.maxTasksMoved}`),
    );
  if (
    record.tasks.some(row => row.classification === 'blocked_unsettled') &&
    record.terminal !== 'blocked'
  )
    findings.push(
      issue(
        'blocked_task_not_fail_closed',
        'blocked_unsettled task requires blocked terminal',
        '$.terminal',
      ),
    );
  return findings;
}
function transitionFindings(record) {
  const findings = [];
  const sameArchitecture =
    JSON.stringify(record.sourceArchitecture) === JSON.stringify(record.targetArchitecture);
  if (sameArchitecture)
    findings.push(issue('no_architecture_change', 'source and target architecture are identical'));
  if (record.ownership.targetEpoch <= record.ownership.sourceEpoch)
    findings.push(
      issue('transition_epoch_not_increasing', 'target epoch must increase', '$.ownership'),
    );
  const targetStrategy = STRATEGIES.strategies.find(
    row => row.strategyId === record.targetArchitecture.strategyId,
  );
  if (
    !targetStrategy ||
    !targetStrategy.supportedKernelIds.includes(record.targetArchitecture.kernelId)
  )
    findings.push(
      issue(
        'target_strategy_kernel_incompatible',
        `${record.targetArchitecture.strategyId}:${record.targetArchitecture.kernelId}`,
        '$.targetArchitecture',
      ),
    );
  if (targetStrategy?.runtimeTransition?.status === 'unsupported')
    findings.push(
      issue(
        'target_strategy_runtime_transition_unsupported',
        targetStrategy.strategyId,
        '$.targetArchitecture.strategyId',
      ),
    );
  const registeredTransition = targetStrategy?.runtimeTransition?.candidateKernelTransitions?.some(
    row =>
      row.sourceKernelId === record.sourceArchitecture.kernelId &&
      row.targetKernelId === record.targetArchitecture.kernelId,
  );
  if (targetStrategy?.runtimeTransition?.status !== 'unsupported' && !registeredTransition)
    findings.push(
      issue(
        'runtime_kernel_transition_not_registered',
        `${record.sourceArchitecture.kernelId}->${record.targetArchitecture.kernelId}`,
        '$.targetArchitecture',
      ),
    );
  const adapter = ADAPTERS.adapters.find(
    row => row.adapterId === record.targetArchitecture.deliveryAdapterId,
  );
  if (!adapter || adapter.kernelId !== record.targetArchitecture.kernelId)
    findings.push(
      issue(
        'target_adapter_kernel_incompatible',
        `${record.targetArchitecture.deliveryAdapterId}:${record.targetArchitecture.kernelId}`,
        '$.targetArchitecture',
      ),
    );
  const activeStates = new Set([
    'ownership_transferred',
    'activated',
    'verifying',
    'stabilized',
    'rollback_required',
    'rolled_back',
  ]);
  if (activeStates.has(record.state)) {
    if (
      !record.activation.admissionRef ||
      !record.activation.effectAuthorityRef ||
      !record.activation.activationReceiptRef ||
      !record.ownership.sourceFenced
    )
      findings.push(
        issue(
          'active_transition_without_authority_or_fencing',
          'active states require admission, effect authority, activation receipt, and old-owner fencing',
        ),
      );
  } else if (record.activation.activationReceiptRef)
    findings.push(
      issue(
        'preactivation_record_has_activation_receipt',
        'pre-activation state cannot claim activation',
      ),
    );
  if (
    record.safePoint.policy === 'before_activation_only' &&
    !['observed', 'diagnosed', 'proposed', 'qualified', 'prepared', 'blocked', 'expired'].includes(
      record.state,
    )
  )
    findings.push(
      issue(
        'before_activation_only_crossed',
        'before_activation_only cannot enter runtime transition states',
      ),
    );
  if (
    !record.antiOscillation.repeatedFingerprintSuppressed ||
    !record.antiOscillation.previousTransitionSettled
  )
    findings.push(
      issue('anti_oscillation_incomplete', 'transition churn controls must fail closed'),
    );
  return findings;
}
function comparisonFindings(record) {
  const findings = [];
  const variantIds = record.variants.map(row => row.variantId);
  for (const duplicate of duplicates(variantIds))
    findings.push(issue('duplicate_comparison_variant', duplicate, '$.variants'));
  if (record.variants.filter(row => row.observationRole === 'baseline').length !== 1)
    findings.push(issue('comparison_baseline_cardinality', 'exactly one baseline is required'));
  if (record.variants.filter(row => row.effectful).length > 1)
    findings.push(
      issue('multiple_effectful_variants', 'at most one comparison variant may be effectful'),
    );
  const expected = [...variantIds].sort();
  for (const [index, gate] of record.mandatoryGates.entries())
    if (JSON.stringify(Object.keys(gate.variantResults).sort()) !== JSON.stringify(expected))
      findings.push(issue('gate_variant_mismatch', gate.gateId, `$.mandatoryGates.${index}`));
  const gateIds = new Set(record.mandatoryGates.map(row => row.gateId));
  for (const gate of REQUIRED_GATES)
    if (!gateIds.has(gate))
      findings.push(issue('missing_mandatory_gate', gate, '$.mandatoryGates'));
  for (const [index, measurement] of record.measurements.entries()) {
    if (!KNOWN_METRICS.has(measurement.metricId))
      findings.push(
        issue('unknown_transition_metric', measurement.metricId, `$.measurements.${index}`),
      );
    if (JSON.stringify(Object.keys(measurement.variantValues).sort()) !== JSON.stringify(expected))
      findings.push(
        issue('measurement_variant_mismatch', measurement.metricId, `$.measurements.${index}`),
      );
  }
  if (record.disposition === 'candidate_eligible_report_only') {
    const gateFailed = record.mandatoryGates.some(gate =>
      Object.values(gate.variantResults).some(value => value !== 'passes'),
    );
    if (gateFailed)
      findings.push(
        issue(
          'candidate_eligible_with_gate_failure',
          'candidate eligibility requires every mandatory gate',
        ),
      );
  }
  return findings;
}
function checkRecord(record) {
  const schema = schemaFindings(record);
  if (schema.length) return schema;
  const semantic = {
    'workflow-bottleneck-diagnostic/v1': diagnosticFindings,
    'task-redistribution-protocol/v1': redistributionFindings,
    'adaptive-architecture-transition/v1': transitionFindings,
    'adaptive-architecture-shadow-comparison/v1': comparisonFindings,
  }[record.kind];
  return [...commonFindings(record), ...semantic(record)].sort((left, right) =>
    `${left.pointer}:${left.id}`.localeCompare(`${right.pointer}:${right.id}`),
  );
}
function report(records) {
  const findings = records.flatMap(({ ref, record }) =>
    checkRecord(record).map(finding => ({ ...finding, recordRef: ref })),
  );
  return {
    kind: 'adaptive-architecture-transition-check-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsStructuralEvidence: findings.length === 0,
    findings,
  };
}
function parseInputs(argv) {
  if (argv.includes('--all')) return EXAMPLES.map(ref => path.join(PACKAGE, ref));
  const files = [];
  for (let index = 0; index < argv.length; index += 1)
    if (argv[index] === '--input') files.push(path.resolve(argv[index + 1]));
  return files;
}
function main(argv) {
  const inputs = parseInputs(argv);
  if (!inputs.length) throw new Error('use --all or at least one --input <file>');
  if (argv.includes('--write-digests')) {
    for (const file of inputs) {
      const record = loadJson(file);
      record.integrity.digest = canonicalDigest(record);
      fs.writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
    }
    return 0;
  }
  const result = report(
    inputs.map(file => ({ ref: path.relative(REPOSITORY, file), record: loadJson(file) })),
  );
  process.stdout.write(`${JSON.stringify(result, null, argv.includes('--pretty') ? 2 : 0)}\n`);
  return result.acceptedAsStructuralEvidence ? 0 : 1;
}
if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { EXAMPLES, PACKAGE, canonicalDigest, checkRecord, loadJson, report };
