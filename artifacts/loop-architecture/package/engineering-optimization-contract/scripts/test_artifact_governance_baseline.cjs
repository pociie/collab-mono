#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const {
  admissionRecords,
  collect,
  dirtyContentManifest,
  effectiveLoopTexts,
  lineCount,
  sha256,
} = require('./collect_artifact_governance_baseline.cjs');
const { validate } = require('./check_artifact_governance_baseline.cjs');
const {
  classifyDisposition,
  classifyFindingDelta,
  measure,
  normalizeFindingSet,
  sanitizeFindings,
} = require('./measure_artifact_governance_checks.cjs');

const packageRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(packageRoot, '../../../..');
const example = JSON.parse(
  fs.readFileSync(
    path.join(packageRoot, 'examples/artifact-governance-baseline.example.json'),
    'utf8',
  ),
);
const copy = value => JSON.parse(JSON.stringify(value));
const findingDeltaFixtures = JSON.parse(
  fs.readFileSync(
    path.join(packageRoot, 'fixtures/artifact-governance-finding-delta-fixtures.json'),
    'utf8',
  ),
);

assert.equal(validate(copy(example)).valid, true, 'canonical baseline example must pass');
assert.deepEqual(
  ['', 'one', 'one\n', 'one\r\n', 'one\rtwo'].map(lineCount),
  [0, 1, 1, 1, 2],
  'line counting must not invent a trailing empty line and must support CR, LF and CRLF',
);

const overlayFixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'effective-loop-overlay-'));
try {
  const writeFixture = (relative, content) => {
    const target = path.join(overlayFixtureRoot, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content, 'utf8');
  };
  execFileSync('git', ['init', '-q'], { cwd: overlayFixtureRoot });
  writeFixture('artifacts/loop-architecture/kept.md', 'kept\n');
  writeFixture('artifacts/loop-architecture/deleted.md', 'deleted\n');
  writeFixture('artifacts/loop-architecture/renamed-old.md', 'renamed\n');
  writeFixture('docs/non-loop.md', 'outside\n');
  execFileSync('git', ['add', '.'], { cwd: overlayFixtureRoot });
  execFileSync(
    'git',
    [
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.invalid',
      'commit',
      '-qm',
      'fixture',
    ],
    { cwd: overlayFixtureRoot },
  );
  fs.unlinkSync(path.join(overlayFixtureRoot, 'artifacts/loop-architecture/deleted.md'));
  fs.renameSync(
    path.join(overlayFixtureRoot, 'artifacts/loop-architecture/renamed-old.md'),
    path.join(overlayFixtureRoot, 'artifacts/loop-architecture/renamed-new.md'),
  );
  writeFixture('artifacts/loop-architecture/added.md', 'added\n');
  writeFixture('docs/non-loop.md', 'outside changed\n');
  const fixtureDirty = dirtyContentManifest(overlayFixtureRoot);
  const fixtureEffective = effectiveLoopTexts(overlayFixtureRoot, 'HEAD', fixtureDirty.paths).map(
    item => item.relative,
  );
  assert.deepEqual(
    fixtureEffective,
    [
      'artifacts/loop-architecture/added.md',
      'artifacts/loop-architecture/kept.md',
      'artifacts/loop-architecture/renamed-new.md',
    ],
    'effective Loop set must preserve deletion, rename add/remove, and non-Loop exclusion truth',
  );
  assert.ok(
    fixtureDirty.paths.includes('docs/non-loop.md'),
    'dirty manifest retains non-Loop source truth even though Loop coverage excludes it',
  );
} finally {
  fs.rmSync(overlayFixtureRoot, { recursive: true, force: true });
}

const widenedAuthority = copy(example);
widenedAuthority.authorityEffect = 'phase_acceptance';
assert.equal(validate(widenedAuthority).valid, false, 'baseline cannot grant authority');

