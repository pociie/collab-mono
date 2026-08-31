#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const Ajv2020 = require('ajv/dist/2020').default;
const {
  admissionRecords,
  collectCompletionInventories,
  dirtyContentManifest,
  effectiveLoopTexts,
  inventoryFor,
  materialRuleRecords,
} = require('./collect_artifact_governance_baseline.cjs');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE_ROOT, 'schemas/artifact-governance-baseline.schema.json'),
    'utf8',
  ),
);
const ajv = new Ajv2020({ allErrors: true, strict: true });
ajv.addFormat('date-time', value => Number.isFinite(Date.parse(value)));
const validateSchema = ajv.compile(SCHEMA);
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../..');
const SOURCE_CATALOG_REF =
  'artifacts/agent-loop/improvement/engineering-optimization/vocabularies/artifact-governance-baseline-source.json';
const MODE_CATALOG_REF =
  'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode.policy.json';
const ROUTING_POLICY_REF =
  'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-routing.policy.json';
const PATTERN_CATALOG_REF =
  'artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-pattern-selection-vocabulary.json';
const ROLE_CATALOG_REF = 'artifacts/agents/spec/policy/agent-responsibility.policy.json';
const SOURCE_CATALOG = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, SOURCE_CATALOG_REF), 'utf8'),
);
const MODE_CATALOG = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, MODE_CATALOG_REF), 'utf8'));
const ROUTING_POLICY = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, ROUTING_POLICY_REF), 'utf8'),
);
const PATTERN_CATALOG = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, PATTERN_CATALOG_REF), 'utf8'),
);
const ROLE_CATALOG = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, ROLE_CATALOG_REF), 'utf8'));
const REQUIRED_GUARDRAILS = [
  'authority',
  'correctness',
  'privacy',
  'recoverability',
  'semantic_closure',
];
const REQUIRED_COVERAGE_DIMENSIONS = ['file', 'relationship', 'route', 'rule', 'runtime'];
const REQUIRED_MATRIX_NAMES = [
  'coordinators',
  'environments',
  'modes',
  'patterns',
  'providers',
  'reusableFamilies',
  'roles',
  'runtimes',
  'surfaces',
];
const REQUIRED_OPTIMIZATION_DIMENSIONS = [
  'evaluation',
  'graph',
  'input',
  'maintenance',
  'payload',
  'platform',
  'property',
  'reassessment',
  'repetition',
  'rollback',
  'shifted_cost',
  'telemetry',
  'tool_revision',
  'variance',
  'worktree',
];
const REQUIRED_P_EWO_011_DIMENSIONS = [
  'adapter_translation',
  'bounded_route_closure',
  'domain_qualification',
  'domain_slice_migration',
  'relationship_coverage',
  'rule_coverage',
  'runtime_parity',
];

