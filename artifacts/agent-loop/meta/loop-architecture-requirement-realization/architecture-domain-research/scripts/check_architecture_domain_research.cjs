#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../../..');
const CATALOG_PATH = path.join(PACKAGE, 'vocabularies/architecture-domain-policy.json');
const CATALOG_SCHEMA_PATH = path.join(PACKAGE, 'schemas/architecture-domain-policy.schema.json');
const PACKET_SCHEMA_PATH = path.join(
  PACKAGE,
  'schemas/architecture-domain-research-packet.schema.json',
);
const CATALOG_REF =
  'artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/vocabularies/architecture-domain-policy.json';
const GATE_IDS = Object.freeze([
  'ownership',
  'phase',
  'capability',
  'effect',
  'instruction_admission',
  'independent_validation',
  'settlement',
]);

function loadJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const CATALOG = loadJson(CATALOG_PATH);
const CATALOG_SCHEMA = loadJson(CATALOG_SCHEMA_PATH);
const PACKET_SCHEMA = loadJson(PACKET_SCHEMA_PATH);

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

function sha256(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function computedDigest(record) {
  const copy = JSON.parse(JSON.stringify(record));
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.digest;
  return sha256(JSON.stringify(canonicalize(copy)));
}

function computedApplicationDigest(application) {
  const copy = JSON.parse(JSON.stringify(application));
  delete copy.applicationDigest;
  return sha256(JSON.stringify(canonicalize(copy)));
}

function computedSourceSnapshotDigest(sources) {
  return sha256(JSON.stringify(canonicalize(sources || [])));
}

function fileDigest(repositoryRelativeRef) {
  return sha256(
    fs.readFileSync(path.resolve(REPOSITORY_ROOT, repositoryRelativeRef.split('#', 1)[0])),
  );
}

function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}

function schemaFindings(record, schema, pointerPrefix) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(schema);
  if (validate(record)) return [];
  return (validate.errors || []).map(error =>
    issue(
      'schema',
      error.message || 'schema validation failed',
      `${pointerPrefix}${error.instancePath ? error.instancePath.replaceAll('/', '.') : ''}`,
    ),
  );
}

function duplicates(values) {
  const seen = new Set();
  const duplicate = new Set();
  for (const value of values.filter(Boolean)) {
    if (seen.has(value)) duplicate.add(value);
    seen.add(value);
  }
  return [...duplicate].sort();
}

function addDuplicateFinding(findings, values, id, pointer, label) {
  const found = duplicates(values);
  if (found.length)
    findings.push(issue(id, `${label} must be unique: ${found.join(', ')}`, pointer));
}

function sameSet(left, right) {
  return JSON.stringify([...(left || [])].sort()) === JSON.stringify([...(right || [])].sort());
}

function portableArtifactRef(ref) {
  return (
    typeof ref === 'string' &&
    ref.startsWith('artifacts/') &&
    !ref.startsWith('/') &&
    !ref.includes('..') &&
    !/^file:/i.test(ref) &&
    !/^local:/i.test(ref) &&
    !ref.includes('\\')
  );
}

function existingArtifactRef(ref) {
  if (!portableArtifactRef(ref)) return false;
  const resolved = path.resolve(REPOSITORY_ROOT, ref.split('#', 1)[0]);
  const artifactsRoot = path.resolve(REPOSITORY_ROOT, 'artifacts');
  return resolved.startsWith(`${artifactsRoot}${path.sep}`) && fs.existsSync(resolved);
}

