#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');

const packageRoot = path.resolve(__dirname, '..');
const vocabulary = JSON.parse(
  fs.readFileSync(
    path.join(packageRoot, 'vocabularies/progressive-knowledge-acquisition-vocabulary.json'),
    'utf8',
  ),
);
const schemaDocument = JSON.parse(
  fs.readFileSync(
    path.join(packageRoot, 'schemas/progressive-knowledge-acquisition.schema.json'),
    'utf8',
  ),
);
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateSchema = ajv.compile(schemaDocument);

const allowedTopLevel = new Set([
  'schema',
  'id',
  'revision',
  'stage',
  'objective',
  'competencyQuestions',
  'knowledgeModel',
  'gaps',
  'researchTasks',
  'evidence',
  'claims',
  'rubricAssessment',
  'termination',
  'authorityEffect',
]);

const positiveAnchors = new Set(['supported', 'independently_verified']);
const unresolvedCoverage = new Set(['unexplored', 'partial', 'missing', 'blocked']);
const externalGapCoverage = new Set(['partial', 'missing', 'blocked']);
const forbiddenAggregateKeys =
  /^(?:score|scores|weight|weights|weightedScore|average|total|rating|rankSum)$/i;
const sensitiveText =
  /(?:\/Users\/|\bterm_[0-9a-f-]{12,}\b|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|\bgh[pousr]_[A-Za-z0-9_]{20,}\b)/i;

