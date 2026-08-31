#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  assertRepositoryNodeRuntime,
  canonicalJson,
  digestValue,
  readRepositoryRuntime,
  sha256Bytes,
  withIntegrity,
} = require('../../../../improvement/engineering-optimization/scripts/shared_checker_execution_model.cjs');

const SOURCE_CATALOG_REF =
  'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/phase-55-engineering-operation-source.example.json';
const CANDIDATE_REF =
  'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/engineering-operation-binding.phase-55.candidate.json';
const PHASE60_REF =
  'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/phase-60-readiness.phase-55.example.json';
const CHECKER_MODEL_REF =
  'artifacts/agent-loop/improvement/engineering-optimization/examples/checker-execution-model.phase-55.example.json';
const REQUIRED_GENERATION_SOURCES = [
  'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/generate_engineering_operation_binding.cjs',
];
const STAGE_IDS = [
  'process_start',
  'session_readiness',
  'capability_negotiation',
  'input_acceptance',
  'instruction_acknowledgement',
  'execution',
  'output_delivery',
  'completion',
  'dispatch_closure',
  'archive',
  'release',
  'readback',
];

function readJson(repoRoot, relativePath) {
  return JSON.parse(fs.readFileSync(path.join(repoRoot, relativePath), 'utf8'));
}

function contentDigest(repoRoot, relativePath) {
  return sha256Bytes(fs.readFileSync(path.join(repoRoot, relativePath)));
}

function resolvedContentDigest(repoRoot, relativePath, options = {}) {
  return options.contentDigestOverrides?.get(relativePath) || contentDigest(repoRoot, relativePath);
}

function requireGenerationSources(catalog) {
  const sourcePaths = new Set(catalog.repositorySources.map(source => source.path));
  for (const requiredPath of REQUIRED_GENERATION_SOURCES) {
    if (!sourcePaths.has(requiredPath)) {
      throw new Error(`required_generation_source_missing:${requiredPath}`);
    }
  }
}

function contentKind(relativePath) {
  if (relativePath.endsWith('.schema.json')) return 'json_schema';
  if (relativePath.endsWith('.json')) return 'json';
  if (relativePath.endsWith('.md')) return 'markdown';
  return 'text';
}

function portableEvidenceRef(ref) {
  return (
    typeof ref === 'string' &&
    ref.length > 0 &&
    !path.isAbsolute(ref) &&
    !ref.split('/').includes('..') &&
    !/(?:^|[/:])(term|ctx|task|run)_[a-z0-9_-]+|BEGIN |credential:|secret:/i.test(ref)
  );
}

function evidenceBinding(source) {
  return {
    ref: source.ref,
    expectedDigest: source.digest,
    expectedSourceKind: source.sourceClass,
    expectedContentKind: source.contentKind,
  };
}

function stage(id, required, status, evidenceRefs = [], limitation = null) {
  return { id, required, status, evidenceRefs, limitation };
}

function stagesFor(providerFamily, sourcesByRef) {
  const sourceCatalogEvidence = evidenceBinding(sourcesByRef.get(SOURCE_CATALOG_REF));
  if (providerFamily === 'git') {
    return STAGE_IDS.map(id => {
      if (['process_start', 'capability_negotiation', 'readback'].includes(id))
        return stage(
          id,
          true,
          'unavailable',
          [],
          'The tracked candidate has no repository-resolvable run-local Git preflight receipt for this stage.',
        );
      return stage(
        id,
        false,
        'not_applicable',
        [],
        'No provider session or external publication is part of the local Git qualification.',
      );
    });
  }
  if (providerFamily === 'orca') {
    return STAGE_IDS.map(id => {
      if (
        [
          'process_start',
          'session_readiness',
          'capability_negotiation',
          'input_acceptance',
          'instruction_acknowledgement',
        ].includes(id)
      ) {
        return stage(
          id,
          true,
          'unavailable',
          [],
          'The tracked candidate has no repository-resolvable run-local Orca receipt for this stage.',
        );
      }
      return stage(
        id,
        true,
        'unknown',
        [],
        'The active writer cannot use its own unfinished output, completion, closure, archive or release as prior qualification evidence.',
      );
    });
  }
  if (providerFamily === 'validation') {
    return STAGE_IDS.map(id => {
      if (id === 'capability_negotiation')
        return stage(id, true, 'verified', [sourceCatalogEvidence]);
      if (id === 'process_start')
        return stage(
          id,
          true,
          'unavailable',
          [],
          'A tracked source catalog cannot prove a run-local validation process start.',
        );
      if (['execution', 'output_delivery', 'readback'].includes(id))
        return stage(
          id,
          true,
          'unknown',
          [],
          'Focused and repository validation receipts are produced after the deterministic source candidate.',
        );
      return stage(
        id,
        false,
        'not_applicable',
        [],
        'Validation uses local processes without provider session lifecycle.',
      );
    });
  }
  return STAGE_IDS.map(id => {
    if (['process_start', 'capability_negotiation', 'readback'].includes(id)) {
      return stage(
        id,
        true,
        'unknown',
        [],
        `No admitted current ${providerFamily} provider observation exists.`,
      );
    }
    return stage(
      id,
      false,
      'not_applicable',
      [],
      `No ${providerFamily} effect is admitted in Phase 55.`,
    );
  });
}