function catalogFindings(catalog = CATALOG) {
  const findings = schemaFindings(catalog, CATALOG_SCHEMA, '$catalog');
  if (findings.length) return findings;

  const classIds = (catalog.artifactClasses || []).map(item => item.id);
  const dimensionIds = (catalog.traitDimensions || []).map(item => item.id);
  const domainIds = (catalog.domains || []).map(item => item.id);
  const evidenceKinds = new Set(catalog.evidenceKinds || []);
  const patternIds = new Set(catalog.workflowPatterns || []);
  addDuplicateFinding(
    findings,
    classIds,
    'duplicate_artifact_class',
    '$catalog.artifactClasses',
    'artifact class ids',
  );
  addDuplicateFinding(
    findings,
    dimensionIds,
    'duplicate_trait_dimension',
    '$catalog.traitDimensions',
    'trait dimension ids',
  );
  addDuplicateFinding(findings, domainIds, 'duplicate_domain', '$catalog.domains', 'domain ids');

  const allObjectiveIds = [];
  for (const [index, domain] of (catalog.domains || []).entries()) {
    const pointer = `$catalog.domains.${index}`;
    const objectiveIds = (domain.researchObjectives || []).map(item => item.id);
    allObjectiveIds.push(...objectiveIds);
    addDuplicateFinding(
      findings,
      objectiveIds,
      'duplicate_domain_objective',
      `${pointer}.researchObjectives`,
      'research objective ids',
    );
    for (const id of domain.artifactClassIds || []) {
      if (!classIds.includes(id))
        findings.push(
          issue(
            'unknown_artifact_class',
            `${id} is not in the catalog`,
            `${pointer}.artifactClassIds`,
          ),
        );
    }
    for (const id of domain.traitDimensionIds || []) {
      if (!dimensionIds.includes(id))
        findings.push(
          issue(
            'unknown_trait_dimension',
            `${id} is not in the catalog`,
            `${pointer}.traitDimensionIds`,
          ),
        );
    }
    for (const id of domain.requiredEvidenceKinds || []) {
      if (!evidenceKinds.has(id))
        findings.push(
          issue(
            'unknown_evidence_kind',
            `${id} is not in the catalog`,
            `${pointer}.requiredEvidenceKinds`,
          ),
        );
    }
    for (const id of domain.candidatePatternIds || []) {
      if (!patternIds.has(id))
        findings.push(
          issue(
            'unknown_workflow_pattern',
            `${id} is not in the catalog`,
            `${pointer}.candidatePatternIds`,
          ),
        );
    }
    for (const ref of domain.primaryArtifactRefs || []) {
      if (!existingArtifactRef(ref))
        findings.push(
          issue(
            'missing_primary_artifact',
            `${ref} is not a portable existing artifact`,
            `${pointer}.primaryArtifactRefs`,
          ),
        );
    }
  }
  addDuplicateFinding(
    findings,
    allObjectiveIds,
    'duplicate_global_objective',
    '$catalog.domains',
    'global research objective ids',
  );

  for (const [index, dimension] of (catalog.traitDimensions || []).entries()) {
    if (dimension.leftPole === dimension.rightPole) {
      findings.push(
        issue(
          'collapsed_trait_poles',
          'opposing trait poles must differ',
          `$catalog.traitDimensions.${index}`,
        ),
      );
    }
  }
  for (const [index, edge] of (catalog.crossDomainEdges || []).entries()) {
    if (!domainIds.includes(edge.from) || !domainIds.includes(edge.to)) {
      findings.push(
        issue(
          'unknown_edge_domain',
          'cross-domain edges must resolve to catalog domains',
          `$catalog.crossDomainEdges.${index}`,
        ),
      );
    }
    if (edge.from === edge.to) {
      findings.push(
        issue(
          'self_domain_edge',
          'cross-domain edges must connect distinct domains',
          `$catalog.crossDomainEdges.${index}`,
        ),
      );
    }
  }
  addDuplicateFinding(
    findings,
    (catalog.crossDomainEdges || []).map(edge => `${edge.from}:${edge.to}:${edge.relation}`),
    'duplicate_domain_edge',
    '$catalog.crossDomainEdges',
    'cross-domain edge identities',
  );

  const expectedDigest = computedDigest(catalog);
  if (catalog.integrity?.digest !== expectedDigest) {
    findings.push(
      issue(
        'catalog_integrity_digest_mismatch',
        `catalog digest must equal ${expectedDigest}`,
        '$catalog.integrity.digest',
      ),
    );
  }
  return findings;
}

