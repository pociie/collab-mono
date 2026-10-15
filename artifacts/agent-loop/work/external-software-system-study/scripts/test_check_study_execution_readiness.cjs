#!/usr/bin/env node

const assert = require('node:assert/strict');
const test = require('node:test');

const { loadRecords, validateRecords } = require('./check_study_execution_readiness.cjs');

const clone = value => JSON.parse(JSON.stringify(value));

test('accepts the prepared Claude Code study candidate', () => {
  assert.deepEqual(validateRecords(loadRecords()), []);
});

test('rejects a second canonical representation', () => {
  const records = clone(loadRecords());
  records.payloads[0].representations[1].relationToSemanticCore = 'canonical';
  assert.match(validateRecords(records).join('\n'), /exactly one canonical representation/);
});

test('rejects a visual representation without an accessible fallback', () => {
  const records = clone(loadRecords());
  const diagram = records.payloads[0].representations.find(item => item.kind === 'diagram');
  diagram.fallbackRepresentationRefs = [];
  assert.match(validateRecords(records).join('\n'), /requires a plain-text or table fallback/);
});

test('rejects unknown message recipients', () => {
  const records = clone(loadRecords());
  records.messages.messages[0].recipientAssignmentRef = 'assignment:unknown';
  assert.match(validateRecords(records).join('\n'), /unknown recipient assignment/);
});

test('rejects overlapping write ownership', () => {
  const records = clone(loadRecords());
  records.manifest.assignments[1].writePaths = records.manifest.assignments[0].writePaths;
  assert.match(validateRecords(records).join('\n'), /overlapping write paths/);
});

test('rejects a missing committed Component row', () => {
  const records = clone(loadRecords());
  records.coverage.rows.pop();
  assert.match(validateRecords(records).join('\n'), /component inventory mismatch/);
});

test('rejects selected Orca without explicit activation', () => {
  const records = clone(loadRecords());
  records.manifest.runtimeAdapters[0].selectionStatus = 'not_selected';
  records.manifest.runtimeAdapters[0].activationRef = null;
  records.manifest.runtimeAdapters[1].selectionStatus = 'selected';
  assert.match(
    validateRecords(records).join('\n'),
    /selected Orca requires an exact activationRef/,
  );
});

test('rejects collapsed working-memory classes', () => {
  const records = clone(loadRecords());
  records.workingMemory.memory_class_refs.episodic =
    records.workingMemory.memory_class_refs.working;
  assert.match(validateRecords(records).join('\n'), /five memory classes must use distinct refs/);
});

test('rejects a shared projection as the active memory namespace', () => {
  const records = clone(loadRecords());
  records.workingMemory.namespace_ref = '.collab/memory/shared/claude-code-internals-study';
  assert.match(validateRecords(records).join('\n'), /active memory root/);
});

test('rejects a message from a stale memory cursor', () => {
  const records = clone(loadRecords());
  records.messages.messages[0].memoryCursorRef = 'memory:stale:cursor';
  assert.match(validateRecords(records).join('\n'), /must match the bound session cursor/);
});

test('rejects a non-canonical context-tool-memory root', () => {
  const records = clone(loadRecords());
  records.contextToolMemory.memory.canonicalRoot = '.collab/archive';
  assert.match(validateRecords(records).join('\n'), /canonical runtime root/);
});

test('rejects a missing required study video', () => {
  const records = clone(loadRecords());
  records.evidenceMethodCatalog.sources = records.evidenceMethodCatalog.sources.filter(
    item => !item.locator.includes('W83jWFwEnTU'),
  );
  assert.match(validateRecords(records).join('\n'), /missing required video W83jWFwEnTU/);
});

test('rejects video evidence without a transcript limitation', () => {
  const records = clone(loadRecords());
  const video = records.evidenceMethodCatalog.sources.find(item =>
    item.locator.includes('3ZnBDXQQN_E'),
  );
  video.limitations = video.limitations.filter(item => !item.includes('transcript'));
  assert.match(
    validateRecords(records).join('\n'),
    /video evidence must declare its transcript limitation/,
  );
});

test('rejects an unknown domain prerequisite', () => {
  const records = clone(loadRecords());
  records.evidenceMethodCatalog.domains[0].prerequisiteRefs.push('prerequisite:unknown');
  assert.match(validateRecords(records).join('\n'), /unknown prerequisite prerequisite:unknown/);
});

test('rejects a stale evidence-method requirement revision', () => {
  const records = clone(loadRecords());
  records.evidenceMethodCatalog.requirementRevisionRef =
    'requirement:claude-code-internals-study:2';
  assert.match(
    validateRecords(records).join('\n'),
    /requirementRevisionRef must match the latest readiness revision/,
  );
});

test('rejects a missing selected report-production role', () => {
  const records = clone(loadRecords());
  const author = records.manifest.assignments.find(item => item.roleId === 'report-author');
  author.selectionStatus = 'not_selected';
  assert.match(
    validateRecords(records).join('\n'),
    /report-author must be selected for report production/,
  );
});

test('rejects an RSI role that participates before a capability gap activates it', () => {
  const records = clone(loadRecords());
  const assessor = records.manifest.assignments.find(item => item.roleId === 'capability-assessor');
  assessor.selectionStatus = 'selected';
  assessor.writePaths = ['teams/claude-code-internals-study/capability-evolution/'];
  assessor.atomicClaimRef = 'claim:premature-rsi:1';
  assert.match(validateRecords(records).join('\n'), /RSI roles must remain non-participating/);
});

test('rejects a requirement successor without an accepted direct acknowledgement', () => {
  const records = clone(loadRecords());
  records.messages.messages = records.messages.messages.filter(
    item => item.messageId !== 'message:capability-evolution-successor-ack:10',
  );
  assert.match(
    validateRecords(records).join('\n'),
    /missing accepted acknowledgement for requirement:claude-code-internals-study:5/,
  );
});

test('rejects a missing report production reference source', () => {
  const records = clone(loadRecords());
  records.evidenceMethodCatalog.sources = records.evidenceMethodCatalog.sources.filter(
    item => item.sourceId !== 'source:w3c-wcag22-pdf-techniques',
  );
  assert.match(
    validateRecords(records).join('\n'),
    /missing report production source source:w3c-wcag22-pdf-techniques/,
  );
});