function buildSources(repoRoot, catalog, options = {}) {
  const repository = catalog.repositorySources.map(source => ({
    ref: source.path,
    digest: resolvedContentDigest(repoRoot, source.path, options),
    role: source.role,
    sourceClass: 'repository',
    contentKind: contentKind(source.path),
  }));
  return repository.sort((left, right) =>
    `${left.sourceClass}\0${left.ref}`.localeCompare(`${right.sourceClass}\0${right.ref}`),
  );
}

function buildPhase60Packet(repoRoot, catalog, sources, repositoryRuntime, options = {}) {
  return withIntegrity({
    schemaVersion: 'engineering-operation-readiness-packet/v1',
    repositoryRuntime,
    predecessor: {
      phaseId: catalog.phase.id,
      phaseRevision: catalog.phase.revision,
      candidateRef: CANDIDATE_REF,
      candidateIdentity: 'phase-55-revision-5-pre-delivery-candidate',
      exactCommitBinding: 'run_local_post_commit_receipt_required',
    },
    contractBindings: sources.map(({ ref, digest, role }) => ({ ref, digest, role })),
    adapterDispositions: [
      { adapterId: 'adapter:git-cli-local', disposition: 'incomplete' },
      { adapterId: 'adapter:orca-orchestration-public-cli', disposition: 'incomplete' },
      { adapterId: 'adapter:local-validation-process', disposition: 'incomplete' },
      { adapterId: 'adapter:model-provider', disposition: 'unavailable' },
      { adapterId: 'adapter:github-provider', disposition: 'unavailable' },
    ],
    supportedPaths: ['isolated_local_source_candidate', 'deterministic_contract_validation'],
    degradedPaths: [
      'git_run_local_stage_evidence_unavailable',
      'orca_process_session_capability_input_and_instruction_evidence_unavailable',
      'orca_output_completion_closure_archive_release',
      'validation_receipt_pending',
    ],
    unavailablePaths: ['model_provider_runtime_parity', 'github_provider_readback_and_delivery'],
    rollback: {
      ownerRef: 'owner:phase-55-local-candidate-delivery',
      action:
        'remove candidate bindings and projections while preserving truthful qualification findings',
      externalCompensationRequired: false,
    },
    observabilityRequirements: [
      'preserve exact state-axis joins and typed divergence',
      'bind run-local cold and warm checker measurement receipt',
      'keep high-cardinality runtime refs outside tracked metrics',
      'separate runtime observation, effect enforcement and outcome acceptance',
    ],
    unresolvedOwnerDecisions: [
      'Phase 60 runtime consumer adoption and parity',
      'Orca post-output lifecycle qualification after independent validation',
      'model-provider and GitHub capability observation if later selected',
      'phase transition, integration, external delivery and runtime activation',
    ],
    measurement: {
      sourceModelRef: CHECKER_MODEL_REF,
      sourceModelDigest: resolvedContentDigest(repoRoot, CHECKER_MODEL_REF, options),
      runLocalReceiptRequired: true,
      acceptedConditions: ['cold', 'warm'],
    },
    limitations: [
      'The tracked packet is pre-delivery and cannot contain its own future commit identity.',
      'Unavailable and degraded stages remain blockers for the affected Phase 60 runtime path.',
      'The packet has no activation, acceptance, integration, settlement or external-effect authority.',
    ],
    decision: 'ready_with_limitations',
    authorityEffect: 'none',
  });
}