const missingGuardrail = copy(example);
missingGuardrail.guardrails.pop();
assert.equal(
  validate(missingGuardrail).valid,
  false,
  'every non-compensatory guardrail must be represented exactly once',
);

const badTokenEstimate = copy(example);
badTokenEstimate.documentation.defaultContext.tokenEstimate += 1;
assert.equal(
  validate(badTokenEstimate).valid,
  false,
  'context byte and token approximation must stay comparable',
);

const silentUnavailable = copy(example);
silentUnavailable.limitations = [];
assert.equal(
  validate(silentUnavailable).valid,
  false,
  'unavailable measurements require an explicit limitation',
);

const falseObservedReconciliation = copy(example);
falseObservedReconciliation.operationReconciliation.status = 'observed';
falseObservedReconciliation.operationReconciliation.worktreeCount = null;
assert.equal(
  validate(falseObservedReconciliation).valid,
  false,
  'observed reconciliation requires complete aggregates and evidence',
);

const falseInventoryEquality = copy(example);
falseInventoryEquality.inventoryComparison.admittedSetDigest =
  'sha256:9999999999999999999999999999999999999999999999999999999999999999';
assert.equal(
  validate(falseInventoryEquality).valid,
  false,
  'equal tracked/admitted inventories require the same exact set digest',
);

const missingAdmissionPurpose = copy(example);
missingAdmissionPurpose.admissionSource.records[0].purpose = null;
assert.equal(
  validate(missingAdmissionPurpose).valid,
  false,
  'admission records require per-file purpose and semantic dispositions',
);

const missingRuleConsumerDisposition = copy(example);
missingRuleConsumerDisposition.materialRuleCandidates[0].runtimeConsumers.limitation = null;
assert.equal(
  validate(missingRuleConsumerDisposition).valid,
  false,
  'rule records preserve typed pending runtime-consumer evidence',
);

const missingOptimizationDimension = copy(example);
missingOptimizationDimension.optimizationDimensions.pop();
assert.equal(
  validate(missingOptimizationDimension).valid,
  false,
  'every P-EWO-012 dimension must be observed or explicitly unavailable',
);

const conflatedFailedDisposition = copy(example);
conflatedFailedDisposition.checkerFindingPackets[0].structuralValidity = 'invalid';
assert.equal(
  validate(conflatedFailedDisposition).valid,
  false,
  'structural invalidity cannot be conflated with an empty disposition',
);

const corruptedFindingDelta = copy(example);
corruptedFindingDelta.checkerFindingPackets[0].findingDeltas.new = [
  {
    id: 'fake',
    message: 'not present in the overlay set',
    identity: 'sha256:9999999999999999999999999999999999999999999999999999999999999999',
  },
];
assert.equal(
  validate(corruptedFindingDelta).valid,
  false,
  'finding classes must be exact committed/overlay set deltas',
);

const missingCompatibilityCoverage = copy(example);
missingCompatibilityCoverage.compatibilityRelations[0].roleIds.pop();
assert.equal(
  validate(missingCompatibilityCoverage).valid,
  false,
  'cross-axis compatibility relations must match the governing catalogs exactly',
);

const substituteGraphMetric = copy(example);
substituteGraphMetric.optimizationDimensions.find(item => item.id === 'graph').value = 12;
assert.equal(
  validate(substituteGraphMetric).valid,
  false,
  'graph cost cannot be substituted with a generic edge count',
);

for (const fixture of findingDeltaFixtures.cases) {
  const delta = classifyFindingDelta(
    fixture.committed,
    fixture.overlay,
    fixture.comparisonStatus || 'comparable',
  );
  assert.equal(delta.status, fixture.expected.status, `${fixture.id}: comparison status`);
  for (const disposition of ['preexisting', 'new', 'resolved']) {
    assert.deepEqual(
      delta[disposition].map(item => item.id).sort(),
      [...fixture.expected[disposition]].sort(),
      `${fixture.id}: ${disposition}`,
    );
  }
  if (fixture.expected.occurrenceCounts) {
    for (const disposition of ['preexisting', 'new', 'resolved']) {
      assert.equal(
        delta[disposition].reduce((total, item) => total + item.occurrenceCount, 0),
        fixture.expected.occurrenceCounts[disposition],
        `${fixture.id}: ${disposition} occurrence count`,
      );
    }
  }
}

