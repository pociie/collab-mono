#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/engineering-gate.schema.json'), 'utf8'),
);
const BLOCKING = new Set([
  'closed',
  'unresolved',
  'held',
  'routed_to_hitl',
  'expired',
  'unavailable',
]);

function issue(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function duplicates(values) {
  const seen = new Set();
  const repeated = new Set();
  for (const value of values) {
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return [...repeated];
}

function isSelfDeclaredEvidenceRef(value) {
  return /^self(?:[-_]?declared)?[:/]/i.test(value);
}

function validate(record) {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  ajv.addFormat('date-time', value => Number.isFinite(Date.parse(value)));
  const schemaValidator = ajv.compile(SCHEMA);
  const findings = [];
  if (!schemaValidator(record)) {
    findings.push(
      ...schemaValidator.errors.map(error =>
        issue('GATE-SCHEMA-001', error.message, error.instancePath || '$'),
      ),
    );
    return { valid: false, findings };
  }

  const collections = [
    record.definitions,
    record.bindings,
    record.gateSets,
    record.evaluations,
    record.authorityReceipts,
    record.activationReceipts,
    record.postconditionReceipts,
    record.exceptions,
  ];
  if (collections.some(items => duplicates(items.map(item => item.id)).length)) {
    findings.push(
      issue(
        'GATE-IDENTITY-001',
        'receipt and contract identities must be unique within each class',
      ),
    );
  }
  if (duplicates(record.evaluations.map(item => item.bindingId)).length) {
    findings.push(
      issue('GATE-IDENTITY-002', 'a binding may have at most one current evaluation receipt'),
    );
  }
  if (duplicates(record.authorityReceipts.map(item => item.bindingId)).length) {
    findings.push(
      issue('GATE-IDENTITY-003', 'a binding may have at most one current authority receipt'),
    );
  }
  const definitions = new Map(record.definitions.map(item => [item.id, item]));
  const bindings = new Map(record.bindings.map(item => [item.id, item]));
  const evaluations = new Map(record.evaluations.map(item => [item.bindingId, item]));
  const authorities = new Map(record.authorityReceipts.map(item => [item.bindingId, item]));
  const evaluationById = new Map(record.evaluations.map(item => [item.id, item]));
  const authorityById = new Map(record.authorityReceipts.map(item => [item.id, item]));
  const requiredModes = new Set([
    'communication',
    'investigation',
    'single_task',
    'loop',
    'orchestration',
    'session_control',
  ]);
  const requiredPatterns = new Set([
    'pipeline',
    'fan_out_fan_in',
    'expert_pool',
    'generator_validator',
    'supervisor',
    'hierarchical_delegation',
  ]);
  const requiredAdapters = new Set([
    'harness_hook',
    'phase_acceptance',
    'human_decision',
    'instruction_admission',
  ]);
  if (
    [...requiredModes].some(mode => !record.coverage.modes.includes(mode)) ||
    [...requiredPatterns].some(pattern => !record.coverage.agentPatterns.includes(pattern))
  ) {
    findings.push(
      issue('GATE-COVERAGE-001', 'six-mode and six-pattern placement coverage is incomplete'),
    );
  }
  const adapterOwnerTypes = record.adapterMappings.map(item => item.ownerType);
  const adapterTypes = new Set(adapterOwnerTypes);
  if (
    adapterOwnerTypes.length !== requiredAdapters.size ||
    duplicates(adapterOwnerTypes).length ||
    [...requiredAdapters].some(owner => !adapterTypes.has(owner))
  ) {
    findings.push(
      issue(
        'GATE-ADAPTER-001',
        'each required existing owner must have exactly one semantics-preserving adapter mapping',
      ),
    );
  }

  for (const binding of record.bindings) {
    const definition = definitions.get(binding.definitionId);
    if (!definition)
      findings.push(issue('GATE-BINDING-001', `${binding.id} references an unknown definition`));
    if (
      !binding.applicable &&
      definition &&
      definition.failurePolicy !== 'not_applicable_by_predicate'
    ) {
      findings.push(
        issue(
          'GATE-APPLICABILITY-001',
          `${binding.id} may be inapplicable only under an explicit applicability predicate`,
        ),
      );
    }
    if (Date.parse(binding.validFrom) >= Date.parse(binding.expiresAt)) {
      findings.push(issue('GATE-TIME-001', `${binding.id} has an invalid validity window`));
    }
    if (
      (binding.placement === 'resource_fence' &&
        binding.resourceControl.state === 'not_applicable') ||
      (binding.placement !== 'resource_fence' && binding.resourceControl.state !== 'not_applicable')
    ) {
      findings.push(
        issue('GATE-RESOURCE-001', `${binding.id} resource control does not match its placement`),
      );
    }
  }

  for (const evaluation of record.evaluations) {
    const binding = bindings.get(evaluation.bindingId);
    const definition = definitions.get(evaluation.definitionId);
    if (!binding || !definition || binding.definitionId !== definition.id) {
      findings.push(
        issue(
          'GATE-EVALUATION-001',
          `${evaluation.id} has an invalid definition/binding relationship`,
        ),
      );
      continue;
    }
    const exact = [
      [evaluation.definitionDigest, definition.digest],
      [evaluation.bindingDigest, binding.digest],
      [evaluation.candidateDigest, binding.candidate.digest],
      [evaluation.baseDigest, binding.base.digest],
      [evaluation.environmentDigest, binding.environment.digest],
      [evaluation.policyDigest, definition.policy.digest],
      [evaluation.rubricDigest, definition.rubric.digest],
    ];
    if (exact.some(([actual, expected]) => actual !== expected)) {
      findings.push(
        issue(
          'GATE-EVALUATION-002',
          `${evaluation.id} does not match exact definition or binding state`,
        ),
      );
    }
    const duration = (Date.parse(evaluation.expiresAt) - Date.parse(evaluation.evaluatedAt)) / 1000;
    if (duration <= 0 || duration > definition.freshnessSeconds) {
      findings.push(
        issue('GATE-FRESHNESS-001', `${evaluation.id} exceeds its definition freshness`),
      );
    }
    if (
      Date.parse(evaluation.evaluatedAt) < Date.parse(binding.validFrom) ||
      Date.parse(evaluation.expiresAt) > Date.parse(binding.expiresAt)
    ) {
      findings.push(
        issue('GATE-TIME-002', `${evaluation.id} falls outside its binding validity window`),
      );
    }
    if (
      (!binding.applicable && evaluation.state !== 'not_applicable') ||
      (binding.applicable && evaluation.state === 'not_applicable')
    ) {
      findings.push(
        issue(
          'GATE-APPLICABILITY-002',
          `${evaluation.id} state does not match its sealed applicability result`,
        ),
      );
    }
    if (
      binding.placement === 'resource_fence' &&
      ['held', 'unavailable'].includes(binding.resourceControl.state) &&
      evaluation.state === 'open'
    ) {
      findings.push(
        issue(
          'GATE-RESOURCE-002',
          `${evaluation.id} cannot open while its resource fence is held or unavailable`,
        ),
      );
    }
    if (evaluation.state === 'routed_to_hitl' && !evaluation.humanDecisionRequestRef) {
      findings.push(
        issue('GATE-HITL-001', 'routed_to_hitl requires an exact human decision request'),
      );
    }
    if (evaluation.state === 'routed_to_hitl' && !evaluation.humanDecisionBinding) {
      findings.push(
        issue('GATE-HITL-003', 'HITL routing requires a resolved digest-bound decision binding'),
      );
    }
    if (evaluation.humanDecisionReceiptRef && !evaluation.humanDecisionRequestRef) {
      findings.push(
        issue('GATE-HITL-002', 'human decision receipt requires its exact request correlation'),
      );
    }
    if (evaluation.humanDecisionBinding) {
      const human = evaluation.humanDecisionBinding;
      if (
        human.requestRef !== evaluation.humanDecisionRequestRef ||
        human.decisionRef !== evaluation.humanDecisionReceiptRef ||
        human.bindingDigest !== binding.digest ||
        human.candidateDigest !== binding.candidate.digest ||
        human.status !== 'valid' ||
        Date.parse(human.observedAt) > Date.parse(human.expiresAt)
      ) {
        findings.push(
          issue(
            'GATE-HITL-004',
            'human decision binding is stale or does not match this gate input',
          ),
        );
      }
    } else if (evaluation.humanDecisionReceiptRef) {
      findings.push(
        issue('GATE-HITL-005', 'a human decision receipt cannot remain an unresolved opaque ref'),
      );
    }
    if (evaluation.state === 'open' && definition.requiredAuthorityClass !== 'authority:none') {
      const authority = authorities.get(binding.id);
      if (
        !authority ||
        !authority.granted ||
        authority.bindingDigest !== binding.digest ||
        authority.authorityClass !== definition.requiredAuthorityClass ||
        authority.effectRef !== binding.controlledTargetRef
      ) {
        findings.push(
          issue('GATE-AUTHORITY-001', `${evaluation.id} lacks exact separate positive authority`),
        );
      }
    }
  }

  for (const set of record.gateSets) {
    const memberIds = set.members.map(member => member.bindingId);
    if (duplicates(memberIds).length || memberIds.some(id => !bindings.has(id))) {
      findings.push(issue('GATE-SET-001', `${set.id} contains duplicate or unknown bindings`));
      continue;
    }
    if (set.composition === 'any_of' && !set.equivalentAlternativePolicyRef) {
      findings.push(issue('GATE-SET-002', 'any_of requires an equivalent-alternative policy'));
    }
    if (set.composition === 'quorum' && (!set.quorumPolicyRef || !set.quorum)) {
      findings.push(
        issue(
          'GATE-SET-003',
          'quorum requires explicit count, eligibility, competence, independence, dissent, tie and veto policy',
        ),
      );
    }
    if (set.composition !== 'quorum' && (set.quorumPolicyRef || set.quorum)) {
      findings.push(
        issue('GATE-SET-004', 'quorum policy and evidence may appear only on quorum composition'),
      );
    }
    const dependencies = new Map(
      set.members.map(member => [member.bindingId, member.dependencyIds]),
    );
    const memberById = new Map(set.members.map(member => [member.bindingId, member]));
    if (duplicates(set.members.map(member => member.evaluationOrder)).length) {
      findings.push(
        issue('GATE-ORDER-001', `${set.id} evaluation order must be unique within the set`),
      );
    }
    for (const member of set.members) {
      for (const dependencyId of member.dependencyIds) {
        const dependency = memberById.get(dependencyId);
        if (dependency && dependency.evaluationOrder >= member.evaluationOrder) {
          findings.push(
            issue(
              'GATE-ORDER-002',
              `${member.bindingId} must evaluate after each declared dependency`,
            ),
          );
        }
        const memberEvaluation = evaluations.get(member.bindingId);
        const dependencyEvaluation = evaluations.get(dependencyId);
        if (
          memberEvaluation &&
          (!dependencyEvaluation ||
            !['open', 'closed', 'not_applicable'].includes(dependencyEvaluation.state) ||
            Date.parse(dependencyEvaluation.evaluatedAt) > Date.parse(memberEvaluation.evaluatedAt))
        ) {
          findings.push(
            issue(
              'GATE-ORDER-003',
              `${member.bindingId} was evaluated before a terminal predecessor receipt`,
            ),
          );
        }
      }
    }
    const visiting = new Set();
    const visited = new Set();
    function visit(id) {
      if (visiting.has(id)) return false;
      if (visited.has(id)) return true;
      visiting.add(id);
      for (const dependency of dependencies.get(id) || []) {
        if (!dependencies.has(dependency) || !visit(dependency)) return false;
      }
      visiting.delete(id);
      visited.add(id);
      return true;
    }
    if (memberIds.some(id => !visit(id)))
      findings.push(issue('GATE-DAG-001', `${set.id} dependency graph is cyclic or external`));

    const unevaluated = new Set(set.unevaluatedBindingIds);
    if (
      set.unevaluatedBindingIds.some(id => !memberIds.includes(id) || evaluations.has(id)) ||
      memberIds.some(id => !evaluations.has(id) && !unevaluated.has(id))
    ) {
      findings.push(
        issue(
          'GATE-SHORT-CIRCUIT-003',
          `${set.id} must identify exactly the members intentionally left unevaluated`,
        ),
      );
    }
    if (!set.shortCircuit && set.unevaluatedBindingIds.length) {
      findings.push(
        issue('GATE-SHORT-CIRCUIT-004', 'unevaluated members require an explicit short circuit'),
      );
    }
    const states = memberIds.map(id => evaluations.get(id)?.state || 'unresolved');
    const evidenceDigests = memberIds
      .map(id => evaluations.get(id)?.evidenceDigest)
      .filter(Boolean);
    if (duplicates(evidenceDigests).length) {
      findings.push(
        issue('GATE-EVIDENCE-001', `${set.id} reuses correlated evidence as independent members`),
      );
    }
    let aggregate;
    const firstBlocking = candidateStates =>
      candidateStates.find(state => BLOCKING.has(state) && state !== 'closed');
    if (set.composition === 'any_of') {
      const blocking = firstBlocking(states);
      if (states.every(state => state === 'not_applicable')) aggregate = 'not_applicable';
      else if (blocking) aggregate = blocking;
      else if (states.some(state => state === 'open')) aggregate = 'open';
      else aggregate = 'closed';
    } else if (set.composition === 'quorum' && set.quorum) {
      const eligibleSet = new Set(set.quorum.eligibleBindingIds);
      const vetoSet = new Set(set.quorum.vetoBindingIds);
      if (
        set.quorum.requiredOpenCount > eligibleSet.size ||
        set.quorum.eligibleBindingIds.some(id => !memberIds.includes(id)) ||
        set.quorum.vetoBindingIds.some(id => !eligibleSet.has(id)) ||
        set.quorum.competenceEvidenceRefs.length < eligibleSet.size ||
        set.quorum.independenceEvidenceRefs.length < set.quorum.requiredOpenCount
      ) {
        findings.push(
          issue(
            'GATE-QUORUM-001',
            `${set.id} has incomplete or inconsistent eligibility and reviewer evidence`,
          ),
        );
      }
      const memberEvidence = new Map(set.quorum.memberEvidence.map(item => [item.bindingId, item]));
      const correlationKeys = set.quorum.memberEvidence.map(item => item.correlationKey);
      const actorRefs = set.quorum.memberEvidence.map(item => item.actorRef);
      if (
        memberEvidence.size !== set.quorum.memberEvidence.length ||
        set.quorum.eligibleBindingIds.some(id => !memberEvidence.has(id)) ||
        duplicates(correlationKeys).length ||
        duplicates(actorRefs).length ||
        set.quorum.memberEvidence.some(item => {
          const evaluation = evaluations.get(item.bindingId);
          return (
            !evaluation ||
            item.evaluationId !== evaluation.id ||
            !set.quorum.competenceEvidenceRefs.includes(item.competenceEvidenceRef) ||
            !set.quorum.independenceEvidenceRefs.includes(item.independenceEvidenceRef) ||
            isSelfDeclaredEvidenceRef(item.competenceEvidenceRef) ||
            isSelfDeclaredEvidenceRef(item.independenceEvidenceRef)
          );
        })
      ) {
        findings.push(
          issue(
            'GATE-QUORUM-002',
            `${set.id} quorum members require distinct actors, exact receipts, non-self-declared evidence and distinct correlation keys`,
          ),
        );
      }
      const stateFor = id => evaluations.get(id)?.state || 'unresolved';
      const vetoStates = [...vetoSet].map(stateFor);
      const vetoBlocking = firstBlocking(vetoStates);
      const eligibleStates = [...eligibleSet].map(stateFor);
      const openCount = eligibleStates.filter(state => state === 'open').length;
      const closedCount = eligibleStates.filter(state => state === 'closed').length;
      const pendingStates = eligibleStates.filter(
        state => !['open', 'closed', 'not_applicable'].includes(state),
      );
      const possibleOpenCount = openCount + pendingStates.length;
      if (vetoStates.includes('closed')) aggregate = 'closed';
      else if (vetoBlocking) aggregate = vetoBlocking;
      else if (eligibleStates.every(state => state === 'not_applicable'))
        aggregate = 'not_applicable';
      else if (openCount > 0 && openCount === closedCount && pendingStates.length === 0)
        aggregate = set.quorum.tieDisposition;
      else if (openCount >= set.quorum.requiredOpenCount) aggregate = 'open';
      else if (possibleOpenCount < set.quorum.requiredOpenCount) aggregate = 'closed';
      else aggregate = firstBlocking(pendingStates) || 'unresolved';
    } else {
      const blocking = firstBlocking(states);
      if (states.some(state => state === 'closed')) aggregate = 'closed';
      else if (blocking) aggregate = blocking;
      else if (states.every(state => state === 'not_applicable')) aggregate = 'not_applicable';
      else
        aggregate = states.every(state => state === 'open' || state === 'not_applicable')
          ? 'open'
          : 'unresolved';
    }
    if (set.declaredAggregateState !== aggregate) {
      findings.push(
        issue(
          'GATE-AGGREGATE-001',
          `${set.id} declared state differs from deterministic member aggregation`,
        ),
      );
    }
    if (set.shortCircuit && set.unevaluatedBindingIds.length === 0) {
      findings.push(
        issue('GATE-SHORT-CIRCUIT-001', 'short circuit must retain unevaluated members'),
      );
    }
    if (set.unevaluatedBindingIds.length && set.lostDiagnosticCoverageRefs.length === 0) {
      findings.push(
        issue(
          'GATE-SHORT-CIRCUIT-002',
          'unevaluated members require lost diagnostic coverage refs',
        ),
      );
    }
    if (
      set.shortCircuit &&
      (set.declaredAggregateState !== 'closed' ||
        !memberIds.some(id => evaluations.get(id)?.state === 'closed'))
    ) {
      findings.push(
        issue(
          'GATE-SHORT-CIRCUIT-005',
          'report-only short circuit is safe only after an evaluated closed member determines denial',
        ),
      );
    }
    if (set.composition === 'progressive_wave') {
      const orderedMembers = [...set.members].sort(
        (left, right) => left.waveIndex - right.waveIndex,
      );
      let predecessorOpen = true;
      for (const member of orderedMembers) {
        const state = evaluations.get(member.bindingId)?.state || 'unresolved';
        if (!predecessorOpen && state === 'open') {
          findings.push(
            issue(
              'GATE-WAVE-001',
              `${set.id} opens a later wave after an unhealthy or unresolved predecessor`,
            ),
          );
        }
        predecessorOpen = predecessorOpen && ['open', 'not_applicable'].includes(state);
      }
    }
  }

  for (const activation of record.activationReceipts) {
    const set = record.gateSets.find(item => item.id === activation.gateSetId);
    if (
      !set ||
      activation.gateSetDigest !== set.digest ||
      activation.directSuccessorRef !== set.directSuccessorRef
    ) {
      findings.push(
        issue(
          'GATE-ACTIVATION-001',
          `${activation.id} does not bind the exact gate set and successor`,
        ),
      );
    }
    if (set && set.declaredAggregateState !== 'open') {
      findings.push(
        issue('GATE-ACTIVATION-004', `${activation.id} candidate requires an open aggregate`),
      );
    }
    if (activation.evaluationRefs.some(ref => !evaluationById.has(ref))) {
      findings.push(
        issue('GATE-ACTIVATION-002', `${activation.id} references unknown evaluation receipts`),
      );
    }
    if (activation.authorityReceiptRefs.some(ref => !authorityById.has(ref))) {
      findings.push(
        issue('GATE-ACTIVATION-003', `${activation.id} references unknown authority receipts`),
      );
    }
    if (set) {
      const expectedEvaluations = set.members
        .map(member => evaluations.get(member.bindingId)?.id)
        .filter(Boolean)
        .sort();
      if (
        JSON.stringify([...activation.evaluationRefs].sort()) !==
        JSON.stringify(expectedEvaluations)
      ) {
        findings.push(
          issue(
            'GATE-ACTIVATION-005',
            `${activation.id} does not bind every current member evaluation`,
          ),
        );
      }
      for (const member of set.members) {
        const binding = bindings.get(member.bindingId);
        const definition = definitions.get(binding.definitionId);
        const evaluation = evaluations.get(binding.id);
        if (evaluation && Date.parse(activation.recordedAt) > Date.parse(evaluation.expiresAt)) {
          findings.push(
            issue('GATE-ACTIVATION-006', `${activation.id} references a stale evaluation`),
          );
        }
        if (Date.parse(activation.recordedAt) > Date.parse(binding.expiresAt)) {
          findings.push(
            issue('GATE-ACTIVATION-007', `${activation.id} references an expired binding`),
          );
        }
        if (definition.requiredAuthorityClass !== 'authority:none') {
          const authority = authorities.get(binding.id);
          if (
            !authority ||
            !activation.authorityReceiptRefs.includes(authority.id) ||
            Date.parse(activation.recordedAt) > Date.parse(authority.expiresAt)
          ) {
            findings.push(
              issue('GATE-ACTIVATION-008', `${activation.id} lacks current exact effect authority`),
            );
          }
        }
      }
    }
  }
  const activationIds = new Set(record.activationReceipts.map(item => item.id));
  if (duplicates(record.postconditionReceipts.map(item => item.activationReceiptRef)).length) {
    findings.push(
      issue(
        'GATE-POSTCONDITION-003',
        'an activation may have only one current postcondition or not-run receipt',
      ),
    );
  }
  const postconditionActivations = new Set(
    record.postconditionReceipts.map(item => item.activationReceiptRef),
  );
  for (const activation of record.activationReceipts) {
    if (!postconditionActivations.has(activation.id)) {
      findings.push(
        issue(
          'GATE-POSTCONDITION-002',
          `${activation.id} requires a distinct postcondition or not-run receipt`,
        ),
      );
    }
  }
  for (const postcondition of record.postconditionReceipts) {
    if (!activationIds.has(postcondition.activationReceiptRef)) {
      findings.push(
        issue(
          'GATE-POSTCONDITION-001',
          `${postcondition.id} references an unknown activation receipt`,
        ),
      );
    }
  }
  for (const exception of record.exceptions) {
    const binding = bindings.get(exception.bindingId);
    const authority = authorityById.get(exception.authorityReceiptRef);
    if (
      !binding ||
      exception.bindingDigest !== binding.digest ||
      exception.candidateDigest !== binding.candidate.digest
    ) {
      findings.push(
        issue('GATE-EXCEPTION-001', `${exception.id} is not exact to its binding and candidate`),
      );
    }
    if (
      !authority ||
      !authority.granted ||
      authority.bindingId !== exception.bindingId ||
      authority.bindingDigest !== exception.bindingDigest ||
      authority.effectRef !== exception.effectRef ||
      Date.parse(exception.issuedAt) < Date.parse(authority.issuedAt) ||
      Date.parse(exception.issuedAt) > Date.parse(authority.expiresAt) ||
      Date.parse(exception.issuedAt) >= Date.parse(exception.expiresAt) ||
      exception.usageCount >= exception.maximumUses
    ) {
      findings.push(
        issue(
          'GATE-EXCEPTION-002',
          `${exception.id} lacks current authority, validity, or remaining bounded use`,
        ),
      );
    }
  }
  return { valid: findings.length === 0, findings };
}

function parseArgs(argv) {
  const args = { pretty: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') args.input = argv[++index];
    else if (argv[index] === '--pretty') args.pretty = true;
    else throw new Error(`unknown argument: ${argv[index]}`);
  }
  if (!args.input) throw new Error('--input is required');
  return args;
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const result = validate(JSON.parse(fs.readFileSync(args.input, 'utf8')));
    process.stdout.write(`${JSON.stringify(result, null, args.pretty ? 2 : 0)}\n`);
    process.exitCode = result.valid ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();
module.exports = { validate };