function buildCandidate(repoRoot, options = {}) {
  const repositoryRuntime = assertRepositoryNodeRuntime(
    options.repositoryRuntime || readRepositoryRuntime(repoRoot),
  );
  const catalog = options.catalog || readJson(repoRoot, SOURCE_CATALOG_REF);
  requireGenerationSources(catalog);
  const sources = buildSources(repoRoot, catalog, options);
  const sourcesByRef = new Map(sources.map(source => [source.ref, source]));
  const phase60 = buildPhase60Packet(repoRoot, catalog, sources, repositoryRuntime, options);
  const checkerModelDigest = resolvedContentDigest(repoRoot, CHECKER_MODEL_REF, options);
  const owner =
    'artifacts/agent-loop/execution-preparation/tool-capability-resolution/governance.md';
  const domainContracts = [
    {
      id: 'domain-contract:exact-target-identity',
      ownerRef: owner,
      invariant:
        'A material operation binds one exact portable target and never infers it from a label, lineage, ambient visibility or mutable selector.',
      providerNeutral: true,
    },
    {
      id: 'domain-contract:lifecycle-stage-separation',
      ownerRef: owner,
      invariant:
        'Readiness, acknowledgement, execution, output, completion, closure, archive, release and readback remain independently evidenced.',
      providerNeutral: true,
    },
    {
      id: 'domain-contract:authority-effect-separation',
      ownerRef:
        'artifacts/agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md',
      invariant:
        'Capability, availability, command success and structural validity grant no effect, acceptance, integration or settlement authority.',
      providerNeutral: true,
    },
    {
      id: 'domain-contract:state-axis-convergence',
      ownerRef:
        'artifacts/agent-loop/work/shared-worktree-coordination/worktree-lifecycle-governance.md',
      invariant:
        'Worktree, source, contribution, assignment, session, control-plane, effect, validation, settlement and memory observations never collapse into one done state.',
      providerNeutral: true,
    },
    {
      id: 'domain-contract:deterministic-validation-equivalence',
      ownerRef: 'artifacts/agent-loop/improvement/engineering-optimization/contract.md',
      invariant:
        'Change-scoped and full checker execution produce the same normalized findings and exit code for the selected semantic closure.',
      providerNeutral: true,
    },
  ];
  const applicationPorts = [
    ['resolve-tool-context', 'exact-target-identity', 'tool_context_resolve'],
    ['qualify-tool-adapter', 'lifecycle-stage-separation', 'tool_adapter_qualify'],
    ['bind-external-operation', 'authority-effect-separation', 'operation_bind'],
    ['observe-effect-readback', 'lifecycle-stage-separation', 'effect_readback_observe'],
    ['observe-source-state', 'state-axis-convergence', 'source_state_observe'],
    ['execute-validation', 'deterministic-validation-equivalence', 'validation_execute'],
    ['reconcile-state-axes', 'state-axis-convergence', 'state_axes_reconcile'],
    ['project-checker-dag', 'deterministic-validation-equivalence', 'checker_dag_project'],
  ].map(([id, contract, capability]) => ({
    id: `application-port:${id}`,
    domainContractId: `domain-contract:${contract}`,
    ownerRef:
      id.includes('checker') || id.includes('validation')
        ? 'artifacts/agent-loop/improvement/engineering-optimization/contract.md'
        : owner,
    capability,
    inputContract: `${id}-input/v1`,
    outputContract: `${id}-result/v1`,
    failureContract: 'typed-unavailable-degraded-failed-or-unknown/v1',
  }));

  const adapterTranslations = [
    {
      id: 'adapter:git-cli-local',
      providerFamily: 'git',
      applicationPortIds: ['application-port:observe-source-state'],
      implementationRef:
        'artifacts/agent-loop/work/shared-worktree-coordination/source-control-governance.md',
      translationOwnerRef: 'owner:source-control',
      providerRevision: catalog.runtimeObservations.git.revision,
      providerVocabulary: ['branch', 'HEAD', 'worktree', 'commit'],
      targetPolicy:
        'exact repository, branch, base commit and HEAD; no inference from remote name or Orca lineage',
      fallback: 'fail_closed',
      decision: 'incomplete',
      stages: stagesFor('git', sourcesByRef),
      authorityEffect: 'none',
    },
    {
      id: 'adapter:orca-orchestration-public-cli',
      providerFamily: 'orca',
      applicationPortIds: [
        'application-port:resolve-tool-context',
        'application-port:qualify-tool-adapter',
        'application-port:bind-external-operation',
        'application-port:observe-effect-readback',
        'application-port:reconcile-state-axes',
      ],
      implementationRef:
        'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/orca-orchestration-pilot-adapter.example.json',
      translationOwnerRef: 'owner:external-tool-qualification',
      providerRevision: catalog.runtimeObservations.orca.revision,
      providerVocabulary: ['Run', 'Task', 'Dispatch', 'worker_done', 'worker_release'],
      targetPolicy:
        'exact Phase 55 task-root, branch, HEAD, Task acknowledgement and assignment revision; no ambiguous current or active selector',
      fallback: 'fail_closed',
      decision: 'incomplete',
      stages: stagesFor('orca', sourcesByRef),
      authorityEffect: 'none',
    },
    {
      id: 'adapter:local-validation-process',
      providerFamily: 'validation',
      applicationPortIds: [
        'application-port:execute-validation',
        'application-port:project-checker-dag',
      ],
      implementationRef: CHECKER_MODEL_REF,
      translationOwnerRef: 'owner:engineering-optimization',
      providerRevision: `${catalog.runtimeObservations.validation.nodeRevision}+python-${catalog.runtimeObservations.validation.pythonRevision}`,
      providerVocabulary: ['process_exit', 'stdout', 'stderr'],
      targetPolicy: 'exact source and schema digests from one immutable repository-local inventory',
      fallback: 'report_only',
      decision: 'incomplete',
      stages: stagesFor('validation', sourcesByRef),
      authorityEffect: 'none',
    },
    {
      id: 'adapter:model-provider',
      providerFamily: 'model',
      applicationPortIds: ['application-port:resolve-tool-context'],
      implementationRef:
        'artifacts/agent-loop/execution-preparation/tool-capability-resolution/policy/model-execution.policy.json',
      translationOwnerRef: 'owner:model-execution-policy',
      providerRevision: catalog.runtimeObservations.model.revision,
      providerVocabulary: ['model_id', 'reasoning_effort', 'usage'],
      targetPolicy:
        'exact provider model and instruction contract receipt required before any runtime parity claim',
      fallback: 'report_only',
      decision: 'unavailable',
      stages: stagesFor('model', sourcesByRef),
      authorityEffect: 'none',
    },
    {
      id: 'adapter:github-provider',
      providerFamily: 'github',
      applicationPortIds: ['application-port:observe-effect-readback'],
      implementationRef:
        'artifacts/agent-loop/work/shared-worktree-coordination/branch-operation-governance.md',
      translationOwnerRef: 'owner:source-publication',
      providerRevision: catalog.runtimeObservations.github.revision,
      providerVocabulary: ['pull_request', 'check_status', 'repository'],
      targetPolicy:
        'exact repository, head, base and provider reread required; external delivery is prohibited in Phase 55',
      fallback: 'typed_no_op',
      decision: 'unavailable',
      stages: stagesFor('github', sourcesByRef),
      authorityEffect: 'none',
    },
  ];

  const axes = [
    ['assignment', 'owner:work-assignment', 'acknowledged_current_instruction', 'current'],
    ['contribution', 'owner:semantic-contribution', 'working_pre_commit_candidate', 'current'],
    ['effect', 'owner:effect-authority', 'no_external_effect', 'current'],
    ['git', 'owner:source-control', `base_and_head_${catalog.phase.baseCommit}`, 'current'],
    [
      'orca_workspace',
      'owner:orca-workspace-projection',
      'in_progress_projection_non_authoritative',
      'current',
    ],
    ['session', 'owner:runtime-work-session', 'active_writer', 'current'],
    [
      'settlement',
      'owner:worktree-settlement',
      'not_yet_applicable_active_writer',
      'not_applicable',
    ],
    ['terminal_process', 'owner:orca-terminal-lifecycle', 'active_process_observation', 'current'],
    ['validation', 'owner:independent-validation', 'author_validation_pending', 'unknown'],
    ['workspace_memory', 'owner:workspace-memory-operation', 'no_shared_publication', 'current'],
    ['worktree', 'owner:worktree-lifecycle', 'isolated_dirty_owned_candidate', 'current'],
  ].map(([id, ownerRef, observedState, freshness]) => ({
    id,
    ownerRef,
    observedState,
    freshness,
    evidenceRefs: [SOURCE_CATALOG_REF],
  }));
  const join = (from, to, status, nextOwnerAction) => ({
    from,
    to,
    status,
    evidenceRefs: [SOURCE_CATALOG_REF],
    nextOwnerAction,
  });
  const joins = [
    join('assignment', 'session', 'exact', 'preserve the acknowledged instruction binding'),
    join(
      'contribution',
      'validation',
      'unavailable',
      'bind author validation and then independent validation to the immutable commit',
    ),
    join('effect', 'settlement', 'exact', 'retain the no-external-effect disposition'),
    join('git', 'contribution', 'exact', 'create one phase-atomic commit after validation'),
    join(
      'orca_workspace',
      'git',
      'divergent',
      'retain card state as a projection and reread Git independently',
    ),
    join(
      'session',
      'terminal_process',
      'exact',
      'observe terminal disposition separately after completion',
    ),
    join(
      'terminal_process',
      'settlement',
      'unavailable',
      'coordinator releases or retains the settled Dispatch after worker_done',
    ),
    join(
      'validation',
      'settlement',
      'unavailable',
      'independent validator and coordinator own successor settlement',
    ),
    join('workspace_memory', 'settlement', 'exact', 'no publication or memory merge is required'),
    join('worktree', 'git', 'exact', 'preserve exact branch base and HEAD through commit'),
  ].sort((left, right) => `${left.from}\0${left.to}`.localeCompare(`${right.from}\0${right.to}`));

  const phase60Digest = digestValue(phase60);
  const candidate = withIntegrity({
    schemaVersion: 'engineering-operation-binding/v1',
    repositoryRuntime,
    phase: {
      id: catalog.phase.id,
      revision: catalog.phase.revision,
      baseCommit: catalog.phase.baseCommit,
      baseTree: catalog.phase.baseTree,
      selectedMode: 'orchestration',
      candidateState: 'report_only_candidate',
    },
    sources,
    domainContracts,
    applicationPorts,
    adapterTranslations,
    operationBindings: [
      {
        id: 'operation-binding:ambient-readiness-observation',
        eventClass: 'ambient_observation',
        deliveryScope: 'worktree_observers',
        recipientPolicy: 'observers receive no task instruction or acknowledgement request',
        adapterIds: ['adapter:orca-orchestration-public-cli'],
        effectClass: 'none',
        exactTargetRequired: false,
        providerReread: 'not_applicable',
        foreignRecipientDisposition: 'ignore_and_preserve_assignment',
        fallback: 'typed_no_op',
        authorityEffect: 'none',
      },
      {
        id: 'operation-binding:phase55-targeted-lifecycle',
        eventClass: 'lifecycle_signal',
        deliveryScope: 'single_recipient',
        recipientPolicy:
          'bind the exact acknowledged assignment and current run consumer in runtime-private state',
        adapterIds: ['adapter:orca-orchestration-public-cli'],
        effectClass: 'none',
        exactTargetRequired: true,
        providerReread: 'required',
        foreignRecipientDisposition: 'ignore_and_preserve_assignment',
        fallback: 'fail_closed',
        authorityEffect: 'none',
      },
      {
        id: 'operation-binding:phase55-local-source-effect',
        eventClass: 'source_effect',
        deliveryScope: 'single_recipient',
        recipientPolicy: 'bind only the admitted Phase 55 writer and exact task-root source target',
        adapterIds: ['adapter:git-cli-local'],
        effectClass: 'local_source_mutation',
        exactTargetRequired: true,
        providerReread: 'required',
        foreignRecipientDisposition: 'ignore_and_preserve_assignment',
        fallback: 'fail_closed',
        authorityEffect: 'none',
      },
    ],
    runtimeEnvelopeBoundary: {
      storageClass: 'runtime_private',
      allowedContent: ['mutable_locator', 'credential_reference', 'raw_provider_receipt'],
      prohibitedPortableContent: [
        'prompt_body',
        'transcript',
        'private_reasoning',
        'secret',
        'credential',
        'absolute_path',
        'runtime_handle',
        'raw_provider_output',
      ],
      retainedInTrackedCandidate: false,
    },
    antiCorruptionRules: [
      {
        id: 'anti-corruption:provider-status-is-observation',
        providerObservation: 'provider_status_success',
        normalizedMeaning: 'one provider-owned stage observation only',
        forbiddenInference: 'domain completion, acceptance or settlement',
      },
      {
        id: 'anti-corruption:command-success-is-not-readback',
        providerObservation: 'process_exit_zero',
        normalizedMeaning: 'local process completion with separate output evidence',
        forbiddenInference: 'effect success or canonical readback',
      },
      {
        id: 'anti-corruption:task-is-not-assignment',
        providerObservation: 'Task status',
        normalizedMeaning: 'provider DAG-node observation',
        forbiddenInference: 'instruction acknowledgement or source ownership',
      },
      {
        id: 'anti-corruption:workspace-is-not-git',
        providerObservation: 'workspace card or comment',
        normalizedMeaning: 'non-authoritative control-plane projection',
        forbiddenInference: 'branch, HEAD, contribution or settlement state',
      },
      {
        id: 'anti-corruption:release-is-not-archive',
        providerObservation: 'resource release success',
        normalizedMeaning: 'one resource-disposition receipt',
        forbiddenInference: 'output capture, archive, validation or acceptance',
      },
    ],
    modeBindings: [
      ['communication', 'not_applicable'],
      ['investigation', 'not_applicable'],
      ['single_task', 'not_applicable'],
      ['loop', 'not_applicable'],
      ['orchestration', 'bound'],
      ['session_control', 'unavailable'],
    ].map(([mode, disposition]) => ({
      mode,
      disposition,
      applicationPortIds: disposition === 'bound' ? applicationPorts.map(port => port.id) : [],
      adapterIds:
        disposition === 'bound'
          ? [
              'adapter:git-cli-local',
              'adapter:orca-orchestration-public-cli',
              'adapter:local-validation-process',
            ]
          : [],
      ownerContractRef:
        'artifacts/agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md',
      limitation:
        disposition === 'bound'
          ? null
          : `${mode} is not the selected Phase 55 execution mode or lacks a separately admitted current operation.`,
    })),
    stateReconciliation: {
      projectionId: 'phase-55-state-axis-reconciliation',
      axes,
      joins,
      deterministicOrder: 'axis-id-then-join-tuple/v1',
      mutationAllowed: false,
    },
    conformance: [
      ['declared', 'verified', [CANDIDATE_REF]],
      ['delivered', 'verified', [PHASE60_REF]],
      ['structurally_checked', 'verified', [CHECKER_MODEL_REF]],
      ['runtime_observed', 'unavailable', []],
      ['effect_enforced', 'unavailable', []],
      ['outcome_accepted', 'unavailable', []],
    ].map(([level, status, evidenceRefs]) => ({
      level,
      status,
      evidenceRefs,
      authorityEffect: 'none',
    })),
    requirementDispositions: [
      [
        'P-EWO-006',
        'candidate_complete_with_unavailable_runtime_evidence',
        'Phase 60 owns runtime effect and readback parity for selected provider adapters.',
      ],
      [
        'P-EWO-007',
        'candidate_complete_with_unavailable_runtime_evidence',
        'Phase 60 owns post-execution convergence while Phase 55 preserves exact divergent axes.',
      ],
      [
        'P-EWO-010',
        'candidate_complete',
        'Phase 55 remains the independent report-only qualification gate between migration and runtime parity.',
      ],
      [
        'P-EWO-011',
        'candidate_complete',
        'Phase 60 owns runtime consumer parity after Phase 55 binds every provider translation to a neutral port and owner.',
      ],
      [
        'P-EWO-012',
        'candidate_complete',
        'Phase 60 owns low-cardinality runtime telemetry after Phase 55 qualifies checker reuse and measurement.',
      ],
    ].map(([id, status, phase60Boundary]) => ({
      id,
      status,
      evidenceRefs: [CANDIDATE_REF, CHECKER_MODEL_REF],
      phase60Boundary,
    })),
    checkerExecutionModel: {
      ref: CHECKER_MODEL_REF,
      digest: checkerModelDigest,
      decision: 'qualified_report_only',
    },
    phase60Readiness: {
      ref: PHASE60_REF,
      digest: phase60Digest,
      decision: 'ready_with_limitations',
    },
    authorityEffect: 'none',
  });
  return { candidate, phase60, catalog };
}