for (const fixture of findingDeltaFixtures.sanitizerCases) {
  let committedOutput = fixture.committedOutput;
  let overlayOutput = fixture.overlayOutput;
  if (fixture.messagePrefixLength) {
    const prefix = fixture.messagePrefixCharacter.repeat(fixture.messagePrefixLength);
    committedOutput = `${prefix}${fixture.committedSuffix}\n`;
    overlayOutput = `${prefix}${fixture.overlaySuffix}\n`;
  }
  const committed = sanitizeFindings(committedOutput, '');
  const overlay = sanitizeFindings(overlayOutput, '');
  if ('committedFindings' in fixture.expected) {
    assert.equal(committed.length, fixture.expected.committedFindings, fixture.id);
    assert.equal(overlay.length, fixture.expected.overlayFindings, fixture.id);
    continue;
  }
  const delta = classifyFindingDelta(committed, overlay);
  for (const disposition of ['preexisting', 'new', 'resolved']) {
    assert.equal(
      delta[disposition].reduce((total, item) => total + item.occurrenceCount, 0),
      fixture.expected[disposition],
      `${fixture.id}: ${disposition}`,
    );
  }
  if ('normalizedSetSize' in fixture.expected) {
    assert.equal(committed.length, fixture.expected.normalizedSetSize, fixture.id);
  }
}

const boundaryWhitespaceOutput = fixture => {
  const message = `${fixture.message.prefixCharacter.repeat(fixture.message.prefixLength)}${
    fixture.message.boundaryWhitespace
  }${fixture.message.suffix}`;
  if (fixture.format === 'unstructured') return `${message}\n`;
  const findingId = `${fixture.findingId.prefixCharacter.repeat(fixture.findingId.prefixLength)}${
    fixture.findingId.boundaryWhitespace
  }${fixture.findingId.suffix}`;
  return `${JSON.stringify({ findings: [{ id: findingId, message }] })}\n`;
};

for (const fixture of findingDeltaFixtures.boundaryWhitespaceCases) {
  const produced = sanitizeFindings(boundaryWhitespaceOutput(fixture), '');
  assert.equal(produced.length, 1, `${fixture.id}: producer finding count`);
  assert.equal(
    produced[0].message.length,
    fixture.message.displayLimit,
    `${fixture.id}: bounded message display length`,
  );
  assert.equal(produced[0].message.at(-1), fixture.message.boundaryWhitespace, fixture.id);
  if (fixture.findingId) {
    assert.equal(
      produced[0].id.length,
      fixture.findingId.displayLimit,
      `${fixture.id}: bounded ID display length`,
    );
    assert.equal(produced[0].id.at(-1), fixture.findingId.boundaryWhitespace, fixture.id);
  }
  assert.deepEqual(
    normalizeFindingSet(produced),
    produced,
    `${fixture.id}: already-bound producer projection must be normalization-idempotent`,
  );
  const delta = classifyFindingDelta(produced, normalizeFindingSet(produced));
  for (const disposition of ['preexisting', 'new', 'resolved']) {
    assert.equal(
      delta[disposition].reduce((total, item) => total + item.occurrenceCount, 0),
      fixture.expected[disposition],
      `${fixture.id}: committed/overlay ${disposition}`,
    );
  }
}

