const crypto = require('node:crypto');

const PRIMARY_LADDER = Object.freeze([
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
]);
const ALL_MODES = Object.freeze([...PRIMARY_LADDER, 'session_control']);
const TRANSITION_KINDS = new Set([
  'reaffirm',
  'promote',
  'demote',
  'reclassify',
  'suspend',
  'resume',
]);
const GUARD_STATUSES = new Set(['satisfied', 'not_applicable', 'missing', 'unknown']);
const GUARD_FIELDS = Object.freeze([
  'context',
  'plan',
  'capability',
  'authority',
  'admission',
  'resourceSettlement',
]);
const SESSION_ACTIONS = new Set([
  'observe',
  'pause',
  'resume',
  'cancel',
  'retry',
  'recover',
  'transfer',
  'archive',
  'fork',
]);
const DIGEST_RE = /^sha256:[a-f0-9]{64}$/;
const REF_RE = /^[A-Za-z0-9][A-Za-z0-9._:/-]{2,199}$/;
const REASON_RE = /^[a-z0-9][a-z0-9_-]{0,99}$/;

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

function finding(id, reason, path, category = 'error') {
  return { id, reason, path, category };
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function exactKeys(value, allowed, required, path, findings) {
  if (!isPlainObject(value)) {
    findings.push(finding('object_required', `${path} must be an object`, path));
    return false;
  }
  for (const key of required) {
    if (!(key in value))
      findings.push(
        finding('required_field_missing', `${path}.${key} is required`, `${path}.${key}`),
      );
  }
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key))
      findings.push(finding('unknown_field', `${path}.${key} is not allowed`, `${path}.${key}`));
  }
  return true;
}

function stringRef(value, path, findings) {
  if (typeof value !== 'string' || !REF_RE.test(value)) {
    findings.push(
      finding('invalid_reference', `${path} must be an opaque portable reference`, path),
    );
  }
}

function digest(value, path, findings) {
  if (typeof value !== 'string' || !DIGEST_RE.test(value)) {
    findings.push(finding('invalid_digest', `${path} must be a sha256 digest`, path));
  }
}

function integer(value, path, findings, minimum = 0) {
  if (!Number.isInteger(value) || value < minimum) {
    findings.push(finding('invalid_integer', `${path} must be an integer >= ${minimum}`, path));
  }
}

function uniqueEnumArray(value, allowed, path, findings, { min = 0 } = {}) {
  if (!Array.isArray(value) || value.length < min) {
    findings.push(finding('invalid_array', `${path} must contain at least ${min} item(s)`, path));
    return;
  }
  if (new Set(value).size !== value.length) {
    findings.push(finding('duplicate_array_item', `${path} must not contain duplicates`, path));
  }
  value.forEach((item, index) => {
    if (!allowed.has(item))
      findings.push(
        finding('invalid_array_item', `${path}[${index}] is not allowed`, `${path}[${index}]`),
      );
  });
}