function evaluatePhase60Packet(packet, repoRoot) {
  const findings = [];
  const add = (code, message) => findings.push({ code, message });
  const repositoryRuntime = assertRepositoryNodeRuntime(readRepositoryRuntime(repoRoot));
  if (packet.schemaVersion !== 'engineering-operation-readiness-packet/v1')
    add('phase60_schema_version_invalid', 'unexpected Phase 60 packet schemaVersion');
  if (packet.authorityEffect !== 'none')
    add('phase60_authority_effect_widened', 'Phase 60 packet authorityEffect must remain none');
  if (canonicalJson(packet.repositoryRuntime) !== canonicalJson(repositoryRuntime))
    add('phase60_repository_runtime_identity_mismatch', 'repository runtime identity is stale');
  if (packet.repositoryRuntime?.identityDigest !== repositoryRuntime.identityDigest)
    add('phase60_repository_runtime_digest_mismatch', 'repository runtime digest is stale');
  if (packet.decision !== 'ready_with_limitations')
    add('phase60_decision_overclaimed', 'Phase 60 packet must preserve limitations');
  if (packet.predecessor?.exactCommitBinding !== 'run_local_post_commit_receipt_required')
    add('phase60_commit_binding_invented', 'tracked readiness cannot invent its future commit');
  const adapterIds = (packet.adapterDispositions || []).map(entry => entry.adapterId);
  if (new Set(adapterIds).size !== adapterIds.length || adapterIds.length !== 5)
    add(
      'phase60_adapter_inventory_mismatch',
      'Phase 60 packet must preserve five exact adapter dispositions',
    );
  for (const field of ['supportedPaths', 'degradedPaths', 'unavailablePaths']) {
    if (!Array.isArray(packet[field]) || packet[field].length === 0)
      add('phase60_path_disposition_missing', field);
  }
  if (packet.rollback?.externalCompensationRequired !== false)
    add('phase60_rollback_overclaimed', 'no external compensation may be implied');
  if (!packet.measurement?.runLocalReceiptRequired)
    add(
      'phase60_measurement_receipt_missing',
      'run-local measurement receipt must remain required',
    );
  if (packet.measurement?.sourceModelDigest !== contentDigest(repoRoot, CHECKER_MODEL_REF))
    add('phase60_measurement_model_stale', 'checker execution model digest is stale');
  const integrityInput = structuredClone(packet);
  const observedDigest = integrityInput.integrity?.digest;
  if (integrityInput.integrity) delete integrityInput.integrity.digest;
  if (observedDigest !== digestValue(integrityInput))
    add('phase60_integrity_mismatch', 'Phase 60 packet integrity digest is stale');
  return findings.sort((left, right) =>
    `${left.code}\0${left.message}`.localeCompare(`${right.code}\0${right.message}`),
  );
}

