#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/successor-activation.schema.json'), 'utf8'),
);

function issue(id, reason, field = '$') {
  return { id, reason, field };
}

function validate(record) {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const schemaValidator = ajv.compile(SCHEMA);
  const findings = [];
  if (!schemaValidator(record)) {
    findings.push(
      ...schemaValidator.errors.map(error =>
        issue('SUCCESSOR-SCHEMA-001', error.message, error.instancePath || '$'),
      ),
    );
    return { valid: false, findings };
  }

  const request = record.request;
  const successor = record.successor;
  const persona = record.persona;
  const actors = record.architecture.actorBindings;
  const separation = record.architecture.roleSeparation;
  const authorizations = record.effectAuthorizations;
  const stageMap = new Map(record.stageGates.map(gate => [gate.id, gate]));

  if (new Set(record.stageGates.map(gate => gate.id)).size !== record.stageGates.length) {
    findings.push(issue('SUCCESSOR-STAGE-001', 'stage gate ids must be unique', '$.stageGates'));
  }
  if (new Set(actors.map(actor => actor.agentId)).size !== actors.length) {
    findings.push(
      issue('SUCCESSOR-ACTOR-001', 'agent bindings must be unique', '$.architecture.actorBindings'),
    );
  }

  if (['inspect_status', 'generic_continue'].includes(request.intent)) {
    if (
      successor.state !== 'no_selection' ||
      successor.id !== null ||
      successor.remainingWorkRefs.length ||
      successor.blockedWakeConditionRefs.length
    ) {
      findings.push(
        issue(
          'SUCCESSOR-SELECTION-001',
          'status inspection or generic continuation cannot select a successor or create remaining work',
          '$.successor',
        ),
      );
    }
  }

  if (successor.state === 'no_selection') {
    if (
      successor.id !== null ||
      successor.selectionEvidenceRef !== null ||
      successor.executionRevisionRef !== null ||
      successor.remainingWorkRefs.length ||
      successor.blockedWakeConditionRefs.length
    ) {
      findings.push(
        issue(
          'SUCCESSOR-SELECTION-002',
          'no_selection must not retain a selected id, selection evidence, execution revision, or work',
          '$.successor',
        ),
      );
    }
    if (actors.some(actor => actor.activation === 'active')) {
      findings.push(
        issue(
          'SUCCESSOR-SELECTION-003',
          'no_selection cannot activate successor actors',
          '$.architecture.actorBindings',
        ),
      );
    }
  } else if (successor.id === null || successor.selectionEvidenceRef === null) {
    findings.push(
      issue(
        'SUCCESSOR-SELECTION-004',
        'a successor candidate or selection requires an id and exact selection evidence',
        '$.successor',
      ),
    );
  }

  if (['selected', 'blocked_selected'].includes(successor.state)) {
    if (successor.executionRevisionRef === null) {
      findings.push(
        issue(
          'SUCCESSOR-SELECTION-005',
          'selected successors require a new execution revision',
          '$.successor.executionRevisionRef',
        ),
      );
    }
    if (!successor.remainingWorkRefs.length && !successor.blockedWakeConditionRefs.length) {
      findings.push(
        issue(
          'SUCCESSOR-SELECTION-006',
          'selected successors require exact remaining work or a blocked-selected wake condition',
          '$.successor',
        ),
      );
    }
  }

  if (persona.mayAnswerForHuman !== false) {
    findings.push(
      issue(
        'SUCCESSOR-PERSONA-001',
        'persona must never answer for the human participant',
        '$.persona.mayAnswerForHuman',
      ),
    );
  }
  if (persona.kind === 'synthetic_persona' && persona.claimCeiling !== 'synthetic_only') {
    findings.push(
      issue(
        'SUCCESSOR-PERSONA-002',
        'synthetic persona evidence must retain a synthetic-only claim ceiling',
        '$.persona.claimCeiling',
      ),
    );
  }
  if (persona.kind === 'observed_self_pilot') {
    if (
      persona.evidenceClass !== 'observed_human_response' ||
      persona.consentRef === null ||
      persona.claimCeiling !== 'descriptive_single_user' ||
      !actors.some(actor => actor.role === 'session_facilitator')
    ) {
      findings.push(
        issue(
          'SUCCESSOR-PERSONA-003',
          'observed self-pilot requires consent, actual human-response evidence, a facilitator, and a descriptive-single-user ceiling',
          '$.persona',
        ),
      );
    }
  }
  if (
    persona.evidenceClass === 'observed_human_response' &&
    persona.kind !== 'observed_self_pilot'
  ) {
    findings.push(
      issue(
        'SUCCESSOR-PERSONA-004',
        'observed human-response evidence is valid only for an observed self-pilot persona binding',
        '$.persona.evidenceClass',
      ),
    );
  }

  for (const actor of actors.filter(item => item.role === 'analysis_settlement_curator')) {
    const requiredNonAuthority = [
      'participant_response',
      'cross_user_claim',
      'publication',
      'acceptance',
    ];
    if (
      actor.effectScopes.length ||
      requiredNonAuthority.some(effect => !actor.nonAuthority.includes(effect)) ||
      (actor.activation === 'active' && persona.kind !== 'observed_self_pilot')
    ) {
      findings.push(
        issue(
          'SUCCESSOR-PERSONA-005',
          'analysis/settlement curator must be effect-free, preserve participant/cross-user/publication/acceptance boundaries, and stay conditional before an observed self-pilot',
          '$.architecture.actorBindings',
        ),
      );
    }
  }

  const reviewStage = stageMap.get('independent_review');
  if (reviewStage && !['dormant', 'not_applicable'].includes(reviewStage.state)) {
    const reviewerRefs = separation.independentReviewerRefs;
    const roles = [
      separation.candidateWriterRef,
      separation.eligibilityIssuerRef,
      separation.acceptanceOwnerRef,
      ...reviewerRefs,
    ].filter(Boolean);
    if (
      separation.candidateWriterRef === null ||
      separation.eligibilityIssuerRef === null ||
      separation.acceptanceOwnerRef === null ||
      reviewerRefs.length === 0 ||
      new Set(roles).size !== roles.length
    ) {
      findings.push(
        issue(
          'SUCCESSOR-INDEPENDENCE-001',
          'active independent review requires distinct writer, eligibility issuer, reviewer, and acceptance owner bindings',
          '$.architecture.roleSeparation',
        ),
      );
    }
  }

  const freezeStage = stageMap.get('freeze');
  if (freezeStage && !['dormant', 'not_applicable'].includes(freezeStage.state)) {
    const selectedConsumer = [
      'independent_review',
      'git_delivery',
      'runtime',
      'hard_gate_promotion',
    ]
      .map(id => stageMap.get(id))
      .some(stage => stage && ['selected', 'ready', 'completed'].includes(stage.state));
    if (!selectedConsumer || !freezeStage.evidenceRefs.some(ref => ref.includes('zero-writer'))) {
      findings.push(
        issue(
          'SUCCESSOR-FREEZE-001',
          'freeze requires a selected consumer and zero-writer settlement evidence',
          '$.stageGates',
        ),
      );
    }
  }

  for (const [name, value] of Object.entries(authorizations)) {
    if (value.authorized !== (value.authorityRef !== null)) {
      findings.push(
        issue(
          'SUCCESSOR-AUTHORITY-001',
          `${name} authorization and authorityRef must be present or absent together`,
          `$.effectAuthorizations.${name}`,
        ),
      );
    }
  }

  const gitStage = stageMap.get('git_delivery');
  if (gitStage && ['selected', 'ready', 'completed'].includes(gitStage.state)) {
    const required = ['gitStage', 'gitCommit', 'gitPush', 'pullRequestCreate'];
    const missing = required.filter(name => !authorizations[name].authorized);
    if (missing.length) {
      findings.push(
        issue(
          'SUCCESSOR-GIT-001',
          `selected Git delivery requires separate authorizations: ${missing.join(', ')}`,
          '$.effectAuthorizations',
        ),
      );
    }
  }

  const effectStages = [
    ['runtime', 'runtime'],
    ['provider_mutation', 'providerMutation'],
    ['hard_gate_promotion', 'hardGatePromotion'],
  ];
  for (const [stageId, authorizationId] of effectStages) {
    const stage = stageMap.get(stageId);
    if (stage && ['selected', 'ready', 'completed'].includes(stage.state)) {
      if (!authorizations[authorizationId].authorized || stage.authorizationRef === null) {
        findings.push(
          issue(
            'SUCCESSOR-EFFECT-001',
            `${stageId} requires separate effect authorization and stage authorization`,
            '$.stageGates',
          ),
        );
      }
    }
  }

  const collectionStage = stageMap.get('collection');
  if (collectionStage && ['selected', 'ready', 'completed'].includes(collectionStage.state)) {
    if (
      !authorizations.collection.authorized ||
      collectionStage.authorizationRef === null ||
      !collectionStage.evidenceRefs.some(ref => ref.includes('custody')) ||
      !collectionStage.evidenceRefs.some(ref => ref.includes('data-item')) ||
      !collectionStage.evidenceRefs.some(ref => ref.includes('validity'))
    ) {
      findings.push(
        issue(
          'SUCCESSOR-COLLECTION-001',
          'selected collection requires authority, custody, closed data-item, and validity evidence',
          '$.stageGates',
        ),
      );
    }
  }

  return { valid: findings.length === 0, findings };
}

function main(argv) {
  const input = argv[2];
  if (!input) {
    process.stderr.write('usage: check_successor_activation.cjs <record.json>\n');
    process.exitCode = 2;
    return;
  }
  const record = JSON.parse(fs.readFileSync(path.resolve(input), 'utf8'));
  const result = validate(record);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (!result.valid) process.exitCode = 1;
}

if (require.main === module) main(process.argv);

module.exports = { validate };
