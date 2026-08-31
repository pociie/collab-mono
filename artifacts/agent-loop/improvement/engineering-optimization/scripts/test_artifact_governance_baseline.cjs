#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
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
const compareText = (left, right) => (left < right ? -1 : left > right ? 1 : 0);
const gitPaths = (root, args) =>
  execFileSync('git', args, { cwd: root }).toString('utf8').split('\0').filter(Boolean);
const independentSha256 = value =>
  `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
const independentLineCount = text => {
  if (text.length === 0) return 0;
  const lines = text.split(/\r\n|\r|\n/).length;
  return /(?:\r\n|\r|\n)$/.test(text) ? lines - 1 : lines;
};
const independentClassification = relative => {
  const parts = relative.split('/');
  if (parts.includes('schemas')) return 'schema';
  if (parts.includes('examples')) return 'example';
  if (parts.includes('fixtures')) return 'fixture';
  if (parts.includes('scripts')) return 'script';
  if (parts.includes('vocabularies')) return 'vocabulary';
  if (parts.includes('registry')) return 'registry';
  if (relative.endsWith('.md')) return 'owner_document';
  return 'implementation_detail';
};
const independentlyDirtyOverlay = root => {
  const paths = [
    ...gitPaths(root, ['diff', '--name-only', '--no-renames', '-z', 'HEAD']),
    ...gitPaths(root, ['ls-files', '--others', '--exclude-standard', '-z']),
  ]
    .filter(relative => !relative.startsWith('.collab/'))
    .filter((relative, index, paths) => paths.indexOf(relative) === index)
    .sort();
  const buffers = new Map();
  const manifestEntries = paths.map(relative => {
    const absolute = path.join(root, relative);
    if (!fs.existsSync(absolute)) return `${relative}\0deleted`;
    const buffer = fs.readFileSync(absolute);
    buffers.set(relative, buffer);
    return `${relative}\0${independentSha256(buffer)}`;
  });
  return {
    paths,
    buffers,
    digest: independentSha256(manifestEntries.join('\0')),
  };
};
const independentlyTrackedLoopEntries = (root, revision) =>
  execFileSync('git', ['ls-tree', '-r', '-z', revision, '--', 'artifacts/loop-architecture'], {
    cwd: root,
  })
    .toString('utf8')
    .split('\0')
    .filter(Boolean)
    .map(record => {
      const separator = record.indexOf('\t');
      const [mode, type, object] = record.slice(0, separator).split(' ');
      assert.equal(type, 'blob', `tracked Loop entry must be a blob: ${record}`);
      return { mode, object, relative: record.slice(separator + 1) };
    })
    .sort((left, right) => compareText(left.relative, right.relative));
const independentlyReadGitBlobs = (root, entries) => {
  const output = execFileSync('git', ['cat-file', '--batch'], {
    cwd: root,
    input: entries.map(item => item.object).join('\n') + (entries.length > 0 ? '\n' : ''),
    maxBuffer: 64 * 1024 * 1024,
  });
  const buffers = new Map();
  let offset = 0;
  for (const entry of entries) {
    const headerEnd = output.indexOf(0x0a, offset);
    assert.ok(headerEnd >= offset, `Git blob header must terminate for ${entry.relative}`);
    const header = output.subarray(offset, headerEnd).toString('utf8').split(' ');
    assert.equal(header[0], entry.object, `Git blob identity must match ${entry.relative}`);
    assert.equal(header[1], 'blob', `Git object must remain a blob: ${entry.relative}`);
    const size = Number(header[2]);
    const contentStart = headerEnd + 1;
    const contentEnd = contentStart + size;
    assert.equal(output[contentEnd], 0x0a, `Git blob must terminate for ${entry.relative}`);
    buffers.set(entry.relative, output.subarray(contentStart, contentEnd));
    offset = contentEnd + 1;
  }
  assert.equal(offset, output.length, 'Git batch output must be consumed exactly');
  return buffers;
};
const independentSnapshotFacts = buffers => {
  const entries = [...buffers]
    .sort(([left], [right]) => compareText(left, right))
    .map(([relative, buffer]) => {
      const content = buffer.toString('utf8');
      return {
        path: relative,
        classification: independentClassification(relative),
        bytes: Buffer.byteLength(content),
        lines: independentLineCount(content),
        digest: independentSha256(content),
      };
    });
  const paths = entries.map(item => item.path);
  return {
    paths,
    fileCount: paths.length,
    totalBytes: entries.reduce((total, item) => total + item.bytes, 0),
    totalLines: entries.reduce((total, item) => total + item.lines, 0),
    fileSetDigest: independentSha256(paths.join('\0')),
    contentManifestDigest: independentSha256(JSON.stringify(entries)),
  };
};
const independentLoopSnapshots = (root, revision) => {
  const trackedEntries = independentlyTrackedLoopEntries(root, revision);
  const committedBuffers = independentlyReadGitBlobs(root, trackedEntries);
  const dirtyOverlay = independentlyDirtyOverlay(root);
  const effectiveBuffers = new Map(committedBuffers);
  for (const relative of dirtyOverlay.paths.filter(item =>
    item.startsWith('artifacts/loop-architecture/'),
  )) {
    if (dirtyOverlay.buffers.has(relative)) {
      effectiveBuffers.set(relative, dirtyOverlay.buffers.get(relative));
    } else {
      effectiveBuffers.delete(relative);
    }
  }
  return {
    dirtyOverlay,
    committed: independentSnapshotFacts(committedBuffers),
    effective: independentSnapshotFacts(effectiveBuffers),
  };
};
const projectedSnapshotFacts = entries => {
  const manifestEntries = entries
    .map(item => ({
      path: item.relative || item.path,
      classification: item.classification,
      bytes: item.bytes,
      lines: item.lines,
      digest: item.digest,
    }))
    .sort((left, right) => compareText(left.path, right.path));
  const paths = manifestEntries.map(item => item.path);
  return {
    paths,
    fileCount: paths.length,
    totalBytes: manifestEntries.reduce((total, item) => total + item.bytes, 0),
    totalLines: manifestEntries.reduce((total, item) => total + item.lines, 0),
    fileSetDigest: independentSha256(paths.join('\0')),
    contentManifestDigest: independentSha256(JSON.stringify(manifestEntries)),
  };
};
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
  const fixtureCleanOracle = independentLoopSnapshots(overlayFixtureRoot, 'HEAD');
  const fixtureCommitted = effectiveLoopTexts(overlayFixtureRoot, 'HEAD', []);
  const fixtureCleanEffective = effectiveLoopTexts(
    overlayFixtureRoot,
    'HEAD',
    fixtureCleanOracle.dirtyOverlay.paths,
  );
  assert.deepEqual(
    fixtureCleanOracle.dirtyOverlay.paths,
    [],
    'freshly committed fixture must be clean',
  );
  assert.deepEqual(
    projectedSnapshotFacts(fixtureCommitted),
    fixtureCleanOracle.committed,
    'collector committed facts must equal the independent Git/content oracle',
  );
  assert.deepEqual(
    projectedSnapshotFacts(fixtureCleanEffective),
    fixtureCleanOracle.effective,
    'collector clean effective facts must equal the independent Git/content oracle',
  );
  assert.deepEqual(
    fixtureCleanOracle.effective,
    fixtureCleanOracle.committed,
    'a clean tracked Loop overlay must preserve committed count, path, and content identities',
  );
  fs.unlinkSync(path.join(overlayFixtureRoot, 'artifacts/loop-architecture/deleted.md'));
  fs.renameSync(
    path.join(overlayFixtureRoot, 'artifacts/loop-architecture/renamed-old.md'),
    path.join(overlayFixtureRoot, 'artifacts/loop-architecture/renamed-new.md'),
  );
  writeFixture('artifacts/loop-architecture/added.md', 'added\n');
  writeFixture('docs/non-loop.md', 'outside changed\n');
  const fixtureDirty = dirtyContentManifest(overlayFixtureRoot);
  const fixtureOverlayOracle = independentLoopSnapshots(overlayFixtureRoot, 'HEAD');
  const fixtureDirtyPaths = fixtureOverlayOracle.dirtyOverlay.paths;
  const fixtureEffectiveTexts = effectiveLoopTexts(overlayFixtureRoot, 'HEAD', fixtureDirtyPaths);
  const fixtureEffective = fixtureEffectiveTexts.map(item => item.relative);
  assert.deepEqual(
    fixtureDirty,
    {
      paths: fixtureDirtyPaths,
      digest: fixtureOverlayOracle.dirtyOverlay.digest,
    },
    'collector dirty facts must equal the independently observed fixture overlay',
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
  assert.notDeepEqual(
    fixtureOverlayOracle.effective,
    fixtureOverlayOracle.committed,
    'added, deleted, and renamed Loop paths must keep effective facts distinct from committed facts',
  );
  assert.deepEqual(
    projectedSnapshotFacts(fixtureEffectiveTexts),
    fixtureOverlayOracle.effective,
    'collector add/delete/rename facts must equal the independent Git/content oracle',
  );
  const fixtureMeasurementRecord = copy(example);
  fixtureMeasurementRecord.objective.head = execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: overlayFixtureRoot,
    encoding: 'utf8',
  }).trim();
  fixtureMeasurementRecord.objective.tree = execFileSync('git', ['rev-parse', 'HEAD^{tree}'], {
    cwd: overlayFixtureRoot,
    encoding: 'utf8',
  }).trim();
  const fixtureOverlaySensitiveScript = [
    'const fs=require("node:fs");',
    'const p="artifacts/loop-architecture/added.md";',
    'process.exit(fs.existsSync(p) ? 3 : 0);',
  ].join('');
  const fixtureNewFailure = measure(
    fixtureMeasurementRecord,
    [
      {
        id: 'new-failure-test',
        command: process.execPath,
        args: ['-e', fixtureOverlaySensitiveScript],
      },
    ],
    'both',
    overlayFixtureRoot,
    1,
  );
  assert.equal(
    fixtureNewFailure.checkerFindingPackets.find(
      item => item.checkerId === 'check:new-failure-test-overlay-warm',
    ).findingDisposition,
    'new',
    'a checker that passes at committed HEAD and fails on a material overlay must be classified as new',
  );
  assert.ok(
    fixtureDirtyPaths.includes('docs/non-loop.md'),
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
const liveValidation = validate(live);
assert.equal(
  liveValidation.valid,
  true,
  `repository collector output must satisfy the baseline contract: ${JSON.stringify(
    liveValidation.findings,
  )}`,
);
const liveOracle = independentLoopSnapshots(repoRoot, live.objective.head);
const liveDirtyPaths = liveOracle.dirtyOverlay.paths;
const liveCommittedFacts = liveOracle.committed;
const liveEffectiveFacts = liveOracle.effective;
assert.deepEqual(
  {
    status: live.sourceSnapshots.dirtyOverlay.status,
    pathCount: live.sourceSnapshots.dirtyOverlay.pathCount,
    paths: live.sourceSnapshots.dirtyOverlay.paths,
    digest: live.sourceSnapshots.dirtyOverlay.manifestDigest,
    objectivePathCount: live.objective.dirtyPathCount,
    objectiveDigest: live.objective.dirtyManifestDigest,
  },
  {
    status: liveDirtyPaths.length === 0 ? 'clean' : 'dirty',
    pathCount: liveDirtyPaths.length,
    paths: liveDirtyPaths,
    digest: liveOracle.dirtyOverlay.digest,
    objectivePathCount: liveDirtyPaths.length,
    objectiveDigest: liveOracle.dirtyOverlay.digest,
  },
  'dirty overlay paths and content identity must equal independent Git and file observations',
);
assert.deepEqual(
  {
    fileCount: live.inventory.totalFiles,
    totalBytes: live.inventory.totalBytes,
    totalLines: live.inventory.totalLines,
    fileSetDigest: live.sourceSnapshots.committed.fileSetDigest,
    contentManifestDigest: live.sourceSnapshots.committed.contentManifestDigest,
  },
  {
    fileCount: liveCommittedFacts.fileCount,
    totalBytes: liveCommittedFacts.totalBytes,
    totalLines: liveCommittedFacts.totalLines,
    fileSetDigest: liveCommittedFacts.fileSetDigest,
    contentManifestDigest: liveCommittedFacts.contentManifestDigest,
  },
  'committed count, path identity, and content identity must independently recompute',
);
assert.deepEqual(
  {
    paths: live.admissionSource.records.map(item => item.path),
    fileCount: live.sourceSnapshots.dirtyOverlay.loopFileCount,
    fileSetDigest: live.sourceSnapshots.dirtyOverlay.loopFileSetDigest,
    contentManifestDigest: live.sourceSnapshots.dirtyOverlay.loopContentManifestDigest,
  },
  {
    paths: liveEffectiveFacts.paths,
    fileCount: liveEffectiveFacts.fileCount,
    fileSetDigest: liveEffectiveFacts.fileSetDigest,
    contentManifestDigest: liveEffectiveFacts.contentManifestDigest,
  },
  'effective count, path identity, and content identity must independently recompute',
);
assert.equal(
  live.sourceSnapshots.committed.contentManifestDigest,
  live.inventory.manifestDigest,
  'committed evidence must be bound to the committed inventory',
);
const liveLoopOverlayPaths = liveDirtyPaths.filter(relative =>
  relative.startsWith('artifacts/loop-architecture/'),
);
if (liveLoopOverlayPaths.length === 0) {
  assert.deepEqual(
    liveEffectiveFacts,
    liveCommittedFacts,
    'a clean tracked Loop overlay must equal committed count, path, and content facts',
  );
}
if (liveLoopOverlayPaths.length > 0) {
  assert.notDeepEqual(
    liveEffectiveFacts,
    liveCommittedFacts,
    'every non-empty material Loop overlay must keep effective facts distinct from committed facts',
  );
}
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
const knowledgeVocabularyAdmission = admissionRecords(
  [
    {
      relative:
        'artifacts/knowledge/governance/vocabularies/engineering-ubiquitous-language-vocabulary.json',
    },
  ],
  sourceCatalog,
)[0];
assert.equal(
  knowledgeVocabularyAdmission.admissionStatus,
  'admitted',
  'the engineering vocabulary must remain operationally discoverable after Knowledge relocation',
);
assert.equal(
  knowledgeVocabularyAdmission.policyId,
  'admission:knowledge-vocabulary',
  'the engineering vocabulary must bind its Knowledge-owned admission policy',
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
  1,
  'collector must preserve the converged single default-context surface',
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
  assert.deepEqual(
    projectedSnapshotFacts(sidecar.entries),
    liveEffectiveFacts,
    'effective sidecar paths, bytes, lines, and content identity must equal the independent oracle',
  );
  const sidecarValidation = validate(sidecarRecord, { inventory: sidecar });
  assert.equal(
    sidecarValidation.valid,
    true,
    `effective inventory sidecar must equal the independently recomputed candidate: ${JSON.stringify(
      sidecarValidation.findings,
    )}`,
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
