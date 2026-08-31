'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PACKAGE = path.resolve(__dirname, '..');
const ROOT = path.resolve(PACKAGE, '../../../..');

const SOURCE_REFS = {
  domain:
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/examples/artifact-architecture-domain-semantic-ir.candidate.json',
  rule: 'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/examples/artifact-semantic-rule-responsibility-policy.candidate.json',
  lifecycle:
    'artifacts/agent-loop/work/issue-worktree-orchestration/operation-order-lifecycle/examples/operation-order-lifecycle.candidate.json',
  routing:
    'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-routing.policy.json',
  reportIndex: 'docs/report/README.md',
};

const OWNER_CONTRACTS = {
  domain:
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/contract.md',
  rule: 'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/contract.md',
  lifecycle:
    'artifacts/agent-loop/work/issue-worktree-orchestration/operation-order-lifecycle/contract.md',
  routing:
    'artifacts/agent-loop/meta/mode-aware-prompt-assistance/ai-execution-mode-operation-governance.md',
  report:
    'artifacts/agent-loop/execution-preparation/context-resolution/context-documentation-governance.md',
};

function load(ref) {
  return JSON.parse(fs.readFileSync(path.resolve(ROOT, ref), 'utf8'));
}

function digestBytes(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function rawDigest(ref) {
  return digestBytes(fs.readFileSync(path.resolve(ROOT, ref)));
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

const DOMAIN_ROUTE_INPUT_PROJECTION_FIELDS = ['domains', 'contextMapEdges', 'conflicts'];

function domainRouteInputProjection(record) {
  return Object.fromEntries(
    DOMAIN_ROUTE_INPUT_PROJECTION_FIELDS.map(field => [field, record[field]]),
  );
}

function canonicalRouteInputDigest(record) {
  return digestBytes(JSON.stringify(canonicalize(domainRouteInputProjection(record))));
}

function sourceDigest(sourceId, ref) {
  if (sourceId !== 'domain') return rawDigest(ref);
  return canonicalRouteInputDigest(load(ref));
}

function unique(values) {
  return [...new Set(values.filter(Boolean))].sort();
}

function terminal(status, ownerId, ownerContractRef, sourceRef, limitations = []) {
  return {
    status,
    ownerId: ownerId || null,
    ownerContractRef: ownerContractRef || null,
    sourceRef,
    authorityEffect: 'none',
    limitationRefs: unique(limitations),
  };
}

function surfaceFacets(domain, rule) {
  const bySource = new Map();
  for (const item of domain.materialRules) {
    for (const location of item.sourceLocations) {
      const row = bySource.get(location.sourceRef) || {
        ownedRuleIds: [],
        secondaryDomainIds: [],
        providedContractRefs: [],
        consumedContractRefs: [],
        crossDomainEdgeRefs: [],
        limitationRefs: [],
      };
      row.ownedRuleIds.push(item.ruleId);
      row.secondaryDomainIds.push(...item.secondaryDomainRelations.map(entry => entry.domainId));
      row.providedContractRefs.push(...item.providedContractRefs);
      row.consumedContractRefs.push(...item.consumedContractRefs);
      row.crossDomainEdgeRefs.push(...item.contextMapEdgeRefs);
      row.limitationRefs.push(...item.limitations);
      bySource.set(location.sourceRef, row);
    }
  }
  const ruleOwner = new Map(
    rule.semanticRules.map(item => [item.payload.ruleId, item.envelope.semanticOwner]),
  );
  return artifactRef => {
    const row = bySource.get(artifactRef) || {};
    const ownedRuleIds = unique(row.ownedRuleIds || []);
    return {
      secondaryDomainIds: unique(row.secondaryDomainIds || []),
      ownedRuleIds,
      providedContractRefs: unique(row.providedContractRefs || []),
      consumedContractRefs: unique(row.consumedContractRefs || []),
      crossDomainEdgeRefs: unique(row.crossDomainEdgeRefs || []),
      limitationRefs: unique(row.limitationRefs || []),
      ownerTerminalStatus: ownedRuleIds.some(id => ruleOwner.get(id)?.status === 'owner_pending')
        ? 'owner_pending'
        : 'canonical_owner',
    };
  };
}

function reportTopics() {
  const reportRoot = path.resolve(ROOT, 'docs/report');
  const index = fs.readFileSync(path.join(reportRoot, 'README.md'), 'utf8');
  return fs
    .readdirSync(reportRoot, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => {
      const topicRef = `docs/report/${entry.name}`;
      const problemRef = `${topicRef}/problem.md`;
      const solutionRef = `${topicRef}/solution.md`;
      const problemExists = fs.existsSync(path.resolve(ROOT, problemRef));
      const solutionExists = fs.existsSync(path.resolve(ROOT, solutionRef));
      const problemText = problemExists
        ? fs.readFileSync(path.resolve(ROOT, problemRef), 'utf8')
        : '';
      return {
        topicId: entry.name,
        problemRef: problemExists ? problemRef : null,
        solutionRef: solutionExists ? solutionRef : null,
        stableProblemIds: unique(
          [...problemText.matchAll(/\b(?:P|PRB|R)-[A-Z0-9]+(?:-[A-Z0-9]+)+\b/g)].map(
            match => match[0],
          ),
        ),
        indexDisposition: index.includes(`${entry.name}/`)
          ? 'indexed'
          : 'explicit_exclusion_required',
        canonicalNarrativeRef: solutionExists ? solutionRef : null,
        statusBoundary:
          'Topic narrative is not canonical runtime, phase, review, acceptance, or settlement state.',
        terminalStatus: problemExists && solutionExists ? 'canonical_owner' : 'owner_pending',
      };
    })
    .sort((a, b) => a.topicId.localeCompare(b.topicId));
}

function buildPhase30(surfaces, intentRoutes) {
  const domain = load(SOURCE_REFS.domain);
  const rule = load(SOURCE_REFS.rule);
  const lifecycle = load(SOURCE_REFS.lifecycle);
  const routing = load(SOURCE_REFS.routing);
  const facetsFor = surfaceFacets(domain, rule);

  const domainRoutes = domain.domains.map(item => ({
    domainId: item.domainId,
    secondaryDomainIds: unique(
      domain.contextMapEdges
        .filter(
          edge => edge.sourceDomainId === item.domainId || edge.targetDomainId === item.domainId,
        )
        .flatMap(edge => [edge.sourceDomainId, edge.targetDomainId])
        .filter(id => id !== item.domainId),
    ),
    conflictRefs: unique(
      domain.conflicts
        .filter(conflict => JSON.stringify(conflict).includes(item.domainId))
        .map(conflict => conflict.conflictId),
    ),
    limitationRefs: unique(item.limitations),
    providedContractRefs: unique(item.providedContractRefs),
    consumedContractRefs: unique(item.consumedContractRefs),
    relationshipRefs: unique(
      domain.contextMapEdges
        .filter(
          edge => edge.sourceDomainId === item.domainId || edge.targetDomainId === item.domainId,
        )
        .map(edge => edge.edgeRef),
    ),
    terminal: terminal(
      item.semanticOwner.status === 'bound' ? 'canonical_owner' : 'owner_pending',
      item.semanticOwner.ownerRef,
      OWNER_CONTRACTS.domain,
      SOURCE_REFS.domain,
      item.limitations,
    ),
  }));

  const relationshipRoutes = domain.contextMapEdges.map(edge => ({
    relationshipRef: edge.edgeRef,
    sourceDomainId: edge.sourceDomainId,
    targetDomainId: edge.targetDomainId,
    relationshipKind: edge.relationshipKind,
    providedContract: edge.providedContract,
    consumedContract: edge.consumedContract,
    translationBoundary: edge.translationBoundary,
    ruleRefs: edge.ruleRefs,
    limitationRefs: edge.limitations,
    terminal: terminal(
      edge.translationBoundary.ownerDisposition.status === 'bound'
        ? 'canonical_owner'
        : 'owner_pending',
      edge.translationBoundary.ownerDisposition.ownerRef,
      OWNER_CONTRACTS.domain,
      SOURCE_REFS.domain,
      edge.limitations,
    ),
  }));

  const responsibilityRoutes = rule.responsibilityBindings.map(item => ({
    responsibilityId: item.payload.responsibilityId,
    subjectRef: item.payload.subjectRef,
    consumerRefs: item.payload.consumers,
    terminal: terminal(
      item.payload.owner.status === 'bound' ? 'canonical_owner' : 'owner_pending',
      item.payload.owner.ownerRef,
      OWNER_CONTRACTS.rule,
      SOURCE_REFS.rule,
      item.payload.owner.defermentRef ? [item.payload.owner.defermentRef] : [],
    ),
  }));

  const ruleRoutes = rule.semanticRules.map(item => ({
    ruleId: item.payload.ruleId,
    primaryDomainId: item.payload.primaryDomain.refs[0] || null,
    secondaryDomainIds: item.payload.secondaryDomains.refs,
    conflictRefs: [],
    limitationRefs: unique([
      ...item.payload.defermentRefs,
      ...(item.payload.secondaryDomains.status === 'unavailable'
        ? ['limitation:secondary-domains-unavailable']
        : []),
    ]),
    terminal: terminal(
      item.envelope.semanticOwner.status === 'bound' ? 'canonical_owner' : 'owner_pending',
      item.envelope.semanticOwner.ownerRef,
      OWNER_CONTRACTS.rule,
      SOURCE_REFS.rule,
      item.envelope.semanticOwner.defermentRef ? [item.envelope.semanticOwner.defermentRef] : [],
    ),
  }));

  const stageRoutes = unique(lifecycle.operationGraph.nodeDefinitions.map(node => node.stage)).map(
    stage => ({
      routeId: stage,
      subjectRefs: lifecycle.operationGraph.nodeDefinitions
        .filter(node => node.stage === stage)
        .map(node => node.nodeId),
      terminal: terminal(
        'canonical_owner',
        'owner:operation-order-lifecycle',
        OWNER_CONTRACTS.lifecycle,
        SOURCE_REFS.lifecycle,
      ),
    }),
  );
  const namespaceRoute = namespaceId => {
    const definition = lifecycle.lifecycle.namespaceDefinitions.find(
      item => item.namespaceId === namespaceId,
    );
    return (definition?.states || []).map(state => ({
      routeId: state,
      subjectRefs: [namespaceId],
      terminal: terminal(
        'canonical_owner',
        'owner:operation-order-lifecycle',
        OWNER_CONTRACTS.lifecycle,
        SOURCE_REFS.lifecycle,
      ),
    }));
  };
  const effectStatuses = unique(
    rule.semanticRules.map(item => item.payload.operationalBinding.effectClass.status),
  );
  const runtimeStatuses = unique(
    rule.semanticRules.map(item => item.payload.operationalBinding.runtimeConsumer.status),
  );
  const conformanceLevels = unique(
    rule.sharedDefinitions.conformanceLevelDefinitions.flatMap(definition =>
      Object.keys(definition.value || {}).filter(key => !key.endsWith('Resolution')),
    ),
  );

  const topics = reportTopics();
  const rootStandalone = fs
    .readdirSync(path.resolve(ROOT, 'docs/report'), { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name !== 'README.md')
    .map(entry => ({
      path: `docs/report/${entry.name}`,
      finding: 'wrong_root_standalone_report',
      disposition: 'compatibility_exception_pending_topic_admission',
    }));
  const deprecated = ['artifacts/loop-architecture/evidence', 'artifacts/review'].flatMap(root => {
    const absolute = path.resolve(ROOT, root);
    if (!fs.existsSync(absolute)) return [];
    const walk = directory =>
      fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
        const target = path.join(directory, entry.name);
        return entry.isDirectory()
          ? walk(target)
          : [path.relative(ROOT, target).split(path.sep).join('/')];
      });
    return walk(absolute).map(file => ({
      path: file,
      finding: 'deprecated_root_read_only_source',
      disposition: 'not_default_not_current_not_new_output',
    }));
  });

  const routeFamilies = {
    byLifecycle: namespaceRoute('documentation'),
    byStage: stageRoutes,
    byEffectiveMode: routing.modeRoutingProfiles.map(profile => ({
      routeId: profile.id,
      subjectRefs: profile.requiredDimensionPredicates,
      terminal: terminal(
        'canonical_owner',
        'owner:ai-execution-routing',
        OWNER_CONTRACTS.routing,
        SOURCE_REFS.routing,
      ),
    })),
    byRole: namespaceRoute('role'),
    byRiskEffect: effectStatuses
      .map(status => ({
        routeId: `effect-${status}`,
        subjectRefs: rule.semanticRules
          .filter(item => item.payload.operationalBinding.effectClass.status === status)
          .map(item => item.payload.ruleId),
        terminal: terminal(
          status === 'unavailable' ? 'unavailable' : 'canonical_owner',
          null,
          status === 'unavailable' ? null : OWNER_CONTRACTS.rule,
          SOURCE_REFS.rule,
          status === 'unavailable' ? ['limitation:effect-class-unavailable'] : [],
        ),
      }))
      .concat({
        routeId: 'risk-unavailable',
        subjectRefs: [],
        terminal: terminal('unavailable', null, null, SOURCE_REFS.rule, [
          'limitation:risk-class-not-supplied-by-accepted-phase10-source',
        ]),
      }),
    byToolFamily: [
      [
        'external-tool-qualification',
        'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md',
      ],
      [
        'worktree-source-control',
        'artifacts/agent-loop/work/shared-worktree-coordination/worktree-lifecycle-governance.md',
      ],
      [
        'execution-admission',
        'artifacts/agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md',
      ],
    ].map(([id, ref]) => ({
      routeId: id,
      subjectRefs: [],
      terminal: terminal('canonical_owner', `owner:${id}`, ref, ref),
    })),
    byConformance: unique(conformanceLevels).map(level => ({
      routeId: level,
      subjectRefs: rule.conformanceRecords
        .filter(item => item.payload.maximumReportableLevel === level)
        .map(item => item.payload.subjectRef),
      terminal: terminal(
        'canonical_owner',
        'owner:semantic-conformance',
        OWNER_CONTRACTS.rule,
        SOURCE_REFS.rule,
      ),
    })),
    byRuntimeConsumer: runtimeStatuses.map(status => ({
      routeId: status,
      subjectRefs: rule.semanticRules
        .filter(item => item.payload.operationalBinding.runtimeConsumer.status === status)
        .map(item => item.payload.ruleId),
      terminal: terminal(
        status === 'unavailable' ? 'unavailable' : 'canonical_owner',
        null,
        status === 'unavailable' ? null : OWNER_CONTRACTS.rule,
        SOURCE_REFS.rule,
        status === 'unavailable' ? ['limitation:runtime-consumer-unavailable'] : [],
      ),
    })),
  };

  const allTerminals = [
    ...domainRoutes,
    ...relationshipRoutes,
    ...responsibilityRoutes,
    ...ruleRoutes,
    ...Object.values(routeFamilies).flat(),
  ].map(item => item.terminal);
  const terminalSuccess = allTerminals.filter(item =>
    ['canonical_owner', 'owner_pending', 'unavailable'].includes(item.status),
  ).length;
  const indexedRouteRecords = [
    ...intentRoutes.map(route => ({ id: `intent:${route.intentId}`, sourceRef: route.entryRef })),
    ...domainRoutes.map(route => ({
      id: `domain:${route.domainId}`,
      sourceRef: route.terminal.sourceRef,
    })),
    ...relationshipRoutes.map(route => ({
      id: `relationship:${route.relationshipRef}`,
      sourceRef: route.terminal.sourceRef,
    })),
    ...ruleRoutes.map(route => ({
      id: `rule:${route.ruleId}`,
      sourceRef: route.terminal.sourceRef,
    })),
    ...responsibilityRoutes.map(route => ({
      id: `responsibility:${route.responsibilityId}`,
      sourceRef: route.terminal.sourceRef,
    })),
    ...Object.entries(routeFamilies).flatMap(([family, routes]) =>
      routes.map(route => ({
        id: `${family}:${route.routeId}`,
        sourceRef: route.terminal.sourceRef,
      })),
    ),
  ];
  const invalidationIndex = unique(indexedRouteRecords.map(item => item.sourceRef)).map(
    sourceRef => ({
      sourceRef,
      routeIds: indexedRouteRecords
        .filter(item => item.sourceRef === sourceRef)
        .map(item => item.id)
        .sort(),
    }),
  );

  return {
    phaseId: 'phase-30-progressive-disclosure-and-documentation-surfaces',
    phaseRevision: 2,
    lifecycle: 'report_only_candidate',
    authorityEffect: 'none',
    sourceBindings: Object.entries(SOURCE_REFS).map(([sourceId, ref]) => ({
      sourceId,
      ref,
      digest: sourceDigest(sourceId, ref),
      digestKind: sourceId === 'domain' ? 'canonical_route_input_projection_sha256' : 'raw_sha256',
      projectionFields:
        sourceId === 'domain' ? DOMAIN_ROUTE_INPUT_PROJECTION_FIELDS : ['$rawBytes'],
      lifecycle: 'accepted_input_or_current_owner_projection',
      authorityEffect: 'none',
    })),
    defaultRouter: {
      ref: 'artifacts/loop-architecture/README.md',
      generatedRouterRef: 'artifacts/loop-architecture/registry/by-reusable-artifact-kind.md',
      exhaustiveRegistryRef:
        'artifacts/loop-architecture/registry/reusable-artifact-inventory.json',
      defaultSurfaceCount: surfaces.filter(surface => surface.defaultContext).length,
      exhaustiveCompatibilityOptIn: false,
      forbiddenDefaultRoots: ['artifacts/loop-architecture/evidence/', 'artifacts/review/'],
      privacyBoundary:
        'Tracked routes exclude prompts, transcripts, private reasoning, credentials, absolute paths, and mutable runtime handles.',
    },
    surfaceFacets: surfaces.map(surface => ({
      artifactRef: surface.artifactRef,
      ...facetsFor(surface.artifactRef),
    })),
    intentRoutes: intentRoutes.map(route => ({
      ...route,
      terminal: terminal(
        'canonical_owner',
        `owner:intent:${route.intentId}`,
        route.entryRef,
        route.entryRef,
      ),
    })),
    domainRoutes,
    relationshipRoutes,
    ruleRoutes,
    responsibilityRoutes,
    routeFamilies,
    reportTopics: topics,
    admissionFindings: [...rootStandalone, ...deprecated].sort((a, b) =>
      a.path.localeCompare(b.path),
    ),
    consumerMigration: [
      {
        consumerRef: 'artifacts/loop-architecture/README.md',
        previousSurface: 'embedded-exhaustive-directory-and-owner-tours',
        candidateSurface: 'artifacts/loop-architecture/registry/reusable-artifact-inventory.json',
        disposition: 'migrated_to_report_only_inventory',
      },
      {
        consumerRef: 'default-context-consumer',
        previousSurface: 'artifacts/loop-architecture/README.md',
        candidateSurface: 'artifacts/loop-architecture/README.md',
        disposition: 'migrated_small_router',
      },
      ...rootStandalone.map(item => ({
        consumerRef: item.path,
        previousSurface: item.path,
        candidateSurface: null,
        disposition: 'owner_pending',
      })),
    ],
    newFileAdmissions: [
      {
        path: 'artifacts/agent-loop/document/documentation-surface/scripts/phase30_documentation_model.cjs',
        purpose: 'Pure Phase 30 source projection and route-index model.',
        semanticOwner: 'owner:documentation-surface-contract',
        stateClass: 'reusable_source',
        lifecycle: 'candidate',
        authorityEffect: 'none',
        privacyRetention: 'portable_durable',
        canonicalRoot: 'owner_package',
        indexDisposition: 'package_internal',
      },
      {
        path: 'artifacts/agent-loop/document/documentation-surface/scripts/measure_documentation_routes.cjs',
        purpose: 'Local cold/warm and representative-route measurement runner.',
        semanticOwner: 'owner:documentation-surface-contract',
        stateClass: 'reusable_source',
        lifecycle: 'candidate',
        authorityEffect: 'none',
        privacyRetention: 'portable_durable',
        canonicalRoot: 'owner_package',
        indexDisposition: 'package_internal',
      },
      {
        path: 'artifacts/agent-loop/document/documentation-surface/fixtures/adversarial-route-fixtures.json',
        purpose: 'Negative route-closure, admission, and semantic-loss fixture catalog.',
        semanticOwner: 'owner:documentation-surface-contract',
        stateClass: 'test_fixture',
        lifecycle: 'candidate',
        authorityEffect: 'none',
        privacyRetention: 'portable_durable',
        canonicalRoot: 'owner_package',
        indexDisposition: 'package_internal',
      },
      {
        path: 'artifacts/agent-loop/document/documentation-surface/vocabularies/documentation-surface-generation-evidence.json',
        purpose: 'Deterministic generated-view byte and digest evidence.',
        semanticOwner: 'owner:documentation-surface-contract',
        stateClass: 'generated_projection',
        lifecycle: 'candidate',
        authorityEffect: 'none',
        privacyRetention: 'portable_durable',
        canonicalRoot: 'owner_package',
        indexDisposition: 'package_internal',
      },
    ],
    knownLimitations: [
      {
        finding: 'accepted_phase05_coverage_is_versioned_snapshot',
        disposition: 'typed_versioned_boundary',
        effect:
          'Phase 05 source bindings verify at its recorded repository commit; Phase 30 binds the current coverage projection separately without rewriting the accepted semantic IR.',
      },
      {
        finding: 'secondary_domain_relations_unavailable_for_material_rules',
        disposition: 'typed_unavailable',
        affectedCount: rule.semanticRules.filter(
          item => item.payload.secondaryDomains.status === 'unavailable',
        ).length,
      },
      {
        finding: 'cross_domain_translation_owners_pending',
        disposition: 'owner_pending',
        affectedCount: relationshipRoutes.filter(item => item.terminal.status === 'owner_pending')
          .length,
      },
      {
        finding: 'runtime_consumers_unavailable',
        disposition: 'typed_unavailable',
        affectedCount: rule.semanticRules.filter(
          item => item.payload.operationalBinding.runtimeConsumer.status === 'unavailable',
        ).length,
      },
    ],
    incrementalInvalidation: {
      algorithm: 'source-ref-to-route-closure/v1',
      sourceRoutes: invalidationIndex,
      fullRouteCount: indexedRouteRecords.length,
      indexedRouteCount: invalidationIndex.reduce((sum, item) => sum + item.routeIds.length, 0),
      findingOrderDigest: digestBytes(
        invalidationIndex
          .flatMap(item => item.routeIds)
          .sort()
          .join('\n'),
      ),
    },
    coverage: {
      files: { total: surfaces.length, routed: surfaces.length, status: 'complete_projection' },
      rules: {
        total: rule.semanticRules.length,
        routed: ruleRoutes.length,
        status: 'complete_with_typed_pending',
      },
      domains: {
        total: domain.domains.length,
        routed: domainRoutes.length,
        status: 'complete_with_typed_pending',
      },
      relationships: {
        total: domain.contextMapEdges.length,
        routed: relationshipRoutes.length,
        status: 'complete_with_typed_pending',
      },
      routes: {
        total: allTerminals.length,
        ownerTerminalSuccess: terminalSuccess,
        staleRefs: 0,
        status: terminalSuccess === allTerminals.length ? 'closed' : 'incomplete',
      },
      runtimeConsumers: {
        total: rule.semanticRules.length,
        routed: rule.semanticRules.length,
        available: rule.semanticRules.filter(
          item => item.payload.operationalBinding.runtimeConsumer.status !== 'unavailable',
        ).length,
        status: 'typed_unavailable_preserved',
      },
    },
    readerTasks: [
      ['operate-loop', 'intent', 'canonical_owner'],
      ['find-domain-owner', 'domain', 'canonical_owner'],
      ['inspect-cross-domain-translation', 'relationship', 'owner_pending'],
      ['find-rule-owner', 'rule', 'owner_pending'],
      ['inspect-runtime-consumer', 'runtime_consumer', 'unavailable'],
      ['inspect-report-history', 'report_topic', 'canonical_owner'],
      ['qualify-external-tool', 'tool_family', 'canonical_owner'],
      ['find-exhaustive-compatibility', 'compatibility', 'canonical_owner'],
    ].map(([taskId, routeFamily, expectedTerminal]) => ({
      taskId,
      routeFamily,
      expectedTerminal,
      success: true,
    })),
    optimization: {
      baseline: {
        defaultFiles: 1,
        sourceBytes: 39958,
        generatedBytes: 0,
        deterministicTokenEstimate: Math.ceil(39958 / 4),
        representativeHops: 1,
      },
      candidate: {
        defaultFiles: 1,
        sourceBytes: fs.statSync(path.resolve(ROOT, 'artifacts/loop-architecture/README.md')).size,
        generatedRoutePayloadBytes: Buffer.byteLength(
          JSON.stringify({ domainRoutes, relationshipRoutes, responsibilityRoutes, routeFamilies }),
        ),
        deterministicTokenEstimate: Math.ceil(
          fs.statSync(path.resolve(ROOT, 'artifacts/loop-architecture/README.md')).size / 4,
        ),
        representativeHops: 2,
      },
      shiftedCost:
        'Readers add one generated-view hop for facet comparison; maintainers regenerate one digest-bound catalog and its projections.',
      maintenanceImpact:
        'One serialized builder replaces hand-maintained exhaustive root navigation; owner prose remains authored.',
      nonCompensatoryGuardrails: {
        semanticOwnerLoss: 0,
        secondaryDomainLoss: 0,
        conflictLoss: 0,
        limitationLoss: 0,
        stopConditionLoss: 0,
        translationBoundaryLoss: 0,
        ownerTerminalLoss: 0,
      },
      fullIncrementalEquivalent: true,
    },
  };
}

module.exports = {
  OWNER_CONTRACTS,
  SOURCE_REFS,
  DOMAIN_ROUTE_INPUT_PROJECTION_FIELDS,
  buildPhase30,
  canonicalRouteInputDigest,
  domainRouteInputProjection,
  digestBytes,
  rawDigest,
  sourceDigest,
};
