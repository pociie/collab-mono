#!/usr/bin/env node

const assert = require('node:assert/strict');
const test = require('node:test');
const {
  PRIMARY_LADDER,
  bindPacketDigest,
  evaluateTransition,
} = require('./ai_execution_mode_transition.cjs');
const { loadCatalogs, parseArgs } = require('./check_ai_execution_mode_transition.cjs');

const catalogs = loadCatalogs();
const DIGEST = 'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

function canonicalPath(source, target) {
  const from = PRIMARY_LADDER.indexOf(source);
  const to = PRIMARY_LADDER.indexOf(target);
  const step = from <= to ? 1 : -1;
  const result = [];
  for (let index = from; ; index += step) {
    result.push(PRIMARY_LADDER[index]);
    if (index === to) break;
  }
  return result;
}

function basePacket({ source = 'communication', target = 'loop', kind = 'promote' } = {}) {
  const path =
    source === 'session_control' || target === 'session_control'
      ? [source, target]
      : canonicalPath(source, target);
  return bindPacketDigest({
    kind: 'ai-execution-mode-transition/v1',
    transitionId: 'transition:synthetic:001',
    stage: 'pre_transition',
    catalog: {
      modeCatalogDigest: catalogs.modeCatalogDigest,
      operationCatalogDigest: catalogs.operationCatalogDigest,
      routingCatalogDigest: catalogs.routingCatalogDigest,
    },
    objective: { id: 'objective:synthetic', revision: 2, digest: DIGEST },
    source: {
      mode: source,
      objectiveRevision: 1,
      stateRevision: 7,
      evidenceRef: 'evidence:source-state',
    },
    request: {
      kind,
      targetMode: target,
      expectedSourceRevision: 7,
      eventRef: 'event:new-instruction',
      reasonCodes: ['bounded_multiphase_required'],
    },
    selection: {
      selectedMode: target,
      eligibleModeIds: [target],
      incompleteModeIds: [],
      rejectedModeIds: [
        ...PRIMARY_LADDER.filter(mode => mode !== target),
        ...(target === 'session_control' ? [] : ['session_control']),
      ],
      unknowns: [],
      evidenceRef: 'evidence:mode-selection',
    },
    path,
    guards: {
      context: 'satisfied',
      plan: 'satisfied',
      capability: 'satisfied',
      authority: 'satisfied',
      admission: 'satisfied',
      resourceSettlement: 'satisfied',
      blockerCodes: [],
      evidenceRefs: ['evidence:guard-bundle'],
      selfGrantedAuthority: false,
    },
    session:
      target === 'session_control' || source === 'session_control'
        ? {
            sessionRef: 'session:synthetic',
            expectedRevision: 3,
            suspendedPrimaryMode: source === 'session_control' ? target : source,
            action: source === 'session_control' ? 'resume' : 'pause',
            authorityRef: 'authority:session-owner',
          }
        : null,
    observation: null,
    integrity: { packetDigest: DIGEST },
  });
}

function evaluate(packet) {
  return evaluateTransition(bindPacketDigest(packet), catalogs);
}

test('complete promotion records every adjacent boundary', () => {
  const report = evaluateTransition(basePacket(), catalogs);
  assert.equal(report.structurallyValid, true, JSON.stringify(report));
  assert.equal(report.decision, 'report_only_transition_candidate');
  assert.deepEqual(report.path, ['communication', 'investigation', 'single_task', 'loop']);
  assert.equal(report.authorityEffect, 'none');
  assert.equal(report.acceptedAsEvidence, false);
});

test('all primary pairs have deterministic canonical transition paths', () => {
  for (const source of PRIMARY_LADDER) {
    for (const target of PRIMARY_LADDER) {
      const sourceIndex = PRIMARY_LADDER.indexOf(source);
      const targetIndex = PRIMARY_LADDER.indexOf(target);
      const kind =
        sourceIndex === targetIndex ? 'reaffirm' : sourceIndex < targetIndex ? 'promote' : 'demote';
      const packet = basePacket({ source, target, kind });
      const report = evaluateTransition(packet, catalogs);
      assert.equal(
        report.decision,
        'report_only_transition_candidate',
        `${source} -> ${target}: ${JSON.stringify(report)}`,
      );
      assert.deepEqual(report.path, canonicalPath(source, target));
    }
  }
});

test('skipping a promotion boundary is not permitted', () => {
  const packet = basePacket();
  packet.path = ['communication', 'loop'];
  const report = evaluate(packet);
  assert.equal(report.decision, 'transition_not_permitted');
  assert.ok(report.findings.some(item => item.id === 'transition_path_invalid'));
});

test('stale source revision is a distinct decision', () => {
  const packet = basePacket();
  packet.request.expectedSourceRevision = 6;
  const report = evaluate(packet);
  assert.equal(report.decision, 'stale_transition_request');
  assert.ok(report.findings.some(item => item.id === 'source_revision_stale'));
});

test('classification mismatch requires reclassification', () => {
  const packet = basePacket();
  packet.selection.selectedMode = 'single_task';
  packet.selection.eligibleModeIds = ['single_task'];
  packet.selection.rejectedModeIds = [
    'communication',
    'investigation',
    'loop',
    'orchestration',
    'session_control',
  ];
  const report = evaluate(packet);
  assert.equal(report.decision, 'reclassification_required');
});

