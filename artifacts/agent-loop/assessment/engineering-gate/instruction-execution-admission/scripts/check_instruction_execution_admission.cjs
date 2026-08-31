#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../../..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE_ROOT, 'schemas/instruction-execution-admission.schema.json'),
    'utf8',
  ),
);
const SCHEMA_V2 = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE_ROOT, 'schemas/instruction-execution-admission-v2.schema.json'),
    'utf8',
  ),
);
const CATALOG_REF =
  'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode-operation.policy.json';
const CATALOG_PATH = path.join(REPO_ROOT, CATALOG_REF);
const MAX_V2_PACKET_BYTES = 262144;
const MAX_V2_EVIDENCE_ITEMS = 256;
const MAX_V2_PACKET_ID_BYTES = 512;
const DECISIONS = new Set([
  'report_only_candidate',
  'require_context',
  'not_admitted',
  'legacy_unverified',
]);
const SETTLED = new Set(['not_applicable', 'completed', 'released', 'retained']);
const PHASE_STATES = new Set([
  'planned',
  'ready',
  'executing',
  'candidate',
  'validating',
  'accepted',
  'integrated',
  'blocked_external',
  'replan_required',
  'completed',
  'superseded',
]);
const ALLOWED_SAME_PHASE_TRANSITIONS = new Set([
  'planned->ready',
  'ready->executing',
  'executing->candidate',
  'executing->blocked_external',
  'executing->replan_required',
  'candidate->validating',
  'validating->accepted',
  'validating->executing',
  'validating->blocked_external',
  'validating->replan_required',
  'accepted->integrated',
  'accepted->completed',
  'accepted->replan_required',
  'integrated->completed',
  'blocked_external->ready',
  'blocked_external->executing',
  'blocked_external->replan_required',
  'replan_required->superseded',
]);
const MUTATING_SESSION_ACTIONS = new Set([
  'pause',
  'resume',
  'cancel',
  'retry',
  'recover',
  'transfer',
  'archive',
  'fork',
]);
const READ_ONLY_CAPABILITY_BINDINGS = new Set(['capability_read', 'capability_observe']);
const UNSAFE_FINDINGS = new Set([
  'accepted_as_evidence_forbidden',
  'assignment_dependency_cycle',
  'assignment_dependency_self',
  'assignment_dependency_unknown',
  'authority_effect_forbidden',
  'catalog_digest_mismatch',
  'duplicate_evidence_ref',
  'duplicate_assignment_ref',
  'duplicate_dispatch_ref',
  'duplicate_task_ref',
  'duplicate_resource_ref',
  'duplicate_resource_settlement_receipt',
  'effect_authority_missing',
  'evidence_digest_mismatch',
  'evidence_origin_invalid',
  'evidence_ref_ambiguous',
  'evidence_role_mismatch',
  'evidence_role_separation_invalid',
  'evidence_stale',
  'instruction_packet_digest_mismatch',
  'investigation_capability_forbidden',
  'investigation_context_forbidden',
  'investigation_effect_forbidden',
  'investigation_writer_authority_forbidden',
  'mode_target_forbidden',
  'orchestration_resource_binding_mismatch',
  'orchestration_resource_orphan',
  'orchestration_resource_preflight_state_invalid',
  'post_effect_preflight',
  'pre_existing_resource_incompatible',
  'report_only_source_used_as_authority',
  'requested_observed_head_mismatch',
  'requested_observed_task_root_mismatch',
  'requested_observed_tree_mismatch',
  'requested_observed_worktree_mismatch',
  'sensitive_payload',
  'session_revision_mismatch',
  'session_observe_effect_forbidden',
  'session_workspace_authority_inheritance',
  'task_dispatch_ref_collision',
  'transition_disallowed',
  'transition_state_invalid',
  'context_adoption_layer_order_invalid',
  'context_adoption_receipt_identity_duplicate',
  'provenance_actor_channel_invalid',
  'provenance_authority_class_forbidden',
  'provenance_authority_conflict',
  'provenance_authority_evidence_invalid',
  'provenance_causal_chain_invalid',
  'provenance_disposition_unsafe',
  'provenance_evidence_binding_invalid',
  'provenance_handoff_incomplete',
  'provenance_hitl_invalid',
  'provenance_lifecycle_mismatch',
  'provenance_objective_change_incomplete',
  'provenance_privacy_policy_invalid',
  'provenance_purpose_context_invalid',
  'provenance_recovery_invalid',
  'provenance_replay_authority_forbidden',
  'provenance_session_resume_incomplete',
  'provenance_terminal_channel_forbidden',
  'provenance_payload_limit_exceeded',
]);

const CONTEXT_ADOPTION_LAYER_ORDER = [
  'platform_framework_authority',
  'repository_routing_and_safety',
  'canonical_owner_rules',
  'task_objective',
  'role_stage_projection',
  'tool_output_evaluation',
  'runtime_narrowing',
];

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

function sha256(buffer) {
  return `sha256:${crypto.createHash('sha256').update(buffer).digest('hex')}`;
}

function computedDigest(packet) {
  const copy = JSON.parse(JSON.stringify(packet));
  if (copy.integrity && typeof copy.integrity === 'object') {
    delete copy.integrity.packetDigest;
  }
  return sha256(JSON.stringify(canonicalize(copy)));
}

function canonicalDigest(value) {
  return sha256(JSON.stringify(canonicalize(value)));
}

function computedAuthorityScopeDigest(scope) {
  const copy = JSON.parse(JSON.stringify(scope));
  delete copy.digest;
  return canonicalDigest(copy);
}

function computedTargetDigest(target) {
  return target ? canonicalDigest(target) : null;
}

function computedHandoffScopeDigest(handoff) {
  return canonicalDigest({
    handoffRef: handoff.handoffRef,
    capsuleRef: handoff.capsuleRef,
    capsuleDigest: handoff.capsuleDigest,
    sourceSessionRef: handoff.sourceSessionRef,
    targetSessionRef: handoff.targetSessionRef,
  });
}

function computedRecoveryScopeDigest(recovery) {
  return canonicalDigest({
    recoveryRef: recovery.recoveryRef,
    targetRef: recovery.targetRef,
    ownedPathsDigest: recovery.ownedPathsDigest,
    mode: recovery.mode,
    fromRecoveryEpoch: recovery.fromRecoveryEpoch,
    toRecoveryEpoch: recovery.toRecoveryEpoch,
  });
}

function computedOwnedPathsDigest(target) {
  return target ? canonicalDigest(target.writePaths) : null;
}

function currentCatalogDigest() {
  return sha256(fs.readFileSync(CATALOG_PATH));
}

function finding(id, reason, pointer = '$', category = 'operational') {
  return { severity: 'issue', category, id, pointer, reason };
}

function resolveRef(ref, rootSchema) {
  if (!ref.startsWith('#/$defs/')) throw new Error(`unsupported schema ref: ${ref}`);
  const key = ref.slice('#/$defs/'.length);
  if (!rootSchema.$defs[key]) throw new Error(`unknown schema ref: ${ref}`);
  return rootSchema.$defs[key];
}

function sameJson(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function validateSchema(value, schema = SCHEMA, pointer = '$', rootSchema = SCHEMA) {
  if (schema.$ref) {
    return validateSchema(value, resolveRef(schema.$ref, rootSchema), pointer, rootSchema);
  }
  if (schema.anyOf) {
    if (
      schema.anyOf.some(
        candidate => validateSchema(value, candidate, pointer, rootSchema).length === 0,
      )
    ) {
      return [];
    }
    return [finding('schema', 'value does not match any allowed schema', pointer, 'structural')];
  }

  const findings = [];
  if (Object.prototype.hasOwnProperty.call(schema, 'const') && !sameJson(value, schema.const)) {
    findings.push(
      finding('schema', `must equal ${JSON.stringify(schema.const)}`, pointer, 'structural'),
    );
    return findings;
  }
  if (schema.enum && !schema.enum.some(candidate => sameJson(value, candidate))) {
    findings.push(finding('schema', 'must be an allowed enum value', pointer, 'structural'));
    return findings;
  }

  if (schema.type === 'null') {
    if (value !== null) findings.push(finding('schema', 'must be null', pointer, 'structural'));
    return findings;
  }
  if (schema.type === 'boolean') {
    if (typeof value !== 'boolean')
      findings.push(finding('schema', 'must be boolean', pointer, 'structural'));
    return findings;
  }
  if (schema.type === 'integer') {
    if (!Number.isInteger(value)) {
      findings.push(finding('schema', 'must be integer', pointer, 'structural'));
      return findings;
    }
    if (schema.minimum !== undefined && value < schema.minimum) {
      findings.push(finding('schema', `must be >= ${schema.minimum}`, pointer, 'structural'));
    }
    return findings;
  }
  if (schema.type === 'string') {
    if (typeof value !== 'string') {
      findings.push(finding('schema', 'must be string', pointer, 'structural'));
      return findings;
    }
    if (schema.minLength && value.length < schema.minLength) {
      findings.push(
        finding('schema', `must have length >= ${schema.minLength}`, pointer, 'structural'),
      );
    }
    if (schema.maxLength && value.length > schema.maxLength) {
      findings.push(
        finding('schema', `must have length <= ${schema.maxLength}`, pointer, 'structural'),
      );
    }
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
      findings.push(finding('schema', `must match ${schema.pattern}`, pointer, 'structural'));
    }
    return findings;
  }
  if (schema.type === 'array') {
    if (!Array.isArray(value)) {
      findings.push(finding('schema', 'must be array', pointer, 'structural'));
      return findings;
    }
    if (schema.minItems && value.length < schema.minItems) {
      findings.push(
        finding('schema', `must contain at least ${schema.minItems} items`, pointer, 'structural'),
      );
    }
    if (schema.maxItems && value.length > schema.maxItems) {
      findings.push(
        finding('schema', `must contain at most ${schema.maxItems} items`, pointer, 'structural'),
      );
    }
    if (schema.uniqueItems) {
      const keys = value.map(item => JSON.stringify(canonicalize(item)));
      if (new Set(keys).size !== keys.length) {
        findings.push(finding('schema', 'array items must be unique', pointer, 'structural'));
      }
    }
    if (schema.items) {
      value.forEach((item, index) => {
        findings.push(...validateSchema(item, schema.items, `${pointer}[${index}]`, rootSchema));
      });
    }
    return findings;
  }
  if (schema.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      findings.push(finding('schema', 'must be object', pointer, 'structural'));
      return findings;
    }
    for (const key of schema.required || []) {
      if (!Object.prototype.hasOwnProperty.call(value, key)) {
        findings.push(
          finding('schema', `missing required property ${key}`, `${pointer}.${key}`, 'structural'),
        );
      }
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.prototype.hasOwnProperty.call(schema.properties || {}, key)) {
          findings.push(
            finding('schema', `unexpected property ${key}`, `${pointer}.${key}`, 'structural'),
          );
        }
      }
    }
    for (const [key, childSchema] of Object.entries(schema.properties || {})) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        findings.push(...validateSchema(value[key], childSchema, `${pointer}.${key}`, rootSchema));
      }
    }
  }
  return findings;
}

