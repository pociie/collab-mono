#!/usr/bin/env node

const assert = require('node:assert/strict');
const test = require('node:test');
const {
  bindPacketDigest,
  evaluateComposition,
  sha256,
} = require('./multi_turn_mode_composition.cjs');
const { buildExample } = require('./build_multi_turn_mode_composition_example.cjs');
const { loadInputs, parseArgs } = require('./check_multi_turn_mode_composition.cjs');

const inputs = loadInputs();

function evaluate(packet, { rebind = true, customInputs = inputs } = {}) {
  return evaluateComposition(rebind ? bindPacketDigest(packet) : packet, customInputs);
}

function expectFinding(report, id) {
  assert.ok(
    report.findings.some(item => item.id === id),
    JSON.stringify(report, null, 2),
  );
}

test('generated multi-turn example is an eligible report-only composition', () => {
  const report = evaluateComposition(buildExample(inputs), inputs);
  assert.equal(report.structurallyValid, true, JSON.stringify(report, null, 2));
  assert.equal(report.decision, 'eligible_report_only');
  assert.equal(report.turnCount, 10);
  assert.equal(report.authorityEffect, 'none');
  assert.equal(report.acceptedAsEvidence, false);
});

test('catalog has six modes, an exact ladder, and strictly lower containment', () => {
  const report = evaluateComposition(buildExample(inputs), inputs);
  assert.equal(report.findings.length, 0, JSON.stringify(report, null, 2));
  assert.equal(inputs.policy.containment.length, 6);
});

test('a require-context turn remains structurally valid and non-compensatory', () => {
  const packet = buildExample(inputs);
  const turn = packet.turns[0];
  turn.assessment.compositionKind = 'require_context';
  turn.assessment.unknownRefs = ['unknown:routing:fact'];
  turn.context.action = 'freeze';
  turn.memory.working = 'freeze';
  const criterion = turn.rubric.criteria.find(
    item => item.criterionId === 'structural_evidence_complete',
  );
  criterion.state = 'partial';
  criterion.limitations = ['routing_fact_missing'];
  turn.rubric.disposition = 'require_context';
  const report = evaluate(packet);
  assert.equal(report.structurallyValid, true, JSON.stringify(report, null, 2));
  assert.equal(report.decision, 'require_context');
});

test('turn sequence and previous source state cannot drift', () => {
  const packet = buildExample(inputs);
  packet.turns[2].sequence = 7;
  packet.turns[2].source.eventCursor -= 1;
  const report = evaluate(packet);
  assert.equal(report.decision, 'blocked');
  expectFinding(report, 'turn_sequence_invalid');
  expectFinding(report, 'source_state_stale');
});

test('a macro promotion cannot skip its canonical evidence path', () => {
  const packet = buildExample(inputs);
  const turn = packet.turns[1];
  turn.assessment.selectedPrimaryMode = 'single_task';
  turn.assessment.transitionPath = ['communication', 'single_task'];
  turn.result.primaryMode = 'single_task';
  turn.result.outerObligationState = 'active';
  const report = evaluate(packet);
  assert.equal(report.decision, 'blocked');
  expectFinding(report, 'transition_path_invalid');
});

test('nested segment must be strictly lower and cannot change primary state', () => {
  const packet = buildExample(inputs);
  const turn = packet.turns[7];
  turn.assessment.segmentMode = 'orchestration';
  turn.assessment.transitionPath = ['orchestration', 'orchestration', 'orchestration'];
  let report = evaluate(packet);
  expectFinding(report, 'composition_kind_illegal');

  const changed = buildExample(inputs);
  const changedTurn = changed.turns[7];
  changedTurn.assessment.selectedPrimaryMode = 'investigation';
  changedTurn.result.primaryMode = 'investigation';
  changed.finalState = structuredClone(changedTurn.result);
  report = evaluate(changed);
  expectFinding(report, 'composition_kind_illegal');
});

test('suspend and resume require a checkpoint and exact saved owner mode', () => {
  const packet = buildExample(inputs);
  packet.turns[5].documents.items = packet.turns[5].documents.items.filter(
    item => item.classId !== 'checkpoint_record',
  );
  let report = evaluate(packet);
  expectFinding(report, 'session_checkpoint_missing');

  const wrongResume = buildExample(inputs);
  wrongResume.turns[6].assessment.savedPrimaryMode = 'loop';
  report = evaluate(wrongResume);
  expectFinding(report, 'saved_primary_mode_invalid');
});

test('settlement evidence precedes legal demotion and replacement reclassification', () => {
  const packet = buildExample(inputs);
  let report = evaluateComposition(packet, inputs);
  assert.equal(report.structurallyValid, true, JSON.stringify(report, null, 2));
  assert.equal(packet.turns[8].assessment.outerObligationAction, 'settle');
  assert.equal(packet.turns[9].assessment.compositionKind, 'demote');
  assert.equal(packet.turns[9].source.outerObligationState, 'settled');

  const reclassified = buildExample(inputs);
  reclassified.turns[9].assessment.compositionKind = 'reclassify';
  reclassified.turns[9].objective.relation = 'replaced';
  reclassified.turns[9].objective.objectiveRef = 'objective:replacement:example';
  reclassified.turns[9].objective.digest = sha256('objective:replacement:example:6');
  reclassified.turns[9].result.objectiveRef = 'objective:replacement:example';
  reclassified.finalState.objectiveRef = 'objective:replacement:example';
  report = evaluate(reclassified);
  assert.equal(report.structurallyValid, true, JSON.stringify(report, null, 2));
});

