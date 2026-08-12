#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');

const root = path.resolve(__dirname, '..');
const readJson = value => JSON.parse(fs.readFileSync(path.join(root, value), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateSnapshot = ajv.compile(readJson('schemas/post-completion-snapshot.schema.json'));
const validateDecision = ajv.compile(readJson('schemas/post-completion-decision.schema.json'));

function assertValid(validate, value, name) {
  if (!validate(value))
    throw new Error(`${name} should be valid: ${ajv.errorsText(validate.errors)}`);
}

function assertInvalid(validate, value, name) {
  if (validate(value)) throw new Error(`${name} should be invalid`);
}

const worker = readJson('examples/worker-done-unaccepted.example.json');
const merged = readJson('examples/merged-followups-pending.example.json');
assertValid(validateSnapshot, worker, 'worker example');
assertValid(validateSnapshot, merged, 'merged example');

const acceptedWithoutValidation = structuredClone(merged);
acceptedWithoutValidation.axes.candidate.validationRef = null;
assertInvalid(validateSnapshot, acceptedWithoutValidation, 'accepted candidate without validation');

const requiredKnowledgeSkipped = structuredClone(merged);
requiredKnowledgeSkipped.axes.knowledge.state = 'not_required';
assertInvalid(validateSnapshot, requiredKnowledgeSkipped, 'required knowledge skipped');

const reconciledWithoutDisposition = structuredClone(merged);
reconciledWithoutDisposition.axes.workItem.state = 'reconciled';
reconciledWithoutDisposition.axes.workItem.closureDisposition = 'unknown';
assertInvalid(
  validateSnapshot,
  reconciledWithoutDisposition,
  'reconciled work item without disposition',
);

const privateExtra = structuredClone(merged);
privateExtra.axes.dispatch.terminalText = 'private output';
assertInvalid(validateSnapshot, privateExtra, 'private extra field');

const decision = {
  schemaVersion: 'post-completion-decision/v1',
  snapshotRef: merged.snapshotRef,
  decision: 'run_follow_up_lanes',
  reasonCodes: ['required_follow_up_lanes_pending'],
  activeLanes: ['knowledge_publication', 'work_item_reconciliation', 'resource_settlement'],
  blockedLanes: ['session_close'],
  requiredHumanGates: [],
  nextActionCode: 'run_distinct_owner_follow_up_lanes',
  authorityEffect: 'none',
  canCloseSession: false,
  terminal: false,
};
assertValid(validateDecision, decision, 'router decision');

const effectfulDecision = { ...decision, authorityEffect: 'close_session' };
assertInvalid(validateDecision, effectfulDecision, 'effectful router decision');

console.log('post-completion schemas: valid and adversarial fixtures passed');
