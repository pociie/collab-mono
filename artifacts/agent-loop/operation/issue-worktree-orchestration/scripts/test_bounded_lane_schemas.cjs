#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Ajv2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');

const root = path.resolve(__dirname, '..');
const readJson = value => JSON.parse(fs.readFileSync(path.join(root, value), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateInput = ajv.compile(readJson('schemas/bounded-lane-plan-input.schema.json'));
const validateDecision = ajv.compile(readJson('schemas/bounded-lane-plan-decision.schema.json'));
const validateIntake = ajv.compile(readJson('schemas/issue-execution-intake.schema.json'));

function assertValid(validate, value, name) {
  if (!validate(value))
    throw new Error(`${name} should be valid: ${ajv.errorsText(validate.errors)}`);
}

function assertInvalid(validate, value, name) {
  if (validate(value)) throw new Error(`${name} should be invalid`);
}

const inputPath = path.join(root, 'examples/reporting-phase1-bounded-lanes.example.json');
const input = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
assertValid(validateInput, input, 'Reporting lane-plan input');

const execution = spawnSync(
  'python3',
  [path.join(root, 'scripts/bounded_lane_planner.py'), '--input', inputPath],
  { encoding: 'utf8' },
);
if (execution.status !== 0) throw new Error(execution.stderr || 'planner execution failed');
const decision = JSON.parse(execution.stdout);
assertValid(validateDecision, decision, 'generated lane-plan decision');

const hiddenInputField = structuredClone(input);
hiddenInputField.components[0].privatePrompt = 'must not enter a durable plan';
assertInvalid(validateInput, hiddenInputField, 'private input field');

const effectfulDecision = { ...decision, authorityEffect: 'dispatch_workers' };
assertInvalid(validateDecision, effectfulDecision, 'effectful decision');

const undeclaredLaneField = structuredClone(decision);
undeclaredLaneField.lanes[0].runtimeHandle = 'term-secret';
assertInvalid(validateDecision, undeclaredLaneField, 'runtime-only lane field');

const intake = readJson('examples/runtime-context-lifecycle-intake-v2.example.json');
assertValid(validateIntake, intake, 'runtime-context lifecycle intake v2');

const missingAdmission = structuredClone(intake);
delete missingAdmission.contextAdmission;
assertInvalid(validateIntake, missingAdmission, 'v2 intake without context admission');

const rawTranscriptIntake = structuredClone(intake);
rawTranscriptIntake.contextAdmission.executionContext.rawTranscriptRefs = [
  '.codex/sessions/raw.jsonl',
];
assertInvalid(validateIntake, rawTranscriptIntake, 'raw transcript intake');

const effectfulProjection = structuredClone(intake);
effectfulProjection.contextAdmission.knowledgeProjection.authorityEffect = 'dispatch_workers';
assertInvalid(validateIntake, effectfulProjection, 'effectful knowledge projection');

console.log('issue-worktree orchestration schemas: valid and adversarial fixtures passed');
