#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../../..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE, 'schemas/architecture-domain-workflow-projection.schema.json'),
  ),
);
const CAPABILITIES = JSON.parse(
  fs.readFileSync(
    path.resolve(
      REPOSITORY_ROOT,
      'artifacts/agent-loop/execution-preparation/tool-capability-resolution/policy/runtime-capability.policy.json',
    ),
  ),
);
const {
  computedApplicationDigest,
  computedDigest: computedPacketDigest,
  packetFindings,
} = require('./check_architecture_domain_research.cjs');

const GATE_IDS = [
  'ownership',
  'phase',
  'capability',
  'effect',
  'instruction_admission',
  'independent_validation',
  'settlement',
];

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function sha256(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function computedDigest(record) {
  const copy = JSON.parse(JSON.stringify(record));
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.digest;
  return sha256(JSON.stringify(canonicalize(copy)));
}

function computedCandidateDigest(candidate) {
  const copy = JSON.parse(JSON.stringify(candidate));
  delete copy.candidateDigest;
  return sha256(JSON.stringify(canonicalize(copy)));
}

function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}

function sameSet(left, right) {
  return JSON.stringify([...(left || [])].sort()) === JSON.stringify([...(right || [])].sort());
}

function projectionFindings(record, packet) {
  const findings = [];
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(SCHEMA);
  if (!validate(record)) {
    return (validate.errors || []).map(error =>
      issue('schema', error.message || 'schema validation failed', `$${error.instancePath}`),
    );
  }
  const packetIssues = packetFindings(packet);
  if (packetIssues.length)
    findings.push(issue('bound_packet_invalid', 'bound research packet must pass its checker'));

  const binding = record.researchBinding;
  if (binding.packetDigest !== computedPacketDigest(packet))
    findings.push(
      issue(
        'packet_digest_mismatch',
        'packetDigest does not match the bound packet',
        '$.researchBinding',
      ),
    );
  if (
    binding.catalogRef !== packet.catalogBinding.catalogRef ||
    binding.catalogDigest !== packet.catalogBinding.catalogDigest
  )
    findings.push(
      issue('catalog_binding_mismatch', 'projection and packet catalog bindings must match'),
    );

  const application = (packet.workApplications || []).find(
    item => item.applicationRef === binding.applicationRef,
  );
  if (!application) {
    findings.push(issue('application_not_found', 'applicationRef is absent from the bound packet'));
  } else {
    if (
      binding.applicationDigest !== application.applicationDigest ||
      binding.applicationDigest !== computedApplicationDigest(application)
    )
      findings.push(
        issue(
          'application_digest_mismatch',
          'projection must bind the exact checked work application',
        ),
      );
    if (!sameSet(binding.acceptedClaimRefs, application.sourceClaimRefs))
      findings.push(
        issue(
          'accepted_claim_projection_mismatch',
          'acceptedClaimRefs must exactly equal the application source claims',
        ),
      );
    if (!sameSet(binding.unresolvedRefs, packet.synthesis.unknownDispositionRefs))
      findings.push(
        issue(
          'unresolved_projection_mismatch',
          'unresolvedRefs must preserve every packet unknown and conflict',
        ),
      );
    if (
      JSON.stringify(record.routeBinding) !==
      JSON.stringify(application.patternCandidate.routeDecisionBinding)
    )
      findings.push(
        issue(
          'route_binding_mismatch',
          'projection route binding must equal the application binding',
        ),
      );
    if (record.workflowCandidate.primaryPattern !== application.patternCandidate.patternId)
      findings.push(
        issue('workflow_pattern_mismatch', 'workflow candidate must preserve the selected pattern'),
      );
    if (!sameSet(record.workflowCandidate.outputContractKinds, application.outputRefs))
      findings.push(
        issue('workflow_output_mismatch', 'workflow outputs must equal application outputs'),
      );
    if (
      !sameSet(record.runtimeRequirements.promptConsumerRefs, application.modelBackedConsumerRefs)
    )
      findings.push(
        issue(
          'prompt_consumer_mismatch',
          'runtime prompt consumers must equal application consumers',
        ),
      );
  }

  if (
    record.workflowCandidate.candidateDigest !== computedCandidateDigest(record.workflowCandidate)
  )
    findings.push(
      issue(
        'workflow_candidate_digest_mismatch',
        'candidateDigest is stale',
        '$.workflowCandidate',
      ),
    );

  const capabilityIds = new Set((CAPABILITIES.capabilities || []).map(item => item.id));
  for (const capabilityId of record.runtimeRequirements.requiredCapabilityIds || []) {
    if (!capabilityIds.has(capabilityId))
      findings.push(
        issue(
          'unknown_runtime_capability',
          `${capabilityId} is absent from the runtime capability catalog`,
          '$.runtimeRequirements.requiredCapabilityIds',
        ),
      );
  }
  if (!sameSet(record.runtimeRequirements.gateIds, GATE_IDS))
    findings.push(
      issue('gate_projection_mismatch', 'runtime gateIds must contain all seven independent gates'),
    );

  const expectedBlockers = new Set();
  if (record.routeBinding.status !== 'validated_external')
    expectedBlockers.add('missing_external_route');
  if ((binding.unresolvedRefs || []).length) expectedBlockers.add('open_research_context');
  if ((packet.gateMatrix || []).some(gate => gate.status !== 'satisfied'))
    expectedBlockers.add('required_gates_unresolved');
  if (
    (packet.promptQuality.bindings || []).some(item => item.bindingState !== 'validated_external')
  )
    expectedBlockers.add('prompt_contracts_unvalidated');
  if (
    !record.runtimeRequirements.executionEnvelopeRef ||
    !record.runtimeRequirements.executionEnvelopeDigest ||
    !record.runtimeRequirements.assignmentSetRef ||
    !record.runtimeRequirements.assignmentSetDigest
  )
    expectedBlockers.add('runtime_binding_missing');
  if (!sameSet(record.adoption.blockingReasonCodes, [...expectedBlockers]))
    findings.push(
      issue(
        'adoption_blocker_mismatch',
        'blockingReasonCodes must exactly preserve derived non-compensatory blockers',
      ),
    );
  if (expectedBlockers.size && record.adoption.eligibleForWorkflowInput)
    findings.push(
      issue(
        'blocked_projection_marked_eligible',
        'a projection with blockers cannot be eligible for workflow input',
      ),
    );
  if (expectedBlockers.size && record.adoption.status !== 'blocked')
    findings.push(
      issue('blocked_projection_status_mismatch', 'derived blockers require blocked status'),
    );

  const expectedDigest = computedDigest(record);
  if (record.integrity.digest !== expectedDigest)
    findings.push(
      issue(
        'projection_integrity_digest_mismatch',
        `projection digest must equal ${expectedDigest}`,
      ),
    );
  return findings.sort((left, right) =>
    `${left.pointer}:${left.id}:${left.reason}`.localeCompare(
      `${right.pointer}:${right.id}:${right.reason}`,
    ),
  );
}