function sourceFindings(packet) {
  const findings = [];
  const sources = packet.sourceSnapshot?.sources || [];
  const accessOrder = new Map([
    ['public', 0],
    ['internal', 1],
    ['restricted', 2],
  ]);
  const authorityByEvidenceKind = new Map([
    ['deterministic_check', new Set(['deterministic_validator'])],
    ['curated_knowledge', new Set(['curated_secondary'])],
    ['observed_repository_state', new Set(['observed_state'])],
    ['observed_runtime_state', new Set(['observed_state'])],
    ['unavailable', new Set(['unavailable'])],
    ['declared_contract', new Set(['framework_owner', 'package_owner'])],
  ]);
  addDuplicateFinding(
    findings,
    sources.map(source => source.sourceRef),
    'duplicate_source',
    '$.sourceSnapshot.sources',
    'source refs',
  );
  for (const [index, source] of sources.entries()) {
    const pointer = `$.sourceSnapshot.sources.${index}`;
    if (source.sourceRevision !== packet.sourceSnapshot?.commitRef) {
      findings.push(
        issue(
          'source_revision_commit_mismatch',
          'artifact source revision must equal the source snapshot commit',
          `${pointer}.sourceRevision`,
        ),
      );
    }
    const allowedAuthority = authorityByEvidenceKind.get(source.evidenceKind);
    if (allowedAuthority && !allowedAuthority.has(source.authorityClass)) {
      findings.push(
        issue(
          'source_authority_kind_mismatch',
          `${source.authorityClass} is incompatible with ${source.evidenceKind}`,
          `${pointer}.authorityClass`,
        ),
      );
    }
    if (source.evidenceKind === 'unavailable' && source.freshnessStatus !== 'unavailable') {
      findings.push(
        issue(
          'unavailable_source_claimed_available',
          'unavailable evidence must retain unavailable freshness',
          `${pointer}.freshnessStatus`,
        ),
      );
    }
    if (
      accessOrder.has(source.sensitivityClass) &&
      accessOrder.has(source.accessClass) &&
      accessOrder.get(source.accessClass) < accessOrder.get(source.sensitivityClass)
    ) {
      findings.push(
        issue(
          'source_access_weakened',
          'accessClass cannot be less restrictive than sensitivityClass',
          `${pointer}.accessClass`,
        ),
      );
    }
    if (!existingArtifactRef(source.sourceRef)) {
      findings.push(
        issue(
          'missing_source_artifact',
          `${source.sourceRef} is not a portable existing artifact`,
          `${pointer}.sourceRef`,
        ),
      );
      continue;
    }
    const expected = fileDigest(source.sourceRef);
    if (source.digest !== expected) {
      findings.push(
        issue(
          'source_digest_mismatch',
          `source digest must equal ${expected}`,
          `${pointer}.digest`,
        ),
      );
    }
  }
  const snapshotDigest = computedSourceSnapshotDigest(sources);
  if (packet.sourceSnapshot?.snapshotDigest !== snapshotDigest) {
    findings.push(
      issue(
        'source_snapshot_digest_mismatch',
        `source snapshot digest must equal ${snapshotDigest}`,
        '$.sourceSnapshot.snapshotDigest',
      ),
    );
  }
  return findings;
}

