const crypto = require('node:crypto');

const PRIMARY_MODES = Object.freeze([
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
]);
const ALL_MODES = Object.freeze([...PRIMARY_MODES, 'session_control']);
const TRANSITION_KINDS = new Set(['promote', 'demote', 'reclassify', 'suspend', 'resume']);

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function canonicalJson(value) {
  return JSON.stringify(canonicalize(value));
}

function sha256(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function packetDigest(packet) {
  const copy = structuredClone(packet);
  if (copy.integrity) delete copy.integrity.packetDigest;
  return sha256(canonicalJson(copy));
}

function bindPacketDigest(packet) {
  const copy = structuredClone(packet);
  copy.integrity ??= {};
  copy.integrity.packetDigest = packetDigest(copy);
  return copy;
}

function finding(id, path, reason, criterionId = 'structural_evidence_complete') {
  return { id, path, reason, criterionId };
}

function sameState(left, right) {
  return canonicalJson(left) === canonicalJson(right);
}

function canonicalPath(source, target, ladder = PRIMARY_MODES) {
  const sourceIndex = ladder.indexOf(source);
  const targetIndex = ladder.indexOf(target);
  if (sourceIndex < 0 || targetIndex < 0) return null;
  const step = sourceIndex <= targetIndex ? 1 : -1;
  const result = [];
  for (let index = sourceIndex; ; index += step) {
    result.push(ladder[index]);
    if (index === targetIndex) return result;
  }
}

function expectedRubricState(criterionId, criterionFindings, turn) {
  if (criterionFindings.length > 0) return 'fails_mandatory';
  if (criterionId === 'structural_evidence_complete') {
    if (turn.assessment.conflictRefs.length > 0) return 'conflicting';
    if (turn.assessment.unknownRefs.length > 0) return 'partial';
  }
  return 'supported';
}

function deriveDisposition(criteria) {
  if (criteria.some(item => item.state === 'fails_mandatory')) return 'blocked';
  if (criteria.some(item => item.state !== 'supported')) return 'require_context';
  return 'eligible_report_only';
}

function collectForbiddenKeys(value, fragments, path = '$', findings = []) {
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      collectForbiddenKeys(item, fragments, `${path}[${index}]`, findings),
    );
    return findings;
  }
  if (!value || typeof value !== 'object') return findings;
  for (const [key, child] of Object.entries(value)) {
    const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (fragments.some(fragment => normalized.includes(fragment))) {
      findings.push(
        finding(
          'sensitive_key_forbidden',
          `${path}.${key}`,
          `key ${key} is prohibited in tracked composition evidence`,
          'sensitive_content_excluded',
        ),
      );
    }
    collectForbiddenKeys(child, fragments, `${path}.${key}`, findings);
  }
  return findings;
}

function validatePolicy(policy, sourceCatalogs) {
  const findings = [];
  const operationLadder = sourceCatalogs.operation.transitionPolicy.primaryLadder;
  const catalogModes = sourceCatalogs.mode.modes.map(item => item.id);
  const operationModes = sourceCatalogs.operation.modeProfiles.map(item => item.id);
  if (canonicalJson(policy.primaryLadder) !== canonicalJson(operationLadder)) {
    findings.push(
      finding(
        'policy_ladder_drift',
        '$.policy.primaryLadder',
        'composition and operation ladders differ',
      ),
    );
  }
  if (canonicalJson([...catalogModes].sort()) !== canonicalJson([...ALL_MODES].sort())) {
    findings.push(
      finding('mode_catalog_drift', '$.policy', 'mode catalog does not contain exactly six modes'),
    );
  }
  if (canonicalJson([...operationModes].sort()) !== canonicalJson([...ALL_MODES].sort())) {
    findings.push(
      finding(
        'operation_catalog_drift',
        '$.policy',
        'operation profiles do not contain exactly six modes',
      ),
    );
  }

  const containmentParents = policy.containment.map(item => item.parentMode);
  if (
    new Set(containmentParents).size !== ALL_MODES.length ||
    canonicalJson([...containmentParents].sort()) !== canonicalJson([...ALL_MODES].sort())
  ) {
    findings.push(
      finding(
        'containment_partition_invalid',
        '$.policy.containment',
        'each mode needs one containment row',
      ),
    );
  }
  for (const row of policy.containment) {
    const parentIndex = policy.primaryLadder.indexOf(row.parentMode);
    for (const segment of row.allowedSegmentModes) {
      const segmentIndex = policy.primaryLadder.indexOf(segment);
      if (parentIndex < 0 || segmentIndex < 0 || segmentIndex >= parentIndex) {
        findings.push(
          finding(
            'containment_not_strictly_lower',
            '$.policy.containment',
            `${segment} is not a strictly lower segment of ${row.parentMode}`,
            'transition_or_containment_legal',
          ),
        );
      }
    }
  }
  const documentIds = policy.documentClasses.map(item => item.id);
  if (new Set(documentIds).size !== documentIds.length) {
    findings.push(
      finding(
        'document_class_duplicate',
        '$.policy.documentClasses',
        'document class IDs must be unique',
      ),
    );
  }
  return findings;
}