test('active outer obligation cannot be dropped or demoted', () => {
  const packet = buildExample(inputs);
  const turn = packet.turns[7];
  turn.result.outerObligationState = 'none';
  let report = evaluate(packet);
  expectFinding(report, 'outer_obligation_state_invalid');

  const activeDemotion = buildExample(inputs);
  activeDemotion.turns[8].result.outerObligationState = 'active';
  activeDemotion.turns[9].source.outerObligationState = 'active';
  report = evaluate(activeDemotion);
  expectFinding(report, 'outer_obligation_unsettled_for_demotion');

  const activeReplacement = buildExample(inputs);
  activeReplacement.turns[7].objective.relation = 'replaced';
  activeReplacement.turns[7].objective.revision += 1;
  activeReplacement.turns[7].objective.objectiveRef = 'objective:replacement:too-early';
  activeReplacement.turns[7].result.objectiveRef = 'objective:replacement:too-early';
  activeReplacement.turns[7].result.objectiveRevision += 1;
  report = evaluate(activeReplacement);
  expectFinding(report, 'objective_replacement_unsettled');
});

test('settlement cannot be claimed without primary-mode completion evidence', () => {
  const packet = buildExample(inputs);
  packet.turns[8].documents.items.find(
    item => item.classId === 'contribution_completion_record',
  ).state = 'candidate';
  const report = evaluate(packet);
  expectFinding(report, 'outer_obligation_settlement_evidence_missing');
});

test('document class fixes location and forbids direct knowledge publication', () => {
  const packet = buildExample(inputs);
  const candidate = packet.turns[1].documents.items.find(
    item => item.classId === 'knowledge_candidate',
  );
  candidate.location = 'planning_history';
  candidate.state = 'published';
  candidate.action = 'publish';
  const report = evaluate(packet);
  expectFinding(report, 'document_location_invalid');
  expectFinding(report, 'document_lifecycle_invalid');
});

test('memory cursors, context predecessor, and recovery action are recomputed', () => {
  const packet = buildExample(inputs);
  packet.turns[3].memory.afterCursor += 2;
  packet.turns[4].context.predecessorRef = 'context:binding:wrong';
  packet.turns[6].memory.recovery = 'none';
  const report = evaluate(packet);
  expectFinding(report, 'event_cursor_invalid');
  expectFinding(report, 'context_predecessor_invalid');
  expectFinding(report, 'recovery_memory_action_invalid');
});

test('rubric claims cannot conceal a mandatory failure', () => {
  const packet = buildExample(inputs);
  packet.turns[7].result.modeStateRevision += 1;
  packet.finalState = structuredClone(packet.turns[7].result);
  const report = evaluate(packet);
  expectFinding(report, 'mode_state_revision_invalid');
  expectFinding(report, 'rubric_state_mismatch');
  assert.equal(report.decision, 'blocked');
});

test('aggregate scores and sensitive prompt fields are rejected', () => {
  const aggregate = buildExample(inputs);
  aggregate.turns[0].rubric.aggregateScore = 1;
  let report = evaluate(aggregate);
  expectFinding(report, 'schema_invalid');

  const sensitive = buildExample(inputs);
  sensitive.turns[0].rawPrompt = 'synthetic-but-prohibited';
  report = evaluate(sensitive);
  expectFinding(report, 'sensitive_key_forbidden');
});

test('catalog binding and packet integrity are fail closed', () => {
  const staleBinding = buildExample(inputs);
  staleBinding.bindings.operationCatalogDigest =
    'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
  let report = evaluate(staleBinding);
  expectFinding(report, 'binding_mismatch');

  const staleIntegrity = buildExample(inputs);
  staleIntegrity.turns[0].sequence = 2;
  report = evaluate(staleIntegrity, { rebind: false });
  expectFinding(report, 'packet_digest_mismatch');
});

test('policy drift in containment is detected independently of the packet', () => {
  const customInputs = { ...inputs, policy: structuredClone(inputs.policy) };
  customInputs.policy.containment.find(
    item => item.parentMode === 'single_task',
  ).allowedSegmentModes = ['orchestration'];
  const report = evaluate(buildExample(inputs), { customInputs });
  expectFinding(report, 'containment_not_strictly_lower');
});

test('CLI parser rejects missing, duplicate, and unsupported arguments', () => {
  assert.throws(() => parseArgs([]), /--input is required/);
  assert.throws(() => parseArgs(['--input', 'a', '--input', 'b']), /duplicate --input/);
  assert.throws(() => parseArgs(['--input', 'a', '--expect', 'pass']), /unsupported decision/);
  assert.deepEqual(parseArgs(['--input', 'a', '--pretty', '--expect', 'blocked']), {
    input: 'a',
    pretty: true,
    expect: 'blocked',
  });
});
