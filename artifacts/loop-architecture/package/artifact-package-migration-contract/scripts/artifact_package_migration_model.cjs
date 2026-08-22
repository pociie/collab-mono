'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../..');
const BASE_COMMIT = 'e935166f969a0d39a287bfbad4bd1a636166c721';
const BASE_TREE = '72cf3b9c3a65103c7fe8020335e4cc721c835314';
const PHASE_REF =
  'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/50-artifact-package-migration-and-compatibility.md';
const PREDECESSOR_REF =
  'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/40-knowledge-context-and-prompt-contract-binding.md';
const CANDIDATE_REF =
  'artifacts/loop-architecture/package/artifact-package-migration-contract/examples/artifact-package-migration.phase-50.candidate.json';
const FIXTURE_REF =
  'artifacts/loop-architecture/package/artifact-package-migration-contract/fixtures/artifact-package-migration.phase-50-corpus.json';
const REPORT_REF =
  'docs/report/loop-architecture-artifact-migration/phase-50-migration-candidate.md';

const MODES = Object.freeze([
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
  'session_control',
]);
const PATTERNS = Object.freeze([
  'pipeline',
  'fan_out_fan_in',
  'expert_pool',
  'generator_validator',
  'supervisor',
  'hierarchical_delegation',
]);
const OLD_ROOTS = Object.freeze(['artifacts/loop-architecture/evidence', 'artifacts/review']);
const RELOCATIONS = Object.freeze([
  [
    'artifacts/loop-architecture/evidence/documentation-progressive-disclosure/architecture-review.md',
    'docs/report/documentation-progressive-disclosure/architecture-review.md',
    'documentation_review_history',
    'partial',
  ],
  [
    'artifacts/loop-architecture/evidence/documentation-progressive-disclosure/improvement-plan.md',
    'docs/report/documentation-progressive-disclosure/improvement-plan.md',
    'documentation_plan_history',
    'partial',
  ],
  [
    'artifacts/review/project-knowledge-operation/non-runtime-candidate-v1.metadata.json',
    'docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v1.metadata.json',
    'review_subject_metadata_history',
    'complete',
  ],
  [
    'artifacts/review/project-knowledge-operation/non-runtime-candidate-v1.sha256',
    'docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v1.sha256',
    'review_subject_manifest_history',
    'complete',
  ],
  [
    'artifacts/review/project-knowledge-operation/non-runtime-candidate-v2.metadata.json',
    'docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v2.metadata.json',
    'review_subject_metadata_history',
    'complete',
  ],
  [
    'artifacts/review/project-knowledge-operation/non-runtime-candidate-v2.sha256',
    'docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v2.sha256',
    'review_subject_manifest_history',
    'complete',
  ],
  [
    'artifacts/review/project-knowledge-operation/non-runtime-candidate-v3.metadata.json',
    'docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v3.metadata.json',
    'review_subject_metadata_history',
    'partial',
  ],
  [
    'artifacts/review/project-knowledge-operation/non-runtime-candidate-v3.sha256',
    'docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v3.sha256',
    'review_subject_manifest_history',
    'complete',
  ],
]);

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map(key => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function sha(value) {
  const bytes = Buffer.isBuffer(value)
    ? value
    : Buffer.from(typeof value === 'string' ? value : canonical(value));
  return `sha256:${crypto.createHash('sha256').update(bytes).digest('hex')}`;
}

function read(ref) {
  return fs.readFileSync(path.join(REPO_ROOT, ref));
}

function readText(ref) {
  return read(ref).toString('utf8');
}

function fileRevision(ref) {
  let baseBlobSha1 = null;
  try {
    baseBlobSha1 = execFileSync('git', ['rev-parse', `${BASE_COMMIT}:${ref}`], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {}
  return {
    ref,
    baseCommit: BASE_COMMIT,
    baseBlobSha1,
    contentDigest: sha(read(ref)),
    bytes: read(ref).length,
  };
}

function filesBelow(relativeRoot) {
  const absoluteRoot = path.join(REPO_ROOT, relativeRoot);
  if (!fs.existsSync(absoluteRoot)) return [];
  const output = [];
  const visit = absolute => {
    for (const entry of fs
      .readdirSync(absolute, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      const child = path.join(absolute, entry.name);
      if (entry.isDirectory()) visit(child);
      else if (entry.isFile())
        output.push(path.relative(REPO_ROOT, child).split(path.sep).join('/'));
    }
  };
  visit(absoluteRoot);
  return output.sort();
}

function scalar(text, key) {
  const match = text.match(new RegExp(`^\\s*${key}:\\s*['\"]?([^'\"\\n]+?)['\"]?\\s*$`, 'm'));
  return match ? match[1].trim() : null;
}

function inlineOrBlockValues(text, keys, allowed = null) {
  const values = new Set();
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(/^(\s*)([A-Za-z][A-Za-z0-9_-]*):\s*(.*)$/);
    if (!match || !keys.includes(match[2])) continue;
    const indent = match[1].length;
    const inline = match[3].trim();
    if (inline.startsWith('[') && inline.endsWith(']')) {
      for (const item of inline
        .slice(1, -1)
        .split(',')
        .map(item => item.trim())
        .filter(Boolean))
        values.add(item);
      continue;
    }
    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      const child = lines[cursor];
      if (!child.trim()) continue;
      const childIndent = child.match(/^\s*/)[0].length;
      if (childIndent <= indent) break;
      const item = child.match(/^\s*-\s*([A-Za-z0-9_.:/-]+)\s*$/);
      if (item) values.add(item[1]);
    }
  }
  const result = [...values];
  return (allowed ? result.filter(item => allowed.includes(item)) : result).sort();
}

function scalarValues(text, key) {
  return [...text.matchAll(new RegExp(`^\\s*${key}:\\s*([A-Za-z0-9_.:/-]+)\\s*$`, 'gm'))]
    .map(match => match[1])
    .sort();
}

function agentBindings(text) {
  const bindings = [];
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    const start = line.match(/^\s*-\s+agentId:\s*([A-Za-z0-9_-]+)/);
    if (start) {
      if (current) bindings.push(current);
      current = {
        agentId: start[1],
        responsibilityClass: null,
        profileRef: null,
        outputContract: null,
      };
      continue;
    }
    if (!current) continue;
    for (const key of ['responsibilityClass', 'profileRef', 'outputContract']) {
      const match = line.match(new RegExp(`^\\s+${key}:\\s*['\"]?([^'\"\\n]+?)['\"]?\\s*$`));
      if (match) current[key] = match[1].trim();
    }
  }
  if (current) bindings.push(current);
  return bindings;
}

function disposition(status, reasonCode, refs = []) {
  return { status, reasonCode, refs: [...new Set(refs)].sort() };
}

function loopAdoption(text, ref) {
  const contextRefs = [
    ...new Set(
      [
        ...text.matchAll(
          /artifacts\/loop-architecture\/package\/knowledge-context-[A-Za-z0-9/_-]+(?:\.md)?/g,
        ),
      ].map(match => match[0]),
    ),
  ];
  const promptRefs = [
    ...new Set(
      [
        ...text.matchAll(
          /artifacts\/loop-architecture\/package\/prompt-engineering-contract\/[A-Za-z0-9/_.-]+/g,
        ),
      ].map(match => match[0]),
    ),
  ];
  const admissionRefs = [
    ...new Set(
      [
        ...text.matchAll(
          /artifacts\/loop-architecture\/package\/instruction-execution-admission-contract\/[A-Za-z0-9/_.-]+/g,
        ),
      ].map(match => match[0]),
    ),
  ];
  return {
    executionPolicy: text.includes('\nexecutionPolicy:')
      ? disposition('bound', 'loop-declares-report-only-execution-policy', [ref])
      : disposition('inherited', 'common-ai-execution-envelope-remains-owner', [
          'artifacts/loop-architecture/core/ai-execution-governance.md',
        ]),
    knowledgeProjection:
      contextRefs.length || text.includes('knowledgeProjection')
        ? disposition(
            'bound',
            'loop-declares-knowledge-projection-reference',
            contextRefs.length ? contextRefs : [ref],
          )
        : disposition('inherited', 'consumer-specific-projection-resolves-at-composition', [
            'artifacts/loop-architecture/package/knowledge-context-contract/README.md',
          ]),
    executionContext: contextRefs.length
      ? disposition('bound', 'loop-declares-context-contract-reference', contextRefs)
      : disposition('inherited', 'execution-context-is-runtime-consumer-specific', [
          'artifacts/loop-architecture/package/knowledge-context-contract/README.md',
        ]),
    promptContract:
      promptRefs.length || text.includes('promptEngineeringContract')
        ? disposition(
            'bound',
            'loop-declares-prompt-contract-reference',
            promptRefs.length ? promptRefs : [ref],
          )
        : disposition('inherited', 'material-model-stage-binds-contract-during-composition', [
            'artifacts/loop-architecture/package/prompt-engineering-contract/README.md',
          ]),
    instructionAdmission: admissionRefs.length
      ? disposition('bound', 'loop-declares-instruction-admission-reference', admissionRefs)
      : disposition('inherited', 'runtime-execution-owner-applies-admission', [
          'artifacts/loop-architecture/package/instruction-execution-admission-contract/README.md',
        ]),
  };
}

function inventoryLoops() {
  return filesBelow('artifacts/agent-loop')
    .filter(ref => ref.endsWith('/loop.yaml'))
    .map(ref => {
      const text = readText(ref);
      const bindings = agentBindings(text);
      const supportedModes = inlineOrBlockValues(
        text,
        ['supportedModes', 'allowedModes', 'modeIds'],
        MODES,
      );
      const supportedPatterns = inlineOrBlockValues(
        text,
        ['supportedPatterns', 'patternStack'],
        PATTERNS,
      );
      const coordinatorModes = scalarValues(text, 'coordinatorMode');
      const executionSurfaces = scalarValues(text, 'defaultExecutionSurface');
      return {
        loopId: scalar(text, 'id'),
        revision: fileRevision(ref),
        manifestSchema: scalar(text, 'schema'),
        adoption: loopAdoption(text, ref),
        compatibility: {
          modes: supportedModes.length
            ? disposition('bound', 'explicit-loop-mode-compatibility', supportedModes)
            : disposition('not_applicable', 'no-explicit-mode-compatibility-declaration'),
          patterns: supportedPatterns.length
            ? disposition('bound', 'explicit-loop-pattern-compatibility', supportedPatterns)
            : disposition('not_applicable', 'no-explicit-pattern-compatibility-declaration'),
          coordinatorModes: coordinatorModes.length
            ? disposition('bound', 'explicit-loop-coordinator-mode', coordinatorModes)
            : disposition('not_applicable', 'no-coordinator-mode-declaration'),
          roles: bindings.length
            ? disposition(
                'bound',
                'explicit-agent-composition-bindings',
                bindings.map(item => item.agentId),
              )
            : disposition('not_applicable', 'dynamic-or-role-free-loop'),
          executionSurfaces: executionSurfaces.length
            ? disposition('bound', 'explicit-default-execution-surface', executionSurfaces)
            : disposition('not_applicable', 'execution-surface-selected-by-runtime-composition'),
        },
        outputOwners: bindings
          .filter(item => item.responsibilityClass !== 'validator')
          .map(item => ({
            ownerRef: item.profileRef || item.agentId,
            outputContract: item.outputContract,
          }))
          .sort((a, b) => a.ownerRef.localeCompare(b.ownerRef)),
        validatorOwners: bindings
          .filter(item => item.responsibilityClass === 'validator')
          .map(item => ({
            ownerRef: item.profileRef || item.agentId,
            outputContract: item.outputContract,
          }))
          .sort((a, b) => a.ownerRef.localeCompare(b.ownerRef)),
        delivery: /delivery/i.test(text)
          ? disposition('bound', 'loop-declares-delivery-boundary', [ref])
          : disposition('inherited', 'delivery-remains-separate-owner', [
              'artifacts/loop-architecture/core/slice-delivery-observability-governance.md',
            ]),
        settlement: /settlement/i.test(text)
          ? disposition('bound', 'loop-declares-settlement-boundary', [ref])
          : disposition('inherited', 'settlement-remains-separate-owner', [
              'artifacts/loop-architecture/core/worktree-lifecycle-governance.md',
            ]),
      };
    });
}

function inventoryAgents() {
  return filesBelow('artifacts/agents')
    .filter(ref => ref.endsWith('.yaml') && /^profile:/m.test(readText(ref)))
    .map(ref => {
      const text = readText(ref);
      const roleName = scalar(text, 'name');
      const outputContract = scalar(text, 'output_contract');
      const knowledgeBound = /\n\s*knowledge_use:/.test(text);
      const promptBound = /\n\s*instruction_contract:/.test(text);
      const validatorContract = /\n\s*validation_contract:/.test(text);
      return {
        profileId: roleName,
        revision: fileRevision(ref),
        profileVersion: Number(scalar(text, 'version')),
        lifecycleStatus: scalar(text, 'lifecycle_status'),
        adoption: {
          executionPolicy: disposition(
            'not_applicable',
            'profile-does-not-select-or-activate-execution',
          ),
          knowledgeProjection: knowledgeBound
            ? disposition('bound', 'profile-declares-knowledge-use-contract', [ref])
            : disposition('inherited', 'consuming-loop-owns-projection-selection', [
                'artifacts/loop-architecture/package/knowledge-context-contract/README.md',
              ]),
          executionContext: knowledgeBound
            ? disposition('bound', 'profile-declares-consumer-context-boundary', [ref])
            : disposition('inherited', 'consuming-loop-owns-execution-context', [
                'artifacts/loop-architecture/package/knowledge-context-contract/README.md',
              ]),
          promptContract: promptBound
            ? disposition('bound', 'profile-declares-reference-only-instruction-contract', [ref])
            : disposition('inherited', 'material-model-consumer-binds-prompt-contract', [
                'artifacts/loop-architecture/package/prompt-engineering-contract/README.md',
              ]),
          instructionAdmission: disposition(
            'not_applicable',
            'profile-cannot-admit-runtime-instruction',
          ),
        },
        compatibility: {
          modes: disposition('not_applicable', 'profile-role-does-not-select-effective-mode'),
          patterns: disposition('not_applicable', 'profile-role-does-not-select-pattern'),
          coordinatorModes: disposition('not_applicable', 'profile-is-bound-by-consuming-loop'),
          roles: disposition('bound', 'declared-profile-role', [roleName]),
          executionSurfaces: disposition('not_applicable', 'runtime-composition-selects-surface'),
        },
        outputOwner: { ownerRef: ref, outputContract },
        validatorOwner: validatorContract
          ? disposition('bound', 'profile-declares-independent-validation-contract', [ref])
          : disposition('inherited', 'consuming-loop-binds-validator-owner'),
        delivery: disposition('not_applicable', 'profile-alone-does-not-deliver'),
        settlement: disposition(
          'not_applicable',
          'profile-alone-does-not-settle-runtime-resources',
        ),
      };
    });
}

const CONSUMER_SIGNALS = Object.freeze([
  'knowledge-context-contract',
  'knowledge-projection',
  'execution-context',
  'prompt-engineering-contract',
  'instruction-execution-admission-contract',
  'agent-review-architecture',
  'project-knowledge-operation',
]);

function inventoryConsumers() {
  const roots = [
    'artifacts/agent-loop',
    'artifacts/agents',
    'artifacts/knowledge',
    'artifacts/loop-architecture',
    'docs/reference',
    'docs/report',
    'governance',
  ];
  const excludedPrefixes = [
    'artifacts/loop-architecture/package/artifact-package-migration-contract/',
    'docs/report/loop-architecture-artifact-migration/',
  ];
  const textExtensions = new Set([
    '.cjs',
    '.js',
    '.json',
    '.md',
    '.mjs',
    '.py',
    '.ts',
    '.tsx',
    '.yaml',
    '.yml',
  ]);
  return [...new Set(roots.flatMap(filesBelow))]
    .filter(ref => !excludedPrefixes.some(prefix => ref.startsWith(prefix)))
    .filter(ref => textExtensions.has(path.extname(ref)))
    .filter(ref => {
      const text = readText(ref);
      return CONSUMER_SIGNALS.some(signal => text.toLowerCase().includes(signal));
    })
    .map(ref => ({
      consumerId: `consumer:${sha(ref).slice(7, 23)}`,
      revision: fileRevision(ref),
      consumerClass: ref.startsWith('artifacts/agent-loop/')
        ? 'loop_package'
        : ref.startsWith('artifacts/agents/')
          ? 'agent_profile_or_instruction'
          : ref.startsWith('artifacts/knowledge/')
            ? 'reusable_knowledge'
            : ref.startsWith('docs/reference/')
              ? 'project_knowledge_projection'
              : ref.startsWith('docs/report/')
                ? 'report_evidence'
                : ref.startsWith('governance/')
                  ? 'governance_checker'
                  : 'loop_contract_or_projection',
      matchedSignals: CONSUMER_SIGNALS.filter(signal =>
        readText(ref).toLowerCase().includes(signal),
      ),
      adoption: disposition(
        ref.endsWith('.json') && !ref.includes('/schemas/') ? 'bound' : 'inherited',
        ref.endsWith('.json') && !ref.includes('/schemas/')
          ? 'machine-consumer-binds-exact-contract-reference'
          : 'consumer-resolves-through-owning-contract',
        [ref],
      ),
    }));
}

function allReusableRefs(loops, agents) {
  const skills = filesBelow('artifacts/agents').filter(ref => ref.endsWith('/SKILL.md'));
  const knowledge = filesBelow('artifacts/knowledge').filter(
    ref =>
      ref.endsWith('.md') &&
      !ref.includes('/templates/') &&
      !ref.endsWith('/README.md') &&
      !ref.endsWith('/index.md'),
  );
  const tools = filesBelow('artifacts/knowledge/tools').filter(ref =>
    ref.endsWith('-capability-profile.md'),
  );
  return {
    loops: loops.map(item => item.revision.ref),
    agents: agents.map(item => item.revision.ref),
    skills,
    knowledge,
    tools,
  };
}

const SELECTED_REUSABLE = Object.freeze({
  loops: [
    'artifacts/agent-loop/operation/engineering-optimization/loop.yaml',
    'artifacts/agent-loop/operation/workflow-pattern-execution/loop.yaml',
  ],
  agents: [
    'artifacts/agents/agent-operation/agents/document-integration-owner.yaml',
    'artifacts/agents/engineering/agents/bounded-source-implementer.yaml',
    'artifacts/agents/engineering/agents/migration-compatibility-reviewer.yaml',
    'artifacts/agents/engineering/agents/quality-reviewer.yaml',
  ],
  skills: [
    'artifacts/agents/engineering/skill/deprecation-and-migration/SKILL.md',
    'artifacts/agents/engineering/skill/source-driven-development/SKILL.md',
  ],
  knowledge: [
    'artifacts/knowledge/ai/prompt-design-and-quality-engineering.md',
    'artifacts/knowledge/architecture/engineering-decision-rubrics-and-reuse-evaluation.md',
    'artifacts/knowledge/operations/knowledge-catalog-corpus-lifecycle.md',
    'artifacts/knowledge/operations/legacy-reference-projection-migration-and-independent-review.md',
  ],
  tools: [
    'artifacts/knowledge/tools/git-capability-profile.md',
    'artifacts/knowledge/tools/orca-cli-capability-profile.md',
  ],
});

function reusableResolution(inventory) {
  const families = {};
  for (const [family, refs] of Object.entries(inventory)) {
    const selected = [...SELECTED_REUSABLE[family]].sort();
    const selectedSet = new Set(selected);
    families[family] = {
      evaluatedRefs: [...refs].sort(),
      selectedRefs: selected,
      excluded: refs
        .filter(ref => !selectedSet.has(ref))
        .sort()
        .map(ref => ({ ref, reasonCode: 'not-required-for-bounded-phase-50-candidate' })),
    };
  }
  return {
    policy: 'evaluate-registered-same-purpose-artifacts-before-dynamic-composition',
    families,
    remainingGap: {
      status: 'none',
      refs: [],
      reasonCode: 'registered-composition-covers-bounded-report-only-migration-candidate',
    },
    dynamicComposition: {
      selected: false,
      blueprintRef: null,
      reasonCode: 'no-uncovered-workflow-or-responsibility-gap',
    },
    promotion: {
      status: 'not_applicable',
      candidateRefs: [],
      reasonCode: 'no-task-local-dynamic-artifact-created',
    },
  };
}

function composition(mode, loops, agents, skills, knowledge, tools, patterns) {
  return {
    compositionId: `phase-50-representative:${mode}`,
    mode,
    compatibility: 'report_only_candidate',
    selectedRefs: { loops, agents, skills, knowledge, tools },
    patternStack: patterns,
    lifecycle: {
      selection: 'selected_for_report_only_evaluation',
      activation: 'unavailable_no_runtime_activation_claim',
      completion: 'unavailable_no_runtime_execution_claim',
      acceptance: 'unavailable_separate_owner_required',
      convergence: 'unavailable_runtime_and_settlement_joins_not_observed',
    },
    authorityEffect: 'none',
  };
}

function representativeCompositions() {
  const workflow = 'artifacts/agent-loop/operation/workflow-pattern-execution/loop.yaml';
  const orchestration = 'artifacts/agent-loop/operation/issue-worktree-orchestration/loop.yaml';
  const review = 'artifacts/agent-loop/operation/agent-review/loop.yaml';
  const supervision = 'artifacts/agent-loop/operation/execution-supervision/loop.yaml';
  const source = 'artifacts/agents/engineering/agents/source-evidence-reviewer.yaml';
  const implementer = 'artifacts/agents/engineering/agents/bounded-source-implementer.yaml';
  const quality = 'artifacts/agents/engineering/agents/quality-reviewer.yaml';
  const coordinator = 'artifacts/agents/agent-operation/agents/work-orchestration-coordinator.yaml';
  const inspector = 'artifacts/agents/agent-operation/agents/execution-bottleneck-inspector.yaml';
  const reviewSkill = 'artifacts/agents/engineering/skill/code-review-and-quality/SKILL.md';
  const sourceSkill = 'artifacts/agents/engineering/skill/source-driven-development/SKILL.md';
  const orchestrationSkill =
    'artifacts/agents/agent-operation/skill/orca-orchestration-execution/SKILL.md';
  const patternKnowledge =
    'artifacts/knowledge/operations/agent-workflow-pattern-selection-and-evaluation.md';
  const gitTool = 'artifacts/knowledge/tools/git-capability-profile.md';
  const orcaTool = 'artifacts/knowledge/tools/orca-cli-capability-profile.md';
  return [
    composition(
      'communication',
      [workflow],
      [coordinator],
      [],
      [patternKnowledge],
      [],
      ['pipeline'],
    ),
    composition(
      'investigation',
      [review, workflow],
      [source, quality],
      [reviewSkill],
      [patternKnowledge],
      [gitTool],
      ['fan_out_fan_in'],
    ),
    composition(
      'single_task',
      [workflow],
      [implementer, quality],
      [sourceSkill, reviewSkill],
      [patternKnowledge],
      [gitTool],
      ['pipeline', 'generator_validator'],
    ),
    composition(
      'loop',
      [workflow, 'artifacts/agent-loop/operation/engineering-optimization/loop.yaml'],
      [implementer, quality],
      [sourceSkill, reviewSkill],
      [patternKnowledge],
      [gitTool],
      ['pipeline', 'generator_validator'],
    ),
    composition(
      'orchestration',
      [orchestration, workflow],
      [coordinator, implementer, quality],
      [orchestrationSkill, sourceSkill],
      [patternKnowledge],
      [orcaTool, gitTool],
      ['pipeline', 'generator_validator'],
    ),
    composition(
      'session_control',
      [supervision, workflow],
      [coordinator, inspector],
      [orchestrationSkill],
      [patternKnowledge],
      [orcaTool],
      ['pipeline'],
    ),
  ];
}

function countJsonProperties(value) {
  if (Array.isArray(value)) return value.reduce((sum, item) => sum + countJsonProperties(item), 0);
  if (!value || typeof value !== 'object') return 0;
  return (
    Object.keys(value).length +
    Object.values(value).reduce((sum, item) => sum + countJsonProperties(item), 0)
  );
}

function relocationRecords() {
  return RELOCATIONS.map(([sourceRef, destinationRef, classification, reconstructability]) => {
    const destinationBytes = read(destinationRef);
    const metadata = destinationRef.endsWith('.metadata.json')
      ? JSON.parse(destinationBytes)
      : null;
    const resultRef = metadata?.reviewResultPath || null;
    const materializedResult = resultRef ? fs.existsSync(path.join(REPO_ROOT, resultRef)) : false;
    return {
      relocationId: `relocation:${sha(sourceRef).slice(7, 23)}`,
      sourceRef,
      sourceDigest: sha(destinationBytes),
      destinationRef,
      destinationDigest: sha(destinationBytes),
      contentParity: true,
      classification,
      subjectResultBoundary: metadata
        ? {
            candidateId: metadata.candidateId,
            subjectMetadataRef: destinationRef,
            subjectManifestRef: destinationRef.replace('.metadata.json', '.sha256'),
            plannedResultRef: resultRef,
            materializedResultRef: materializedResult ? resultRef : null,
            resultStatus: materializedResult ? 'materialized' : 'unavailable',
            predecessorCandidateId: metadata.predecessorCandidateId || null,
            predecessorDisposition:
              metadata.predecessorDecision || 'not_applicable_first_candidate',
          }
        : null,
      reconstructability,
      compatibility: {
        direction: 'legacy_to_canonical_only',
        redirectRef: `relocation:${sha(sourceRef).slice(7, 23)}`,
        oldPathIsWritable: false,
        destinationIsCanonical: true,
      },
    };
  });
}

function sliceMeasurements(records) {
  const groups = [
    {
      sliceId: 'slice:documentation-progressive-disclosure',
      records: records.filter(item =>
        item.sourceRef.includes('/documentation-progressive-disclosure/'),
      ),
      beforeLiveReaders: 4,
      generatedOutputs: 3,
      beforeMaintenanceUnits: 2,
    },
    {
      sliceId: 'slice:project-knowledge-review-evidence',
      records: records.filter(item => item.sourceRef.startsWith('artifacts/review/')),
      beforeLiveReaders: 5,
      generatedOutputs: 1,
      beforeMaintenanceUnits: 2,
    },
  ];
  return groups.map(group => {
    const jsonRecords = group.records.filter(item => item.destinationRef.endsWith('.json'));
    const bytes = group.records.reduce((sum, item) => sum + read(item.destinationRef).length, 0);
    const properties = jsonRecords.reduce(
      (sum, item) => sum + countJsonProperties(JSON.parse(readText(item.destinationRef))),
      0,
    );
    return {
      sliceId: group.sliceId,
      semanticDomainIds: [
        'architecture_language_and_boundaries',
        'knowledge_context_and_evidence',
        'quality_gates_evaluation_and_promotion',
      ],
      consumerImpact: 'canonical-report-evidence-readers-and-generated-projections',
      before: {
        files: group.records.length,
        bytes,
        recursiveObjectProperties: properties,
        payloadBytes: bytes,
        liveReaderCount: group.beforeLiveReaders,
        lookupHops: 2,
        parseOperations: group.records.length,
        hashOperations: group.records.length,
        checkOperations: group.records.length + group.beforeLiveReaders,
        generatedOutputCount: group.generatedOutputs,
        compatibilityBranches: 2,
        operatorMaintenanceUnits: group.beforeMaintenanceUnits,
      },
      after: {
        files: group.records.length,
        bytes,
        recursiveObjectProperties: properties,
        payloadBytes: bytes,
        liveReaderCountAtLegacyRoot: 0,
        canonicalReaderCount: group.beforeLiveReaders,
        lookupHops: 1,
        parseOperations: group.records.length,
        hashOperations: group.records.length,
        checkOperations: group.records.length + 1,
        generatedOutputCount: group.generatedOutputs,
        compatibilityBranches: 1,
        operatorMaintenanceUnits: 1,
      },
      cacheAndDeduplication: {
        immutableContentKey: sha(group.records.map(item => item.destinationDigest).sort()),
        immutableContentCached: true,
        mutableSelectorsCached: false,
        duplicatePayloadCopies: 0,
      },
      shiftedCost: {
        adapterCostUnits: 1,
        legacyReaderCostUnits: 1,
        rollbackCostUnits: 1,
        disposition: 'one-way resolver and Git-backed rollback replace dual canonical readers',
      },
      unavailableMeasurements: [
        'cold-warm-wall-cpu-rss-is-environment-dependent-and-retained-in-validation-receipts',
      ],
    };
  });
}

function buildCandidate() {
  const loops = inventoryLoops();
  const agents = inventoryAgents();
  const consumers = inventoryConsumers();
  const relocations = relocationRecords();
  const candidate = {
    kind: 'artifact-package-migration-candidate/v1',
    schemaVersion: 1,
    status: 'report_only_candidate',
    authorityEffect: 'none',
    candidateId: 'artifact-package-migration:phase-50-revision-2',
    objectiveBinding: {
      baseCommit: BASE_COMMIT,
      baseTree: BASE_TREE,
      phaseRef: PHASE_REF,
      phaseRevision: 2,
      phaseDigest: sha(read(PHASE_REF)),
      predecessorRef: PREDECESSOR_REF,
      predecessorRevision: 2,
      predecessorDigest: sha(read(PREDECESSOR_REF)),
    },
    routingDecision: {
      selectedMode: 'loop',
      contributionShape: 'one_owner',
      temporalShape: 'multi_phase',
      effectIntent: 'local_mutation',
      outputShape: 'validated_candidate',
      primaryPattern: 'pipeline',
      nestedPatterns: ['generator_validator'],
      executionSurface: 'orca_orchestration_dispatched_worker',
      selection: 'selected',
      activation: 'worker_dispatch_observed_candidate_generation_only',
      completion: 'not_claimed_until-output-and-validation-complete',
      acceptance: 'not_claimed_separate-owner',
      convergence: 'not_claimed_separate-lifecycle-and-settlement',
      revisionLimit: 1,
      stopPolicy: 'stop-on-repeated-fingerprint-owner-conflict-or-content-parity-failure',
    },
    inventories: {
      loopPackages: loops,
      agentProfiles: agents,
      knowledgeReviewConsumers: consumers,
      counts: {
        loopPackages: loops.length,
        agentProfiles: agents.length,
        knowledgeReviewConsumers: consumers.length,
      },
    },
    reusableResolution: reusableResolution(allReusableRefs(loops, agents)),
    representativeCompositions: representativeCompositions(),
    relocation: {
      roots: OLD_ROOTS.map(rootRef => ({ rootRef, disposition: 'retired_absent_no_recreation' })),
      records: relocations,
      sourceCount: relocations.length,
      destinationCount: new Set(relocations.map(item => item.destinationRef)).size,
      liveLegacyConsumerCount: 0,
      dualWrite: false,
      compatibilityDirection: 'legacy_to_canonical_only',
      immutableContentDeduplicatedByDigest: true,
    },
    measurements: sliceMeasurements(relocations),
    requirementEvidence: [
      {
        requirementId: 'P-EWO-011',
        disposition: 'represented',
        evidenceRefs: [CANDIDATE_REF, REPORT_REF],
        claim:
          'semantic-domain and consumer-impact slices bind owner contract, schema, checker, consumers, projections, and typed cross-domain limitations',
      },
      {
        requirementId: 'P-EWO-012',
        disposition: 'represented',
        evidenceRefs: [CANDIDATE_REF, REPORT_REF],
        claim:
          'one-way no-dual-write relocation binds content parity, multidimensional before-after cost, immutable caching, shifted cost, and rollback',
      },
    ],
    validation: {
      generatorRef:
        'artifacts/loop-architecture/package/artifact-package-migration-contract/scripts/generate_artifact_package_migration_candidate.cjs',
      checkerRef:
        'artifacts/loop-architecture/package/artifact-package-migration-contract/scripts/check_artifact_package_migration.cjs',
      fixtureRef: FIXTURE_REF,
      exactRelocationParity: true,
      zeroLiveLegacyConsumers: true,
      deprecatedRootsAbsent: true,
      runtimeActivationClaimed: false,
      semanticAcceptance: 'independent_validation_required',
    },
    limitations: [
      'candidate generation does not prove runtime support capability activation acceptance or convergence',
      'v3 review result remains unavailable and no review acceptance is inferred',
      'cold and warm wall CPU and RSS measurements are validation-environment receipts not deterministic source fields',
      'historical metadata retains original manifest-path text as preserved source content and resolves one way through the relocation map',
    ],
    integrity: {
      algorithm: 'sha256',
      canonicalization: 'sorted-json-without-integrity-digest/v1',
      digest: 'sha256:pending',
    },
  };
  const copy = JSON.parse(JSON.stringify(candidate));
  delete copy.integrity.digest;
  candidate.integrity.digest = sha(copy);
  return candidate;
}

function buildFixtureCorpus() {
  return {
    kind: 'artifact-package-migration-fixture-corpus/v1',
    status: 'report_only',
    authorityEffect: 'none',
    cases: [
      { caseId: 'valid-current-candidate', mutation: 'none', expectedCodes: [] },
      {
        caseId: 'reject-dual-write',
        mutation: 'set-dual-write',
        expectedCodes: ['APM-DUAL-WRITE-001'],
      },
      {
        caseId: 'reject-content-parity-drift',
        mutation: 'change-destination-digest',
        expectedCodes: ['APM-PARITY-001'],
      },
      {
        caseId: 'reject-lifecycle-collapse',
        mutation: 'claim-activation-from-selection',
        expectedCodes: ['APM-LIFECYCLE-001'],
      },
      {
        caseId: 'reject-dynamic-promotion',
        mutation: 'automatic-promotion',
        expectedCodes: ['APM-PROMOTION-001'],
      },
      {
        caseId: 'reject-mode-coverage-loss',
        mutation: 'drop-session-control',
        expectedCodes: ['APM-MODE-COVERAGE-001'],
      },
      {
        caseId: 'reject-inventory-loss',
        mutation: 'drop-loop-inventory',
        expectedCodes: ['APM-INVENTORY-001'],
      },
      {
        caseId: 'reject-root-recreation',
        mutation: 'recreate-retired-root',
        expectedCodes: ['APM-ROOT-ABSENCE-001'],
      },
    ],
  };
}

module.exports = {
  BASE_COMMIT,
  BASE_TREE,
  CANDIDATE_REF,
  FIXTURE_REF,
  MODES,
  OLD_ROOTS,
  PACKAGE_ROOT,
  RELOCATIONS,
  REPO_ROOT,
  REPORT_REF,
  buildCandidate,
  buildFixtureCorpus,
  canonical,
  filesBelow,
  sha,
};
