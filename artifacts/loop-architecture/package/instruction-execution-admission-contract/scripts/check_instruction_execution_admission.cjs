#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const LOOP_ROOT = path.resolve(PACKAGE_ROOT, '../..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE_ROOT, 'schemas/instruction-execution-admission.schema.json'),
    'utf8',
  ),
);
const CATALOG_PATH = path.join(LOOP_ROOT, 'package/ai-execution-mode-operation-catalog.json');
const CATALOG_REF = 'artifacts/loop-architecture/package/ai-execution-mode-operation-catalog.json';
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
  'instruction_admission_version_mismatch',
  'investigation_capability_forbidden',
  'investigation_context_forbidden',
  'investigation_effect_forbidden',
  'investigation_writer_authority_forbidden',
  'mode_target_forbidden',
  'orchestration_resource_binding_mismatch',
  'orchestration_resource_orphan',
  'orchestration_resource_preflight_state_invalid',
  'orchestration_capability_probe_failed',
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
  'task_instruction_digest_mismatch',
  'runtime_convergence_not_converged',
  'task_dispatch_ref_collision',
  'transition_disallowed',
  'transition_state_invalid',
  'context_adoption_layer_order_invalid',
  'context_adoption_receipt_identity_duplicate',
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

function currentCatalogDigest() {
  return sha256(fs.readFileSync(CATALOG_PATH));
}

function finding(id, reason, pointer = '$', category = 'operational') {
  return { severity: 'issue', category, id, pointer, reason };
}

function resolveRef(ref) {
  if (!ref.startsWith('#/$defs/')) throw new Error(`unsupported schema ref: ${ref}`);
  const key = ref.slice('#/$defs/'.length);
  if (!SCHEMA.$defs[key]) throw new Error(`unknown schema ref: ${ref}`);
  return SCHEMA.$defs[key];
}