function validateStructure(packet) {
  const findings = [];
  const top = [
    'kind',
    'transitionId',
    'stage',
    'catalog',
    'objective',
    'source',
    'request',
    'selection',
    'path',
    'guards',
    'session',
    'observation',
    'integrity',
  ];
  if (!exactKeys(packet, top, top, '$', findings)) return findings;
  if (packet.kind !== 'ai-execution-mode-transition/v1')
    findings.push(
      finding('kind_invalid', 'kind must be ai-execution-mode-transition/v1', '$.kind'),
    );
  stringRef(packet.transitionId, '$.transitionId', findings);
  if (!['pre_transition', 'post_transition'].includes(packet.stage))
    findings.push(finding('stage_invalid', 'stage is not supported', '$.stage'));

  if (
    exactKeys(
      packet.catalog,
      ['modeCatalogDigest', 'operationCatalogDigest', 'routingCatalogDigest'],
      ['modeCatalogDigest', 'operationCatalogDigest', 'routingCatalogDigest'],
      '$.catalog',
      findings,
    )
  ) {
    for (const key of ['modeCatalogDigest', 'operationCatalogDigest', 'routingCatalogDigest'])
      digest(packet.catalog[key], `$.catalog.${key}`, findings);
  }
  if (
    exactKeys(
      packet.objective,
      ['id', 'revision', 'digest'],
      ['id', 'revision', 'digest'],
      '$.objective',
      findings,
    )
  ) {
    stringRef(packet.objective.id, '$.objective.id', findings);
    integer(packet.objective.revision, '$.objective.revision', findings, 1);
    digest(packet.objective.digest, '$.objective.digest', findings);
  }
  if (
    exactKeys(
      packet.source,
      ['mode', 'objectiveRevision', 'stateRevision', 'evidenceRef'],
      ['mode', 'objectiveRevision', 'stateRevision', 'evidenceRef'],
      '$.source',
      findings,
    )
  ) {
    if (!ALL_MODES.includes(packet.source.mode))
      findings.push(finding('mode_invalid', 'source mode is unknown', '$.source.mode'));
    integer(packet.source.objectiveRevision, '$.source.objectiveRevision', findings, 1);
    integer(packet.source.stateRevision, '$.source.stateRevision', findings, 0);
    stringRef(packet.source.evidenceRef, '$.source.evidenceRef', findings);
  }
  if (
    exactKeys(
      packet.request,
      ['kind', 'targetMode', 'expectedSourceRevision', 'eventRef', 'reasonCodes'],
      ['kind', 'targetMode', 'expectedSourceRevision', 'eventRef', 'reasonCodes'],
      '$.request',
      findings,
    )
  ) {
    if (!TRANSITION_KINDS.has(packet.request.kind))
      findings.push(
        finding('transition_kind_invalid', 'transition kind is unknown', '$.request.kind'),
      );
    if (!ALL_MODES.includes(packet.request.targetMode))
      findings.push(finding('mode_invalid', 'target mode is unknown', '$.request.targetMode'));
    integer(packet.request.expectedSourceRevision, '$.request.expectedSourceRevision', findings, 0);
    stringRef(packet.request.eventRef, '$.request.eventRef', findings);
    uniqueEnumArray(
      packet.request.reasonCodes,
      { has: item => REASON_RE.test(item) },
      '$.request.reasonCodes',
      findings,
      { min: 1 },
    );
  }
  if (
    exactKeys(
      packet.selection,
      [
        'selectedMode',
        'eligibleModeIds',
        'incompleteModeIds',
        'rejectedModeIds',
        'unknowns',
        'evidenceRef',
      ],
      [
        'selectedMode',
        'eligibleModeIds',
        'incompleteModeIds',
        'rejectedModeIds',
        'unknowns',
        'evidenceRef',
      ],
      '$.selection',
      findings,
    )
  ) {
    if (!ALL_MODES.includes(packet.selection.selectedMode))
      findings.push(
        finding('mode_invalid', 'selected mode is unknown', '$.selection.selectedMode'),
      );
    const modeSet = new Set(ALL_MODES);
    for (const field of ['eligibleModeIds', 'incompleteModeIds', 'rejectedModeIds'])
      uniqueEnumArray(packet.selection[field], modeSet, `$.selection.${field}`, findings);
    uniqueEnumArray(
      packet.selection.unknowns,
      { has: item => REASON_RE.test(item) },
      '$.selection.unknowns',
      findings,
    );
    stringRef(packet.selection.evidenceRef, '$.selection.evidenceRef', findings);
  }
  uniqueEnumArray(packet.path, new Set(ALL_MODES), '$.path', findings, { min: 1 });

  const guardKeys = [...GUARD_FIELDS, 'blockerCodes', 'evidenceRefs', 'selfGrantedAuthority'];
  if (exactKeys(packet.guards, guardKeys, guardKeys, '$.guards', findings)) {
    for (const field of GUARD_FIELDS) {
      if (!GUARD_STATUSES.has(packet.guards[field]))
        findings.push(
          finding('guard_status_invalid', `${field} guard status is invalid`, `$.guards.${field}`),
        );
    }
    uniqueEnumArray(
      packet.guards.blockerCodes,
      { has: item => REASON_RE.test(item) },
      '$.guards.blockerCodes',
      findings,
    );
    if (!Array.isArray(packet.guards.evidenceRefs) || packet.guards.evidenceRefs.length < 1)
      findings.push(
        finding(
          'guard_evidence_missing',
          'at least one guard evidence ref is required',
          '$.guards.evidenceRefs',
        ),
      );
    else
      packet.guards.evidenceRefs.forEach((ref, index) =>
        stringRef(ref, `$.guards.evidenceRefs[${index}]`, findings),
      );
    if (typeof packet.guards.selfGrantedAuthority !== 'boolean')
      findings.push(
        finding(
          'invalid_boolean',
          'selfGrantedAuthority must be boolean',
          '$.guards.selfGrantedAuthority',
        ),
      );
  }

  if (packet.session !== null) {
    const keys = [
      'sessionRef',
      'expectedRevision',
      'suspendedPrimaryMode',
      'action',
      'authorityRef',
    ];
    if (exactKeys(packet.session, keys, keys, '$.session', findings)) {
      stringRef(packet.session.sessionRef, '$.session.sessionRef', findings);
      integer(packet.session.expectedRevision, '$.session.expectedRevision', findings, 0);
      if (!PRIMARY_LADDER.includes(packet.session.suspendedPrimaryMode))
        findings.push(
          finding(
            'session_primary_mode_invalid',
            'suspended mode must be a primary mode',
            '$.session.suspendedPrimaryMode',
          ),
        );
      if (!SESSION_ACTIONS.has(packet.session.action))
        findings.push(
          finding('session_action_invalid', 'session action is unknown', '$.session.action'),
        );
      stringRef(packet.session.authorityRef, '$.session.authorityRef', findings);
    }
  }
  if (packet.observation !== null) {
    const keys = ['mode', 'objectiveRevision', 'stateRevision', 'convergence', 'evidenceRef'];
    if (exactKeys(packet.observation, keys, keys, '$.observation', findings)) {
      if (!ALL_MODES.includes(packet.observation.mode))
        findings.push(finding('mode_invalid', 'observed mode is unknown', '$.observation.mode'));
      integer(packet.observation.objectiveRevision, '$.observation.objectiveRevision', findings, 1);
      integer(packet.observation.stateRevision, '$.observation.stateRevision', findings, 1);
      if (!['converged', 'diverged', 'unknown'].includes(packet.observation.convergence))
        findings.push(
          finding(
            'convergence_invalid',
            'observation convergence is invalid',
            '$.observation.convergence',
          ),
        );
      stringRef(packet.observation.evidenceRef, '$.observation.evidenceRef', findings);
    }
  }
  if (exactKeys(packet.integrity, ['packetDigest'], ['packetDigest'], '$.integrity', findings))
    digest(packet.integrity.packetDigest, '$.integrity.packetDigest', findings);
  return findings;
}

