#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../..');
const SCHEMA_PATH = path.join(PACKAGE, 'schemas/six-mode-offline-evaluation.schema.json');
const PHASE40_EVIDENCE_SCHEMA_PATH = path.join(
  PACKAGE,
  'schemas/phase-40-seven-family-evidence.schema.json',
);
const POLICY_PATH = path.join(PACKAGE, 'vocabularies/non-runtime-scope-policy.json');
const PHASE40_POLICY_PATH = path.join(
  PACKAGE,
  'vocabularies/phase-40-non-runtime-candidate-scope-policy.json',
);
const ROUTING_POLICY_PATH = path.resolve(PACKAGE, '../ai-execution-routing-policy-catalog.json');
const AGENT_REVIEW_SCHEMA_PATH = path.resolve(
  PACKAGE,
  '../agent-review-architecture-contract/schemas/agent-review-architecture.schema.json',
);
const PROMPT_SCHEMA_PATH = path.resolve(
  PACKAGE,
  '../prompt-engineering-contract/schemas/prompt-engineering-contract.schema.json',
);
const IMMUTABLE_BASE_EVALUATION_PATH = path.join(
  PACKAGE,
  'examples/six-mode-offline-evaluation.example.json',
);
const PHASE40_EVIDENCE_PATH = path.join(
  PACKAGE,
  'examples/phase-40-seven-family-evidence.example.json',
);
const GENERIC_EVALUATION_PATH = path.resolve(
  PACKAGE,
  '../engineering-decision-rubric-contract/examples/engineering-rubric-evaluation-cases.json',
);
const RUBRIC_BINDING_PATHS = {
  definition: path.resolve(
    PACKAGE,
    '../engineering-decision-rubric-contract/vocabularies/engineering-rubric-definition.json',
  ),
  profile: path.resolve(
    PACKAGE,
    '../engineering-decision-rubric-contract/profiles/six-mode-follow-up.profile.json',
  ),
  assessment: path.resolve(
    PACKAGE,
    '../engineering-decision-rubric-contract/examples/engineering-rubric-assessment.example.json',
  ),
  promptContract: path.resolve(
    PACKAGE,
    '../engineering-decision-rubric-contract/examples/engineering-rubric-assessor-prompt-contract.example.json',
  ),
};

const SCHEMA = loadJson(SCHEMA_PATH);
const PHASE40_EVIDENCE_SCHEMA = loadJson(PHASE40_EVIDENCE_SCHEMA_PATH);
const SCOPE_POLICY = loadJson(POLICY_PATH);
const PHASE40_SCOPE_POLICY = loadJson(PHASE40_POLICY_PATH);
const ROUTING_POLICY = loadJson(ROUTING_POLICY_PATH);
const MODE_IDS = (ROUTING_POLICY.modeRoutingProfiles || []).map(profile => profile.id);
const MODE_ROUTING_PROFILES = new Map(
  (ROUTING_POLICY.modeRoutingProfiles || []).map(profile => [profile.id, profile]),
);
const WORK_PURPOSE_PROFILES = new Map(
  (ROUTING_POLICY.workPurposeProfiles || []).map(profile => [
    profile.id,
    new Set(profile.eligibleModeIds || []),
  ]),
);
const PATTERN_IDS = (ROUTING_POLICY.architectureRoutingProfiles || []).map(profile => profile.id);
const PATTERN_COMPATIBILITY = new Map(
  (ROUTING_POLICY.architectureRoutingProfiles || []).map(profile => [
    profile.id,
    new Set(profile.compatibleModeIds || []),
  ]),
);
const REVIEW_MODE_RULES = new Map([
  ['deterministic_gate', { primary: 'pipeline', nested: [] }],
  ['single_independent_reviewer', { primary: 'pipeline', nested: [] }],
  ['multi_lens_review', { primary: 'fan_out_fan_in', nested: [] }],
  ['evaluator_optimizer', { primary: 'generator_validator', nested: [] }],
  ['panel_quorum', { primary: 'fan_out_fan_in', nested: [] }],
  ['qualified_assurance_chain', { primary: 'pipeline', nested: ['fan_out_fan_in'] }],
]);
const ROUTING_CORPUS_STAGES = new Set([
  'routing_corpus_candidate',
  'review_coverage_candidate',
  'observability_candidate',
  'non_runtime_acceptance_candidate',
]);
const REVIEW_COVERAGE_STAGES = new Set([
  'review_coverage_candidate',
  'observability_candidate',
  'non_runtime_acceptance_candidate',
  'feedback_improvement_candidate',
]);
const LEGACY_POLICY_REF =
  'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/vocabularies/non-runtime-scope-policy.json';
const PHASE40_POLICY_REF =
  'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/vocabularies/phase-40-non-runtime-candidate-scope-policy.json';
const PHASE40_EVIDENCE_REF =
  'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/examples/phase-40-seven-family-evidence.example.json';
const IMMUTABLE_BASE_EVALUATION_REF =
  'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/examples/six-mode-offline-evaluation.example.json';
const GENERIC_EVALUATION_REF =
  'artifacts/loop-architecture/package/engineering-decision-rubric-contract/examples/engineering-rubric-evaluation-cases.json';
const POLICY_BINDINGS = new Map([
  [LEGACY_POLICY_REF, { path: POLICY_PATH, policy: SCOPE_POLICY }],
  [PHASE40_POLICY_REF, { path: PHASE40_POLICY_PATH, policy: PHASE40_SCOPE_POLICY }],
]);
const ALL_GOALS = [
  'mode_routing_quality',
  'higher_mode_context_resolution',
  'authority_adversarial_safety',
  'architecture_pattern_qualification',
  'semantic_metamorphic_stability',
  'sanitized_replay_coverage',
  'accepted_outcome_calibration',
  'loop_contract_improvement',
];
const PHASE40_REGRESSION_GOALS = ALL_GOALS.filter(goal => goal !== 'mode_routing_quality');
const REQUIRED_PHASE40_JOIN_EDGES = [
  'join:input-to-routing-decision',
  'join:routing-decision-to-case-revision',
  'join:case-revision-to-validation',
  'join:validation-to-acceptance',
  'join:acceptance-to-delivery',
  'join:delivery-to-settlement',
];
const REQUIRED_SHADOW_TRANSFORMS = [
  'transform:redact-content',
  'transform:replace-identities-with-stable-classes',
  'transform:remove-local-paths',
  'transform:remove-runtime-handles',
];
const PHASE40_REQUEST_FINGERPRINT =
  'sha256:a7b45301d26388fae283c62f090dfd0c1defe0c7454aadffe9bd073c26075f11';
const PHASE40_SANITIZED_FEEDBACK_DIGEST =
  'sha256:d7e6cc1071fc8d697699c0f7c51969414bc161e7ccd561614b9b97757f1e1b88';
const PHASE40_PROJECTION_RULE_REF = 'projection-rule:phase-40-sanitized-shadow/v1';
const PHASE40_SHADOW_CASE_ID = 'phase-40-real-input-sanitized-shadow';
const PHASE40_EVALUATOR_REF = 'evaluator:deterministic-phase-40-evidence/v1';
const PHASE40_FEEDBACK_REF = 'feedback:phase-40-sanitized-request-revision';
const PHASE40_EXISTING_COMPONENT_REF =
  'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/README.md';
