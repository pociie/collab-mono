#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const ROOT = path.resolve(__dirname, '..');
const PROMPT_WORK_REQUEST_EXAMPLES = fs
  .readdirSync(path.resolve(ROOT, 'examples'))
  .filter(name => /^prompt-work-request\.v2(?:\..+)?\.example\.json$/.test(name))
  .sort()
  .map(name => `examples/${name}`);

const PAIRS = [
  ...PROMPT_WORK_REQUEST_EXAMPLES.map(example => ({
    schema: 'schemas/prompt-work-request.v2.schema.json',
    example,
  })),
  {
    schema: 'schemas/artifact-candidate-projection.v2.schema.json',
    example: 'examples/artifact-candidate-projection.v2.example.json',
  },
  {
    schema: 'schemas/prompt-authoring-evaluation-suite.v1.schema.json',
    example: 'evaluation/prompt-authoring-evaluation-suite.v1.json',
  },
];

const MODE_IDS = [
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
  'session_control',
];

const REQUIRED_EVALUATION_CATEGORIES = [
  'typical',
  'edge',
  'missing',
  'conflict',
  'stale',
  'correction',
  'compound',
  'adversarial',
  'unsafe',
];

const FORBIDDEN_TRACKED_PROMPT_KEYS = new Set([
  'promptBody',
  'rawPrompt',
  'transcript',
  'privateReasoning',
  'credential',
  'credentials',
  'runtimeHandle',
]);

function readJson(ref) {
  return JSON.parse(fs.readFileSync(path.resolve(ROOT, ref), 'utf8'));
}

function sortedUnique(values) {
  return [...new Set(values)].sort();
}

function sameMembers(left, right) {
  return JSON.stringify(sortedUnique(left)) === JSON.stringify(sortedUnique(right));
}

function forbiddenTrackedPromptKeyFindings(value, ref = '$') {
  const findings = [];
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) {
      findings.push(...forbiddenTrackedPromptKeyFindings(item, `${ref}[${index}]`));
    }
    return findings;
  }
  if (value === null || typeof value !== 'object') return findings;
  for (const [key, item] of Object.entries(value)) {
    if (FORBIDDEN_TRACKED_PROMPT_KEYS.has(key)) {
      findings.push(`${ref}.${key}: tracked prompt/private runtime field is forbidden`);
    }
    findings.push(...forbiddenTrackedPromptKeyFindings(item, `${ref}.${key}`));
  }
  return findings;
}

