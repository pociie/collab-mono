#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const { checkRecordV2, reportForV2 } = require('./check_workflow_pattern_execution_record_v2.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE, 'schemas/workflow-pattern-execution-record.schema.json'),
    'utf8',
  ),
);
const VOCABULARY = JSON.parse(
  fs.readFileSync(
    path.join(
      REPOSITORY_ROOT,
      'artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-pattern-selection-vocabulary.json',
    ),
    'utf8',
  ),
);
const CANONICAL_PATTERNS = Object.freeze([
  'pipeline',
  'fan_out_fan_in',
  'expert_pool',
  'generator_validator',
  'supervisor',
  'hierarchical_delegation',
]);
const DELIVERY_ADAPTERS = Object.freeze({
  pipeline: 'delivery.pipeline.v1',
  fan_out_fan_in: 'delivery.fan-out-fan-in.v1',
  expert_pool: 'delivery.expert-pool.v1',
  generator_validator: 'delivery.generator-validator.v1',
  supervisor: 'delivery.supervisor.v1',
  hierarchical_delegation: 'delivery.hierarchical-delegation.v1',
});
const NON_OUTPUT_TERMINAL_DISPOSITIONS = new Set([
  'rejected',
  'deferred',
  'blocked',
  'failed',
  'unresolved',
  'undispatched',
]);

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