const live = collect(repoRoot, {
  capturedAt: '2026-08-21T00:00:00.000Z',
  condition: 'cold',
  environmentRef: 'environment:test-repository-snapshot',
});
assert.equal(
  validate(live).valid,
  true,
  'repository collector output must satisfy the baseline contract',
);
assert.ok(
  live.inventory.totalFiles > 500,
  'collector must preserve the complete committed Loop Architecture base tree',
);
assert.equal(
  live.inventory.totalFiles,
  608,
  'committed base inventory remains a distinct 608-file fact',
);
assert.equal(
  live.sourceSnapshots.dirtyOverlay.loopFileCount,
  610,
  'effective candidate inventory must include both added Loop files',
);
assert.equal(
  live.sourceSnapshots.committed.contentManifestDigest,
  live.inventory.manifestDigest,
  'committed evidence must be bound to the committed inventory',
);
assert.notEqual(
  live.sourceSnapshots.committed.contentManifestDigest,
  live.sourceSnapshots.dirtyOverlay.loopContentManifestDigest,
  'dirty overlay evidence must remain separate from committed HEAD evidence',
);
assert.equal(
  live.inventoryComparison.equalityStatus,
  'equal',
  'effective committed-plus-overlay files and admissions must have exact set equality',
);
const sourceCatalog = JSON.parse(
  fs.readFileSync(
    path.join(packageRoot, 'vocabularies/artifact-governance-baseline-source.json'),
    'utf8',
  ),
);
assert.equal(
  admissionRecords(
    [{ relative: 'artifacts/loop-architecture/unreviewed-secret.bin' }],
    sourceCatalog,
  )[0].admissionStatus,
  'unavailable',
  'an unmatched new path must produce a typed admission gap',
);
assert.equal(
  live.admissionSource.records.length,
  live.sourceSnapshots.dirtyOverlay.loopFileCount,
  'independent admission source must materialize one record per effective candidate file',
);
for (const fixture of findingDeltaFixtures.candidateAdmissionCases) {
  const admission = live.admissionSource.records.find(item => item.path === fixture.path);
  assert.equal(
    admission?.admissionStatus,
    'admitted',
    `${fixture.id}: added path admission status`,
  );
  assert.equal(admission?.policyId, fixture.expectedPolicyId, `${fixture.id}: exact source policy`);
}
assert.ok(
  live.materialRuleCandidates.length > 0 &&
    live.materialRuleCandidates.every(item => item.sourceLocation && item.runtimeConsumers.status),
  'material rules require stable locations and typed semantic/runtime fields',
);
assert.deepEqual(
  Object.keys(live.coverageDimensions).sort(),
  ['file', 'relationship', 'route', 'rule', 'runtime'],
  'coverage dimensions must remain separately observable',
);
assert.equal(live.coverageMatrices.modes.length, 6, 'every six-mode entry must be projected');
assert.equal(live.coverageMatrices.patterns.length, 6, 'every workflow pattern must be projected');
assert.equal(
  live.compatibilityRelations.length,
  6,
  'every workflow pattern must have one catalog-backed cross-axis relation',
);
assert.equal(
  live.optimizationDimensions.length,
  15,
  'every P-EWO-012 dimension must be observed or explicitly unavailable',
);
assert.equal(live.requirementCoverage.pEwo011.length, 7, 'every P-EWO-011 dimension is explicit');
assert.equal(live.requirementCoverage.pEwo012.length, 15, 'every P-EWO-012 dimension is explicit');
assert.equal(
  live.documentation.defaultContext.surfaceRefs.length,
  2,
  'collector must preserve the current duplicate default-context baseline',
);
assert.equal(
  live.operationReconciliation.status,
  'unavailable',
  'provider state must remain outside the repository-local collector',
);
assert.equal(
  live.optimizationDimensions.find(item => item.id === 'evaluation').unit,
  'evaluation-case',
  'evaluation cost counts explicit cases rather than test files',
);
assert.equal(
  live.optimizationDimensions.find(item => item.id === 'graph').unit,
  'compatibility-graph-and-invalidation-fan-out',
  'graph cost uses explicit graph and invalidation fan-out units',
);

const fabricatedAdmission = copy(live);
fabricatedAdmission.admissionSource.records[0].purpose = 'fabricated purpose';
assert.equal(
  validate(fabricatedAdmission).valid,
  false,
  'every admission fact must recompute from its exact matched source policy',
);