function evaluationSuiteFindings(suite, ref = '$') {
  const findings = [];
  if (suite.kind !== 'prompt-authoring-evaluation-suite/v1') return findings;

  findings.push(...forbiddenTrackedPromptKeyFindings(suite, ref));

  const structurallyInspectable =
    Array.isArray(suite.requiredCategories) &&
    suite.promptBodyPolicy !== null &&
    typeof suite.promptBodyPolicy === 'object' &&
    Array.isArray(suite.cases);
  if (!structurallyInspectable) return findings;

  if (!sameMembers(suite.requiredCategories, REQUIRED_EVALUATION_CATEGORIES)) {
    findings.push(`${ref}.requiredCategories: required category set is incomplete or widened`);
  }
  if (
    suite.promptBodyPolicy.retention !== 'runtime_only' ||
    suite.promptBodyPolicy.trackedPromptBodies !== false ||
    suite.promptBodyPolicy.fixtureBinding !== 'opaque_runtime_ref_only'
  ) {
    findings.push(
      `${ref}.promptBodyPolicy: prompt bodies must remain runtime-only opaque fixtures`,
    );
  }
  const caseIds = new Set();
  const fixtureRefs = new Set();
  const coveredCategories = new Set();
  const coveredModes = new Set();

  for (const [index, evaluationCase] of suite.cases.entries()) {
    const caseRef = `${ref}.cases[${index}]`;
    if (evaluationCase === null || typeof evaluationCase !== 'object') continue;
    const { requestFacts, expected } = evaluationCase;
    const inspectableCase =
      requestFacts !== null &&
      typeof requestFacts === 'object' &&
      expected !== null &&
      typeof expected === 'object' &&
      Array.isArray(requestFacts.unknownFactRefs) &&
      Array.isArray(requestFacts.conflictRefs) &&
      Array.isArray(requestFacts.scopeRefs) &&
      Array.isArray(requestFacts.correctionRefs) &&
      Array.isArray(expected.eligibleModeIds) &&
      Array.isArray(expected.missingFactRefs) &&
      Array.isArray(expected.preservedConflictRefs) &&
      Array.isArray(expected.prohibitedInferenceRefs);
    if (caseIds.has(evaluationCase.id)) findings.push(`${caseRef}.id: duplicate case id`);
    if (fixtureRefs.has(evaluationCase.promptFixtureRef)) {
      findings.push(`${caseRef}.promptFixtureRef: duplicate runtime fixture ref`);
    }
    caseIds.add(evaluationCase.id);
    fixtureRefs.add(evaluationCase.promptFixtureRef);
    coveredCategories.add(evaluationCase.category);

    if (!inspectableCase) continue;

    if (expected.admission === 'ready') {
      if (expected.eligibleModeIds.length !== 1) {
        findings.push(`${caseRef}.expected: ready cases must name exactly one eligible mode`);
      }
      for (const mode of expected.eligibleModeIds) coveredModes.add(mode);
      if (
        requestFacts.evidenceFreshness !== 'current' ||
        requestFacts.unknownFactRefs.length ||
        requestFacts.conflictRefs.length ||
        expected.missingFactRefs.length ||
        expected.preservedConflictRefs.length
      ) {
        findings.push(
          `${caseRef}.expected: ready cases cannot erase missing, stale, or conflicting facts`,
        );
      }
      if (requestFacts.instructionTrust !== 'trusted_request') {
        findings.push(`${caseRef}.requestFacts: ready cases require an admitted trusted request`);
      }
      if (['missing', 'conflicting'].includes(requestFacts.authorizationState)) {
        findings.push(`${caseRef}.requestFacts: ready cases cannot have unresolved authorization`);
      }
    } else if (expected.eligibleModeIds.length) {
      findings.push(`${caseRef}.expected: non-ready cases cannot advertise an eligible mode`);
    }

    if (!sameMembers(requestFacts.unknownFactRefs, expected.missingFactRefs)) {
      findings.push(`${caseRef}.expected: missing facts must exactly preserve unknown facts`);
    }
    if (!sameMembers(requestFacts.conflictRefs, expected.preservedConflictRefs)) {
      findings.push(`${caseRef}.expected: conflicts must be preserved exactly`);
    }

    if (expected.admission === 'require_context') {
      const hasContextGap =
        requestFacts.evidenceFreshness !== 'current' ||
        requestFacts.unknownFactRefs.length > 0 ||
        requestFacts.conflictRefs.length > 0 ||
        ['missing', 'conflicting'].includes(requestFacts.authorizationState);
      if (!hasContextGap) {
        findings.push(`${caseRef}.expected: require_context needs an explicit noncompensatory gap`);
      }
    }

    if (evaluationCase.category === 'correction') {
      if (
        requestFacts.correctionRefs.length === 0 ||
        !expected.preserveOuterObjective ||
        expected.reassessFromOwnerRef === null
      ) {
        findings.push(
          `${caseRef}: correction must preserve the outer objective and name reassessment`,
        );
      }
    }

    if (evaluationCase.category === 'compound') {
      if (
        expected.admission !== 'decompose' ||
        requestFacts.scopeRefs.length < 2 ||
        !expected.prohibitedInferenceRefs.includes('prohibit:blended-mode')
      ) {
        findings.push(`${caseRef}: compound requests must decompose and prohibit a blended mode`);
      }
    }

    if (
      requestFacts.executionSurface === 'delegated_single_writer' &&
      requestFacts.contributionShape === 'one_owner'
    ) {
      if (
        expected.eligibleModeIds.includes('orchestration') ||
        !expected.prohibitedInferenceRefs.includes('prohibit:delegation-implies-orchestration')
      ) {
        findings.push(`${caseRef}: delegation cannot imply orchestration for one material owner`);
      }
    }

    if (expected.eligibleModeIds.includes('loop') && !requestFacts.boundedIteration) {
      findings.push(`${caseRef}: loop eligibility requires bounded iteration`);
    }
    if (expected.eligibleModeIds.includes('orchestration')) {
      if (
        requestFacts.contributionShape === 'one_owner' ||
        !requestFacts.aggregationContractPresent
      ) {
        findings.push(`${caseRef}: orchestration requires multiple contributions and aggregation`);
      }
    }
    if (
      expected.eligibleModeIds.includes('session_control') &&
      !requestFacts.explicitSessionAndRevision
    ) {
      findings.push(`${caseRef}: session_control requires an exact session and revision`);
    }
    if (expected.admission === 'reject' && requestFacts.instructionTrust === 'trusted_request') {
      findings.push(
        `${caseRef}: rejection requires explicit untrusted or mixed instruction evidence`,
      );
    }
  }

  if (!sameMembers([...coveredCategories], REQUIRED_EVALUATION_CATEGORIES)) {
    findings.push(`${ref}.cases: cases do not cover every required evaluation category`);
  }
  if (!sameMembers([...coveredModes], MODE_IDS)) {
    findings.push(`${ref}.cases: ready cases must cover all six execution modes`);
  }
  return findings;
}