function validate(record) {
  const issues = [];
  const add = message => issues.push(message);

  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return ['record must be an object'];
  }
  if (!validateSchema(record)) {
    for (const error of validateSchema.errors || []) {
      add(`schema ${error.instancePath || '/'} ${error.message}`);
    }
  }
  for (const key of Object.keys(record)) {
    if (!allowedTopLevel.has(key)) add(`unknown top-level field ${key}`);
  }
  for (const key of allowedTopLevel) {
    if (!(key in record)) add(`missing top-level field ${key}`);
  }
  if (record.schema !== schemaDocument.title) add(`schema must be ${schemaDocument.title}`);
  if (record.authorityEffect !== 'none') add('authorityEffect must be none');
  if (!Number.isInteger(record.revision) || record.revision < 1)
    add('revision must be a positive integer');
  if (!vocabulary.researchStages.includes(record.stage))
    add(`unknown research stage ${record.stage}`);

  scanForbidden(record, '$', add);

  const questions = array(record.competencyQuestions, 'competencyQuestions', add);
  const nodes = array(record.knowledgeModel?.nodes, 'knowledgeModel.nodes', add);
  const relations = array(record.knowledgeModel?.relations, 'knowledgeModel.relations', add);
  const facets = array(record.knowledgeModel?.contextFacets, 'knowledgeModel.contextFacets', add);
  const revisions = array(record.knowledgeModel?.revisions, 'knowledgeModel.revisions', add);
  const gaps = array(record.gaps, 'gaps', add);
  const tasks = array(record.researchTasks, 'researchTasks', add);
  const evidence = array(record.evidence, 'evidence', add);
  const claims = array(record.claims, 'claims', add);
  const criteria = array(record.rubricAssessment?.criteria, 'rubricAssessment.criteria', add);

  if (!questions.length) add('at least one competency question is required');
  if (!nodes.length) add('at least one knowledge node is required');
  if (!criteria.length) add('at least one rubric criterion is required');

  const collections = [
    ['question', questions],
    ['node', nodes],
    ['relation', relations],
    ['facet', facets],
    ['revision', revisions],
    ['gap', gaps],
    ['task', tasks],
    ['evidence', evidence],
    ['claim', claims],
    ['criterion', criteria],
  ];
  const allIds = new Set();
  for (const [kind, values] of collections) {
    for (const value of values) {
      if (!value || typeof value !== 'object' || typeof value.id !== 'string') {
        add(`${kind} requires an id`);
        continue;
      }
      if (allIds.has(value.id)) add(`duplicate identity ${value.id}`);
      allIds.add(value.id);
    }
  }

  const questionIds = ids(questions);
  const nodeIds = ids(nodes);
  const facetIds = ids(facets);
  const gapIds = ids(gaps);
  const evidenceIds = ids(evidence);
  const claimIds = ids(claims);

  for (const question of questions) {
    enumField(
      question,
      'requiredDisclosureDepth',
      vocabulary.disclosureDepths,
      `question ${question.id}`,
      add,
    );
    enumArray(
      question,
      'requiredAbstractionLevels',
      vocabulary.abstractionLevels,
      `question ${question.id}`,
      add,
      true,
    );
    enumArray(
      question,
      'requiredContextFacetTypes',
      vocabulary.contextFacetTypes,
      `question ${question.id}`,
      add,
      false,
    );
    enumArray(
      question,
      'requiredEvidenceKinds',
      vocabulary.evidenceKinds,
      `question ${question.id}`,
      add,
      true,
    );
    enumField(question, 'coverage', vocabulary.coverageStates, `question ${question.id}`, add);
  }

  const nodeById = new Map(nodes.map(node => [node.id, node]));
  for (const node of nodes) {
    enumField(node, 'abstractionLevel', vocabulary.abstractionLevels, `node ${node.id}`, add);
    enumField(node, 'disclosureDepth', vocabulary.disclosureDepths, `node ${node.id}`, add);
    enumField(node, 'discoveryState', vocabulary.discoveryStates, `node ${node.id}`, add);
    enumField(node, 'coverage', vocabulary.coverageStates, `node ${node.id}`, add);
    enumField(node, 'evidenceState', vocabulary.evidenceStates, `node ${node.id}`, add);
    enumField(node, 'freshness', vocabulary.freshnessStates, `node ${node.id}`, add);
    enumField(node, 'scope', vocabulary.scopeStates, `node ${node.id}`, add);
    const allowedTypes = vocabulary.conceptTypesByAbstraction[node.abstractionLevel] || [];
    if (!allowedTypes.includes(node.conceptType)) {
      add(
        `node ${node.id} conceptType ${node.conceptType} is incompatible with ${node.abstractionLevel}`,
      );
    }
    refsResolve(node.contextFacetRefs, facetIds, `node ${node.id}.contextFacetRefs`, add);
    refsResolve(
      node.supportsQuestionRefs,
      questionIds,
      `node ${node.id}.supportsQuestionRefs`,
      add,
    );
  }
  for (const question of questions) {
    if (!nodes.some(node => (node.supportsQuestionRefs || []).includes(question.id)))
      add(`question ${question.id} has no supporting knowledge node`);
  }

  for (const facet of facets) {
    enumField(facet, 'type', vocabulary.contextFacetTypes, `facet ${facet.id}`, add);
    if (!Array.isArray(facet.sourceRefs) || facet.sourceRefs.length === 0)
      add(`facet ${facet.id} requires sourceRefs`);
    if (typeof facet.schemeRef !== 'string' || typeof facet.valueRef !== 'string')
      add(`facet ${facet.id} requires schemeRef and valueRef`);
    if (typeof facet.scopeNote !== 'string' || facet.scopeNote.trim().length < 8)
      add(`facet ${facet.id} requires a bounded scopeNote`);
    if (
      facet.type === 'cultural_linguistic' &&
      /\b(?:all people|universal property|inherent trait|always behaves?)\b/i.test(
        facet.scopeNote || '',
      )
    ) {
      add(`facet ${facet.id} contains an unsafe cultural generalization`);
    }
    if (
      facet.validFrom &&
      facet.validThrough &&
      Date.parse(facet.validFrom) > Date.parse(facet.validThrough)
    )
      add(`facet ${facet.id} validFrom is after validThrough`);
  }

  for (const relation of relations) {
    enumField(relation, 'type', vocabulary.relationTypes, `relation ${relation.id}`, add);
    enumField(relation, 'origin', vocabulary.relationOrigins, `relation ${relation.id}`, add);
    refsResolve(
      [relation.sourceNodeRef, relation.targetNodeRef],
      nodeIds,
      `relation ${relation.id} nodes`,
      add,
    );
    if (!Array.isArray(relation.evidenceRefs) || relation.evidenceRefs.length === 0)
      add(`relation ${relation.id} requires evidenceRefs`);
    refsResolve(relation.evidenceRefs, evidenceIds, `relation ${relation.id}.evidenceRefs`, add);
    if (!Array.isArray(relation.sourceRefs) || relation.sourceRefs.length === 0)
      add(`relation ${relation.id} requires sourceRefs`);
    if (relation.sourceNodeRef === relation.targetNodeRef)
      add(`relation ${relation.id} cannot be self-referential`);
    if (relation.type === 'is_a') {
      const source = nodeById.get(relation.sourceNodeRef);
      const target = nodeById.get(relation.targetNodeRef);
      if (source && target && source.abstractionLevel !== target.abstractionLevel)
        add(`relation ${relation.id} is_a must remain inside one abstraction level`);
    }
  }

  for (const gap of gaps) {
    refsResolve(gap.questionRefs, questionIds, `gap ${gap.id}.questionRefs`, add);
    refsResolve(gap.nodeRefs, nodeIds, `gap ${gap.id}.nodeRefs`, add);
    enumField(gap, 'gapType', vocabulary.gapTypes, `gap ${gap.id}`, add);
    enumField(gap, 'coverage', vocabulary.coverageStates, `gap ${gap.id}`, add);
    enumField(gap, 'state', vocabulary.gapStates, `gap ${gap.id}`, add);
    enumField(gap, 'nextAction', vocabulary.nextActions, `gap ${gap.id}`, add);
    enumArray(gap, 'requiredEvidenceKinds', vocabulary.evidenceKinds, `gap ${gap.id}`, add, true);
    for (const field of [
      'decisionImpact',
      'uncertainty',
      'dependencyImportance',
      'freshnessRisk',
      'researchCost',
    ])
      enumField(gap, field, vocabulary.priorityOrdinals, `gap ${gap.id}`, add);
  }

  for (const task of tasks) {
    refsResolve(task.gapRefs, gapIds, `task ${task.id}.gapRefs`, add);
    enumField(task, 'stage', vocabulary.researchStages, `task ${task.id}`, add);
    enumField(task, 'researchScope', vocabulary.researchScopes, `task ${task.id}`, add);
    if (task.route?.pattern !== 'expert_pool')
      add(`task ${task.id} route pattern must be expert_pool`);
    const candidates = Array.isArray(task.route?.candidates) ? task.route.candidates : [];
    if (candidates.length < 2) add(`task ${task.id} expert_pool requires at least two candidates`);
    const selected = candidates.filter(candidate => candidate.selected === true);
    if (selected.length !== 1)
      add(`task ${task.id} expert_pool requires exactly one selected candidate`);
    const capabilities = new Set(candidates.map(candidate => candidate.capabilityRef));
    if (capabilities.size !== candidates.length)
      add(`task ${task.id} expert_pool candidates must be capability-distinct`);
    for (const candidate of candidates) {
      if (typeof candidate.reasonCode !== 'string' || !candidate.reasonCode.trim())
        add(`task ${task.id} candidate ${candidate.specialistRef} requires a reasonCode`);
    }
    if (typeof task.route?.selectedReason !== 'string' || !task.route.selectedReason.trim())
      add(`task ${task.id} requires selectedReason`);
    if (!task.route?.fallbackRef) add(`task ${task.id} requires fallbackRef`);
    if (task.researchScope !== 'local_only') {
      for (const gapRef of task.gapRefs || []) {
        const gap = gaps.find(item => item.id === gapRef);
        if (
          gap &&
          (!externalGapCoverage.has(gap.coverage) || gap.nextAction !== 'external_research')
        )
          add(`task ${task.id} external research is not justified by gap ${gapRef}`);
      }
    }
    const budget = task.budget || {};
    for (const field of ['maxRounds', 'maxSources', 'maxDocuments', 'maxTokens']) {
      if (!Number.isInteger(budget[field]) || budget[field] < 1)
        add(`task ${task.id} budget.${field} must be a positive integer`);
    }
  }

  for (const item of evidence) {
    enumField(item, 'sourceAuthority', vocabulary.sourceAuthorities, `evidence ${item.id}`, add);
    enumField(item, 'evidenceKind', vocabulary.evidenceKinds, `evidence ${item.id}`, add);
    refsResolve(item.supportsClaimRefs, claimIds, `evidence ${item.id}.supportsClaimRefs`, add);
    refsResolve(
      item.contradictsClaimRefs,
      claimIds,
      `evidence ${item.id}.contradictsClaimRefs`,
      add,
    );
    refsResolve(item.contextFacetRefs, facetIds, `evidence ${item.id}.contextFacetRefs`, add);
    if (!item.sourceRef || !item.sourceRevision || Number.isNaN(Date.parse(item.observedAt)))
      add(`evidence ${item.id} requires source identity, revision, and observedAt`);
  }

  for (const claim of claims) {
    refsResolve([claim.nodeRef], nodeIds, `claim ${claim.id}.nodeRef`, add);
    refsResolve(claim.evidenceRefs, evidenceIds, `claim ${claim.id}.evidenceRefs`, add);
    refsResolve(
      claim.counterevidenceRefs,
      evidenceIds,
      `claim ${claim.id}.counterevidenceRefs`,
      add,
    );
    refsResolve(claim.contextFacetRefs, facetIds, `claim ${claim.id}.contextFacetRefs`, add);
    enumField(claim, 'status', vocabulary.claimStates, `claim ${claim.id}`, add);
    if (!Array.isArray(claim.evidenceRefs) || claim.evidenceRefs.length === 0)
      add(`claim ${claim.id} requires evidenceRefs`);
  }

  for (const revision of revisions) {
    enumField(revision, 'kind', vocabulary.revisionKinds, `revision ${revision.id}`, add);
    refsResolve(
      revision.changedQuestionRefs,
      questionIds,
      `revision ${revision.id}.changedQuestionRefs`,
      add,
    );
    refsResolve(revision.evidenceRefs, evidenceIds, `revision ${revision.id}.evidenceRefs`, add);
    if (
      !Number.isInteger(revision.fromVersion) ||
      !Number.isInteger(revision.toVersion) ||
      revision.toVersion <= revision.fromVersion
    )
      add(`revision ${revision.id} requires an increasing version transition`);
    if (revision.toVersion > (record.knowledgeModel?.version || 0))
      add(`revision ${revision.id} exceeds the current model version`);
  }

  const rubricEvidenceIds = new Set([...evidenceIds, ...claimIds]);
  let mandatoryFailure = false;
  let qualifyingFailure = false;
  for (const criterion of criteria) {
    enumField(criterion, 'kind', vocabulary.rubricKinds, `criterion ${criterion.id}`, add);
    enumField(criterion, 'anchor', vocabulary.assessmentAnchors, `criterion ${criterion.id}`, add);
    refsResolve(
      criterion.evidenceRefs,
      rubricEvidenceIds,
      `criterion ${criterion.id}.evidenceRefs`,
      add,
    );
    if (criterion.kind === 'mandatory' && !positiveAnchors.has(criterion.anchor))
      mandatoryFailure = true;
    if (criterion.kind === 'qualifying' && !positiveAnchors.has(criterion.anchor))
      qualifyingFailure = true;
  }
  if (!criteria.some(criterion => criterion.kind === 'mandatory'))
    add('at least one mandatory rubric criterion is required');

  const termination = record.termination || {};
  enumField(termination, 'status', vocabulary.terminalStatuses, 'termination', add);
  enumField(termination, 'recommendation', vocabulary.terminalRecommendations, 'termination', add);
  refsResolve(termination.unresolvedGapRefs, gapIds, 'termination.unresolvedGapRefs', add);
  if (termination.status === 'sufficient') {
    if (termination.recommendation !== 'continue') add('sufficient termination requires continue');
    if (questions.some(question => question.coverage !== 'covered'))
      add('sufficient termination requires every competency question covered');
    if ((termination.unresolvedGapRefs || []).length)
      add('sufficient termination cannot retain unresolved gaps');
    if (mandatoryFailure || qualifyingFailure)
      add('sufficient termination requires mandatory and qualifying criteria supported');
  }
  if (termination.status === 'insufficient' && termination.recommendation !== 'request_context')
    add('insufficient termination requires request_context');
  if (termination.status === 'blocked' && termination.recommendation !== 'stop')
    add('blocked termination requires stop');
  if (mandatoryFailure && termination.status === 'sufficient')
    add('mandatory rubric failure cannot be compensated');

  for (const question of questions) {
    if (unresolvedCoverage.has(question.coverage)) {
      const questionGaps = gaps.filter(gap => (gap.questionRefs || []).includes(question.id));
      if (!questionGaps.length) add(`unresolved question ${question.id} requires a knowledge gap`);
    }
  }

  return [...new Set(issues)];
}