const admissionCases = new Map(
  findingDeltaFixtures.candidateAdmissionCases.map(item => [item.id, item]),
);
for (const fixture of findingDeltaFixtures.candidateAdmissionMutations) {
  const target = admissionCases.get(fixture.targetCaseId);
  const mutated = copy(live);
  const index = mutated.admissionSource.records.findIndex(item => item.path === target.path);
  assert.ok(index >= 0, `${fixture.id}: target admission exists`);
  if (fixture.mutation === 'omit_admission') {
    mutated.admissionSource.records.splice(index, 1);
    mutated.admissionSource.recordCount = mutated.admissionSource.records.length;
    mutated.admissionSource.recordSetDigest = sha256(
      mutated.admissionSource.records
        .map(item => `${item.path}\0${item.policyId || 'unavailable'}`)
        .join('\0'),
    );
  } else {
    mutated.admissionSource.records[index].purpose = 'fabricated overlay purpose';
  }
  assert.equal(validate(mutated).valid, false, `${fixture.id}: candidate admission drift rejected`);
}

const temporarySidecarRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'artifact-sidecar-test-'));
try {
  const sidecarPath = path.join(temporarySidecarRoot, 'inventory.json');
  const sidecarRecord = collect(repoRoot, {
    capturedAt: '2026-08-21T00:00:00.000Z',
    condition: 'cold',
    environmentRef: 'environment:test-sidecar-snapshot',
    manifestOutput: sidecarPath,
  });
  const sidecar = JSON.parse(fs.readFileSync(sidecarPath, 'utf8'));
  assert.equal(
    validate(sidecarRecord, { inventory: sidecar }).valid,
    true,
    'effective inventory sidecar must equal the independently recomputed candidate',
  );
  const fabricatedSidecar = copy(sidecar);
  fabricatedSidecar.entries[0].digest =
    'sha256:9999999999999999999999999999999999999999999999999999999999999999';
  assert.equal(
    validate(sidecarRecord, { inventory: fabricatedSidecar }).valid,
    false,
    'sidecar content identities must not drift from effective candidate bytes',
  );
} finally {
  fs.rmSync(temporarySidecarRoot, { recursive: true, force: true });
}

const fabricatedRule = copy(live);
fabricatedRule.materialRuleCandidates[0].declaredId = 'fabricated-rule';
assert.equal(
  validate(fabricatedRule).valid,
  false,
  'material-rule identity and location must recompute from committed plus overlay content',
);

for (const field of [
  'semanticResponsibility',
  'runtimeResponsibility',
  'effectResponsibility',
  'semanticOwner',
  'sourceRef',
]) {
  const drifted = copy(live);
  drifted.coverageMatrices.environments[0][field] =
    field === 'sourceRef' ? 'docs/report/README.md' : `fabricated ${field}`;
  assert.equal(validate(drifted).valid, false, `matrix ${field} drift must be rejected`);
}
const driftedRelationStatus = copy(live);
driftedRelationStatus.compatibilityRelations[0].compatibility.status = 'unavailable';
driftedRelationStatus.compatibilityRelations[0].compatibility.limitation = 'fabricated gap';
assert.equal(
  validate(driftedRelationStatus).valid,
  false,
  'relation status must match the exact governing catalog rows and every axis',
);
const fabricatedCompletionInventory = copy(live);
fabricatedCompletionInventory.completionInventories.requiredJoinEdges.entries.pop();
assert.equal(
  validate(fabricatedCompletionInventory).valid,
  false,
  'snapshot-bound completion inventory coverage must recompute exactly',
);