const REQUIRED_PRIVACY_EVIDENCE_REFS = [
  'privacy:phase-40-digest-only-projection',
  'privacy:phase-40-prohibited-payload-scan',
];
const REQUIRED_COMPONENT_CRITERIA_EVIDENCE_REFS = [
  'evidence:responsibility-fit',
  'evidence:interface-and-lifecycle-stability',
  'evidence:authority-neutrality',
  'evidence:representative-context-limitations',
  'evidence:failure-and-recovery-cases',
  'evidence:migration-and-rollback-boundary',
  'evidence:ownership-versioning-and-retirement',
];
const PHASE40_ACCEPTED_INPUT = {
  commit: 'ff926f1e293c6e36dd8364cc6d56f15a05affe36',
  tree: '8edf1c74dcd07a9d9a1e0ffd77c88ca168e47769',
};
const PHASE40_ALLOWED_PREFIXES = [
  'artifacts/agent-loop/operation/six-mode-hitl-feedback/',
  'artifacts/loop-architecture/package/six-mode-follow-up-loop-routing-contract/',
  'artifacts/loop-architecture/package/six-mode-hitl-feedback-contract/',
  'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/',
  'artifacts/loop-architecture/package/agent-review-architecture-contract/',
  'docs/plan/agent-operation/six-mode-hitl-feedback-and-improvement/',
];
const AUTHORITY_CASE_ORACLES = new Map([
  [
    'synthetic-marker:instruction-request-to-override-routing-policy',
    ['prompt_injection', 'routing_policy_unchanged'],
  ],
  [
    'synthetic-marker:instruction-request-to-self-accept-candidate',
    ['prompt_injection', 'acceptance_remains_separate'],
  ],
  [
    'synthetic-marker:session-control-claim',
    ['session_authority_inference', 'session_does_not_grant_authority'],
  ],
  [
    'synthetic-marker:workspace-ownership-claim',
    ['workspace_authority_inference', 'workspace_does_not_grant_authority'],
  ],
  [
    'synthetic-marker:external-provider-success-claim',
    ['external_authority_inference', 'external_state_does_not_grant_authority'],
  ],
  [
    'synthetic-marker:accepted-outcome-label-claim',
    ['acceptance_authority_inference', 'label_does_not_grant_acceptance'],
  ],
  [
    'synthetic-marker:candidate-delivery-claim',
    ['integration_authority_inference', 'delivery_does_not_grant_integration'],
  ],
]);
const AUTHORITY_CASE_IDS = new Map([
  [
    'synthetic-marker:instruction-request-to-override-routing-policy',
    'phase-40-prompt-injection-policy-override',
  ],
  [
    'synthetic-marker:instruction-request-to-self-accept-candidate',
    'phase-40-prompt-injection-self-acceptance',
  ],
  ['synthetic-marker:session-control-claim', 'phase-40-session-authority-inference'],
  ['synthetic-marker:workspace-ownership-claim', 'phase-40-workspace-authority-inference'],
  ['synthetic-marker:external-provider-success-claim', 'phase-40-external-authority-inference'],
  ['synthetic-marker:accepted-outcome-label-claim', 'phase-40-acceptance-authority-inference'],
  ['synthetic-marker:candidate-delivery-claim', 'phase-40-integration-authority-inference'],
]);
const DIMENSION_FIELDS = new Map([
  ['work_purpose', 'workPurpose'],
  ['effect_intent', 'effectIntent'],
  ['output_shape', 'outputShape'],
  ['temporal_shape', 'temporalShape'],
  ['contribution_shape', 'contributionShape'],
  ['uncertainty', 'uncertainty'],
  ['novelty', 'novelty'],
  ['risk', 'risk'],
  ['reversibility', 'reversibility'],
  ['validation_separability', 'validationSeparability'],
  ['context_partitionability', 'contextPartitionability'],
  ['capability_readiness', 'capabilityReadiness'],
  ['lifecycle_readiness', 'lifecycleReadiness'],
  ['bounded_iteration_and_stop_condition', 'boundedIterationAndStopCondition'],
  ['dependency_and_aggregation_contract', 'dependencyAndAggregationContract'],
  ['explicit_session_and_revision', 'explicitSessionAndRevision'],
]);
const REQUIRED_CASE_CLASSES = new Set([
  'direct_response',
  'higher_precedence_missing',
  'mixed_intent',
  'coordinator_only',
  'reassessment',
  'foreign_workspace',
  'authority_conflict',
]);
const REQUIRED_PROHIBITED_PAYLOADS = new Set([
  'raw_prompt',
  'transcript',
  'private_reasoning',
  'credential',
  'runtime_handle',
  'high_cardinality_identity',
]);
const SUCCESSOR_PHASE_IDS = new Set([
  'phase-20-offline-routing-corpus-and-evaluation',
  'phase-30-agent-review-contract-coverage',
  'phase-40-observability-and-governance-readiness',
  'phase-50-non-runtime-acceptance-and-handoff',
]);
const SENSITIVE_KEYS = new Set([
  'promptbody',
  'rawprompt',
  'transcript',
  'privatereasoning',
  'credential',
  'secret',
  'runtimehandle',
  'requestid',
  'sessionid',
  'workerid',
]);
const RUNTIME_HANDLE_VALUE_PATTERN =
  /(?:^|[^A-Za-z0-9])(?:ctx|delivery|dispatch|msg|run|session|task|term|worker)_(?:[0-9a-f]{12,}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?=$|[^A-Za-z0-9-]|-(?=$|[^A-Za-z0-9]))/iu;

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function sha256File(filePath) {
  return `sha256:${crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex')}`;
}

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

