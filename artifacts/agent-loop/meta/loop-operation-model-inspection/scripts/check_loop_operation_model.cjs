#!/usr/bin/env node

const fs = require('node:fs');

const PHASE_STATES = new Set([
  'planned',
  'ready',
  'executing',
  'candidate',
  'validating',
  'accepted',
  'integrated',
  'blocked_external',
  'replan_required',
  'completed',
  'superseded',
]);
const GATE_KINDS = ['authority', 'approval', 'settlement', 'evidence_freshness'];
const COMMANDS = ['capabilities', 'graph_inspect', 'phase_candidate_evaluate'];
const DIGEST = /^sha256:[0-9a-f]{64}$/u;
const TARGET_REVISION = /^git-object:[0-9a-f]{40}(?:[0-9a-f]{24})?$/u;
const PROHIBITED_KEY =
  /^(?:sourceUri|absolutePath|command|prompt|transcript|credential|runtimeHandle|approvalToken)$/u;
const PROHIBITED_VALUE =
  /(?:file:\/\/|\/(?:Users|home|root|tmp|etc|private|var|workspace)\/|(?:^|[^A-Za-z0-9])[A-Za-z]:[\\/]|\\\\[^\\/]+[\\/]|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY)/u;

const isObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);
const exactKeys = (value, expected) => {
  if (!isObject(value)) return false;
  const actual = Object.keys(value).sort();
  return (
    actual.length === expected.length &&
    actual.every((key, index) => key === [...expected].sort()[index])
  );
};
const hasOnlyKeys = (value, allowed) =>
  isObject(value) && Object.keys(value).every(key => allowed.includes(key));
const nonEmpty = value => typeof value === 'string' && value.trim().length > 0;
const boundedRef = value => nonEmpty(value) && value.length <= 512;

function addPortableFindings(value, path, findings) {
  if (typeof value === 'string' && PROHIBITED_VALUE.test(value)) {
    findings.push(`${path}: contains a local locator or prohibited sensitive value`);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => addPortableFindings(item, `${path}[${index}]`, findings));
    return;
  }
  if (!isObject(value)) return;
  for (const [key, nested] of Object.entries(value)) {
    if (PROHIBITED_KEY.test(key)) findings.push(`${path}.${key}: prohibited portable key`);
    addPortableFindings(nested, `${path}.${key}`, findings);
  }
}

function validatePhaseRequest(request) {
  const findings = [];
  if (
    !exactKeys(request, ['kind', 'schemaVersion', 'targetRevisionRef', 'candidate', 'evidence'])
  ) {
    findings.push('$: request must use the closed v1 shape');
    return findings;
  }
  if (request.kind !== 'loop-operation-phase-evaluation-request/v1')
    findings.push('$.kind: invalid');
  if (request.schemaVersion !== 1) findings.push('$.schemaVersion: invalid');
  if (!TARGET_REVISION.test(request.targetRevisionRef ?? ''))
    findings.push('$.targetRevisionRef: exact git object required');
  if (
    !exactKeys(request.candidate, ['from', 'to']) ||
    !PHASE_STATES.has(request.candidate?.from) ||
    !PHASE_STATES.has(request.candidate?.to)
  ) {
    findings.push('$.candidate: invalid phase candidate');
  }
  if (!exactKeys(request.evidence, ['authority', 'approval', 'settlement', 'evidenceFreshness'])) {
    findings.push('$.evidence: four closed gate records are required');
  } else {
    for (const key of ['authority', 'approval', 'settlement', 'evidenceFreshness']) {
      const gate = request.evidence[key];
      if (!exactKeys(gate, ['satisfied', 'evidenceRevision', 'reason'])) {
        findings.push(`$.evidence.${key}: invalid gate shape`);
        continue;
      }
      if (typeof gate.satisfied !== 'boolean')
        findings.push(`$.evidence.${key}.satisfied: boolean required`);
      if (!DIGEST.test(gate.evidenceRevision))
        findings.push(`$.evidence.${key}.evidenceRevision: digest required`);
      if (!boundedRef(gate.reason))
        findings.push(`$.evidence.${key}.reason: bounded reason required`);
    }
  }
  addPortableFindings(request, '$', findings);
  return findings;
}

