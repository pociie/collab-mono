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
const POLICY_PATH = path.join(PACKAGE, 'vocabularies/non-runtime-scope-policy.json');
const ROUTING_POLICY_PATH = path.resolve(PACKAGE, '../ai-execution-routing-policy-catalog.json');
const AGENT_REVIEW_SCHEMA_PATH = path.resolve(
  PACKAGE,
  '../agent-review-architecture-contract/schemas/agent-review-architecture.schema.json',
);
const PROMPT_SCHEMA_PATH = path.resolve(
  PACKAGE,
  '../prompt-engineering-contract/schemas/prompt-engineering-contract.schema.json',
);

const SCHEMA = loadJson(SCHEMA_PATH);
const SCOPE_POLICY = loadJson(POLICY_PATH);
const ROUTING_POLICY = loadJson(ROUTING_POLICY_PATH);
const MODE_IDS = (ROUTING_POLICY.modeRoutingProfiles || []).map(profile => profile.id);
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

function computedDigest(record) {
  const copy = JSON.parse(JSON.stringify(record));
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.digest;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonicalize(copy)))
    .digest('hex')}`;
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

function validateScopePolicy(policy = SCOPE_POLICY) {
  const findings = [];
  if (policy.kind !== 'non-runtime-scope-policy/v1' || policy.schemaVersion !== 1) {
    findings.push(issue('scope_policy_identity', 'scope policy identity/version is invalid'));
  }
  if (policy.authorityEffect !== 'none') {
    findings.push(issue('scope_policy_authority', 'scope policy must have no authority effect'));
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
  return findings;
}

function evaluateChangedPaths(changedPaths, policy = SCOPE_POLICY) {
  const findings = [];
  for (const changedPath of changedPaths) {
    const denied =
      (policy.deniedExactPaths || []).includes(changedPath) ||
      (policy.deniedPathPrefixes || []).some(prefix => changedPath.startsWith(prefix));
    if (denied) {
      findings.push(issue('runtime_or_denied_path_changed', `denied path changed: ${changedPath}`));
      continue;
    }
    const allowed =
      (policy.allowedExactPaths || []).includes(changedPath) ||
      (policy.allowedPathPrefixes || []).some(prefix => changedPath.startsWith(prefix));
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

function collectSensitiveFindings(value, currentPath = '$', findings = []) {
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      collectSensitiveFindings(item, `${currentPath}[${index}]`, findings),
    );
    return findings;
  }
  if (!value || typeof value !== 'object') {
    if (typeof value === 'string' && /^\/(Users|home|private|tmp)\//.test(value)) {
      findings.push(issue('absolute_local_path', 'absolute local path is prohibited', currentPath));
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
  const expectedPolicyRef =
    'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/vocabularies/non-runtime-scope-policy.json';
  if (record.scopeFence?.policyRef !== expectedPolicyRef) {
    findings.push(issue('scope_policy_ref_mismatch', 'scope policy ref is not canonical'));
  }
  if (record.scopeFence?.policyDigest !== sha256File(POLICY_PATH)) {
    findings.push(
      issue('scope_policy_digest_mismatch', 'scope policy digest does not match repository bytes'),
    );
  }
  if (
    record.baseline?.acceptedCommit !== SCOPE_POLICY.acceptedInput.commit ||
    record.scopeFence?.candidateBase !== SCOPE_POLICY.acceptedInput.commit ||
    record.baseline?.acceptedTree !== SCOPE_POLICY.acceptedInput.tree
  ) {
    findings.push(
      issue('accepted_input_mismatch', 'record does not match the scope policy accepted input'),
    );
  }

  const cases = record.corpus?.cases || [];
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
  for (const reviewMode of REVIEW_MODE_RULES.keys()) {
    if (!coveredReviewModes.has(reviewMode)) {
      findings.push(
        issue('review_mode_coverage_missing', `positive coverage missing for ${reviewMode}`),
      );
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
  findings.push(...validateScopePolicy());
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
    pretty: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === '--input') result.input = argv[++index];
    else if (value === '--policy-only') result.policyOnly = true;
    else if (value === '--base') result.base = argv[++index];
    else if (value === '--head') result.head = argv[++index];
    else if (value === '--repo-root') result.repoRoot = argv[++index];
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
  let findings = validateScopePolicy();
  let record = null;
  if (args.input) {
    record = loadJson(path.resolve(args.repoRoot, args.input));
    findings = checkEvaluation(record);
  }
  let changedPaths = [];
  if (args.base) {
    changedPaths = changedPathsFromGit(path.resolve(args.repoRoot), args.base, args.head);
    findings.push(...evaluateChangedPaths(changedPaths));
  }
  const report = {
    schemaVersion: 'six-mode-offline-evaluation-report/v1',
    status: 'report_only',
    acceptedAsEvidence: findings.length === 0,
    candidateBase: args.base,
    candidateHead: args.head,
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

if (require.main === module) process.exitCode = main();

module.exports = {
  checkEvaluation,
  computedDigest,
  evaluateChangedPaths,
  semanticFindings,
  validateScopePolicy,
};
