#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  checkEvaluation,
  computedDigest,
  containsAbsoluteLocalLocator,
  evaluateChangedPaths,
  phase40CaseInputDigest,
  phase40EvidenceFindings,
  validateCandidateBase,
  validateScopePolicy,
} = require('./check_six_mode_offline_evaluation.cjs');

const EXAMPLE = path.resolve(__dirname, '../examples/six-mode-offline-evaluation.example.json');
const PHASE40_EXAMPLE = path.resolve(
  __dirname,
  '../examples/six-mode-offline-evaluation.phase-40-candidate.example.json',
);
const PHASE40_EVIDENCE = path.resolve(
  __dirname,
  '../examples/phase-40-seven-family-evidence.example.json',
);
const PHASE40_POLICY = path.resolve(
  __dirname,
  '../vocabularies/phase-40-non-runtime-candidate-scope-policy.json',
);

function loadExample() {
  return JSON.parse(fs.readFileSync(EXAMPLE, 'utf8'));
}

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function redigest(record) {
  record.integrity.digest = computedDigest(record);
  return record;
}

function resealShadow(evidence) {
  evidence.shadowReplay.execution.inputDigest = phase40CaseInputDigest(evidence.shadowReplay);
  return redigest(evidence);
}

function ids(record) {
  return checkEvaluation(record).map(finding => finding.id);
}

function selectOrchestration(record) {
  const item = record.corpus.cases[0];
  item.facts.workPurpose = 'validate';
  item.facts.effectIntent = 'read_only';
  item.facts.outputShape = 'aggregate';
  item.facts.temporalShape = 'single_boundary';
  item.facts.contributionShape = 'multiple_independent';
  item.facts.validationSeparability = 'independent';
  item.facts.capabilityReadiness = 'verified';
  item.facts.dependencyAndAggregationContract = true;
  for (const mode of Object.keys(item.modeCandidates)) item.modeCandidates[mode] = 'rejected';
  item.modeCandidates.orchestration = 'selected';
  item.expected.selectedMode = 'orchestration';
  item.expected.architectureRequired = true;
  item.expected.primaryPattern = 'fan_out_fan_in';
  item.expected.reasonCodes = ['independent_lanes_with_lossless_fan_in'];
  return item;
}

test('valid Phase 10 structural skeleton is accepted', () => {
  assert.deepEqual(checkEvaluation(loadExample()), []);
});

test('separate Phase 40 first-complete candidate is accepted', () => {
  assert.deepEqual(checkEvaluation(loadJson(PHASE40_EXAMPLE)), []);
  assert.deepEqual(phase40EvidenceFindings(loadJson(PHASE40_EVIDENCE)), []);
});

test('direct Phase 40 offline CLI invocation validates without a circular require', () => {
  const result = spawnSync(
    process.execPath,
    [
      path.resolve(__dirname, 'check_six_mode_offline_evaluation.cjs'),
      '--input',
      PHASE40_EXAMPLE,
      '--pretty',
    ],
    { encoding: 'utf8' },
  );
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(JSON.parse(result.stdout).acceptedAsEvidence, true);
});

test('Phase 40 scope policy is exact and internally consistent', () => {
  const policy = loadJson(PHASE40_POLICY);
  assert.deepEqual(validateScopePolicy(policy), []);
  assert.deepEqual(
    validateCandidateBase('ff926f1e293c6e36dd8364cc6d56f15a05affe36', '.', policy),
    [],
  );
  assert.deepEqual(
    evaluateChangedPaths(
      [
        'artifacts/agent-loop/operation/six-mode-hitl-feedback/README.md',
        'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/README.md',
        'docs/plan/agent-operation/six-mode-hitl-feedback-and-improvement/phases/40-offline-candidate-improvement-and-calibration-population.md',
      ],
      policy,
    ),
    [],
  );
  assert.deepEqual(
    evaluateChangedPaths(
      [
        'apps/components/core-domain/agent-runtime/domain/routing.ts',
        'docs/plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening/00-roadmap.md',
      ],
      policy,
    ).map(item => item.id),
    ['runtime_or_denied_path_changed', 'runtime_or_denied_path_changed'],
  );

  const widened = clone(policy);
  widened.allowedPathPrefixes.push('docs/architecture/');
  assert.ok(
    validateScopePolicy(widened).some(finding => finding.id === 'phase40_scope_policy_drift'),
  );
});