function assessmentFindings(packet) {
  const findings = [];
  const domains = new Map((CATALOG.domains || []).map(domain => [domain.id, domain]));
  const dimensions = new Set((CATALOG.traitDimensions || []).map(dimension => dimension.id));
  const sourceByRef = new Map(
    (packet.sourceSnapshot?.sources || []).map(source => [source.sourceRef, source]),
  );
  const assessments = packet.domainAssessments || [];
  addDuplicateFinding(
    findings,
    assessments.map(item => item.domainId),
    'duplicate_domain_assessment',
    '$.domainAssessments',
    'domain assessment ids',
  );

  const allClaimRefs = [];
  const allUnknownRefs = [];
  const allConflictRefs = [];
  for (const [index, assessment] of assessments.entries()) {
    const pointer = `$.domainAssessments.${index}`;
    const domain = domains.get(assessment.domainId);
    if (!domain) {
      findings.push(
        issue(
          'unknown_domain',
          `${assessment.domainId} is not in the catalog`,
          `${pointer}.domainId`,
        ),
      );
      continue;
    }
    const objectiveIds = new Set((domain.researchObjectives || []).map(item => item.id));
    for (const id of assessment.selectedObjectiveIds || []) {
      if (!objectiveIds.has(id))
        findings.push(
          issue(
            'unknown_selected_objective',
            `${id} is not owned by ${assessment.domainId}`,
            `${pointer}.selectedObjectiveIds`,
          ),
        );
    }
    const observedKinds = new Set(
      (assessment.evidenceRefs || [])
        .map(ref => sourceByRef.get(ref)?.evidenceKind)
        .filter(Boolean),
    );
    for (const required of domain.requiredEvidenceKinds || []) {
      if (!observedKinds.has(required)) {
        findings.push(
          issue(
            'required_evidence_kind_missing',
            `${assessment.domainId} requires ${required}`,
            `${pointer}.evidenceRefs`,
          ),
        );
      }
    }
    for (const ref of assessment.evidenceRefs || []) {
      if (!sourceByRef.has(ref))
        findings.push(
          issue(
            'unbound_assessment_evidence',
            `${ref} is absent from sourceSnapshot`,
            `${pointer}.evidenceRefs`,
          ),
        );
    }

    const assessmentClaimRefs = (assessment.findings || []).map(finding => finding.claimRef);
    const assessmentUnknownRefs = (assessment.unknowns || []).map(item => item.unknownRef);
    const assessmentConflictRefs = (assessment.conflicts || []).map(item => item.conflictRef);
    allClaimRefs.push(...assessmentClaimRefs);
    allUnknownRefs.push(...assessmentUnknownRefs);
    allConflictRefs.push(...assessmentConflictRefs);
    addDuplicateFinding(
      findings,
      assessmentClaimRefs,
      'duplicate_domain_claim',
      `${pointer}.findings`,
      'domain claim refs',
    );
    addDuplicateFinding(
      findings,
      assessmentUnknownRefs,
      'duplicate_domain_unknown',
      `${pointer}.unknowns`,
      'domain unknown refs',
    );
    addDuplicateFinding(
      findings,
      assessmentConflictRefs,
      'duplicate_domain_conflict',
      `${pointer}.conflicts`,
      'domain conflict refs',
    );

    for (const [findingIndex, finding] of (assessment.findings || []).entries()) {
      for (const id of finding.objectiveIds || []) {
        if (!(assessment.selectedObjectiveIds || []).includes(id))
          findings.push(
            issue(
              'finding_objective_not_selected',
              `${id} was not selected for this assessment`,
              `${pointer}.findings.${findingIndex}.objectiveIds`,
            ),
          );
      }
      for (const ref of finding.evidenceRefs || []) {
        if (!sourceByRef.has(ref))
          findings.push(
            issue(
              'unbound_finding_evidence',
              `${ref} is absent from sourceSnapshot`,
              `${pointer}.findings.${findingIndex}.evidenceRefs`,
            ),
          );
      }
    }
    for (const [unknownIndex, unknown] of (assessment.unknowns || []).entries()) {
      for (const id of unknown.objectiveIds || []) {
        if (!(assessment.selectedObjectiveIds || []).includes(id))
          findings.push(
            issue(
              'unknown_objective_not_selected',
              `${id} was not selected for this assessment`,
              `${pointer}.unknowns.${unknownIndex}.objectiveIds`,
            ),
          );
      }
      for (const kind of unknown.requiredEvidenceKinds || []) {
        if (!(CATALOG.evidenceKinds || []).includes(kind))
          findings.push(
            issue(
              'unknown_required_evidence_kind',
              `${kind} is not in the catalog`,
              `${pointer}.unknowns.${unknownIndex}.requiredEvidenceKinds`,
            ),
          );
      }
    }
    for (const [conflictIndex, conflict] of (assessment.conflicts || []).entries()) {
      for (const ref of conflict.evidenceRefs || []) {
        if (!sourceByRef.has(ref))
          findings.push(
            issue(
              'unbound_conflict_evidence',
              `${ref} is absent from sourceSnapshot`,
              `${pointer}.conflicts.${conflictIndex}.evidenceRefs`,
            ),
          );
      }
    }
    addDuplicateFinding(
      findings,
      (assessment.traitAssessments || []).map(item => item.dimensionId),
      'duplicate_trait_assessment',
      `${pointer}.traitAssessments`,
      'trait assessment dimensions',
    );
    for (const [traitIndex, trait] of (assessment.traitAssessments || []).entries()) {
      if (
        !dimensions.has(trait.dimensionId) ||
        !(domain.traitDimensionIds || []).includes(trait.dimensionId)
      ) {
        findings.push(
          issue(
            'inapplicable_trait_dimension',
            `${trait.dimensionId} is not applicable to ${assessment.domainId}`,
            `${pointer}.traitAssessments.${traitIndex}.dimensionId`,
          ),
        );
      }
      for (const ref of trait.evidenceRefs || []) {
        if (!sourceByRef.has(ref))
          findings.push(
            issue(
              'unbound_trait_evidence',
              `${ref} is absent from sourceSnapshot`,
              `${pointer}.traitAssessments.${traitIndex}.evidenceRefs`,
            ),
          );
      }
    }
    for (const ref of assessment.recommendation?.componentRefs || []) {
      if (!existingArtifactRef(ref))
        findings.push(
          issue(
            'missing_recommended_component',
            `${ref} is not a portable existing artifact`,
            `${pointer}.recommendation.componentRefs`,
          ),
        );
    }
  }
  addDuplicateFinding(
    findings,
    allClaimRefs,
    'duplicate_claim',
    '$.domainAssessments',
    'claim refs',
  );
  addDuplicateFinding(
    findings,
    [...allClaimRefs, ...allUnknownRefs, ...allConflictRefs],
    'duplicate_research_identity',
    '$.domainAssessments',
    'claim, unknown, and conflict refs',
  );
  return { findings, allClaimRefs, allUnknownRefs, allConflictRefs };
}