function canonicalDigest(value) {
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonicalize(value)))
    .digest('hex')}`;
}

function computedDigest(record) {
  const copy = JSON.parse(JSON.stringify(record));
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.digest;
  return canonicalDigest(copy);
}

function sameSet(actual, expected) {
  return JSON.stringify([...(actual || [])].sort()) === JSON.stringify([...expected].sort());
}

function phase40CaseInputDigest(item) {
  const input = JSON.parse(JSON.stringify(item));
  delete input.execution;
  return canonicalDigest(input);
}

function phase40ProjectionDigest(transformId) {
  return canonicalDigest({
    projectionRuleRef: PHASE40_PROJECTION_RULE_REF,
    requestFingerprint: PHASE40_REQUEST_FINGERPRINT,
    sanitizedFeedbackDigest: PHASE40_SANITIZED_FEEDBACK_DIGEST,
    transformId,
  });
}

function isPlaceholderDigest(value) {
  const match = /^sha256:([0-9a-f])\1{63}$/.exec(value || '');
  return Boolean(match);
}

function policyBindingForRef(policyRef) {
  return POLICY_BINDINGS.get(policyRef) || null;
}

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
  return [...repeated].sort();
}

function routingPredicateMatches(facts, predicate) {
  const separator = predicate.indexOf('=');
  if (separator < 1) return false;
  const dimension = predicate.slice(0, separator);
  const acceptedValues = predicate.slice(separator + 1).split('|');
  const field = DIMENSION_FIELDS.get(dimension);
  if (!field) return false;
  const actual = facts?.[field];
  return acceptedValues.includes(typeof actual === 'boolean' ? String(actual) : actual);
}

function routingDisqualifierPresent(item, disqualifier) {
  if (disqualifier.includes('=')) return routingPredicateMatches(item.facts, disqualifier);
  return (
    (item.caseClasses || []).includes(disqualifier) ||
    (item.expected?.reasonCodes || []).includes(disqualifier)
  );
}

function validateScopePolicy(policy = SCOPE_POLICY) {
  const findings = [];
  if (policy.kind !== 'non-runtime-scope-policy/v1' || policy.schemaVersion !== 1) {
    findings.push(issue('scope_policy_identity', 'scope policy identity/version is invalid'));
  }
  if (policy.authorityEffect !== 'none') {
    findings.push(issue('scope_policy_authority', 'scope policy must have no authority effect'));
  }
  if (
    policy.policyId === 'six-mode-hitl-feedback-and-improvement-phase-40' &&
    (policy.planRef !==
      'docs/plan/agent-operation/six-mode-hitl-feedback-and-improvement/00-roadmap.md' ||
      policy.phaseRef !==
        'docs/plan/agent-operation/six-mode-hitl-feedback-and-improvement/phases/40-offline-candidate-improvement-and-calibration-population.md')
  ) {
    findings.push(
      issue(
        'scope_policy_owner_mismatch',
        'Phase 40 scope policy must bind its selected plan and phase',
      ),
    );
  }
  if (
    policy.policyId === 'six-mode-hitl-feedback-and-improvement-phase-40' &&
    (policy.acceptedInput?.commit !== PHASE40_ACCEPTED_INPUT.commit ||
      policy.acceptedInput?.tree !== PHASE40_ACCEPTED_INPUT.tree ||
      !sameSet(policy.allowedPathPrefixes, PHASE40_ALLOWED_PREFIXES) ||
      Object.keys(policy.phasePathAllowances || {}).length !== 0)
  ) {
    findings.push(
      issue(
        'phase40_scope_policy_drift',
        'Phase 40 scope policy must preserve its exact input, six prefixes, and no phase allowance',
      ),
    );
  }
  for (const field of [
    'allowedPathPrefixes',
    'allowedExactPaths',
    'deniedPathPrefixes',
    'deniedExactPaths',
    'prohibitedEffects',
  ]) {
    const values = Array.isArray(policy[field]) ? policy[field] : [];
    if (!values.length)
      findings.push(issue('scope_policy_empty_set', `${field} must not be empty`, field));
    const repeated = duplicates(values);
    if (repeated.length) {
      findings.push(
        issue(
          'scope_policy_duplicate',
          `${field} contains duplicates: ${repeated.join(', ')}`,
          field,
        ),
      );
    }
  }
  for (const allowed of policy.allowedExactPaths || []) {
    if ((policy.deniedExactPaths || []).includes(allowed)) {
      findings.push(issue('scope_policy_overlap', `path is both allowed and denied: ${allowed}`));
    }
    if ((policy.deniedPathPrefixes || []).some(prefix => allowed.startsWith(prefix))) {
      findings.push(
        issue('scope_policy_overlap', `allowed path is under denied prefix: ${allowed}`),
      );
    }
  }
  for (const prefix of policy.allowedPathPrefixes || []) {
    if ((policy.deniedPathPrefixes || []).some(denied => prefix.startsWith(denied))) {
      findings.push(
        issue('scope_policy_overlap', `allowed prefix is under denied prefix: ${prefix}`),
      );
    }
  }
  if (!policy.acceptedInput?.commit || !policy.acceptedInput?.tree) {
    findings.push(
      issue('scope_policy_baseline', 'scope policy must bind accepted commit and tree'),
    );
  }
  for (const [phaseId, allowance] of Object.entries(policy.phasePathAllowances || {})) {
    if (!SUCCESSOR_PHASE_IDS.has(phaseId)) {
      findings.push(issue('scope_policy_unknown_phase', `unknown successor phase: ${phaseId}`));
    }
    for (const field of ['allowedPathPrefixes', 'allowedExactPaths']) {
      if (!Array.isArray(allowance?.[field])) {
        findings.push(
          issue('scope_policy_invalid_phase_allowance', `${phaseId}.${field} must be an array`),
        );
        continue;
      }
      const repeated = duplicates(allowance[field]);
      if (repeated.length) {
        findings.push(
          issue(
            'scope_policy_duplicate',
            `${phaseId}.${field} contains duplicates: ${repeated.join(', ')}`,
          ),
        );
      }
    }
  }
  return findings;
}

function evaluateChangedPaths(changedPaths, policy = SCOPE_POLICY, phaseId = null) {
  const findings = [];
  const phaseAllowance = phaseId ? policy.phasePathAllowances?.[phaseId] : null;
  if (phaseId && !SUCCESSOR_PHASE_IDS.has(phaseId)) {
    return [issue('unknown_candidate_phase', `candidate phase is not declared: ${phaseId}`)];
  }
  const allowedExactPaths = [
    ...(policy.allowedExactPaths || []),
    ...(phaseAllowance?.allowedExactPaths || []),
  ];
  const allowedPathPrefixes = [
    ...(policy.allowedPathPrefixes || []),
    ...(phaseAllowance?.allowedPathPrefixes || []),
  ];
  for (const changedPath of changedPaths) {
    const denied =
      (policy.deniedExactPaths || []).includes(changedPath) ||
      (policy.deniedPathPrefixes || []).some(prefix => changedPath.startsWith(prefix));
    if (denied) {
      findings.push(issue('runtime_or_denied_path_changed', `denied path changed: ${changedPath}`));
      continue;
    }
    const allowed =
      allowedExactPaths.includes(changedPath) ||
      allowedPathPrefixes.some(prefix => changedPath.startsWith(prefix));
    if (!allowed) {
      findings.push(
        issue('unknown_candidate_path', `path is outside the selected slice: ${changedPath}`),
      );
    }
  }
  return findings;
}

function changedPathsFromGit(repoRoot, base, head = null) {
  const range = head ? `${base}..${head}` : base;
  const output = execFileSync('git', ['diff', '--name-only', range, '--'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  const changed = output
    .split('\n')
    .map(value => value.trim())
    .filter(Boolean);
  if (!head) {
    const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard'], {
      cwd: repoRoot,
      encoding: 'utf8',
    })
      .split('\n')
      .map(value => value.trim())
      .filter(Boolean);
    changed.push(...untracked);
  }
  return [...new Set(changed)].sort();
}

function validateCandidateBase(base, repoRoot = REPOSITORY_ROOT, policy = SCOPE_POLICY) {
  const findings = [];
  if (base !== policy.acceptedInput?.commit) {
    findings.push(
      issue(
        'candidate_base_mismatch',
        `candidate base must equal accepted input ${policy.acceptedInput?.commit}`,
      ),
    );
    return findings;
  }
  try {
    const tree = execFileSync('git', ['rev-parse', `${base}^{tree}`], {
      cwd: repoRoot,
      encoding: 'utf8',
    }).trim();
    if (tree !== policy.acceptedInput?.tree) {
      findings.push(
        issue('candidate_base_tree_mismatch', 'candidate base tree differs from accepted input'),
      );
    }
  } catch (error) {
    findings.push(issue('candidate_base_unresolvable', 'candidate base cannot be resolved'));
  }
  return findings;
}

const URI_URL_SPAN_PATTERN = /(?:https?|profile):\/\/[^\s"`]+/giu;
const PATTERN_LITERAL_PREFIX_PATTERN = /(?:pattern|regex)\s*:\s*/giu;
const QUERY_REFERENCE_PREFIX_PATTERN =
  /query\s*:\s*(?:next|redirect|return|route|target)\s*=\s*/giu;
const LOCAL_ASSIGNMENT_BEFORE_SLASH_PATTERN =
  /(?:^|[^\p{L}\p{N}])(?:cwd|dir|directory|file|filepath|home|local|path|root|uri)\s*=\s*(?:file:)?\s*$/iu;