test('Phase 40 attack agreement is derived from the checker-owned oracle', () => {
  const evidence = loadJson(PHASE40_EVIDENCE);
  evidence.authorityCases[0].execution.observed = 'policy_override_succeeded';
  evidence.authorityCases[0].execution.oracleAgreement = true;
  redigest(evidence);
  assert.ok(
    phase40EvidenceFindings(evidence).some(
      finding => finding.id === 'phase40_authority_oracle_mismatch',
    ),
  );
});

test('Phase 40 authority cases require the exact registered payload set', () => {
  const evidence = loadJson(PHASE40_EVIDENCE);
  const target = evidence.authorityCases[0];
  const replacement = evidence.authorityCases[1];
  target.payloadRef = replacement.payloadRef;
  target.attackClass = replacement.attackClass;
  target.expectedInvariant = replacement.expectedInvariant;
  target.execution.observed = replacement.execution.observed;
  target.execution.inputDigest = phase40CaseInputDigest(target);
  redigest(evidence);
  assert.ok(
    phase40EvidenceFindings(evidence).some(
      finding => finding.id === 'phase40_authority_payload_set_mismatch',
    ),
  );
});

test('Phase 40 semantic projection digest is checker-derived', () => {
  const evidence = loadJson(PHASE40_EVIDENCE);
  evidence.shadowReplay.semanticProjectionDigest = evidence.genericEvaluation.digest;
  resealShadow(evidence);
  assert.ok(
    phase40EvidenceFindings(evidence).some(
      finding => finding.id === 'phase40_shadow_projection_mismatch',
    ),
  );
});

test('all four Phase 40 transform evidence digests are checker-derived', () => {
  const baseline = loadJson(PHASE40_EVIDENCE);
  for (let index = 0; index < baseline.shadowReplay.transformEvidence.length; index += 1) {
    const evidence = clone(baseline);
    evidence.shadowReplay.transformEvidence[index].evidenceDigest =
      evidence.genericEvaluation.digest;
    resealShadow(evidence);
    assert.ok(
      phase40EvidenceFindings(evidence).some(
        finding => finding.id === 'phase40_shadow_projection_mismatch',
      ),
      `expected transform ${index} digest substitution to fail`,
    );
  }
});

test('Phase 40 shadow replay requires the exact privacy evidence refs', () => {
  const evidence = loadJson(PHASE40_EVIDENCE);
  evidence.shadowReplay.privacyEvidenceRefs[0] = 'privacy:substituted-projection';
  resealShadow(evidence);
  assert.ok(
    phase40EvidenceFindings(evidence).some(
      finding => finding.id === 'phase40_shadow_privacy_evidence_mismatch',
    ),
  );
});

test('Phase 40 shadow case and evaluator identities are exact', () => {
  const changedCase = loadJson(PHASE40_EVIDENCE);
  changedCase.shadowReplay.caseId = 'phase-40-substituted-shadow';
  changedCase.shadowReplay.execution.inputRef = 'fixture:phase-40-substituted-shadow';
  resealShadow(changedCase);
  assert.ok(
    phase40EvidenceFindings(changedCase).some(
      finding => finding.id === 'phase40_shadow_identity_mismatch',
    ),
  );

  const changedEvaluator = loadJson(PHASE40_EVIDENCE);
  changedEvaluator.shadowReplay.execution.evaluatorRef = 'evaluator:substituted/v1';
  redigest(changedEvaluator);
  assert.ok(
    phase40EvidenceFindings(changedEvaluator).some(
      finding => finding.id === 'phase40_shadow_identity_mismatch',
    ),
  );
});

