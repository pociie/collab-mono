#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validate } = require('./check_engineering_gate.cjs');

const base = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../examples/engineering-gate.example.json'), 'utf8'),
);
const catalog = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../vocabularies/engineering-gate-pattern-catalog.json'),
    'utf8',
  ),
);
const compatibility = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../fixtures/adapter-compatibility-fixtures.json'),
    'utf8',
  ),
);
const copy = () => JSON.parse(JSON.stringify(base));

assert.equal(validate(copy()).valid, true, 'canonical example must pass');
assert.deepEqual(
  catalog.orderFields,
  ['dependencyOrder', 'evaluationOrder', 'schedulePriority', 'conflictPrecedence'],
  'gate catalog must keep semantic, evaluation, scheduling, and conflict orders distinct',
);

const stale = copy();
stale.evaluations[0].candidateDigest = `sha256:${'f'.repeat(64)}`;
assert.equal(validate(stale).valid, false, 'candidate drift must invalidate evaluation');

const priorityOverride = copy();
priorityOverride.evaluations[0].state = 'closed';
assert.equal(
  validate(priorityOverride).valid,
  false,
  'priority cannot retain open aggregate after denial',
);

const authority = copy();
authority.authorityReceipts = [];
assert.equal(validate(authority).valid, false, 'open protected effect needs separate authority');

const cyclic = copy();
cyclic.gateSets[0].members[0].dependencyIds = ['gate-binding:source-effect-r4'];
assert.equal(validate(cyclic).valid, false, 'gate-set dependencies must be acyclic');

const hitl = copy();
hitl.evaluations[1].state = 'routed_to_hitl';
assert.equal(validate(hitl).valid, false, 'HITL routing needs exact request and held aggregate');

const activation = copy();
activation.activationReceipts[0].activationPerformed = true;
assert.equal(validate(activation).valid, false, 'report-only contract cannot activate a successor');

const anyOf = copy();
anyOf.gateSets[0].composition = 'any_of';
assert.equal(validate(anyOf).valid, false, 'any_of needs equivalent-alternative policy');

const validAnyOf = copy();
validAnyOf.gateSets[0].composition = 'any_of';
validAnyOf.gateSets[0].equivalentAlternativePolicyRef = 'policy:equivalent-source-admission';
assert.equal(
  validate(validAnyOf).valid,
  true,
  'any_of may open only with an explicit equivalent-alternative policy',
);

const validQuorum = copy();
validQuorum.gateSets[0].composition = 'quorum';
validQuorum.gateSets[0].quorumPolicyRef = 'policy:independent-source-quorum';
validQuorum.gateSets[0].quorum = {
  requiredOpenCount: 2,
  eligibleBindingIds: ['gate-binding:source-validation-r4', 'gate-binding:source-effect-r4'],
  vetoBindingIds: [],
  competenceEvidenceRefs: ['competence:source-validator', 'competence:effect-validator'],
  independenceEvidenceRefs: ['independence:source-validator', 'independence:effect-validator'],
  memberEvidence: [
    {
      bindingId: 'gate-binding:source-validation-r4',
      evaluationId: 'gate-evaluation:source-validation-r4',
      actorRef: 'actor:source-validator',
      competenceEvidenceRef: 'competence:source-validator',
      competenceEvidenceDigest: `sha256:${'1'.repeat(64)}`,
      independenceEvidenceRef: 'independence:source-validator',
      independenceEvidenceDigest: `sha256:${'2'.repeat(64)}`,
      correlationKey: 'correlation:source-validator-runtime-a',
    },
    {
      bindingId: 'gate-binding:source-effect-r4',
      evaluationId: 'gate-evaluation:source-effect-r4',
      actorRef: 'actor:effect-validator',
      competenceEvidenceRef: 'competence:effect-validator',
      competenceEvidenceDigest: `sha256:${'3'.repeat(64)}`,
      independenceEvidenceRef: 'independence:effect-validator',
      independenceEvidenceDigest: `sha256:${'4'.repeat(64)}`,
      correlationKey: 'correlation:effect-validator-runtime-b',
    },
  ],
  dissentRef: 'dissent:phase-exit-r4',
  tieDisposition: 'held',
};
assert.equal(
  validate(validQuorum).valid,
  true,
  'quorum may open only from explicit eligible, competent, independent receipts',
);