function validateCommonReport(report, findings) {
  const allowed = [
    'kind',
    'schemaVersion',
    'operation',
    'outcome',
    'authorityEffect',
    'stateMutationPerformed',
    'runtimeIntegrationAuthorized',
    'targetRevisionRef',
    'candidateFingerprint',
    'tool',
    'result',
    'limitations',
  ];
  if (!hasOnlyKeys(report, allowed)) findings.push('$: report contains unknown fields');
  for (const key of [
    'kind',
    'schemaVersion',
    'operation',
    'outcome',
    'authorityEffect',
    'stateMutationPerformed',
    'runtimeIntegrationAuthorized',
    'tool',
    'result',
    'limitations',
  ]) {
    if (!(key in report)) findings.push(`$.${key}: required`);
  }
  if (report.kind !== 'loop-operation-model-report/v1') findings.push('$.kind: invalid');
  if (report.schemaVersion !== 1) findings.push('$.schemaVersion: invalid');
  if (!COMMANDS.includes(report.operation)) findings.push('$.operation: unsupported');
  if (report.authorityEffect !== 'none') findings.push('$.authorityEffect: must be none');
  if (report.stateMutationPerformed !== false)
    findings.push('$.stateMutationPerformed: must be false');
  if (report.runtimeIntegrationAuthorized !== false)
    findings.push('$.runtimeIntegrationAuthorized: must be false');
  if (
    !exactKeys(report.tool, ['id', 'version']) ||
    report.tool?.id !== 'tool:loop-operation-modeling-cli' ||
    !nonEmpty(report.tool?.version)
  ) {
    findings.push('$.tool: invalid tool identity');
  }
  if (
    !Array.isArray(report.limitations) ||
    report.limitations.length === 0 ||
    report.limitations.some(item => !boundedRef(item)) ||
    new Set(report.limitations).size !== report.limitations.length
  ) {
    findings.push('$.limitations: non-empty limitations are required');
  }
  if (report.operation !== 'capabilities') {
    if (!TARGET_REVISION.test(report.targetRevisionRef ?? ''))
      findings.push('$.targetRevisionRef: exact git object required');
    if (!DIGEST.test(report.candidateFingerprint ?? ''))
      findings.push('$.candidateFingerprint: digest required');
  }
}

function validateCapabilities(report, findings) {
  if (report.outcome !== 'ready') findings.push('$.outcome: capabilities must be ready');
  if ('targetRevisionRef' in report || 'candidateFingerprint' in report) {
    findings.push('$: capabilities must not claim a candidate target or fingerprint');
  }
  const result = report.result;
  if (!exactKeys(result, ['commands', 'limits', 'effectClass', 'preparedExecutableRequired'])) {
    findings.push('$.result: invalid capabilities shape');
    return;
  }
  if (JSON.stringify(result.commands) !== JSON.stringify(COMMANDS))
    findings.push('$.result.commands: exact command order required');
  if (
    !exactKeys(result.limits, [
      'maxDocuments',
      'maxDocumentBytes',
      'maxAggregateBytes',
      'maxPhaseRequestBytes',
    ]) ||
    result.limits.maxDocuments !== 64 ||
    result.limits.maxDocumentBytes !== 262144 ||
    result.limits.maxAggregateBytes !== 4194304 ||
    result.limits.maxPhaseRequestBytes !== 65536
  ) {
    findings.push('$.result.limits: bounded limits drifted');
  }
  if (result.effectClass !== 'read_only') findings.push('$.result.effectClass: must be read_only');
  if (result.preparedExecutableRequired !== true)
    findings.push('$.result.preparedExecutableRequired: must be true');
}

function validateGraph(report, findings) {
  const result = report.result;
  if (
    !exactKeys(result, [
      'projectionCompleteness',
      'documents',
      'references',
      'diagnostics',
      'affectedDocumentIds',
    ])
  ) {
    findings.push('$.result: invalid graph shape');
    return;
  }
  if (!['complete', 'partial'].includes(result.projectionCompleteness))
    findings.push('$.result.projectionCompleteness: invalid');
  for (const key of ['documents', 'references', 'diagnostics', 'affectedDocumentIds']) {
    if (!Array.isArray(result[key])) findings.push(`$.result.${key}: array required`);
  }
  if (findings.length > 0) return;
  const hasErrors = result.diagnostics.some(item => item?.severity === 'error');
  if (report.outcome !== (hasErrors ? 'findings' : 'clear'))
    findings.push('$.outcome: graph outcome disagrees with diagnostics');
  for (const document of result.documents) {
    if (
      !exactKeys(document, ['id', 'imports', 'symbols']) ||
      !boundedRef(document.id) ||
      !Array.isArray(document.imports) ||
      document.imports.some(item => !boundedRef(item)) ||
      !Array.isArray(document.symbols) ||
      document.symbols.some(
        symbol =>
          !exactKeys(symbol, ['id', 'kind', 'documentId']) ||
          !boundedRef(symbol.id) ||
          !boundedRef(symbol.kind) ||
          !boundedRef(symbol.documentId),
      )
    )
      findings.push('$.result.documents: invalid portable document');
  }
}