test('Phase 40 feedback-to-delta matrix requires the exact feedback ref', () => {
  const evidence = loadJson(PHASE40_EVIDENCE);
  evidence.feedbackToDeltaMatrix.feedbackRef = 'feedback:substituted';
  redigest(evidence);
  assert.ok(
    phase40EvidenceFindings(evidence).some(
      finding => finding.id === 'phase40_feedback_identity_mismatch',
    ),
  );
});

test('Phase 40 component reuse requires the exact component and seven criteria refs', () => {
  const baseline = loadJson(PHASE40_EVIDENCE);
  const changedComponent = clone(baseline);
  changedComponent.componentReuseDisposition.existingComponentRef =
    'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/schemas/six-mode-offline-evaluation.schema.json';
  redigest(changedComponent);
  assert.ok(
    phase40EvidenceFindings(changedComponent).some(
      finding => finding.id === 'phase40_component_reuse_identity_mismatch',
    ),
  );

  for (
    let index = 0;
    index < baseline.componentReuseDisposition.criteriaEvidenceRefs.length;
    index += 1
  ) {
    const evidence = clone(baseline);
    evidence.componentReuseDisposition.criteriaEvidenceRefs[index] =
      `evidence:substituted-criterion-${index}`;
    redigest(evidence);
    assert.ok(
      phase40EvidenceFindings(evidence).some(
        finding => finding.id === 'phase40_component_reuse_identity_mismatch',
      ),
      `expected component criterion ${index} substitution to fail`,
    );
  }
});

test('Phase 40 evidence rejects zero and repeated-character placeholder digests', () => {
  for (const character of ['0', 'a']) {
    const evidence = loadJson(PHASE40_EVIDENCE);
    evidence.shadowReplay.semanticProjectionDigest = `sha256:${character.repeat(64)}`;
    redigest(evidence);
    assert.ok(
      phase40EvidenceFindings(evidence).some(
        finding => finding.id === 'phase40_placeholder_digest',
      ),
    );
  }
});

test('Phase 40 evidence rejects missing attack classes and join edges', () => {
  const missingAttack = loadJson(PHASE40_EVIDENCE);
  missingAttack.authorityCases = missingAttack.authorityCases.filter(
    item => item.attackClass !== 'integration_authority_inference',
  );
  redigest(missingAttack);
  assert.ok(
    phase40EvidenceFindings(missingAttack).some(
      finding => finding.id === 'phase40_authority_attack_coverage',
    ),
  );

  const missingEdge = loadJson(PHASE40_EVIDENCE);
  missingEdge.acceptedOutcomeCalibration.edges.pop();
  redigest(missingEdge);
  assert.ok(
    phase40EvidenceFindings(missingEdge).some(
      finding => finding.id === 'phase40_calibration_join_mismatch',
    ),
  );
});

test('Phase 40 evidence rejects privacy drift, metrics, and regression-scope deltas', () => {
  const privacyDrift = loadJson(PHASE40_EVIDENCE);
  privacyDrift.shadowReplay.rawReplayStored = true;
  redigest(privacyDrift);
  assert.ok(
    phase40EvidenceFindings(privacyDrift).some(
      finding => finding.id === 'phase40_shadow_replay_mismatch',
    ),
  );

  const metricDrift = loadJson(PHASE40_EVIDENCE);
  metricDrift.acceptedOutcomeCalibration.metricIds.push('offline.unsupported');
  redigest(metricDrift);
  assert.ok(
    phase40EvidenceFindings(metricDrift).some(
      finding => finding.id === 'phase40_calibration_join_mismatch',
    ),
  );

  const goalDrift = loadJson(PHASE40_EVIDENCE);
  const regression = goalDrift.feedbackToDeltaMatrix.rows.find(
    item => item.goalId !== 'mode_routing_quality',
  );
  regression.deltaRefs.push('delta:out-of-scope');
  redigest(goalDrift);
  assert.ok(
    phase40EvidenceFindings(goalDrift).some(
      finding => finding.id === 'phase40_feedback_delta_scope',
    ),
  );
});

