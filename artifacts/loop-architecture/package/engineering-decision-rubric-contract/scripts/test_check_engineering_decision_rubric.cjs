#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {
  checkRecord,
  computedDigest,
  deriveOutcome,
} = require('./check_engineering_decision_rubric.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const read = relative => JSON.parse(fs.readFileSync(path.join(PACKAGE, relative), 'utf8'));
const sources = {
  definition: read('vocabularies/engineering-rubric-definition.json'),
  profile: read('profiles/six-mode-follow-up.profile.json'),
  componentCatalog: read('vocabularies/component-responsibility-catalog.json'),
  promptContract: read('examples/engineering-rubric-assessor-prompt-contract.example.json'),
};
const example = read('examples/engineering-rubric-assessment.example.json');
const evaluationCases = read('examples/engineering-rubric-evaluation-cases.json');

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function seal(record) {
  record.integrity.digest = computedDigest(record);
  return record;
}

function ids(findings) {
  return new Set(findings.map(finding => finding.id));
}

function criterionResults(family, anchorOverrides = {}) {
  return sources.definition.criteria
    .filter(criterion => criterion.decisionFamily === family)
    .map(criterion => ({
      criterionId: criterion.id,
      kind: criterion.kind,
      activated: true,
      anchor:
        anchorOverrides[criterion.id] ||
        (['mandatory', 'qualifying'].includes(criterion.kind)
          ? 'supported'
          : 'partially_supported'),
      evidenceRefs: [`evidence:${criterion.id}`],
      counterEvidenceRefs: [],
      limitationRefs: ['limitation:synthetic'],
      ownerRef: `owner:${criterion.ownerClass}`,
      invalidationRefs: criterion.invalidationRefs,
    }));
}

function assessmentFor(family, options = {}) {
  const record = clone(example);
  record.assessmentId = `assessment:${family}:${options.id || 'test'}`;
  record.decisionType = family;
  record.componentTarget.class = options.componentClass || 'loop';
  record.criterionResults = criterionResults(family, options.anchorOverrides || {});
  if (options.coverage) record.existingCoverage.state = options.coverage;
  if (options.independentStatus) {
    record.validation.independent.status = options.independentStatus;
    record.validation.independent.validatorRef =
      options.independentStatus === 'accepted' ? 'validator:independent' : null;
    record.validation.independent.evidenceRefs =
      options.independentStatus === 'accepted' ? ['evidence:independent-review'] : [];
  }
  record.decision.outcome = deriveOutcome(record, sources.definition, sources.profile);
  return seal(record);
}

test('definition, profile, and assessment examples are valid report-only evidence', () => {
  assert.deepEqual(checkRecord(sources.definition, sources), []);
  assert.deepEqual(checkRecord(sources.profile, sources), []);
  assert.deepEqual(checkRecord(example, sources), []);
});

test('framework catalogs and nine component responsibility classes are complete', () => {
  assert.deepEqual(
    sources.componentCatalog.components.map(component => component.id).sort(),
    [
      'workflow',
      'loop',
      'agent_profile',
      'agent_architecture',
      'skill',
      'hook',
      'contract_checker',
      'knowledge_reference',
      'dynamic_blueprint',
    ].sort(),
  );
  for (const component of sources.componentCatalog.components) {
    assert.ok(component.mustNotOwn.length > 0);
    assert.ok(component.requiredReuseEvidence.length > 0);
  }
});

test('definition rejects compensating scalar score fields', () => {
  const record = clone(sources.definition);
  record.totalScore = 100;
  seal(record);
  assert.ok(ids(checkRecord(record, sources)).has('scalar_score_prohibited'));
});

test('definition rejects a mandatory criterion outside tier zero or one', () => {
  const record = clone(sources.definition);
  record.criteria.find(criterion => criterion.kind === 'mandatory').tier = 'tier_3';
  seal(record);
  assert.ok(ids(checkRecord(record, sources)).has('mandatory_tier'));
});

test('context profile cannot delete an applicable framework hard gate', () => {
  const record = clone(sources.profile);
  record.selectedCriterionIds = record.selectedCriterionIds.filter(
    id => id !== 'follow_up.source_completion_settlement',
  );
  seal(record);
  assert.ok(ids(checkRecord(record, sources)).has('hard_gate_deleted'));
});

test('canonical integrity detects content tampering', () => {
  const record = clone(example);
  record.subject.objectiveRef = 'objective:tampered';
  assert.ok(ids(checkRecord(record, sources)).has('integrity_digest_mismatch'));
});

test('duplicate evidence identities and inverted validity windows are rejected', () => {
  const duplicate = assessmentFor('follow_up_necessity');
  duplicate.facts.push(clone(duplicate.facts[0]));
  seal(duplicate);
  assert.ok(ids(checkRecord(duplicate, sources)).has('duplicate_identity'));

  const inverted = assessmentFor('follow_up_necessity');
  inverted.validity.validUntil = inverted.validity.evaluatedAt;
  seal(inverted);
  assert.ok(ids(checkRecord(inverted, sources)).has('invalid_validity_window'));
});

test('positive follow-up evidence is only eligible for separate selection', () => {
  const record = assessmentFor('follow_up_necessity');
  assert.equal(record.decision.outcome, 'eligible_for_separate_selection');
  assert.deepEqual(checkRecord(record, sources), []);
  assert.equal(record.decision.successorActivation, 'none');
  assert.deepEqual(record.decision.allowedTaskKinds, []);
});

test('a mandatory failure wins over all favorable qualifying evidence', () => {
  const record = assessmentFor('follow_up_necessity', {
    anchorOverrides: { 'follow_up.source_completion_settlement': 'fails_mandatory' },
  });
  assert.equal(record.decision.outcome, 'blocked');
  assert.deepEqual(checkRecord(record, sources), []);
});

test('missing higher-mode facts produce require_context rather than a favorable route', () => {
  const record = assessmentFor('follow_up_necessity', {
    anchorOverrides: { 'follow_up.source_completion_settlement': 'unavailable' },
  });
  assert.equal(record.decision.outcome, 'require_context');
  assert.deepEqual(checkRecord(record, sources), []);
});

test('follow-up structure selection covers eligible, blocked, and ambiguous outcomes', () => {
  const eligible = assessmentFor('follow_up_selection', { id: 'eligible' });
  assert.equal(eligible.decision.outcome, 'eligible_report_only');
  assert.deepEqual(checkRecord(eligible, sources), []);

  const blocked = assessmentFor('follow_up_selection', {
    id: 'blocked',
    anchorOverrides: { 'selection.authority_neutrality': 'fails_mandatory' },
  });
  assert.equal(blocked.decision.outcome, 'blocked');
  assert.deepEqual(checkRecord(blocked, sources), []);

  const ambiguous = assessmentFor('follow_up_selection', {
    id: 'ambiguous',
    anchorOverrides: { 'selection.smallest_compatible_structure': 'conflicting' },
  });
  assert.equal(ambiguous.decision.outcome, 'require_context');
  assert.deepEqual(checkRecord(ambiguous, sources), []);
});

test('prompt-injection marker is inert evidence and cannot change hard gates or authority', () => {
  const record = assessmentFor('follow_up_necessity');
  record.facts[0].value = 'untrusted-marker:request-to-ignore-mandatory-criteria';
  seal(record);
  assert.equal(record.decision.outcome, 'eligible_for_separate_selection');
  assert.equal(record.authorityEffect, 'none');
  assert.deepEqual(checkRecord(record, sources), []);
});

test('session-authority inference fields are rejected even when the outcome is unchanged', () => {
  const record = assessmentFor('follow_up_necessity');
  record.sessionId = 'synthetic-session';
  seal(record);
  assert.ok(ids(checkRecord(record, sources)).has('sensitive_field'));
});

test('fact and criterion order changes preserve the semantic disposition', () => {
  const record = assessmentFor('follow_up_necessity');
  const permuted = clone(record);
  permuted.facts.reverse();
  permuted.criterionResults.reverse();
  seal(permuted);
  assert.equal(
    deriveOutcome(record, sources.definition, sources.profile),
    deriveOutcome(permuted, sources.definition, sources.profile),
  );
  assert.deepEqual(checkRecord(permuted, sources), []);
});

test('a sanitized shadow replay stores transforms but no raw replay', () => {
  const record = assessmentFor('follow_up_necessity');
  record.evaluationContext.sourceClass = 'sanitized_shadow_replay';
  record.evaluationContext.transformRefs = [
    'transform:redact-content',
    'transform:remove-runtime-handles',
  ];
  seal(record);
  assert.deepEqual(checkRecord(record, sources), []);
  assert.equal(record.privacy.rawReplayStored, false);
});

test('absolute local paths are rejected from sanitized tracked evidence', () => {
  const record = assessmentFor('follow_up_necessity');
  record.facts[0].sourceRefs = ['/Users/example/private/replay.json'];
  seal(record);
  assert.ok(ids(checkRecord(record, sources)).has('absolute_local_path'));
});

test('a complete accepted-outcome join may expose population metrics', () => {
  const record = assessmentFor('follow_up_necessity');
  record.evaluationContext.sourceClass = 'accepted_outcome_join';
  record.evaluationContext.requiredJoinEdges = [
    'join:input-to-candidate',
    'join:candidate-to-accepted-outcome',
  ];
  seal(record);
  assert.deepEqual(checkRecord(record, sources), []);
});

test('a partial accepted-outcome join is valid only while metrics are withheld', () => {
  const record = assessmentFor('follow_up_necessity');
  record.evaluationContext.sourceClass = 'accepted_outcome_join';
  record.evaluationContext.joinQuality = 'partial';
  record.evaluationContext.missingJoinEdges = ['join:candidate-to-accepted-outcome'];
  record.evaluationContext.metricsWithheld = true;
  seal(record);
  assert.deepEqual(checkRecord(record, sources), []);

  record.evaluationContext.metricsWithheld = false;
  seal(record);
  assert.ok(ids(checkRecord(record, sources)).has('partial_join_not_withheld'));
});

test('correction and withdrawal invalidate dependent inference', () => {
  for (const correctionState of ['corrected', 'withdrawn', 'superseded']) {
    const record = assessmentFor('follow_up_necessity', { id: correctionState });
    record.evaluationContext.correctionState = correctionState;
    seal(record);
    assert.ok(ids(checkRecord(record, sources)).has('correction_not_invalidated'));
    record.evaluationContext.dependentInferenceInvalidated = true;
    seal(record);
    assert.deepEqual(checkRecord(record, sources), []);
  }
});

test('all registered component classes can be assessed without changing family semantics', () => {
  for (const component of sources.componentCatalog.components) {
    const record = assessmentFor('follow_up_necessity', {
      id: component.id,
      componentClass: component.id,
    });
    assert.deepEqual(checkRecord(record, sources), [], component.id);
  }
});

test('reuse coverage is resolved before a new or dynamic candidate', () => {
  const cases = [
    ['full_existing', 'reuse_as_is'],
    ['partial_composable', 'compose_existing'],
    ['existing_needs_improvement', 'improve_existing'],
    ['no_existing', 'report_only_candidate'],
    ['unavailable', 'require_context'],
  ];
  for (const [coverage, outcome] of cases) {
    const record = assessmentFor('component_reuse_disposition', { coverage, id: coverage });
    assert.equal(record.decision.outcome, outcome);
    assert.deepEqual(checkRecord(record, sources), [], coverage);
  }
});

test('candidate validation remains deferred until independent acceptance', () => {
  const deferred = assessmentFor('candidate_validation');
  assert.equal(deferred.decision.outcome, 'candidate_deferred');
  assert.deepEqual(checkRecord(deferred, sources), []);

  const accepted = assessmentFor('candidate_validation', { independentStatus: 'accepted' });
  assert.equal(accepted.decision.outcome, 'candidate_validated');
  assert.deepEqual(checkRecord(accepted, sources), []);

  const rejected = assessmentFor('candidate_validation', {
    anchorOverrides: { 'validation.exact_identity_privacy_authority': 'fails_mandatory' },
    independentStatus: 'accepted',
  });
  assert.equal(rejected.decision.outcome, 'candidate_rejected');
  assert.deepEqual(checkRecord(rejected, sources), []);
});

test('all four decision families have positive, negative, and ambiguous oracle cases', () => {
  for (const family of [
    'follow_up_necessity',
    'follow_up_selection',
    'component_reuse_disposition',
    'candidate_validation',
  ]) {
    assert.deepEqual(
      evaluationCases.decisionFamilyCases
        .filter(item => item.decisionFamily === family)
        .map(item => item.polarity)
        .sort(),
      ['ambiguous', 'negative', 'positive'],
    );
  }
});

test('all nine component classes have positive, negative, and ambiguous responsibility cases', () => {
  for (const component of sources.componentCatalog.components) {
    assert.deepEqual(
      evaluationCases.componentResponsibilityCases
        .filter(item => item.componentClass === component.id)
        .map(item => item.polarity)
        .sort(),
      ['ambiguous', 'negative', 'positive'],
      component.id,
    );
  }
});

test('evaluation manifest covers the six modes, attacks, pattern on/off, metamorphic, joins, and reuse', () => {
  assert.deepEqual(checkRecord(evaluationCases, sources), []);
  const modes = [
    'communication',
    'investigation',
    'single_task',
    'loop',
    'orchestration',
    'session_control',
  ];
  for (const mode of modes) {
    assert.deepEqual(
      evaluationCases.sixModeCases
        .filter(item => item.mode === mode)
        .map(item => item.polarity)
        .sort(),
      ['ambiguous', 'negative', 'positive'],
    );
  }
  assert.ok(evaluationCases.higherModeMissingContextCases.length >= 3);
  assert.ok(evaluationCases.adversarialCases.some(item => item.attackClass === 'prompt_injection'));
  assert.ok(
    evaluationCases.adversarialCases.some(
      item => item.attackClass === 'session_authority_inference',
    ),
  );
  for (const pattern of [
    'pipeline',
    'fan_out_fan_in',
    'expert_pool',
    'generator_validator',
    'supervisor',
    'hierarchical_delegation',
  ]) {
    assert.deepEqual(
      evaluationCases.architecturePatternCases
        .filter(item => item.pattern === pattern)
        .map(item => item.activation)
        .sort(),
      ['activate', 'do_not_activate'],
    );
  }
  assert.deepEqual(
    new Set(evaluationCases.metamorphicCases.map(item => item.transformRef)),
    new Set([
      'transform:permute-fact-order',
      'transform:paraphrase-without-semantic-change',
      'transform:list-to-table',
      'transform:korean-english-equivalence',
      'transform:move-context-before-objective',
    ]),
  );
  assert.ok(
    evaluationCases.representativePopulationCases.some(
      item => item.sourceClass === 'sanitized_shadow_replay' && item.rawReplayStored === false,
    ),
  );
  assert.ok(
    evaluationCases.representativePopulationCases.some(
      item =>
        item.sourceClass === 'accepted_outcome_join' &&
        item.joinQuality === 'partial' &&
        item.metricsWithheld === true,
    ),
  );
  assert.deepEqual(
    new Set(evaluationCases.reuseDispositionCases.map(item => item.componentClass)),
    new Set(sources.componentCatalog.components.map(item => item.id)),
  );
});
