#!/usr/bin/env node

const assert = require('node:assert/strict');
const Ajv2020 = require('ajv/dist/2020').default;
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { validatePhaseRequest, validateReport } = require('./check_loop_operation_model.cjs');

const root = path.resolve(__dirname, '..');
const read = relative => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));
const capabilities = () => read('examples/capabilities-report.example.json');
const graph = () => read('examples/graph-report.example.json');
const phase = () => read('examples/phase-report.example.json');
const request = () => read('examples/phase-evaluation-request.example.json');

test('accepts portable examples through the adjacent JSON Schemas', () => {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validateReportSchema = ajv.compile(read('schemas/loop-operation-model-report.schema.json'));
  const validateRequestSchema = ajv.compile(read('schemas/phase-evaluation-request.schema.json'));
  for (const example of [capabilities(), graph(), phase()]) {
    assert.equal(validateReportSchema(example), true, JSON.stringify(validateReportSchema.errors));
  }
  assert.equal(
    validateRequestSchema(request()),
    true,
    JSON.stringify(validateRequestSchema.errors),
  );
});

test('accepts all portable examples', () => {
  assert.deepEqual(validateReport(capabilities()), []);
  assert.deepEqual(validateReport(graph()), []);
  assert.deepEqual(validateReport(phase()), []);
  assert.deepEqual(validatePhaseRequest(request()), []);
});

test('rejects authority and runtime amplification', () => {
  const candidate = phase();
  candidate.authorityEffect = 'write';
  candidate.stateMutationPerformed = true;
  candidate.runtimeIntegrationAuthorized = true;
  const findings = validateReport(candidate).join('\n');
  assert.match(findings, /authorityEffect/u);
  assert.match(findings, /stateMutationPerformed/u);
  assert.match(findings, /runtimeIntegrationAuthorized/u);
});

test('rejects absolute local paths and raw source URIs', () => {
  const candidate = graph();
  candidate.result.documents[0].sourceUri = 'file:///Users/example/private.loopop';
  const findings = validateReport(candidate).join('\n');
  assert.match(findings, /portable document|prohibited portable key|local locator/u);
});

test('rejects portable values with POSIX, drive, and UNC local locators', () => {
  for (const locator of [
    '/home/example/private',
    'C:/private/state',
    '\\\\server\\share\\private',
  ]) {
    const candidate = graph();
    candidate.result.diagnostics.push({
      code: 'syntax_error',
      severity: 'error',
      documentId: 'planDoc',
      message: locator,
    });
    assert.match(validateReport(candidate).join('\n'), /local locator/u);
  }
});

test('rejects inconsistent graph outcome', () => {
  const candidate = graph();
  candidate.result.diagnostics.push({
    code: 'missing_reference',
    severity: 'error',
    documentId: 'planDoc',
    message: 'missing',
  });
  assert.match(validateReport(candidate).join('\n'), /outcome/u);
});

test('rejects phase result substitution and action emission', () => {
  const candidate = phase();
  candidate.result.candidate = { from: 'accepted', to: 'completed' };
  candidate.result.resultingState = 'ready';
  candidate.result.emittedActionCount = 1;
  const findings = validateReport(candidate).join('\n');
  assert.match(findings, /resultingState/u);
  assert.match(findings, /emittedActionCount/u);
});

test('rejects denied admission reported as transition', () => {
  const candidate = phase();
  candidate.outcome = 'denied_candidate';
  candidate.result.admissionAllowed = false;
  candidate.result.failures = ['authority_denied'];
  candidate.result.wouldTransition = true;
  const findings = validateReport(candidate).join('\n');
  assert.match(findings, /wouldTransition/u);
});

test('rejects missing or malformed phase gate evidence', () => {
  const candidate = request();
  delete candidate.evidence.approval.reason;
  candidate.evidence.authority.evidenceRevision = 'latest';
  const findings = validatePhaseRequest(candidate).join('\n');
  assert.match(findings, /authority\.evidenceRevision/u);
  assert.match(findings, /approval/u);
});

test('rejects capability and limit drift', () => {
  const candidate = capabilities();
  candidate.result.commands = ['capabilities'];
  candidate.result.limits.maxDocuments = 65;
  const findings = validateReport(candidate).join('\n');
  assert.match(findings, /commands/u);
  assert.match(findings, /limits/u);
});

test('rejects gate decision amplification and failure substitution', () => {
  const candidate = phase();
  candidate.outcome = 'denied_candidate';
  candidate.result.gateDecisions[0].allowed = false;
  candidate.result.admissionAllowed = false;
  candidate.result.failures = ['approval_missing'];
  candidate.result.wouldTransition = false;
  candidate.result.resultingState = 'planned';
  assert.match(validateReport(candidate).join('\n'), /failures disagree/u);
});

test('rejects unbounded request refs and duplicate limitations', () => {
  const candidateRequest = request();
  candidateRequest.targetRevisionRef = 'HEAD';
  assert.match(validatePhaseRequest(candidateRequest).join('\n'), /targetRevisionRef/u);

  const candidateReport = graph();
  candidateReport.limitations.push(candidateReport.limitations[0]);
  assert.match(validateReport(candidateReport).join('\n'), /limitations/u);
});

test('rejects candidate claims on a capability-only report', () => {
  const candidate = capabilities();
  candidate.targetRevisionRef = `git-object:${'a'.repeat(40)}`;
  candidate.candidateFingerprint = `sha256:${'a'.repeat(64)}`;
  assert.match(validateReport(candidate).join('\n'), /must not claim/u);
});