function validatePhase(report, findings) {
  const result = report.result;
  const keys = [
    'candidate',
    'admissionAllowed',
    'failures',
    'gateDecisions',
    'topologicallyAllowed',
    'wouldTransition',
    'resultingState',
    'emittedActionCount',
  ];
  if (!exactKeys(result, keys)) {
    findings.push('$.result: invalid phase result shape');
    return;
  }
  if (
    !exactKeys(result.candidate, ['from', 'to']) ||
    !PHASE_STATES.has(result.candidate.from) ||
    !PHASE_STATES.has(result.candidate.to)
  ) {
    findings.push('$.result.candidate: invalid');
  }
  if (
    !Array.isArray(result.failures) ||
    result.failures.some(item => !boundedRef(item)) ||
    new Set(result.failures).size !== result.failures.length ||
    typeof result.admissionAllowed !== 'boolean' ||
    typeof result.topologicallyAllowed !== 'boolean' ||
    typeof result.wouldTransition !== 'boolean'
  )
    findings.push('$.result: admission values invalid');
  if (!Array.isArray(result.gateDecisions) || result.gateDecisions.length !== 4) {
    findings.push('$.result.gateDecisions: exactly four required');
  } else {
    if (
      JSON.stringify(result.gateDecisions.map(item => item.kind)) !== JSON.stringify(GATE_KINDS)
    ) {
      findings.push('$.result.gateDecisions: exact gate order required');
    }
    for (const gate of result.gateDecisions) {
      if (
        !exactKeys(gate, ['kind', 'allowed', 'evidenceRevision', 'reason']) ||
        typeof gate.allowed !== 'boolean' ||
        !DIGEST.test(gate.evidenceRevision ?? '') ||
        !boundedRef(gate.reason)
      )
        findings.push('$.result.gateDecisions: invalid gate record');
    }
  }
  const expectedFailures = [];
  if (result.topologicallyAllowed === false) expectedFailures.push('illegal_topology');
  const gateFailure = [
    'authority_denied',
    'approval_missing',
    'settlement_incomplete',
    'evidence_stale',
  ];
  if (Array.isArray(result.gateDecisions)) {
    result.gateDecisions.forEach((gate, index) => {
      if (gate?.allowed === false) expectedFailures.push(gateFailure[index]);
    });
  }
  if (JSON.stringify(result.failures) !== JSON.stringify(expectedFailures)) {
    findings.push('$.result: failures disagree with topology or gate decisions');
  }
  const expectedAdmission = expectedFailures.length === 0;
  if (result.admissionAllowed !== expectedAdmission)
    findings.push('$.result: admission and failures disagree');
  const expectedTransition =
    result.topologicallyAllowed === true && result.admissionAllowed === true;
  if (result.wouldTransition !== expectedTransition)
    findings.push('$.result.wouldTransition: inconsistent');
  if (result.resultingState !== (expectedTransition ? result.candidate.to : result.candidate.from))
    findings.push('$.result.resultingState: inconsistent');
  if (result.emittedActionCount !== 0) findings.push('$.result.emittedActionCount: must be zero');
  if (report.outcome !== (expectedAdmission ? 'allowed_candidate' : 'denied_candidate'))
    findings.push('$.outcome: phase outcome disagrees with admission');
}

function validateReport(report) {
  const findings = [];
  if (!isObject(report)) return ['$: report object required'];
  validateCommonReport(report, findings);
  if (report.operation === 'capabilities') validateCapabilities(report, findings);
  if (report.operation === 'graph_inspect') validateGraph(report, findings);
  if (report.operation === 'phase_candidate_evaluate') validatePhase(report, findings);
  addPortableFindings(report, '$', findings);
  return [...new Set(findings)];
}

function parseArguments(argv) {
  let input;
  let recordKind = 'report';
  let pretty = false;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') input = argv[++index];
    else if (argv[index] === '--kind') recordKind = argv[++index];
    else if (argv[index] === '--pretty') pretty = true;
    else throw new Error(`unknown option: ${argv[index]}`);
  }
  if (!input) throw new Error('--input is required');
  if (!['report', 'request'].includes(recordKind))
    throw new Error('--kind must be report or request');
  return { input, recordKind, pretty };
}

function main() {
  const { input, recordKind, pretty } = parseArguments(process.argv.slice(2));
  const record = JSON.parse(fs.readFileSync(input, 'utf8'));
  const findings = recordKind === 'request' ? validatePhaseRequest(record) : validateReport(record);
  const output = { valid: findings.length === 0, kind: recordKind, findings };
  process.stdout.write(`${JSON.stringify(output, undefined, pretty ? 2 : undefined)}\n`);
  if (findings.length > 0) process.exitCode = 1;
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 2;
  }
}

module.exports = { validatePhaseRequest, validateReport };
