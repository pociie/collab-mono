#!/usr/bin/env node

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const childProcess = require('node:child_process');
const Ajv2020 = require('ajv/dist/2020').default;
const { checkProfileValue } = require('./check_study_report_profile.cjs');

const root = process.cwd();
const unitRoot = 'artifacts/agent-loop/work/external-software-system-study';
const defaultManifestRef = `${unitRoot}/examples/claude-code-internals-study.execution-readiness.example.json`;

const readJson = ref => JSON.parse(fs.readFileSync(path.resolve(root, ref), 'utf8'));
const filePart = ref => ref.split('#', 1)[0];
const resolves = ref =>
  typeof ref === 'string' &&
  !ref.startsWith('/') &&
  !ref.startsWith('~') &&
  !ref.startsWith('file:') &&
  !ref.includes('\\') &&
  !ref.split('/').includes('..') &&
  fs.existsSync(path.resolve(root, filePart(ref)));

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map(key => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

const contentBytes = value =>
  Buffer.from(typeof value === 'string' ? value : stableStringify(value), 'utf8');
const digest = value => `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
const add = (issues, location, message) => issues.push(`${location}: ${message}`);

function compileSchemas() {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const refs = {
    readiness: `${unitRoot}/schemas/study-execution-readiness.schema.json`,
    coldStart: `${unitRoot}/schemas/agent-runtime-cold-start-set.schema.json`,
    messages: `${unitRoot}/schemas/study-message-envelope.schema.json`,
    payload: `${unitRoot}/schemas/agent-semantic-payload.schema.json`,
    coverage: `${unitRoot}/schemas/loop-architecture-coverage-matrix.schema.json`,
    evidenceMethodCatalog: `${unitRoot}/schemas/study-evidence-method-catalog.schema.json`,
    reportProductionProfile: `${unitRoot}/schemas/study-report-production-profile.schema.json`,
    workingMemory:
      'artifacts/agent-loop/execution-preparation/working-memory/schemas/working-memory-binding.schema.json',
    contextToolMemory:
      'artifacts/agent-loop/spec/ai-execution-envelope/schemas/context-tool-memory-binding.schema.json',
  };
  return Object.fromEntries(
    Object.entries(refs).map(([key, ref]) => [key, { ref, validate: ajv.compile(readJson(ref)) }]),
  );
}

function applySchema(issues, compiled, key, value, location) {
  const validator = compiled[key].validate;
  if (validator(value)) return;
  for (const error of validator.errors || [])
    add(issues, location, `schema ${error.instancePath || '/'} ${error.message}`);
}

function componentRefsAtRevision(revision) {
  const output = childProcess.execFileSync(
    'git',
    ['ls-tree', '-r', '--name-only', revision, 'artifacts/loop-architecture/components'],
    { cwd: root, encoding: 'utf8' },
  );
  return output
    .split(/\r?\n/)
    .filter(ref => ref.endsWith('/component.json'))
    .sort();
}

function validatePayload(issues, payload, location) {
  const representations = payload.representations || [];
  const byId = new Map(representations.map(item => [item.representationId, item]));
  const canonical = representations.filter(item => item.relationToSemanticCore === 'canonical');
  if (canonical.length !== 1)
    add(issues, location, 'exactly one canonical representation is required');
  if (canonical[0]?.kind !== 'json')
    add(issues, location, 'the canonical representation must be json');

  for (const representation of representations) {
    const bytes = contentBytes(representation.content);
    const observedDigest = digest(bytes);
    if (representation.contentDigest !== observedDigest)
      add(
        issues,
        location,
        `${representation.representationId} contentDigest mismatch; expected ${observedDigest}`,
      );
    if (representation.byteLength !== bytes.byteLength)
      add(
        issues,
        location,
        `${representation.representationId} byteLength mismatch; expected ${bytes.byteLength}`,
      );
    if (
      representation.lossiness !== 'none' &&
      (!(representation.omissionRefs || []).length || !(representation.limitations || []).length)
    )
      add(
        issues,
        location,
        `${representation.representationId} lossy or partial view must state omissions and limitations`,
      );
    for (const fallbackRef of representation.fallbackRepresentationRefs || [])
      if (!byId.has(fallbackRef))
        add(
          issues,
          location,
          `${representation.representationId} has unknown fallback ${fallbackRef}`,
        );

    if (['diagram', 'image'].includes(representation.kind)) {
      const fallbackKinds = new Set(
        (representation.fallbackRepresentationRefs || []).map(ref => byId.get(ref)?.kind),
      );
      if (!fallbackKinds.has('plain_text') && !fallbackKinds.has('table'))
        add(
          issues,
          location,
          `${representation.representationId} requires a plain-text or table fallback`,
        );
      if (
        typeof representation.formatDetails?.altText !== 'string' ||
        !representation.formatDetails.altText
      )
        add(issues, location, `${representation.representationId} requires alt text`);
    }
    if (representation.kind === 'diagram' && !representation.formatDetails?.sourceRepresentationRef)
      add(
        issues,
        location,
        `${representation.representationId} requires a source representation ref`,
      );
    if (representation.kind === 'image') {
      if (!representation.formatDetails?.provenanceRef)
        add(issues, location, `${representation.representationId} requires provenance`);
      if (
        representation.formatDetails?.metadataSanitized !== true ||
        representation.formatDetails?.exifPresent !== false
      )
        add(
          issues,
          location,
          `${representation.representationId} must prove metadata sanitation and absent EXIF`,
        );
    }
    if (representation.kind === 'code_anchor') {
      const details = representation.formatDetails || {};
      if (!/^[0-9a-f]{40}$/.test(details.commit || ''))
        add(issues, location, `${representation.representationId} requires an exact commit`);
      for (const field of ['repositoryRef', 'path', 'excerptDigest'])
        if (!details[field])
          add(issues, location, `${representation.representationId} requires ${field}`);
      if (!details.symbol && !details.range)
        add(issues, location, `${representation.representationId} requires a symbol or range`);
    }
    if (representation.kind === 'diff') {
      const details = representation.formatDetails || {};
      for (const field of [
        'baseRevisionRef',
        'baseDigest',
        'targetRevisionRef',
        'targetDigest',
        'patchFormat',
        'patchDigest',
      ])
        if (!details[field])
          add(issues, location, `${representation.representationId} requires ${field}`);
      if (details.patchDigest && details.patchDigest !== representation.contentDigest)
        add(
          issues,
          location,
          `${representation.representationId} patchDigest must equal the exact content digest`,
        );
    }
    if (representation.kind === 'validation_receipt') {
      if (
        representation.formatDetails?.subjectSemanticDigest !== payload.semanticCore?.semanticDigest
      )
        add(
          issues,
          location,
          `${representation.representationId} must bind the subject semantic digest`,
        );
    }
  }

  if (canonical[0]) {
    const observedSemanticDigest = digest(contentBytes(canonical[0].content));
    if (payload.semanticCore?.semanticDigest !== observedSemanticDigest)
      add(issues, location, `semanticDigest mismatch; expected ${observedSemanticDigest}`);
  }
  const observedSetDigest = digest(
    Buffer.from(
      stableStringify(
        representations
          .map(item => ({
            representationId: item.representationId,
            contentDigest: item.contentDigest,
          }))
          .sort((a, b) => a.representationId.localeCompare(b.representationId)),
      ),
      'utf8',
    ),
  );
  if (payload.integrity?.representationSetDigest !== observedSetDigest)
    add(issues, location, `representationSetDigest mismatch; expected ${observedSetDigest}`);

  for (const negotiation of payload.formatNegotiations || []) {
    if (negotiation.recipientAssignmentRef !== payload.recipientAssignmentRef)
      add(issues, location, 'format negotiation recipient must match the payload recipient');
    for (const selectedRef of negotiation.selectedRepresentationRefs || []) {
      const selected = byId.get(selectedRef);
      if (!selected)
        add(issues, location, `negotiation selects unknown representation ${selectedRef}`);
      else if (!(negotiation.acceptedKinds || []).includes(selected.kind))
        add(issues, location, `negotiation selects unsupported kind ${selected.kind}`);
    }
    if (negotiation.disposition === 'matched') {
      const selectedBytes = (negotiation.selectedRepresentationRefs || []).reduce(
        (sum, ref) => sum + (byId.get(ref)?.byteLength || 0),
        0,
      );
      if (selectedBytes > negotiation.maxMessageBytes)
        add(issues, location, 'selected representations exceed the negotiated byte limit');
      const selectedKinds = new Set(
        (negotiation.selectedRepresentationRefs || []).map(ref => byId.get(ref)?.kind),
      );
      for (const requiredKind of negotiation.requiredFallbackKinds || [])
        if (!selectedKinds.has(requiredKind))
          add(issues, location, `matched negotiation omits required fallback kind ${requiredKind}`);
    }
  }
}

function validateRecords(records) {
  const issues = [];
  const compiled = compileSchemas();
  const {
    manifest,
    coldStart,
    messages,
    payloads,
    coverage,
    evidenceMethodCatalog,
    reportProductionProfile,
    workingMemory,
    contextToolMemory,
  } = records;
  applySchema(issues, compiled, 'readiness', manifest, 'readiness');
  applySchema(issues, compiled, 'coldStart', coldStart, 'cold-start');
  applySchema(issues, compiled, 'messages', messages, 'messages');
  applySchema(issues, compiled, 'coverage', coverage, 'coverage');
  applySchema(
    issues,
    compiled,
    'evidenceMethodCatalog',
    evidenceMethodCatalog,
    'evidence-method-catalog',
  );
  applySchema(
    issues,
    compiled,
    'reportProductionProfile',
    reportProductionProfile,
    'report-production-profile',
  );
  for (const issue of checkProfileValue(reportProductionProfile))
    add(issues, 'report-production-profile', issue);
  applySchema(issues, compiled, 'workingMemory', workingMemory, 'working-memory');
  applySchema(issues, compiled, 'contextToolMemory', contextToolMemory, 'context-tool-memory');
  for (const [index, payload] of payloads.entries()) {
    applySchema(issues, compiled, 'payload', payload, `payload[${index}]`);
    validatePayload(issues, payload, `payload[${index}]`);
  }

  if (manifest.repository?.revision !== manifest.loopArchitecture?.revision)
    add(
      issues,
      'readiness',
      'repository and Loop Architecture revisions must match for this prepared candidate',
    );
  if (coldStart.repositoryRevision !== manifest.repository?.revision)
    add(issues, 'cold-start', 'repositoryRevision must match readiness.repository.revision');
  if (coverage.loopArchitectureRevision !== manifest.loopArchitecture?.revision)
    add(issues, 'coverage', 'Loop Architecture revision must match the readiness binding');
  if (manifest.workingMemoryBindingRef !== coldStart.workingMemoryBindingRef)
    add(issues, 'cold-start', 'workingMemoryBindingRef must match the readiness binding');
  if (manifest.contextToolMemoryBindingRef !== coldStart.contextToolMemoryBindingRef)
    add(issues, 'cold-start', 'contextToolMemoryBindingRef must match the readiness binding');
  for (const field of [
    'evidenceMethodCatalogRef',
    'reportProductionProfileRef',
    'workingMemoryBindingRef',
    'contextToolMemoryBindingRef',
    'sessionLedgerContractRef',
    'runtimeArtifactBundleContractRef',
  ])
    if (!resolves(manifest[field])) add(issues, 'readiness', `${field} does not resolve`);

  const workingMemoryWithoutDigest = { ...workingMemory };
  delete workingMemoryWithoutDigest.digest;
  const expectedWorkingMemoryDigest = digest(contentBytes(workingMemoryWithoutDigest));
  if (workingMemory.digest !== expectedWorkingMemoryDigest)
    add(issues, 'working-memory', `digest mismatch; expected ${expectedWorkingMemoryDigest}`);
  if (workingMemory.objective_revision !== coldStart.objectiveRevisionRef)
    add(issues, 'working-memory', 'objective_revision must match the cold-start objective');
  if (!workingMemory.namespace_ref?.startsWith('.collab/memory/claude-code-internals-study/'))
    add(
      issues,
      'working-memory',
      'namespace_ref must stay inside the study namespace of the active memory root',
    );
  if (
    workingMemory.namespace_ref?.includes('/shared/') ||
    workingMemory.namespace_ref?.startsWith('.collab/archive/')
  )
    add(issues, 'working-memory', 'shared projections and archives cannot be active namespaces');
  const memoryClassRefs = Object.values(workingMemory.memory_class_refs || {});
  if (new Set(memoryClassRefs).size !== memoryClassRefs.length)
    add(issues, 'working-memory', 'the five memory classes must use distinct refs');

  const contextToolMemoryWithoutDigest = JSON.parse(JSON.stringify(contextToolMemory));
  if (contextToolMemoryWithoutDigest.integrity)
    delete contextToolMemoryWithoutDigest.integrity.digest;
  const expectedContextToolMemoryDigest = digest(contentBytes(contextToolMemoryWithoutDigest));
  if (contextToolMemory.integrity?.digest !== expectedContextToolMemoryDigest)
    add(
      issues,
      'context-tool-memory',
      `integrity digest mismatch; expected ${expectedContextToolMemoryDigest}`,
    );
  if (
    `${contextToolMemory.objective?.objectiveRef}:${contextToolMemory.objective?.revision}` !==
    coldStart.objectiveRevisionRef
  )
    add(
      issues,
      'context-tool-memory',
      'objective and revision must match the cold-start objective',
    );
  if (contextToolMemory.objective?.mode !== manifest.route?.mode)
    add(issues, 'context-tool-memory', 'objective mode must match the selected six-mode route');
  if (contextToolMemory.memory?.canonicalRoot !== '.collab/memory')
    add(issues, 'context-tool-memory', 'the canonical runtime root must remain .collab/memory');

  const assignmentMap = new Map();
  for (const assignment of manifest.assignments || []) {
    if (assignmentMap.has(assignment.assignmentId))
      add(issues, 'readiness', `duplicate assignment ${assignment.assignmentId}`);
    assignmentMap.set(assignment.assignmentId, assignment);
  }

  const architectureRoleKeys = new Set();
  for (const architectureRef of manifest.architectures || []) {
    if (!resolves(architectureRef)) {
      add(issues, 'readiness', `missing architecture ${architectureRef}`);
      continue;
    }
    const architecture = readJson(architectureRef);
    for (const role of architecture.roleBindings || [])
      architectureRoleKeys.add(`${architectureRef}#${role.id}`);
  }
  const assignmentRoleKeys = new Set(
    (manifest.assignments || []).map(item => `${item.architectureRef}#${item.roleId}`),
  );
  for (const key of architectureRoleKeys)
    if (!assignmentRoleKeys.has(key))
      add(issues, 'readiness', `missing architecture role assignment ${key}`);
  for (const key of assignmentRoleKeys)
    if (!architectureRoleKeys.has(key))
      add(issues, 'readiness', `assignment references unknown architecture role ${key}`);

  for (const swarmRef of manifest.swarms || [])
    if (!resolves(swarmRef)) add(issues, 'readiness', `missing swarm ${swarmRef}`);

  for (const assignment of manifest.assignments || []) {
    const parent = assignment.parentAssignmentId
      ? assignmentMap.get(assignment.parentAssignmentId)
      : null;
    if (assignment.scopeClass === 'framework') {
      if (assignment.roleId === 'composition-controller' && parent)
        add(
          issues,
          assignment.assignmentId,
          'the root framework controller must not have a parent',
        );
      if (assignment.roleId !== 'composition-controller' && parent?.scopeClass !== 'framework')
        add(issues, assignment.assignmentId, 'a framework assignment must have a framework parent');
    }
    if (assignment.scopeClass === 'team' && parent?.scopeClass !== 'framework')
      add(issues, assignment.assignmentId, 'a team assignment must have a framework parent');
    if (assignment.scopeClass === 'individual' && parent?.scopeClass !== 'team')
      add(issues, assignment.assignmentId, 'an individual assignment must have a team parent');
    if (assignment.validatorAssignmentId === assignment.assignmentId)
      add(issues, assignment.assignmentId, 'an assignment cannot validate itself');
    if (assignment.validatorAssignmentId && !assignmentMap.has(assignment.validatorAssignmentId))
      add(issues, assignment.assignmentId, `unknown validator ${assignment.validatorAssignmentId}`);
    if (assignment.roleId === 'runtime-adapter-operator') {
      if (assignment.providerAccess !== 'runtime_adapter_only')
        add(
          issues,
          assignment.assignmentId,
          'the runtime adapter operator must use runtime_adapter_only access',
        );
    } else if (assignment.providerAccess !== 'none') {
      add(issues, assignment.assignmentId, 'ordinary Agents must not have provider access');
    }
  }

  const requiredSelectedReportRoles = new Set([
    'report-author',
    'report-production-operator',
    'report-validator',
    'report-final-verifier',
  ]);
  for (const roleId of requiredSelectedReportRoles) {
    const matches = (manifest.assignments || []).filter(item => item.roleId === roleId);
    if (matches.length !== 1)
      add(issues, 'readiness', `report operation requires exactly one ${roleId} assignment`);
    else if (matches[0].selectionStatus !== 'selected')
      add(issues, matches[0].assignmentId, `${roleId} must be selected for report production`);
  }
  const reportWriter = (manifest.assignments || []).find(item => item.roleId === 'report-author');
  const reportRenderer = (manifest.assignments || []).find(
    item => item.roleId === 'report-production-operator',
  );
  const reportValidator = (manifest.assignments || []).find(
    item => item.roleId === 'report-validator',
  );
  const reportFinalVerifier = (manifest.assignments || []).find(
    item => item.roleId === 'report-final-verifier',
  );
  if (reportWriter?.validatorAssignmentId !== reportValidator?.assignmentId)
    add(issues, 'readiness', 'the report author must hand off to the independent report validator');
  if (reportRenderer?.validatorAssignmentId !== reportValidator?.assignmentId)
    add(
      issues,
      'readiness',
      'the report production operator must hand off to the independent report validator',
    );
  if (reportValidator?.validatorAssignmentId !== reportFinalVerifier?.assignmentId)
    add(issues, 'readiness', 'report validation must hand off to a distinct final verifier');

  const capabilityEvolutionRoles = new Set([
    'capability-assessor',
    'reuse-discovery-curator',
    'tool-binding-curator',
    'capability-candidate-builder',
    'capability-candidate-validator',
    'tool-binding-validator',
  ]);
  for (const roleId of capabilityEvolutionRoles) {
    const matches = (manifest.assignments || []).filter(item => item.roleId === roleId);
    if (matches.length !== 1)
      add(issues, 'readiness', `capability evolution requires exactly one ${roleId} assignment`);
    else if (
      manifest.status === 'prepared_candidate' &&
      (matches[0].selectionStatus !== 'not_selected' ||
        matches[0].writePaths.length !== 0 ||
        matches[0].atomicClaimRef !== null)
    )
      add(
        issues,
        matches[0].assignmentId,
        'RSI roles must remain non-participating and claim-free until an observed capability gap activates a successor candidate',
      );
  }

  const ownedPaths = [];
  for (const assignment of manifest.assignments || [])
    for (const writePath of assignment.writePaths || [])
      ownedPaths.push([writePath, assignment.assignmentId]);
  for (let i = 0; i < ownedPaths.length; i += 1) {
    for (let j = i + 1; j < ownedPaths.length; j += 1) {
      const [left, leftOwner] = ownedPaths[i];
      const [right, rightOwner] = ownedPaths[j];
      if (left === right || left.startsWith(right) || right.startsWith(left))
        add(
          issues,
          'readiness',
          `overlapping write paths for ${leftOwner} and ${rightOwner}: ${left} <> ${right}`,
        );
    }
  }

  const selectedAdapters = (manifest.runtimeAdapters || []).filter(
    item => item.selectionStatus === 'selected',
  );
  if (selectedAdapters.length !== 1)
    add(issues, 'readiness', 'exactly one runtime adapter must be selected');
  for (const adapter of manifest.runtimeAdapters || []) {
    const operator = assignmentMap.get(adapter.operatorAssignmentId);
    if (operator?.roleId !== 'runtime-adapter-operator')
      add(issues, adapter.adapterId, 'runtime adapter must bind the dedicated operator assignment');
    if (adapter.executionSurface === 'orca_orchestration') {
      if (adapter.selectionStatus === 'selected' && !adapter.activationRef)
        add(issues, adapter.adapterId, 'selected Orca requires an exact activationRef');
      if (adapter.selectionStatus === 'not_selected' && adapter.activationRef !== null)
        add(issues, adapter.adapterId, 'unselected Orca must not carry an activationRef');
    }
  }

  const selectedIds = new Set(
    (manifest.assignments || [])
      .filter(item => item.selectionStatus === 'selected')
      .map(item => item.assignmentId),
  );
  const coldMap = new Map();
  for (const entry of coldStart.entries || []) {
    if (coldMap.has(entry.assignmentId))
      add(issues, 'cold-start', `duplicate entry ${entry.assignmentId}`);
    coldMap.set(entry.assignmentId, entry);
  }
  for (const assignmentId of selectedIds) {
    const entry = coldMap.get(assignmentId);
    const assignment = assignmentMap.get(assignmentId);
    if (!entry) {
      add(issues, 'cold-start', `missing selected assignment ${assignmentId}`);
      continue;
    }
    for (const field of [
      'scopeClass',
      'architectureRef',
      'profileRef',
      'parentAssignmentId',
      'validatorAssignmentId',
      'atomicClaimRef',
    ])
      if (entry[field] !== assignment[field])
        add(issues, assignmentId, `cold-start ${field} does not match the assignment binding`);
    if (
      JSON.stringify([...(entry.writePaths || [])].sort()) !==
      JSON.stringify([...(assignment.writePaths || [])].sort())
    )
      add(issues, assignmentId, 'cold-start writePaths do not match the assignment binding');
    if (entry.admissionDisposition !== 'report_only_candidate')
      add(
        issues,
        assignmentId,
        'a selected prepared assignment needs report_only_candidate admission',
      );
  }
  for (const assignmentId of coldMap.keys())
    if (!selectedIds.has(assignmentId))
      add(issues, 'cold-start', `entry is not selected ${assignmentId}`);

  const revisions = manifest.requirementHistory || [];
  for (let index = 0; index < revisions.length; index += 1) {
    const item = revisions[index];
    if (item.revision !== index + 1)
      add(issues, 'requirementHistory', 'revisions must be contiguous and start at 1');
    if (index === 0 && (item.relation !== 'initial' || item.predecessorRef !== null))
      add(issues, 'requirementHistory', 'the first revision must be initial with no predecessor');
    if (index > 0 && item.predecessorRef !== revisions[index - 1].requirementRevisionRef)
      add(
        issues,
        'requirementHistory',
        `revision ${item.revision} must preserve its immediate predecessor`,
      );
    if (
      item.relation === 'replacement' &&
      (!item.explicitReplacement || !(item.supersedesRefs || []).length)
    )
      add(
        issues,
        'requirementHistory',
        'replacement requires explicitReplacement and supersedesRefs',
      );
    if (item.relation !== 'replacement' && item.explicitReplacement)
      add(issues, 'requirementHistory', 'explicitReplacement is only valid for replacement');
  }

  const revisionRefs = new Set(revisions.map(item => item.requirementRevisionRef));
  const latestRequirementRef = revisions.at(-1)?.requirementRevisionRef;
  if (coldStart.requirementRevisionRef !== latestRequirementRef)
    add(issues, 'cold-start', 'requirementRevisionRef must match the latest readiness revision');
  if (evidenceMethodCatalog.objectiveRevisionRef !== coldStart.objectiveRevisionRef)
    add(
      issues,
      'evidence-method-catalog',
      'objectiveRevisionRef must match the cold-start objective',
    );
  if (evidenceMethodCatalog.requirementRevisionRef !== latestRequirementRef)
    add(
      issues,
      'evidence-method-catalog',
      'requirementRevisionRef must match the latest readiness revision',
    );
  if (reportProductionProfile.objectiveRevisionRef !== coldStart.objectiveRevisionRef)
    add(
      issues,
      'report-production-profile',
      'objectiveRevisionRef must match the cold-start objective',
    );
  if (reportProductionProfile.requirementRevisionRef !== latestRequirementRef)
    add(
      issues,
      'report-production-profile',
      'requirementRevisionRef must match the latest readiness revision',
    );
  if (reportProductionProfile.studyId !== manifest.studyId)
    add(issues, 'report-production-profile', 'studyId must match readiness.studyId');

  const uniqueIds = (items, field, location) => {
    const ids = items.map(item => item[field]);
    if (new Set(ids).size !== ids.length) add(issues, location, `${field} values must be unique`);
    return new Set(ids);
  };
  const sources = evidenceMethodCatalog.sources || [];
  const sourceIds = uniqueIds(sources, 'sourceId', 'evidence-method-catalog');
  const methodIds = uniqueIds(
    evidenceMethodCatalog.methods || [],
    'methodId',
    'evidence-method-catalog',
  );
  const prerequisiteIds = uniqueIds(
    evidenceMethodCatalog.prerequisites || [],
    'prerequisiteId',
    'evidence-method-catalog',
  );
  const domainIds = uniqueIds(
    evidenceMethodCatalog.domains || [],
    'domainId',
    'evidence-method-catalog',
  );
  uniqueIds(evidenceMethodCatalog.analysisRounds || [], 'roundId', 'evidence-method-catalog');

  const requiredSourceKinds = new Set([
    'reconstructed_source',
    'explanation_repository',
    'video',
    'companion_article',
    'official_reference',
    'language_reference',
    'framework_reference',
    'runtime_reference',
    'build_reference',
  ]);
  const observedSourceKinds = new Set(sources.map(item => item.sourceKind));
  for (const sourceKind of requiredSourceKinds)
    if (!observedSourceKinds.has(sourceKind))
      add(issues, 'evidence-method-catalog', `missing required source kind ${sourceKind}`);
  const videos = sources.filter(item => item.sourceKind === 'video');
  const requiredVideoIds = ['3ZnBDXQQN_E', 'W83jWFwEnTU'];
  for (const videoId of requiredVideoIds) {
    const video = videos.find(item => item.locator.includes(videoId));
    if (!video) add(issues, 'evidence-method-catalog', `missing required video ${videoId}`);
    else if (!(video.limitations || []).some(item => item.includes('transcript')))
      add(issues, video.sourceId, 'video evidence must declare its transcript limitation');
  }
  const requiredRepositoryLocators = [
    'https://github.com/stupidhumans/claude-code-source-code/tree/2ca5ddabfed5f220812ea11f029eda03b21bc4c1',
    'https://github.com/Windy3f3f3f3f/how-claude-code-works/tree/f4d6505ed9162a0ee6be089190f74c419ecacb19',
  ];
  for (const locator of requiredRepositoryLocators)
    if (!sources.some(item => item.locator === locator))
      add(issues, 'evidence-method-catalog', `missing exact repository locator ${locator}`);
  const requiredReportSourceIds = [
    'source:google-technical-writing',
    'source:w3c-wcag22-pdf-techniques',
    'source:w3c-css-paged-media',
    'source:playwright-page-pdf',
    'source:pdf-association-accessibility',
    'source:verapdf-validation',
  ];
  for (const sourceId of requiredReportSourceIds)
    if (!sourceIds.has(sourceId))
      add(issues, 'evidence-method-catalog', `missing report production source ${sourceId}`);
  for (const source of sources)
    for (const relationRef of source.relationRefs || [])
      if (!sourceIds.has(relationRef))
        add(issues, source.sourceId, `unknown relation ${relationRef}`);
  if ((evidenceMethodCatalog.explanationContract?.depthLevels || []).length < 6)
    add(issues, 'evidence-method-catalog', 'deep explanation requires at least six depth levels');
  const independenceGroups = new Set(sources.map(item => item.independenceGroup));
  if (
    independenceGroups.size <
    (evidenceMethodCatalog.validation?.minimumIndependentSourceFamilies || 0)
  )
    add(issues, 'evidence-method-catalog', 'insufficient independent source families');
  for (const prerequisite of evidenceMethodCatalog.prerequisites || []) {
    for (const sourceRef of prerequisite.sourceRefs || [])
      if (!sourceIds.has(sourceRef))
        add(issues, prerequisite.prerequisiteId, `unknown source ${sourceRef}`);
    for (const domainRef of prerequisite.requiredForDomainRefs || [])
      if (!domainIds.has(domainRef))
        add(issues, prerequisite.prerequisiteId, `unknown domain ${domainRef}`);
  }
  for (const domain of evidenceMethodCatalog.domains || []) {
    for (const sourceRef of domain.primarySourceRefs || [])
      if (!sourceIds.has(sourceRef)) add(issues, domain.domainId, `unknown source ${sourceRef}`);
    for (const methodRef of domain.methodRefs || [])
      if (!methodIds.has(methodRef)) add(issues, domain.domainId, `unknown method ${methodRef}`);
    for (const prerequisiteRef of domain.prerequisiteRefs || [])
      if (!prerequisiteIds.has(prerequisiteRef))
        add(issues, domain.domainId, `unknown prerequisite ${prerequisiteRef}`);
  }

  const messageIds = new Set((messages.messages || []).map(item => item.messageId));
  const payloadById = new Map(payloads.map(item => [item.payloadId, item]));
  for (const message of messages.messages || []) {
    if (!assignmentMap.has(message.senderAssignmentRef))
      add(issues, message.messageId, 'unknown sender assignment');
    if (!assignmentMap.has(message.recipientAssignmentRef))
      add(issues, message.messageId, 'unknown recipient assignment');
    if (message.senderAssignmentRef === message.recipientAssignmentRef)
      add(issues, message.messageId, 'sender and recipient must differ');
    if (!revisionRefs.has(message.requirementRevisionRef))
      add(issues, message.messageId, 'message requirement revision is not in readiness history');
    if (message.causationId && !messageIds.has(message.causationId))
      add(issues, message.messageId, `unknown causationId ${message.causationId}`);
    if (['reply', 'acknowledgement'].includes(message.messageKind) && !message.causationId)
      add(issues, message.messageId, `${message.messageKind} requires causationId`);
    if (
      message.messageKind === 'requirement_revision' &&
      !(message.independentReadyNodeRefs || []).length
    )
      add(
        issues,
        message.messageId,
        'requirement revision must preserve an explicit independent ready frontier',
      );
    if (message.memoryCursorRef !== workingMemory.session_cursor)
      add(issues, message.messageId, 'message memoryCursorRef must match the bound session cursor');
    if (message.memoryViewRef !== coldMap.get(message.senderAssignmentRef)?.memoryViewRef)
      add(issues, message.messageId, 'message memoryViewRef must match the sender cold-start view');
    const boundPayload = payloadById.get(message.semanticPayloadRef);
    if (boundPayload && boundPayload.semanticCore?.semanticDigest !== message.semanticPayloadDigest)
      add(
        issues,
        message.messageId,
        'message semanticPayloadDigest does not match the bound payload',
      );
  }
  for (const revision of revisions.slice(1)) {
    const requestMessage = (messages.messages || []).find(
      item =>
        item.requirementRevisionRef === revision.requirementRevisionRef &&
        item.messageKind === 'requirement_revision',
    );
    if (!requestMessage) {
      add(
        issues,
        'messages',
        `missing requirement-revision exchange for ${revision.requirementRevisionRef}`,
      );
      continue;
    }
    const acknowledgement = (messages.messages || []).find(
      item =>
        item.messageKind === 'acknowledgement' && item.causationId === requestMessage.messageId,
    );
    if (!acknowledgement || acknowledgement.semanticAlignment?.status !== 'accepted')
      add(
        issues,
        'messages',
        `missing accepted acknowledgement for ${revision.requirementRevisionRef}`,
      );
  }

  const expectedComponents = componentRefsAtRevision(manifest.loopArchitecture.revision);
  const observedComponents = (coverage.rows || []).map(row => row.componentRef).sort();
  if (new Set(observedComponents).size !== observedComponents.length)
    add(issues, 'coverage', 'component rows must be unique');
  if (JSON.stringify(expectedComponents) !== JSON.stringify(observedComponents)) {
    const expected = new Set(expectedComponents);
    const observed = new Set(observedComponents);
    const missing = expectedComponents.filter(ref => !observed.has(ref));
    const extra = observedComponents.filter(ref => !expected.has(ref));
    add(
      issues,
      'coverage',
      `component inventory mismatch; missing=[${missing.join(',')}], extra=[${extra.join(',')}]`,
    );
  }
  for (const row of coverage.rows || [])
    if (!assignmentMap.has(row.ownerAssignmentId))
      add(issues, 'coverage', `unknown owner ${row.ownerAssignmentId}`);

  const settlementRefs = new Set((manifest.settlements || []).map(item => item.resourceRef));
  for (const assignmentId of selectedIds)
    if (!settlementRefs.has(assignmentId))
      add(issues, 'settlement', `missing assignment row ${assignmentId}`);
  for (const adapter of manifest.runtimeAdapters || [])
    if (!settlementRefs.has(adapter.adapterId))
      add(issues, 'settlement', `missing runtime adapter row ${adapter.adapterId}`);
  if (!settlementRefs.has(manifest.workingMemoryBindingRef))
    add(issues, 'settlement', 'missing working-memory binding row');
  if (!settlementRefs.has(contextToolMemory.bindingId))
    add(issues, 'settlement', 'missing context/tool/memory binding row');
  if (!settlementRefs.has(manifest.evidenceMethodCatalogRef))
    add(issues, 'settlement', 'missing evidence/method catalog row');
  if (!settlementRefs.has(manifest.reportProductionProfileRef))
    add(issues, 'settlement', 'missing report production profile row');

  return issues;
}