function main(argv) {
  const pretty = argv.includes('--pretty');
  const digestOnly = argv.includes('--digest-only');
  const packetIndex = argv.indexOf('--packet');
  const packetPath = packetIndex >= 0 ? argv[packetIndex + 1] : null;
  const positional = argv.filter(
    (arg, index) => !arg.startsWith('--') && index !== packetIndex + 1,
  );
  if (!packetPath || positional.length !== 1) {
    process.stderr.write(
      'usage: check_architecture_domain_workflow_projection.cjs --packet <packet.json> [--pretty|--digest-only] <projection.json>\n',
    );
    return 2;
  }
  const record = JSON.parse(fs.readFileSync(path.resolve(positional[0]), 'utf8'));
  if (digestOnly) {
    process.stdout.write(`${computedDigest(record)}\n`);
    return 0;
  }
  const packet = JSON.parse(fs.readFileSync(path.resolve(packetPath), 'utf8'));
  const findings = projectionFindings(record, packet);
  const report = {
    kind: 'architecture-domain-workflow-projection-check-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsEvidence: findings.length === 0,
    findings,
  };
  process.stdout.write(`${JSON.stringify(report, null, pretty ? 2 : 0)}\n`);
  return findings.length ? 1 : 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {
  computedCandidateDigest,
  computedDigest,
  projectionFindings,
};