const causalOrderViolation = copy();
causalOrderViolation.evaluations[1].evaluatedAt = '2026-08-19T08:55:00Z';
assert.equal(
  validate(causalOrderViolation).valid,
  false,
  'declared order cannot hide a dependent evaluation that ran before its predecessor',
);

const correlatedQuorumIdentity = JSON.parse(JSON.stringify(validQuorum));
correlatedQuorumIdentity.gateSets[0].quorum.memberEvidence[1].correlationKey =
  correlatedQuorumIdentity.gateSets[0].quorum.memberEvidence[0].correlationKey;
assert.equal(
  validate(correlatedQuorumIdentity).valid,
  false,
  'quorum cannot count correlated member identities as independent evidence',
);

const duplicateQuorumActor = JSON.parse(JSON.stringify(validQuorum));
duplicateQuorumActor.gateSets[0].quorum.memberEvidence[1].actorRef =
  duplicateQuorumActor.gateSets[0].quorum.memberEvidence[0].actorRef;
assert.equal(
  validate(duplicateQuorumActor).valid,
  false,
  'quorum cannot count one actor as multiple independent members',
);

const selfDeclaredCompetence = JSON.parse(JSON.stringify(validQuorum));
selfDeclaredCompetence.gateSets[0].quorum.competenceEvidenceRefs[0] =
  'self:source-validator-competence';
selfDeclaredCompetence.gateSets[0].quorum.memberEvidence[0].competenceEvidenceRef =
  'self:source-validator-competence';
assert.equal(
  validate(selfDeclaredCompetence).valid,
  false,
  'quorum cannot use self-declared competence evidence',
);

const selfDeclaredIndependence = JSON.parse(JSON.stringify(validQuorum));
selfDeclaredIndependence.gateSets[0].quorum.independenceEvidenceRefs[0] =
  'self-declared:source-validator-independence';
selfDeclaredIndependence.gateSets[0].quorum.memberEvidence[0].independenceEvidenceRef =
  'self-declared:source-validator-independence';
assert.equal(
  validate(selfDeclaredIndependence).valid,
  false,
  'quorum cannot use self-declared independence evidence',
);

const losingQuorum = JSON.parse(JSON.stringify(validQuorum));
losingQuorum.evaluations[1].state = 'closed';
assert.equal(
  validate(losingQuorum).valid,
  false,
  'a split quorum must follow its tie disposition rather than retain open',
);

const correlated = copy();
correlated.evaluations[1].evidenceDigest = correlated.evaluations[0].evidenceDigest;
assert.equal(
  validate(correlated).valid,
  false,
  'correlated evidence cannot count as independent gate members',
);

const staleActivation = copy();
staleActivation.activationReceipts[0].recordedAt = '2026-08-19T10:01:00Z';
assert.equal(
  validate(staleActivation).valid,
  false,
  'activation candidate must reread fresh evaluations and authority',
);

const resource = copy();
resource.bindings[0].placement = 'resource_fence';
assert.equal(
  validate(resource).valid,
  false,
  'resource fence requires explicit lock and recovery state',
);

const wave = copy();
wave.gateSets[0].composition = 'progressive_wave';
wave.evaluations[0].state = 'held';
assert.equal(validate(wave).valid, false, 'later wave cannot open after an unhealthy predecessor');

const adapter = copy();
adapter.adapterMappings.pop();
assert.equal(
  validate(adapter).valid,
  false,
  'existing harness, phase, HITL, and admission owners need mappings',
);

const duplicateAdapter = copy();
duplicateAdapter.adapterMappings.push({
  ...duplicateAdapter.adapterMappings[0],
  sourceRecordRef: 'hook:harness-pre-post/v2',
  sourceDigest: `sha256:${'4'.repeat(64)}`,
});
assert.equal(
  validate(duplicateAdapter).valid,
  false,
  'each source owner type needs exactly one semantics-preserving adapter',
);

const coverage = copy();
coverage.coverage.modes.pop();
assert.equal(validate(coverage).valid, false, 'six-mode placement coverage must remain complete');