function finding(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function sha256(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function exactIds(items) {
  return items.map(item => item.id).sort();
}

function equalJson(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function findingIdentity(item) {
  return sha256(JSON.stringify([item.idDigest, item.messageDigest]));
}

function findingContentDigest(display, limit, fullLength, suffixDigest) {
  return sha256(JSON.stringify([display, limit, fullLength, suffixDigest]));
}

function findingProjectionValid(item) {
  const binding = item.contentBinding;
  if (!Array.isArray(binding) || binding.length !== 7) return false;
  const [idLimit, idLength, idSuffixDigest, messageLimit, messageLength, messageSuffixDigest] =
    binding;
  if (
    idLimit !== 120 ||
    messageLimit !== 500 ||
    !Number.isInteger(idLength) ||
    !Number.isInteger(messageLength) ||
    idLength < item.id.length ||
    messageLength < item.message.length ||
    item.id.length !== Math.min(idLimit, idLength) ||
    item.message.length !== Math.min(messageLimit, messageLength) ||
    (idLength <= idLimit && idSuffixDigest !== sha256('')) ||
    (messageLength <= messageLimit && messageSuffixDigest !== sha256('')) ||
    item.idDigest !== findingContentDigest(item.id, idLimit, idLength, idSuffixDigest) ||
    item.messageDigest !==
      findingContentDigest(item.message, messageLimit, messageLength, messageSuffixDigest) ||
    item.identity !== findingIdentity(item) ||
    binding[6] !== sha256(JSON.stringify([item.identity, item.occurrenceCount]))
  ) {
    return false;
  }
  return true;
}

function withOccurrenceCount(item, occurrenceCount) {
  const result = { ...item, occurrenceCount, contentBinding: [...item.contentBinding] };
  result.contentBinding[6] = sha256(JSON.stringify([result.identity, occurrenceCount]));
  return result;
}

function normalizeFindings(items) {
  return [...items]
    .map(item => ({ ...item, identity: findingIdentity(item) }))
    .sort((left, right) => left.identity.localeCompare(right.identity));
}

function git(args, encoding = 'utf8') {
  return execFileSync('git', args, { cwd: REPO_ROOT, encoding });
}

function expectedCatalogComponents() {
  const catalogComponent = (
    id,
    sourceRef,
    semanticResponsibility,
    runtimeResponsibility,
    effectResponsibility,
    semanticOwner,
  ) => ({
    id,
    sourceRef,
    semanticResponsibility,
    runtimeResponsibility,
    effectResponsibility,
    semanticOwner,
  });
  return {
    environments: SOURCE_CATALOG.environmentComponents,
    runtimes: SOURCE_CATALOG.runtimeComponents,
    providers: SOURCE_CATALOG.providerComponents,
    modes: MODE_CATALOG.modes.map(item =>
      catalogComponent(
        item.id,
        MODE_CATALOG_REF,
        item.summary,
        `candidate capabilities: ${item.candidateCapabilities.join(', ')}`,
        `authority effect: ${item.authorityEffect}`,
        'execution-mode-owner',
      ),
    ),
    coordinators: SOURCE_CATALOG.coordinatorComponents,
    patterns: PATTERN_CATALOG.patterns.map(item =>
      catalogComponent(
        item.id,
        PATTERN_CATALOG_REF,
        item.summary,
        'pattern activation requires its own execution evidence',
        'report-only selection evidence',
        'workflow-pattern-owner',
      ),
    ),
    roles: ROLE_CATALOG.responsibilities.map(item =>
      catalogComponent(
        item.id,
        ROLE_CATALOG_REF,
        `owns: ${item.owns.join(', ')}`,
        `default authority mode: ${item.defaultAuthorityMode}`,
        `must not own: ${item.mustNotOwn.join(', ')}`,
        'agent-responsibility-owner',
      ),
    ),
    surfaces: SOURCE_CATALOG.executionSurfaces,
    reusableFamilies: SOURCE_CATALOG.reusableFamilies,
  };
}

function expectedInventorySidecar(record, candidateState) {
  const admissions = admissionRecords(candidateState.effectiveTexts, SOURCE_CATALOG);
  return {
    kind: 'artifact-governance-inventory/v1',
    status: 'report_only',
    authorityEffect: 'none',
    sourceBaselineDigest: record.sourceSnapshots.committed.contentManifestDigest,
    effectiveCandidateDigest: record.sourceSnapshots.dirtyOverlay.loopContentManifestDigest,
    admissionSourceRef: SOURCE_CATALOG_REF,
    admissionSourceDigest: record.admissionSource.sourceDigest,
    sourceSnapshot: record.sourceSnapshots,
    comparison: record.inventoryComparison,
    entries: candidateState.effectiveTexts.map(item => ({
      path: item.relative,
      classification: item.classification,
      bytes: item.bytes,
      lines: item.lines,
      digest: item.digest,
      admission: admissions.find(admission => admission.path === item.relative),
    })),
    materialRuleCandidates: materialRuleRecords(
      candidateState.effectiveTexts,
      SOURCE_CATALOG.materialRuleGrammar,
    ),
  };
}

function validate(record, options = {}) {
  const findings = [];
  if (!validateSchema(record)) {
    findings.push(
      ...validateSchema.errors.map(error =>
        finding('AGB-SCHEMA-001', error.message, error.instancePath || '$'),
      ),
    );
    return { valid: false, findings };
  }

  const isExample = record.inventory.manifestRef.endsWith('-example');
  let candidateState = null;
  if (!isExample) {
    try {
      const committedTexts = effectiveLoopTexts(REPO_ROOT, record.objective.head, []);
      const effectiveTexts = effectiveLoopTexts(REPO_ROOT, record.objective.head);
      candidateState = {
        committedTexts,
        committedInventory: inventoryFor(committedTexts),
        effectiveTexts,
        effectiveInventory: inventoryFor(effectiveTexts),
        effectivePaths: effectiveTexts.map(item => item.relative),
        dirtyManifest: dirtyContentManifest(REPO_ROOT),
      };
    } catch (error) {
      findings.push(
        finding(
          'AGB-SNAPSHOT-003',
          `effective committed-plus-overlay candidate could not be recomputed: ${error.code || error.message}`,
        ),
      );
    }
  }

  const guardrailIds = record.guardrails.map(item => item.id).sort();
  if (JSON.stringify(guardrailIds) !== JSON.stringify(REQUIRED_GUARDRAILS)) {
    findings.push(
      finding(
        'AGB-GUARDRAIL-001',
        'guardrails must contain every non-compensatory dimension exactly once',
      ),
    );
  }

  const defaultContext = record.documentation.defaultContext;
  const expectedTokens = Math.ceil(defaultContext.bytes / 4);
  if (defaultContext.tokenEstimate !== expectedTokens) {
    findings.push(
      finding(
        'AGB-CONTEXT-001',
        'default-context token estimate must use the declared bytes-divided-by-four approximation',
        '$.documentation.defaultContext.tokenEstimate',
      ),
    );
  }

  const classifiedFileCount = Object.values(record.inventory.classificationCounts).reduce(
    (total, value) => total + value,
    0,
  );
  if (classifiedFileCount !== record.inventory.totalFiles) {
    findings.push(
      finding(
        'AGB-INVENTORY-001',
        'eligibility classification counts must equal the exact file inventory count',
        '$.inventory.classificationCounts',
      ),
    );
  }

  const admission = record.admissionSource;
  const admissionPaths = admission.records.map(item => item.path);
  const admittedPaths = admission.records
    .filter(item => item.admissionStatus === 'admitted')
    .map(item => item.path)
    .sort();
  if (
    admission.sourceRef !== SOURCE_CATALOG_REF ||
    admission.sourceDigest !== sha256(fs.readFileSync(path.join(REPO_ROOT, SOURCE_CATALOG_REF))) ||
    admission.policyVersion !== SOURCE_CATALOG.catalogVersion ||
    admission.recordCount !== admission.records.length ||
    admission.records.length !== record.sourceSnapshots.dirtyOverlay.loopFileCount ||
    new Set(admissionPaths).size !== admissionPaths.length
  ) {
    findings.push(
      finding(
        'AGB-ADMISSION-002',
        'independent admission source, record count, and per-file identities must be exact',
      ),
    );
  }
  const expectedAdmissionDigest = sha256(
    admission.records.map(item => `${item.path}\0${item.policyId || 'unavailable'}`).join('\0'),
  );
  if (
    admission.recordSetDigest !== expectedAdmissionDigest ||
    record.inventoryComparison.admittedSetDigest !== sha256(admittedPaths.join('\0'))
  ) {
    findings.push(
      finding(
        'AGB-ADMISSION-003',
        'admission equality must derive from explicit admission records',
      ),
    );
  }
  for (const [index, item] of admission.records.entries()) {
    if (
      item.admissionStatus === 'admitted' &&
      [
        item.policyId,
        item.purpose,
        item.semanticOwner,
        item.stateClass,
        item.lifecycle,
        item.authority,
        item.privacyRetention,
        item.canonicalRoot,
        item.indexRegistryDisposition,
      ].some(value => value === null || value === '')
    ) {
      findings.push(
        finding(
          'AGB-ADMISSION-004',
          'every admitted file requires purpose, owner or owner_pending, state, lifecycle, authority, privacy/retention, canonical-root and index disposition',
          `$.admissionSource.records[${index}]`,
        ),
      );
    }
    if (item.semanticOwner === 'owner_pending' && !item.limitation) {
      findings.push(
        finding(
          'AGB-ADMISSION-005',
          'owner_pending admission requires an explicit limitation',
          `$.admissionSource.records[${index}].semanticOwner`,
        ),
      );
    }
  }
  const closedPolicies = SOURCE_CATALOG.fileAdmissionPolicies;
  if (
    new Set(closedPolicies.map(item => item.id)).size !== closedPolicies.length ||
    closedPolicies.some(
      item =>
        !item.pathRegex.startsWith('^') ||
        !item.pathRegex.endsWith('$') ||
        item.pathRegex === '^.*$' ||
        item.pathRegex === '.*',
    )
  ) {
    findings.push(
      finding(
        'AGB-ADMISSION-006',
        'admission policies must be unique, anchored, closed, and must not include a catch-all',
      ),
    );
  }
  if (!isExample && candidateState) {
    try {
      const expectedAdmissions = admissionRecords(candidateState.effectiveTexts, SOURCE_CATALOG);
      const ambiguous = candidateState.effectivePaths.filter(
        relative =>
          closedPolicies.filter(policy => new RegExp(policy.pathRegex).test(relative)).length !== 1,
      );
      if (ambiguous.length > 0 || !equalJson(admission.records, expectedAdmissions)) {
        findings.push(
          finding(
            'AGB-ADMISSION-007',
            'every effective candidate admission fact must equal its one exact matched source policy',
          ),
        );
      }
    } catch (error) {
      findings.push(
        finding(
          'AGB-ADMISSION-008',
          `effective candidate admission source could not be recomputed: ${error.code || error.message}`,
        ),
      );
    }
  }

  const ruleCandidates = record.materialRuleCandidates;
  if (
    new Set(ruleCandidates.map(item => item.candidateId)).size !== ruleCandidates.length ||
    new Set(ruleCandidates.map(item => item.sourceLocation)).size !== ruleCandidates.length ||
    ruleCandidates.length !== record.coverageDimensions.rule.total
  ) {
    findings.push(
      finding(
        'AGB-RULE-001',
        'material rule candidates require stable unique identities, source locations and exact coverage totals',
      ),
    );
  }
  const pendingRuleFields = [
    'currentDomain',
    'semanticOwner',
    'secondaryDomains',
    'providedContracts',
    'consumedContracts',
    'translationOwner',
    'runtimeConsumers',
    'deliveryPaths',
    'enforcement',
  ];
  for (const [index, item] of ruleCandidates.entries()) {
    for (const field of pendingRuleFields) {
      if (['unavailable', 'conflicting'].includes(item[field].status) && !item[field].limitation) {
        findings.push(
          finding(
            'AGB-RULE-002',
            `${field} pending/conflicting rule evidence requires a typed limitation`,
            `$.materialRuleCandidates[${index}].${field}`,
          ),
        );
      }
    }
  }
  if (!isExample) {
    try {
      const expectedRules = materialRuleRecords(
        candidateState?.effectiveTexts || [],
        SOURCE_CATALOG.materialRuleGrammar,
      ).map(item => ({
        candidateId: item.candidateId,
        declaredId: item.declaredId,
        ruleKind: item.ruleKind,
        sourceLocation: item.sourceLocation,
        sourceRef: item.sourceRef,
      }));
      const actualRules = ruleCandidates.map(item => ({
        candidateId: item.candidateId,
        declaredId: item.declaredId,
        ruleKind: item.ruleKind,
        sourceLocation: item.sourceLocation,
        sourceRef: item.sourceRef,
      }));
      if (!equalJson(actualRules, expectedRules)) {
        findings.push(
          finding(
            'AGB-RULE-003',
            'material-rule candidate identity, kind, declared ID and exact location must recompute from committed plus overlay content',
          ),
        );
      }
    } catch (error) {
      findings.push(
        finding(
          'AGB-RULE-004',
          `material-rule source projection could not be recomputed: ${error.code || error.message}`,
        ),
      );
    }
  }

  const requiredCompletionInventories = [
    'preContractHistory',
    'providerCapabilityProbes',
    'reportTopicIndex',
    'requiredJoinEdges',
    'reviewSubjectResultGaps',
    'standaloneReportExceptions',
  ];
  if (!equalJson(Object.keys(record.completionInventories).sort(), requiredCompletionInventories)) {
    findings.push(
      finding(
        'AGB-COMPLETION-001',
        'all six separately named Phase 00 completion inventories are required',
      ),
    );
  }
  for (const [name, inventory] of Object.entries(record.completionInventories)) {
    const ids = inventory.entries.map(item => item.id);
    const expectedDigest = sha256(
      JSON.stringify(
        inventory.entries.map(item => ({
          id: item.id,
          subjectRef: item.subjectRef,
          status: item.status,
          digest: item.digest,
        })),
      ),
    );
    if (
      inventory.snapshot.head !== record.objective.head ||
      inventory.snapshot.tree !== record.objective.tree ||
      inventory.snapshot.sourceSetDigest !== expectedDigest ||
      new Set(ids).size !== ids.length
    ) {
      findings.push(
        finding(
          'AGB-COMPLETION-002',
          `${name} must bind a unique exhaustive entry set to the exact HEAD and tree`,
        ),
      );
    }
    const hasUnavailable = inventory.entries.some(item => item.status === 'unavailable');
    const hasPartial = inventory.entries.some(item => ['gap', 'limited'].includes(item.status));
    const expectedStatus =
      inventory.entries.length === 0 || hasUnavailable
        ? 'unavailable'
        : hasPartial
          ? 'partial'
          : 'complete';
    if (
      inventory.status !== expectedStatus ||
      (inventory.status !== 'complete' && !inventory.limitation)
    ) {
      findings.push(
        finding(
          'AGB-COMPLETION-003',
          `${name} aggregate status and limitation must preserve typed entry availability`,
        ),
      );
    }
    for (const entry of inventory.entries) {
      if (
        (entry.status === 'observed' && (entry.digest === null || entry.limitation !== null)) ||
        (entry.status !== 'observed' && !entry.limitation) ||
        (entry.status === 'unavailable' && entry.digest !== null)
      ) {
        findings.push(
          finding(
            'AGB-COMPLETION-004',
            `${name}.${entry.id} must preserve observed, excluded, gap, limited or unavailable evidence exactly`,
          ),
        );
      }
    }
  }
  if (!record.inventory.manifestRef.endsWith('-example')) {
    try {
      const expectedInventories = collectCompletionInventories(
        REPO_ROOT,
        record.objective.head,
        record.objective.tree,
        SOURCE_CATALOG,
      );
      if (!equalJson(record.completionInventories, expectedInventories)) {
        findings.push(
          finding(
            'AGB-COMPLETION-005',
            'completion inventories must exactly recompute from their declared snapshot sources and typed gaps',
          ),
        );
      }
    } catch (error) {
      findings.push(
        finding(
          'AGB-COMPLETION-006',
          `completion inventories could not be recomputed: ${error.code || error.message}`,
        ),
      );
    }
  }

  const committed = record.sourceSnapshots.committed;
  const overlay = record.sourceSnapshots.dirtyOverlay;
  if (
    committed.head !== record.objective.head ||
    committed.tree !== record.objective.tree ||
    committed.contentManifestDigest !== record.inventory.manifestDigest
  ) {
    findings.push(
      finding(
        'AGB-SNAPSHOT-001',
        'committed snapshot identity must match the objective and committed inventory',
      ),
    );
  }
  if (
    candidateState &&
    (committed.fileCount !== candidateState.committedInventory.totalFiles ||
      committed.fileSetDigest !==
        sha256(candidateState.committedTexts.map(item => item.relative).join('\0')) ||
      committed.contentManifestDigest !== candidateState.committedInventory.manifestDigest ||
      !equalJson(record.inventory, candidateState.committedInventory))
  ) {
    findings.push(
      finding(
        'AGB-SNAPSHOT-004',
        'committed base count, file set, content manifest and inventory must recompute from exact Git objects',
      ),
    );
  }
  if (
    overlay.pathCount !== overlay.paths.length ||
    overlay.pathCount !== record.objective.dirtyPathCount ||
    overlay.manifestDigest !== record.objective.dirtyManifestDigest ||
    (overlay.status === 'clean') !== (overlay.pathCount === 0)
  ) {
    findings.push(
      finding(
        'AGB-SNAPSHOT-002',
        'dirty overlay identity and path count must remain separate and exact',
      ),
    );
  }
  if (
    candidateState &&
    (!equalJson(overlay.paths, candidateState.dirtyManifest.paths) ||
      overlay.pathCount !== candidateState.dirtyManifest.paths.length ||
      overlay.manifestDigest !== candidateState.dirtyManifest.digest ||
      overlay.loopFileCount !== candidateState.effectiveInventory.totalFiles ||
      overlay.loopFileSetDigest !== sha256(candidateState.effectivePaths.join('\0')) ||
      overlay.loopContentManifestDigest !== candidateState.effectiveInventory.manifestDigest)
  ) {
    findings.push(
      finding(
        'AGB-SNAPSHOT-005',
        'dirty paths and effective Loop count, file set and content manifest must recompute from committed Git objects plus the current overlay',
      ),
    );
  }

  const comparison = record.inventoryComparison;
  const hasSetGaps =
    comparison.eligibilityGaps.length > 0 ||
    comparison.admissionGaps.length > 0 ||
    comparison.extraAdmissions.length > 0;
  if (
    comparison.trackedFileCount !== overlay.loopFileCount ||
    comparison.admittedFileCount + comparison.admissionGaps.length !==
      comparison.trackedFileCount ||
    (comparison.equalityStatus === 'equal') !== !hasSetGaps ||
    (comparison.equalityStatus === 'equal' &&
      comparison.trackedSetDigest !== comparison.admittedSetDigest)
  ) {
    findings.push(
      finding('AGB-ADMISSION-001', 'tracked and admitted inventory equality is inconsistent'),
    );
  }
  if (candidateState) {
    const expectedAdmissions = admissionRecords(candidateState.effectiveTexts, SOURCE_CATALOG);
    const expectedAdmittedPaths = expectedAdmissions
      .filter(item => item.admissionStatus === 'admitted')
      .map(item => item.path)
      .sort();
    const expectedEligibilityGaps = expectedAdmissions
      .filter(item => item.admissionStatus !== 'admitted')
      .map(item => ({ path: item.path, reason: item.limitation }));
    const expectedAdmissionGaps = candidateState.effectivePaths
      .filter(relative => !expectedAdmittedPaths.includes(relative))
      .map(relative => ({
        path: relative,
        reason: 'tracked path is absent from admitted inventory',
      }));
    const expectedExtraAdmissions = expectedAdmittedPaths
      .filter(relative => !candidateState.effectivePaths.includes(relative))
      .map(relative => ({
        path: relative,
        reason: 'admitted path is absent from effective committed-plus-overlay set',
      }));
    const expectedComparison = {
      scope: 'artifacts/loop-architecture',
      trackedFileCount: candidateState.effectivePaths.length,
      admittedFileCount: expectedAdmittedPaths.length,
      trackedSetDigest: sha256(candidateState.effectivePaths.join('\0')),
      admittedSetDigest: sha256(expectedAdmittedPaths.join('\0')),
      eligibilityGaps: expectedEligibilityGaps,
      admissionGaps: expectedAdmissionGaps,
      extraAdmissions: expectedExtraAdmissions,
      equalityStatus:
        expectedEligibilityGaps.length === 0 &&
        expectedAdmissionGaps.length === 0 &&
        expectedExtraAdmissions.length === 0
          ? 'equal'
          : 'gaps',
    };
    const expectedFileCoverage = {
      status:
        expectedAdmissionGaps.length === 0 && expectedExtraAdmissions.length === 0
          ? 'complete'
          : 'partial',
      total: candidateState.effectivePaths.length,
      covered: candidateState.effectivePaths.length - expectedAdmissionGaps.length,
      gaps: [...expectedAdmissionGaps, ...expectedExtraAdmissions],
    };
    if (
      !equalJson(comparison, expectedComparison) ||
      !equalJson(record.coverageDimensions.file, expectedFileCoverage)
    ) {
      findings.push(
        finding(
          'AGB-ADMISSION-009',
          'effective candidate comparison and file coverage must equal independently recomputed admissions',
        ),
      );
    }
  }

  if (
    JSON.stringify(Object.keys(record.coverageDimensions).sort()) !==
    JSON.stringify(REQUIRED_COVERAGE_DIMENSIONS)
  ) {
    findings.push(
      finding(
        'AGB-COVERAGE-001',
        'file, rule, relationship, route and runtime coverage are required separately',
      ),
    );
  }
  for (const [name, coverage] of Object.entries(record.coverageDimensions)) {
    if (coverage.covered > coverage.total) {
      findings.push(finding('AGB-COVERAGE-002', `${name} coverage exceeds its declared total`));
    }
    if (coverage.status === 'unavailable' && coverage.gaps.length === 0) {
      findings.push(
        finding('AGB-COVERAGE-003', `${name} unavailable coverage requires a typed gap`),
      );
    }
  }
  for (const [requirementId, expectedIds] of [
    ['P-EWO-011', REQUIRED_P_EWO_011_DIMENSIONS],
    ['P-EWO-012', REQUIRED_OPTIMIZATION_DIMENSIONS],
  ]) {
    const field = requirementId === 'P-EWO-011' ? 'pEwo011' : 'pEwo012';
    const entries = record.requirementCoverage[field];
    const ids = entries.map(item => item.id).sort();
    if (new Set(ids).size !== ids.length || JSON.stringify(ids) !== JSON.stringify(expectedIds)) {
      findings.push(
        finding('AGB-REQUIREMENT-001', `${requirementId} dimensions are required exactly once`),
      );
    }
    for (const item of entries) {
      if (item.status === 'observed' && item.limitation !== null) {
        findings.push(
          finding(
            'AGB-REQUIREMENT-002',
            `${requirementId}.${item.id} observed coverage cannot carry a limitation`,
          ),
        );
      }
      if (item.status !== 'observed' && !item.limitation) {
        findings.push(
          finding(
            'AGB-REQUIREMENT-003',
            `${requirementId}.${item.id} partial/unavailable coverage requires a limitation`,
          ),
        );
      }
    }
  }

  const checkerIds = record.checkerObservations.map(item => item.id);
  if (new Set(checkerIds).size !== checkerIds.length) {
    findings.push(finding('AGB-CHECK-001', 'checker observation identities must be unique'));
  }

  let unavailableValueObserved = defaultContext.hopCount === null;
  for (const [index, observation] of record.checkerObservations.entries()) {
    const values = [
      observation.wallMs,
      observation.cpuMs,
      observation.maxRssBytes,
      observation.processCount,
      observation.filesRead,
      observation.parseCount,
      observation.hashCount,
    ];
    unavailableValueObserved ||= values.some(value => value === null);
    if (
      !observation.id.endsWith(`-${observation.target}-${observation.condition}`) ||
      observation.commandDigest !== observation.inputDigest ||
      (observation.condition === 'cold' && observation.warmupRuns !== 0) ||
      (observation.condition === 'warm' && observation.warmupRuns < 1)
    ) {
      findings.push(
        finding(
          'AGB-CHECK-006',
          'checker identity, target, condition, input, command and warmup evidence must agree',
          `$.checkerObservations[${index}]`,
        ),
      );
    }
    if (observation.status === 'unavailable' && observation.resultDigest !== null) {
      findings.push(
        finding(
          'AGB-CHECK-002',
          'an unavailable checker observation cannot claim a result digest',
          `$.checkerObservations[${index}].resultDigest`,
        ),
      );
    }
    if (
      observation.status !== 'unavailable' &&
      (observation.wallMs === null || observation.resultDigest === null)
    ) {
      findings.push(
        finding(
          'AGB-CHECK-003',
          'an executed checker requires wall time and an exact result digest',
          `$.checkerObservations[${index}]`,
        ),
      );
    }
    if (observation.repetitions === 1 && observation.wallVarianceMs2 !== null) {
      findings.push(finding('AGB-CHECK-004', 'one repetition cannot claim a variance measurement'));
    }
    if (observation.repetitions > 1 && observation.wallVarianceMs2 === null) {
      findings.push(
        finding('AGB-CHECK-005', 'repeated checker evidence requires wall-time variance'),
      );
    }
  }

  const packetIds = record.checkerFindingPackets.map(item => item.checkerId);
  if (new Set(packetIds).size !== packetIds.length) {
    findings.push(finding('AGB-FINDING-001', 'checker finding packet identities must be unique'));
  }
  const overlayCheckerIds = record.checkerObservations
    .filter(item => item.target === 'overlay')
    .map(item => item.id)
    .sort();
  if (!equalJson([...packetIds].sort(), overlayCheckerIds)) {
    findings.push(
      finding(
        'AGB-FINDING-004',
        'every overlay checker observation requires exactly one retained committed comparison packet',
      ),
    );
  }
  for (const packet of record.checkerFindingPackets) {
    const overlayObservation = record.checkerObservations.find(
      item => item.id === packet.checkerId,
    );
    const committedObservation = record.checkerObservations.find(
      item => item.id === packet.baselineCheckerId,
    );
    if (
      !overlayObservation ||
      !committedObservation ||
      overlayObservation.target !== 'overlay' ||
      committedObservation.target !== 'committed' ||
      overlayObservation.condition !== committedObservation.condition ||
      overlayObservation.inputDigest !== committedObservation.inputDigest ||
      overlayObservation.commandDigest !== committedObservation.commandDigest ||
      overlayObservation.repetitions !== committedObservation.repetitions
    ) {
      findings.push(
        finding(
          'AGB-FINDING-009',
          'finding comparison must bind matched committed and overlay observations',
        ),
      );
    }
    if ((packet.structuralValidity === 'unavailable') !== (packet.resultDigest === null)) {
      findings.push(
        finding('AGB-FINDING-008', 'structural availability and result digest must agree'),
      );
    }
    if (
      (packet.baselineStructuralValidity === 'unavailable') !==
      (packet.baselineResultDigest === null)
    ) {
      findings.push(
        finding(
          'AGB-FINDING-007',
          'committed structural availability and baseline result digest must agree',
        ),
      );
    }
    if (
      packet.structuralValidity === 'invalid' &&
      !['preexisting', 'new', 'conflicting', 'unavailable'].includes(packet.findingDisposition)
    ) {
      findings.push(
        finding('AGB-FINDING-002', 'an invalid result requires a failed-finding disposition'),
      );
    }
    if (
      ['unavailable', 'conflicting'].includes(packet.structuralValidity) &&
      (!packet.limitation || packet.findingDisposition !== packet.structuralValidity)
    ) {
      findings.push(
        finding(
          'AGB-FINDING-003',
          'unavailable or conflicting results require a matching disposition and limitation',
        ),
      );
    }
    if (
      packet.baselineStructuralValidity === 'unavailable' &&
      (packet.findingDisposition !== 'unavailable' || !packet.limitation)
    ) {
      findings.push(
        finding(
          'AGB-FINDING-005',
          'an unavailable committed comparison requires an unavailable disposition and limitation',
        ),
      );
    }
    if (
      packet.baselineStructuralValidity === 'invalid' &&
      packet.structuralValidity === 'valid' &&
      packet.findingDisposition !== 'resolved'
    ) {
      findings.push(
        finding(
          'AGB-FINDING-006',
          'a committed failure followed by structural validity must be resolved',
        ),
      );
    }
    if (!equalJson(packet.findings, packet.overlayFindings)) {
      findings.push(
        finding('AGB-FINDING-010', 'legacy findings projection must equal overlay findings'),
      );
    }
    for (const findingSet of [
      packet.committedFindings,
      packet.overlayFindings,
      packet.findingDeltas.preexisting,
      packet.findingDeltas.new,
      packet.findingDeltas.resolved,
    ]) {
      if (
        findingSet.some(
          item =>
            !findingProjectionValid(item) ||
            !Number.isInteger(item.occurrenceCount) ||
            item.occurrenceCount < 1,
        ) ||
        new Set(findingSet.map(item => item.identity)).size !== findingSet.length
      ) {
        findings.push(
          finding('AGB-FINDING-011', 'finding identities must be exact, stable and unique'),
        );
      }
    }
    if (packet.findingDeltas.status === 'comparable') {
      const committed = normalizeFindings(packet.committedFindings);
      const overlayFindings = normalizeFindings(packet.overlayFindings);
      const committedIds = new Set(committed.map(item => item.identity));
      const overlayIds = new Set(overlayFindings.map(item => item.identity));
      const committedByIdentity = new Map(committed.map(item => [item.identity, item]));
      const overlayByIdentity = new Map(overlayFindings.map(item => [item.identity, item]));
      const expectedDeltas = {
        status: 'comparable',
        preexisting: overlayFindings
          .filter(item => committedIds.has(item.identity))
          .map(item =>
            withOccurrenceCount(
              item,
              Math.min(
                item.occurrenceCount,
                committedByIdentity.get(item.identity).occurrenceCount,
              ),
            ),
          ),
        new: overlayFindings
          .filter(
            item =>
              item.occurrenceCount > (committedByIdentity.get(item.identity)?.occurrenceCount || 0),
          )
          .map(item =>
            withOccurrenceCount(
              item,
              item.occurrenceCount - (committedByIdentity.get(item.identity)?.occurrenceCount || 0),
            ),
          ),
        resolved: committed
          .filter(
            item =>
              item.occurrenceCount > (overlayByIdentity.get(item.identity)?.occurrenceCount || 0),
          )
          .map(item =>
            withOccurrenceCount(
              item,
              item.occurrenceCount - (overlayByIdentity.get(item.identity)?.occurrenceCount || 0),
            ),
          ),
      };
      if (!equalJson(packet.findingDeltas, expectedDeltas)) {
        findings.push(
          finding(
            'AGB-FINDING-012',
            'preexisting, new and resolved findings must be exact set deltas',
          ),
        );
      }
    } else if (
      packet.findingDeltas.preexisting.length > 0 ||
      packet.findingDeltas.new.length > 0 ||
      packet.findingDeltas.resolved.length > 0
    ) {
      findings.push(
        finding(
          'AGB-FINDING-013',
          'unavailable or conflicting comparisons cannot substitute finding deltas',
        ),
      );
    }
  }

  if (
    JSON.stringify(Object.keys(record.coverageMatrices).sort()) !==
    JSON.stringify(REQUIRED_MATRIX_NAMES)
  ) {
    findings.push(finding('AGB-MATRIX-001', 'every Phase 00 coverage matrix is required'));
  }
  const expectedComponents = expectedCatalogComponents();
  const expectedMatrixIds = Object.fromEntries(
    Object.entries(expectedComponents).map(([name, items]) => [name, exactIds(items)]),
  );
  const lifecycleFields = [
    'compatibility',
    'selection',
    'activation',
    'completion',
    'acceptance',
    'convergence',
    'runtimeConsumer',
  ];
  for (const [matrixName, entries] of Object.entries(record.coverageMatrices)) {
    const ids = entries.map(item => item.id);
    if (new Set(ids).size !== ids.length) {
      findings.push(finding('AGB-MATRIX-002', `${matrixName} matrix identities must be unique`));
    }
    if (!equalJson([...ids].sort(), expectedMatrixIds[matrixName])) {
      findings.push(
        finding(
          'AGB-MATRIX-005',
          `${matrixName} must equal its governing catalog-derived component set`,
        ),
      );
    }
    for (const entry of entries) {
      const sourceEntry = expectedComponents[matrixName].find(item => item.id === entry.id);
      if (
        !sourceEntry ||
        ![
          'sourceRef',
          'semanticResponsibility',
          'runtimeResponsibility',
          'effectResponsibility',
          'semanticOwner',
        ].every(field => entry[field] === sourceEntry[field])
      ) {
        findings.push(
          finding(
            'AGB-MATRIX-007',
            `${matrixName}.${entry.id} responsibility, owner and source ref must exactly match its governing catalog row`,
          ),
        );
      }
      if (
        !entry.sourceRef.startsWith('provider:') &&
        !entry.sourceRef.startsWith('tool:') &&
        !fs.existsSync(path.join(REPO_ROOT, entry.sourceRef))
      ) {
        findings.push(
          finding(
            'AGB-MATRIX-006',
            `${matrixName}.${entry.id} source ref must resolve or be an explicit provider/tool ref`,
          ),
        );
      }
      for (const state of lifecycleFields) {
        const observation = entry[state];
        if (observation.status === 'unavailable' && !observation.limitation) {
          findings.push(
            finding(
              'AGB-MATRIX-003',
              `${matrixName}.${entry.id}.${state} unavailable requires a limitation`,
            ),
          );
        }
        if (observation.status === 'declared_without_consumer' && state !== 'runtimeConsumer') {
          findings.push(
            finding(
              'AGB-MATRIX-004',
              'declared_without_consumer is reserved for runtime-consumer coverage',
            ),
          );
        }
      }
    }
  }

  const relationPatternIds = record.compatibilityRelations.map(item => item.patternId).sort();
  if (
    new Set(relationPatternIds).size !== relationPatternIds.length ||
    !equalJson(relationPatternIds, expectedMatrixIds.patterns)
  ) {
    findings.push(
      finding(
        'AGB-RELATION-001',
        'every workflow pattern requires exactly one explicit cross-axis compatibility relation',
      ),
    );
  }
  const relationCoverage = {
    modes: new Set(),
    roles: new Set(),
    surfaces: new Set(),
    providers: new Set(),
    reusableFamilies: new Set(),
  };
  for (const relation of record.compatibilityRelations) {
    const expectedModes = MODE_CATALOG.modes
      .filter(mode => mode.compatiblePatterns.includes(relation.patternId))
      .map(mode => mode.id)
      .sort();
    const routingModes = (
      ROUTING_POLICY.architectureRoutingProfiles.find(item => item.id === relation.patternId)
        ?.compatibleModeIds || []
    )
      .slice()
      .sort();
    const binding = SOURCE_CATALOG.patternBindings.find(
      item => item.patternId === relation.patternId,
    );
    const comparable = equalJson(expectedModes, routingModes);
    const expectedCompatibility = {
      status: comparable ? 'declared' : 'conflicting',
      evidenceRefs: [MODE_CATALOG_REF, ROUTING_POLICY_REF, SOURCE_CATALOG_REF],
      limitation: comparable ? null : 'mode and routing-policy compatibility declarations conflict',
    };
    const expectedRuntimeConsumer = {
      status: binding?.runtimeConsumerStatus,
      evidenceRefs:
        binding?.runtimeConsumerStatus === 'declared_without_consumer' ? [SOURCE_CATALOG_REF] : [],
      limitation:
        binding?.runtimeConsumerStatus === 'unavailable'
          ? 'runtime consumer evidence was not probed for this compatibility relation'
          : null,
    };
    if (
      !binding ||
      relation.id !== `compatibility:${relation.patternId}` ||
      !equalJson([...relation.modeIds].sort(), expectedModes) ||
      !equalJson(expectedModes, routingModes) ||
      !equalJson([...relation.roleIds].sort(), [...binding.roleIds].sort()) ||
      !equalJson([...relation.surfaceIds].sort(), [...binding.surfaceIds].sort()) ||
      !equalJson([...relation.providerIds].sort(), [...binding.providerIds].sort()) ||
      !equalJson([...relation.reusableFamilyIds].sort(), [...binding.reusableFamilyIds].sort()) ||
      !equalJson(relation.compatibility, expectedCompatibility) ||
      !equalJson(relation.runtimeConsumer, expectedRuntimeConsumer)
    ) {
      findings.push(
        finding(
          'AGB-RELATION-002',
          `${relation.patternId} compatibility must exactly match mode, routing and responsibility catalogs`,
        ),
      );
    }
    for (const mode of relation.modeIds) relationCoverage.modes.add(mode);
    for (const role of relation.roleIds) relationCoverage.roles.add(role);
    for (const surface of relation.surfaceIds) relationCoverage.surfaces.add(surface);
    for (const provider of relation.providerIds) relationCoverage.providers.add(provider);
    for (const family of relation.reusableFamilyIds) {
      relationCoverage.reusableFamilies.add(family);
    }
  }
  for (const [axis, covered] of Object.entries(relationCoverage)) {
    if (!equalJson([...covered].sort(), expectedMatrixIds[axis])) {
      findings.push(
        finding(
          'AGB-RELATION-003',
          `${axis} requires exact cross-relation coverage without dropping unavailable facts`,
        ),
      );
    }
  }

  const toolIds = record.measurement.toolRevisions.map(item => item.id);
  if (new Set(toolIds).size !== toolIds.length) {
    findings.push(finding('AGB-MEASURE-001', 'invoked tool revision identities must be unique'));
  }
  for (const tool of record.measurement.toolRevisions) {
    if (
      (tool.status === 'observed' && (!tool.revision || tool.limitation !== null)) ||
      (tool.status !== 'observed' && (tool.revision !== null || !tool.limitation))
    ) {
      findings.push(
        finding(
          'AGB-MEASURE-002',
          `${tool.id} tool revision must be observed exactly or explicitly unavailable/conflicting`,
        ),
      );
    }
  }
  if (
    record.disposition === 'baseline_available' &&
    record.measurement.comparisonStatus !== 'complete'
  ) {
    findings.push(
      finding(
        'AGB-MEASURE-003',
        'an available baseline requires complete cold/warm committed/overlay comparison',
      ),
    );
  }
  if (record.measurement.comparisonStatus === 'complete') {
    const measuredCommandIds = record.measurement.commandRefs
      .filter(ref => ref !== 'command:collect-artifact-governance-baseline')
      .map(ref => ref.slice('command:'.length));
    for (const commandId of measuredCommandIds) {
      const expected = [
        `check:${commandId}-committed-cold`,
        `check:${commandId}-committed-warm`,
        `check:${commandId}-overlay-cold`,
        `check:${commandId}-overlay-warm`,
      ].sort();
      const observations = record.checkerObservations.filter(item =>
        item.id.startsWith(`check:${commandId}-`),
      );
      if (!equalJson(observations.map(item => item.id).sort(), expected)) {
        findings.push(
          finding(
            'AGB-MEASURE-004',
            `${commandId} requires all four cold/warm committed/overlay observations`,
          ),
        );
        continue;
      }
      const inputDigests = new Set(observations.map(item => item.inputDigest));
      const commandDigests = new Set(observations.map(item => item.commandDigest));
      const repetitions = new Set(observations.map(item => item.repetitions));
      if (inputDigests.size !== 1 || commandDigests.size !== 1 || repetitions.size !== 1) {
        findings.push(
          finding(
            'AGB-MEASURE-005',
            `${commandId} comparison inputs, command identity and repetitions must match exactly`,
          ),
        );
      }
      if (observations.some(item => ['unavailable', 'conflicting'].includes(item.status))) {
        findings.push(
          finding(
            'AGB-MEASURE-006',
            `${commandId} cannot be a complete comparison unless every required target and condition is available and comparable`,
          ),
        );
      }
      const packets = record.checkerFindingPackets.filter(item =>
        item.checkerId.startsWith(`check:${commandId}-overlay-`),
      );
      if (
        packets.length !== 2 ||
        packets.some(item => item.findingDeltas.status !== 'comparable')
      ) {
        findings.push(
          finding(
            'AGB-MEASURE-007',
            `${commandId} complete comparison requires comparable finding packets for cold and warm conditions`,
          ),
        );
      }
    }
  }

  const optimizationIds = record.optimizationDimensions.map(item => item.id).sort();
  if (
    new Set(optimizationIds).size !== optimizationIds.length ||
    JSON.stringify(optimizationIds) !== JSON.stringify(REQUIRED_OPTIMIZATION_DIMENSIONS)
  ) {
    findings.push(
      finding(
        'AGB-OPTIMIZATION-001',
        'every P-EWO-012 baseline dimension is required exactly once',
      ),
    );
  }
  for (const dimension of record.optimizationDimensions) {
    if (
      dimension.status === 'observed' &&
      (dimension.value === null || dimension.limitation !== null)
    ) {
      findings.push(
        finding(
          'AGB-OPTIMIZATION-002',
          `${dimension.id} observed value must be present without a limitation`,
        ),
      );
    }
    if (dimension.status !== 'observed' && (dimension.value !== null || !dimension.limitation)) {
      findings.push(
        finding(
          'AGB-OPTIMIZATION-003',
          `${dimension.id} unavailable/conflicting evidence must be typed and limited`,
        ),
      );
    }
    if (dimension.status === 'observed' && dimension.evidenceRefs.length === 0) {
      findings.push(
        finding(
          'AGB-OPTIMIZATION-004',
          `${dimension.id} observed measurement requires exact evidence refs`,
        ),
      );
    }
  }
  const dimensions = new Map(record.optimizationDimensions.map(item => [item.id, item]));
  const graph = dimensions.get('graph');
  if (
    graph.status === 'observed' &&
    (graph.unit !== 'compatibility-graph-and-invalidation-fan-out' ||
      typeof graph.value !== 'object' ||
      !['nodeCount', 'edgeCount', 'directFanOutMax', 'invalidationFanOutMax'].every(
        key => Number.isInteger(graph.value[key]) && graph.value[key] >= 0,
      ))
  ) {
    findings.push(
      finding(
        'AGB-OPTIMIZATION-005',
        'graph evidence must use real compatibility graph and invalidation fan-out units',
      ),
    );
  }
  const evaluation = dimensions.get('evaluation');
  if (
    evaluation.status === 'observed' &&
    (evaluation.unit !== 'evaluation-case' ||
      !Number.isInteger(evaluation.value) ||
      evaluation.value < 1)
  ) {
    findings.push(
      finding(
        'AGB-OPTIMIZATION-006',
        'evaluation evidence must count explicit evaluation cases rather than test files',
      ),
    );
  }
  const unavailableTools = record.measurement.toolRevisions.filter(
    item => item.status !== 'observed',
  );
  if (
    unavailableTools.length > 0 &&
    (dimensions.get('tool_revision').status !== 'unavailable' ||
      dimensions.get('tool_revision').value !== null)
  ) {
    findings.push(
      finding(
        'AGB-OPTIMIZATION-007',
        'missing invoked-tool revision evidence must remain unavailable rather than substituted',
      ),
    );
  }
  const pEwo012ById = new Map(record.requirementCoverage.pEwo012.map(item => [item.id, item]));
  for (const [id, dimension] of dimensions) {
    const coverage = pEwo012ById.get(id);
    if (
      coverage.status !== dimension.status ||
      !equalJson(coverage.evidenceRefs, dimension.evidenceRefs) ||
      coverage.limitation !== dimension.limitation
    ) {
      findings.push(
        finding(
          'AGB-REQUIREMENT-004',
          `P-EWO-012.${id} must bind the exact measurement evidence and availability`,
        ),
      );
    }
  }

  const reconciliation = record.operationReconciliation;
  const reconciliationCounts = [
    reconciliation.worktreeCount,
    reconciliation.dirtyWorktreeCount,
    reconciliation.liveTerminalCount,
    reconciliation.staleProjectionCount,
    reconciliation.unsettledResourceCount,
  ];
  unavailableValueObserved ||= reconciliationCounts.some(value => value === null);
  if (
    reconciliation.status === 'observed' &&
    (reconciliationCounts.some(value => value === null) || reconciliation.evidenceRefs.length === 0)
  ) {
    findings.push(
      finding(
        'AGB-OPERATION-001',
        'an observed operation reconciliation requires every aggregate and at least one evidence ref',
      ),
    );
  }
  if (
    reconciliation.status === 'unavailable' &&
    reconciliationCounts.some(value => value !== null)
  ) {
    findings.push(
      finding(
        'AGB-OPERATION-002',
        'an unavailable operation reconciliation cannot publish partial aggregates as complete facts',
      ),
    );
  }

  if (unavailableValueObserved && record.limitations.length === 0) {
    findings.push(
      finding(
        'AGB-AVAILABILITY-001',
        'nullable measurements require at least one explicit limitation',
      ),
    );
  }
  if (record.disposition === 'baseline_available' && record.inventory.totalFiles === 0) {
    findings.push(
      finding('AGB-BASELINE-001', 'an available baseline requires a non-empty inventory'),
    );
  }
  if (options.inventory) {
    if (
      !candidateState ||
      !equalJson(options.inventory, expectedInventorySidecar(record, candidateState))
    ) {
      findings.push(
        finding(
          'AGB-SIDECAR-001',
          'inventory sidecar entries, admissions, coverage, snapshots and effective content identities must equal the independently recomputed candidate',
        ),
      );
    }
  }

  return { valid: findings.length === 0, findings };
}

function parseArgs(argv) {
  const result = { pretty: false, input: null, inventory: null };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--pretty') result.pretty = true;
    if (argv[index] === '--input') result.input = argv[++index];
    if (argv[index] === '--inventory') result.inventory = argv[++index];
  }
  if (!result.input) throw new Error('--input is required');
  return result;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const record = JSON.parse(fs.readFileSync(path.resolve(args.input), 'utf8'));
  const inventory = args.inventory
    ? JSON.parse(fs.readFileSync(path.resolve(args.inventory), 'utf8'))
    : null;
  const validation = validate(record, { inventory });
  const result = {
    kind: 'artifact-governance-baseline-check-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsEvidence: validation.valid,
    findings: validation.findings,
  };
  process.stdout.write(`${JSON.stringify(result, null, args.pretty ? 2 : 0)}\n`);
  process.exitCode = result.acceptedAsEvidence ? 0 : 1;
}

if (require.main === module) main();

module.exports = { validate };