function evaluateCandidate(candidate, repoRoot) {
  const findings = [];
  const add = (code, message) => findings.push({ code, message });
  const repositoryRuntime = assertRepositoryNodeRuntime(readRepositoryRuntime(repoRoot));
  const sourceCatalog = readJson(repoRoot, SOURCE_CATALOG_REF);
  const admittedSources = new Map([
    ...sourceCatalog.repositorySources.map(source => [
      source.path,
      {
        role: source.role,
        sourceClass: 'repository',
        contentKind: contentKind(source.path),
        digest: contentDigest(repoRoot, source.path),
      },
    ]),
    ...sourceCatalog.externalEvidence.map(source => [
      source.ref,
      {
        role: source.role,
        sourceClass: 'run_local',
        contentKind: contentKind(source.ref),
        digest: source.digest,
      },
    ]),
  ]);
  const forbidden =
    /(^\/|term_[a-z0-9]|ctx_[a-z0-9]|task_[a-z0-9]|run_[a-z0-9]|BEGIN |credential:|secret:)/i;
  if (candidate.schemaVersion !== 'engineering-operation-binding/v1')
    add('schema_version_invalid', 'unexpected schemaVersion');
  if (candidate.authorityEffect !== 'none')
    add('authority_effect_widened', 'authorityEffect must remain none');
  if (canonicalJson(candidate.repositoryRuntime) !== canonicalJson(repositoryRuntime))
    add('repository_runtime_identity_mismatch', 'repository runtime identity is stale');
  if (candidate.repositoryRuntime?.identityDigest !== repositoryRuntime.identityDigest)
    add('repository_runtime_digest_mismatch', 'repository runtime digest is stale');
  if (candidate.repositoryRuntime?.executablePathStored !== false)
    add('repository_runtime_executable_path_stored', 'executable path must remain runtime-private');
  if (forbidden.test(JSON.stringify(candidate)))
    add(
      'portable_privacy_boundary_violated',
      'portable candidate contains forbidden runtime-private material',
    );
  const unique = (rows, field, code) => {
    const values = (rows || []).map(row => row[field]);
    if (new Set(values).size !== values.length) add(code, `${field} values must be unique`);
    return new Set(values);
  };
  const sourceRefs = unique(candidate.sources, 'ref', 'source_ref_duplicate');
  const candidateSources = new Map((candidate.sources || []).map(source => [source.ref, source]));
  for (const source of candidate.sources || []) {
    if (!portableEvidenceRef(source.ref)) {
      add('source_ref_nonportable', String(source.ref));
      continue;
    }
    const admitted = admittedSources.get(source.ref);
    if (!admitted) {
      add('source_not_admitted', source.ref);
      continue;
    }
    if (
      source.role !== admitted.role ||
      source.sourceClass !== admitted.sourceClass ||
      source.contentKind !== admitted.contentKind
    )
      add('source_kind_mismatch', source.ref);
    if (source.digest !== admitted.digest) add('source_catalog_digest_mismatch', source.ref);
    if (source.sourceClass === 'repository') {
      const absolute = path.join(repoRoot, source.ref);
      if (!fs.existsSync(absolute)) add('source_missing', source.ref);
      else if (sha256Bytes(fs.readFileSync(absolute)) !== source.digest)
        add('source_digest_stale', source.ref);
    }
  }
  const domainIds = unique(candidate.domainContracts, 'id', 'domain_contract_duplicate');
  const portIds = unique(candidate.applicationPorts, 'id', 'application_port_duplicate');
  for (const port of candidate.applicationPorts || [])
    if (!domainIds.has(port.domainContractId)) add('domain_port_unresolved', port.id);
  const adapterIds = unique(candidate.adapterTranslations, 'id', 'adapter_duplicate');
  const expectedStages = JSON.stringify(STAGE_IDS);
  for (const adapter of candidate.adapterTranslations || []) {
    for (const portId of adapter.applicationPortIds || [])
      if (!portIds.has(portId)) add('adapter_port_unresolved', `${adapter.id}:${portId}`);
    if (JSON.stringify((adapter.stages || []).map(item => item.id)) !== expectedStages)
      add('adapter_stage_inventory_mismatch', adapter.id);
    for (const item of adapter.stages || []) {
      const evidenceRefs = Array.isArray(item.evidenceRefs) ? item.evidenceRefs : [];
      const stageIdentity = `${adapter.id}:${item.id}`;
      if (item.required && item.status === 'not_applicable')
        add('required_stage_not_applicable', stageIdentity);
      if (item.status === 'verified' && evidenceRefs.length === 0)
        add('stage_verified_evidence_empty', stageIdentity);
      if (['failed', 'unknown', 'unavailable'].includes(item.status) && !item.limitation)
        add('stage_status_limitation_missing', stageIdentity);
      for (const binding of evidenceRefs) {
        if (!binding || typeof binding !== 'object' || !portableEvidenceRef(binding.ref)) {
          add('stage_evidence_nonportable', stageIdentity);
          continue;
        }
        const source = candidateSources.get(binding.ref);
        if (!source) {
          add('stage_evidence_missing', `${stageIdentity}:${binding.ref}`);
          continue;
        }
        if (
          binding.expectedSourceKind !== source.sourceClass ||
          binding.expectedContentKind !== source.contentKind
        )
          add('stage_evidence_kind_mismatch', `${stageIdentity}:${binding.ref}`);
        if (
          binding.expectedDigest === `sha256:${'0'.repeat(64)}` ||
          binding.expectedDigest !== source.digest
        )
          add('stage_evidence_digest_mismatch', `${stageIdentity}:${binding.ref}`);
        const admitted = admittedSources.get(binding.ref);
        if (!admitted) add('stage_evidence_not_admitted', `${stageIdentity}:${binding.ref}`);
        else if (
          admitted.sourceClass !== binding.expectedSourceKind ||
          admitted.contentKind !== binding.expectedContentKind
        )
          add('stage_evidence_catalog_kind_mismatch', `${stageIdentity}:${binding.ref}`);
        else if (admitted.digest !== binding.expectedDigest)
          add('stage_evidence_stale', `${stageIdentity}:${binding.ref}`);
        if (item.status === 'verified' && source.sourceClass !== 'repository')
          add('stage_evidence_unavailable', `${stageIdentity}:${binding.ref}`);
      }
    }
    const required = (adapter.stages || []).filter(item => item.required);
    const allVerified = required.every(item => item.status === 'verified');
    const failedReadback = required.some(
      item => item.id === 'readback' && item.status !== 'verified',
    );
    if (
      ['qualified', 'qualified_with_limitations'].includes(adapter.decision) &&
      (!allVerified || failedReadback)
    )
      add('qualification_overclaimed', adapter.id);
    if (adapter.decision === 'unavailable' && required.every(item => item.status === 'verified'))
      add('unavailable_without_gap', adapter.id);
    if (/selector\s*[:=]\s*(active|current)\b/i.test(adapter.targetPolicy))
      add('ambiguous_selector', adapter.id);
    if (!['fail_closed', 'report_only', 'typed_no_op'].includes(adapter.fallback))
      add('fallback_widened', adapter.id);
  }
  const providerWords = new Set([
    'run',
    'task',
    'dispatch',
    'worker_done',
    'worker_release',
    'process_exit',
    'pull_request',
    'check_status',
    'model_id',
    'reasoning_effort',
  ]);
  for (const contract of candidate.domainContracts || []) {
    const words = contract.id
      .toLowerCase()
      .split(/[^a-z0-9_]+/)
      .concat(contract.invariant.toLowerCase().split(/[^a-z0-9_]+/));
    if (words.some(word => providerWords.has(word))) add('provider_vocabulary_leaked', contract.id);
  }
  for (const operation of candidate.operationBindings || []) {
    for (const adapterId of operation.adapterIds || [])
      if (!adapterIds.has(adapterId))
        add('operation_adapter_unresolved', `${operation.id}:${adapterId}`);
    if (
      operation.eventClass === 'ambient_observation' &&
      (operation.deliveryScope !== 'worktree_observers' ||
        operation.effectClass !== 'none' ||
        operation.exactTargetRequired)
    )
      add('ambient_observation_actionable', operation.id);
    if (
      operation.eventClass !== 'ambient_observation' &&
      operation.deliveryScope !== 'single_recipient'
    )
      add('actionable_operation_not_single_recipient', operation.id);
    if (operation.foreignRecipientDisposition !== 'ignore_and_preserve_assignment')
      add('foreign_recipient_not_ignored', operation.id);
    if (
      operation.effectClass !== 'none' &&
      (!operation.exactTargetRequired || operation.providerReread !== 'required')
    )
      add('effect_target_or_readback_missing', operation.id);
  }
  if (candidate.runtimeEnvelopeBoundary?.retainedInTrackedCandidate !== false)
    add('runtime_envelope_published', 'runtime envelope must remain private');
  const modes = (candidate.modeBindings || []).map(row => row.mode).sort();
  const expectedModes = [
    'communication',
    'investigation',
    'loop',
    'orchestration',
    'session_control',
    'single_task',
  ];
  if (JSON.stringify(modes) !== JSON.stringify(expectedModes))
    add('mode_inventory_mismatch', 'all six modes require exact dispositions');
  const selectedMode = (candidate.modeBindings || []).find(row => row.mode === 'orchestration');
  if (selectedMode?.disposition !== 'bound')
    add('selected_mode_unbound', 'orchestration must be bound');
  const axes = unique(candidate.stateReconciliation?.axes, 'id', 'state_axis_duplicate');
  const expectedAxes = [
    'assignment',
    'contribution',
    'effect',
    'git',
    'orca_workspace',
    'session',
    'settlement',
    'terminal_process',
    'validation',
    'workspace_memory',
    'worktree',
  ];
  if (JSON.stringify([...axes].sort()) !== JSON.stringify(expectedAxes))
    add('state_axis_inventory_mismatch', 'state axes are incomplete');
  for (const join of candidate.stateReconciliation?.joins || []) {
    if (!axes.has(join.from) || !axes.has(join.to))
      add('state_join_unresolved', `${join.from}->${join.to}`);
  }
  if (candidate.stateReconciliation?.mutationAllowed !== false)
    add('reconciliation_mutates', 'projection must remain report-only');
  const levels = unique(candidate.conformance, 'level', 'conformance_level_duplicate');
  if (levels.size !== 6)
    add('conformance_inventory_mismatch', 'all six conformance levels are required');
  for (const level of candidate.conformance || []) {
    if (
      ['effect_enforced', 'outcome_accepted'].includes(level.level) &&
      level.status === 'verified'
    )
      add('conformance_overclaimed', level.level);
  }
  const requirements = [
    ...unique(candidate.requirementDispositions, 'id', 'requirement_duplicate'),
  ].sort();
  if (
    JSON.stringify(requirements) !==
    JSON.stringify(['P-EWO-006', 'P-EWO-007', 'P-EWO-010', 'P-EWO-011', 'P-EWO-012'])
  )
    add('requirement_inventory_mismatch', 'Phase 55 requirement dispositions are incomplete');
  if (
    !sourceRefs.has(CHECKER_MODEL_REF) ||
    contentDigest(repoRoot, CHECKER_MODEL_REF) !== candidate.checkerExecutionModel?.digest
  )
    add('checker_model_binding_stale', 'checker execution model binding is stale');
  if (!fs.existsSync(path.join(repoRoot, candidate.phase60Readiness?.ref || '')))
    add('phase60_packet_missing', 'Phase 60 packet is missing');
  else {
    const phase60Packet = readJson(repoRoot, candidate.phase60Readiness.ref);
    if (digestValue(phase60Packet) !== candidate.phase60Readiness.digest)
      add('phase60_packet_stale', 'Phase 60 packet digest is stale');
    for (const finding of evaluatePhase60Packet(phase60Packet, repoRoot))
      add(finding.code, finding.message);
  }
  const integrityInput = structuredClone(candidate);
  const observedDigest = integrityInput.integrity?.digest;
  if (integrityInput.integrity) delete integrityInput.integrity.digest;
  if (observedDigest !== digestValue(integrityInput))
    add('integrity_mismatch', 'candidate integrity digest is stale');
  return findings.sort((left, right) =>
    `${left.code}\0${left.message}`.localeCompare(`${right.code}\0${right.message}`),
  );
}

module.exports = {
  CANDIDATE_REF,
  CHECKER_MODEL_REF,
  PHASE60_REF,
  REQUIRED_GENERATION_SOURCES,
  SOURCE_CATALOG_REF,
  STAGE_IDS,
  buildCandidate,
  contentDigest,
  evaluateCandidate,
  evaluatePhase60Packet,
};