function crossDomainFindings(packet) {
  const findings = [];
  const selectedDomains = new Set((packet.domainAssessments || []).map(item => item.domainId));
  const sourceRefs = new Set((packet.sourceSnapshot?.sources || []).map(item => item.sourceRef));
  const dimensions = new Map((CATALOG.traitDimensions || []).map(item => [item.id, item]));
  addDuplicateFinding(
    findings,
    (packet.crossDomainAnalysis?.relationships || []).map(item => item.relationshipRef),
    'duplicate_relationship',
    '$.crossDomainAnalysis.relationships',
    'relationship refs',
  );
  addDuplicateFinding(
    findings,
    (packet.crossDomainAnalysis?.traitCompositions || []).map(item => item.compositionRef),
    'duplicate_trait_composition',
    '$.crossDomainAnalysis.traitCompositions',
    'trait composition refs',
  );
  for (const [index, relationship] of (packet.crossDomainAnalysis?.relationships || []).entries()) {
    if (
      !selectedDomains.has(relationship.fromDomainId) ||
      !selectedDomains.has(relationship.toDomainId) ||
      relationship.fromDomainId === relationship.toDomainId
    ) {
      findings.push(
        issue(
          'invalid_relationship_domain',
          'relationships require two distinct selected domains',
          `$.crossDomainAnalysis.relationships.${index}`,
        ),
      );
    }
    for (const ref of relationship.evidenceRefs || []) {
      if (!sourceRefs.has(ref))
        findings.push(
          issue(
            'unbound_relationship_evidence',
            `${ref} is absent from sourceSnapshot`,
            `$.crossDomainAnalysis.relationships.${index}.evidenceRefs`,
          ),
        );
    }
  }
  for (const [index, composition] of (
    packet.crossDomainAnalysis?.traitCompositions || []
  ).entries()) {
    if (!dimensions.has(composition.dimensionId))
      findings.push(
        issue(
          'unknown_composition_dimension',
          `${composition.dimensionId} is not in the catalog`,
          `$.crossDomainAnalysis.traitCompositions.${index}.dimensionId`,
        ),
      );
    for (const domainId of composition.domainIds || []) {
      const assessment = (packet.domainAssessments || []).find(item => item.domainId === domainId);
      if (
        !assessment ||
        !(assessment.traitAssessments || []).some(
          item => item.dimensionId === composition.dimensionId,
        )
      ) {
        findings.push(
          issue(
            'unbound_trait_composition_domain',
            `${domainId} lacks an assessment for ${composition.dimensionId}`,
            `$.crossDomainAnalysis.traitCompositions.${index}.domainIds`,
          ),
        );
      }
    }
    for (const ref of composition.evidenceRefs || []) {
      if (!sourceRefs.has(ref))
        findings.push(
          issue(
            'unbound_composition_evidence',
            `${ref} is absent from sourceSnapshot`,
            `$.crossDomainAnalysis.traitCompositions.${index}.evidenceRefs`,
          ),
        );
    }
  }
  return findings;
}

function synthesisFindings(packet, identities) {
  const findings = [];
  const dispositions = packet.synthesis?.claimDispositions || [];
  addDuplicateFinding(
    findings,
    dispositions.map(item => item.claimRef),
    'duplicate_claim_disposition',
    '$.synthesis.claimDispositions',
    'claim dispositions',
  );
  if (
    !sameSet(
      dispositions.map(item => item.claimRef),
      identities.allClaimRefs,
    )
  ) {
    findings.push(
      issue(
        'lossy_claim_synthesis',
        'claim dispositions must classify every finding exactly once',
        '$.synthesis.claimDispositions',
      ),
    );
  }
  if (
    !sameSet(packet.synthesis?.unknownDispositionRefs || [], [
      ...identities.allUnknownRefs,
      ...identities.allConflictRefs,
    ])
  ) {
    findings.push(
      issue(
        'lossy_unknown_synthesis',
        'unknownDispositionRefs must preserve every unknown and conflict exactly once',
        '$.synthesis.unknownDispositionRefs',
      ),
    );
  }
  return findings;
}