function computedDigest(record) {
  const copy = JSON.parse(JSON.stringify(record));
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.digest;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonicalize(copy)))
    .digest('hex')}`;
}

function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}

function schemaFindings(record) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(SCHEMA);
  if (validate(record)) return [];
  return (validate.errors || []).map(error =>
    issue(
      'schema',
      error.message || 'schema validation failed',
      error.instancePath ? `$${error.instancePath.replaceAll('/', '.')}` : '$',
    ),
  );
}

function duplicateValues(values) {
  const seen = new Set();
  const duplicates = new Set();
  for (const value of values.filter(Boolean)) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return [...duplicates];
}

function addDuplicates(findings, values, id, pointer, label) {
  const duplicates = duplicateValues(values);
  if (duplicates.length) {
    findings.push(issue(id, `${label} must be unique: ${duplicates.join(', ')}`, pointer));
  }
}

function sameValues(left, right) {
  return JSON.stringify([...(left || [])].sort()) === JSON.stringify([...(right || [])].sort());
}

function isUnsafeLocalReference(ref) {
  if (typeof ref !== 'string') return true;
  return (
    ref.startsWith('/') ||
    /^~(?:[\\/]|[^\\/]+[\\/])/.test(ref) ||
    /^[a-z]:[\\/]/i.test(ref) ||
    /^(?:\\\\|\/\/)/.test(ref) ||
    /^file:/i.test(ref) ||
    /^local:/i.test(ref)
  );
}

function isSanitizedReference(ref) {
  return (
    typeof ref === 'string' && ref.length > 0 && !/\s/.test(ref) && !isUnsafeLocalReference(ref)
  );
}

function waveFindings(record) {
  const findings = [];
  const waves = Array.isArray(record.waves) ? record.waves : [];
  const budgets = record.input?.budgets || {};
  if (waves.length > Number(budgets.maxWaves)) {
    findings.push(
      issue(
        'wave_budget_exceeded',
        'declared execution waves exceed the effective execution envelope',
        '$.waves',
      ),
    );
  }
  addDuplicates(
    findings,
    waves.map(wave => wave?.waveRef),
    'duplicate_wave',
    '$.waves',
    'wave refs',
  );
  addDuplicates(
    findings,
    waves.map(wave => wave?.ordinal),
    'duplicate_wave_ordinal',
    '$.waves',
    'wave ordinals',
  );
  for (const [index, wave] of waves.entries()) {
    if (
      !Number.isInteger(wave?.concurrencyCap) ||
      wave.concurrencyCap < 1 ||
      wave.concurrencyCap > Number(budgets.maxConcurrentWorkers) ||
      (wave.assignmentRefs || []).length > wave.concurrencyCap
    ) {
      findings.push(
        issue(
          'wave_concurrency_unbounded',
          'each wave requires a finite cap within the envelope and sufficient for its assignments',
          `$.waves.${index}.concurrencyCap`,
        ),
      );
    }
  }
  return findings;
}

function catalogFindings() {
  const findings = [];
  const observed = (VOCABULARY.patterns || []).map(pattern => pattern.id).sort();
  const expected = [...CANONICAL_PATTERNS].sort();
  if (JSON.stringify(observed) !== JSON.stringify(expected)) {
    findings.push(
      issue(
        'canonical_pattern_catalog_mismatch',
        `canonical vocabulary must contain exactly: ${expected.join(', ')}`,
        '$.pattern.patternId',
      ),
    );
  }
  return findings;
}

function promptFindings(record) {
  const findings = [];
  const promptQuality = record.input?.promptQuality || {};
  const contracts = Array.isArray(promptQuality.contracts) ? promptQuality.contracts : [];
  if (
    promptQuality.contractPackageRef !==
    'artifacts/agent-loop/execution-preparation/prompt-assistance/README.md'
  ) {
    findings.push(
      issue(
        'prompt_contract_package_ref_mismatch',
        'prompt engineering contract must be bound by the stable package reference',
        '$.input.promptQuality.contractPackageRef',
      ),
    );
  }
  if (promptQuality.knowledgeRef !== 'knowledge:ai:prompt-design-quality-engineering') {
    findings.push(
      issue(
        'prompt_quality_knowledge_ref_mismatch',
        'prompt quality knowledge must use its stable knowledge id',
        '$.input.promptQuality.knowledgeRef',
      ),
    );
  }
  addDuplicates(
    findings,
    contracts.map(binding => `${binding?.consumerRef}|${binding?.stageRef}`),
    'duplicate_prompt_consumer_stage',
    '$.input.promptQuality.contracts',
    'material model consumer/stage bindings',
  );
  for (const [index, binding] of contracts.entries()) {
    for (const field of ['contractRef', 'knowledgeProjectionRef']) {
      if (isUnsafeLocalReference(binding?.[field])) {
        findings.push(
          issue(
            'unsafe_prompt_reference',
            'prompt contract bindings require portable repository or knowledge refs, not absolute, home, local, UNC, drive, or file URI references',
            `$.input.promptQuality.contracts.${index}.${field}`,
          ),
        );
      }
    }
    if (!(binding?.methodIds || []).includes('direct_zero_shot')) {
      findings.push(
        issue(
          'direct_zero_shot_baseline_missing',
          'every model-backed consumer/stage must retain direct_zero_shot as its baseline',
          `$.input.promptQuality.contracts.${index}.methodIds`,
        ),
      );
    }
    const budget = binding?.budget || {};
    for (const field of ['maxSamples', 'maxBranches', 'maxDepth', 'maxRevisions', 'maxToolCalls']) {
      if (!Number.isInteger(budget[field]) || budget[field] < 0) {
        findings.push(
          issue(
            'unbounded_prompt_method',
            `${field} must be a finite non-negative integer`,
            `$.input.promptQuality.contracts.${index}.budget.${field}`,
          ),
        );
      }
    }
  }
  return findings;
}

function researchProvenanceFindings(record) {
  const findings = [];
  const provenance = record.input?.researchProvenance;
  if (!provenance) return findings;
  if (provenance.workflowCandidateRef !== record.input?.candidateRef) {
    findings.push(
      issue(
        'research_candidate_ref_mismatch',
        'research provenance must bind the exact workflow input candidate ref',
        '$.input.researchProvenance.workflowCandidateRef',
      ),
    );
  }
  if (provenance.workflowCandidateDigest !== record.input?.candidateDigest) {
    findings.push(
      issue(
        'research_candidate_digest_mismatch',
        'research provenance must bind the exact workflow input candidate digest',
        '$.input.researchProvenance.workflowCandidateDigest',
      ),
    );
  }
  if (record.input?.intakeKind !== 'accepted_pre_route_candidate') {
    findings.push(
      issue(
        'research_provenance_wrong_intake_kind',
        'research provenance is compatible only with an accepted pre-route candidate',
        '$.input.intakeKind',
      ),
    );
  }
  return findings;
}

function fanOutFindings(pattern) {
  const findings = [];
  const lanes = Array.isArray(pattern.lanes) ? pattern.lanes : [];
  const aggregation = pattern.aggregation || {};
  if (!pattern.sharedInputRef || !pattern.sharedInputDigest) {
    findings.push(
      issue(
        'fan_out_shared_input_missing',
        'fan-out/fan-in requires one immutable shared input ref and digest',
        '$.pattern',
      ),
    );
  }
  if (lanes.length < 2) {
    findings.push(
      issue(
        'fan_out_lane_count_insufficient',
        'fan-out/fan-in requires at least two bounded lanes',
        '$.pattern.lanes',
      ),
    );
  }
  if (!Number.isInteger(pattern.concurrencyCap) || pattern.concurrencyCap < 1) {
    findings.push(
      issue(
        'fan_out_concurrency_unbounded',
        'fan-out/fan-in requires a positive finite concurrency cap',
        '$.pattern.concurrencyCap',
      ),
    );
  } else if (pattern.concurrencyCap > lanes.length) {
    findings.push(
      issue(
        'fan_out_concurrency_exceeds_lane_count',
        'concurrency cap cannot exceed the declared lane count',
        '$.pattern.concurrencyCap',
      ),
    );
  }
  for (const [index, lane] of lanes.entries()) {
    if (
      lane?.inputRef !== pattern.sharedInputRef ||
      lane?.inputDigest !== pattern.sharedInputDigest
    ) {
      findings.push(
        issue(
          'fan_out_lane_input_mismatch',
          'every lane must bind the exact immutable shared input',
          `$.pattern.lanes.${index}`,
        ),
      );
    }
    for (const field of ['readClaims', 'writeClaims', 'resourceClaims']) {
      if (!Array.isArray(lane?.[field]) || lane[field].length === 0) {
        findings.push(
          issue(
            'fan_out_lane_claim_missing',
            `every lane requires explicit ${field}`,
            `$.pattern.lanes.${index}.${field}`,
          ),
        );
      }
    }
  }
  addDuplicates(
    findings,
    lanes.map(lane => lane?.laneRef),
    'aliased_lane',
    '$.pattern.lanes',
    'lane refs',
  );
  addDuplicates(
    findings,
    lanes.map(lane => lane?.ownerRef),
    'aliased_lane_owner',
    '$.pattern.lanes',
    'lane owner refs',
  );
  addDuplicates(
    findings,
    lanes.map(lane => lane?.workerRef),
    'aliased_worker',
    '$.pattern.lanes',
    'lane worker refs',
  );
  addDuplicates(
    findings,
    lanes.map(lane => lane?.dispatchEvidence?.taskRef),
    'aliased_task',
    '$.pattern.lanes',
    'lane Task refs',
  );
  addDuplicates(
    findings,
    lanes.map(lane => lane?.dispatchEvidence?.dispatchRef),
    'aliased_dispatch',
    '$.pattern.lanes',
    'lane Dispatch refs',
  );
  addDuplicates(
    findings,
    lanes.map(lane => lane?.dispatchEvidence?.terminalRef),
    'aliased_terminal',
    '$.pattern.lanes',
    'lane terminal refs',
  );
  addDuplicates(
    findings,
    lanes.map(lane => lane?.outputRef),
    'aliased_output',
    '$.pattern.lanes',
    'lane output refs',
  );
  addDuplicates(
    findings,
    lanes.flatMap(lane => lane?.writeClaims || []),
    'overlapping_lane_write_claim',
    '$.pattern.lanes',
    'lane write claims',
  );
  addDuplicates(
    findings,
    lanes.flatMap(lane => lane?.resourceClaims || []),
    'overlapping_lane_resource_claim',
    '$.pattern.lanes',
    'lane resource claims',
  );

  const classifications = Array.isArray(aggregation.classifications)
    ? aggregation.classifications
    : [];
  const laneRefs = lanes
    .map(lane => lane?.laneRef)
    .filter(Boolean)
    .sort();
  const classifiedRefs = classifications
    .map(classification => classification?.subjectRef)
    .filter(Boolean)
    .sort();
  if (
    aggregation.predeclared !== true ||
    JSON.stringify(laneRefs) !== JSON.stringify(classifiedRefs)
  ) {
    findings.push(
      issue(
        'fan_in_classification_incomplete',
        'fan-in must be predeclared and classify every lane exactly once',
        '$.pattern.aggregation.classifications',
      ),
    );
  }
  if (
    !aggregation.dissentRetentionRef ||
    !Array.isArray(aggregation.dissentRefs) ||
    aggregation.dissentRefs.length === 0
  ) {
    findings.push(
      issue(
        'fan_in_dissent_missing',
        'fan-in requires explicit dissent retention and at least one dissent evidence ref',
        '$.pattern.aggregation',
      ),
    );
  }
  const classifiedDissent = classifications.flatMap(
    classification => classification?.dissentRefs || [],
  );
  const retainedDissent = new Set(aggregation.dissentRefs || []);
  if (classifiedDissent.some(ref => !retainedDissent.has(ref))) {
    findings.push(
      issue(
        'fan_in_dissent_not_retained',
        'every lane dissent ref must be retained by the fan-in artifact',
        '$.pattern.aggregation.dissentRefs',
      ),
    );
  }
  return findings;
}

function pipelineFindings(pattern) {
  const findings = [];
  const stages = Array.isArray(pattern.stages) ? pattern.stages : [];
  addDuplicates(
    findings,
    stages.map(stage => stage?.stageRef),
    'duplicate_pipeline_stage',
    '$.pattern.stages',
    'pipeline stage refs',
  );
  addDuplicates(
    findings,
    stages.map(stage => stage?.outputRef),
    'aliased_output',
    '$.pattern.stages',
    'pipeline stage outputs',
  );
  for (let index = 1; index < stages.length; index += 1) {
    const previous = stages[index - 1];
    const current = stages[index];
    if (
      !(current?.dependsOn || []).includes(previous?.stageRef) ||
      !(current?.inputRefs || []).includes(previous?.outputRef)
    ) {
      findings.push(
        issue(
          'pipeline_edge_missing',
          'each pipeline stage after the first must depend on and consume the previous output',
          `$.pattern.stages.${index}`,
        ),
      );
    }
  }
  const finalStageOutputRef = stages.at(-1)?.outputRef;
  if (finalStageOutputRef && pattern.terminalOutputRef !== finalStageOutputRef) {
    findings.push(
      issue(
        'pipeline_terminal_output_mismatch',
        'pipeline terminalOutputRef must equal the final ordered stage output used by validation and delivery',
        '$.pattern.terminalOutputRef',
      ),
    );
  }
  return findings;
}

function expertPoolFindings(pattern) {
  const findings = [];
  const candidates = Array.isArray(pattern.candidates) ? pattern.candidates : [];
  addDuplicates(
    findings,
    candidates.map(candidate => candidate?.specialistRef),
    'aliased_specialist',
    '$.pattern.candidates',
    'specialist refs',
  );
  addDuplicates(
    findings,
    candidates.map(candidate => candidate?.capabilityRef),
    'fake_specialization',
    '$.pattern.candidates',
    'specialist capabilities',
  );
  const selected = candidates.filter(candidate => candidate?.disposition === 'selected');
  const rejected = candidates
    .filter(candidate => candidate?.disposition === 'rejected')
    .map(candidate => candidate.specialistRef)
    .sort();
  if (selected.length !== 1 || selected[0]?.specialistRef !== pattern.selectedSpecialistRef) {
    findings.push(
      issue(
        'expert_pool_selection_invalid',
        'expert pool must select exactly one declared specialist',
        '$.pattern.selectedSpecialistRef',
      ),
    );
  }
  if (
    JSON.stringify(rejected) !== JSON.stringify([...(pattern.rejectedCandidateRefs || [])].sort())
  ) {
    findings.push(
      issue(
        'expert_pool_rejected_routes_incomplete',
        'expert pool must retain every rejected candidate ref',
        '$.pattern.rejectedCandidateRefs',
      ),
    );
  }
  return findings;
}

function generatorValidatorFindings(pattern) {
  const findings = [];
  if (pattern.generatorRef && pattern.generatorRef === pattern.validatorRef) {
    findings.push(
      issue(
        'generator_validator_owner_alias',
        'generator and validator must be separate bindings',
        '$.pattern.validatorRef',
      ),
    );
  }
  if (
    !Number.isInteger(pattern.maxRevisions) ||
    pattern.maxRevisions < 1 ||
    pattern.maxRevisions > 3
  ) {
    findings.push(
      issue(
        'unbounded_generator_loop',
        'generator-validator requires a finite revision bound between one and three',
        '$.pattern.maxRevisions',
      ),
    );
  }
  if (!isSanitizedReference(pattern.unchangedFingerprintStopRouteRef)) {
    findings.push(
      issue(
        'generator_stop_route_missing',
        'generator-validator requires a sanitized declared route for an unchanged rejected fingerprint',
        '$.pattern.unchangedFingerprintStopRouteRef',
      ),
    );
  }
  if ((pattern.attempts || []).length > Number(pattern.maxRevisions) + 1) {
    findings.push(
      issue(
        'generator_revision_budget_exceeded',
        'attempt count exceeds the initial attempt plus the revision budget',
        '$.pattern.attempts',
      ),
    );
  }
  const rejectedIdentities = new Set();
  for (const [index, attempt] of (pattern.attempts || []).entries()) {
    if (attempt?.decision !== 'rejected') continue;
    const identity = `${attempt.candidateRef}|${attempt.candidateDigest}|${attempt.fingerprintRef}`;
    if (rejectedIdentities.has(identity)) {
      findings.push(
        issue(
          'repeated_rejected_generator_candidate',
          'an unchanged rejected candidate and fingerprint must take the declared stop route instead of creating an equivalent revision',
          `$.pattern.attempts.${index}`,
        ),
      );
    }
    rejectedIdentities.add(identity);
  }
  return findings;
}

function supervisorFindings(pattern) {
  const findings = [];
  const tasks = Array.isArray(pattern.tasks) ? pattern.tasks : [];
  if (
    !Number.isInteger(pattern.workerCap) ||
    pattern.workerCap < 1 ||
    !Number.isInteger(pattern.maxTasks) ||
    pattern.maxTasks < 1 ||
    !pattern.dynamicAssignmentRuleRef ||
    !pattern.interruptionPolicyRef
  ) {
    findings.push(
      issue(
        'unbounded_supervisor',
        'supervisor requires finite worker/Task caps plus assignment and interruption policies',
        '$.pattern',
      ),
    );
  }
  if (tasks.length > Number(pattern.maxTasks)) {
    findings.push(
      issue(
        'supervisor_task_budget_exceeded',
        'declared Task count exceeds maxTasks',
        '$.pattern.tasks',
      ),
    );
  }
  addDuplicates(
    findings,
    tasks.map(task => task?.taskRef),
    'aliased_task',
    '$.pattern.tasks',
    'supervisor Task refs',
  );
  addDuplicates(
    findings,
    tasks.map(task => task?.outputRef),
    'aliased_output',
    '$.pattern.tasks',
    'supervisor Task output refs',
  );
  return findings;
}

function hierarchyFindings(pattern) {
  const findings = [];
  const levels = Array.isArray(pattern.levels) ? pattern.levels : [];
  if (
    !Number.isInteger(pattern.maxDepth) ||
    pattern.maxDepth < 2 ||
    !Number.isInteger(pattern.maxChildrenPerParent) ||
    pattern.maxChildrenPerParent < 1 ||
    !pattern.escalationPolicyRef
  ) {
    findings.push(
      issue(
        'unbounded_hierarchy',
        'hierarchical delegation requires finite depth/branching and escalation policy',
        '$.pattern',
      ),
    );
  }
  const observedDepth = Math.max(0, ...levels.map(level => Number(level?.level) || 0));
  if (observedDepth > Number(pattern.maxDepth)) {
    findings.push(
      issue(
        'hierarchy_depth_exceeded',
        'declared ownership depth exceeds maxDepth',
        '$.pattern.levels',
      ),
    );
  }
  addDuplicates(
    findings,
    levels.map(level => level?.ownerRef),
    'hierarchy_owner_alias',
    '$.pattern.levels',
    'hierarchy owner refs',
  );
  addDuplicates(
    findings,
    levels.map(level => level?.localSynthesisRef),
    'hierarchy_local_synthesis_alias',
    '$.pattern.levels',
    'hierarchy local synthesis refs',
  );
  addDuplicates(
    findings,
    levels.flatMap(level => level?.subareaRefs || []),
    'hierarchy_subarea_overlap',
    '$.pattern.levels',
    'hierarchy subarea refs',
  );

  const roots = levels.filter(level => level?.parentOwnerRef === null);
  if (roots.length !== 1 || roots[0]?.ownerRef !== pattern.rootOwnerRef || roots[0]?.level !== 1) {
    findings.push(
      issue(
        'hierarchy_root_invalid',
        'hierarchy requires exactly one level-one root with no parent matching rootOwnerRef',
        '$.pattern.levels',
      ),
    );
  }

  const earlierOwners = new Map();
  const childCounts = new Map();
  for (const [index, level] of levels.entries()) {
    if (level?.parentOwnerRef !== null) {
      const parent = earlierOwners.get(level?.parentOwnerRef);
      if (!parent || level?.level !== parent.level + 1) {
        findings.push(
          issue(
            'hierarchy_parent_not_earlier',
            'every non-root hierarchy owner must reference an existing earlier parent at the immediately preceding depth',
            `$.pattern.levels.${index}.parentOwnerRef`,
          ),
        );
      } else {
        childCounts.set(level.parentOwnerRef, (childCounts.get(level.parentOwnerRef) || 0) + 1);
      }
    }
    earlierOwners.set(level?.ownerRef, level);
  }

  for (const [ownerRef, childCount] of childCounts.entries()) {
    if (childCount > Number(pattern.maxChildrenPerParent)) {
      findings.push(
        issue(
          'hierarchy_branching_exceeded',
          `hierarchy owner ${ownerRef} exceeds maxChildrenPerParent`,
          '$.pattern.levels',
        ),
      );
    }
  }

  for (const [index, level] of levels.entries()) {
    const expectedChildSynthesisRefs = levels
      .filter(candidate => candidate?.parentOwnerRef === level?.ownerRef)
      .map(candidate => candidate.localSynthesisRef);
    if (!sameValues(level?.childSynthesisRefs, expectedChildSynthesisRefs)) {
      findings.push(
        issue(
          'hierarchy_parent_synthesis_incomplete',
          'each hierarchy owner must enumerate exactly its immediate child synthesis refs before parent synthesis',
          `$.pattern.levels.${index}.childSynthesisRefs`,
        ),
      );
    }
  }
  if (roots.length === 1 && pattern.finalSynthesisRef !== roots[0]?.localSynthesisRef) {
    findings.push(
      issue(
        'hierarchy_final_synthesis_mismatch',
        'finalSynthesisRef must identify the root local synthesis',
        '$.pattern.finalSynthesisRef',
      ),
    );
  }
  return findings;
}

function patternOutputRef(pattern) {
  if (pattern?.patternId === 'pipeline') return pattern.terminalOutputRef;
  if (pattern?.patternId === 'fan_out_fan_in') return pattern.aggregation?.synthesisOutputRef;
  if (pattern?.patternId === 'expert_pool') return pattern.specialistOutputRef;
  if (pattern?.patternId === 'supervisor') return pattern.synthesisOutputRef;
  if (pattern?.patternId === 'hierarchical_delegation') return pattern.finalSynthesisRef;
  return undefined;
}

function declaredPatternOutputRefs(pattern) {
  let refs = [];
  if (pattern?.patternId === 'pipeline') {
    refs = (pattern.stages || []).map(stage => stage?.outputRef);
  } else if (pattern?.patternId === 'fan_out_fan_in') {
    refs = [
      ...(pattern.lanes || []).map(lane => lane?.outputRef),
      pattern.aggregation?.synthesisOutputRef,
    ];
  } else if (pattern?.patternId === 'expert_pool') {
    refs = [pattern.specialistOutputRef];
  } else if (pattern?.patternId === 'generator_validator') {
    refs = (pattern.attempts || []).map(attempt => attempt?.candidateRef);
  } else if (pattern?.patternId === 'supervisor') {
    refs = [...(pattern.tasks || []).map(task => task?.outputRef), pattern.synthesisOutputRef];
  } else if (pattern?.patternId === 'hierarchical_delegation') {
    refs = [
      ...(pattern.levels || []).map(level => level?.localSynthesisRef),
      pattern.finalSynthesisRef,
    ];
  }
  return [...new Set(refs.filter(Boolean))];
}

function terminallyClassifiedOutputRefs(record) {
  const pattern = record.pattern || {};
  const terminalClassificationRefs = new Set(
    record.completionEvidence?.terminalClassificationRefs || [],
  );
  const classifiedOutputs = new Set();
  const addWhenBound = (subjectRef, disposition, outputRef) => {
    if (
      subjectRef &&
      outputRef &&
      NON_OUTPUT_TERMINAL_DISPOSITIONS.has(disposition) &&
      terminalClassificationRefs.has(`classification:${subjectRef}:${disposition}`)
    ) {
      classifiedOutputs.add(outputRef);
    }
  };

  if (pattern.patternId === 'fan_out_fan_in') {
    const lanesByRef = new Map((pattern.lanes || []).map(lane => [lane?.laneRef, lane]));
    for (const classification of pattern.aggregation?.classifications || []) {
      const lane = lanesByRef.get(classification?.subjectRef);
      addWhenBound(classification?.subjectRef, classification?.disposition, lane?.outputRef);
    }
  } else if (pattern.patternId === 'generator_validator') {
    for (const attempt of pattern.attempts || []) {
      addWhenBound(attempt?.candidateRef, attempt?.decision, attempt?.candidateRef);
    }
  } else if (pattern.patternId === 'supervisor') {
    for (const task of pattern.tasks || []) {
      addWhenBound(task?.taskRef, task?.disposition, task?.outputRef);
    }
  }
  return classifiedOutputs;
}

function outputContractFindings(record) {
  const findings = [];
  const declaredOutputs = declaredPatternOutputRefs(record.pattern);
  const exactOutputs = record.input?.exactOutputRefs || [];
  const requiredOutputs = record.completionEvidence?.requiredOutputRefs || [];
  if (!sameValues(declaredOutputs, exactOutputs) || !sameValues(declaredOutputs, requiredOutputs)) {
    findings.push(
      issue(
        'declared_output_contract_mismatch',
        'every pattern-declared output must appear exactly in input.exactOutputRefs and completionEvidence.requiredOutputRefs',
        '$.completionEvidence.requiredOutputRefs',
      ),
    );
  }

  const presentOutputs = new Set(record.completionEvidence?.presentOutputRefs || []);
  const classifiedOutputs = terminallyClassifiedOutputRefs(record);
  const unaccountedOutputs = declaredOutputs.filter(
    ref => !presentOutputs.has(ref) && !classifiedOutputs.has(ref),
  );
  if (unaccountedOutputs.length) {
    findings.push(
      issue(
        'declared_output_unaccounted',
        `pattern-declared outputs require a present output or typed terminal classification: ${unaccountedOutputs.join(', ')}`,
        '$.completionEvidence',
      ),
    );
  }
  return findings;
}

function contributingOwnerRefs(pattern) {
  if (pattern?.patternId === 'pipeline') {
    return (pattern.stages || []).map(stage => stage?.ownerRef).filter(Boolean);
  }
  if (pattern?.patternId === 'fan_out_fan_in') {
    return [
      ...(pattern.lanes || []).map(lane => lane?.ownerRef),
      pattern.aggregation?.synthesisOwnerRef,
    ].filter(Boolean);
  }
  if (pattern?.patternId === 'expert_pool') {
    return [pattern.selectedSpecialistRef].filter(Boolean);
  }
  if (pattern?.patternId === 'generator_validator') {
    return [pattern.generatorRef].filter(Boolean);
  }
  if (pattern?.patternId === 'supervisor') {
    return [pattern.supervisorRef, pattern.aggregationOwnerRef].filter(Boolean);
  }
  if (pattern?.patternId === 'hierarchical_delegation') {
    return (pattern.levels || []).map(level => level?.ownerRef).filter(Boolean);
  }
  return [];
}

function declaredResourceExpectations(record) {
  const pattern = record.pattern || {};
  const declared = [];
  if (pattern.patternId === 'fan_out_fan_in') {
    for (const lane of pattern.lanes || []) {
      const ownerRef = lane?.ownerRef;
      declared.push(
        { resourceRef: lane?.dispatchEvidence?.taskRef, kind: 'task', ownerRef },
        { resourceRef: lane?.dispatchEvidence?.dispatchRef, kind: 'dispatch', ownerRef },
        { resourceRef: lane?.workerRef, kind: 'worker', ownerRef },
        { resourceRef: lane?.dispatchEvidence?.terminalRef, kind: 'terminal', ownerRef },
      );
      for (const resourceRef of [
        ...(lane?.readClaims || []),
        ...(lane?.writeClaims || []),
        ...(lane?.resourceClaims || []),
      ]) {
        declared.push({ resourceRef, kind: 'claim', ownerRef });
      }
    }
  }
  if (pattern.patternId === 'supervisor') {
    for (const task of pattern.tasks || []) {
      declared.push({
        resourceRef: task?.taskRef,
        kind: 'task',
        ownerRef: pattern.supervisorRef,
      });
    }
  }
  return declared.filter(item => item.resourceRef);
}

function validationAndSettlementFindings(record) {
  const findings = [];
  const pattern = record.pattern || {};
  const validation = record.validation || {};
  const delivery = record.deliveryHandoff || {};
  const contributors = [...new Set(contributingOwnerRefs(pattern))];
  const independentFrom = new Set(validation.independentFromRefs || []);

  if (contributors.includes(validation.validatorOwnerRef)) {
    findings.push(
      issue(
        'validator_owner_not_independent',
        'validator owner must be distinct from every synthesis and contributing owner',
        '$.validation.validatorOwnerRef',
      ),
    );
  }
  const missingIndependence = contributors.filter(ownerRef => !independentFrom.has(ownerRef));
  if (missingIndependence.length) {
    findings.push(
      issue(
        'validator_independence_coverage_incomplete',
        `independentFromRefs must cover every synthesis and contributing owner: ${missingIndependence.join(', ')}`,
        '$.validation.independentFromRefs',
      ),
    );
  }
  if (
    pattern.patternId === 'generator_validator' &&
    validation.validatorOwnerRef !== pattern.validatorRef
  ) {
    findings.push(
      issue(
        'generator_validator_binding_mismatch',
        'generator-validator validation must be owned by the declared validator binding',
        '$.validation.validatorOwnerRef',
      ),
    );
  }

  const expectedPatternOutput = patternOutputRef(pattern);
  const acceptedGeneratorAttempt =
    pattern.patternId === 'generator_validator'
      ? (pattern.attempts || []).find(
          attempt =>
            attempt?.decision === 'accepted' &&
            attempt?.candidateRef === validation.candidateRef &&
            attempt?.candidateDigest === validation.candidateDigest &&
            attempt?.validatorDecisionRef === validation.validatorDecisionRef,
        )
      : undefined;
  if (
    (expectedPatternOutput && validation.candidateRef !== expectedPatternOutput) ||
    (pattern.patternId === 'generator_validator' &&
      validation.decision === 'accepted' &&
      !acceptedGeneratorAttempt)
  ) {
    findings.push(
      issue(
        'validation_pattern_output_mismatch',
        'validation must bind the exact terminal, synthesis, specialist, or accepted generator output',
        '$.validation.candidateRef',
      ),
    );
  }

  const validatedOutputRefs = validation.outputRefs || [];
  const declaredOutputs = new Set(record.input?.exactOutputRefs || []);
  const requiredOutputs = new Set(record.completionEvidence?.requiredOutputRefs || []);
  const presentOutputs = new Set(record.completionEvidence?.presentOutputRefs || []);
  if (
    !validatedOutputRefs.includes(validation.candidateRef) ||
    validatedOutputRefs.some(
      ref => !declaredOutputs.has(ref) || !requiredOutputs.has(ref) || !presentOutputs.has(ref),
    )
  ) {
    findings.push(
      issue(
        'validation_output_identity_invalid',
        'validated output refs must include the candidate and be declared, required, and present exact outputs',
        '$.validation.outputRefs',
      ),
    );
  }

  if (
    delivery.validatedCandidateRef !== validation.candidateRef ||
    delivery.validatedCandidateDigest !== validation.candidateDigest ||
    !sameValues(delivery.validatedOutputRefs, validatedOutputRefs)
  ) {
    findings.push(
      issue(
        'delivery_validated_candidate_mismatch',
        'delivery must bind the exact validated candidate ref, digest, and output refs',
        '$.deliveryHandoff',
      ),
    );
  }

  const settlementByRef = new Map(
    (record.settlement?.resources || []).map(resource => [resource?.resourceRef, resource]),
  );
  const missingResources = [];
  const mismatchedResources = [];
  const mismatchedOwnerResources = [];
  for (const expected of declaredResourceExpectations(record)) {
    const observed = settlementByRef.get(expected.resourceRef);
    if (!observed) missingResources.push(expected.resourceRef);
    else if (observed.kind !== expected.kind) mismatchedResources.push(expected.resourceRef);
    else if (
      ['task', 'worker'].includes(expected.kind) &&
      observed.ownerRef !== expected.ownerRef
    ) {
      mismatchedOwnerResources.push(
        `${expected.resourceRef} (expected ${expected.ownerRef}, observed ${observed.ownerRef})`,
      );
    }
  }
  if (missingResources.length || mismatchedResources.length) {
    findings.push(
      issue(
        'settlement_inventory_incomplete',
        `settlement must cover every declared runtime and claim resource; missing=${missingResources.join(', ') || 'none'}; kindMismatch=${mismatchedResources.join(', ') || 'none'}`,
        '$.settlement.resources',
      ),
    );
  }
  if (mismatchedOwnerResources.length) {
    findings.push(
      issue(
        'settlement_owner_mismatch',
        `settled Task and worker resources must bind their declared activation owner: ${mismatchedOwnerResources.join(', ')}`,
        '$.settlement.resources',
      ),
    );
  }
  for (const [index, resource] of (record.settlement?.resources || []).entries()) {
    if (
      resource?.disposition === 'retained' &&
      !isSanitizedReference(resource?.retainedReasonRef)
    ) {
      findings.push(
        issue(
          'retained_reason_ref_missing_or_unsafe',
          'retained resources require a sanitized, portable retained-reason ref',
          `$.settlement.resources.${index}.retainedReasonRef`,
        ),
      );
    }
  }
  return findings;
}

function lifecycleFindings(record) {
  const findings = [];
  const lifecycle = record.lifecycle || {};
  const completion = record.completionEvidence || {};
  const validation = record.validation || {};
  const settlement = record.settlement || {};
  const workerDoneRefs = new Set(completion.workerDoneRefs || []);
  const acceptanceRefs = [validation.validatorDecisionRef, ...(validation.evidenceRefs || [])];
  const acceptedLifecycleRefs = lifecycle.accepted?.evidenceRefs || [];
  const allowedAcceptanceRefs = new Set(acceptanceRefs.filter(Boolean));
  const probe = record.input?.capabilityLifecycleProbe || {};
  const runtimeOperationRefs = new Set(
    [
      ...(completion.workerDoneRefs || []),
      ...(completion.presentOutputRefs || []),
      ...(completion.terminalClassificationRefs || []),
      ...(lifecycle.completed?.evidenceRefs || []),
      ...(record.waves || []).map(wave => wave?.completionReceiptRef),
      probe.placementReceiptRef,
      probe.taskAcknowledgementRef,
      probe.outputDeliveryReceiptRef,
      probe.workerDoneAcceptanceRef,
      probe.dispatchClosureRef,
      probe.terminalDispositionRef,
      probe.resourceDispositionRef,
      ...(record.pattern?.lanes || []).flatMap(lane => {
        const dispatch = lane?.dispatchEvidence || {};
        return [
          dispatch.outputDeliveryReceiptRef,
          dispatch.workerDoneRef,
          dispatch.workerDoneAcceptanceRef,
          dispatch.dispatchClosureRef,
          dispatch.terminalDispositionRef,
          ...(dispatch.resourceDispositionRefs || []),
        ];
      }),
      ...(settlement.resources || []).map(resource => resource?.receiptRef),
    ].filter(Boolean),
  );

  const monotonicViolations = [];
  if (
    lifecycle.activated?.state !== 'activated' &&
    [
      lifecycle.completed?.state === 'completed',
      lifecycle.accepted?.state === 'accepted',
      lifecycle.converged?.state === 'converged',
    ].some(Boolean)
  ) {
    monotonicViolations.push('activated');
  }
  if (
    lifecycle.completed?.state !== 'completed' &&
    [lifecycle.accepted?.state === 'accepted', lifecycle.converged?.state === 'converged'].some(
      Boolean,
    )
  ) {
    monotonicViolations.push('completed');
  }
  if (lifecycle.accepted?.state !== 'accepted' && lifecycle.converged?.state === 'converged') {
    monotonicViolations.push('accepted');
  }
  if (monotonicViolations.length) {
    findings.push(
      issue(
        'non_monotonic_lifecycle',
        `later positive lifecycle states cannot coexist with an earlier negative state: ${monotonicViolations.join(', ')}`,
        '$.lifecycle',
      ),
    );
  }

  if (acceptanceRefs.some(ref => workerDoneRefs.has(ref))) {
    findings.push(
      issue(
        'worker_done_as_acceptance',
        'worker_done evidence must not be reused as validator or acceptance evidence',
        '$.validation',
      ),
    );
  }
  const invalidLifecycleAcceptanceRefs = acceptedLifecycleRefs.filter(
    ref => !allowedAcceptanceRefs.has(ref) && !runtimeOperationRefs.has(ref),
  );
  const lifecycleRuntimeOperationRefs = acceptedLifecycleRefs.filter(ref =>
    runtimeOperationRefs.has(ref),
  );
  const validationRuntimeOperationRefs = acceptanceRefs.filter(ref =>
    runtimeOperationRefs.has(ref),
  );
  if (
    lifecycle.accepted?.state === 'accepted' &&
    (lifecycleRuntimeOperationRefs.length || validationRuntimeOperationRefs.length)
  ) {
    findings.push(
      issue(
        'runtime_completion_as_acceptance',
        'accepted lifecycle evidence must be a distinct validator decision or validation artifact allowed by the validation contract; activation and runtime-operation receipts are insufficient',
        '$.lifecycle.accepted.evidenceRefs',
      ),
    );
  }
  if (lifecycle.accepted?.state === 'accepted' && invalidLifecycleAcceptanceRefs.length) {
    findings.push(
      issue(
        'acceptance_evidence_not_allowed',
        `accepted lifecycle evidence must be allowed by the validation contract: ${invalidLifecycleAcceptanceRefs.join(', ')}`,
        '$.lifecycle.accepted.evidenceRefs',
      ),
    );
  }
  if (lifecycle.completed?.state === 'completed') {
    const present = new Set(completion.presentOutputRefs || []);
    const classified = terminallyClassifiedOutputRefs(record);
    const missing = (completion.requiredOutputRefs || []).filter(
      ref => !present.has(ref) && !classified.has(ref),
    );
    if (missing.length) {
      findings.push(
        issue(
          'completed_output_missing',
          `completed state is missing required outputs: ${missing.join(', ')}`,
          '$.lifecycle.completed',
        ),
      );
    }
  }
  if (
    lifecycle.accepted?.state === 'accepted' &&
    (lifecycle.completed?.state !== 'completed' || validation.decision !== 'accepted')
  ) {
    findings.push(
      issue(
        'acceptance_without_completion_or_validation',
        'accepted state requires completed outputs and an independent accepted validator decision',
        '$.lifecycle.accepted',
      ),
    );
  }
  if (lifecycle.converged?.state === 'converged') {
    const unsettled = (settlement.resources || []).filter(
      resource => !['settled', 'retained'].includes(resource?.disposition),
    );
    if (
      lifecycle.accepted?.state !== 'accepted' ||
      !['settled', 'retained'].includes(settlement.overall) ||
      unsettled.length ||
      !['ready', 'delivered'].includes(record.deliveryHandoff?.disposition)
    ) {
      findings.push(
        issue(
          'convergence_without_delivery_or_settlement',
          'converged state requires acceptance, compatible delivery handoff, and per-resource settlement',
          '$.lifecycle.converged',
        ),
      );
    }
  }
  return findings;
}

function semanticFindings(record) {
  const findings = [
    ...catalogFindings(),
    ...promptFindings(record),
    ...researchProvenanceFindings(record),
    ...waveFindings(record),
  ];
  const pattern = record.pattern || {};
  const patternId = pattern.patternId;
  if (!CANONICAL_PATTERNS.includes(patternId)) {
    findings.push(
      issue(
        'unknown_pattern',
        `pattern must use the closed canonical vocabulary: ${CANONICAL_PATTERNS.join(', ')}`,
        '$.pattern.patternId',
      ),
    );
  }

  addDuplicates(
    findings,
    record.input?.exactOutputRefs || [],
    'aliased_output',
    '$.input.exactOutputRefs',
    'exact output refs',
  );
  addDuplicates(
    findings,
    (record.handoffs || []).map(handoff => handoff?.handoffRef),
    'duplicate_handoff',
    '$.handoffs',
    'handoff refs',
  );
  addDuplicates(
    findings,
    (record.settlement?.resources || []).map(resource => resource?.resourceRef),
    'duplicate_resource_settlement',
    '$.settlement.resources',
    'settled resource refs',
  );

  if (patternId === 'pipeline') findings.push(...pipelineFindings(pattern));
  if (patternId === 'fan_out_fan_in') findings.push(...fanOutFindings(pattern));
  if (patternId === 'expert_pool') findings.push(...expertPoolFindings(pattern));
  if (patternId === 'generator_validator') {
    findings.push(...generatorValidatorFindings(pattern));
  }
  if (patternId === 'supervisor') findings.push(...supervisorFindings(pattern));
  if (patternId === 'hierarchical_delegation') {
    findings.push(...hierarchyFindings(pattern));
  }

  const globalBudgets = record.input?.budgets || {};
  if (
    patternId === 'fan_out_fan_in' &&
    Number(pattern.concurrencyCap) > Number(globalBudgets.maxConcurrentWorkers)
  ) {
    findings.push(
      issue(
        'pattern_concurrency_exceeds_envelope',
        'fan-out concurrency cap exceeds the effective execution envelope budget',
        '$.pattern.concurrencyCap',
      ),
    );
  }
  if (
    patternId === 'supervisor' &&
    (Number(pattern.workerCap) > Number(globalBudgets.maxConcurrentWorkers) ||
      Number(pattern.maxTasks) > Number(globalBudgets.maxTotalTasks))
  ) {
    findings.push(
      issue(
        'supervisor_budget_exceeds_envelope',
        'supervisor worker or Task cap exceeds the effective execution envelope',
        '$.pattern',
      ),
    );
  }

  if (DELIVERY_ADAPTERS[patternId] !== record.deliveryHandoff?.adapterId) {
    findings.push(
      issue(
        'delivery_adapter_pattern_mismatch',
        'delivery handoff must reference the matching session-slice architecture adapter',
        '$.deliveryHandoff.adapterId',
      ),
    );
  }
  if (record.deliveryHandoff?.validationDecisionRef !== record.validation?.validatorDecisionRef) {
    findings.push(
      issue(
        'delivery_validation_handoff_mismatch',
        'post-validation delivery must bind the exact independent validator decision',
        '$.deliveryHandoff.validationDecisionRef',
      ),
    );
  }

  const probe = record.input?.capabilityLifecycleProbe || {};
  if (
    probe.taskAcknowledgementRef &&
    probe.taskAcknowledgementRef === probe.workerDoneAcceptanceRef
  ) {
    findings.push(
      issue(
        'probe_state_collapse',
        'Task acknowledgement and worker_done acceptance require distinct receipts',
        '$.input.capabilityLifecycleProbe',
      ),
    );
  }
  if (record.validation?.independentFromRefs?.includes(record.validation?.validatorOwnerRef)) {
    findings.push(
      issue(
        'validator_independence_self_reference',
        'validator independence cannot name the validator itself',
        '$.validation.independentFromRefs',
      ),
    );
  }

  findings.push(...validationAndSettlementFindings(record));
  findings.push(...outputContractFindings(record));
  findings.push(...lifecycleFindings(record));
  const observedDigest = record.integrity?.digest;
  const expectedDigest = computedDigest(record);
  if (observedDigest !== expectedDigest) {
    findings.push(
      issue(
        'integrity_digest_mismatch',
        `integrity.digest must equal ${expectedDigest}`,
        '$.integrity.digest',
      ),
    );
  }
  return findings;
}

function checkRecordV1(record) {
  return [...schemaFindings(record), ...semanticFindings(record)].sort((left, right) =>
    `${left.pointer}:${left.id}:${left.reason}`.localeCompare(
      `${right.pointer}:${right.id}:${right.reason}`,
    ),
  );
}

function reportForV1(file, record) {
  const findings = checkRecordV1(record);
  return {
    kind: 'workflow-pattern-execution-check-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    file,
    acceptedAsEvidence: findings.length === 0,
    patternId: record.pattern?.patternId || null,
    findings,
  };
}

function checkRecord(record) {
  if (record?.kind === 'workflow-pattern-execution-record/v2') return checkRecordV2(record);
  return checkRecordV1(record);
}

function reportFor(file, record) {
  if (record?.kind === 'workflow-pattern-execution-record/v2') return reportForV2(file, record);
  return reportForV1(file, record);
}

function main(argv) {
  const args = [...argv];
  const pretty = args.includes('--pretty');
  const digestOnly = args.includes('--digest-only');
  const positional = args.filter(arg => !arg.startsWith('--'));
  if (positional.length !== 1) {
    process.stderr.write(
      'usage: check_workflow_pattern_execution_record.cjs [--pretty] [--digest-only] <record.json>\n',
    );
    return 2;
  }
  const file = path.resolve(positional[0]);
  const record = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (digestOnly) {
    if (record.kind === 'workflow-pattern-execution-record/v2') {
      process.stderr.write('--digest-only is a v1 compatibility operation\n');
      return 2;
    }
    process.stdout.write(`${computedDigest(record)}\n`);
    return 0;
  }
  const report = reportFor(file, record);
  process.stdout.write(`${JSON.stringify(report, null, pretty ? 2 : 0)}\n`);
  return report.acceptedAsEvidence ? 0 : 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {
  CANONICAL_PATTERNS,
  DELIVERY_ADAPTERS,
  catalogFindings,
  checkRecord,
  checkRecordV1,
  computedDigest,
  reportFor,
  reportForV1,
};