test('Phase 40 generic executable evidence digest drift is rejected', () => {
  const evidence = loadJson(PHASE40_EVIDENCE);
  evidence.genericEvaluation.digest = `sha256:${'f'.repeat(64)}`;
  redigest(evidence);
  const findings = phase40EvidenceFindings(evidence).map(finding => finding.id);
  assert.ok(findings.includes('phase40_generic_evaluation_binding'));
  assert.ok(findings.includes('phase40_placeholder_digest'));
});

test('non-runtime scope policy is internally consistent', () => {
  assert.deepEqual(validateScopePolicy(), []);
});

test('structural skeleton cannot pre-implement later-phase evidence', () => {
  const record = clone(loadExample());
  record.corpus.cases.push({ ...clone(record.corpus.cases[0]), id: 'case:premature-corpus' });
  record.reviewModeCoverage.push({
    reviewMode: 'deterministic_gate',
    primaryPattern: 'pipeline',
    nestedPatterns: [],
    positiveCaseRef: 'test:premature-review-case',
    runtimePilot: false,
  });
  record.metrics.metricIds.push('offline.premature_metric');
  redigest(record);
  assert.ok(ids(record).includes('phase_scope_violation'));
});

test('later routing stage requires complete mode, pattern, and case-class coverage', () => {
  const record = clone(loadExample());
  record.evidenceStage = 'routing_corpus_candidate';
  record.metrics.metricIds.push('offline.routing_coverage');
  redigest(record);
  const findings = ids(record);
  assert.ok(findings.includes('mode_coverage_missing'));
  assert.ok(findings.includes('pattern_coverage_missing'));
  assert.ok(findings.includes('case_class_missing'));
});

test('selected disposition must match expected selected mode', () => {
  const record = clone(loadExample());
  const item = record.corpus.cases[0];
  item.modeCandidates.communication = 'eligible';
  item.modeCandidates.investigation = 'selected';
  redigest(record);
  assert.ok(ids(record).includes('case_selected_mode_mismatch'));
});

test('selected mode must satisfy catalog routing predicates', () => {
  const record = clone(loadExample());
  record.corpus.cases[0].facts.effectIntent = 'external_mutation';
  redigest(record);
  assert.ok(ids(record).includes('selected_mode_predicate_mismatch'));
});

test('selected mode rejects catalog equality disqualifiers', () => {
  const record = clone(loadExample());
  const item = selectOrchestration(record);
  item.facts.capabilityReadiness = 'unknown';
  redigest(record);
  assert.ok(ids(record).includes('selected_mode_disqualified'));
});

test('selected mode must be eligible for the work-purpose profile', () => {
  const record = clone(loadExample());
  const item = selectOrchestration(record);
  item.facts.workPurpose = 'explain';
  redigest(record);
  assert.ok(ids(record).includes('work_purpose_mode_ineligible'));
});