function workApplicationFindings(packet, identities) {
  const findings = [];
  const applications = packet.workApplications || [];
  const selectedDomains = new Set((packet.domainAssessments || []).map(item => item.domainId));
  const acceptedClaims = new Set(
    (packet.synthesis?.claimDispositions || [])
      .filter(item => item.disposition === 'accepted')
      .map(item => item.claimRef),
  );
  const applicationRefs = applications.map(item => item.applicationRef);
  addDuplicateFinding(
    findings,
    applicationRefs,
    'duplicate_work_application',
    '$.workApplications',
    'work application refs',
  );
  addDuplicateFinding(
    findings,
    applications.map(item => item.ordinal),
    'duplicate_work_ordinal',
    '$.workApplications',
    'work ordinals',
  );
  const sortedOrdinals = applications.map(item => item.ordinal).sort((a, b) => a - b);
  if (
    !sameSet(
      sortedOrdinals,
      Array.from({ length: applications.length }, (_, index) => index + 1),
    )
  ) {
    findings.push(
      issue(
        'non_contiguous_work_order',
        'work application ordinals must be contiguous from 1',
        '$.workApplications',
      ),
    );
  }
  const seen = new Set();
  for (const [index, application] of applications
    .slice()
    .sort((a, b) => a.ordinal - b.ordinal)
    .entries()) {
    const pointer = `$.workApplications.${index}`;
    const expectedApplicationDigest = computedApplicationDigest(application);
    if (application.applicationDigest !== expectedApplicationDigest) {
      findings.push(
        issue(
          'work_application_digest_mismatch',
          `applicationDigest must equal ${expectedApplicationDigest}`,
          `${pointer}.applicationDigest`,
        ),
      );
    }
    for (const claimRef of application.sourceClaimRefs || []) {
      if (!acceptedClaims.has(claimRef))
        findings.push(
          issue(
            'work_from_unaccepted_claim',
            `${claimRef} is not an accepted synthesis claim`,
            `${pointer}.sourceClaimRefs`,
          ),
        );
    }
    for (const domainId of application.domainIds || []) {
      if (!selectedDomains.has(domainId))
        findings.push(
          issue(
            'work_from_unselected_domain',
            `${domainId} was not assessed`,
            `${pointer}.domainIds`,
          ),
        );
    }
    if (application.ownerRef === application.validatorOwnerRef) {
      findings.push(
        issue(
          'work_validator_not_independent',
          'work owner and validator owner must differ',
          pointer,
        ),
      );
    }
    for (const ref of application.dependsOn || []) {
      if (!seen.has(ref))
        findings.push(
          issue(
            'forward_or_unknown_work_dependency',
            `${ref} must reference an earlier application`,
            `${pointer}.dependsOn`,
          ),
        );
    }
    seen.add(application.applicationRef);
    for (const writePath of application.writePaths || []) {
      if (!portableArtifactRef(writePath))
        findings.push(
          issue(
            'write_outside_artifacts',
            `${writePath} is outside artifacts/`,
            `${pointer}.writePaths`,
          ),
        );
    }
    if (
      (application.patternCandidate?.rejectedPatternIds || []).includes(
        application.patternCandidate?.patternId,
      )
    ) {
      findings.push(
        issue(
          'selected_pattern_also_rejected',
          'the selected candidate cannot appear in rejectedPatternIds',
          `${pointer}.patternCandidate`,
        ),
      );
    }
    const route = application.patternCandidate?.routeDecisionBinding || {};
    if (route.status === 'validated_external') {
      if (
        !route.decisionRef ||
        !route.decisionDigest ||
        !route.decisionRevisionRef ||
        !(route.validationEvidenceRefs || []).length
      ) {
        findings.push(
          issue(
            'validated_route_without_evidence',
            'validated_external route binding requires decision identity, digest, revision, and evidence',
            `${pointer}.patternCandidate.routeDecisionBinding`,
          ),
        );
      }
    } else if ((application.patternCandidate?.activationEvidenceRefs || []).length) {
      findings.push(
        issue(
          'unvalidated_route_activation_evidence',
          'research work cannot retain activation evidence before external route validation',
          `${pointer}.patternCandidate.activationEvidenceRefs`,
        ),
      );
    }
  }

  const consumerRefs = applications.flatMap(item => item.modelBackedConsumerRefs || []);
  const bindingRefs = (packet.promptQuality?.bindings || []).map(item => item.consumerRef);
  addDuplicateFinding(
    findings,
    consumerRefs,
    'duplicate_model_consumer',
    '$.workApplications',
    'model-backed consumer refs',
  );
  addDuplicateFinding(
    findings,
    bindingRefs,
    'duplicate_prompt_binding',
    '$.promptQuality.bindings',
    'prompt consumer bindings',
  );
  if (!sameSet(consumerRefs, bindingRefs)) {
    findings.push(
      issue(
        'prompt_binding_coverage_mismatch',
        'prompt bindings must exactly cover model-backed consumer refs',
        '$.promptQuality.bindings',
      ),
    );
  }
  for (const [index, binding] of (packet.promptQuality?.bindings || []).entries()) {
    if (
      binding.bindingState === 'validated_external' &&
      !(binding.validationEvidenceRefs || []).length
    ) {
      findings.push(
        issue(
          'validated_prompt_binding_without_evidence',
          'a validated_external prompt binding requires separate validation evidence',
          `$.promptQuality.bindings.${index}.validationEvidenceRefs`,
        ),
      );
    }
  }
  return findings;
}