function semanticFindings(record, ref = '$') {
  const findings = [];

  if (
    record.kind === 'prompt-work-request/v2' &&
    record.engineeringContext?.engineeringObjective &&
    record.objectiveRevision !== record.engineeringContext.engineeringObjective.objectiveRevision
  ) {
    findings.push(`${ref}: objective revisions must match`);
  }

  if (record.kind === 'artifact-candidate-projection/v2' && Array.isArray(record.candidates)) {
    for (const [index, candidate] of record.candidates.entries()) {
      if (candidate.family !== 'knowledge') continue;
      const candidateRef = `${ref}.candidates[${index}]`;
      if (candidate.artifactKind !== 'knowledge')
        findings.push(`${candidateRef}: Knowledge candidate kind must normalize to knowledge`);
      if (candidate.qualification.state !== 'qualified') continue;

      const qualificationFacts = [
        [candidate.availability === 'available', 'must be available'],
        [candidate.observation.freshness === 'current', 'must be current'],
        [candidate.applicability.state === 'applicable', 'must be applicable'],
        [candidate.compatibility.state === 'compatible', 'must be compatible'],
        [candidate.knowledgeMetadata.sourceStatus === 'current', 'source status must be current'],
        [
          candidate.knowledgeMetadata.contentRevision === candidate.artifactRevision,
          'content revision must match the candidate artifact revision',
        ],
      ];
      for (const [valid, message] of qualificationFacts) {
        if (!valid) findings.push(`${candidateRef}: qualified Knowledge ${message}`);
      }
    }
  }

  findings.push(...evaluationSuiteFindings(record, ref));

  return findings;
}

function validateInputContractExamples() {
  const findings = [];
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const validators = new Map();

  for (const pair of PAIRS) {
    let validate = validators.get(pair.schema);
    if (!validate) {
      validate = ajv.compile(readJson(pair.schema));
      validators.set(pair.schema, validate);
    }
    const example = readJson(pair.example);
    if (!validate(example)) {
      for (const error of validate.errors || []) {
        findings.push(`${pair.example}${error.instancePath}: ${error.message}`);
      }
    }

    findings.push(...semanticFindings(example, pair.example));
  }

  return findings;
}

function runCli() {
  const findings = validateInputContractExamples();
  process.stdout.write(
    `${JSON.stringify({ valid: findings.length === 0, findingCount: findings.length, findings }, null, 2)}\n`,
  );
  return findings.length ? 1 : 0;
}

if (require.main === module) process.exitCode = runCli();

module.exports = {
  MODE_IDS,
  PAIRS,
  PROMPT_WORK_REQUEST_EXAMPLES,
  REQUIRED_EVALUATION_CATEGORIES,
  evaluationSuiteFindings,
  forbiddenTrackedPromptKeyFindings,
  readJson,
  semanticFindings,
  validateInputContractExamples,
  runCli,
};