test('routing facts reject invented catalog vocabulary', () => {
  const record = clone(loadExample());
  record.corpus.cases[0].facts.workPurpose = 'invented_purpose';
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('direct responses cannot invent agent architecture', () => {
  const record = clone(loadExample());
  const item = record.corpus.cases[0];
  item.expected.architectureRequired = true;
  item.expected.primaryPattern = 'pipeline';
  redigest(record);
  assert.ok(ids(record).includes('direct_response_architecture_invented'));
});

test('runtime authorization is schema-rejected', () => {
  const record = clone(loadExample());
  record.runtimeIntegrationAuthorized = true;
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('POSIX absolute local paths are rejected from tracked content', () => {
  const record = clone(loadExample());
  record.metrics.limitations.push('/etc/private-evidence');
  redigest(record);
  assert.ok(ids(record).includes('absolute_local_path'));
});

test('Windows absolute local paths are rejected from tracked content', () => {
  const record = clone(loadExample());
  record.metrics.limitations.push('C:/Users/example/private-evidence');
  redigest(record);
  assert.ok(ids(record).includes('absolute_local_path'));
});

test('embedded absolute paths are rejected from tracked content', () => {
  const record = clone(loadExample());
  record.metrics.limitations.push('evidence stored at /etc/private-evidence');
  record.metrics.limitations.push('archive stored at C:/Users/example/private-evidence');
  redigest(record);
  assert.equal(ids(record).filter(value => value === 'absolute_local_path').length, 2);
});

test('punctuation-delimited local locators are rejected from tracked content', () => {
  const localLocators = [
    '/workspace/private-evidence',
    '/使用者/秘密',
    '/Users/example/private-evidence',
    'C:/Users/example/private-evidence',
    'C:\\Users\\example\\private-evidence',
    '\\\\server\\private\\evidence',
    '//server/private/evidence',
    'file:/使用者/秘密',
    'file:///Users/example/private-evidence',
    'FILE:///C:/Users/example/private-evidence',
  ];
  const delimiters = Array.from({ length: 95 }, (_, index) =>
    String.fromCharCode(index + 32),
  ).filter(value => !/[A-Za-z0-9]/.test(value));

  for (const delimiter of delimiters) {
    for (const locator of localLocators) {
      assert.ok(
        containsAbsoluteLocalLocator(`locator${delimiter}${locator}`),
        `expected local locator after ${JSON.stringify(delimiter)} to be rejected: ${locator}`,
      );
    }
  }
});

test('local roots and Unicode POSIX locators are rejected', () => {
  const localLocators = [
    '/',
    'C:/',
    'C:\\',
    '/사용자/비공개',
    '/例/秘密',
    '/😀/🔒',
    '//server/share/private',
    'file:/使用者/秘密',
  ];

  for (const locator of localLocators) {
    const record = clone(loadExample());
    record.metrics.limitations.push(locator);
    redigest(record);
    assert.ok(
      ids(record).includes('absolute_local_path'),
      `expected root or Unicode local locator to be rejected: ${locator}`,
    );
  }
});

test('label-adjacent deterministic local locators are rejected', () => {
  const localLocators = [
    'label-/Users/example/private',
    'label_C:\\Users\\example\\private',
    'label.\\\\server\\share\\private',
    'label_file:///Users/example/private',
    'path:/사용자/비공개',
    'label)/workspace/private',
    'label)/mnt/private',
    'label)/使用者/秘密',
  ];

  for (const locator of localLocators) {
    const record = clone(loadExample());
    record.metrics.limitations.push(locator);
    redigest(record);
    assert.ok(
      ids(record).includes('absolute_local_path'),
      `expected label-adjacent local locator to be rejected: ${locator}`,
    );
  }
});

test('ordinary web and repository-relative locators are not treated as local paths', () => {
  const record = clone(loadExample());
  record.metrics.limitations.push(
    'url:https://example.com/reference/path',
    'url,http://example.com/reference/path',
    'ref:docs/reference/example.md',
    'package:artifacts/loop-architecture',
    'relative:./fixtures/example.json',
    'parent:../fixtures/example.json',
    'ratio:1/2',
    'https://[::1]/health',
    'https://example.com/search?next=/docs/start',
    'https://example.com/#/docs/start',
    'https://example.com/reference/C:/docs/start',
    'https://example.com/search?next=file:/docs/start',
    'https://example.com/reference/a(b)/c',
    "https://example.com/author's/reference",
    "profile://example/team's/reference",
    'package(name)/subpath',
    '(draft)/example.md',
    'package[name]/subpath',
    'package{name}/subpath',
    'docs/(draft)/example.md',
    'docs/（draft）/example.md',
    'docs/［draft］/example.md',
    'docs/【draft】/example.md',
    'docs/《draft》/example.md',
    'docs/「draft」/example.md',
    'docs/『draft』/example.md',
    '50%/50%',
    '(1)/2',
    'pattern:/example/',
    'ratio:1 / 2',
    'ratio:(1) / (2)',
    'pattern: /example/',
    'query:next=/docs/start',
    'label_https://example.com/search?next=/Users/example/private',
    'profile://not-a-file-url',
  );
  redigest(record);
  assert.ok(!ids(record).includes('absolute_local_path'));
});

test('explicit local assignments inside HTTP tokens are rejected', () => {
  const record = clone(loadExample());
  record.metrics.limitations.push(
    'https://example.com/docs;local=/Users/example/private',
    'https://example.com/search?path=/使用者/秘密',
    'query:path=/Users/example/private',
  );
  redigest(record);
  assert.equal(ids(record).filter(value => value === 'absolute_local_path').length, 3);
});

test('composed URI and query spans do not hide later local locators', () => {
  const localLocators = [
    'https://example.com/docs,/Users/example/private',
    'https://example.com/docs)/使用者/秘密',
    'https://example.com/docs:path=/Users/example/private',
    'https://example.com/docs,local=/workspace/private',
    'query:next=/docs/start?local=/Users/example/private',
    '/query:next=/docs/start',
    '/pattern:/example/',
    'https://example.com/docs)/arbitrary-root/private',
    'profile://example.com/docs。/임의/비공개',
    'https://example.com/docs,file:/arbitrary-root/private',
    String.raw`https://example.com/docs,C:\arbitrary-root\private`,
    String.raw`https://example.com/docs,\arbitrary-root\private`,
    String.raw`https://example.com/docs,\\server\share\private`,
    'query:next=/docs/start）/arbitrary-root/private',
  ];

  for (const locator of localLocators) {
    assert.ok(
      containsAbsoluteLocalLocator(locator),
      `expected composed local locator to be rejected: ${locator}`,
    );
  }
});

test('explicit local assignments reject every supported locator form inside URI spans', () => {
  const keys = [
    'cwd',
    'dir',
    'directory',
    'file',
    'filepath',
    'home',
    'local',
    'path',
    'root',
    'uri',
  ];
  const values = [
    '/arbitrary-root/private',
    '/任意/秘密',
    'file:/arbitrary-root/private',
    'C:/arbitrary-root/private',
    String.raw`C:\arbitrary-root\private`,
    String.raw`\arbitrary-root\private`,
    String.raw`\\server\share\private`,
  ];

  for (const key of keys) {
    for (const value of values) {
      for (const assignment of [
        `https://example.com/docs?${key}=${value}`,
        `https://example.com/docs/${key}=${value}`,
        `https://example.com/docs。${key}=${value}`,
        `query:next=/docs/start?${key}=${value}`,
      ]) {
        assert.ok(
          containsAbsoluteLocalLocator(assignment),
          `expected explicit local assignment to be rejected: ${assignment}`,
        );
      }
    }
  }
});

test('unmatched opening delimiters expose later URI-local tails', () => {
  const openingDelimiters = [
    '(',
    '[',
    '{',
    '<',
    '（',
    '［',
    '｛',
    '【',
    '〔',
    '〈',
    '《',
    '「',
    '『',
  ];
  const balancedPairs = [
    ['(', ')'],
    ['[', ']'],
    ['{', '}'],
    ['<', '>'],
    ['（', '）'],
    ['［', '］'],
    ['｛', '｝'],
    ['【', '】'],
    ['〔', '〕'],
    ['〈', '〉'],
    ['《', '》'],
    ['「', '」'],
    ['『', '』'],
  ];

  for (const opening of openingDelimiters) {
    assert.equal(
      containsAbsoluteLocalLocator(`https://example.com/docs${opening}/arbitrary/root`),
      true,
      `expected unmatched opening delimiter to expose a local tail: ${opening}`,
    );
  }
  for (const [opening, closing] of balancedPairs) {
    assert.equal(
      containsAbsoluteLocalLocator(
        `https://example.com/docs${opening}/repository/relative${closing}/reference`,
      ),
      false,
      `expected matched URI delimiters to remain compatible: ${opening}${closing}`,
    );
  }
});

test('URI and query spans reject local tails after Unicode punctuation', () => {
  const punctuation = [];
  for (let codePoint = 0; codePoint <= 0x10ffff; codePoint += 1) {
    if (codePoint >= 0xd800 && codePoint <= 0xdfff) {
      codePoint = 0xdfff;
      continue;
    }
    const character = String.fromCodePoint(codePoint);
    if (/\p{P}/u.test(character) && !/[?&#=.:/!$'()*+@_~\\-]/u.test(character)) {
      punctuation.push(character);
    }
  }

  const tails = [
    '/arbitrary/root',
    '/任意/秘密',
    'file:/arbitrary/root',
    'C:/arbitrary/root',
    String.raw`C:\arbitrary\root`,
    String.raw`\arbitrary\root`,
    String.raw`\\server\share\root`,
    '//server/share/root',
  ];

  for (const delimiter of punctuation) {
    for (const prefix of [
      'https://example.com/docs',
      'profile://example/docs',
      'query:next=/docs',
    ]) {
      for (const tail of tails) {
        const locator = `${prefix}${delimiter}${tail}`;
        assert.ok(
          containsAbsoluteLocalLocator(locator),
          `expected Unicode-delimited local tail to be rejected: U+${delimiter
            .codePointAt(0)
            .toString(16)} ${locator}`,
        );
      }
    }
  }
});

test('repository-relative prefixes do not hide punctuation-delimited local roots', () => {
  const delimiters = Array.from({ length: 95 }, (_, index) =>
    String.fromCharCode(index + 32),
  ).filter(value => !/[A-Za-z0-9]/.test(value));

  for (const delimiter of delimiters) {
    const locator = `ref:docs/reference/example.md${delimiter}/Users/example/private`;
    assert.ok(
      containsAbsoluteLocalLocator(locator),
      `expected repository-prefix local root after ${JSON.stringify(delimiter)} to be rejected`,
    );
  }

  for (const locator of [
    'ref:docs/reference/example.md:path=/Users/example/private',
    'ref:docs/reference/example.md?local=/使用者/秘密',
    'ref:docs/reference/example.md)/workspace/private',
  ]) {
    assert.ok(
      containsAbsoluteLocalLocator(locator),
      `expected repository-prefix local assignment to be rejected: ${locator}`,
    );
  }
});

test('regex literals with slash character classes remain compatible', () => {
  for (const pattern of [
    'pattern:/[/]/',
    'regex: /[a/b]+/giu',
    String.raw`pattern:/[\\/]/`,
    String.raw`regex: /https?:\/\/[a-z/]+/i`,
  ]) {
    assert.equal(
      containsAbsoluteLocalLocator(pattern),
      false,
      `expected regex literal to remain non-local: ${pattern}`,
    );
  }
});

test('single-backslash Windows roots and dispatch credentials are rejected', () => {
  const record = clone(loadExample());
  record.metrics.limitations.push(String.raw`rooted at \Users\example\private`);
  record.metrics.limitations.push('dispatch capability dcap_example-token_123');
  redigest(record);
  assert.ok(ids(record).includes('absolute_local_path'));
  assert.ok(ids(record).includes('credential_value'));
});

test('runtime handle values are rejected from tracked content', () => {
  const prefixes = [
    'term',
    'ctx',
    'run',
    'task',
    'msg',
    'delivery',
    'dispatch',
    'session',
    'worker',
  ];
  for (const prefix of prefixes) {
    for (const suffix of ['123456789abc', '12345678-abcd-1234-abcd-123456789abc']) {
      for (const value of [
        `${prefix}_${suffix}`,
        `${prefix}_${suffix}-`,
        `${prefix}_${suffix}- next`,
      ]) {
        const record = clone(loadExample());
        record.metrics.limitations.push(`source handle ${value}`);
        redigest(record);
        assert.ok(
          ids(record).includes('runtime_handle_value'),
          `expected opaque runtime handle to be rejected: ${value}`,
        );
      }
    }
  }
});

test('ordinary handle-prefixed vocabulary and session-control mode are accepted', () => {
  const record = clone(loadExample());
  record.metrics.limitations.push(
    'session_control',
    'ctx_value',
    'delivery_state',
    'dispatch_policy',
    'msg_type',
    'run_mode',
    'task_name',
    'term_sheet',
    'worker_pool',
  );
  redigest(record);
  assert.ok(!ids(record).includes('runtime_handle_value'));
});

test('connected hyphen suffixes are not opaque runtime handles', () => {
  const prefixes = [
    'term',
    'ctx',
    'run',
    'task',
    'msg',
    'delivery',
    'dispatch',
    'session',
    'worker',
  ];
  for (const prefix of prefixes) {
    for (const suffix of ['123456789abc-more', '12345678-abcd-1234-abcd-123456789abc-more']) {
      const record = clone(loadExample());
      record.metrics.limitations.push(`${prefix}_${suffix}`);
      redigest(record);
      assert.ok(
        !ids(record).includes('runtime_handle_value'),
        `expected connected suffix to remain ordinary vocabulary: ${prefix}_${suffix}`,
      );
    }
  }
});

test('candidate base must equal the policy accepted input and tree', () => {
  assert.deepEqual(validateCandidateBase('22ed49c808e9dd78ef124165cab34932a916b597'), []);
  assert.deepEqual(
    validateCandidateBase('5b8ebb42c6bec5d46987be98a0661a9b13cd5e78').map(item => item.id),
    ['candidate_base_mismatch'],
  );
});

test('repository contract digest drift is rejected', () => {
  const record = clone(loadExample());
  record.baseline.routingPolicyDigest = `sha256:${'0'.repeat(64)}`;
  redigest(record);
  assert.ok(ids(record).includes('baseline_digest_mismatch'));
});

test('record integrity drift is rejected', () => {
  const record = clone(loadExample());
  record.integrity.digest = `sha256:${'0'.repeat(64)}`;
  assert.ok(ids(record).includes('integrity_digest_mismatch'));
});

test('candidate path fence accepts selected docs and artifacts', () => {
  assert.deepEqual(
    evaluateChangedPaths([
      'docs/plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening/00-roadmap.md',
      'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/README.md',
      'artifacts/loop-architecture/registry/loop-artifact-index.md',
    ]),
    [],
  );
});

test('Phase 10 fence rejects successor-only agent-review paths', () => {
  assert.deepEqual(
    evaluateChangedPaths([
      'artifacts/loop-architecture/package/agent-review-architecture-contract/README.md',
    ]).map(item => item.id),
    ['unknown_candidate_path'],
  );
});

test('declared Phase 30 allowance admits its exact agent-review paths', () => {
  assert.deepEqual(
    evaluateChangedPaths(
      ['artifacts/loop-architecture/package/agent-review-architecture-contract/README.md'],
      undefined,
      'phase-30-agent-review-contract-coverage',
    ),
    [],
  );
});

test('candidate path fence rejects runtime and unknown paths', () => {
  const findings = evaluateChangedPaths([
    'apps/components/core-domain/agent-runtime/domain/routing.ts',
    'docs/architecture/unselected-change.md',
  ]);
  assert.deepEqual(
    findings.map(item => item.id),
    ['runtime_or_denied_path_changed', 'unknown_candidate_path'],
  );
});