test('classification must be a complete disjoint partition', () => {
  const packet = basePacket();
  packet.selection.rejectedModeIds = ['loop'];
  let report = evaluate(packet);
  assert.equal(report.decision, 'reclassification_required');
  assert.ok(report.findings.some(item => item.id === 'classification_partition_overlap'));
  assert.ok(report.findings.some(item => item.id === 'classification_partition_incomplete'));

  packet.selection.rejectedModeIds = [];
  report = evaluate(packet);
  assert.ok(report.findings.some(item => item.id === 'classification_partition_incomplete'));
});

test('unknown required guard and selection fact require context', () => {
  const packet = basePacket();
  packet.guards.capability = 'unknown';
  packet.selection.unknowns = ['writer_capability_unknown'];
  const report = evaluate(packet);
  assert.equal(report.decision, 'require_context');
  assert.ok(report.findings.some(item => item.id === 'required_guard_incomplete'));
  assert.ok(report.findings.some(item => item.id === 'selection_unknown'));
});

test('hard blockers and self-granted authority are not permitted', () => {
  const packet = basePacket();
  packet.guards.blockerCodes = ['unsettled_writer'];
  packet.guards.selfGrantedAuthority = true;
  const report = evaluate(packet);
  assert.equal(report.decision, 'transition_not_permitted');
  assert.ok(report.findings.some(item => item.id === 'non_compensatory_blocker'));
  assert.ok(report.findings.some(item => item.id === 'self_granted_authority'));
});

test('demotion requires settled resources', () => {
  const packet = basePacket({ source: 'orchestration', target: 'investigation', kind: 'demote' });
  packet.guards.resourceSettlement = 'unknown';
  const report = evaluate(packet);
  assert.equal(report.decision, 'require_context');
  assert.ok(report.findings.some(item => item.path === '$.guards.resourceSettlement'));
});

test('session suspend saves source and resume returns to saved primary mode', () => {
  let report = evaluateTransition(
    basePacket({ source: 'loop', target: 'session_control', kind: 'suspend' }),
    catalogs,
  );
  assert.equal(report.decision, 'report_only_transition_candidate', JSON.stringify(report));

  const resume = basePacket({ source: 'session_control', target: 'loop', kind: 'resume' });
  report = evaluateTransition(resume, catalogs);
  assert.equal(report.decision, 'report_only_transition_candidate', JSON.stringify(report));

  resume.session.suspendedPrimaryMode = 'single_task';
  report = evaluate(resume);
  assert.equal(report.decision, 'transition_not_permitted');
  assert.ok(report.findings.some(item => item.id === 'resume_target_mismatch'));
});

test('objective revision cannot regress and reclassification must change mode', () => {
  const regressed = basePacket();
  regressed.source.objectiveRevision = 3;
  let report = evaluate(regressed);
  assert.equal(report.decision, 'transition_not_permitted');
  assert.ok(report.findings.some(item => item.id === 'objective_revision_regressed'));

  const unchanged = basePacket({
    source: 'investigation',
    target: 'investigation',
    kind: 'reclassify',
  });
  report = evaluate(unchanged);
  assert.equal(report.decision, 'transition_not_permitted');
  assert.ok(report.findings.some(item => item.id === 'transition_kind_source_target_invalid'));
});

test('post-transition observation must converge at a newer revision', () => {
  const packet = basePacket();
  packet.stage = 'post_transition';
  let report = evaluate(packet);
  assert.equal(report.decision, 'transition_reconciliation_required');
  assert.ok(report.findings.some(item => item.id === 'transition_observation_missing'));

  packet.observation = {
    mode: 'loop',
    objectiveRevision: 2,
    stateRevision: 8,
    convergence: 'converged',
    evidenceRef: 'evidence:observed-state',
  };
  report = evaluate(packet);
  assert.equal(report.decision, 'transition_observed', JSON.stringify(report));

  packet.observation.mode = 'single_task';
  report = evaluate(packet);
  assert.equal(report.decision, 'transition_reconciliation_required');
  assert.ok(report.findings.some(item => item.id === 'observed_mode_diverged'));
});

test('catalog and packet digest mismatches are structural failures', () => {
  const packet = basePacket();
  packet.catalog.modeCatalogDigest = DIGEST;
  let report = evaluateTransition(bindPacketDigest(packet), catalogs);
  assert.equal(report.decision, 'invalid_transition_packet');
  assert.equal(report.structurallyValid, false);

  const packetDigestMismatch = basePacket();
  packetDigestMismatch.request.reasonCodes = ['changed_without_rebinding'];
  report = evaluateTransition(packetDigestMismatch, catalogs);
  assert.equal(report.decision, 'invalid_transition_packet');
  assert.ok(report.findings.some(item => item.id === 'packet_digest_mismatch'));
});

test('findings are deterministically sorted', () => {
  const packet = basePacket();
  packet.guards.blockerCodes = ['z_blocker', 'a_blocker'];
  packet.guards.selfGrantedAuthority = true;
  const first = evaluate(packet);
  const second = evaluate(packet);
  assert.deepEqual(first, second);
  const sorted = [...first.findings].sort((a, b) =>
    `${a.id}\u0000${a.path}\u0000${a.reason}`.localeCompare(
      `${b.id}\u0000${b.path}\u0000${b.reason}`,
    ),
  );
  assert.deepEqual(first.findings, sorted);
});

test('CLI argument parser is closed and deterministic', () => {
  assert.deepEqual(
    parseArgs(['--input', 'packet.json', '--pretty', '--expect', 'transition_observed']),
    {
      input: 'packet.json',
      pretty: true,
      expect: 'transition_observed',
    },
  );
  assert.throws(() => parseArgs([]), /--input is required/);
  assert.throws(() => parseArgs(['--input', '--pretty']), /requires a value/);
  assert.throws(() => parseArgs(['--unknown']), /unknown option/);
});