const exhaustedException = copy();
exhaustedException.exceptions.push({
  id: 'gate-exception:source-effect-r4',
  bindingId: 'gate-binding:source-effect-r4',
  bindingDigest: `sha256:${'b'.repeat(64)}`,
  authorityReceiptRef: 'gate-authority:source-effect-r4',
  scopeRef: 'scope:first-cohort-only',
  candidateDigest: `sha256:${'8'.repeat(64)}`,
  effectRef: 'effect:source-change-r4',
  rationaleRef: 'rationale:emergency-recovery',
  compensatingControlRefs: ['control:manual-containment'],
  issuedAt: '2026-08-19T09:06:00Z',
  expiresAt: '2026-08-19T09:20:00Z',
  revocationRef: 'revocation:source-effect-r4',
  postUseReviewRef: 'review:source-effect-r4',
  usageCount: 1,
  maximumUses: 1,
  breakGlass: true,
  notificationRef: 'notification:effect-owner',
  containmentRef: 'containment:source-effect-r4',
  recoveryRef: 'recovery:source-effect-r4',
});
assert.equal(
  validate(exhaustedException).valid,
  false,
  'exhausted exception cannot become a permanent bypass',
);

const validException = copy();
validException.exceptions.push({
  ...exhaustedException.exceptions[0],
  usageCount: 0,
});
assert.equal(
  validate(validException).valid,
  true,
  'a bounded exception may remain a report-only candidate when exact authority and use remain',
);

const wrongExceptionAuthority = JSON.parse(JSON.stringify(validException));
wrongExceptionAuthority.exceptions[0].effectRef = 'effect:different-source-change-r4';
assert.equal(
  validate(wrongExceptionAuthority).valid,
  false,
  'exception authority must bind the same exact effect rather than only exist',
);

const missingPostcondition = copy();
missingPostcondition.postconditionReceipts = [];
assert.equal(
  validate(missingPostcondition).valid,
  false,
  'activation candidate requires a distinct postcondition or not-run receipt',
);

const unavailable = copy();
unavailable.evaluations[0].state = 'unavailable';
assert.equal(validate(unavailable).valid, false, 'unavailable evaluation cannot imply open');

const duplicateEvaluation = copy();
duplicateEvaluation.evaluations.push({
  ...duplicateEvaluation.evaluations[0],
  id: 'gate-evaluation:source-validation-r4-duplicate',
});
assert.equal(
  validate(duplicateEvaluation).valid,
  false,
  'a binding cannot have competing current evaluation receipts',
);

const inapplicableWithoutPredicate = copy();
inapplicableWithoutPredicate.bindings[0].applicable = false;
inapplicableWithoutPredicate.evaluations[0].state = 'not_applicable';
assert.equal(
  validate(inapplicableWithoutPredicate).valid,
  false,
  'inapplicability needs an explicit sealed predicate policy',
);

const validInapplicable = copy();
validInapplicable.definitions[0].failurePolicy = 'not_applicable_by_predicate';
validInapplicable.bindings[0].applicable = false;
validInapplicable.evaluations[0].state = 'not_applicable';
assert.equal(
  validate(validInapplicable).valid,
  true,
  'a sealed predicate may produce a non-compensating not-applicable result',
);

const outsideBindingWindow = copy();
outsideBindingWindow.evaluations[0].evaluatedAt = '2026-08-19T07:50:00Z';
outsideBindingWindow.evaluations[0].expiresAt = '2026-08-19T08:10:00Z';
assert.equal(
  validate(outsideBindingWindow).valid,
  false,
  'evaluation receipts must remain inside their binding validity window',
);

const invalidEvaluationOrder = copy();
invalidEvaluationOrder.gateSets[0].members[0].evaluationOrder = 2;
invalidEvaluationOrder.gateSets[0].members[1].evaluationOrder = 1;
assert.equal(
  validate(invalidEvaluationOrder).valid,
  false,
  'dependency order must precede evaluation order regardless of scheduling priority',
);

