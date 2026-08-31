#!/usr/bin/env node
// Validates the preserved Phase 50 record and its negative fixtures.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const {
  BASE_COMMIT,
  RELOCATIONS,
  REPO_ROOT,
  TARGET_COMMIT,
  buildCandidate,
  buildFixtureCorpus,
  buildMeasurementReceipt,
  countJsonProperties,
  sha,
} = require('./artifact_package_migration_model.cjs');
const {
  evaluate,
  integrityDigest,
  validateRelocation,
} = require('./check_artifact_package_migration.cjs');

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function render(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function reseal(candidate) {
  candidate.integrity.digest = integrityDigest(candidate);
  return candidate;
}

function replaceObject(target, replacement) {
  for (const key of Object.keys(target)) delete target[key];
  Object.assign(target, replacement);
}

function fullyRefreshReceipt(candidate, receipt) {
  replaceObject(receipt, buildMeasurementReceipt(candidate, render(candidate)));
}

function mutate(candidate, receipt, mutation) {
  if (mutation === 'forge-objective-revision')
    candidate.objectiveBinding.targetTree = '0'.repeat(40);
  if (mutation === 'forge-content-revision') {
    const [id] = Object.keys(candidate.normalizedProjections.contentRevisions);
    candidate.normalizedProjections.contentRevisions[id].bytes += 1;
  }
  if (mutation === 'forge-adoption') {
    const [id] = Object.keys(candidate.normalizedProjections.adoptionProjections);
    candidate.normalizedProjections.adoptionProjections[id].executionPolicy.reasonCode = 'forged';
  }
  if (mutation === 'forge-family-selection') {
    const family = candidate.reusableResolution.families.loops;
    family.selected[0].revisionId = family.excluded[0].revisionId;
  }
  if (mutation === 'forge-family-rationale')
    candidate.reusableResolution.families.loops.selected[0].rationaleCode = 'forged';
  if (mutation === 'forge-composition')
    candidate.representativeCompositions[0].selectedRevisionIds.loops = [];
  if (mutation === 'forge-measurement') {
    candidate.measurements[0].unavailableMetrics[0].status = 'observed';
    candidate.measurements[0].unavailableMetrics[0].value = 0;
  }
  if (mutation === 'forge-requirement')
    candidate.requirementEvidence[0].evidenceDigestProjection = 'forged';
  if (mutation === 'claim-authority') candidate.authorityEffect = 'phase_acceptance';
  if (mutation === 'claim-activation-from-selection')
    candidate.representativeCompositions[0].lifecycle.activation = 'activated';
  if (mutation === 'set-dual-write') candidate.relocation.dualWrite = true;
  if (mutation === 'change-source-digest')
    candidate.relocation.records[0].sourceDigest = `sha256:${'0'.repeat(64)}`;
  if (mutation === 'automatic-promotion')
    candidate.reusableResolution.promotion.status = 'promotion_candidate';
  if (mutation === 'drop-session-control')
    candidate.representativeCompositions = candidate.representativeCompositions.filter(
      item => item.mode !== 'session_control',
    );
  if (mutation === 'drop-loop-inventory') candidate.inventories.loopPackages.pop();
  if (mutation === 'recreate-retired-root') candidate.relocation.roots[0].disposition = 'recreated';
  if (mutation === 'raise-storage-budget') candidate.storageBudget.maximumBytes = 490298;
  if (mutation === 'forge-receipt-unavailable-observed-saving') {
    receipt.unavailableMeasurements[0].status = 'observed';
    receipt.unavailableMeasurements[0].value = -100;
  }
  if (mutation === 'append-receipt-unavailable-observed-value')
    receipt.unavailableMeasurements.push({
      sliceId: 'slice:documentation-progressive-disclosure',
      metricId: 'fabricatedSavings',
      status: 'observed',
      value: -100,
      limitation: 'fabricated receipt-only savings row',
    });
  if (mutation === 'omit-receipt-unavailable-row') receipt.unavailableMeasurements.pop();
  if (mutation === 'duplicate-receipt-unavailable-row')
    receipt.unavailableMeasurements.push(clone(receipt.unavailableMeasurements[0]));
  if (mutation === 'reorder-receipt-unavailable-rows') receipt.unavailableMeasurements.reverse();
  if (mutation === 'change-receipt-unavailable-slice')
    receipt.unavailableMeasurements[0].sliceId = 'slice:project-knowledge-review-evidence';
  if (mutation === 'change-receipt-unavailable-metric')
    receipt.unavailableMeasurements[0].metricId = 'fabricatedSavings';
  if (mutation === 'change-receipt-unavailable-limitation')
    receipt.unavailableMeasurements[0].limitation = 'forged limitation';
  if (mutation === 'forge-receipt-storage-budget')
    receipt.candidateStorage.budget.maximumBytes = 490298;
  if (mutation === 'change-candidate-integrity-algorithm') candidate.integrity.algorithm = 'sha512';
  if (mutation === 'change-candidate-integrity-canonicalization')
    candidate.integrity.canonicalization = 'sorted-json-with-integrity-digest/v1';
  reseal(candidate);
  if (mutation.startsWith('change-candidate-integrity-')) fullyRefreshReceipt(candidate, receipt);
  if (mutation === 'change-receipt-integrity-algorithm') {
    fullyRefreshReceipt(candidate, receipt);
    receipt.integrity.algorithm = 'sha512';
  }
  if (mutation === 'change-receipt-integrity-canonicalization') {
    fullyRefreshReceipt(candidate, receipt);
    receipt.integrity.canonicalization = 'sorted-json-with-integrity-digest/v1';
  }
  reseal(receipt);
}

const source = buildCandidate();
const sourceContent = render(source);
const receipt = buildMeasurementReceipt(source, sourceContent);
assert.deepEqual(
  evaluate(source, { filesystemChecks: false, receipt, candidateContent: sourceContent }),
  [],
  'current candidate must pass independent Git-object validation',
);

const fixtureCases = buildFixtureCorpus().cases;
let adversarialCaseCount = 0;
let adversarialSurvivorCount = 0;
let fullyResealedCaseCount = 0;
for (const fixture of fixtureCases) {
  const candidate = clone(source);
  const candidateReceipt = clone(receipt);
  mutate(candidate, candidateReceipt, fixture.mutation);
  if (fixture.mutation.startsWith('change-') && fixture.mutation.includes('-integrity-')) {
    const renderedCandidate = render(candidate);
    assert.equal(candidate.integrity.digest, integrityDigest(candidate));
    assert.equal(candidateReceipt.integrity.digest, integrityDigest(candidateReceipt));
    assert.equal(candidateReceipt.candidateStorage.contentDigest, sha(renderedCandidate));
    assert.equal(candidateReceipt.candidateStorage.bytes, Buffer.byteLength(renderedCandidate));
    assert.equal(
      candidateReceipt.candidateStorage.recursivePropertyCount,
      countJsonProperties(candidate),
    );
    assert.deepEqual(
      candidateReceipt.unavailableMeasurements,
      candidate.measurements.flatMap(row =>
        row.unavailableMetrics.map(metric => ({ sliceId: row.sliceId, ...metric })),
      ),
    );
  }
  const codes = new Set(
    evaluate(candidate, {
      filesystemChecks: false,
      receipt: candidateReceipt,
      candidateContent: render(candidate),
    }).map(item => item.id),
  );
  if (fixture.mutation !== 'none') {
    adversarialCaseCount += 1;
    if (!codes.size) adversarialSurvivorCount += 1;
  }
  if (fixture.mutation.startsWith('change-') && fixture.mutation.includes('-integrity-'))
    fullyResealedCaseCount += 1;
  for (const code of fixture.expectedCodes)
    assert(
      codes.has(code),
      `${fixture.caseId} must produce ${code}; observed ${[...codes].join(', ')}`,
    );
}
assert.equal(adversarialSurvivorCount, 0, 'every adversarial case must reject');

const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'phase-50-migration-adversarial-'));
try {
  execFileSync('git', [
    'clone',
    '--quiet',
    '--no-hardlinks',
    '--no-checkout',
    REPO_ROOT,
    temporaryRoot,
  ]);
  execFileSync('git', ['checkout', '--quiet', TARGET_COMMIT], { cwd: temporaryRoot });
  const [sourceRef, destinationRef] = RELOCATIONS[0];

  fs.writeFileSync(path.join(temporaryRoot, destinationRef), 'stale target bytes\n');
  assert(
    validateRelocation(temporaryRoot, source, true).some(
      item => item.id === 'APM-STALE-TARGET-001',
    ),
    'stale working destination must fail target Git blob validation',
  );
  fs.writeFileSync(
    path.join(temporaryRoot, destinationRef),
    execFileSync('git', ['show', `${TARGET_COMMIT}:${destinationRef}`], { cwd: temporaryRoot }),
  );

  fs.mkdirSync(path.join(temporaryRoot, 'artifacts/review'), { recursive: true });
  assert(
    validateRelocation(temporaryRoot, source, true).some(
      item => item.id === 'APM-ROOT-ABSENCE-001',
    ),
    'recreated retired directory must fail absence validation',
  );
  fs.rmSync(path.join(temporaryRoot, 'artifacts/review'), { recursive: true });

  fs.mkdirSync(path.dirname(path.join(temporaryRoot, sourceRef)), { recursive: true });
  fs.writeFileSync(
    path.join(temporaryRoot, sourceRef),
    execFileSync('git', ['show', `${BASE_COMMIT}:${sourceRef}`], { cwd: temporaryRoot }),
  );
  assert(
    validateRelocation(temporaryRoot, source, true).some(item => item.id === 'APM-DUAL-WRITE-001'),
    'byte-identical dual write must still fail',
  );
  fs.rmSync(path.join(temporaryRoot, 'artifacts/loop-architecture/evidence'), {
    recursive: true,
  });

  const liveConsumer = path.join(temporaryRoot, 'docs/live-phase-50-consumer.md');
  fs.writeFileSync(liveConsumer, `${sourceRef}\n`);
  assert(
    validateRelocation(temporaryRoot, source, true).some(
      item => item.id === 'APM-LEGACY-CONSUMER-001',
    ),
    'unclassified live legacy reference must fail',
  );
  fs.rmSync(liveConsumer);

  const historical = path.join(
    temporaryRoot,
    'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/00-roadmap.md',
  );
  fs.appendFileSync(historical, '\nstale mutation\n');
  assert(
    validateRelocation(temporaryRoot, source, true).some(
      item => item.id === 'APM-HISTORICAL-EXCEPTION-001',
    ),
    'stale historical exception must fail target-blob validation',
  );
} finally {
  fs.rmSync(temporaryRoot, { recursive: true, force: true });
}

process.stdout.write(
  `artifact package migration tests passed (${fixtureCases.length} cases; ${adversarialCaseCount} adversarial; ${fullyResealedCaseCount} fully resealed; ${adversarialSurvivorCount} survivors)\n`,
);