function sameJson(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function validateSchema(value, schema = SCHEMA, pointer = '$') {
  if (schema.$ref) return validateSchema(value, resolveRef(schema.$ref), pointer);
  if (schema.anyOf) {
    if (schema.anyOf.some(candidate => validateSchema(value, candidate, pointer).length === 0)) {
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
    if (schema.uniqueItems) {
      const keys = value.map(item => JSON.stringify(canonicalize(item)));
      if (new Set(keys).size !== keys.length) {
        findings.push(finding('schema', 'array items must be unique', pointer, 'structural'));
      }
    }
    if (schema.items) {
      value.forEach((item, index) => {
        findings.push(...validateSchema(item, schema.items, `${pointer}[${index}]`));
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
        findings.push(...validateSchema(value[key], childSchema, `${pointer}.${key}`));
      }
    }
  }
  return findings;
}

function walkSensitive(value, pointer = '$', findings = []) {
  if (typeof value === 'string') {
    const absolutePath =
      /^(?:\/|[A-Za-z]:[\\/]|\\\\)/.test(value) ||
      /(?:^|[^A-Za-z0-9+.-])[A-Za-z]:[\\/]/.test(value) ||
      (!value.includes('://') && /^[A-Za-z][A-Za-z0-9+.-]*:\/(?!\/)/.test(value));
    const providerId =
      /(?:^|[^a-z0-9])(?:run|task|dispatch|ctx|term|wtr|msg|sess|session)[_:-](?:[a-f0-9]{12,}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})(?=$|[^a-z0-9])/i.test(
        value,
      );
    const secretText =
      /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/.test(value) ||
      /[A-Za-z][A-Za-z0-9+.-]*:\/\/[^\s/:@]+:[^\s/@]+@/.test(value) ||
      /(?:^|[^A-Za-z0-9])ghp_[A-Za-z0-9]{20,}(?=$|[^A-Za-z0-9])/i.test(value) ||
      /(?:^|[^A-Za-z0-9_-])sk-proj-[A-Za-z0-9_-]{20,}(?=$|[^A-Za-z0-9_-])/i.test(value) ||
      /(?:^|[^A-Za-z0-9])terminal:[0-9]{4,}(?=$|[^A-Za-z0-9])/i.test(value) ||
      /(?:^|[\s,{;])(?:password|token|api[-_ ]?key|secret|authorization|cookie)\s*[:=]\s*[^\s,;}]+/i.test(
        value,
      );
    if (absolutePath || providerId || secretText) {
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

function validateV2LifecycleComposition(packet, index, findings) {
  if (packet.kind !== 'instruction-execution-admission/v2') {
    const hasV2AssignmentFields = packet.assignments.some(assignment =>
      [
        'inputTransportReceiptRef',
        'workerTaskAcknowledgementRef',
        'acknowledgedInstructionDigest',
      ].some(field => Object.prototype.hasOwnProperty.call(assignment, field)),
    );
    if (packet.capabilityProbe || packet.runtimeConvergence || hasV2AssignmentFields) {
      findings.push(
        finding(
          'instruction_admission_version_mismatch',
          'v2 lifecycle composition fields require instruction-execution-admission/v2',
          '$.kind',
        ),
      );
    }
    return;
  }

  if (packet.schemaVersion !== 2) {
    findings.push(
      finding(
        'instruction_admission_version_mismatch',
        'instruction-execution-admission/v2 requires schemaVersion 2',
        '$.schemaVersion',
      ),
    );
  }

  packet.assignments.forEach((assignment, position) => {
    const pointer = `$.assignments[${position}]`;
    if (!assignment.inputTransportReceiptRef) {
      findings.push(
        finding(
          'input_transport_receipt_missing',
          'v2 assignment requires a transport receipt distinct from Task acknowledgement',
          `${pointer}.inputTransportReceiptRef`,
        ),
      );
    } else {
      requireEvidence(
        index,
        assignment.inputTransportReceiptRef,
        null,
        ['runtime_observation', 'provider_readback'],
        'input_transport',
        findings,
        `${pointer}.inputTransportReceiptRef`,
      );
    }
    if (!assignment.workerTaskAcknowledgementRef) {
      findings.push(
        finding(
          'worker_task_acknowledgement_missing',
          'v2 assignment requires worker-side Task acknowledgement',
          `${pointer}.workerTaskAcknowledgementRef`,
        ),
      );
    } else {
      requireEvidence(
        index,
        assignment.workerTaskAcknowledgementRef,
        null,
        ['runtime_observation', 'provider_readback'],
        'task_acknowledgement',
        findings,
        `${pointer}.workerTaskAcknowledgementRef`,
      );
    }
    if (!assignment.acknowledgedInstructionDigest) {
      findings.push(
        finding(
          'acknowledged_instruction_digest_missing',
          'v2 assignment requires the instruction digest acknowledged by the worker',
          `${pointer}.acknowledgedInstructionDigest`,
        ),
      );
    } else if (assignment.acknowledgedInstructionDigest !== packet.instruction.contentDigest) {
      findings.push(
        finding(
          'task_instruction_digest_mismatch',
          'worker acknowledged an instruction digest different from the admitted instruction',
          `${pointer}.acknowledgedInstructionDigest`,
        ),
      );
    }
  });

  if (packet.mode !== 'orchestration') {
    if (packet.capabilityProbe || packet.runtimeConvergence) {
      findings.push(
        finding(
          'orchestration_lifecycle_context_forbidden',
          'capability probe and runtime convergence composition are orchestration-only in v2',
          '$.mode',
        ),
      );
    }
    return;
  }

  if (!packet.capabilityProbe) {
    findings.push(
      finding(
        'orchestration_capability_probe_missing',
        'v2 orchestration requires an exact adapter capability probe',
        '$.capabilityProbe',
      ),
    );
  } else {
    requireEvidence(
      index,
      packet.capabilityProbe.ref,
      packet.capabilityProbe.digest,
      ['runtime_observation', 'provider_readback', 'validator'],
      'capability_probe',
      findings,
      '$.capabilityProbe',
    );
    const stages = [
      'placement',
      'taskAcknowledgement',
      'outputDelivery',
      'workerDone',
      'dispatchClosure',
      'resourceDisposition',
    ];
    const failed = stages.filter(stage => packet.capabilityProbe[stage] === 'failed');
    const incomplete = stages.filter(
      stage => !['verified', 'failed'].includes(packet.capabilityProbe[stage]),
    );
    if (failed.length) {
      findings.push(
        finding(
          'orchestration_capability_probe_failed',
          `orchestration capability probe failed: ${failed.join(', ')}`,
          '$.capabilityProbe',
        ),
      );
    }
    if (incomplete.length) {
      findings.push(
        finding(
          'orchestration_capability_probe_incomplete',
          `orchestration capability probe is incomplete: ${incomplete.join(', ')}`,
          '$.capabilityProbe',
        ),
      );
    }
  }

  if (packet.evaluationStage === 'pre_execution') {
    if (packet.runtimeConvergence) {
      findings.push(
        finding(
          'post_execution_convergence_used_as_preflight',
          'current-execution runtime convergence must not be represented as a preflight result',
          '$.runtimeConvergence',
        ),
      );
    }
    return;
  }

  if (!packet.runtimeConvergence) {
    findings.push(
      finding(
        'runtime_convergence_missing',
        'post-execution orchestration requires a runtime convergence report',
        '$.runtimeConvergence',
      ),
    );
    return;
  }
  requireEvidence(
    index,
    packet.runtimeConvergence.ref,
    packet.runtimeConvergence.digest,
    ['validator', 'runtime_observation'],
    'runtime_convergence',
    findings,
    '$.runtimeConvergence',
  );
  if (packet.runtimeConvergence.decision !== 'converged') {
    findings.push(
      finding(
        'runtime_convergence_not_converged',
        'post-execution orchestration cannot converge while runtime lifecycle is unresolved',
        '$.runtimeConvergence.decision',
      ),
    );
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
  if (
    (packet.kind === 'instruction-execution-admission/v1' && packet.schemaVersion !== 1) ||
    (packet.kind === 'instruction-execution-admission/v2' && packet.schemaVersion !== 2)
  ) {
    findings.push(
      finding(
        'instruction_admission_version_mismatch',
        'instruction admission kind and schemaVersion must identify the same version',
        '$.schemaVersion',
      ),
    );
  }
  validateV2LifecycleComposition(packet, index, findings);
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

function checkAdmission(packet) {
  if (
    !packet ||
    !['instruction-execution-admission/v1', 'instruction-execution-admission/v2'].includes(
      packet.kind,
    )
  ) {
    return {
      kind: 'instruction-execution-admission-report/v1',
      status: 'report_only',
      authorityEffect: 'none',
      acceptedAsEvidence: false,
      structurallyValid: true,
      operationallyVerified: false,
      decision: 'legacy_unverified',
      findings: [
        finding(
          'legacy_non_opt_in',
          'input does not opt into instruction-execution-admission/v1 or v2',
          '$.kind',
        ),
      ],
    };
  }

  const privacy = walkSensitive(packet);
  const schema = validateSchema(packet);
  if (schema.length || privacy.length) {
    return {
      kind:
        packet.kind === 'instruction-execution-admission/v2'
          ? 'instruction-execution-admission-report/v2'
          : 'instruction-execution-admission-report/v1',
      status: 'report_only',
      authorityEffect: 'none',
      acceptedAsEvidence: false,
      structurallyValid: false,
      operationallyVerified: false,
      decision: 'not_admitted',
      findings: [...schema, ...privacy].sort(compareFindings),
    };
  }

  const semantics = semanticFindings(packet).sort(compareFindings);
  const structuralSemanticIds = new Set([
    'catalog_digest_mismatch',
    'catalog_ref_mismatch',
    'instruction_admission_version_mismatch',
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
    kind:
      packet.kind === 'instruction-execution-admission/v2'
        ? 'instruction-execution-admission-report/v2'
        : 'instruction-execution-admission-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsEvidence: false,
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
  computedDigest,
  currentCatalogDigest,
  validateSchema,
};

if (require.main === module) main(process.argv.slice(2));