function canonicalPrimaryPath(source, target) {
  const from = PRIMARY_LADDER.indexOf(source);
  const to = PRIMARY_LADDER.indexOf(target);
  if (from < 0 || to < 0) return null;
  if (from === to) return [source];
  const direction = from < to ? 1 : -1;
  const path = [];
  for (let index = from; ; index += direction) {
    path.push(PRIMARY_LADDER[index]);
    if (index === to) break;
  }
  return path;
}

function expectedPath(packet) {
  const source = packet.source.mode;
  const target = packet.request.targetMode;
  switch (packet.request.kind) {
    case 'reaffirm':
      return source === target ? [source] : null;
    case 'promote': {
      const path = canonicalPrimaryPath(source, target);
      return path &&
        path.length > 1 &&
        PRIMARY_LADDER.indexOf(target) > PRIMARY_LADDER.indexOf(source)
        ? path
        : null;
    }
    case 'demote': {
      const path = canonicalPrimaryPath(source, target);
      return path &&
        path.length > 1 &&
        PRIMARY_LADDER.indexOf(target) < PRIMARY_LADDER.indexOf(source)
        ? path
        : null;
    }
    case 'reclassify': {
      const path = canonicalPrimaryPath(source, target);
      return path && path.length > 1 ? path : null;
    }
    case 'suspend':
      return PRIMARY_LADDER.includes(source) && target === 'session_control'
        ? [source, target]
        : null;
    case 'resume':
      return source === 'session_control' && PRIMARY_LADDER.includes(target)
        ? [source, target]
        : null;
    default:
      return null;
  }
}

function requiredGuardFields(packet) {
  const target = packet.request.targetMode;
  if (target === 'communication')
    return packet.source.mode === target ? [] : ['resourceSettlement'];
  if (target === 'investigation') {
    const fields = ['context', 'capability'];
    if (PRIMARY_LADDER.indexOf(packet.source.mode) > PRIMARY_LADDER.indexOf(target))
      fields.push('resourceSettlement');
    return fields;
  }
  if (['single_task', 'loop', 'orchestration'].includes(target)) return [...GUARD_FIELDS];
  if (target === 'session_control') {
    const fields = ['context', 'capability', 'authority'];
    if (packet.session?.action !== 'observe') fields.push('plan', 'admission');
    return fields;
  }
  if (packet.source.mode === 'session_control') return [...GUARD_FIELDS];
  return [];
}