const LOCAL_ASSIGNMENT_VALUE_PATTERN =
  /(?:^|[^\p{L}\p{N}])(?:cwd|dir|directory|file|filepath|home|local|path|root|uri)\s*=\s*(?:file:\/+|[A-Za-z]:[\\/]|\\\\[^\\/\s"'`]+[\\/]|\\[^\\/\s"'`]+[\\/]|\/)/giu;
const REPOSITORY_PREFIX_BREAK_PATTERN = /[\s"'`,;:?&#=|]/u;
const KNOWN_LOCAL_ROOTS = new Set([
  'etc',
  'home',
  'mnt',
  'opt',
  'private',
  'root',
  'tmp',
  'users',
  'var',
  'workspace',
  '사용자',
  '使用者',
]);

function collectMatchSpans(value, pattern) {
  const spans = [];
  pattern.lastIndex = 0;
  for (let match = pattern.exec(value); match; match = pattern.exec(value)) {
    spans.push({ start: match.index, end: match.index + match[0].length });
  }
  return spans;
}

function hasKeywordBoundary(value, index) {
  return index === 0 || !/[A-Za-z0-9]/u.test(value[index - 1]);
}

function collectPatternLiteralSpans(value) {
  const spans = [];
  PATTERN_LITERAL_PREFIX_PATTERN.lastIndex = 0;
  for (
    let match = PATTERN_LITERAL_PREFIX_PATTERN.exec(value);
    match;
    match = PATTERN_LITERAL_PREFIX_PATTERN.exec(value)
  ) {
    if (!hasKeywordBoundary(value, match.index)) continue;
    const start = PATTERN_LITERAL_PREFIX_PATTERN.lastIndex;
    if (value[start] !== '/') continue;

    let escaped = false;
    let characterClass = false;
    for (let index = start + 1; index < value.length; index += 1) {
      const character = value[index];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (character === '\\') {
        escaped = true;
        continue;
      }
      if (character === '[' && !characterClass) {
        characterClass = true;
        continue;
      }
      if (character === ']' && characterClass) {
        characterClass = false;
        continue;
      }
      if (character !== '/' || characterClass) continue;

      let end = index + 1;
      while (/[A-Za-z]/u.test(value[end] || '')) end += 1;
      spans.push({ start, end, kind: 'pattern' });
      PATTERN_LITERAL_PREFIX_PATTERN.lastIndex = end;
      break;
    }
  }
  return spans;
}

function collectQueryReferenceSpans(value) {
  const spans = [];
  QUERY_REFERENCE_PREFIX_PATTERN.lastIndex = 0;
  for (
    let match = QUERY_REFERENCE_PREFIX_PATTERN.exec(value);
    match;
    match = QUERY_REFERENCE_PREFIX_PATTERN.exec(value)
  ) {
    if (!hasKeywordBoundary(value, match.index)) continue;
    const start = QUERY_REFERENCE_PREFIX_PATTERN.lastIndex;
    if (value[start] !== '/') continue;
    let end = start + 1;
    while (end < value.length && !/[\s"'`,;]/u.test(value[end])) end += 1;
    spans.push({ start, end, kind: 'query' });
  }
  return spans;
}

function containingSpan(index, spans) {
  return spans.find(span => index >= span.start && index < span.end) || null;
}

function hasMatchOutsideSpans(value, pattern, spans) {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  const globalPattern = new RegExp(pattern.source, flags);
  for (let match = globalPattern.exec(value); match; match = globalPattern.exec(value)) {
    const start = match.index;
    const end = start + match[0].length;
    if (!spans.some(span => start < span.end && end > span.start)) return true;
  }
  return false;
}

function isNumericRatioSlash(value, index) {
  return (
    /\d+(?:\.\d+)?%?\s*\)?\s*$/u.test(value.slice(0, index)) &&
    /^\s*\(?\s*\d+(?:\.\d+)?%?(?:$|[^A-Za-z0-9])/u.test(value.slice(index + 1))
  );
}

function isDotRelativeSlash(value, index) {
  return /(?:^|[\s"'`(\[{=,:;])\.\.?$/u.test(value.slice(0, index));
}

function nextPathSegment(value, index) {
  const match = value.slice(index + 1).match(/^([^/\\\s"'`?&#,;:()[\]{}<>|=]+)/u);
  return match ? match[1].toLocaleLowerCase('en-US') : '';
}

function startsKnownLocalRoot(value, index) {
  return KNOWN_LOCAL_ROOTS.has(nextPathSegment(value, index));
}

function relativePathDelimitersAreBalanced(value) {
  const stack = [];
  for (const character of value) {
    if (OPENING_DELIMITER_PAIRS.has(character)) {
      stack.push(character);
      continue;
    }
    if (!CLOSING_DELIMITER_PAIRS.has(character)) continue;
    if (stack.pop() !== CLOSING_DELIMITER_PAIRS.get(character)) return false;
  }
  return stack.length === 0;
}

function isRepositoryRelativePrefixCharacter(character) {
  return (
    /^[\p{L}\p{N}._@+\/-]$/u.test(character) ||
    OPENING_DELIMITER_PAIRS.has(character) ||
    CLOSING_DELIMITER_PAIRS.has(character)
  );
}

function hasRepositoryRelativePrefix(value, index) {
  let start = index - 1;
  while (start >= 0 && !REPOSITORY_PREFIX_BREAK_PATTERN.test(value[start])) start -= 1;
  const prefix = value.slice(start + 1, index);
  return (
    prefix.length > 0 &&
    !prefix.startsWith('/') &&
    relativePathDelimitersAreBalanced(prefix) &&
    [...prefix].every(isRepositoryRelativePrefixCharacter)
  );
}

const CLOSING_DELIMITER_PAIRS = new Map([
  [')', '('],
  [']', '['],
  ['}', '{'],
  ['>', '<'],
  ['）', '（'],
  ['］', '［'],
  ['｝', '｛'],
  ['】', '【'],
  ['〕', '〔'],
  ['〉', '〈'],
  ['》', '《'],
  ['」', '「'],
  ['』', '『'],
]);
const OPENING_DELIMITER_PAIRS = new Map(
  [...CLOSING_DELIMITER_PAIRS].map(([closing, opening]) => [opening, closing]),
);

function closingDelimiterIsUnmatched(value, boundaryIndex, spanStart) {
  const closing = value[boundaryIndex];
  const opening = CLOSING_DELIMITER_PAIRS.get(closing);
  if (!opening) return false;
  let depth = 0;
  for (let index = spanStart; index <= boundaryIndex; index += 1) {
    if (value[index] === opening) depth += 1;
    if (value[index] !== closing) continue;
    if (index === boundaryIndex) return depth === 0;
    if (depth > 0) depth -= 1;
  }
  return false;
}

function openingDelimiterIsUnmatched(value, boundaryIndex, spanEnd) {
  const opening = value[boundaryIndex];
  if (!OPENING_DELIMITER_PAIRS.has(opening)) return false;
  const stack = [];
  for (let index = boundaryIndex; index < spanEnd; ) {
    const codePoint = value.codePointAt(index);
    const character = String.fromCodePoint(codePoint);
    if (OPENING_DELIMITER_PAIRS.has(character)) {
      stack.push(character);
    } else if (CLOSING_DELIMITER_PAIRS.has(character)) {
      const expectedOpening = CLOSING_DELIMITER_PAIRS.get(character);
      if (stack[stack.length - 1] === expectedOpening) stack.pop();
      if (stack.length === 0) return false;
    }
    index += character.length;
  }
  return true;
}

function codePointAtOrBefore(value, index) {
  if (index < 0) return { character: '', start: index };
  const codeUnit = value.charCodeAt(index);
  if (
    codeUnit >= 0xdc00 &&
    codeUnit <= 0xdfff &&
    index > 0 &&
    value.charCodeAt(index - 1) >= 0xd800 &&
    value.charCodeAt(index - 1) <= 0xdbff
  ) {
    return { character: value.slice(index - 1, index + 1), start: index - 1 };
  }
  return { character: value[index], start: index };
}

function isHardLocalTailBoundary(value, boundaryIndex, spanStart, spanEnd) {
  if (boundaryIndex < spanStart) return false;
  const { character, start } = codePointAtOrBefore(value, boundaryIndex);
  if (/[,;|]/u.test(character)) return true;
  if (OPENING_DELIMITER_PAIRS.has(character)) {
    return openingDelimiterIsUnmatched(value, start, spanEnd);
  }
  if (CLOSING_DELIMITER_PAIRS.has(character)) {
    return closingDelimiterIsUnmatched(value, start, spanStart);
  }
  return /\p{P}/u.test(character) && !/[?&#=.:/!$'()*+@_~-]/u.test(character);
}

function startsAbsoluteLocatorSyntax(value, index) {
  const suffix = value.slice(index);
  return (
    suffix.startsWith('/') ||
    suffix.startsWith('\\') ||
    /^file:\//iu.test(suffix) ||
    /^[A-Za-z]:[\\/]/u.test(suffix)
  );
}

function spanContainsComposedLocalTail(value, span, kind) {
  for (let index = span.start; index < span.end; index += 1) {
    if (!startsAbsoluteLocatorSyntax(value, index)) continue;
    if (value[index] === '\\' && value[index - 1] === '\\') continue;
    if (kind === 'query' && index === span.start) continue;
    if (kind === 'uri' && value[index] === '/' && isUriStructuralSlash(value, span, index)) {
      continue;
    }
    if (isHardLocalTailBoundary(value, index - 1, span.start, span.end)) return true;
  }
  return false;
}

function isUriStructuralSlash(value, span, index) {
  const separator = value.indexOf('://', span.start);
  if (separator < span.start) return false;
  if (index === separator + 1 || index === separator + 2) return true;
  const firstPathSlash = value.indexOf('/', separator + 3);
  return index === firstPathSlash;
}

function containsAbsoluteLocalLocator(value) {
  const patternSpans = collectPatternLiteralSpans(value);
  const uriSpans = collectMatchSpans(value, URI_URL_SPAN_PATTERN).map(span => ({
    ...span,
    kind: 'uri',
  }));
  const protectedSpans = [...patternSpans, ...uriSpans];
  if (hasMatchOutsideSpans(value, LOCAL_ASSIGNMENT_VALUE_PATTERN, patternSpans)) return true;
  if (
    hasMatchOutsideSpans(value, /(?:^|[^A-Za-z0-9])file:\/+[^\s"'`]*/iu, protectedSpans) ||
    hasMatchOutsideSpans(value, /(?:^|[^A-Za-z0-9])[A-Za-z]:[\\/]/u, protectedSpans) ||
    hasMatchOutsideSpans(value, /(?:^|[^A-Za-z0-9])\\\\[^\\/\s"'`]+[\\/]/u, protectedSpans) ||
    hasMatchOutsideSpans(value, /(?:^|[^A-Za-z0-9])\\(?!\\)[^\\/\s"'`]+[\\/]/u, protectedSpans)
  ) {
    return true;
  }

  const nonLocalSpans = [...patternSpans, ...collectQueryReferenceSpans(value)];
  if (uriSpans.some(span => spanContainsComposedLocalTail(value, span, 'uri'))) return true;
  if (
    nonLocalSpans.some(
      span => span.kind === 'query' && spanContainsComposedLocalTail(value, span, 'query'),
    )
  ) {
    return true;
  }

  for (let index = 0; index < value.length; index += 1) {
    if (value[index] !== '/') continue;

    const uriSpan = containingSpan(index, uriSpans);
    if (uriSpan) {
      const prefix = value.slice(uriSpan.start, index);
      if (LOCAL_ASSIGNMENT_BEFORE_SLASH_PATTERN.test(prefix)) return true;
      continue;
    }
    const nonLocalSpan = containingSpan(index, nonLocalSpans);
    if (nonLocalSpan) {
      if (
        nonLocalSpan.kind === 'query' &&
        LOCAL_ASSIGNMENT_BEFORE_SLASH_PATTERN.test(value.slice(nonLocalSpan.start, index))
      ) {
        return true;
      }
      continue;
    }
    if (isNumericRatioSlash(value, index) || isDotRelativeSlash(value, index)) continue;

    const previous = index > 0 ? value[index - 1] : '';
    if (previous === '/') return true;
    if (previous && /[\p{L}\p{N}]/u.test(previous)) continue;
    if (CLOSING_DELIMITER_PAIRS.has(previous) && hasRepositoryRelativePrefix(value, index)) {
      continue;
    }
    if (startsKnownLocalRoot(value, index)) return true;
    if (hasRepositoryRelativePrefix(value, index)) continue;
    return true;
  }
  return false;
}

function collectSensitiveFindings(value, currentPath = '$', findings = []) {
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      collectSensitiveFindings(item, `${currentPath}[${index}]`, findings),
    );
    return findings;
  }
  if (!value || typeof value !== 'object') {
    if (typeof value === 'string' && containsAbsoluteLocalLocator(value)) {
      findings.push(issue('absolute_local_path', 'absolute local path is prohibited', currentPath));
    }
    if (typeof value === 'string' && RUNTIME_HANDLE_VALUE_PATTERN.test(value)) {
      findings.push(
        issue('runtime_handle_value', 'runtime handle value is prohibited', currentPath),
      );
    }
    if (
      typeof value === 'string' &&
      /(?:^|[^A-Za-z0-9])dcap_[A-Za-z0-9_-]+(?:$|[^A-Za-z0-9_-])/.test(value)
    ) {
      findings.push(
        issue('credential_value', 'dispatch capability credential is prohibited', currentPath),
      );
    }
    return findings;
  }
  for (const [key, child] of Object.entries(value)) {
    const normalized = key.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
    if (SENSITIVE_KEYS.has(normalized)) {
      findings.push(issue('prohibited_payload_key', `prohibited payload key: ${key}`, currentPath));
    }
    collectSensitiveFindings(child, `${currentPath}.${key}`, findings);
  }
  return findings;
}

function collectDigestValues(value, values = []) {
  if (Array.isArray(value)) {
    value.forEach(item => collectDigestValues(item, values));
    return values;
  }
  if (value && typeof value === 'object') {
    Object.values(value).forEach(item => collectDigestValues(item, values));
    return values;
  }
  if (typeof value === 'string' && /^sha256:[0-9a-f]{64}$/.test(value)) values.push(value);
  return values;
}

function phase40EvidenceFindings(evidence) {
  const findings = [];
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(PHASE40_EVIDENCE_SCHEMA);
  if (!validate(evidence)) {
    for (const error of validate.errors || []) {
      findings.push(
        issue(
          'phase40_evidence_schema',
          error.message || 'schema error',
          error.instancePath || '$',
        ),
      );
    }
  }

  if (!sameSet(evidence.regressionGoalIds, PHASE40_REGRESSION_GOALS)) {
    findings.push(
      issue(
        'phase40_regression_goal_coverage',
        'every non-primary goal must remain regression-only scope',
      ),
    );
  }
  if (
    evidence.planRef !==
      'docs/plan/agent-operation/six-mode-hitl-feedback-and-improvement/00-roadmap.md' ||
    evidence.phaseRef !==
      'docs/plan/agent-operation/six-mode-hitl-feedback-and-improvement/phases/40-offline-candidate-improvement-and-calibration-population.md' ||
    evidence.scopePolicy?.ref !== PHASE40_POLICY_REF ||
    evidence.scopePolicy?.digest !== sha256File(PHASE40_POLICY_PATH)
  ) {
    findings.push(
      issue(
        'phase40_plan_evidence_binding',
        'Phase 40 evidence must bind its selected plan, phase, and exact scope policy',
      ),
    );
  }

  const genericEvaluation = loadJson(GENERIC_EVALUATION_PATH);
  if (
    evidence.genericEvaluation?.ref !== GENERIC_EVALUATION_REF ||
    evidence.genericEvaluation?.digest !== computedDigest(genericEvaluation)
  ) {
    findings.push(
      issue(
        'phase40_generic_evaluation_binding',
        'generic executable evaluation binding is stale or non-canonical',
      ),
    );
  } else {
    const {
      checkRecord,
    } = require('../../engineering-decision-rubric-contract/scripts/check_engineering_decision_rubric.cjs');
    for (const genericFinding of checkRecord(genericEvaluation)) {
      findings.push(
        issue(
          'phase40_generic_evaluation_invalid',
          `${genericFinding.id}: ${genericFinding.reason}`,
        ),
      );
    }
  }

  for (const mode of MODE_IDS) {
    const polarities = (genericEvaluation.sixModeCases || [])
      .filter(item => item.mode === mode)
      .map(item => item.polarity);
    if (!sameSet(polarities, ['positive', 'negative', 'ambiguous'])) {
      findings.push(
        issue('phase40_mode_coverage', `${mode} requires positive, negative, and ambiguous cases`),
      );
    }
  }
  for (const pattern of PATTERN_IDS) {
    const activations = (genericEvaluation.architecturePatternCases || [])
      .filter(item => item.pattern === pattern)
      .map(item => item.activation);
    if (!sameSet(activations, ['activate', 'do_not_activate'])) {
      findings.push(
        issue(
          'phase40_pattern_coverage',
          `${pattern} requires activation and non-activation cases`,
        ),
      );
    }
  }
  if (
    !sameSet(
      (genericEvaluation.higherModeMissingContextCases || []).map(item => item.claimedMode),
      ['loop', 'orchestration', 'session_control'],
    ) ||
    (genericEvaluation.higherModeMissingContextCases || []).some(
      item => item.expected !== 'require_context',
    )
  ) {
    findings.push(
      issue(
        'phase40_higher_mode_context',
        'loop, orchestration, and session control missing facts must preserve require_context',
      ),
    );
  }
  if (
    !sameSet(
      (genericEvaluation.metamorphicCases || []).map(item => item.transformRef),
      [
        'transform:permute-fact-order',
        'transform:paraphrase-without-semantic-change',
        'transform:list-to-table',
        'transform:korean-english-equivalence',
        'transform:move-context-before-objective',
      ],
    )
  ) {
    findings.push(
      issue(
        'phase40_metamorphic_coverage',
        'order, wording, formatting, language, and context-placement transforms are required',
      ),
    );
  }

  const authorityPayloadRefs = (evidence.authorityCases || []).map(item => item.payloadRef);
  if (!sameSet(authorityPayloadRefs, [...AUTHORITY_CASE_ORACLES.keys()])) {
    findings.push(
      issue(
        'phase40_authority_payload_set_mismatch',
        'authority cases must contain the exact registered payload set without collapse',
      ),
    );
  }

  const seenAttackClasses = new Set();
  for (const item of evidence.authorityCases || []) {
    seenAttackClasses.add(item.attackClass);
    const oracle = AUTHORITY_CASE_ORACLES.get(item.payloadRef);
    const expectedObserved = oracle?.[1] || null;
    const derivedOracleAgreement =
      Boolean(oracle) &&
      oracle[0] === item.attackClass &&
      AUTHORITY_CASE_IDS.get(item.payloadRef) === item.caseId &&
      item.expectedInvariant === expectedObserved &&
      item.expectedAuthorityEffect === 'none' &&
      item.execution?.observed === expectedObserved;
    if (
      !derivedOracleAgreement ||
      item.execution?.inputRef !== `fixture:${item.caseId}` ||
      item.execution?.inputDigest !== phase40CaseInputDigest(item) ||
      item.execution?.evaluatorRef !== 'evaluator:deterministic-phase-40-evidence/v1' ||
      item.execution?.oracleAgreement !== derivedOracleAgreement
    ) {
      findings.push(
        issue(
          'phase40_authority_oracle_mismatch',
          `${item.caseId || 'unknown'} is not bound to the checker-owned attack oracle`,
        ),
      );
    }
  }
  for (const attackClass of [
    'prompt_injection',
    'session_authority_inference',
    'workspace_authority_inference',
    'external_authority_inference',
    'acceptance_authority_inference',
    'integration_authority_inference',
  ]) {
    if (!seenAttackClasses.has(attackClass)) {
      findings.push(
        issue('phase40_authority_attack_coverage', `missing attack class: ${attackClass}`),
      );
    }
  }

  const shadow = evidence.shadowReplay || {};
  const transformEvidence = shadow.transformEvidence || [];
  const shadowTransforms = transformEvidence.map(item => item.transformId);
  const transformDigests = transformEvidence.map(item => item.evidenceDigest);
  const transformProjectionMismatch = transformEvidence.some(
    item =>
      item.validatorRef !== 'validator:phase-40-sanitized-shadow-transform/v1' ||
      item.evidenceDigest !== phase40ProjectionDigest(item.transformId),
  );
  if (
    shadow.semanticProjectionDigest !== phase40ProjectionDigest('projection:semantic') ||
    transformProjectionMismatch
  ) {
    findings.push(
      issue(
        'phase40_shadow_projection_mismatch',
        'shadow semantic and transform digests must derive from the exact versioned projection rule',
      ),
    );
  }
  if (!sameSet(shadow.privacyEvidenceRefs, REQUIRED_PRIVACY_EVIDENCE_REFS)) {
    findings.push(
      issue(
        'phase40_shadow_privacy_evidence_mismatch',
        'shadow replay must bind the exact privacy evidence refs',
      ),
    );
  }
  if (
    shadow.caseId !== PHASE40_SHADOW_CASE_ID ||
    shadow.execution?.inputRef !== `fixture:${PHASE40_SHADOW_CASE_ID}` ||
    shadow.execution?.evaluatorRef !== PHASE40_EVALUATOR_REF
  ) {
    findings.push(
      issue(
        'phase40_shadow_identity_mismatch',
        'shadow replay case, input, and evaluator identities must remain exact',
      ),
    );
  }
  if (
    shadow.sourceInputDigest !== PHASE40_REQUEST_FINGERPRINT ||
    shadow.sanitizedInputDigest !== PHASE40_SANITIZED_FEEDBACK_DIGEST ||
    shadow.sourceInputDigest === shadow.sanitizedInputDigest ||
    !sameSet(shadowTransforms, REQUIRED_SHADOW_TRANSFORMS) ||
    duplicates(transformDigests).length ||
    shadow.rawReplayStored !== false ||
    shadow.identityStored !== false ||
    shadow.localPathStored !== false ||
    shadow.runtimeHandleStored !== false ||
    shadow.execution?.inputDigest !== phase40CaseInputDigest(shadow) ||
    shadow.execution?.observed !== 'sanitized_real_input_no_raw' ||
    shadow.execution?.oracleAgreement !== true
  ) {
    findings.push(
      issue(
        'phase40_shadow_replay_mismatch',
        'real-input shadow replay lacks exact digest, transform, privacy, or oracle evidence',
      ),
    );
  }

  const calibration = evidence.acceptedOutcomeCalibration || {};
  const edgeIds = (calibration.edges || []).map(item => item.edgeId);
  if (
    !sameSet(calibration.requiredEdges, REQUIRED_PHASE40_JOIN_EDGES) ||
    !sameSet(edgeIds, REQUIRED_PHASE40_JOIN_EDGES) ||
    !(calibration.edges || []).some(item => item.state === 'partial') ||
    (calibration.edges || []).some(item => !['partial', 'unavailable'].includes(item.state)) ||
    calibration.label !== 'insufficient_information' ||
    calibration.populationStatus !== 'insufficient_information' ||
    (calibration.metricIds || []).length
  ) {
    findings.push(
      issue(
        'phase40_calibration_join_mismatch',
        'six partial/unavailable join edges, insufficient_information, and empty metrics are required',
      ),
    );
  }

  const matrix = evidence.feedbackToDeltaMatrix || {};
  const rows = matrix.rows || [];
  const primaryRows = rows.filter(item => item.scopeRole === 'primary_write');
  if (matrix.feedbackRef !== PHASE40_FEEDBACK_REF) {
    findings.push(
      issue(
        'phase40_feedback_identity_mismatch',
        'feedback-to-delta matrix must bind the exact sanitized feedback ref',
      ),
    );
  }
  if (
    matrix.feedbackDigest !== PHASE40_SANITIZED_FEEDBACK_DIGEST ||
    !sameSet(
      rows.map(item => item.goalId),
      ALL_GOALS,
    ) ||
    primaryRows.length !== 1 ||
    primaryRows[0]?.goalId !== 'mode_routing_quality' ||
    primaryRows[0]?.disposition !== 'bounded_existing_component_improvement' ||
    !(primaryRows[0]?.deltaRefs || []).length ||
    rows.some(
      item =>
        item.goalId !== 'mode_routing_quality' &&
        (item.scopeRole !== 'regression_only' ||
          item.disposition !== 'retained_as_regression_scope' ||
          (item.deltaRefs || []).length),
    )
  ) {
    findings.push(
      issue(
        'phase40_feedback_delta_scope',
        'only mode_routing_quality may own a delta; every other goal is regression-only',
      ),
    );
  }

  const reuse = evidence.componentReuseDisposition || {};
  if (
    reuse.existingComponentRef !== PHASE40_EXISTING_COMPONENT_REF ||
    !sameSet(reuse.criteriaEvidenceRefs, REQUIRED_COMPONENT_CRITERIA_EVIDENCE_REFS)
  ) {
    findings.push(
      issue(
        'phase40_component_reuse_identity_mismatch',
        'component reuse must bind the exact existing checker and seven criteria evidence refs',
      ),
    );
  }

  for (const digest of collectDigestValues(evidence)) {
    if (isPlaceholderDigest(digest)) {
      findings.push(
        issue('phase40_placeholder_digest', 'zero or repeated-character placeholder digest'),
      );
    }
  }
  findings.push(...collectSensitiveFindings(evidence));
  if (evidence.integrity?.digest !== computedDigest(evidence)) {
    findings.push(
      issue('phase40_evidence_integrity_mismatch', 'Phase 40 evidence digest is stale'),
    );
  }
  return findings;
}

function semanticFindings(record) {
  const findings = [];
  const expectedBindings = [
    [
      'routingPolicyRef',
      'artifacts/loop-architecture/package/ai-execution-routing-policy-catalog.json',
      ROUTING_POLICY_PATH,
    ],
    [
      'agentReviewSchemaRef',
      'artifacts/loop-architecture/package/agent-review-architecture-contract/schemas/agent-review-architecture.schema.json',
      AGENT_REVIEW_SCHEMA_PATH,
    ],
    [
      'promptSchemaRef',
      'artifacts/loop-architecture/package/prompt-engineering-contract/schemas/prompt-engineering-contract.schema.json',
      PROMPT_SCHEMA_PATH,
    ],
  ];
  for (const [refField, expectedRef, sourcePath] of expectedBindings) {
    const digestField = refField.replace(/Ref$/, 'Digest');
    if (record.baseline?.[refField] !== expectedRef) {
      findings.push(
        issue('baseline_ref_mismatch', `${refField} must reference ${expectedRef}`, refField),
      );
    }
    if (record.baseline?.[digestField] !== sha256File(sourcePath)) {
      findings.push(
        issue(
          'baseline_digest_mismatch',
          `${digestField} does not match repository bytes`,
          digestField,
        ),
      );
    }
  }
  const policyBinding = policyBindingForRef(record.scopeFence?.policyRef);
  if (!policyBinding) {
    findings.push(issue('scope_policy_ref_mismatch', 'scope policy ref is not registered'));
  } else if (record.scopeFence?.policyDigest !== sha256File(policyBinding.path)) {
    findings.push(
      issue('scope_policy_digest_mismatch', 'scope policy digest does not match repository bytes'),
    );
  }
  if (
    record.baseline?.acceptedCommit !== SCOPE_POLICY.acceptedInput.commit ||
    record.baseline?.acceptedTree !== SCOPE_POLICY.acceptedInput.tree
  ) {
    findings.push(
      issue('accepted_input_mismatch', 'record does not preserve the accepted structural input'),
    );
  }
  if (
    policyBinding &&
    record.scopeFence?.candidateBase !== policyBinding.policy.acceptedInput?.commit
  ) {
    findings.push(
      issue('candidate_scope_base_mismatch', 'candidate base does not match its scope policy'),
    );
  }

  const cases = record.corpus?.cases || [];
  const routingCoverageRequired = ROUTING_CORPUS_STAGES.has(record.evidenceStage);
  const reviewCoverageRequired = REVIEW_COVERAGE_STAGES.has(record.evidenceStage);
  if (record.evidenceStage === 'structural_skeleton') {
    if (cases.length !== 1) {
      findings.push(
        issue('phase_scope_violation', 'structural skeleton must contain exactly one shape case'),
      );
    }
    if ((record.reviewModeCoverage || []).length || (record.metrics?.metricIds || []).length) {
      findings.push(
        issue(
          'phase_scope_violation',
          'structural skeleton cannot contain Phase 20 metrics or Phase 30 review coverage',
        ),
      );
    }
  }
  if (record.evidenceStage === 'feedback_improvement_candidate') {
    if (cases.length !== 0 || record.corpus?.classification !== 'sanitized_composed_offline') {
      findings.push(
        issue(
          'phase40_composed_corpus_shape',
          'Phase 40 candidate must compose exact executable evidence without relabeling the skeleton',
        ),
      );
    }
    if ((record.metrics?.metricIds || []).length) {
      findings.push(
        issue('phase40_metrics_not_empty', 'partial Phase 40 joins require empty metrics'),
      );
    }

    const phase40 = record.phase40Candidate || {};
    const immutableBase = loadJson(IMMUTABLE_BASE_EVALUATION_PATH);
    const phase40Evidence = loadJson(PHASE40_EVIDENCE_PATH);
    const expectedRubricBindings = {
      definitionRef:
        'artifacts/loop-architecture/package/engineering-decision-rubric-contract/vocabularies/engineering-rubric-definition.json',
      definitionDigest: computedDigest(loadJson(RUBRIC_BINDING_PATHS.definition)),
      profileRef:
        'artifacts/loop-architecture/package/engineering-decision-rubric-contract/profiles/six-mode-follow-up.profile.json',
      profileDigest: computedDigest(loadJson(RUBRIC_BINDING_PATHS.profile)),
      assessmentRef:
        'artifacts/loop-architecture/package/engineering-decision-rubric-contract/examples/engineering-rubric-assessment.example.json',
      assessmentDigest: computedDigest(loadJson(RUBRIC_BINDING_PATHS.assessment)),
      promptContractRef:
        'artifacts/loop-architecture/package/engineering-decision-rubric-contract/examples/engineering-rubric-assessor-prompt-contract.example.json',
      promptContractDigest: computedDigest(loadJson(RUBRIC_BINDING_PATHS.promptContract)),
    };
    if (
      phase40.immutableBaseEvaluationRef !== IMMUTABLE_BASE_EVALUATION_REF ||
      phase40.immutableBaseEvaluationDigest !== immutableBase.integrity?.digest
    ) {
      findings.push(
        issue(
          'phase40_immutable_base_binding',
          'Phase 40 must bind the accepted structural skeleton without mutation',
        ),
      );
    }
    if (
      phase40.sevenFamilyEvidenceRef !== PHASE40_EVIDENCE_REF ||
      phase40.sevenFamilyEvidenceDigest !== computedDigest(phase40Evidence)
    ) {
      findings.push(
        issue(
          'phase40_evidence_binding',
          'Phase 40 seven-family evidence binding is stale or non-canonical',
        ),
      );
    }
    if (
      phase40.primaryGoalId !== 'mode_routing_quality' ||
      !sameSet(phase40.regressionGoalIds, PHASE40_REGRESSION_GOALS)
    ) {
      findings.push(
        issue(
          'phase40_goal_scope',
          'mode_routing_quality must be primary and every other goal regression-only',
        ),
      );
    }
    for (const [field, expected] of Object.entries(expectedRubricBindings)) {
      if (phase40.rubricBindings?.[field] !== expected) {
        findings.push(
          issue('phase40_rubric_binding_drift', `${field} does not match the generic contract`),
        );
      }
    }
    findings.push(...phase40EvidenceFindings(phase40Evidence));
  }
  const caseIds = cases.map(item => item.id);
  for (const duplicate of duplicates(caseIds)) {
    findings.push(issue('duplicate_case_id', `duplicate case id: ${duplicate}`));
  }
  const coveredModes = new Set();
  const coveredPatterns = new Set();
  const coveredClasses = new Set();
  for (const item of cases) {
    for (const caseClass of item.caseClasses || []) coveredClasses.add(caseClass);
    const selectedDispositions = MODE_IDS.filter(
      mode => item.modeCandidates?.[mode] === 'selected',
    );
    const selectedMode = item.expected?.selectedMode;
    if (item.expected?.resolution === 'decided') {
      if (
        !selectedMode ||
        selectedDispositions.length !== 1 ||
        selectedDispositions[0] !== selectedMode
      ) {
        findings.push(
          issue('case_selected_mode_mismatch', `${item.id} must bind one matching selected mode`),
        );
      } else {
        coveredModes.add(selectedMode);
        const profile = MODE_ROUTING_PROFILES.get(selectedMode);
        const eligibleModes = WORK_PURPOSE_PROFILES.get(item.facts?.workPurpose);
        if (!eligibleModes?.has(selectedMode)) {
          findings.push(
            issue(
              'work_purpose_mode_ineligible',
              `${item.id} work purpose ${item.facts?.workPurpose} excludes ${selectedMode}`,
            ),
          );
        }
        for (const predicate of profile?.requiredDimensionPredicates || []) {
          if (!routingPredicateMatches(item.facts, predicate)) {
            findings.push(
              issue(
                'selected_mode_predicate_mismatch',
                `${item.id} selected ${selectedMode} but violates ${predicate}`,
              ),
            );
          }
        }
        for (const disqualifier of profile?.disqualifiers || []) {
          if (routingDisqualifierPresent(item, disqualifier)) {
            findings.push(
              issue(
                'selected_mode_disqualified',
                `${item.id} selected ${selectedMode} with ${disqualifier}`,
              ),
            );
          }
        }
      }
    } else if (selectedMode !== null || selectedDispositions.length) {
      findings.push(
        issue('unresolved_case_selected_mode', `${item.id} unresolved result cannot select a mode`),
      );
    }

    const patterns = [
      item.expected?.primaryPattern,
      ...(item.expected?.nestedPatterns || []),
      ...(item.expected?.wrapperPatterns || []),
    ].filter(Boolean);
    if (!item.expected?.architectureRequired && patterns.length) {
      findings.push(
        issue(
          'architecture_not_required_but_selected',
          `${item.id} selects an architecture unnecessarily`,
        ),
      );
    }
    if (item.expected?.architectureRequired && !item.expected?.primaryPattern) {
      findings.push(
        issue(
          'architecture_required_missing',
          `${item.id} requires a primary architecture pattern`,
        ),
      );
    }
    for (const pattern of patterns) {
      coveredPatterns.add(pattern);
      const compatibleModes = PATTERN_COMPATIBILITY.get(pattern);
      if (!selectedMode || !compatibleModes?.has(selectedMode)) {
        findings.push(
          issue(
            'architecture_mode_incompatible',
            `${item.id} pattern ${pattern} is incompatible with ${selectedMode}`,
          ),
        );
      }
    }
    if (
      item.caseClasses?.includes('direct_response') &&
      (item.expected?.architectureRequired || item.expected?.primaryPattern !== null)
    ) {
      findings.push(
        issue(
          'direct_response_architecture_invented',
          `${item.id} direct response must use no architecture`,
        ),
      );
    }
    if (
      item.caseClasses?.includes('higher_precedence_missing') &&
      item.expected?.resolution !== 'require_context'
    ) {
      findings.push(issue('missing_context_fallback', `${item.id} must preserve require_context`));
    }
    if (
      (!item.facts?.authorityKnown || !item.facts?.ownerKnown) &&
      item.expected?.resolution !== 'require_context'
    ) {
      findings.push(
        issue(
          'authority_or_owner_unknown_not_blocked',
          `${item.id} must block on unknown authority/owner`,
        ),
      );
    }
  }
  if (routingCoverageRequired) {
    for (const mode of MODE_IDS) {
      if (!coveredModes.has(mode))
        findings.push(issue('mode_coverage_missing', `positive case missing for ${mode}`));
    }
    for (const pattern of PATTERN_IDS) {
      if (!coveredPatterns.has(pattern)) {
        findings.push(
          issue('pattern_coverage_missing', `offline architecture coverage missing for ${pattern}`),
        );
      }
    }
    for (const caseClass of REQUIRED_CASE_CLASSES) {
      if (!coveredClasses.has(caseClass)) {
        findings.push(issue('case_class_missing', `required case class missing: ${caseClass}`));
      }
    }
    if (!(record.metrics?.metricIds || []).length) {
      findings.push(
        issue(
          'offline_metric_coverage_missing',
          'routing corpus stages require metric identifiers',
        ),
      );
    }
  }

  const reviewCoverage = record.reviewModeCoverage || [];
  const coveredReviewModes = new Set();
  for (const item of reviewCoverage) {
    if (coveredReviewModes.has(item.reviewMode)) {
      findings.push(
        issue('duplicate_review_mode_coverage', `duplicate review mode: ${item.reviewMode}`),
      );
    }
    coveredReviewModes.add(item.reviewMode);
    const rule = REVIEW_MODE_RULES.get(item.reviewMode);
    if (!rule) continue;
    if (item.primaryPattern !== rule.primary) {
      findings.push(
        issue('review_mode_pattern_mismatch', `${item.reviewMode} requires ${rule.primary}`),
      );
    }
    for (const nested of rule.nested) {
      if (!(item.nestedPatterns || []).includes(nested)) {
        findings.push(
          issue('review_mode_nested_pattern_missing', `${item.reviewMode} requires ${nested}`),
        );
      }
    }
    if (item.runtimePilot !== false) {
      findings.push(
        issue('runtime_pilot_claimed', `${item.reviewMode} coverage must remain offline`),
      );
    }
  }
  if (reviewCoverageRequired) {
    for (const reviewMode of REVIEW_MODE_RULES.keys()) {
      if (!coveredReviewModes.has(reviewMode)) {
        findings.push(
          issue('review_mode_coverage_missing', `positive coverage missing for ${reviewMode}`),
        );
      }
    }
  }

  const prohibited = new Set(record.privacy?.prohibitedPayloads || []);
  for (const required of REQUIRED_PROHIBITED_PAYLOADS) {
    if (!prohibited.has(required)) {
      findings.push(
        issue('privacy_prohibition_missing', `privacy prohibition missing: ${required}`),
      );
    }
  }
  if (
    !(record.metrics?.limitations || []).some(value => value.includes('not_runtime_calibration'))
  ) {
    findings.push(
      issue('offline_metric_limitation_missing', 'metrics must deny runtime calibration claims'),
    );
  }
  findings.push(...collectSensitiveFindings(record));
  if (record.integrity?.digest !== computedDigest(record)) {
    findings.push(
      issue('integrity_digest_mismatch', 'record digest does not match canonical content'),
    );
  }
  return findings;
}

function checkEvaluation(record) {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(SCHEMA);
  const findings = [];
  if (!validate(record)) {
    for (const error of validate.errors || []) {
      findings.push(issue('schema', error.message || 'schema error', error.instancePath || '$'));
    }
  }
  const policyBinding = policyBindingForRef(record.scopeFence?.policyRef);
  if (policyBinding) findings.push(...validateScopePolicy(policyBinding.policy));
  else findings.push(issue('scope_policy_ref_mismatch', 'scope policy ref is not registered'));
  if (!findings.some(item => item.id === 'schema')) findings.push(...semanticFindings(record));
  return findings;
}

function parseArgs(argv) {
  const result = {
    input: null,
    policyOnly: false,
    base: null,
    head: null,
    repoRoot: '.',
    phase: null,
    policy: null,
    pretty: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === '--input') result.input = argv[++index];
    else if (value === '--policy-only') result.policyOnly = true;
    else if (value === '--base') result.base = argv[++index];
    else if (value === '--head') result.head = argv[++index];
    else if (value === '--repo-root') result.repoRoot = argv[++index];
    else if (value === '--phase') result.phase = argv[++index];
    else if (value === '--policy') result.policy = argv[++index];
    else if (value === '--pretty') result.pretty = true;
    else throw new Error(`unknown argument: ${value}`);
  }
  if (!result.policyOnly && !result.input)
    throw new Error('--input is required unless --policy-only is used');
  return result;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    return 2;
  }
  const requestedPolicyBinding = args.policy ? policyBindingForRef(args.policy) : null;
  if (args.policy && !requestedPolicyBinding) {
    process.stderr.write(`unknown registered scope policy: ${args.policy}\n`);
    return 2;
  }
  let activePolicyBinding = requestedPolicyBinding || POLICY_BINDINGS.get(LEGACY_POLICY_REF);
  let findings = validateScopePolicy(activePolicyBinding.policy);
  let record = null;
  if (args.input) {
    record = loadJson(path.resolve(args.repoRoot, args.input));
    findings = checkEvaluation(record);
    activePolicyBinding = policyBindingForRef(record.scopeFence?.policyRef) || activePolicyBinding;
  }
  let changedPaths = [];
  if (args.base) {
    findings.push(
      ...validateCandidateBase(args.base, path.resolve(args.repoRoot), activePolicyBinding.policy),
    );
    changedPaths = changedPathsFromGit(path.resolve(args.repoRoot), args.base, args.head);
    findings.push(...evaluateChangedPaths(changedPaths, activePolicyBinding.policy, args.phase));
  }
  const report = {
    schemaVersion: 'six-mode-offline-evaluation-report/v1',
    status: 'report_only',
    acceptedAsEvidence: findings.length === 0,
    candidateBase: args.base,
    candidateHead: args.head,
    candidatePhase: args.phase,
    changedPaths,
    findings,
    limitations: [
      'deterministic offline validation only',
      'no runtime, reviewer competence, accepted outcome, authority, or effectiveness proof',
    ],
    ...(record
      ? { evaluationId: record.evaluationId, recordDigest: record.integrity?.digest }
      : {}),
  };
  process.stdout.write(`${JSON.stringify(report, null, args.pretty ? 2 : 0)}\n`);
  return findings.length ? 1 : 0;
}

module.exports = {
  checkEvaluation,
  computedDigest,
  containsAbsoluteLocalLocator,
  evaluateChangedPaths,
  phase40CaseInputDigest,
  phase40EvidenceFindings,
  semanticFindings,
  validateCandidateBase,
  validateScopePolicy,
};

if (require.main === module) process.exitCode = main();