const validClosedShortCircuit = copy();
validClosedShortCircuit.evaluations[0].state = 'closed';
validClosedShortCircuit.evaluations.pop();
validClosedShortCircuit.authorityReceipts = [];
validClosedShortCircuit.activationReceipts = [];
validClosedShortCircuit.postconditionReceipts = [];
validClosedShortCircuit.gateSets[0].declaredAggregateState = 'closed';
validClosedShortCircuit.gateSets[0].shortCircuit = true;
validClosedShortCircuit.gateSets[0].unevaluatedBindingIds = ['gate-binding:source-effect-r4'];
validClosedShortCircuit.gateSets[0].lostDiagnosticCoverageRefs = [
  'diagnostic-loss:effect-admission-not-evaluated',
];
assert.equal(
  validate(validClosedShortCircuit).valid,
  true,
  'short circuit may stop only after an evaluated denial and must preserve diagnostic loss',
);

const unsafeShortCircuit = copy();
unsafeShortCircuit.evaluations.pop();
unsafeShortCircuit.authorityReceipts = [];
unsafeShortCircuit.activationReceipts = [];
unsafeShortCircuit.postconditionReceipts = [];
unsafeShortCircuit.gateSets[0].declaredAggregateState = 'unresolved';
unsafeShortCircuit.gateSets[0].shortCircuit = true;
unsafeShortCircuit.gateSets[0].unevaluatedBindingIds = ['gate-binding:source-effect-r4'];
unsafeShortCircuit.gateSets[0].lostDiagnosticCoverageRefs = [
  'diagnostic-loss:effect-admission-not-evaluated',
];
assert.equal(
  validate(unsafeShortCircuit).valid,
  false,
  'an open member cannot justify short-circuiting an unevaluated dependency',
);

const heldResourceFence = copy();
heldResourceFence.bindings[0].placement = 'resource_fence';
heldResourceFence.bindings[0].resourceControl.state = 'held';
assert.equal(
  validate(heldResourceFence).valid,
  false,
  'a held resource fence cannot produce an open evaluation',
);

const duplicatePostcondition = copy();
duplicatePostcondition.postconditionReceipts.push({
  ...duplicatePostcondition.postconditionReceipts[0],
  id: 'gate-postcondition:phase-exit-r4-duplicate',
});
assert.equal(
  validate(duplicatePostcondition).valid,
  false,
  'an activation cannot have competing current postcondition receipts',
);

assert.equal(
  compatibility.schemaVersion,
  'engineering-gate-adapter-compatibility/v1',
  'adapter compatibility corpus must remain versioned',
);
assert.deepEqual(
  compatibility.ownerMappings.map(item => item.ownerType).sort(),
  ['harness_hook', 'human_decision', 'instruction_admission', 'phase_acceptance'],
  'every existing owner surface needs an adapter fixture',
);
assert.equal(
  compatibility.ownerMappings.every(
    item => !item.directOpenAllowed && item.sourceOwnerRetained && item.authorityEffect === 'none',
  ),
  true,
  'adapter mappings must preserve owner semantics and forbid direct open',
);
assert.equal(
  compatibility.ownerMappings.every(
    item => item.positiveDisposition === 'requires_fresh_gate_evaluation',
  ),
  true,
  'positive source receipts must still require fresh gate evaluation',
);
assert.equal(
  compatibility.ownerMappings.every(item => item.negativeDisposition === 'blocks_successor'),
  true,
  'negative source receipts must not be weakened by the adapter',
);
assert.equal(
  compatibility.ownerMappings.every(item => item.unknownDisposition === 'holds_successor'),
  true,
  'unknown and unavailable source states must hold the successor',
);
assert.deepEqual(
  compatibility.edgeCases.map(item => item.id).sort(),
  [
    'gate-adapter-edge:evaluator-unavailable',
    'gate-adapter-edge:expired-exception',
    'gate-adapter-edge:partial-activation',
    'gate-adapter-edge:policy-distribution-drift',
    'gate-adapter-edge:positive-source-receipt',
    'gate-adapter-edge:postcondition-failed',
    'gate-adapter-edge:resource-lock-conflict',
    'gate-adapter-edge:stale-hitl-resume',
  ],
  'adapter edge corpus must retain drift, unavailability, HITL, exception, effect, and lock cases',
);
assert.equal(
  compatibility.edgeCases.every(
    item =>
      item.prohibitedOutcome.length > 0 &&
      !['open', 'direct_open'].includes(item.expectedDisposition),
  ),
  true,
  'every adapter edge case must state an unsafe outcome without declaring open',
);

process.stdout.write('engineering-gate contract tests: 46 passed\n');