const measured = measure(
  live,
  [{ id: 'self-test', command: process.execPath, args: ['-e', 'process.stdout.write("ok")'] }],
  'both',
  repoRoot,
  2,
);
assert.equal(validate(measured).valid, true, 'measured checker evidence must remain schema-valid');
assert.equal(
  measured.checkerObservations.find(item => item.id === 'check:self-test-overlay-warm').status,
  'passed',
  'measurement runner must preserve the command outcome',
);
assert.equal(
  measured.checkerFindingPackets.find(item => item.checkerId === 'check:self-test-overlay-warm')
    .structuralValidity,
  'valid',
  'structural validity must be retained separately from finding disposition',
);
assert.equal(
  measured.measurement.comparisonStatus,
  'complete',
  'measurement requires comparable cold/warm committed/overlay observations',
);

const unavailableHead = copy(live);
unavailableHead.objective.head = 'ffffffffffffffffffffffffffffffffffffffff';
const unavailableComparison = measure(
  unavailableHead,
  [{ id: 'unavailable-head-test', command: process.execPath, args: ['-e', 'process.exit(0)'] }],
  'both',
  repoRoot,
  1,
);
assert.equal(unavailableComparison.measurement.comparisonStatus, 'pending');
assert.equal(unavailableComparison.disposition, 'baseline_collected');

const failedAggregate = measure(
  live,
  [
    {
      id: 'failed-aggregate-test',
      command: process.execPath,
      args: ['-e', 'process.stdout.write("passing subcheck\\nissues: 2\\n"); process.exit(3)'],
      aggregate: true,
    },
  ],
  'both',
  repoRoot,
  1,
);
const aggregatePacket = failedAggregate.checkerFindingPackets.find(
  item => item.checkerId === 'check:failed-aggregate-test-overlay-warm',
);
assert.equal(aggregatePacket.findings.length, 1);
assert.match(aggregatePacket.findings[0].id, /^process-exit:/);
assert.doesNotMatch(aggregatePacket.findings[0].message, /passing subcheck|issues:/);

const failureCommand = {
  id: 'failed-test',
  command: process.execPath,
  args: ['-e', 'process.stderr.write("failure\\n"); process.exit(3)'],
};
const failed = measure(live, [failureCommand], 'both', repoRoot, 2);
assert.equal(validate(failed).valid, true, 'failed finding evidence must remain contract-valid');
const failedPacket = failed.checkerFindingPackets.find(
  item => item.checkerId === 'check:failed-test-overlay-warm',
);
assert.equal(failedPacket.structuralValidity, 'invalid');
assert.equal(failedPacket.baselineStructuralValidity, 'invalid');
assert.equal(failedPacket.findingDisposition, 'preexisting');
assert.equal(failedPacket.findings[0].message, 'failure');
assert.equal(failedPacket.findingDeltas.preexisting.length, 1);
assert.equal(failedPacket.findingDeltas.new.length, 0);

const boundaryWhitespaceMeasured = measure(
  live,
  findingDeltaFixtures.boundaryWhitespaceCases.map(fixture => ({
    id: fixture.id,
    command: process.execPath,
    args: [
      '-e',
      `process.stdout.write(${JSON.stringify(
        boundaryWhitespaceOutput(fixture),
      )}); process.exitCode = 3;`,
    ],
  })),
  'both',
  repoRoot,
  1,
);
assert.equal(
  validate(boundaryWhitespaceMeasured).valid,
  true,
  'structured and unstructured boundary-whitespace committed/overlay records must pass structural validation',
);
for (const fixture of findingDeltaFixtures.boundaryWhitespaceCases) {
  for (const condition of ['cold', 'warm']) {
    const packet = boundaryWhitespaceMeasured.checkerFindingPackets.find(
      item => item.checkerId === `check:${fixture.id}-overlay-${condition}`,
    );
    for (const [target, findings] of [
      ['committed', packet.committedFindings],
      ['overlay', packet.overlayFindings],
    ]) {
      assert.equal(findings.length, 1, `${fixture.id}: ${target}/${condition} finding`);
      assert.equal(
        findings[0].message.at(-1),
        fixture.message.boundaryWhitespace,
        `${fixture.id}: ${target}/${condition} message display is verbatim`,
      );
      if (fixture.findingId) {
        assert.equal(
          findings[0].id.at(-1),
          fixture.findingId.boundaryWhitespace,
          `${fixture.id}: ${target}/${condition} ID display is verbatim`,
        );
      }
    }
    assert.equal(packet.findingDeltas.preexisting.length, 1, fixture.id);
    assert.equal(packet.findingDeltas.new.length, 0, fixture.id);
    assert.equal(packet.findingDeltas.resolved.length, 0, fixture.id);
  }
}