function loadRecords(manifestRef = defaultManifestRef) {
  const manifest = readJson(manifestRef);
  return {
    manifest,
    coldStart: readJson(manifest.coldStartSetRef),
    messages: readJson(manifest.messageSetRef),
    payloads: (manifest.semanticPayloadRefs || []).map(readJson),
    coverage: readJson(manifest.coverageMatrixRef),
    evidenceMethodCatalog: readJson(manifest.evidenceMethodCatalogRef),
    reportProductionProfile: readJson(manifest.reportProductionProfileRef),
    workingMemory: readJson(manifest.workingMemoryBindingRef),
    contextToolMemory: readJson(manifest.contextToolMemoryBindingRef),
  };
}

function checkManifest(manifestRef = defaultManifestRef) {
  return validateRecords(loadRecords(manifestRef));
}

if (require.main === module) {
  const manifestRef = process.argv[2] || defaultManifestRef;
  let issues;
  try {
    issues = checkManifest(manifestRef);
  } catch (error) {
    issues = [`checker: ${error.message}`];
  }
  if (issues.length) {
    console.error(`Study execution readiness failed with ${issues.length} issue(s):`);
    for (const issue of issues) console.error(`- ${issue}`);
    process.exitCode = 1;
  } else {
    console.log(`Study execution readiness passed: ${manifestRef}`);
  }
}

module.exports = {
  checkManifest,
  contentBytes,
  digest,
  loadRecords,
  stableStringify,
  validateRecords,
};