function compareCatalogBinding(packet, catalogs, findings) {
  const expected = {
    modeCatalogDigest: catalogs.modeCatalogDigest,
    operationCatalogDigest: catalogs.operationCatalogDigest,
    routingCatalogDigest: catalogs.routingCatalogDigest,
  };
  for (const [key, value] of Object.entries(expected)) {
    if (packet.catalog[key] !== value)
      findings.push(
        finding(
          'catalog_digest_mismatch',
          `${key} does not match the current catalog`,
          `$.catalog.${key}`,
        ),
      );
  }
  if (canonicalJson(catalogs.primaryLadder) !== canonicalJson(PRIMARY_LADDER))
    findings.push(
      finding(
        'catalog_primary_ladder_mismatch',
        'operation catalog primary ladder does not match the contract',
        '$.catalog.operationCatalogDigest',
      ),
    );
  if (catalogs.sessionControlSeparateBranch !== true)
    findings.push(
      finding(
        'catalog_session_branch_mismatch',
        'operation catalog must keep session_control separate',
        '$.catalog.operationCatalogDigest',
      ),
    );
}

function evaluateTransition(packet, catalogs) {
  const structuralFindings = validateStructure(packet);
  if (structuralFindings.length === 0) {
    compareCatalogBinding(packet, catalogs, structuralFindings);
    if (packet.integrity.packetDigest !== packetDigest(packet))
      structuralFindings.push(
        finding(
          'packet_digest_mismatch',
          'packet digest does not match canonical packet content',
          '$.integrity.packetDigest',
        ),
      );
  }
  const findings = [...structuralFindings];
  let decision = 'invalid_transition_packet';

  if (structuralFindings.length === 0) {
    const expected = expectedPath(packet);
    if (packet.request.expectedSourceRevision !== packet.source.stateRevision)
      findings.push(
        finding(
          'source_revision_stale',
          'expected source revision differs from the observed source revision',
          '$.request.expectedSourceRevision',
          'stale',
        ),
      );
    if (packet.source.objectiveRevision > packet.objective.revision)
      findings.push(
        finding(
          'objective_revision_regressed',
          'transition objective revision is older than the source objective revision',
          '$.objective.revision',
        ),
      );
    if (packet.selection.selectedMode !== packet.request.targetMode)
      findings.push(
        finding(
          'selected_target_mismatch',
          'classification did not select the requested target mode',
          '$.selection.selectedMode',
          'reclassify',
        ),
      );
    if (!packet.selection.eligibleModeIds.includes(packet.selection.selectedMode))
      findings.push(
        finding(
          'selected_mode_not_eligible',
          'selected mode is not in eligibleModeIds',
          '$.selection.eligibleModeIds',
          'reclassify',
        ),
      );
    const classifiedModes = [
      ...packet.selection.eligibleModeIds,
      ...packet.selection.incompleteModeIds,
      ...packet.selection.rejectedModeIds,
    ];
    if (new Set(classifiedModes).size !== classifiedModes.length)
      findings.push(
        finding(
          'classification_partition_overlap',
          'eligible, incomplete and rejected mode sets must be disjoint',
          '$.selection',
          'reclassify',
        ),
      );
    if (
      classifiedModes.length !== ALL_MODES.length ||
      ALL_MODES.some(mode => !classifiedModes.includes(mode))
    )
      findings.push(
        finding(
          'classification_partition_incomplete',
          'classification must account for every mode exactly once',
          '$.selection',
          'reclassify',
        ),
      );
    if (expected === null)
      findings.push(
        finding(
          'transition_kind_source_target_invalid',
          'transition kind is incompatible with source and target',
          '$.request.kind',
        ),
      );
    else if (canonicalJson(packet.path) !== canonicalJson(expected))
      findings.push(
        finding('transition_path_invalid', `path must be ${expected.join(' -> ')}`, '$.path'),
      );
    if (packet.guards.selfGrantedAuthority)
      findings.push(
        finding(
          'self_granted_authority',
          'a transition cannot grant its own authority',
          '$.guards.selfGrantedAuthority',
        ),
      );
    for (const code of packet.guards.blockerCodes)
      findings.push(
        finding('non_compensatory_blocker', `hard blocker: ${code}`, '$.guards.blockerCodes'),
      );

    const usesSession =
      packet.source.mode === 'session_control' || packet.request.targetMode === 'session_control';
    if (usesSession && packet.session === null)
      findings.push(
        finding(
          'session_binding_missing',
          'session branch requires a session binding',
          '$.session',
          'context',
        ),
      );
    if (!usesSession && packet.session !== null)
      findings.push(
        finding(
          'session_binding_unexpected',
          'primary-ladder transition must not carry a session binding',
          '$.session',
        ),
      );
    if (
      packet.request.kind === 'suspend' &&
      packet.session?.suspendedPrimaryMode !== packet.source.mode
    )
      findings.push(
        finding(
          'suspended_primary_mode_mismatch',
          'suspend must save the source primary mode',
          '$.session.suspendedPrimaryMode',
        ),
      );
    if (packet.request.kind === 'suspend' && packet.session?.action === 'resume')
      findings.push(
        finding(
          'suspend_action_mismatch',
          'suspend transition cannot use session action resume',
          '$.session.action',
        ),
      );
    if (packet.request.kind === 'resume') {
      if (packet.session?.suspendedPrimaryMode !== packet.request.targetMode)
        findings.push(
          finding(
            'resume_target_mismatch',
            'resume must return to the saved primary mode',
            '$.request.targetMode',
          ),
        );
      if (packet.session?.action !== 'resume')
        findings.push(
          finding(
            'resume_action_mismatch',
            'resume transition requires session action resume',
            '$.session.action',
          ),
        );
    }

    for (const field of requiredGuardFields(packet)) {
      const status = packet.guards[field];
      if (status === 'missing' || status === 'unknown')
        findings.push(
          finding(
            'required_guard_incomplete',
            `${field} guard is ${status}`,
            `$.guards.${field}`,
            'context',
          ),
        );
      else if (status !== 'satisfied')
        findings.push(
          finding(
            'required_guard_not_satisfied',
            `${field} guard must be satisfied`,
            `$.guards.${field}`,
          ),
        );
    }
    for (const unknown of packet.selection.unknowns)
      findings.push(
        finding(
          'selection_unknown',
          `classification unknown: ${unknown}`,
          '$.selection.unknowns',
          'context',
        ),
      );
    if (packet.stage === 'pre_transition' && packet.observation !== null)
      findings.push(
        finding(
          'pre_transition_observation_forbidden',
          'pre-transition packet must not claim target observation',
          '$.observation',
        ),
      );

    const ids = new Set(findings.map(item => item.id));
    if (ids.has('source_revision_stale')) decision = 'stale_transition_request';
    else if (findings.some(item => item.category === 'reclassify'))
      decision = 'reclassification_required';
    else if (findings.some(item => item.category === 'error'))
      decision = 'transition_not_permitted';
    else if (findings.some(item => item.category === 'context')) decision = 'require_context';
    else if (packet.stage === 'pre_transition') decision = 'report_only_transition_candidate';
    else if (packet.observation === null) {
      findings.push(
        finding(
          'transition_observation_missing',
          'post-transition evaluation requires a separate observation',
          '$.observation',
          'reconcile',
        ),
      );
      decision = 'transition_reconciliation_required';
    } else {
      if (packet.observation.mode !== packet.request.targetMode)
        findings.push(
          finding(
            'observed_mode_diverged',
            'observed mode differs from requested target',
            '$.observation.mode',
            'reconcile',
          ),
        );
      if (packet.observation.objectiveRevision !== packet.objective.revision)
        findings.push(
          finding(
            'observed_objective_revision_diverged',
            'observed objective revision differs from the transition objective',
            '$.observation.objectiveRevision',
            'reconcile',
          ),
        );
      if (packet.observation.stateRevision <= packet.source.stateRevision)
        findings.push(
          finding(
            'observed_revision_not_newer',
            'observed state revision must be newer than the source revision',
            '$.observation.stateRevision',
            'reconcile',
          ),
        );
      if (packet.observation.convergence !== 'converged')
        findings.push(
          finding(
            'observed_transition_not_converged',
            'observed transition is not converged',
            '$.observation.convergence',
            'reconcile',
          ),
        );
      decision = findings.some(item => item.category === 'reconcile')
        ? 'transition_reconciliation_required'
        : 'transition_observed';
    }
  }

  findings.sort((a, b) =>
    `${a.id}\u0000${a.path}\u0000${a.reason}`.localeCompare(
      `${b.id}\u0000${b.path}\u0000${b.reason}`,
    ),
  );
  return {
    kind: 'ai-execution-mode-transition-report/v1',
    status: 'report_only',
    structurallyValid: structuralFindings.length === 0,
    decision,
    sourceMode: packet?.source?.mode ?? null,
    requestedMode: packet?.request?.targetMode ?? null,
    selectedMode: packet?.selection?.selectedMode ?? null,
    path: Array.isArray(packet?.path) ? packet.path : [],
    observedMode: packet?.observation?.mode ?? null,
    findings,
    authorityEffect: 'none',
    acceptedAsEvidence: false,
  };
}

module.exports = {
  ALL_MODES,
  PRIMARY_LADDER,
  bindPacketDigest,
  canonicalJson,
  evaluateTransition,
  packetDigest,
  sha256,
};