const mutateFindingPacket = (record, mutation) => {
  const result = copy(record);
  const packet = result.checkerFindingPackets.find(
    item => item.checkerId === 'check:failed-test-overlay-warm',
  );
  for (const findingSet of [
    packet.committedFindings,
    packet.overlayFindings,
    packet.findings,
    packet.findingDeltas.preexisting,
    packet.findingDeltas.new,
    packet.findingDeltas.resolved,
  ]) {
    for (const item of findingSet) mutation(item);
  }
  return result;
};

assert.equal(
  validate(mutateFindingPacket(failed, item => (item.message = 'fabricated displayed finding')))
    .valid,
  false,
  'display changes with retained full-content commitments and identity must be rejected',
);
assert.equal(
  validate(
    mutateFindingPacket(failed, item => {
      item.contentBinding[5] =
        'sha256:9999999999999999999999999999999999999999999999999999999999999999';
    }),
  ).valid,
  false,
  'changed normalized suffix commitments after the display bound must be rejected',
);
assert.equal(
  validate(mutateFindingPacket(failed, item => (item.contentBinding[4] += 1))).valid,
  false,
  'changed truncation and full-length metadata must be rejected',
);
assert.equal(
  validate(mutateFindingPacket(failed, item => (item.occurrenceCount += 1))).valid,
  false,
  'changed duplicate occurrence counts must be rejected by their retained evidence binding',
);
assert.throws(
  () =>
    normalizeFindingSet(
      mutateFindingPacket(
        failed,
        item => (item.message = 'fabricated displayed finding'),
      ).checkerFindingPackets.find(item => item.checkerId === 'check:failed-test-overlay-warm')
        .findings,
    ),
  /retained finding content (?:binding metadata is|commitments are) invalid/,
  'normalization must reject tampered retained commitments instead of re-projecting them',
);

const overlaySensitiveScript = [
  'const fs=require("node:fs");',
  'const p="artifacts/loop-architecture/package/engineering-optimization-contract/schemas/artifact-governance-baseline.schema.json";',
  'const changed=fs.readFileSync(p,"utf8").includes("sourceSnapshots");',
  'process.exit(changed ? 3 : 0);',
].join('');
const newFailure = measure(
  live,
  [{ id: 'new-failure-test', command: process.execPath, args: ['-e', overlaySensitiveScript] }],
  'both',
  repoRoot,
  2,
);
assert.equal(
  newFailure.checkerFindingPackets.find(
    item => item.checkerId === 'check:new-failure-test-overlay-warm',
  ).findingDisposition,
  'new',
  'a checker that passes at committed HEAD and fails on the overlay must be classified as new',
);
assert.equal(
  classifyDisposition(
    { structuralValidity: 'valid', findings: [] },
    { structuralValidity: 'invalid', findings: [{ id: 'old', message: 'old' }] },
  ),
  'resolved',
  'a committed failure that becomes structurally valid is resolved',
);
assert.equal(
  classifyDisposition({ structuralValidity: 'conflicting' }, { structuralValidity: 'valid' }),
  'conflicting',
  'conflicting repetitions remain distinct from validity and disposition',
);
assert.equal(
  classifyDisposition({ structuralValidity: 'invalid' }, { structuralValidity: 'unavailable' }),
  'unavailable',
  'a missing committed comparison does not invent a new or preexisting classification',
);

process.stdout.write('artifact-governance baseline tests passed\n');