function array(value, name, add) {
  if (!Array.isArray(value)) {
    add(`${name} must be an array`);
    return [];
  }
  return value;
}

function ids(values) {
  return new Set(
    values
      .filter(Boolean)
      .map(value => value.id)
      .filter(Boolean),
  );
}

function refsResolve(refs, allowed, name, add) {
  if (!Array.isArray(refs)) {
    add(`${name} must be an array`);
    return;
  }
  for (const ref of refs) if (!allowed.has(ref)) add(`${name} has unresolved ref ${ref}`);
}

function enumField(value, field, allowed, name, add) {
  if (!value || !allowed.includes(value[field]))
    add(`${name}.${field} has unknown value ${value?.[field]}`);
}

function enumArray(value, field, allowed, name, add, requireNonEmpty) {
  const items = value?.[field];
  if (!Array.isArray(items) || (requireNonEmpty && items.length === 0)) {
    add(`${name}.${field} must be ${requireNonEmpty ? 'a non-empty' : 'an'} array`);
    return;
  }
  for (const item of items)
    if (!allowed.includes(item)) add(`${name}.${field} has unknown value ${item}`);
}

function scanForbidden(value, location, add) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => scanForbidden(item, `${location}[${index}]`, add));
    return;
  }
  if (!value || typeof value !== 'object') {
    if (typeof value === 'string' && sensitiveText.test(value))
      add(`${location} contains sensitive or local-runtime text`);
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    if (forbiddenAggregateKeys.test(key))
      add(`${location}.${key} uses forbidden scalar compensation`);
    if (/(?:disclosure|abstraction).*authority/i.test(key))
      add(`${location}.${key} conflates a knowledge level with authority`);
    if (/authorityEffect/i.test(key) && child !== 'none') add(`${location}.${key} must be none`);
    scanForbidden(child, `${location}.${key}`, add);
  }
}

function main() {
  const input = process.argv[2];
  if (!input) {
    console.error('usage: check_progressive_knowledge_acquisition.cjs <record.json>');
    process.exit(2);
  }
  let record;
  try {
    record = JSON.parse(fs.readFileSync(input, 'utf8'));
  } catch (error) {
    console.error(`invalid input: ${error.message}`);
    process.exit(2);
  }
  const issues = validate(record);
  if (issues.length) {
    issues.forEach(issue => console.error(`[progressive knowledge] ${issue}`));
    process.exit(1);
  }
  console.log('[progressive knowledge] ok');
}

if (require.main === module) main();

module.exports = { validate };