function walkSensitive(value, pointer = '$', findings = []) {
  if (typeof value === 'string') {
    let decodedValue = value;
    try {
      decodedValue = decodeURIComponent(value);
    } catch {
      decodedValue = value;
    }
    let scanValue = decodedValue;
    let uriUserInfo = false;
    let uriAuthorityInvalid = false;
    const hierarchicalUri = /[A-Za-z][A-Za-z0-9+.-]*:\/\/[^\s]*/g;
    scanValue = scanValue.replace(hierarchicalUri, uri => {
      const scheme = uri.slice(0, uri.indexOf(':')).toLowerCase();
      const suffixIndex = uri.search(/[?#]/);
      const address = suffixIndex === -1 ? uri : uri.slice(0, suffixIndex);
      let suffix = suffixIndex === -1 ? '' : uri.slice(suffixIndex);
      const authorityAndPath = address.slice(address.indexOf('//') + 2);
      const authority = authorityAndPath.split(/[/?#]/, 1)[0];
      if (authority.includes('@')) uriUserInfo = true;
      if (!authority) uriAuthorityInvalid = true;
      const fragmentIndex = suffix.indexOf('#');
      if (fragmentIndex !== -1) {
        const prefix = suffix.slice(0, fragmentIndex);
        const fragment = suffix.slice(fragmentIndex);
        if (/^#\/docs(?:\/|$)/.test(fragment)) {
          suffix = `${prefix}${' '.repeat(fragment.length)}`;
        }
      }
      return scheme === 'file' ? uri : `${' '.repeat(address.length)}${suffix}`;
    });
    const absolutePath =
      /(?:^|[^A-Za-z0-9+./])\/(?!\/)[^\s]*/.test(scanValue) ||
      /(?:^|[^A-Za-z0-9])[A-Za-z]:[\\/]/.test(scanValue) ||
      /(?:^|[^\\])\\\\[^\\\s]+\\/.test(scanValue) ||
      /(?:^|[^A-Za-z0-9+.-])file:\/{1,3}[^\s]*/i.test(decodedValue);
    const providerId =
      /(?:^|[^a-z0-9])(?:run|task|dispatch|ctx|term|wtr|msg|sess|session|runtime)[_:-](?:[a-f0-9]{12,}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})(?=$|[^a-z0-9])/i.test(
        decodedValue,
      );
    const secretText =
      /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/.test(decodedValue) ||
      uriUserInfo ||
      /(?:^|[^A-Za-z0-9])ghp_[A-Za-z0-9]{20,}(?=$|[^A-Za-z0-9])/i.test(decodedValue) ||
      /(?:^|[^A-Za-z0-9_-])sk-proj-[A-Za-z0-9_-]{20,}(?=$|[^A-Za-z0-9_-])/i.test(decodedValue) ||
      /(?:^|[^A-Za-z0-9])terminal:[0-9]{4,}(?=$|[^A-Za-z0-9])/i.test(decodedValue) ||
      /(?:^|[\s,{;])(?:password|token|api[-_ ]?key|secret|authorization|cookie)\s*[:=]\s*[^\s,;}]+/i.test(
        decodedValue,
      );
    if (absolutePath || providerId || secretText || uriAuthorityInvalid) {
      findings.push(
        finding(
          'sensitive_payload',
          'absolute path, private runtime identifier, or high-confidence secret material is forbidden',
          pointer,
        ),
      );
    }
    return findings;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkSensitive(item, `${pointer}[${index}]`, findings));
    return findings;
  }
  if (!value || typeof value !== 'object') return findings;

  const forbiddenKeys = new Set([
    'rawprompt',
    'prompt',
    'transcript',
    'credentials',
    'credential',
    'accesstoken',
    'privatereasoning',
    'terminalhandle',
    'absolutepath',
    'password',
    'token',
    'apikey',
    'secret',
    'authorization',
    'cookie',
  ]);
  for (const [key, child] of Object.entries(value)) {
    const childPointer = `${pointer}.${key}`;
    const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (forbiddenKeys.has(normalizedKey)) {
      findings.push(finding('sensitive_payload', `forbidden sensitive field ${key}`, childPointer));
    }
    walkSensitive(child, childPointer, findings);
  }
  return findings;
}

function requireTargetMatch(packet, findings) {
  if (!packet.target) {
    findings.push(finding('target_missing', 'mode requires an exact target binding', '$.target'));
    return;
  }
  if (packet.target.requestedTaskRootRef !== packet.target.observedTaskRootRef) {
    findings.push(
      finding(
        'requested_observed_task_root_mismatch',
        'requested and observed Task Root refs must match',
        '$.target',
      ),
    );
  }
  if (packet.target.requestedWorktreeRef !== packet.target.observedWorktreeRef) {
    findings.push(
      finding(
        'requested_observed_worktree_mismatch',
        'requested and observed worktree refs must match',
        '$.target',
      ),
    );
  }
  if (packet.target.requestedHead !== packet.target.observedHead) {
    findings.push(
      finding(
        'requested_observed_head_mismatch',
        'requested and observed HEAD must match',
        '$.target',
      ),
    );
  }
  if (packet.target.requestedTree !== packet.target.observedTree) {
    findings.push(
      finding(
        'requested_observed_tree_mismatch',
        'requested and observed Git trees must match',
        '$.target',
      ),
    );
  }
}

function requireWriterContext(packet, findings) {
  if (
    !packet.authority.effectRequested ||
    !packet.authority.writerAuthority ||
    !packet.authority.effectAuthorityRef ||
    packet.authority.capabilityEvidenceRefs.length === 0 ||
    packet.target?.mutationIntent !== 'bounded_write' ||
    packet.target.writePaths.length === 0
  ) {
    findings.push(
      finding(
        'writer_context_missing',
        'executable writer mode requires bounded workspace and effect authority',
        '$.authority',
      ),
    );
  }
}

function requireAssignments(packet, minimum, findings) {
  if (packet.assignments.length < minimum) {
    findings.push(
      finding(
        'assignment_count_insufficient',
        `mode requires at least ${minimum} assignment(s)`,
        '$.assignments',
      ),
    );
  }
  for (const [index, assignment] of packet.assignments.entries()) {
    if (!assignment.inputAcknowledged) {
      findings.push(
        finding(
          'task_acknowledgement_missing',
          'assignment input acknowledgement is required',
          `$.assignments[${index}].inputAcknowledged`,
        ),
      );
    }
  }
}

function requireOutputContract(packet, findings) {
  if (!packet.output.contractRef) {
    findings.push(
      finding(
        'output_contract_missing',
        'mode requires an output contract',
        '$.output.contractRef',
      ),
    );
  }
}

function evidenceIndex(packet, findings) {
  const index = new Map();
  packet.evidence.forEach((item, position) => {
    if (index.has(item.ref)) {
      findings.push(
        finding(
          'duplicate_evidence_ref',
          'evidence refs must be unique and unambiguous',
          `$.evidence[${position}].ref`,
        ),
      );
      findings.push(
        finding(
          'evidence_ref_ambiguous',
          'a consumed ref cannot resolve to more than one evidence entry',
          `$.evidence[${position}].ref`,
        ),
      );
      return;
    }
    index.set(item.ref, item);
    if (!item.fresh) {
      findings.push(
        finding(
          'evidence_stale',
          'operational evidence must be fresh',
          `$.evidence[${position}].fresh`,
        ),
      );
    }
  });
  return index;
}

function requireEvidence(
  index,
  ref,
  expectedDigest,
  allowedOrigins,
  requiredBindingKind,
  findings,
  pointer,
) {
  if (!ref) return;
  const item = index.get(ref);
  if (!item) {
    findings.push(finding('evidence_ref_missing', `no evidence entry resolves ${ref}`, pointer));
    return;
  }
  if (!item.fresh) {
    findings.push(finding('evidence_stale', `evidence for ${ref} is stale`, pointer));
  }
  if (expectedDigest && item.digest !== expectedDigest) {
    findings.push(
      finding(
        'evidence_digest_mismatch',
        `evidence digest for ${ref} does not match the supplied record`,
        pointer,
      ),
    );
  }
  if (!allowedOrigins.includes(item.origin) || item.origin === 'self_report') {
    findings.push(
      finding(
        'evidence_origin_invalid',
        `evidence origin ${item.origin} cannot support ${ref}`,
        pointer,
      ),
    );
  }
  if (requiredBindingKind && !item.bindingKinds) {
    findings.push(
      finding(
        'evidence_binding_missing',
        `evidence for ${ref} must declare bindingKinds including ${requiredBindingKind}`,
        pointer,
      ),
    );
  } else if (requiredBindingKind && !item.bindingKinds.includes(requiredBindingKind)) {
    findings.push(
      finding(
        'evidence_role_mismatch',
        `evidence for ${ref} declares no consumed role ${requiredBindingKind}`,
        pointer,
      ),
    );
  }
}

function validateAssignmentGraph(packet, index, findings) {
  const fields = ['assignmentRef', 'taskRef', 'dispatchRef'];
  for (const field of fields) {
    const seen = new Set();
    packet.assignments.forEach((assignment, position) => {
      if (seen.has(assignment[field])) {
        findings.push(
          finding(
            `duplicate_${field.replace('Ref', '_ref').toLowerCase()}`,
            `${field} values must be unique`,
            `$.assignments[${position}].${field}`,
          ),
        );
      }
      seen.add(assignment[field]);
    });
  }

  const executionResourceKinds = new Map();
  packet.assignments.forEach((assignment, position) => {
    for (const [kind, ref] of [
      ['task', assignment.taskRef],
      ['dispatch', assignment.dispatchRef],
    ]) {
      const priorKind = executionResourceKinds.get(ref);
      if (priorKind && priorKind !== kind) {
        findings.push(
          finding(
            'task_dispatch_ref_collision',
            'Task and Dispatch refs must be globally disjoint across assignments',
            `$.assignments[${position}].${kind}Ref`,
          ),
        );
      }
      executionResourceKinds.set(ref, kind);
    }
  });

  const assignments = new Map(
    packet.assignments.map(assignment => [assignment.assignmentRef, assignment]),
  );
  packet.assignments.forEach((assignment, position) => {
    if (!assignment.ownerRef) {
      findings.push(
        finding(
          'assignment_owner_missing',
          'every executable assignment requires a resolved owner',
          `$.assignments[${position}].ownerRef`,
        ),
      );
    }
    requireEvidence(
      index,
      assignment.ownerRef,
      null,
      ['owner_source'],
      'assignment_owner',
      findings,
      `$.assignments[${position}].ownerRef`,
    );
    assignment.dependencyRefs.forEach((dependencyRef, dependencyPosition) => {
      const pointer = `$.assignments[${position}].dependencyRefs[${dependencyPosition}]`;
      if (dependencyRef === assignment.assignmentRef) {
        findings.push(
          finding('assignment_dependency_self', 'assignment cannot depend on itself', pointer),
        );
      } else if (!assignments.has(dependencyRef)) {
        findings.push(
          finding(
            'assignment_dependency_unknown',
            'dependency must resolve to another assignmentRef',
            pointer,
          ),
        );
      }
    });
  });

  const visiting = new Set();
  const visited = new Set();
  function visit(ref) {
    if (visiting.has(ref)) return true;
    if (visited.has(ref)) return false;
    visiting.add(ref);
    const assignment = assignments.get(ref);
    for (const dependencyRef of assignment?.dependencyRefs || []) {
      if (assignments.has(dependencyRef) && visit(dependencyRef)) return true;
    }
    visiting.delete(ref);
    visited.add(ref);
    return false;
  }
  if ([...assignments.keys()].some(visit)) {
    findings.push(
      finding(
        'assignment_dependency_cycle',
        'assignment dependency graph must be acyclic',
        '$.assignments',
      ),
    );
  }
}

function validateIntake(packet, index, findings) {
  const effectfulSession =
    packet.mode === 'session_control' &&
    MUTATING_SESSION_ACTIONS.has(packet.sessionControl?.action) &&
    packet.authority.effectRequested;
  const requiresIntake =
    ['single_task', 'loop', 'orchestration'].includes(packet.mode) || effectfulSession;
  if (!requiresIntake) return;
  if (!packet.intake) {
    findings.push(
      finding(
        'intake_binding_missing',
        'mutating execution requires a digest-bound issue-execution-intake/v2 execute_now binding',
        '$.intake',
      ),
    );
    return;
  }
  requireEvidence(
    index,
    packet.intake.ref,
    packet.intake.digest,
    ['owner_source', 'runtime_observation', 'validator'],
    'intake_readiness',
    findings,
    '$.intake',
  );
  if (packet.intake.ref === packet.authority.effectAuthorityRef) {
    findings.push(
      finding(
        'evidence_role_separation_invalid',
        'intake readiness and effect authority require distinct evidence refs',
        '$.intake.ref',
      ),
    );
  }
}

function validateResourceInventory(packet, index, findings) {
  const resourcesByRef = new Map();
  const settlementReceiptRefs = new Set();
  packet.resources.forEach((resource, position) => {
    if (!resource.lifecycleScope) {
      findings.push(
        finding(
          'resource_scope_missing',
          'resource must identify current_execution or pre_existing lifecycle scope',
          `$.resources[${position}].lifecycleScope`,
        ),
      );
    }
    if (resourcesByRef.has(resource.resourceRef)) {
      findings.push(
        finding(
          'duplicate_resource_ref',
          'resource refs must be unique',
          `$.resources[${position}].resourceRef`,
        ),
      );
    }
    resourcesByRef.set(resource.resourceRef, resource);
    if (resource.settlementReceiptRef) {
      if (settlementReceiptRefs.has(resource.settlementReceiptRef)) {
        findings.push(
          finding(
            'duplicate_resource_settlement_receipt',
            'each resource settlement requires its own exact receipt',
            `$.resources[${position}].settlementReceiptRef`,
          ),
        );
      }
      settlementReceiptRefs.add(resource.settlementReceiptRef);
      requireEvidence(
        index,
        resource.settlementReceiptRef,
        null,
        ['runtime_observation', 'provider_readback', 'validator'],
        'resource_settlement',
        findings,
        `$.resources[${position}].settlementReceiptRef`,
      );
    }
    if (resource.retentionOwnerRef) {
      requireEvidence(
        index,
        resource.retentionOwnerRef,
        null,
        ['owner_source'],
        'retention_owner',
        findings,
        `$.resources[${position}].retentionOwnerRef`,
      );
    }
    if (resource.wakeConditionRef) {
      requireEvidence(
        index,
        resource.wakeConditionRef,
        null,
        ['owner_source', 'runtime_observation', 'provider_readback'],
        'wake_condition',
        findings,
        `$.resources[${position}].wakeConditionRef`,
      );
    }
  });

  if (packet.mode !== 'orchestration') return;
  const currentResources = packet.resources.filter(
    resource => resource.lifecycleScope !== 'pre_existing',
  );
  const currentResourcesByRef = new Map(
    currentResources.map(resource => [resource.resourceRef, resource]),
  );
  const inventoryRequired = true;
  if (inventoryRequired && currentResources.length === 0) {
    findings.push(
      finding(
        'orchestration_inventory_empty',
        'orchestration requires an exact task and Dispatch resource inventory',
        '$.resources',
      ),
    );
  }
  if (!inventoryRequired) return;
  const expected = new Map();
  packet.assignments.forEach(assignment => {
    expected.set(assignment.taskRef, [assignment.assignmentRef, 'task']);
    expected.set(assignment.dispatchRef, [assignment.assignmentRef, 'dispatch']);
  });
  for (const [resourceRef, [assignmentRef, resourceType]] of expected) {
    const resource = currentResourcesByRef.get(resourceRef);
    if (!resource) {
      findings.push(
        finding(
          'orchestration_resource_coverage_missing',
          `missing ${resourceType} resource for ${assignmentRef}`,
          '$.resources',
        ),
      );
    } else if (resource.resourceType !== resourceType || resource.assignmentRef !== assignmentRef) {
      findings.push(
        finding(
          'orchestration_resource_binding_mismatch',
          'task and Dispatch resources must bind their exact assignment',
          '$.resources',
        ),
      );
    }
    if (
      packet.evaluationStage !== 'pre_execution' &&
      resource &&
      resource.settlement !== 'completed'
    ) {
      findings.push(
        finding(
          'orchestration_resource_settlement_type_mismatch',
          `${resourceType} resource must be completed after execution`,
          '$.resources',
        ),
      );
    }
    if (packet.evaluationStage === 'pre_execution' && resource) {
      if (resource.settlement === 'unknown') {
        findings.push(
          finding(
            'orchestration_resource_pending_state_unknown',
            `${resourceType} resource must be observed pending before execution`,
            '$.resources',
          ),
        );
      } else if (resource.settlement !== 'pending') {
        findings.push(
          finding(
            'orchestration_resource_preflight_state_invalid',
            `${resourceType} resource must be pending before execution`,
            '$.resources',
          ),
        );
      }
    }
  }
  currentResources.forEach((resource, position) => {
    if (['task', 'dispatch'].includes(resource.resourceType)) {
      const expectedBinding = expected.get(resource.resourceRef);
      if (
        !expectedBinding ||
        expectedBinding[0] !== resource.assignmentRef ||
        expectedBinding[1] !== resource.resourceType
      ) {
        findings.push(
          finding(
            'orchestration_resource_orphan',
            'task or Dispatch resource is orphaned or bound to the wrong assignment',
            `$.resources[${position}]`,
          ),
        );
      }
    }
  });
}

function validatePlan(packet, index, findings) {
  const plan = packet.plan;
  if (!plan) {
    findings.push(
      finding('plan_context_missing', 'mode requires source and canonical phase context', '$.plan'),
    );
    return;
  }
  if (plan.sourcePlan.revision !== plan.planRevision) {
    findings.push(
      finding(
        'source_plan_revision_drift',
        'source roadmap revision must match planRevision',
        '$.plan.sourcePlan.revision',
      ),
    );
  }
  if (plan.canonicalState.revision !== plan.phaseRevision) {
    findings.push(
      finding(
        'canonical_phase_revision_drift',
        'canonical phase revision must match phaseRevision',
        '$.plan.canonicalState.revision',
      ),
    );
  }
  if (plan.canonicalState.phaseId !== plan.phaseId) {
    findings.push(
      finding(
        'canonical_phase_id_drift',
        'canonical phase ID must match the selected phaseId',
        '$.plan.canonicalState.phaseId',
      ),
    );
  }
  if (!plan.revisionBound) {
    findings.push(
      finding('revision_bound_missing', 'phase revision bound is required', '$.plan.revisionBound'),
    );
  }
  if (!plan.stopBound) {
    findings.push(
      finding('stop_bound_missing', 'bounded stop condition is required', '$.plan.stopBound'),
    );
  }
  if (!plan.checkpointRef) {
    findings.push(
      finding('checkpoint_missing', 'checkpoint ref is required', '$.plan.checkpointRef'),
    );
  }
  if (!plan.checkpointDigest) {
    findings.push(
      finding(
        'checkpoint_digest_missing',
        'checkpoint digest is required',
        '$.plan.checkpointDigest',
      ),
    );
  }
  requireEvidence(
    index,
    plan.sourcePlan.ref,
    plan.sourcePlan.digest,
    ['owner_source'],
    'source_plan',
    findings,
    '$.plan.sourcePlan',
  );
  requireEvidence(
    index,
    plan.sourcePhase.ref,
    plan.sourcePhase.digest,
    ['owner_source', 'runtime_observation'],
    'source_phase',
    findings,
    '$.plan.sourcePhase',
  );
  requireEvidence(
    index,
    plan.canonicalState.ref,
    plan.canonicalState.digest,
    ['runtime_observation'],
    'canonical_phase',
    findings,
    '$.plan.canonicalState',
  );
  requireEvidence(
    index,
    plan.checkpointRef,
    plan.checkpointDigest,
    ['runtime_observation', 'validator'],
    'checkpoint',
    findings,
    '$.plan.checkpointRef',
  );

  for (const [pointer, state] of [
    ['$.plan.sourcePhase.state', plan.sourcePhase.state],
    ['$.plan.canonicalState.state', plan.canonicalState.state],
  ]) {
    if (!PHASE_STATES.has(state)) {
      findings.push(
        finding(
          'transition_state_invalid',
          `state ${state} is not in the harness phase vocabulary`,
          pointer,
        ),
      );
    }
  }
  const snapshots = new Set();
  const projectionChanged =
    plan.sourcePhase.phaseId !== plan.canonicalState.phaseId ||
    plan.sourcePhase.state !== plan.canonicalState.state ||
    plan.sourcePhase.revision !== plan.canonicalState.revision ||
    plan.sourcePhase.digest !== plan.canonicalState.digest;
  if (plan.transitionChain.length === 0) {
    if (
      packet.evaluationStage !== 'pre_execution' ||
      projectionChanged ||
      plan.predecessorDisposition !== 'not_applicable'
    ) {
      findings.push(
        finding(
          'transition_chain_missing',
          'phase transition or changed source/canonical projection requires a non-empty transition chain',
          '$.plan.transitionChain',
        ),
      );
    }
    if (
      packet.evaluationStage === 'pre_execution' &&
      !['ready', 'executing'].includes(plan.canonicalState.state)
    ) {
      findings.push(
        finding(
          'pre_execution_phase_endpoint_invalid',
          'pre_execution canonical state must be ready or executing',
          '$.plan.canonicalState.state',
        ),
      );
    }
    return;
  }
  if (plan.predecessorDisposition !== 'transitioned') {
    findings.push(
      finding(
        'transition_predecessor_disposition_mismatch',
        'a supplied transition chain requires predecessorDisposition transitioned',
        '$.plan.predecessorDisposition',
      ),
    );
  }
  const firstTransition = plan.transitionChain[0];
  if (
    firstTransition.fromPhaseId !== plan.sourcePhase.phaseId ||
    firstTransition.fromRevision !== plan.sourcePhase.revision ||
    firstTransition.fromState !== plan.sourcePhase.state
  ) {
    findings.push(
      finding(
        'transition_chain_start_mismatch',
        'transition chain must start at the supplied source-phase projection',
        '$.plan.transitionChain[0]',
      ),
    );
  }
  for (let position = 0; position < plan.transitionChain.length; position += 1) {
    const transition = plan.transitionChain[position];
    if (!transition.snapshotRef) {
      findings.push(
        finding(
          'transition_snapshot_ref_missing',
          'transition snapshot requires its own evidence ref',
          `$.plan.transitionChain[${position}].snapshotRef`,
        ),
      );
    }
    requireEvidence(
      index,
      transition.ref,
      transition.digest,
      ['owner_source', 'runtime_observation', 'validator'],
      'transition',
      findings,
      `$.plan.transitionChain[${position}].ref`,
    );
    requireEvidence(
      index,
      transition.snapshotRef,
      transition.snapshotDigest,
      ['runtime_observation', 'validator'],
      'transition_snapshot',
      findings,
      `$.plan.transitionChain[${position}].snapshotRef`,
    );
    if (transition.ref === transition.snapshotRef) {
      findings.push(
        finding(
          'evidence_role_separation_invalid',
          'transition and transition snapshot require distinct evidence refs',
          `$.plan.transitionChain[${position}]`,
        ),
      );
    }
    for (const [field, state] of [
      ['fromState', transition.fromState],
      ['toState', transition.toState],
    ]) {
      if (!PHASE_STATES.has(state)) {
        findings.push(
          finding(
            'transition_state_invalid',
            `state ${state} is not in the harness phase vocabulary`,
            `$.plan.transitionChain[${position}].${field}`,
          ),
        );
      }
    }
    const samePhase = transition.fromPhaseId === transition.toPhaseId;
    const allowed = samePhase
      ? ALLOWED_SAME_PHASE_TRANSITIONS.has(`${transition.fromState}->${transition.toState}`) &&
        transition.fromRevision === transition.toRevision
      : transition.fromState === 'completed' &&
        transition.toState === 'ready' &&
        transition.fromPhaseId !== transition.toPhaseId;
    if (!allowed) {
      findings.push(
        finding(
          'transition_disallowed',
          'transition must use a harness same-phase edge or completed predecessor to ready successor',
          `$.plan.transitionChain[${position}]`,
        ),
      );
    }
    if (snapshots.has(transition.snapshotDigest)) {
      findings.push(
        finding(
          'transition_snapshot_reused',
          'transition snapshots must not be reused',
          `$.plan.transitionChain[${position}].snapshotDigest`,
        ),
      );
    }
    snapshots.add(transition.snapshotDigest);
    if (
      position > 0 &&
      (plan.transitionChain[position - 1].toPhaseId !== transition.fromPhaseId ||
        plan.transitionChain[position - 1].toRevision !== transition.fromRevision ||
        plan.transitionChain[position - 1].toState !== transition.fromState)
    ) {
      findings.push(
        finding(
          'transition_chain_gap',
          'transition chain must be contiguous',
          `$.plan.transitionChain[${position}]`,
        ),
      );
    }
  }
  const lastTransition = plan.transitionChain[plan.transitionChain.length - 1];
  if (
    lastTransition.toPhaseId !== plan.canonicalState.phaseId ||
    lastTransition.toRevision !== plan.canonicalState.revision ||
    lastTransition.toState !== plan.canonicalState.state
  ) {
    findings.push(
      finding(
        'transition_chain_end_mismatch',
        'transition chain must end at the supplied canonical phase projection',
        `$.plan.transitionChain[${plan.transitionChain.length - 1}]`,
      ),
    );
  }
  if (
    packet.evaluationStage === 'pre_execution' &&
    !['ready', 'executing'].includes(plan.canonicalState.state)
  ) {
    findings.push(
      finding(
        'pre_execution_phase_endpoint_invalid',
        'pre_execution canonical state must be ready or executing',
        '$.plan.canonicalState.state',
      ),
    );
  }
  if (
    packet.evaluationStage === 'post_execution' &&
    !['executing', 'candidate', 'validating'].includes(plan.canonicalState.state)
  ) {
    findings.push(
      finding(
        'post_execution_phase_endpoint_invalid',
        'post_execution canonical state must be executing, candidate, or validating',
        '$.plan.canonicalState.state',
      ),
    );
  }
  if (
    packet.evaluationStage === 'phase_transition' &&
    !['loop', 'orchestration'].includes(packet.mode)
  ) {
    findings.push(
      finding(
        'phase_transition_mode_invalid',
        'phase_transition is supported only for loop or orchestration',
        '$.evaluationStage',
      ),
    );
  }
}

function validatePostExecution(packet, index, findings) {
  if (!packet.output.delivered) {
    findings.push(
      finding('output_not_delivered', 'post-execution output is missing', '$.output.delivered'),
    );
  }
  if (packet.output.validationRefs.length === 0) {
    findings.push(
      finding(
        'validation_missing',
        'post-execution validation evidence is missing',
        '$.output.validationRefs',
      ),
    );
  }
  packet.output.validationRefs.forEach((ref, position) => {
    requireEvidence(
      index,
      ref,
      null,
      ['validator'],
      'validation',
      findings,
      `$.output.validationRefs[${position}]`,
    );
  });
  if (!packet.completion.signalObserved) {
    findings.push(
      finding(
        'completion_signal_missing',
        'completion signal was not observed',
        '$.completion.signalObserved',
      ),
    );
  }
  if (packet.completion.signalObserved && !packet.completion.signalReceiptRef) {
    findings.push(
      finding(
        'completion_signal_receipt_missing',
        'observed completion signal requires an exact receipt ref',
        '$.completion.signalReceiptRef',
      ),
    );
  }
  if (packet.completion.signalReceiptRef) {
    requireEvidence(
      index,
      packet.completion.signalReceiptRef,
      null,
      ['runtime_observation', 'provider_readback'],
      'completion_signal',
      findings,
      '$.completion.signalReceiptRef',
    );
  }
  if (packet.assignments.length > 0 && !packet.completion.dispatchCompleted) {
    findings.push(
      finding(
        'dispatch_completion_missing',
        'Dispatch completion is not proven',
        '$.completion.dispatchCompleted',
      ),
    );
  }
  if (['pending', 'unknown'].includes(packet.completion.releaseDisposition)) {
    findings.push(
      finding(
        'release_settlement_missing',
        'release disposition is pending or unknown',
        '$.completion.releaseDisposition',
      ),
    );
  }
  const assignmentReceipts = packet.completion.assignmentReceipts || [];
  const receiptRefs = new Set();
  assignmentReceipts.forEach((receipt, position) => {
    const key = `${receipt.assignmentRef}|${receipt.taskRef}|${receipt.dispatchRef}`;
    if (receiptRefs.has(key)) {
      findings.push(
        finding(
          'duplicate_assignment_receipt',
          'assignment completion receipts must be unique',
          `$.completion.assignmentReceipts[${position}]`,
        ),
      );
    }
    receiptRefs.add(key);
    for (const [field, ref, bindingKind] of [
      ['signalReceiptRef', receipt.signalReceiptRef, 'assignment_completion'],
      ['dispatchCompletionReceiptRef', receipt.dispatchCompletionReceiptRef, 'dispatch_completion'],
      ['fallbackReceiptRef', receipt.fallbackReceiptRef, 'fallback'],
    ]) {
      if (ref) {
        requireEvidence(
          index,
          ref,
          null,
          ['runtime_observation', 'provider_readback', 'validator'],
          bindingKind,
          findings,
          `$.completion.assignmentReceipts[${position}].${field}`,
        );
      }
    }
  });
  packet.assignments.forEach(assignment => {
    const matches = assignmentReceipts.filter(
      receipt =>
        receipt.assignmentRef === assignment.assignmentRef &&
        receipt.taskRef === assignment.taskRef &&
        receipt.dispatchRef === assignment.dispatchRef,
    );
    if (matches.length !== 1) {
      findings.push(
        finding(
          'assignment_completion_coverage_missing',
          'every assignment requires exactly one task/Dispatch completion receipt binding',
          '$.completion.assignmentReceipts',
        ),
      );
    } else if (
      !matches[0].dispatchCompletionReceiptRef ||
      (!matches[0].signalReceiptRef && !matches[0].fallbackReceiptRef)
    ) {
      findings.push(
        finding(
          'assignment_completion_receipt_incomplete',
          'assignment receipt requires Dispatch completion and signal or explicit fallback evidence',
          '$.completion.assignmentReceipts',
        ),
      );
    }
  });
  assignmentReceipts.forEach((receipt, position) => {
    if (
      !packet.assignments.some(
        assignment =>
          receipt.assignmentRef === assignment.assignmentRef &&
          receipt.taskRef === assignment.taskRef &&
          receipt.dispatchRef === assignment.dispatchRef,
      )
    ) {
      findings.push(
        finding(
          'assignment_completion_receipt_orphan',
          'completion receipt does not bind an exact assignment/task/Dispatch tuple',
          `$.completion.assignmentReceipts[${position}]`,
        ),
      );
    }
  });
  const releaseReceiptRefs = packet.completion.releaseReceiptRefs || [];
  if (
    ['released', 'retained'].includes(packet.completion.releaseDisposition) &&
    releaseReceiptRefs.length === 0
  ) {
    findings.push(
      finding(
        'release_receipt_missing',
        'released or retained disposition requires exact release evidence',
        '$.completion.releaseReceiptRefs',
      ),
    );
  }
  releaseReceiptRefs.forEach((ref, position) =>
    requireEvidence(
      index,
      ref,
      null,
      ['runtime_observation', 'provider_readback'],
      'release',
      findings,
      `$.completion.releaseReceiptRefs[${position}]`,
    ),
  );
  packet.resources.forEach((resource, index) => {
    if (!SETTLED.has(resource.settlement)) {
      findings.push(
        finding(
          'resource_settlement_missing',
          'resource settlement is pending or unknown',
          `$.resources[${index}].settlement`,
        ),
      );
    }
    if (SETTLED.has(resource.settlement) && !resource.settlementReceiptRef) {
      findings.push(
        finding(
          'resource_settlement_receipt_missing',
          'settled resource requires an exact settlement receipt',
          `$.resources[${index}].settlementReceiptRef`,
        ),
      );
    }
  });
}

function validateResourceRetention(packet, findings) {
  packet.resources.forEach((resource, index) => {
    const retentionFields = [
      resource.retentionOwnerRef,
      resource.retentionReason,
      resource.wakeConditionRef,
    ];
    if (resource.settlement === 'retained' && retentionFields.some(value => value === null)) {
      findings.push(
        finding(
          'retained_resource_context_missing',
          'retained resource requires owner, reason, and wake condition',
          `$.resources[${index}]`,
        ),
      );
    }
    if (resource.settlement !== 'retained' && retentionFields.some(value => value !== null)) {
      findings.push(
        finding(
          'retention_context_without_retention',
          'retention context is allowed only for retained resources',
          `$.resources[${index}]`,
        ),
      );
    }
  });
  if (
    packet.completion.releaseDisposition === 'retained' &&
    !packet.resources.some(
      resource =>
        resource.settlement === 'retained' &&
        resource.retentionOwnerRef &&
        resource.retentionReason &&
        resource.wakeConditionRef,
    )
  ) {
    findings.push(
      finding(
        'retained_release_context_missing',
        'retained release disposition requires a retained resource with owner, reason, and wake condition',
        '$.completion.releaseDisposition',
      ),
    );
  }
  if (
    packet.completion.releaseDisposition === 'released' &&
    packet.resources.some(resource => resource.settlement === 'retained')
  ) {
    findings.push(
      finding(
        'release_resource_disposition_mismatch',
        'released disposition cannot coexist with a retained resource',
        '$.completion.releaseDisposition',
      ),
    );
  }
  if (
    packet.completion.releaseDisposition === 'retained' &&
    !packet.resources.some(resource => resource.settlement === 'retained')
  ) {
    findings.push(
      finding(
        'release_resource_disposition_mismatch',
        'retained disposition requires at least one retained resource',
        '$.completion.releaseDisposition',
      ),
    );
  }
}

function validatePreExecution(packet, findings) {
  if (packet.output.delivered || packet.output.validationRefs.length > 0) {
    findings.push(
      finding(
        'post_effect_preflight',
        'pre-execution packet cannot contain delivered output or validation evidence',
        '$.output',
      ),
    );
  }
  if (
    packet.completion.signalType !== 'none' ||
    packet.completion.signalObserved ||
    packet.completion.signalReceiptRef ||
    packet.completion.dispatchCompleted ||
    (packet.completion.assignmentReceipts || []).length > 0 ||
    (packet.completion.releaseReceiptRefs || []).length > 0 ||
    packet.completion.releaseDisposition !== 'not_applicable'
  ) {
    findings.push(
      finding(
        'post_effect_preflight',
        'pre-execution packet cannot contain completion or release facts',
        '$.completion',
      ),
    );
  }
  packet.resources.forEach((resource, position) => {
    const preExistingRetained =
      resource.lifecycleScope === 'pre_existing' && resource.settlement === 'retained';
    if (
      resource.lifecycleScope !== 'pre_existing' &&
      ['completed', 'released', 'retained'].includes(resource.settlement)
    ) {
      findings.push(
        finding(
          'post_effect_preflight',
          'current pre-execution resources may not be completed, released, or retained',
          `$.resources[${position}].settlement`,
        ),
      );
    }
    if (
      resource.lifecycleScope !== 'pre_existing' &&
      resource.settlement === 'pending' &&
      resource.settlementReceiptRef
    ) {
      findings.push(
        finding(
          'post_effect_preflight',
          'current pending pre-execution resources cannot carry settlement evidence',
          `$.resources[${position}].settlementReceiptRef`,
        ),
      );
    }
    if (resource.lifecycleScope === 'pre_existing' && !preExistingRetained) {
      findings.push(
        finding(
          'pre_existing_resource_incompatible',
          'pre-execution may carry only a fully evidenced pre-existing retained resource',
          `$.resources[${position}]`,
        ),
      );
    }
    if (
      preExistingRetained &&
      (!resource.retentionOwnerRef ||
        !resource.retentionReason ||
        !resource.wakeConditionRef ||
        !resource.settlementReceiptRef)
    ) {
      findings.push(
        finding(
          'pre_existing_retention_context_missing',
          'pre-existing retention requires owner, sanitized reason code, wake condition, and settlement evidence',
          `$.resources[${position}]`,
        ),
      );
    }
    if (packet.mode !== 'orchestration' && ['task', 'dispatch'].includes(resource.resourceType)) {
      findings.push(
        finding(
          'pre_execution_resource_forbidden',
          'pending Task/Dispatch inventory is allowed only for orchestration',
          `$.resources[${position}]`,
        ),
      );
    }
  });
}

function semanticFindings(packet) {
  const findings = walkSensitive(packet);
  const index = evidenceIndex(packet, findings);

  if (
    packet.contextAdoption &&
    !sameJson(packet.contextAdoption.instructionLayerOrder, CONTEXT_ADOPTION_LAYER_ORDER)
  ) {
    findings.push(
      finding(
        'context_adoption_layer_order_invalid',
        'context adoption must preserve the exact seven-layer instruction order',
        '$.contextAdoption.instructionLayerOrder',
      ),
    );
  }
  if (packet.contextAdoption) {
    const receiptRefs = [
      packet.contextAdoption.selectionReceiptRef,
      packet.contextAdoption.deliveryReceiptRef,
      packet.contextAdoption.materializationReceiptRef,
      packet.contextAdoption.applicationReceiptRef,
      packet.contextAdoption.reassessmentReceiptRef,
    ];
    if (new Set(receiptRefs).size !== receiptRefs.length) {
      findings.push(
        finding(
          'context_adoption_receipt_identity_duplicate',
          'selection, delivery, materialization, application, and reassessment receipts must have distinct identities',
          '$.contextAdoption',
        ),
      );
    }
  }

  if (packet.acceptedAsEvidence !== false) {
    findings.push(
      finding(
        'accepted_as_evidence_forbidden',
        'acceptedAsEvidence must remain false',
        '$.acceptedAsEvidence',
      ),
    );
  }
  if (packet.authorityEffect !== 'none') {
    findings.push(
      finding(
        'authority_effect_forbidden',
        'authorityEffect must remain none',
        '$.authorityEffect',
      ),
    );
  }
  if (packet.catalog.ref !== CATALOG_REF) {
    findings.push(
      finding(
        'catalog_ref_mismatch',
        'catalog ref does not select the operation catalog',
        '$.catalog.ref',
      ),
    );
  }
  if (packet.catalog.digest !== currentCatalogDigest()) {
    findings.push(
      finding(
        'catalog_digest_mismatch',
        'selected catalog digest does not match the current catalog',
        '$.catalog.digest',
      ),
    );
  }
  if (packet.integrity.packetDigest !== computedDigest(packet)) {
    findings.push(
      finding(
        'instruction_packet_digest_mismatch',
        'packet digest does not match canonical packet content',
        '$.integrity.packetDigest',
      ),
    );
  }
  if (packet.authority.selfAttestationOnly) {
    findings.push(
      finding(
        'self_attestation_insufficient',
        'self-attestation alone cannot operationally verify admission',
        '$.authority.selfAttestationOnly',
      ),
    );
  }
  if (packet.evidence.length === 0) {
    findings.push(
      finding(
        'evidence_freshness_missing',
        'fresh external or owner evidence is required',
        '$.evidence',
      ),
    );
  }
  validateAssignmentGraph(packet, index, findings);
  validateIntake(packet, index, findings);
  validateResourceInventory(packet, index, findings);
  validateResourceRetention(packet, findings);
  if (packet.authority.effectRequested && !packet.authority.effectAuthorityRef) {
    findings.push(
      finding(
        'effect_authority_missing',
        'an effect request requires separate effect authority',
        '$.authority.effectAuthorityRef',
      ),
    );
  }
  if (packet.authority.effectRequested && packet.authority.capabilityEvidenceRefs.length === 0) {
    findings.push(
      finding(
        'capability_evidence_missing',
        'an effect request requires capability evidence',
        '$.authority.capabilityEvidenceRefs',
      ),
    );
  }
  if (
    packet.authority.effectAuthorityRef &&
    packet.evidence.some(
      item => item.ref === packet.authority.effectAuthorityRef && item.origin === 'self_report',
    )
  ) {
    findings.push(
      finding(
        'report_only_source_used_as_authority',
        'self-report cannot supply effect authority',
        '$.authority.effectAuthorityRef',
      ),
    );
  }
  if (packet.authority.effectAuthorityRef) {
    requireEvidence(
      index,
      packet.authority.effectAuthorityRef,
      null,
      ['owner_source'],
      'effect_authority',
      findings,
      '$.authority.effectAuthorityRef',
    );
  }
  packet.authority.capabilityEvidenceRefs.forEach((ref, position) => {
    const requiredCapabilityBinding =
      packet.mode === 'investigation'
        ? null
        : packet.mode === 'session_control'
          ? packet.sessionControl?.action === 'observe'
            ? 'capability_observe'
            : 'capability_session_control'
          : 'capability_write';
    requireEvidence(
      index,
      ref,
      null,
      ['runtime_observation', 'provider_readback', 'validator'],
      requiredCapabilityBinding,
      findings,
      `$.authority.capabilityEvidenceRefs[${position}]`,
    );
  });
  if (packet.aggregationOwnerRef) {
    requireEvidence(
      index,
      packet.aggregationOwnerRef,
      null,
      ['owner_source'],
      'aggregation_owner',
      findings,
      '$.aggregationOwnerRef',
    );
  }

  if (packet.evaluationStage === 'pre_execution') {
    validatePreExecution(packet, findings);
  }
  if (
    packet.evaluationStage === 'phase_transition' &&
    !['loop', 'orchestration'].includes(packet.mode)
  ) {
    findings.push(
      finding(
        'phase_transition_mode_invalid',
        'phase_transition is supported only for loop or orchestration',
        '$.evaluationStage',
      ),
    );
  }

  switch (packet.mode) {
    case 'communication':
      if (
        packet.target ||
        packet.assignments.length ||
        packet.plan ||
        packet.sessionControl ||
        packet.aggregationOwnerRef ||
        packet.authority.effectRequested ||
        packet.authority.writerAuthority ||
        packet.authority.effectAuthorityRef ||
        packet.authority.capabilityEvidenceRefs.length ||
        packet.intake
      ) {
        findings.push(
          finding(
            'mode_target_forbidden',
            'communication cannot bind target, assignment, or effect',
            '$.mode',
          ),
        );
      }
      if (
        packet.evaluationStage !== 'post_execution' ||
        !packet.output.delivered ||
        packet.output.contractRef ||
        packet.output.validationRefs.length ||
        packet.completion.signalType !== 'response' ||
        !packet.completion.signalObserved ||
        !packet.completion.signalReceiptRef ||
        packet.completion.dispatchCompleted ||
        packet.completion.releaseDisposition !== 'not_applicable' ||
        packet.resources.length
      ) {
        findings.push(
          finding(
            'communication_response_evidence_invalid',
            'communication permits only a delivered post-execution response without durable execution context',
            '$.completion',
          ),
        );
      }
      if (packet.completion.signalReceiptRef) {
        requireEvidence(
          index,
          packet.completion.signalReceiptRef,
          null,
          ['runtime_observation', 'provider_readback'],
          'completion_signal',
          findings,
          '$.completion.signalReceiptRef',
        );
      }
      break;
    case 'investigation':
      requireTargetMatch(packet, findings);
      if (packet.target && packet.target.mutationIntent !== 'none') {
        findings.push(
          finding(
            'investigation_effect_forbidden',
            'investigation must remain read-only',
            '$.target.mutationIntent',
          ),
        );
      }
      if (packet.target && packet.target.writePaths.length > 0) {
        findings.push(
          finding(
            'investigation_effect_forbidden',
            'investigation cannot carry write paths even when mutation intent is none',
            '$.target.writePaths',
          ),
        );
      }
      if (packet.authority.writerAuthority) {
        findings.push(
          finding(
            'investigation_writer_authority_forbidden',
            'investigation cannot carry writer authority',
            '$.authority.writerAuthority',
          ),
        );
      }
      if (packet.authority.effectRequested) {
        findings.push(
          finding(
            'investigation_effect_forbidden',
            'investigation cannot request an effect',
            '$.authority.effectRequested',
          ),
        );
      }
      if (
        packet.assignments.length ||
        packet.plan ||
        packet.sessionControl ||
        packet.aggregationOwnerRef ||
        packet.authority.effectAuthorityRef ||
        packet.intake
      ) {
        findings.push(
          finding(
            'investigation_context_forbidden',
            'investigation cannot carry assignment, plan, session, aggregation, or effect-authority context',
            '$.mode',
          ),
        );
      }
      if (
        packet.authority.capabilityEvidenceRefs.some(ref => {
          const item = index.get(ref);
          const bindings = item?.bindingKinds;
          if (!bindings) {
            findings.push(
              finding(
                'evidence_binding_missing',
                `evidence for ${ref} must declare capability_read and/or capability_observe`,
                '$.authority.capabilityEvidenceRefs',
              ),
            );
            return false;
          }
          const hasReadOnlyRole = bindings.some(kind => READ_ONLY_CAPABILITY_BINDINGS.has(kind));
          const hasForbiddenCapabilityRole = bindings.some(
            kind => kind.startsWith('capability_') && !READ_ONLY_CAPABILITY_BINDINGS.has(kind),
          );
          if (!hasReadOnlyRole || hasForbiddenCapabilityRole) {
            findings.push(
              finding(
                'evidence_role_mismatch',
                `evidence for ${ref} must use only capability_read and/or capability_observe`,
                '$.authority.capabilityEvidenceRefs',
              ),
            );
          }
          return !hasReadOnlyRole || hasForbiddenCapabilityRole;
        })
      ) {
        findings.push(
          finding(
            'investigation_capability_forbidden',
            'investigation may resolve only explicit read or observe capabilities',
            '$.authority.capabilityEvidenceRefs',
          ),
        );
      }
      break;
    case 'single_task':
      requireTargetMatch(packet, findings);
      requireAssignments(packet, 1, findings);
      if (packet.assignments.length !== 1) {
        findings.push(
          finding(
            'assignment_count_exact',
            'single_task requires exactly one assignment',
            '$.assignments',
          ),
        );
      }
      requireOutputContract(packet, findings);
      requireWriterContext(packet, findings);
      if (packet.plan) validatePlan(packet, index, findings);
      break;
    case 'loop':
      requireTargetMatch(packet, findings);
      requireAssignments(packet, 1, findings);
      if (packet.assignments.length !== 1) {
        findings.push(
          finding(
            'assignment_count_exact',
            'loop requires exactly one assignment',
            '$.assignments',
          ),
        );
      }
      requireOutputContract(packet, findings);
      requireWriterContext(packet, findings);
      validatePlan(packet, index, findings);
      break;
    case 'orchestration':
      requireTargetMatch(packet, findings);
      requireAssignments(packet, 2, findings);
      requireOutputContract(packet, findings);
      requireWriterContext(packet, findings);
      validatePlan(packet, index, findings);
      if (!packet.aggregationOwnerRef) {
        findings.push(
          finding(
            'aggregation_owner_missing',
            'orchestration requires an aggregation owner',
            '$.aggregationOwnerRef',
          ),
        );
      }
      if (!packet.assignments.some(assignment => assignment.dependencyRefs.length > 0)) {
        findings.push(
          finding(
            'dependency_shape_missing',
            'orchestration requires an explicit dependency shape',
            '$.assignments',
          ),
        );
      }
      if (
        packet.evaluationStage !== 'pre_execution' &&
        packet.completion.signalType !== 'worker_done'
      ) {
        findings.push(
          finding(
            'worker_done_missing',
            'post-execution Orca orchestration requires worker_done',
            '$.completion.signalType',
          ),
        );
      }
      break;
    case 'session_control':
      if (packet.target) requireTargetMatch(packet, findings);
      {
        const allowedCapabilityRole =
          packet.sessionControl?.action === 'observe'
            ? 'capability_observe'
            : 'capability_session_control';
        packet.authority.capabilityEvidenceRefs.forEach((ref, position) => {
          const bindings = index.get(ref)?.bindingKinds;
          if (
            bindings?.some(kind => kind.startsWith('capability_') && kind !== allowedCapabilityRole)
          ) {
            findings.push(
              finding(
                'evidence_role_mismatch',
                `session action permits only ${allowedCapabilityRole} capability evidence`,
                `$.authority.capabilityEvidenceRefs[${position}]`,
              ),
            );
          }
        });
      }
      if (!packet.sessionControl) {
        findings.push(
          finding(
            'session_context_missing',
            'session_control requires exact session context',
            '$.sessionControl',
          ),
        );
      } else if (packet.sessionControl.currentRevision !== packet.sessionControl.expectedRevision) {
        findings.push(
          finding(
            'session_revision_mismatch',
            'current and expected session revisions must match',
            '$.sessionControl',
          ),
        );
      }
      if (
        packet.assignments.length ||
        packet.plan ||
        packet.aggregationOwnerRef ||
        packet.authority.writerAuthority ||
        (packet.target && packet.target.writePaths.length > 0)
      ) {
        findings.push(
          finding(
            'session_workspace_authority_inheritance',
            'session control cannot carry workspace writer, assignment, plan, or aggregation authority',
            '$.mode',
          ),
        );
      }
      const mutatingSessionAction =
        packet.sessionControl && MUTATING_SESSION_ACTIONS.has(packet.sessionControl.action);
      if (
        packet.target &&
        (packet.target.writePaths.length > 0 ||
          (mutatingSessionAction
            ? packet.target.mutationIntent !== 'session_action'
            : packet.target.mutationIntent !== 'none'))
      ) {
        findings.push(
          finding(
            'session_workspace_authority_inheritance',
            'session target must be exact, carry no write paths, and use only its stage-appropriate mutation intent',
            '$.target',
          ),
        );
      }
      if (
        packet.sessionControl &&
        MUTATING_SESSION_ACTIONS.has(packet.sessionControl.action) &&
        (!packet.authority.effectRequested ||
          !packet.authority.effectAuthorityRef ||
          packet.sessionControl.ownerAuthorityRef !== packet.authority.effectAuthorityRef)
      ) {
        findings.push(
          finding(
            'effect_authority_missing',
            'mutating session action requires its owner authority to equal effect authority',
            '$.authority.effectAuthorityRef',
          ),
        );
      }
      if (
        packet.sessionControl?.action === 'observe' &&
        (packet.authority.effectRequested || packet.authority.effectAuthorityRef || packet.intake)
      ) {
        findings.push(
          finding(
            'session_observe_effect_forbidden',
            'session observe must not request or bind an effect',
            '$.authority.effectRequested',
          ),
        );
      }
      if (packet.sessionControl) {
        requireEvidence(
          index,
          packet.sessionControl.ownerAuthorityRef,
          null,
          ['owner_source'],
          'session_owner',
          findings,
          '$.sessionControl.ownerAuthorityRef',
        );
      }
      break;
    default:
      break;
  }

  if (packet.evaluationStage !== 'pre_execution' && packet.mode !== 'communication') {
    validatePostExecution(packet, index, findings);
  }
  return findings;
}

function validateProvenance(packet) {
  const findings = [];
  const provenance = packet.provenance;
  if (!provenance) {
    findings.push(
      finding(
        'provenance_context_missing',
        'v2 requires a typed causal ingress chain before it can become a candidate',
        '$.provenance',
      ),
    );
    return findings;
  }

  const packetEvidence = new Map(packet.evidence.map(item => [item.ref, item]));
  const bindingIndex = new Map();
  provenance.bindings.forEach((binding, position) => {
    const key = `${binding.role}|${binding.ref}`;
    if (bindingIndex.has(key)) {
      findings.push(
        finding(
          'provenance_evidence_binding_invalid',
          'provenance evidence roles and refs must be unique',
          `$.provenance.bindings[${position}]`,
        ),
      );
    }
    bindingIndex.set(key, binding);
  });
  const allowedOriginsByRole = new Map([
    ['actor_identity', new Set(['owner_source', 'provider_readback'])],
    ['instruction_origin', new Set(['owner_source', 'provider_readback'])],
    ['causal_predecessor', new Set(['owner_source', 'runtime_observation', 'provider_readback'])],
    ['correlation_context', new Set(['owner_source', 'runtime_observation', 'provider_readback'])],
    ['authority_scope', new Set(['owner_source'])],
    ['authority_grant', new Set(['owner_source'])],
    ['hitl_decision', new Set(['owner_source'])],
    ['lifecycle_observation', new Set(['runtime_observation', 'provider_readback'])],
    ['session_claims', new Set(['runtime_observation', 'provider_readback'])],
    ['session_pause_decision', new Set(['owner_source'])],
    ['session_checkpoint', new Set(['runtime_observation', 'provider_readback'])],
    ['session_claim_audit', new Set(['runtime_observation', 'provider_readback'])],
    ['target_observation', new Set(['runtime_observation', 'provider_readback'])],
    ['handoff_checkpoint', new Set(['runtime_observation', 'provider_readback'])],
    ['handoff_seal', new Set(['runtime_observation', 'provider_readback'])],
    ['handoff_offer', new Set(['owner_source'])],
    ['message_delivery', new Set(['runtime_observation', 'provider_readback'])],
    ['handoff_acceptance', new Set(['owner_source'])],
    ['source_release', new Set(['runtime_observation', 'provider_readback'])],
    ['ownership_transfer', new Set(['runtime_observation', 'provider_readback'])],
    ['target_claim', new Set(['runtime_observation', 'provider_readback'])],
    ['handoff_revalidation', new Set(['runtime_observation', 'provider_readback', 'validator'])],
    ['change_impact', new Set(['owner_source', 'validator'])],
    ['change_checkpoint', new Set(['runtime_observation', 'provider_readback'])],
    ['recovery_decision', new Set(['owner_source'])],
    ['recovery_checkpoint', new Set(['runtime_observation', 'provider_readback'])],
    ['owner_acknowledgement', new Set(['owner_source'])],
    ['rejection_ledger', new Set(['runtime_observation', 'provider_readback', 'validator'])],
    ['rejection_scope', new Set(['owner_source'])],
    ['managed_content', new Set(['owner_source', 'provider_readback'])],
  ]);
  function requireProvenanceBinding(role, ref, digest, pointer, projection = {}) {
    const binding = bindingIndex.get(`${role}|${ref}`);
    const supplied = packetEvidence.get(ref);
    const allowedOrigins = allowedOriginsByRole.get(role) || new Set();
    if (!binding || !supplied) {
      findings.push(
        finding(
          'provenance_evidence_binding_missing',
          `role ${role} requires an exact packet evidence ref and binding`,
          pointer,
        ),
      );
      return;
    }
    const expectedSubjectRef = projection.subjectRef ?? ref;
    const expectedSubjectKind = projection.subjectKind ?? null;
    const expectedScopeRef = projection.scopeRef ?? null;
    const expectedScopeDigest = projection.scopeDigest ?? null;
    if (
      binding.digest !== digest ||
      binding.subjectRef !== expectedSubjectRef ||
      binding.subjectKind !== expectedSubjectKind ||
      binding.scopeRef !== expectedScopeRef ||
      binding.scopeDigest !== expectedScopeDigest ||
      supplied.digest !== digest ||
      !supplied.fresh ||
      supplied.origin === 'self_report' ||
      !allowedOrigins.has(supplied.origin)
    ) {
      findings.push(
        finding(
          'provenance_evidence_binding_invalid',
          `role ${role} must resolve to exact, fresh, subject- and scope-bound packet evidence with an allowed origin`,
          pointer,
        ),
      );
    }
  }
  function requireDigestRef(role, record, pointer, projection = {}) {
    if (record) {
      requireProvenanceBinding(role, record.ref, record.digest, pointer, projection);
    }
  }
  function requireScopedRecord(role, record, scopeRef, scopeDigest, pointer) {
    requireDigestRef(role, record, pointer, {
      subjectRef: scopeRef,
      scopeRef,
      scopeDigest,
    });
    if (record && (record.scopeRef !== scopeRef || record.scopeDigest !== scopeDigest)) {
      findings.push(
        finding(
          'provenance_evidence_binding_invalid',
          `role ${role} must bind the common causal capsule and scope digest`,
          pointer,
        ),
      );
    }
  }

  const envelopes = new Map();
  const sequences = new Set();
  provenance.envelopes.forEach((envelope, position) => {
    if (envelopes.has(envelope.envelopeRef)) {
      findings.push(
        finding(
          'provenance_causal_chain_invalid',
          'envelope refs must be unique',
          `$.provenance.envelopes[${position}].envelopeRef`,
        ),
      );
    }
    if (sequences.has(envelope.sequence)) {
      findings.push(
        finding(
          'provenance_causal_chain_invalid',
          'envelope sequence values must be unique',
          `$.provenance.envelopes[${position}].sequence`,
        ),
      );
    }
    envelopes.set(envelope.envelopeRef, envelope);
    sequences.add(envelope.sequence);
    requireProvenanceBinding(
      'instruction_origin',
      envelope.envelopeRef,
      envelope.instruction.contentDigest,
      `$.provenance.envelopes[${position}]`,
      { subjectRef: envelope.instruction.instructionId },
    );
    requireProvenanceBinding(
      'actor_identity',
      envelope.actorEvidenceRef,
      envelope.actorEvidenceDigest,
      `$.provenance.envelopes[${position}].actorEvidenceRef`,
      { subjectRef: envelope.actor.ref, subjectKind: envelope.actor.kind },
    );
    requireProvenanceBinding(
      'lifecycle_observation',
      envelope.lifecycleFreshnessRef,
      envelope.lifecycleFreshnessDigest,
      `$.provenance.envelopes[${position}].lifecycleFreshnessRef`,
      {
        subjectRef: envelope.envelopeRef,
        scopeRef: envelope.authority.scope.ref,
        scopeDigest: envelope.authority.scope.digest,
      },
    );
    envelope.correlationRefs.forEach((ref, correlationPosition) => {
      const binding = bindingIndex.get(`correlation_context|${ref}`);
      requireProvenanceBinding(
        'correlation_context',
        ref,
        binding?.digest,
        `$.provenance.envelopes[${position}].correlationRefs[${correlationPosition}]`,
      );
    });
  });

  provenance.envelopes.forEach((envelope, position) => {
    envelope.causationRefs.forEach((ref, causePosition) => {
      const cause = envelopes.get(ref);
      const pointer = `$.provenance.envelopes[${position}].causationRefs[${causePosition}]`;
      if (!cause || cause.sequence >= envelope.sequence) {
        findings.push(
          finding(
            'provenance_causal_chain_invalid',
            'causation must resolve to a distinct earlier typed envelope',
            pointer,
          ),
        );
      }
      if (cause) {
        requireProvenanceBinding(
          'causal_predecessor',
          cause.envelopeRef,
          cause.instruction.contentDigest,
          pointer,
          { subjectRef: cause.envelopeRef },
        );
        const objectiveChanged =
          cause.objectiveRef !== envelope.objectiveRef ||
          cause.objectiveRevision !== envelope.objectiveRevision;
        if (
          objectiveChanged &&
          envelope ===
            provenance.envelopes.find(item => item.envelopeRef === provenance.currentEnvelopeRef) &&
          !provenance.objectiveChange
        ) {
          findings.push(
            finding(
              'provenance_objective_change_missing',
              'objective revision drift across a causal edge requires an exact objective-change record',
              pointer,
            ),
          );
        }
      }
    });
    if (envelope.predecessorInstructionRef) {
      const predecessorMatches = envelope.causationRefs.some(ref => {
        const cause = envelopes.get(ref);
        return cause?.instruction.instructionId === envelope.predecessorInstructionRef;
      });
      if (!predecessorMatches) {
        findings.push(
          finding(
            'provenance_causal_chain_invalid',
            'predecessor instruction must resolve through a direct typed cause',
            `$.provenance.envelopes[${position}].predecessorInstructionRef`,
          ),
        );
      }
    }
  });

  const current = envelopes.get(provenance.currentEnvelopeRef);
  const roots = provenance.envelopes.filter(envelope => envelope.causationRefs.length === 0);
  const currents = provenance.envelopes.filter(envelope => envelope.disposition === 'current');
  if (roots.length !== 1 || currents.length !== 1) {
    findings.push(
      finding(
        'provenance_causal_chain_invalid',
        'provenance requires exactly one causal root and exactly one current envelope',
        '$.provenance.envelopes',
      ),
    );
  }
  if (!current) {
    findings.push(
      finding(
        'provenance_causal_chain_invalid',
        'currentEnvelopeRef must resolve to exactly one typed envelope',
        '$.provenance.currentEnvelopeRef',
      ),
    );
    return findings;
  }
  const currentPointer = `$.provenance.envelopes[${provenance.envelopes.indexOf(current)}]`;
  const projectionMatches =
    current.runRef === provenance.currentRunRef &&
    current.objectiveRef === provenance.currentObjectiveRef &&
    current.objectiveRevision === provenance.currentObjectiveRevision &&
    current.sessionRef === provenance.currentSessionRef &&
    current.sessionRevision === provenance.currentSessionRevision &&
    current.recoveryEpoch === provenance.currentRecoveryEpoch &&
    current.instruction.instructionId === packet.instruction.instructionId &&
    current.instruction.revision === packet.instruction.revision &&
    current.instruction.contentDigest === packet.instruction.contentDigest;
  if (!projectionMatches) {
    findings.push(
      finding(
        'provenance_lifecycle_mismatch',
        'current envelope must exactly match the packet and current run/objective/session/recovery projection',
        currentPointer,
      ),
    );
  }
  if (current.disposition !== 'current') {
    findings.push(
      finding(
        'provenance_disposition_unsafe',
        'only a current envelope may be evaluated as the current instruction',
        `${currentPointer}.disposition`,
      ),
    );
  }
  const scope = current.authority.scope;
  const scopeProjectionMatches =
    scope.runRef === provenance.currentRunRef &&
    scope.objectiveRef === provenance.currentObjectiveRef &&
    scope.objectiveRevision === provenance.currentObjectiveRevision &&
    scope.sessionRef === provenance.currentSessionRef &&
    scope.sessionRevision === provenance.currentSessionRevision &&
    scope.recoveryEpoch === provenance.currentRecoveryEpoch &&
    scope.instructionContentDigest === packet.instruction.contentDigest &&
    scope.targetRef === (packet.target?.requestedTaskRootRef || null) &&
    scope.targetDigest === computedTargetDigest(packet.target) &&
    scope.planRef === (packet.plan?.sourcePlan.ref || null) &&
    scope.planRevision === (packet.plan?.planRevision || null) &&
    scope.phaseRef === (packet.plan?.canonicalState.ref || null) &&
    scope.phaseRevision === (packet.plan?.phaseRevision || null) &&
    scope.digest === computedAuthorityScopeDigest(scope);
  if (!scopeProjectionMatches) {
    findings.push(
      finding(
        'provenance_authority_evidence_invalid',
        'authority scope must canonically bind the exact current run, objective, session, recovery, instruction, target, plan, and phase projection',
        `${currentPointer}.authority.scope`,
      ),
    );
  }
  if (
    packet.mode === 'session_control' &&
    packet.sessionControl?.sessionRef !== provenance.currentSessionRef
  ) {
    findings.push(
      finding(
        'provenance_lifecycle_mismatch',
        'v2 current session must equal the v1 session-control ref',
        '$.sessionControl.sessionRef',
      ),
    );
  }

  function ancestorRefs(start) {
    const refs = new Set([start.envelopeRef]);
    const stack = [...start.causationRefs];
    while (stack.length) {
      const ref = stack.pop();
      if (refs.has(ref)) continue;
      refs.add(ref);
      stack.push(...(envelopes.get(ref)?.causationRefs || []));
    }
    return refs;
  }
  const currentAncestors = ancestorRefs(current);
  if (currentAncestors.size !== provenance.envelopes.length) {
    findings.push(
      finding(
        'provenance_causal_chain_invalid',
        'every supplied envelope must be connected to the current typed causal chain',
        '$.provenance.envelopes',
      ),
    );
  }

  const objectiveChange = provenance.objectiveChange;
  const hitl = provenance.hitl;
  const authorityIssuerClasses = new Map([
    [
      'human_requester',
      new Set([
        'source',
        'coordination',
        'correction',
        'acceptance',
        'workspace_write',
        'session_control',
        'hitl_decision',
        'external_effect',
        'integration',
      ]),
    ],
    ['coordinator', new Set(['coordination'])],
    ['validator', new Set(['validation'])],
    ['runtime_adapter', new Set([])],
    ['provider_adapter', new Set([])],
    ['worker', new Set([])],
    ['unverified_sender', new Set([])],
  ]);
  provenance.envelopes.forEach((envelope, position) => {
    const authority = envelope.authority;
    const requested = new Set(authority.requestedClasses);
    const denied = new Set(authority.explicitNonAuthority);
    const granted = new Set();
    const issuerEnvelopes = [...ancestorRefs(envelope)]
      .map(ref => envelopes.get(ref))
      .filter(Boolean);
    const actorChannelValid =
      (envelope.actor.kind === 'human_requester' &&
        ['direct_user_input', 'decision_gate'].includes(envelope.channel)) ||
      (envelope.actor.kind === 'coordinator' &&
        ['supervised_dispatch', 'orchestration_message', 'sealed_handoff'].includes(
          envelope.channel,
        )) ||
      (envelope.actor.kind === 'worker' &&
        ['supervised_dispatch', 'orchestration_message', 'runtime_callback'].includes(
          envelope.channel,
        )) ||
      (envelope.actor.kind === 'validator' && envelope.channel === 'validator_report') ||
      (envelope.actor.kind === 'runtime_adapter' && envelope.channel === 'runtime_callback') ||
      (envelope.actor.kind === 'provider_adapter' && envelope.channel === 'provider_readback') ||
      (envelope.actor.kind === 'unverified_sender' &&
        envelope.channel === 'unverified_terminal_input');
    if (!actorChannelValid) {
      findings.push(
        finding(
          'provenance_actor_channel_invalid',
          'every envelope actor must use its closed ingress-channel set',
          `$.provenance.envelopes[${position}]`,
        ),
      );
    }
    const humanDecisionPurpose = [
      'objective_selection',
      'objective_change',
      'recovery_decision',
      'hitl_decision',
    ].includes(envelope.purpose);
    if (
      humanDecisionPurpose &&
      (envelope.actor.kind !== 'human_requester' ||
        !['direct_user_input', 'decision_gate'].includes(envelope.channel) ||
        envelope.disposition !== 'consumed' ||
        envelope.authority.requestedClasses.length > 0 ||
        envelope.authority.grants.length > 0)
    ) {
      findings.push(
        finding(
          'provenance_purpose_context_invalid',
          'objective and HITL decisions are consumed non-effect human envelopes only',
          `$.provenance.envelopes[${position}]`,
        ),
      );
    }
    if (
      ['runtime_adapter', 'provider_adapter', 'unverified_sender'].includes(envelope.actor.kind) &&
      !['observation', 'result_delivery'].includes(envelope.purpose)
    ) {
      findings.push(
        finding(
          'provenance_purpose_context_invalid',
          'runtime, provider, and unverified senders may report observation or result delivery only',
          `$.provenance.envelopes[${position}]`,
        ),
      );
    }
    if ((envelope.actor.kind === 'validator') !== (envelope.purpose === 'validator_finding')) {
      findings.push(
        finding(
          'provenance_actor_channel_invalid',
          'validator actors and validator-finding purpose must occur together',
          `$.provenance.envelopes[${position}]`,
        ),
      );
    }
    requireDigestRef(
      'authority_scope',
      authority.scope,
      `$.provenance.envelopes[${position}].authority.scope`,
      {
        subjectRef: authority.scope.ref,
        scopeRef: authority.scope.ref,
        scopeDigest: authority.scope.digest,
      },
    );
    authority.grants.forEach((grant, grantPosition) => {
      const pointer = `$.provenance.envelopes[${position}].authority.grants[${grantPosition}]`;
      if (granted.has(grant.authorityClass)) {
        findings.push(
          finding(
            'provenance_authority_conflict',
            'an authority class may have at most one current grant',
            pointer,
          ),
        );
      }
      granted.add(grant.authorityClass);
      if (
        !grant.fresh ||
        grant.revoked ||
        grant.scopeRef !== authority.scope.ref ||
        grant.scopeDigest !== authority.scope.digest
      ) {
        findings.push(
          finding(
            'provenance_authority_evidence_invalid',
            'authority grants must be fresh, unrevoked, and exact-scope bound',
            pointer,
          ),
        );
      }
      if (!authorityIssuerClasses.get(grant.issuerKind)?.has(grant.authorityClass)) {
        findings.push(
          finding(
            'provenance_authority_class_forbidden',
            `${grant.issuerKind} cannot issue ${grant.authorityClass} authority`,
            pointer,
          ),
        );
      }
      const issuerCandidates = issuerEnvelopes.filter(
        candidate =>
          candidate.actor.kind === grant.issuerKind &&
          candidate.actor.ref === grant.issuerRef &&
          ['current', 'consumed'].includes(candidate.disposition) &&
          (grant.issuerKind !== 'human_requester' ||
            ['direct_user_input', 'decision_gate'].includes(candidate.channel)) &&
          (grant.issuerKind !== 'coordinator' ||
            ['supervised_dispatch', 'orchestration_message'].includes(candidate.channel)) &&
          (grant.issuerKind !== 'validator' || candidate.channel === 'validator_report'),
      );
      const issuer =
        issuerCandidates.find(candidate => {
          const sameLifecycle =
            candidate.runRef === provenance.currentRunRef &&
            candidate.objectiveRef === provenance.currentObjectiveRef &&
            candidate.objectiveRevision === provenance.currentObjectiveRevision &&
            candidate.sessionRef === provenance.currentSessionRef &&
            candidate.sessionRevision === provenance.currentSessionRevision &&
            candidate.recoveryEpoch === provenance.currentRecoveryEpoch;
          const acceptedObjectiveLifecycle =
            objectiveChange &&
            hitl?.envelopeRef === candidate.envelopeRef &&
            candidate.objectiveRef === provenance.currentObjectiveRef &&
            candidate.objectiveRevision === objectiveChange.successorObjectiveRevision &&
            candidate.sessionRef === provenance.currentSessionRef &&
            candidate.sessionRevision === provenance.currentSessionRevision &&
            candidate.recoveryEpoch === provenance.currentRecoveryEpoch &&
            candidate.runRef === provenance.currentRunRef;
          const acceptedSessionLifecycle =
            provenance.sessionTransition &&
            candidate.runRef === provenance.currentRunRef &&
            candidate.objectiveRef === provenance.currentObjectiveRef &&
            candidate.objectiveRevision === provenance.sessionTransition.fromObjectiveRevision &&
            candidate.sessionRef === provenance.currentSessionRef &&
            candidate.sessionRevision === provenance.sessionTransition.fromSessionRevision &&
            candidate.recoveryEpoch === provenance.sessionTransition.fromRecoveryEpoch;
          const acceptedRecoveryLifecycle =
            provenance.recovery &&
            candidate.purpose === 'recovery_decision' &&
            candidate.runRef === provenance.currentRunRef &&
            candidate.objectiveRef === provenance.currentObjectiveRef &&
            candidate.objectiveRevision === provenance.currentObjectiveRevision &&
            candidate.sessionRef === provenance.currentSessionRef &&
            candidate.sessionRevision === provenance.currentSessionRevision &&
            candidate.recoveryEpoch === provenance.currentRecoveryEpoch;
          return (
            sameLifecycle ||
            acceptedObjectiveLifecycle ||
            acceptedSessionLifecycle ||
            acceptedRecoveryLifecycle
          );
        }) || issuerCandidates[0];
      const sameLifecycle =
        issuer?.runRef === provenance.currentRunRef &&
        issuer?.objectiveRef === provenance.currentObjectiveRef &&
        issuer?.objectiveRevision === provenance.currentObjectiveRevision &&
        issuer?.sessionRef === provenance.currentSessionRef &&
        issuer?.sessionRevision === provenance.currentSessionRevision &&
        issuer?.recoveryEpoch === provenance.currentRecoveryEpoch;
      const acceptedObjectiveLifecycle =
        issuer &&
        objectiveChange &&
        hitl?.envelopeRef === issuer.envelopeRef &&
        issuer.objectiveRef === provenance.currentObjectiveRef &&
        issuer.objectiveRevision === objectiveChange.successorObjectiveRevision &&
        issuer.sessionRef === provenance.currentSessionRef &&
        issuer.sessionRevision === provenance.currentSessionRevision &&
        issuer.recoveryEpoch === provenance.currentRecoveryEpoch &&
        issuer.runRef === provenance.currentRunRef;
      const acceptedSessionLifecycle =
        issuer &&
        provenance.sessionTransition &&
        issuer.runRef === provenance.currentRunRef &&
        issuer.objectiveRef === provenance.currentObjectiveRef &&
        issuer.objectiveRevision === provenance.sessionTransition.fromObjectiveRevision &&
        issuer.sessionRef === provenance.currentSessionRef &&
        issuer.sessionRevision === provenance.sessionTransition.fromSessionRevision &&
        issuer.recoveryEpoch === provenance.sessionTransition.fromRecoveryEpoch;
      const transitionContextMissing =
        ['session_pause', 'session_resume'].includes(envelope.purpose) &&
        !provenance.sessionTransition;
      if (
        !issuer ||
        (!sameLifecycle &&
          !acceptedObjectiveLifecycle &&
          !acceptedSessionLifecycle &&
          !transitionContextMissing)
      ) {
        findings.push(
          finding(
            'provenance_authority_evidence_invalid',
            'authority issuer must resolve to a typed causal actor in the current or accepted transition lifecycle',
            pointer,
          ),
        );
      }
      if (!requested.has(grant.authorityClass)) {
        findings.push(
          finding(
            'provenance_authority_conflict',
            'granted authority must be explicitly requested by the same envelope',
            pointer,
          ),
        );
      }
      requireProvenanceBinding('authority_grant', grant.ref, grant.digest, pointer, {
        subjectRef: grant.issuerRef,
        subjectKind: grant.issuerKind,
        scopeRef: grant.scopeRef,
        scopeDigest: grant.scopeDigest,
      });
    });
    for (const authorityClass of requested) {
      if (!granted.has(authorityClass) && !denied.has(authorityClass)) {
        findings.push(
          finding(
            'provenance_authority_evidence_invalid',
            'every requested authority class must be separately granted or explicitly denied',
            `$.provenance.envelopes[${position}].authority.requestedClasses`,
          ),
        );
      }
    }
    for (const authorityClass of granted) {
      if (denied.has(authorityClass)) {
        findings.push(
          finding(
            'provenance_authority_conflict',
            'one envelope cannot both grant and explicitly deny an authority class',
            `$.provenance.envelopes[${position}].authority`,
          ),
        );
      }
    }
    if (
      ['replay_only', 'rejected'].includes(envelope.disposition) &&
      (authority.requestedClasses.length || authority.grants.length)
    ) {
      findings.push(
        finding(
          'provenance_replay_authority_forbidden',
          'replayed or rejected envelope authority cannot be projected as active',
          `$.provenance.envelopes[${position}].authority`,
        ),
      );
    }
  });

  const currentClasses = new Set([
    ...current.authority.requestedClasses,
    ...current.authority.grants.map(grant => grant.authorityClass),
  ]);
  const mutatingAuthority = new Set([
    'source',
    'correction',
    'acceptance',
    'workspace_write',
    'session_control',
    'hitl_decision',
    'external_effect',
    'integration',
  ]);
  const liveCurrentGrants = new Set(
    current.authority.grants
      .filter(grant => grant.fresh && !grant.revoked)
      .map(grant => grant.authorityClass),
  );
  const requiredEffectClass =
    packet.mode === 'session_control'
      ? 'session_control'
      : ['single_task', 'loop', 'orchestration'].includes(packet.mode)
        ? 'workspace_write'
        : null;
  const currentGrantClasses = new Set(current.authority.grants.map(grant => grant.authorityClass));
  const executionOnly = new Set(['workspace_write']);
  const sessionOnly = new Set(['session_control']);
  const forbiddenByMode =
    ['communication', 'investigation'].includes(packet.mode) && currentGrantClasses.size > 0;
  const sessionAuthorityInvalid =
    packet.mode === 'session_control' &&
    (packet.sessionControl?.action === 'observe'
      ? currentGrantClasses.size > 0
      : [...currentGrantClasses].some(authorityClass => !sessionOnly.has(authorityClass)));
  const executionAuthorityInvalid =
    ['single_task', 'loop', 'orchestration'].includes(packet.mode) &&
    ((current.purpose === 'execution_request' &&
      [...currentGrantClasses].some(authorityClass => !executionOnly.has(authorityClass))) ||
      (current.purpose === 'correction_request' &&
        [...currentGrantClasses].some(
          authorityClass => !new Set(['workspace_write', 'correction']).has(authorityClass),
        )));
  if (forbiddenByMode || sessionAuthorityInvalid || executionAuthorityInvalid) {
    findings.push(
      finding(
        'provenance_authority_class_forbidden',
        'current provenance grants must match the exact mode, purpose, and effect boundary',
        `${currentPointer}.authority.grants`,
      ),
    );
  }
  if (
    ['objective_selection', 'objective_change', 'hitl_decision'].includes(current.purpose) &&
    (packet.authority.effectRequested || currentGrantClasses.size > 0)
  ) {
    findings.push(
      finding(
        'provenance_purpose_context_invalid',
        'objective and HITL decision envelopes cannot be the current effectful instruction',
        currentPointer,
      ),
    );
  }
  if (
    current.purpose === 'correction_request' &&
    (!currentGrantClasses.has('workspace_write') || !currentGrantClasses.has('correction'))
  ) {
    findings.push(
      finding(
        'provenance_correction_authority_missing',
        'correction requires separate workspace-write and correction grants',
        `${currentPointer}.authority.grants`,
      ),
    );
  }
  if (current.purpose === 'delivery_request' && !currentGrantClasses.has('external_effect')) {
    findings.push(
      finding(
        'provenance_external_effect_missing',
        'delivery request requires a separate exact-scope external-effect grant',
        `${currentPointer}.authority.grants`,
      ),
    );
  }
  if (
    packet.authority.effectRequested &&
    (!requiredEffectClass || !liveCurrentGrants.has(requiredEffectClass))
  ) {
    findings.push(
      finding(
        'provenance_authority_evidence_invalid',
        'v2 effect request requires a separate live provenance grant for the exact mode effect class',
        `${currentPointer}.authority`,
      ),
    );
  }
  if (packet.authority.effectRequested && requiredEffectClass) {
    const effectGrant = current.authority.grants.find(
      grant => grant.authorityClass === requiredEffectClass,
    );
    if (
      !effectGrant ||
      effectGrant.ref !== packet.authority.effectAuthorityRef ||
      effectGrant.ref === current.actorEvidenceRef ||
      effectGrant.ref === current.lifecycleFreshnessRef ||
      effectGrant.ref === packet.intake?.ref ||
      packet.authority.capabilityEvidenceRefs.includes(effectGrant.ref)
    ) {
      findings.push(
        finding(
          'provenance_authority_evidence_invalid',
          'effect grant must bind the v1 effect-authority ref and remain distinct from actor, lifecycle, intake, and capability evidence',
          `${currentPointer}.authority.grants`,
        ),
      );
    }
  }
  if (
    packet.authority.effectRequested &&
    ['coordinator_handoff', 'validator_finding', 'observation', 'result_delivery'].includes(
      current.purpose,
    )
  ) {
    findings.push(
      finding(
        'provenance_purpose_context_invalid',
        'delivery, handoff, validation, and observation records do not themselves request execution',
        `${currentPointer}.purpose`,
      ),
    );
  }
  if (
    current.actor.kind === 'validator' &&
    [...currentClasses].some(authorityClass => authorityClass !== 'validation')
  ) {
    findings.push(
      finding(
        'provenance_authority_class_forbidden',
        'validator findings carry validation evidence only and never correction or acceptance authority',
        `${currentPointer}.authority`,
      ),
    );
  }
  if (
    (current.actor.kind === 'unverified_sender' ||
      current.channel === 'unverified_terminal_input') &&
    [...currentClasses].some(authorityClass => mutatingAuthority.has(authorityClass))
  ) {
    findings.push(
      finding(
        'provenance_terminal_channel_forbidden',
        'unverified terminal input cannot grant or request mutating, user, or HITL authority',
        currentPointer,
      ),
    );
  }
  if (current.channel === 'direct_user_input' && current.actor.kind !== 'human_requester') {
    findings.push(
      finding(
        'provenance_actor_channel_invalid',
        'direct user input requires a human requester actor',
        currentPointer,
      ),
    );
  }
  if (
    (current.channel === 'validator_report' || current.purpose === 'validator_finding') &&
    (current.actor.kind !== 'validator' ||
      current.channel !== 'validator_report' ||
      current.purpose !== 'validator_finding')
  ) {
    findings.push(
      finding(
        'provenance_actor_channel_invalid',
        'validator findings require a validator actor and validator-report channel',
        currentPointer,
      ),
    );
  }
  if (
    current.channel === 'replay' ||
    ['replay_only', 'rejected', 'superseded'].includes(current.disposition)
  ) {
    if ([...currentClasses].some(authorityClass => mutatingAuthority.has(authorityClass))) {
      findings.push(
        finding(
          'provenance_replay_authority_forbidden',
          'stale, superseded, rejected, or replay input cannot carry current authority',
          currentPointer,
        ),
      );
    }
  }

  const rejectionGate = provenance.rejectionGate;
  requireProvenanceBinding(
    'rejection_ledger',
    rejectionGate.ledgerRef,
    rejectionGate.ledgerDigest,
    '$.provenance.rejectionGate.ledgerRef',
    {
      subjectRef: current.envelopeRef,
      scopeRef: rejectionGate.scopeRef,
      scopeDigest: rejectionGate.scopeDigest,
    },
  );
  requireProvenanceBinding(
    'rejection_scope',
    rejectionGate.scopeRef,
    rejectionGate.scopeDigest,
    '$.provenance.rejectionGate.scopeRef',
    {
      subjectRef: current.envelopeRef,
      scopeRef: rejectionGate.scopeRef,
      scopeDigest: rejectionGate.scopeDigest,
    },
  );
  if (
    rejectionGate.scopeRef !== current.authority.scope.ref ||
    rejectionGate.scopeDigest !== current.authority.scope.digest ||
    rejectionGate.totalCount !== current.rejectionOrdinal ||
    rejectionGate.sameFingerprintCount > rejectionGate.totalCount ||
    rejectionGate.fingerprint !== current.rejectionFingerprint ||
    (rejectionGate.totalCount === 0 && rejectionGate.fingerprint !== null) ||
    (rejectionGate.totalCount > 0 && rejectionGate.fingerprint === null) ||
    (rejectionGate.basis === 'none' &&
      (rejectionGate.totalCount >= 3 || rejectionGate.sameFingerprintCount >= 2)) ||
    (rejectionGate.basis === 'total_phase' && rejectionGate.totalCount < 3) ||
    (rejectionGate.basis === 'same_fingerprint' && rejectionGate.sameFingerprintCount < 2)
  ) {
    findings.push(
      finding(
        'provenance_hitl_invalid',
        'rejection gate must exactly bind the current scope, count, and fingerprint',
        '$.provenance.rejectionGate',
      ),
    );
  }

  const hitlRequired =
    rejectionGate.totalCount >= 3 ||
    rejectionGate.sameFingerprintCount >= 2 ||
    current.purpose === 'hitl_decision' ||
    current.purpose === 'objective_change' ||
    currentClasses.has('hitl_decision') ||
    currentClasses.has('external_effect') ||
    currentClasses.has('integration');
  if (hitlRequired && !hitl) {
    findings.push(
      finding(
        'provenance_hitl_missing',
        'this instruction requires a fresh exact-scope HITL decision',
        '$.provenance.hitl',
      ),
    );
  }
  if (hitl) {
    const humanDecision = envelopes.get(hitl.envelopeRef);
    if (
      !humanDecision ||
      !currentAncestors.has(hitl.envelopeRef) ||
      humanDecision.actor.kind !== 'human_requester' ||
      !['direct_user_input', 'decision_gate'].includes(humanDecision.channel) ||
      !['hitl_decision', 'objective_selection', 'objective_change', 'delivery_request'].includes(
        humanDecision.purpose,
      ) ||
      humanDecision.disposition !== 'consumed' ||
      humanDecision.envelopeRef === current.envelopeRef ||
      humanDecision.instruction.contentDigest !== hitl.decisionDigest ||
      humanDecision.runRef !== provenance.currentRunRef ||
      humanDecision.objectiveRef !== provenance.currentObjectiveRef ||
      humanDecision.objectiveRevision !== provenance.currentObjectiveRevision ||
      humanDecision.sessionRef !== provenance.currentSessionRef ||
      humanDecision.sessionRevision !== provenance.currentSessionRevision ||
      humanDecision.recoveryEpoch !== provenance.currentRecoveryEpoch ||
      hitl.decision !== 'approve' ||
      !hitl.fresh ||
      hitl.revoked ||
      hitl.scopeRef !== current.authority.scope.ref ||
      hitl.scopeDigest !== current.authority.scope.digest ||
      hitl.objectiveRevision !== provenance.currentObjectiveRevision ||
      hitl.instructionDigest !== packet.instruction.contentDigest ||
      hitl.rejectionFingerprint !== current.rejectionFingerprint ||
      hitl.rejectionOrdinal !== current.rejectionOrdinal
    ) {
      findings.push(
        finding(
          'provenance_hitl_invalid',
          'HITL must resolve to a current human decision and exact instruction, scope, objective, and rejection fingerprint',
          '$.provenance.hitl',
        ),
      );
    }
    requireProvenanceBinding(
      'hitl_decision',
      hitl.decisionRef,
      hitl.decisionDigest,
      '$.provenance.hitl',
      {
        subjectRef: humanDecision?.envelopeRef || hitl.envelopeRef,
        subjectKind: 'human_requester',
        scopeRef: hitl.scopeRef,
        scopeDigest: hitl.scopeDigest,
      },
    );
    if (objectiveChange && hitl.decisionDigest !== objectiveChange.changeDigest) {
      findings.push(
        finding(
          'provenance_objective_change_incomplete',
          'objective-change HITL must bind the exact common change digest',
          '$.provenance.hitl.decisionDigest',
        ),
      );
    }
  }

  const sessionTransition = provenance.sessionTransition;
  if (['session_pause', 'session_resume'].includes(current.purpose) && !sessionTransition) {
    findings.push(
      finding(
        'provenance_session_transition_missing',
        'pause and resume require an exact session/objective/recovery transition record',
        '$.provenance.sessionTransition',
      ),
    );
  }
  if (sessionTransition) {
    requireDigestRef(
      'session_pause_decision',
      sessionTransition.pauseDecision,
      '$.provenance.sessionTransition.pauseDecision',
      {
        subjectRef: current.envelopeRef,
        scopeRef: current.authority.scope.ref,
        scopeDigest: current.authority.scope.digest,
      },
    );
    requireDigestRef(
      'session_checkpoint',
      sessionTransition.checkpoint,
      '$.provenance.sessionTransition.checkpoint',
      {
        subjectRef: current.envelopeRef,
        scopeRef: current.authority.scope.ref,
        scopeDigest: current.authority.scope.digest,
      },
    );
    requireDigestRef(
      'session_claim_audit',
      sessionTransition.claimAudit,
      '$.provenance.sessionTransition.claimAudit',
      {
        subjectRef: current.envelopeRef,
        scopeRef: current.authority.scope.ref,
        scopeDigest: current.authority.scope.digest,
      },
    );
    requireDigestRef(
      'target_observation',
      sessionTransition.targetObservation,
      '$.provenance.sessionTransition.targetObservation',
      {
        subjectRef: current.envelopeRef,
        scopeRef: current.authority.scope.ref,
        scopeDigest: current.authority.scope.digest,
      },
    );
    const expectedAction = current.purpose === 'session_pause' ? 'pause' : 'resume';
    const expectedSessionAction = expectedAction;
    const objectiveChangeAccepted =
      provenance.objectiveChange &&
      provenance.objectiveChange.decision === 'approve_successor' &&
      provenance.objectiveChange.successorObjectiveRevision === provenance.currentObjectiveRevision;
    if (
      sessionTransition.action !== expectedAction ||
      packet.mode !== 'session_control' ||
      packet.sessionControl?.action !== expectedSessionAction ||
      packet.evaluationStage !== 'pre_execution' ||
      !packet.authority.effectRequested ||
      sessionTransition.fromSessionRevision === sessionTransition.toSessionRevision ||
      sessionTransition.toSessionRevision !== provenance.currentSessionRevision ||
      sessionTransition.toObjectiveRevision !== provenance.currentObjectiveRevision ||
      sessionTransition.toRecoveryEpoch !== provenance.currentRecoveryEpoch ||
      (expectedAction === 'resume' &&
        sessionTransition.fromRecoveryEpoch === sessionTransition.toRecoveryEpoch) ||
      (expectedAction === 'pause' &&
        sessionTransition.fromRecoveryEpoch !== sessionTransition.toRecoveryEpoch) ||
      (!objectiveChangeAccepted &&
        sessionTransition.fromObjectiveRevision !== sessionTransition.toObjectiveRevision) ||
      sessionTransition.targetObservation.ref !== current.targetObservation?.ref ||
      sessionTransition.targetObservation.digest !== current.targetObservation?.digest
    ) {
      findings.push(
        finding(
          'provenance_session_resume_incomplete',
          'session transition must advance distinct revisions/epoch to the exact current projection',
          '$.provenance.sessionTransition',
        ),
      );
    }
  }
  if (current.purpose === 'session_resume') {
    if (!current.claims || !current.targetObservation || current.channel === 'replay') {
      findings.push(
        finding(
          'provenance_session_resume_incomplete',
          'session resume requires current claim and exact-target observations on a non-replay channel',
          currentPointer,
        ),
      );
    }
    requireDigestRef('session_claims', current.claims, `${currentPointer}.claims`, {
      subjectRef: current.envelopeRef,
      scopeRef: current.authority.scope.ref,
      scopeDigest: current.authority.scope.digest,
    });
    requireDigestRef(
      'target_observation',
      current.targetObservation,
      `${currentPointer}.targetObservation`,
      {
        subjectRef: current.envelopeRef,
        scopeRef: current.authority.scope.ref,
        scopeDigest: current.authority.scope.digest,
      },
    );
    if (
      packet.mode !== 'session_control' ||
      packet.sessionControl?.action !== 'resume' ||
      !packet.authority.effectRequested ||
      !packet.intake ||
      packet.intake.ref === packet.authority.effectAuthorityRef
    ) {
      findings.push(
        finding(
          'provenance_session_resume_incomplete',
          'effectful resume requires session_control, separate execute-now intake, and distinct effect authority',
          currentPointer,
        ),
      );
    }
  }

  const handoff = provenance.handoff;
  if (current.purpose === 'coordinator_handoff' && !handoff) {
    findings.push(
      finding(
        'provenance_handoff_missing',
        'coordinator handoff requires checkpoint, seal, offer, delivery, acceptance, and claim transfer',
        '$.provenance.handoff',
      ),
    );
  }
  if (
    packet.mode === 'session_control' &&
    ['pause', 'resume'].includes(packet.sessionControl?.action) &&
    current.purpose !== `session_${packet.sessionControl.action}`
  ) {
    findings.push(
      finding(
        'provenance_purpose_context_invalid',
        'session pause/resume action must match the current provenance purpose',
        currentPointer,
      ),
    );
  }
  if (handoff) {
    const handoffScopeDigest = computedHandoffScopeDigest(handoff);
    requireScopedRecord(
      'handoff_checkpoint',
      handoff.checkpoint,
      handoff.handoffRef,
      handoffScopeDigest,
      '$.provenance.handoff.checkpoint',
    );
    requireScopedRecord(
      'handoff_seal',
      handoff.seal,
      handoff.handoffRef,
      handoffScopeDigest,
      '$.provenance.handoff.seal',
    );
    requireScopedRecord(
      'handoff_offer',
      handoff.offer,
      handoff.handoffRef,
      handoffScopeDigest,
      '$.provenance.handoff.offer',
    );
    requireScopedRecord(
      'message_delivery',
      handoff.delivery,
      handoff.handoffRef,
      handoffScopeDigest,
      '$.provenance.handoff.delivery',
    );
    requireScopedRecord(
      'handoff_acceptance',
      handoff.acceptance,
      handoff.handoffRef,
      handoffScopeDigest,
      '$.provenance.handoff.acceptance',
    );
    requireScopedRecord(
      'source_release',
      handoff.sourceRelease,
      handoff.handoffRef,
      handoffScopeDigest,
      '$.provenance.handoff.sourceRelease',
    );
    requireScopedRecord(
      'ownership_transfer',
      handoff.ownershipTransfer,
      handoff.handoffRef,
      handoffScopeDigest,
      '$.provenance.handoff.ownershipTransfer',
    );
    requireScopedRecord(
      'target_claim',
      handoff.targetClaim,
      handoff.handoffRef,
      handoffScopeDigest,
      '$.provenance.handoff.targetClaim',
    );
    requireScopedRecord(
      'handoff_revalidation',
      handoff.revalidation,
      handoff.handoffRef,
      handoffScopeDigest,
      '$.provenance.handoff.revalidation',
    );
    const handoffRefs = [
      handoff.checkpoint?.ref,
      handoff.seal?.ref,
      handoff.offer?.ref,
      handoff.delivery?.ref,
      handoff.acceptance?.ref,
      handoff.sourceRelease?.ref,
      handoff.ownershipTransfer?.ref,
      handoff.targetClaim?.ref,
      handoff.revalidation?.ref,
    ].filter(Boolean);
    if (
      !['coordinator_handoff', 'session_resume'].includes(current.purpose) ||
      (current.purpose === 'coordinator_handoff' && current.channel !== 'sealed_handoff') ||
      !handoff.accepted ||
      !handoff.transferred ||
      !handoff.revalidated ||
      handoff.scopeDigest !== handoffScopeDigest ||
      handoff.sourceSessionRef === handoff.targetSessionRef ||
      (current.purpose === 'session_resume' &&
        handoff.targetSessionRef !== provenance.currentSessionRef) ||
      !handoff.acceptance ||
      !handoff.sourceRelease ||
      !handoff.ownershipTransfer ||
      !handoff.targetClaim ||
      !handoff.revalidation ||
      new Set(handoffRefs).size !== handoffRefs.length ||
      handoffRefs.some(ref =>
        [
          current.actorEvidenceRef,
          current.lifecycleFreshnessRef,
          packet.intake?.ref,
          packet.authority.effectAuthorityRef,
        ].includes(ref),
      )
    ) {
      findings.push(
        finding(
          'provenance_handoff_incomplete',
          'delivery and acceptance alone are not source release, ownership transfer, target claim, or revalidation',
          '$.provenance.handoff',
        ),
      );
    }
  }

  if (
    current.purpose === 'objective_change' &&
    (packet.authority.effectRequested || current.authority.grants.length > 0)
  ) {
    findings.push(
      finding(
        'provenance_objective_change_incomplete',
        'objective-change decision pauses mutation and cannot itself carry effect authority',
        currentPointer,
      ),
    );
  }
  if (objectiveChange) {
    const changeEnvelope = hitl ? envelopes.get(hitl.envelopeRef) : null;
    const priorEnvelope = changeEnvelope?.causationRefs
      .map(ref => envelopes.get(ref))
      .find(Boolean);
    requireDigestRef(
      'change_impact',
      objectiveChange.impactReview,
      '$.provenance.objectiveChange.impactReview',
      {
        subjectRef: objectiveChange.changeRef,
        scopeRef: objectiveChange.changeRef,
        scopeDigest: objectiveChange.changeDigest,
      },
    );
    requireDigestRef(
      'change_checkpoint',
      objectiveChange.checkpoint,
      '$.provenance.objectiveChange.checkpoint',
      {
        subjectRef: objectiveChange.changeRef,
        scopeRef: objectiveChange.changeRef,
        scopeDigest: objectiveChange.changeDigest,
      },
    );
    const acknowledgementOwners = new Set();
    objectiveChange.ownerAcknowledgements.forEach((record, position) => {
      requireDigestRef(
        'owner_acknowledgement',
        record,
        `$.provenance.objectiveChange.ownerAcknowledgements[${position}]`,
        {
          subjectRef: record.ownerRef,
          scopeRef: objectiveChange.changeRef,
          scopeDigest: objectiveChange.changeDigest,
        },
      );
      if (acknowledgementOwners.has(record.ownerRef)) {
        findings.push(
          finding(
            'provenance_objective_change_incomplete',
            'each affected owner requires its own acknowledgement',
            `$.provenance.objectiveChange.ownerAcknowledgements[${position}].ownerRef`,
          ),
        );
      }
      acknowledgementOwners.add(record.ownerRef);
      if (
        record.changeRef !== objectiveChange.changeRef ||
        record.changeDigest !== objectiveChange.changeDigest ||
        record.priorObjectiveRevision !== objectiveChange.priorObjectiveRevision ||
        record.successorObjectiveRevision !== objectiveChange.successorObjectiveRevision ||
        record.affectedOwnerDigest !== objectiveChange.affectedOwnerDigest
      ) {
        findings.push(
          finding(
            'provenance_objective_change_incomplete',
            'owner acknowledgement must bind the exact common change scope and revisions',
            `$.provenance.objectiveChange.ownerAcknowledgements[${position}]`,
          ),
        );
      }
    });
    if (
      acknowledgementOwners.size !== objectiveChange.affectedOwnerRefs.length ||
      objectiveChange.affectedOwnerRefs.some(ref => !acknowledgementOwners.has(ref))
    ) {
      findings.push(
        finding(
          'provenance_objective_change_incomplete',
          'every affected owner requires exactly one current acknowledgement',
          '$.provenance.objectiveChange.ownerAcknowledgements',
        ),
      );
    }
    const currentConsumedRefs = new Set();
    function collectRefs(value, key = '') {
      if (Array.isArray(value)) {
        value.forEach(item => {
          if (
            typeof item === 'string' &&
            key.endsWith('Refs') &&
            key !== 'invalidatedEvidenceRefs'
          ) {
            currentConsumedRefs.add(item);
          } else {
            collectRefs(item, key);
          }
        });
        return;
      }
      if (!value || typeof value !== 'object') return;
      for (const [childKey, child] of Object.entries(value)) {
        if (
          typeof child === 'string' &&
          (childKey.endsWith('Ref') || childKey.endsWith('Refs')) &&
          childKey !== 'invalidatedEvidenceRefs'
        ) {
          currentConsumedRefs.add(child);
        } else {
          collectRefs(child, childKey);
        }
      }
    }
    collectRefs(packet);
    if (objectiveChange.invalidatedEvidenceRefs.some(ref => currentConsumedRefs.has(ref))) {
      findings.push(
        finding(
          'provenance_objective_change_incomplete',
          'evidence invalidated by an objective change cannot be reused by the current envelope',
          '$.provenance.objectiveChange.invalidatedEvidenceRefs',
        ),
      );
    }
    if (
      !['execution_request', 'session_resume'].includes(current.purpose) ||
      !objectiveChange.material ||
      objectiveChange.decision !== 'approve_successor' ||
      !changeEnvelope ||
      changeEnvelope.actor.kind !== 'human_requester' ||
      changeEnvelope.purpose !== 'objective_change' ||
      changeEnvelope.instruction.contentDigest !== objectiveChange.changeDigest ||
      changeEnvelope.objectiveRevision !== objectiveChange.successorObjectiveRevision ||
      !priorEnvelope ||
      priorEnvelope.objectiveRevision !== objectiveChange.priorObjectiveRevision ||
      objectiveChange.successorObjectiveRevision !== provenance.currentObjectiveRevision ||
      !hitl
    ) {
      findings.push(
        finding(
          'provenance_objective_change_incomplete',
          'objective change must select and authorize the exact current successor revision',
          '$.provenance.objectiveChange',
        ),
      );
    }
  }

  const recovery = provenance.recovery;
  if (current.purpose === 'rollback_request' && !recovery) {
    findings.push(
      finding(
        'provenance_recovery_missing',
        'rollback requires a safety checkpoint and append-only recovery selection',
        '$.provenance.recovery',
      ),
    );
  }
  if (recovery) {
    const recoveryScopeDigest = computedRecoveryScopeDigest(recovery);
    const recoveryDecisionEnvelope = envelopes.get(recovery.decisionEnvelopeRef);
    const priorRecoveryEnvelope = [...currentAncestors]
      .map(ref => envelopes.get(ref))
      .find(
        envelope =>
          envelope &&
          envelope.envelopeRef !== current.envelopeRef &&
          envelope.envelopeRef !== recoveryDecisionEnvelope?.envelopeRef &&
          envelope.recoveryEpoch === recovery.fromRecoveryEpoch &&
          envelope.sequence < (recoveryDecisionEnvelope?.sequence ?? current.sequence),
      );
    requireScopedRecord(
      'recovery_checkpoint',
      recovery.checkpoint,
      recovery.recoveryRef,
      recoveryScopeDigest,
      '$.provenance.recovery.checkpoint',
    );
    requireProvenanceBinding(
      'recovery_decision',
      recovery.ownerDecision.ref,
      recovery.ownerDecision.digest,
      '$.provenance.recovery.ownerDecision',
      {
        subjectRef: recovery.recoveryRef,
        subjectKind: 'human_requester',
        scopeRef: recovery.recoveryRef,
        scopeDigest: recoveryScopeDigest,
      },
    );
    if (
      !['rollback_request', 'session_resume'].includes(current.purpose) ||
      !recoveryDecisionEnvelope ||
      !currentAncestors.has(recovery.decisionEnvelopeRef) ||
      recoveryDecisionEnvelope.envelopeRef === current.envelopeRef ||
      recoveryDecisionEnvelope.purpose !== 'recovery_decision' ||
      recoveryDecisionEnvelope.actor.kind !== 'human_requester' ||
      recoveryDecisionEnvelope.disposition !== 'consumed' ||
      recoveryDecisionEnvelope.instruction.contentDigest !== recovery.ownerDecision.digest ||
      recoveryDecisionEnvelope.runRef !== provenance.currentRunRef ||
      recoveryDecisionEnvelope.objectiveRef !== provenance.currentObjectiveRef ||
      recoveryDecisionEnvelope.objectiveRevision !== provenance.currentObjectiveRevision ||
      recoveryDecisionEnvelope.sessionRef !== provenance.currentSessionRef ||
      recoveryDecisionEnvelope.sessionRevision !== provenance.currentSessionRevision ||
      recoveryDecisionEnvelope.recoveryEpoch !== provenance.currentRecoveryEpoch ||
      !priorRecoveryEnvelope ||
      recovery.ownerDecision.scopeRef !== recovery.recoveryRef ||
      recovery.ownerDecision.scopeDigest !== recoveryScopeDigest ||
      recovery.scopeDigest !== recoveryScopeDigest ||
      recovery.targetRef !== packet.target?.requestedTaskRootRef ||
      recovery.ownedPathsDigest !== computedOwnedPathsDigest(packet.target) ||
      (current.purpose === 'rollback_request' &&
        (packet.mode !== 'session_control' ||
          packet.sessionControl?.action !== 'recover' ||
          !packet.authority.effectRequested)) ||
      recovery.fromRecoveryEpoch === recovery.toRecoveryEpoch ||
      recovery.toRecoveryEpoch !== provenance.currentRecoveryEpoch ||
      recovery.historyRewrite ||
      recovery.ownerDecision.ref === recovery.checkpoint.ref
    ) {
      findings.push(
        finding(
          'provenance_recovery_invalid',
          'recovery must bind the current epoch, allowed purpose, and no history rewrite',
          '$.provenance.recovery',
        ),
      );
    }
  }

  const privacy = provenance.privacy;
  const managedFieldsMatch =
    Boolean(privacy.managedContentRef) === Boolean(privacy.managedContentDigest);
  const managedAvailable = privacy.managedContentStatus === 'classified_available';
  const managedStatusOnly = ['access_denied', 'unavailable'].includes(privacy.managedContentStatus);
  if (
    privacy.payloadPolicy !== 'content_free_refs_only' ||
    privacy.inlineContent !== false ||
    !managedFieldsMatch ||
    (privacy.classification === 'managed_content_ref' && !managedAvailable && !managedStatusOnly) ||
    (privacy.classification === 'managed_content_ref' &&
      managedAvailable &&
      !privacy.managedContentRef) ||
    (privacy.classification === 'managed_content_ref' &&
      managedStatusOnly &&
      privacy.managedContentRef) ||
    (privacy.classification !== 'managed_content_ref' && privacy.managedContentRef) ||
    (privacy.classification !== 'managed_content_ref' &&
      privacy.accessPolicy !== 'not_applicable') ||
    (privacy.classification !== 'managed_content_ref' &&
      privacy.managedContentStatus !== 'not_applicable') ||
    (privacy.managedContentStatus === 'not_applicable' && privacy.managedContentRef) ||
    (privacy.accessPolicy === 'not_applicable' && privacy.managedContentRef) ||
    (privacy.classification === 'managed_content_ref' &&
      privacy.accessPolicy !== 'explicit_owner_authorization_required')
  ) {
    findings.push(
      finding(
        'provenance_privacy_policy_invalid',
        'portable provenance must be content-free or use one exact classified managed-content ref',
        '$.provenance.privacy',
      ),
    );
  }
  if (privacy.managedContentRef) {
    requireProvenanceBinding(
      'managed_content',
      privacy.managedContentRef,
      privacy.managedContentDigest,
      '$.provenance.privacy',
    );
  }

  return findings;
}

function checkAdmission(packet) {
  const isV1 = packet?.kind === 'instruction-execution-admission/v1';
  const isV2 = packet?.kind === 'instruction-execution-admission/v2';
  if (!isV1 && !isV2) {
    return {
      kind: 'instruction-execution-admission-report/v1',
      status: 'report_only',
      authorityEffect: 'none',
      acceptedAsEvidence: false,
      provenanceStatus: 'not_supplied',
      structurallyValid: true,
      operationallyVerified: false,
      decision: 'legacy_unverified',
      findings: [
        finding(
          'legacy_non_opt_in',
          'input does not opt into instruction-execution-admission/v1 or /v2',
          '$.kind',
        ),
      ],
    };
  }

  const v2Limits = [];
  if (isV2) {
    const serializedBytes = Buffer.byteLength(JSON.stringify(packet), 'utf8');
    if (
      serializedBytes > MAX_V2_PACKET_BYTES ||
      !Array.isArray(packet.evidence) ||
      packet.evidence.length > MAX_V2_EVIDENCE_ITEMS ||
      typeof packet.packetId !== 'string' ||
      Buffer.byteLength(packet.packetId, 'utf8') > MAX_V2_PACKET_ID_BYTES
    ) {
      v2Limits.push(
        finding(
          'provenance_payload_limit_exceeded',
          `v2 packets are limited to ${MAX_V2_PACKET_BYTES} bytes, ${MAX_V2_EVIDENCE_ITEMS} evidence records, and ${MAX_V2_PACKET_ID_BYTES} packet-id bytes`,
          '$',
          'structural',
        ),
      );
    }
  }
  if (v2Limits.length) {
    return {
      kind: 'instruction-execution-admission-report/v2',
      status: 'report_only',
      authorityEffect: 'none',
      acceptedAsEvidence: false,
      provenanceStatus: 'invalid',
      structurallyValid: false,
      operationallyVerified: false,
      decision: 'not_admitted',
      findings: v2Limits,
    };
  }
  const privacy = walkSensitive(packet);
  let schema;
  if (isV1) {
    schema = validateSchema(packet);
  } else {
    const v1Core = JSON.parse(JSON.stringify(packet));
    v1Core.kind = 'instruction-execution-admission/v1';
    v1Core.schemaVersion = 1;
    delete v1Core.provenance;
    if (v1Core.integrity && typeof v1Core.integrity === 'object') {
      v1Core.integrity.packetDigest = computedDigest(v1Core);
    }
    schema = [...validateSchema(v1Core), ...validateSchema(packet, SCHEMA_V2, '$', SCHEMA_V2)];
  }
  if (schema.length || privacy.length) {
    return {
      kind: isV2
        ? 'instruction-execution-admission-report/v2'
        : 'instruction-execution-admission-report/v1',
      status: 'report_only',
      authorityEffect: 'none',
      acceptedAsEvidence: false,
      provenanceStatus: isV2 ? 'invalid' : 'unverified_legacy',
      structurallyValid: false,
      operationallyVerified: false,
      decision: 'not_admitted',
      findings: [...schema, ...privacy].sort(compareFindings),
    };
  }

  const provenanceFindings = isV2 ? validateProvenance(packet) : [];
  const semantics = [...semanticFindings(packet), ...provenanceFindings].sort(compareFindings);
  const structuralSemanticIds = new Set([
    'catalog_digest_mismatch',
    'catalog_ref_mismatch',
    'instruction_packet_digest_mismatch',
    'sensitive_payload',
  ]);
  const structuralSemantic = semantics.filter(item => structuralSemanticIds.has(item.id));
  let decision = 'report_only_candidate';
  if (semantics.length) {
    const unsafe = semantics.some(item => UNSAFE_FINDINGS.has(item.id));
    decision =
      packet.evaluationStage === 'pre_execution' && !unsafe ? 'require_context' : 'not_admitted';
  }

  return {
    kind: isV2
      ? 'instruction-execution-admission-report/v2'
      : 'instruction-execution-admission-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsEvidence: false,
    provenanceStatus: isV2
      ? provenanceFindings.length
        ? 'invalid_or_incomplete'
        : 'correlated_supplied_chain'
      : 'unverified_legacy',
    packetId: packet.packetId,
    packetDigest: computedDigest(packet),
    structurallyValid: structuralSemantic.length === 0,
    operationallyVerified: semantics.length === 0,
    decision,
    findings: semantics,
  };
}

function compareFindings(left, right) {
  return (
    left.id.localeCompare(right.id) ||
    left.pointer.localeCompare(right.pointer) ||
    left.reason.localeCompare(right.reason)
  );
}

function usage(message) {
  if (message) process.stderr.write(`${message}\n`);
  process.stderr.write(
    'Usage: node check_instruction_execution_admission.cjs --input <packet> [--json|--pretty] [--expect <decision>]\n',
  );
  process.exitCode = 2;
}

function parseArgs(argv) {
  const args = { format: 'pretty', input: null, expect: null };
  const seen = new Set();
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === '--input' || token === '--expect') {
      if (seen.has(token)) return { error: `duplicate option: ${token}` };
      seen.add(token);
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) {
        return { error: `missing value for ${token}` };
      }
      index += 1;
      if (token === '--input') args.input = value;
      else args.expect = value;
    } else if (token === '--json' || token === '--pretty') {
      if (seen.has('format')) {
        return { error: `duplicate or conflicting format option: ${token}` };
      }
      seen.add('format');
      args.format = token === '--json' ? 'json' : 'pretty';
    } else return { error: `unknown argument: ${token}` };
  }
  if (!args.input) return { error: '--input is required' };
  if (args.expect && !DECISIONS.has(args.expect)) {
    return { error: `unsupported expected decision: ${args.expect}` };
  }
  return args;
}

function main(argv) {
  const args = parseArgs(argv);
  if (args.error) return usage(args.error);

  let packet;
  try {
    packet = JSON.parse(fs.readFileSync(path.resolve(args.input), 'utf8'));
  } catch (error) {
    return usage(`cannot read or parse input: ${error.message}`);
  }

  const report = checkAdmission(packet);
  process.stdout.write(`${JSON.stringify(report, null, args.format === 'pretty' ? 2 : 0)}\n`);
  const structuralFailure =
    !report.structurallyValid ||
    report.findings.some(item =>
      [
        'catalog_digest_mismatch',
        'catalog_ref_mismatch',
        'instruction_packet_digest_mismatch',
      ].includes(item.id),
    );
  if (structuralFailure || (args.expect && args.expect !== report.decision)) process.exitCode = 1;
}

module.exports = {
  CATALOG_REF,
  checkAdmission,
  computedAuthorityScopeDigest,
  computedDigest,
  computedHandoffScopeDigest,
  computedOwnedPathsDigest,
  computedRecoveryScopeDigest,
  computedTargetDigest,
  currentCatalogDigest,
  validateSchema,
};

if (require.main === module) main(process.argv.slice(2));