function evaluateComposition(packet, inputs) {
  const findings = [];
  const { policy, validateSchema, expectedBindings, sourceCatalogs } = inputs;

  if (!validateSchema(packet)) {
    for (const error of validateSchema.errors ?? []) {
      findings.push(
        finding('schema_invalid', error.instancePath || '$', `${error.keyword}: ${error.message}`),
      );
    }
  }
  findings.push(...collectForbiddenKeys(packet, policy.privacy.forbiddenKeyFragments));
  findings.push(...validatePolicy(policy, sourceCatalogs));

  for (const [key, expected] of Object.entries(expectedBindings)) {
    if (packet.bindings?.[key] !== expected) {
      findings.push(
        finding(
          'binding_mismatch',
          `$.bindings.${key}`,
          `${key} does not match the current source`,
        ),
      );
    }
  }
  if (packet.integrity?.packetDigest !== packetDigest(packet)) {
    findings.push(
      finding(
        'packet_digest_mismatch',
        '$.integrity.packetDigest',
        'packet digest is stale or invalid',
      ),
    );
  }

  const containment = new Map(
    policy.containment.map(item => [item.parentMode, new Set(item.allowedSegmentModes)]),
  );
  const documentClasses = new Map(policy.documentClasses.map(item => [item.id, item]));
  const rubricIds = policy.rubric.criterionIds;
  let previousState = packet.session;
  let previousContextRef = 'context:binding:initial';
  let previousDocumentRevision = 0;

  for (let index = 0; index < (packet.turns ?? []).length; index += 1) {
    const turn = packet.turns[index];
    const basePath = `$.turns[${index}]`;
    const local = new Map(rubricIds.map(id => [id, []]));
    const add = (id, path, reason, criterionId = 'structural_evidence_complete') => {
      const item = finding(id, path, reason, criterionId);
      findings.push(item);
      local.get(criterionId)?.push(item);
    };

    if (turn.sequence !== index + 1) {
      add('turn_sequence_invalid', `${basePath}.sequence`, 'turn sequence must be contiguous');
    }
    if (!sameState(turn.source, previousState)) {
      add(
        'source_state_stale',
        `${basePath}.source`,
        'turn source must equal the previous observed result',
        'memory_cursor_and_provenance_continuous',
      );
    }
    const relation = turn.objective.relation;
    const expectedObjectiveRevision =
      relation === 'refined' || relation === 'replaced'
        ? turn.source.objectiveRevision + 1
        : turn.source.objectiveRevision;
    if (turn.objective.revision !== expectedObjectiveRevision) {
      add(
        'objective_revision_invalid',
        `${basePath}.objective.revision`,
        `${relation} requires objective revision ${expectedObjectiveRevision}`,
      );
    }
    const objectiveRefMustChange = relation === 'replaced';
    if (
      (objectiveRefMustChange && turn.objective.objectiveRef === turn.source.objectiveRef) ||
      (!objectiveRefMustChange && turn.objective.objectiveRef !== turn.source.objectiveRef)
    ) {
      add(
        'objective_identity_transition_invalid',
        `${basePath}.objective.objectiveRef`,
        objectiveRefMustChange
          ? 'replaced objective must use a new objective ref'
          : `${relation} must retain the source objective ref`,
      );
    }
    if (relation === 'replaced' && turn.source.outerObligationState === 'active') {
      add(
        'objective_replacement_unsettled',
        `${basePath}.objective.relation`,
        'an active prior objective must settle before replacement',
        'outer_obligation_preserved',
      );
    }
    if (turn.result.objectiveRef !== turn.objective.objectiveRef) {
      add(
        'result_objective_ref_invalid',
        `${basePath}.result.objectiveRef`,
        'result must bind the evaluated objective ref',
      );
    }
    if (turn.result.objectiveRevision !== turn.objective.revision) {
      add(
        'result_objective_revision_invalid',
        `${basePath}.result.objectiveRevision`,
        'result must bind the evaluated objective revision',
      );
    }
    if (turn.result.sessionRef !== packet.session.sessionRef) {
      add('session_ref_changed', `${basePath}.result.sessionRef`, 'session ref must remain stable');
    }

    const kind = turn.assessment.compositionKind;
    const sourceMode = turn.source.primaryMode;
    const targetMode = turn.assessment.selectedPrimaryMode;
    let expectedPath;
    let expectedSavedMode = turn.source.savedPrimaryMode;
    let expectedResultSavedMode = turn.source.savedPrimaryMode;
    let transitionLegal = true;

    if (kind === 'reaffirm' || kind === 'require_context') {
      expectedPath = [sourceMode];
      transitionLegal = targetMode === sourceMode && turn.assessment.segmentMode === null;
    } else if (kind === 'nested_segment') {
      expectedPath = [sourceMode, turn.assessment.segmentMode, sourceMode];
      transitionLegal =
        PRIMARY_MODES.includes(sourceMode) &&
        targetMode === sourceMode &&
        turn.assessment.segmentMode !== null &&
        containment.get(sourceMode)?.has(turn.assessment.segmentMode);
    } else if (kind === 'suspend') {
      expectedPath = [sourceMode, 'session_control'];
      expectedSavedMode = sourceMode;
      expectedResultSavedMode = sourceMode;
      transitionLegal = PRIMARY_MODES.includes(sourceMode) && targetMode === 'session_control';
    } else if (kind === 'resume') {
      expectedPath = ['session_control', turn.source.savedPrimaryMode];
      expectedSavedMode = turn.source.savedPrimaryMode;
      expectedResultSavedMode = null;
      transitionLegal =
        sourceMode === 'session_control' &&
        turn.source.savedPrimaryMode !== null &&
        targetMode === turn.source.savedPrimaryMode;
    } else {
      expectedPath = canonicalPath(sourceMode, targetMode, policy.primaryLadder);
      const sourceIndex = policy.primaryLadder.indexOf(sourceMode);
      const targetIndex = policy.primaryLadder.indexOf(targetMode);
      if (kind === 'promote') transitionLegal = sourceIndex >= 0 && targetIndex > sourceIndex;
      else if (kind === 'demote') transitionLegal = sourceIndex > targetIndex && targetIndex >= 0;
      else if (kind === 'reclassify')
        transitionLegal = sourceIndex >= 0 && targetIndex >= 0 && sourceIndex !== targetIndex;
      else transitionLegal = false;
    }

    if (!transitionLegal) {
      add(
        'composition_kind_illegal',
        `${basePath}.assessment`,
        `${kind} is illegal from ${sourceMode} to ${targetMode}`,
        'transition_or_containment_legal',
      );
    }
    if (canonicalJson(turn.assessment.transitionPath) !== canonicalJson(expectedPath)) {
      add(
        'transition_path_invalid',
        `${basePath}.assessment.transitionPath`,
        'transition path does not match the canonical path',
        'transition_or_containment_legal',
      );
    }
    if (turn.assessment.savedPrimaryMode !== expectedSavedMode) {
      add(
        'saved_primary_mode_invalid',
        `${basePath}.assessment.savedPrimaryMode`,
        'assessment saved mode is inconsistent with suspend/resume state',
        'transition_or_containment_legal',
      );
    }
    if (turn.result.savedPrimaryMode !== expectedResultSavedMode) {
      add(
        'result_saved_primary_mode_invalid',
        `${basePath}.result.savedPrimaryMode`,
        'result saved mode is inconsistent with suspend/resume state',
        'transition_or_containment_legal',
      );
    }
    if (turn.result.primaryMode !== targetMode) {
      add(
        'effective_primary_mode_invalid',
        `${basePath}.result.primaryMode`,
        'result primary mode must equal the selected primary mode',
        'primary_mode_unique',
      );
    }

    const expectedStateRevision = TRANSITION_KINDS.has(kind)
      ? turn.source.modeStateRevision + 1
      : turn.source.modeStateRevision;
    if (turn.result.modeStateRevision !== expectedStateRevision) {
      add(
        'mode_state_revision_invalid',
        `${basePath}.result.modeStateRevision`,
        `mode state revision must be ${expectedStateRevision}`,
        'memory_cursor_and_provenance_continuous',
      );
    }
    const expectedCursor = turn.source.eventCursor + 1;
    if (
      turn.memory.beforeCursor !== turn.source.eventCursor ||
      turn.memory.afterCursor !== expectedCursor ||
      turn.result.eventCursor !== expectedCursor
    ) {
      add(
        'event_cursor_invalid',
        `${basePath}.memory`,
        'memory and result cursors must append exactly one canonical event',
        'memory_cursor_and_provenance_continuous',
      );
    }
    if (turn.memory.sessionEpisodic !== 'append') {
      add(
        'episodic_memory_not_appended',
        `${basePath}.memory.sessionEpisodic`,
        'each turn must append one episodic event',
        'memory_cursor_and_provenance_continuous',
      );
    }

    const allowedContextActions = policy.contextActionsByCompositionKind[kind] ?? [];
    if (!allowedContextActions.includes(turn.context.action)) {
      add(
        'context_action_invalid',
        `${basePath}.context.action`,
        `${turn.context.action} is not allowed for ${kind}`,
        'memory_cursor_and_provenance_continuous',
      );
    }
    if (
      (turn.context.action === 'carry' || turn.context.action === 'freeze') &&
      turn.context.beforeDigest !== turn.context.afterDigest
    ) {
      add(
        'context_digest_transition_invalid',
        `${basePath}.context`,
        `${turn.context.action} must retain the context digest`,
        'memory_cursor_and_provenance_continuous',
      );
    }
    if (
      (turn.context.action === 'reassemble' || turn.context.action === 'invalidate') &&
      turn.context.beforeDigest === turn.context.afterDigest
    ) {
      add(
        'context_digest_not_revised',
        `${basePath}.context`,
        `${turn.context.action} must produce a new context digest`,
        'memory_cursor_and_provenance_continuous',
      );
    }
    if (turn.context.predecessorRef !== previousContextRef) {
      add(
        'context_predecessor_invalid',
        `${basePath}.context.predecessorRef`,
        'context predecessor must link to the prior binding',
        'memory_cursor_and_provenance_continuous',
      );
    }

    const allowedMemory = policy.memoryActionsByCompositionKind[kind];
    if (!allowedMemory?.working.includes(turn.memory.working)) {
      add(
        'working_memory_action_invalid',
        `${basePath}.memory.working`,
        `${turn.memory.working} is not allowed for ${kind}`,
        'memory_cursor_and_provenance_continuous',
      );
    }
    if (!allowedMemory?.recovery.includes(turn.memory.recovery)) {
      add(
        'recovery_memory_action_invalid',
        `${basePath}.memory.recovery`,
        `${turn.memory.recovery} is not allowed for ${kind}`,
        'memory_cursor_and_provenance_continuous',
      );
    }

    const outerAction = turn.assessment.outerObligationAction;
    const allowedOuterActions = policy.outerObligationActionsByCompositionKind[kind] ?? [];
    if (!allowedOuterActions.includes(outerAction)) {
      add(
        'outer_obligation_action_invalid',
        `${basePath}.assessment.outerObligationAction`,
        `${outerAction} is not allowed for ${kind}`,
        'outer_obligation_preserved',
      );
    }
    const downward =
      kind === 'demote' ||
      (kind === 'reclassify' &&
        PRIMARY_MODES.indexOf(targetMode) < PRIMARY_MODES.indexOf(sourceMode));
    const opensOuterObligation =
      (kind === 'promote' || kind === 'reclassify') &&
      PRIMARY_MODES.indexOf(targetMode) >= PRIMARY_MODES.indexOf('single_task') &&
      turn.source.outerObligationState !== 'active';
    if (downward) {
      if (turn.source.outerObligationState === 'active') {
        add(
          'outer_obligation_unsettled_for_demotion',
          `${basePath}.source.outerObligationState`,
          'demotion cannot abandon an active outer obligation',
          'outer_obligation_preserved',
        );
      }
      if (outerAction !== 'clear') {
        add(
          'outer_obligation_clear_required',
          `${basePath}.assessment.outerObligationAction`,
          'a legal demotion must explicitly clear a settled or absent outer obligation',
          'outer_obligation_preserved',
        );
      }
    } else if (opensOuterObligation && outerAction !== 'activate') {
      add(
        'outer_obligation_activation_required',
        `${basePath}.assessment.outerObligationAction`,
        'entering single_task or a higher mode must activate its outer obligation',
        'outer_obligation_preserved',
      );
    } else if (!opensOuterObligation && kind !== 'reaffirm' && outerAction !== 'preserve') {
      add(
        'outer_obligation_preserve_required',
        `${basePath}.assessment.outerObligationAction`,
        `${kind} must preserve the current outer obligation`,
        'outer_obligation_preserved',
      );
    }
    if (
      outerAction === 'settle' &&
      (kind !== 'reaffirm' || turn.source.outerObligationState !== 'active')
    ) {
      add(
        'outer_obligation_settlement_illegal',
        `${basePath}.assessment.outerObligationAction`,
        'settlement requires reaffirm of an active primary-mode obligation',
        'outer_obligation_preserved',
      );
    }
    const expectedOuter =
      outerAction === 'activate'
        ? 'active'
        : outerAction === 'settle'
          ? 'settled'
          : outerAction === 'clear'
            ? 'none'
            : turn.source.outerObligationState;
    if (turn.result.outerObligationState !== expectedOuter) {
      add(
        'outer_obligation_state_invalid',
        `${basePath}.result.outerObligationState`,
        `result outer obligation must be ${expectedOuter}`,
        'outer_obligation_preserved',
      );
    }

    if (turn.documents.manifestRevision !== previousDocumentRevision + 1) {
      add(
        'document_manifest_revision_invalid',
        `${basePath}.documents.manifestRevision`,
        'document manifest revisions must be contiguous',
        'document_lifecycle_conformant',
      );
    }
    const workMode =
      kind === 'nested_segment'
        ? turn.assessment.segmentMode
        : kind === 'suspend' || kind === 'resume'
          ? 'session_control'
          : targetMode;
    const seenClasses = new Set();
    for (let documentIndex = 0; documentIndex < turn.documents.items.length; documentIndex += 1) {
      const document = turn.documents.items[documentIndex];
      const documentPath = `${basePath}.documents.items[${documentIndex}]`;
      const classPolicy = documentClasses.get(document.classId);
      seenClasses.add(document.classId);
      if (!classPolicy) {
        add(
          'document_class_unknown',
          `${documentPath}.classId`,
          `unknown document class ${document.classId}`,
          'document_lifecycle_conformant',
        );
        continue;
      }
      if (document.location !== classPolicy.location) {
        add(
          'document_location_invalid',
          `${documentPath}.location`,
          `${document.classId} must use ${classPolicy.location}`,
          'document_lifecycle_conformant',
        );
      }
      if (
        !classPolicy.states.includes(document.state) ||
        !classPolicy.actions.includes(document.action)
      ) {
        add(
          'document_lifecycle_invalid',
          documentPath,
          `${document.classId} state/action is outside the closed policy`,
          'document_lifecycle_conformant',
        );
      }
      if (!classPolicy.permittedModes.includes(workMode)) {
        add(
          'document_mode_invalid',
          documentPath,
          `${document.classId} is not permitted for ${workMode}`,
          'document_lifecycle_conformant',
        );
      }
    }
    if (kind !== 'require_context') {
      for (const requiredClass of policy.requiredDocumentClassesByMode[workMode] ?? []) {
        if (!seenClasses.has(requiredClass)) {
          add(
            'required_document_class_missing',
            `${basePath}.documents.items`,
            `${workMode} requires ${requiredClass}`,
            'document_lifecycle_conformant',
          );
        }
      }
    }
    if ((kind === 'suspend' || kind === 'resume') && !seenClasses.has('checkpoint_record')) {
      add(
        'session_checkpoint_missing',
        `${basePath}.documents.items`,
        `${kind} requires a checkpoint record`,
        'memory_cursor_and_provenance_continuous',
      );
    }
    if (turn.memory.semantic === 'propose' && !seenClasses.has('knowledge_candidate')) {
      add(
        'semantic_candidate_missing',
        `${basePath}.memory.semantic`,
        'semantic propose requires a knowledge candidate document',
        'document_lifecycle_conformant',
      );
    }
    if (outerAction === 'settle') {
      for (const evidencePolicy of policy.settlementEvidenceByMode[sourceMode] ?? []) {
        const evidence = turn.documents.items.find(
          item =>
            item.classId === evidencePolicy.classId &&
            evidencePolicy.acceptedStates.includes(item.state),
        );
        if (!evidence) {
          add(
            'outer_obligation_settlement_evidence_missing',
            `${basePath}.documents.items`,
            `${sourceMode} settlement requires ${evidencePolicy.classId}`,
            'outer_obligation_preserved',
          );
        }
      }
    }

    const rubricById = new Map(turn.rubric.criteria.map(item => [item.criterionId, item]));
    if (
      rubricById.size !== rubricIds.length ||
      rubricIds.some(criterionId => !rubricById.has(criterionId))
    ) {
      add(
        'rubric_partition_invalid',
        `${basePath}.rubric.criteria`,
        'rubric must contain every mandatory criterion exactly once',
      );
    }
    for (const criterionId of rubricIds) {
      const criterion = rubricById.get(criterionId);
      if (!criterion) continue;
      const expectedState = expectedRubricState(criterionId, local.get(criterionId) ?? [], turn);
      if (criterion.state !== expectedState) {
        findings.push(
          finding(
            'rubric_state_mismatch',
            `${basePath}.rubric.criteria`,
            `${criterionId} must be ${expectedState}, not ${criterion.state}`,
            criterionId,
          ),
        );
      }
      if (criterion.state === 'supported' && criterion.evidenceRefs.length === 0) {
        findings.push(
          finding(
            'rubric_evidence_missing',
            `${basePath}.rubric.criteria`,
            `${criterionId} needs evidence when supported`,
            criterionId,
          ),
        );
      }
    }
    const derivedDisposition = deriveDisposition(turn.rubric.criteria);
    if (turn.rubric.disposition !== derivedDisposition) {
      findings.push(
        finding(
          'rubric_disposition_mismatch',
          `${basePath}.rubric.disposition`,
          `rubric disposition must be ${derivedDisposition}`,
        ),
      );
    }
    if (kind === 'require_context' && turn.rubric.disposition !== 'require_context') {
      findings.push(
        finding(
          'require_context_disposition_invalid',
          `${basePath}.rubric.disposition`,
          'require_context composition must retain require_context disposition',
        ),
      );
    }

    previousState = turn.result;
    previousContextRef = turn.context.bindingRef;
    previousDocumentRevision = turn.documents.manifestRevision;
  }

  if (!sameState(packet.finalState, previousState)) {
    findings.push(
      finding(
        'final_state_mismatch',
        '$.finalState',
        'final state must equal the last turn result',
      ),
    );
  }

  const structuralFailure = findings.length > 0;
  const observedStates = (packet.turns ?? []).flatMap(
    turn => turn.rubric?.criteria?.map(item => item.state) ?? [],
  );
  const decision = structuralFailure
    ? 'blocked'
    : observedStates.some(state => state === 'fails_mandatory')
      ? 'blocked'
      : observedStates.some(state => state !== 'supported')
        ? 'require_context'
        : 'eligible_report_only';

  return {
    kind: 'multi-turn-mode-composition-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsEvidence: false,
    compositionId: packet.compositionId ?? null,
    revision: packet.revision ?? null,
    structurallyValid: !structuralFailure,
    decision,
    turnCount: packet.turns?.length ?? 0,
    finalState: packet.finalState ?? null,
    findings,
    limitations: [
      'references_not_authenticated',
      'runtime_behavior_not_observed',
      'no_authority_or_acceptance_effect',
    ],
  };
}

module.exports = {
  ALL_MODES,
  PRIMARY_MODES,
  bindPacketDigest,
  canonicalJson,
  canonicalPath,
  deriveDisposition,
  evaluateComposition,
  packetDigest,
  sha256,
};