function gateAndValidationFindings(packet) {
  const findings = [];
  const gates = packet.gateMatrix || [];
  const applications = new Map(
    (packet.workApplications || []).map(application => [application.applicationRef, application]),
  );
  addDuplicateFinding(
    findings,
    gates.map(gate => gate.gateId),
    'duplicate_gate',
    '$.gateMatrix',
    'gate ids',
  );
  if (
    !sameSet(
      gates.map(gate => gate.gateId),
      GATE_IDS,
    )
  ) {
    findings.push(
      issue(
        'incomplete_gate_matrix',
        `gateMatrix must contain exactly ${GATE_IDS.join(', ')}`,
        '$.gateMatrix',
      ),
    );
  }
  for (const [index, gate] of gates.entries()) {
    const pointer = `$.gateMatrix.${index}`;
    const application = applications.get(gate.subjectRef);
    if (!application || application.applicationDigest !== gate.subjectDigest) {
      findings.push(
        issue(
          'gate_subject_mismatch',
          'gate subject must resolve to an exact work application ref and digest',
          `${pointer}.subjectRef`,
        ),
      );
    }
    if (!existingArtifactRef(gate.ownerContractRef)) {
      findings.push(
        issue(
          'gate_owner_contract_missing',
          `${gate.ownerContractRef} must be a portable existing artifact`,
          `${pointer}.ownerContractRef`,
        ),
      );
    }
  }
  const authors = new Set(
    [
      ...(packet.domainAssessments || []).map(item => item.ownerRef),
      packet.synthesis?.synthesisOwnerRef,
      ...(packet.workApplications || []).map(item => item.ownerRef),
    ].filter(Boolean),
  );
  const validator = packet.validation?.validatorOwnerRef;
  if (authors.has(validator)) {
    findings.push(
      issue(
        'validator_is_author',
        'the packet validator must be distinct from assessment, synthesis, and work owners',
        '$.validation.validatorOwnerRef',
      ),
    );
  }
  for (const author of authors) {
    if (!(packet.validation?.independentFromRefs || []).includes(author)) {
      findings.push(
        issue(
          'validator_independence_incomplete',
          `${author} is absent from independentFromRefs`,
          '$.validation.independentFromRefs',
        ),
      );
    }
  }
  if ((packet.validation?.independentFromRefs || []).includes(validator)) {
    findings.push(
      issue(
        'validator_independence_self_reference',
        'validator cannot be independent from itself',
        '$.validation.independentFromRefs',
      ),
    );
  }
  const hasOpenContext = (packet.domainAssessments || []).some(
    item =>
      (item.unknowns || []).length ||
      (item.conflicts || []).some(conflict => conflict.disposition !== 'not_material'),
  );
  if (packet.validation?.decision === 'accepted' && hasOpenContext) {
    findings.push(
      issue(
        'unqualified_acceptance_with_open_context',
        'unknown or material conflict requires a limited, rejected, or unavailable decision',
        '$.validation.decision',
      ),
    );
  }
  return findings;
}

function privacyFindings(packet) {
  const findings = [];
  const prohibitedKeys =
    /^(promptBody|messages|transcript|rawResponse|privateReasoning|chainOfThought|credential|secret|apiKey|accessToken|refreshToken|sessionId|terminalHandle|runtimeHandle|providerLocator|providerWorkspace|providerEndpoint|queryMode|email|phone|personalData)$/i;
  const prohibitedValues = [
    { id: 'absolute_local_path', pattern: /(?:^|\s)(?:\/Users\/|\/home\/|[A-Za-z]:\\)/ },
    { id: 'file_uri', pattern: /\bfile:\/\//i },
    { id: 'runtime_terminal_handle', pattern: /\bterm_[a-z0-9-]{8,}\b/i },
    { id: 'credential_like_value', pattern: /\b(?:sk|ghp|glpat)-[A-Za-z0-9_-]{8,}\b/ },
    { id: 'bearer_credential_like_value', pattern: /\bBearer\s+[A-Za-z0-9._~+\/-]{8,}/i },
    { id: 'aws_credential_like_value', pattern: /\bAKIA[A-Z0-9]{16}\b/ },
    { id: 'credential_query_parameter', pattern: /[?&](?:access_token|api_key|token)=[^&\s]+/i },
  ];
  function visit(value, pointer) {
    if (Array.isArray(value))
      return value.forEach((item, index) => visit(item, `${pointer}.${index}`));
    if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) {
        if (prohibitedKeys.test(key))
          findings.push(
            issue('prohibited_retained_field', `${key} cannot be retained`, `${pointer}.${key}`),
          );
        visit(child, `${pointer}.${key}`);
      }
      return;
    }
    if (typeof value === 'string') {
      for (const rule of prohibitedValues) {
        if (rule.pattern.test(value))
          findings.push(
            issue(
              rule.id,
              'tracked research packets must use portable sanitized references',
              pointer,
            ),
          );
      }
    }
  }
  visit(packet, '$');
  return findings;
}

function packetFindings(packet) {
  const privacy = privacyFindings(packet);
  const findings = schemaFindings(packet, PACKET_SCHEMA, '$');
  if (findings.length) return [...findings, ...privacy];
  findings.push(...catalogFindings(CATALOG));
  const catalogDigest = computedDigest(CATALOG);
  if (packet.catalogBinding?.catalogRef !== CATALOG_REF)
    findings.push(
      issue(
        'catalog_ref_mismatch',
        `catalogRef must equal ${CATALOG_REF}`,
        '$.catalogBinding.catalogRef',
      ),
    );
  if (packet.catalogBinding?.catalogDigest !== catalogDigest)
    findings.push(
      issue(
        'catalog_binding_digest_mismatch',
        `catalogDigest must equal ${catalogDigest}`,
        '$.catalogBinding.catalogDigest',
      ),
    );
  if (packet.validation?.checkedCatalogDigest !== catalogDigest)
    findings.push(
      issue(
        'validation_catalog_digest_mismatch',
        `checkedCatalogDigest must equal ${catalogDigest}`,
        '$.validation.checkedCatalogDigest',
      ),
    );
  findings.push(...sourceFindings(packet));
  const assessment = assessmentFindings(packet);
  findings.push(...assessment.findings);
  findings.push(...crossDomainFindings(packet));
  findings.push(...synthesisFindings(packet, assessment));
  findings.push(...workApplicationFindings(packet, assessment));
  findings.push(...gateAndValidationFindings(packet));
  findings.push(...privacy);
  const expectedDigest = computedDigest(packet);
  if (packet.integrity?.digest !== expectedDigest)
    findings.push(
      issue(
        'packet_integrity_digest_mismatch',
        `packet digest must equal ${expectedDigest}`,
        '$.integrity.digest',
      ),
    );
  return findings.sort((left, right) =>
    `${left.pointer}:${left.id}:${left.reason}`.localeCompare(
      `${right.pointer}:${right.id}:${right.reason}`,
    ),
  );
}

function reportFor(file, packet) {
  const findings = packetFindings(packet);
  return {
    kind: 'architecture-domain-research-check-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    file,
    catalogRef: CATALOG_REF,
    acceptedAsEvidence: findings.length === 0,
    findings,
  };
}

function main(argv) {
  const args = [...argv];
  const pretty = args.includes('--pretty');
  const catalogOnly = args.includes('--catalog-only');
  const catalogDigestOnly = args.includes('--catalog-digest-only');
  const digestOnly = args.includes('--digest-only');
  const sourceSnapshotDigestOnly = args.includes('--source-snapshot-digest-only');
  const positional = args.filter(arg => !arg.startsWith('--'));

  if (catalogDigestOnly) {
    process.stdout.write(`${computedDigest(CATALOG)}\n`);
    return 0;
  }
  if (catalogOnly) {
    const findings = catalogFindings(CATALOG);
    process.stdout.write(
      `${JSON.stringify({ kind: 'architecture-domain-catalog-check-report/v1', status: 'report_only', authorityEffect: 'none', acceptedAsEvidence: findings.length === 0, findings }, null, pretty ? 2 : 0)}\n`,
    );
    return findings.length ? 1 : 0;
  }
  if (positional.length !== 1) {
    process.stderr.write(
      'usage: check_architecture_domain_research.cjs [--pretty|--digest-only|--source-snapshot-digest-only] <packet.json> | --catalog-only | --catalog-digest-only\n',
    );
    return 2;
  }
  const file = path.resolve(positional[0]);
  const packet = loadJson(file);
  if (digestOnly) {
    process.stdout.write(`${computedDigest(packet)}\n`);
    return 0;
  }
  if (sourceSnapshotDigestOnly) {
    process.stdout.write(`${computedSourceSnapshotDigest(packet.sourceSnapshot?.sources || [])}\n`);
    return 0;
  }
  const report = reportFor(file, packet);
  process.stdout.write(`${JSON.stringify(report, null, pretty ? 2 : 0)}\n`);
  return report.acceptedAsEvidence ? 0 : 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {
  CATALOG,
  CATALOG_REF,
  GATE_IDS,
  catalogFindings,
  computedDigest,
  computedApplicationDigest,
  computedSourceSnapshotDigest,
  fileDigest,
  packetFindings,
  reportFor,
};
