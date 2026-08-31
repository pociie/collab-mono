'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../../../..');
const BASE_COMMIT = 'e935166f969a0d39a287bfbad4bd1a636166c721';
const BASE_TREE = '72cf3b9c3a65103c7fe8020335e4cc721c835314';
const TARGET_COMMIT = 'd4c59de9e975d70ca55f3f3322f04dc8adbf5a1a';
const TARGET_TREE = '38129267437e4ef7b0177da71786f9a9071934bd';
const PHASE_REF =
  'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/50-artifact-package-migration-and-compatibility.md';
const PREDECESSOR_REF =
  'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/40-knowledge-context-and-prompt-contract-binding.md';
const CANDIDATE_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/examples/artifact-package-migration.phase-50.candidate.json';
const FIXTURE_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/fixtures/artifact-package-migration.phase-50-corpus.json';
const RECEIPT_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/examples/artifact-package-migration.phase-50.measurement-receipt.json';
const REPORT_REF =
  'docs/report/loop-architecture-artifact-migration/phase-50-migration-candidate.md';
const INTEGRITY_ALGORITHM = 'sha256';
const INTEGRITY_CANONICALIZATION = 'sorted-json-without-integrity-digest/v1';
const PHASE_REVISION = 4;
const ATTEMPT_FINGERPRINT =
  'sha256:5c1055f849db31a46bc303d7be0036502af83350563701d953d44b2a1989db15';
const REPLAN_DECISION_ID = 'hitl:phase-50-r3-knowledge-projection-reconciliation';
const REPLAN_APPROVER = '@judangs:bootstrap-domain-steward';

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

const COMPOSITION_SPECS = Object.freeze({
  communication: {
    loops: ['artifacts/agent-loop/operation/workflow-pattern-execution/loop.yaml'],
    agents: ['artifacts/agents/agent-operation/agents/work-orchestration-coordinator.yaml'],
    skills: [],
    knowledge: [
      'artifacts/knowledge/operations/agent-workflow-pattern-selection-and-evaluation.md',
    ],
    tools: [],
    patterns: ['pipeline'],
  },
  investigation: {
    loops: [
      'artifacts/agent-loop/operation/agent-review/loop.yaml',
      'artifacts/agent-loop/operation/workflow-pattern-execution/loop.yaml',
    ],
    agents: [
      'artifacts/agents/engineering/agents/source-evidence-reviewer.yaml',
      'artifacts/agents/engineering/agents/quality-reviewer.yaml',
    ],
    skills: ['artifacts/agents/engineering/skill/code-review-and-quality/SKILL.md'],
    knowledge: [
      'artifacts/knowledge/operations/agent-workflow-pattern-selection-and-evaluation.md',
    ],
    tools: ['artifacts/knowledge/tools/git-capability-profile.md'],
    patterns: ['fan_out_fan_in'],
  },
  single_task: {
    loops: ['artifacts/agent-loop/operation/workflow-pattern-execution/loop.yaml'],
    agents: [
      'artifacts/agents/engineering/agents/bounded-source-implementer.yaml',
      'artifacts/agents/engineering/agents/quality-reviewer.yaml',
    ],
    skills: [
      'artifacts/agents/engineering/skill/source-driven-development/SKILL.md',
      'artifacts/agents/engineering/skill/code-review-and-quality/SKILL.md',
    ],
    knowledge: [
      'artifacts/knowledge/operations/agent-workflow-pattern-selection-and-evaluation.md',
    ],
    tools: ['artifacts/knowledge/tools/git-capability-profile.md'],
    patterns: ['pipeline', 'generator_validator'],
  },
  loop: {
    loops: [
      'artifacts/agent-loop/operation/workflow-pattern-execution/loop.yaml',
      'artifacts/agent-loop/operation/engineering-optimization/loop.yaml',
    ],
    agents: [
      'artifacts/agents/engineering/agents/bounded-source-implementer.yaml',
      'artifacts/agents/engineering/agents/quality-reviewer.yaml',
    ],
    skills: [
      'artifacts/agents/engineering/skill/source-driven-development/SKILL.md',
      'artifacts/agents/engineering/skill/code-review-and-quality/SKILL.md',
    ],
    knowledge: [
      'artifacts/knowledge/operations/agent-workflow-pattern-selection-and-evaluation.md',
    ],
    tools: ['artifacts/knowledge/tools/git-capability-profile.md'],
    patterns: ['pipeline', 'generator_validator'],
  },
  orchestration: {
    loops: [
      'artifacts/agent-loop/operation/issue-worktree-orchestration/loop.yaml',
      'artifacts/agent-loop/operation/workflow-pattern-execution/loop.yaml',
    ],
    agents: [
      'artifacts/agents/agent-operation/agents/work-orchestration-coordinator.yaml',
      'artifacts/agents/engineering/agents/bounded-source-implementer.yaml',
      'artifacts/agents/engineering/agents/quality-reviewer.yaml',
    ],
    skills: [
      'artifacts/agents/agent-operation/skill/orca-orchestration-execution/SKILL.md',
      'artifacts/agents/engineering/skill/source-driven-development/SKILL.md',
    ],
    knowledge: [
      'artifacts/knowledge/operations/agent-workflow-pattern-selection-and-evaluation.md',
    ],
    tools: [
      'artifacts/knowledge/tools/orca-cli-capability-profile.md',
      'artifacts/knowledge/tools/git-capability-profile.md',
    ],
    patterns: ['pipeline', 'generator_validator'],
  },
  session_control: {
    loops: [
      'artifacts/agent-loop/operation/execution-supervision/loop.yaml',
      'artifacts/agent-loop/operation/workflow-pattern-execution/loop.yaml',
    ],
    agents: [
      'artifacts/agents/agent-operation/agents/work-orchestration-coordinator.yaml',
      'artifacts/agents/agent-operation/agents/execution-bottleneck-inspector.yaml',
    ],
    skills: ['artifacts/agents/agent-operation/skill/orca-orchestration-execution/SKILL.md'],
    knowledge: [
      'artifacts/knowledge/operations/agent-workflow-pattern-selection-and-evaluation.md',
    ],
    tools: ['artifacts/knowledge/tools/orca-cli-capability-profile.md'],
    patterns: ['pipeline'],
  },
});

const CONSUMER_SIGNALS = Object.freeze([
  'knowledge-context-contract',
  'knowledge-projection',
  'execution-context',
  'prompt-engineering-contract',
  'instruction-execution-admission-contract',
  'agent-review-architecture',
  'project-knowledge-operation',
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

function git(args, options = {}) {
  return execFileSync('git', args, {
    cwd: REPO_ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  });
}

function gitBytes(commit, ref) {
  return git(['show', `${commit}:${ref}`]);
}

function gitText(commit, ref) {
  return gitBytes(commit, ref).toString('utf8');
}

function gitPaths(commit, relativeRoot) {
  return git(['ls-tree', '-r', '-z', '--name-only', commit, '--', relativeRoot])
    .toString('utf8')
    .split('\0')
    .filter(Boolean)
    .sort();
}

function scalar(text, key) {
  const match = text.match(new RegExp(`^\\s*${key}:\\s*['"]?([^'"\\n]+?)['"]?\\s*$`, 'm'));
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
      const match = line.match(new RegExp(`^\\s+${key}:\\s*['"]?([^'"\\n]+?)['"]?\\s*$`));
      if (match) current[key] = match[1].trim();
    }
  }
  if (current) bindings.push(current);
  return bindings;
}

function countJsonProperties(value) {
  if (Array.isArray(value)) return value.reduce((sum, item) => sum + countJsonProperties(item), 0);
  if (!value || typeof value !== 'object') return 0;
  return (
    Object.keys(value).length +
    Object.values(value).reduce((sum, item) => sum + countJsonProperties(item), 0)
  );
}

function createProjectionRegistry() {
  const revisions = new Map();
  const adoptions = new Map();
  const compatibilities = new Map();
  const revision = ref => {
    const bytes = gitBytes(TARGET_COMMIT, ref);
    const blobSha1 = git(['rev-parse', `${TARGET_COMMIT}:${ref}`], { encoding: 'utf8' }).trim();
    const body = { ref, blobSha1, contentDigest: sha(bytes), bytes: bytes.length };
    const revisionId = `revision:${sha(body).slice(7, 23)}`;
    revisions.set(revisionId, body);
    return revisionId;
  };
  const normalizeDimension = dimension => ({
    status: dimension.status,
    reasonCode: dimension.reasonCode,
    evidence: {
      subjectRevision: dimension.subjectRevision === true,
      revisionIds: (dimension.refs || []).map(revision).sort(),
    },
  });
  const adoption = dimensions => {
    const normalized = Object.fromEntries(
      Object.entries(dimensions).map(([key, value]) => [key, normalizeDimension(value)]),
    );
    const id = `adoption:${sha(normalized).slice(7, 23)}`;
    adoptions.set(id, normalized);
    return id;
  };
  const compatibility = dimensions => {
    const id = `compatibility:${sha(dimensions).slice(7, 23)}`;
    compatibilities.set(id, dimensions);
    return id;
  };
  return {
    revision,
    adoption,
    compatibility,
    output() {
      const sortedObject = map =>
        Object.fromEntries([...map].sort(([left], [right]) => left.localeCompare(right)));
      return {
        targetCommit: TARGET_COMMIT,
        contentRevisions: sortedObject(revisions),
        adoptionProjections: sortedObject(adoptions),
        compatibilityProjections: sortedObject(compatibilities),
      };
    },
  };
}

function disposition(status, reasonCode, refs = [], subjectRevision = false) {
  return { status, reasonCode, refs, subjectRevision };
}

function loopAdoption(text) {
  const matchRefs = pattern => [...new Set([...text.matchAll(pattern)].map(match => match[0]))];
  const contextRefs = matchRefs(
    /artifacts\/loop-architecture\/package\/knowledge-context-[A-Za-z0-9/_-]+(?:\.md)?/g,
  );
  const promptRefs = matchRefs(
    /artifacts\/loop-architecture\/package\/prompt-engineering-contract\/[A-Za-z0-9/_.-]+/g,
  );
  const admissionRefs = matchRefs(
    /artifacts\/loop-architecture\/package\/instruction-execution-admission-contract\/[A-Za-z0-9/_.-]+/g,
  );
  return {
    executionPolicy: text.includes('\nexecutionPolicy:')
      ? disposition('bound', 'loop-declares-report-only-execution-policy', [], true)
      : disposition('inherited', 'common-ai-execution-envelope-remains-owner', [
          'artifacts/loop-architecture/core/ai-execution-governance.md',
        ]),
    knowledgeProjection:
      contextRefs.length || text.includes('knowledgeProjection')
        ? disposition(
            'bound',
            'loop-declares-knowledge-projection-reference',
            contextRefs,
            !contextRefs.length,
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
            promptRefs,
            !promptRefs.length,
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

function inventoryLoops(registry) {
  return gitPaths(TARGET_COMMIT, 'artifacts/agent-loop')
    .filter(ref => ref.endsWith('/loop.yaml'))
    .map(ref => {
      const text = gitText(TARGET_COMMIT, ref);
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
      const compatibility = {
        modes: supportedModes.length
          ? {
              status: 'bound',
              reasonCode: 'explicit-loop-mode-compatibility',
              values: supportedModes,
            }
          : {
              status: 'not_applicable',
              reasonCode: 'no-explicit-mode-compatibility-declaration',
              values: [],
            },
        patterns: supportedPatterns.length
          ? {
              status: 'bound',
              reasonCode: 'explicit-loop-pattern-compatibility',
              values: supportedPatterns,
            }
          : {
              status: 'not_applicable',
              reasonCode: 'no-explicit-pattern-compatibility-declaration',
              values: [],
            },
        coordinatorModes: coordinatorModes.length
          ? {
              status: 'bound',
              reasonCode: 'explicit-loop-coordinator-mode',
              values: coordinatorModes,
            }
          : {
              status: 'not_applicable',
              reasonCode: 'no-coordinator-mode-declaration',
              values: [],
            },
        roles: bindings.length
          ? {
              status: 'bound',
              reasonCode: 'explicit-agent-composition-bindings',
              values: bindings.map(item => item.agentId).sort(),
            }
          : {
              status: 'not_applicable',
              reasonCode: 'dynamic-or-role-free-loop',
              values: [],
            },
        executionSurfaces: executionSurfaces.length
          ? {
              status: 'bound',
              reasonCode: 'explicit-default-execution-surface',
              values: executionSurfaces,
            }
          : {
              status: 'not_applicable',
              reasonCode: 'execution-surface-selected-by-runtime-composition',
              values: [],
            },
      };
      return {
        loopId: scalar(text, 'id'),
        revisionId: registry.revision(ref),
        manifestSchema: scalar(text, 'schema'),
        adoptionProjectionId: registry.adoption(loopAdoption(text)),
        compatibilityProjectionId: registry.compatibility(compatibility),
        outputOwners: bindings
          .filter(item => item.responsibilityClass !== 'validator')
          .map(item => ({
            ownerRef: item.profileRef || item.agentId,
            outputContract: item.outputContract,
          }))
          .sort((left, right) => left.ownerRef.localeCompare(right.ownerRef)),
        validatorOwners: bindings
          .filter(item => item.responsibilityClass === 'validator')
          .map(item => ({
            ownerRef: item.profileRef || item.agentId,
            outputContract: item.outputContract,
          }))
          .sort((left, right) => left.ownerRef.localeCompare(right.ownerRef)),
        delivery: /delivery/i.test(text) ? 'bound_in_subject_revision' : 'inherited_separate_owner',
        settlement: /settlement/i.test(text)
          ? 'bound_in_subject_revision'
          : 'inherited_separate_owner',
      };
    });
}

function inventoryAgents(registry) {
  return gitPaths(TARGET_COMMIT, 'artifacts/agents')
    .filter(ref => ref.endsWith('.yaml') && /^profile:/m.test(gitText(TARGET_COMMIT, ref)))
    .map(ref => {
      const text = gitText(TARGET_COMMIT, ref);
      const knowledgeBound = /\n\s*knowledge_use:/.test(text);
      const promptBound = /\n\s*instruction_contract:/.test(text);
      const validatorBound = /\n\s*validation_contract:/.test(text);
      const adoption = {
        executionPolicy: disposition(
          'not_applicable',
          'profile-does-not-select-or-activate-execution',
        ),
        knowledgeProjection: knowledgeBound
          ? disposition('bound', 'profile-declares-knowledge-use-contract', [], true)
          : disposition('inherited', 'consuming-loop-owns-projection-selection', [
              'artifacts/loop-architecture/package/knowledge-context-contract/README.md',
            ]),
        executionContext: knowledgeBound
          ? disposition('bound', 'profile-declares-consumer-context-boundary', [], true)
          : disposition('inherited', 'consuming-loop-owns-execution-context', [
              'artifacts/loop-architecture/package/knowledge-context-contract/README.md',
            ]),
        promptContract: promptBound
          ? disposition('bound', 'profile-declares-reference-only-instruction-contract', [], true)
          : disposition('inherited', 'material-model-consumer-binds-prompt-contract', [
              'artifacts/loop-architecture/package/prompt-engineering-contract/README.md',
            ]),
        instructionAdmission: disposition(
          'not_applicable',
          'profile-cannot-admit-runtime-instruction',
        ),
      };
      const compatibility = {
        modes: {
          status: 'not_applicable',
          reasonCode: 'profile-role-does-not-select-effective-mode',
          values: [],
        },
        patterns: {
          status: 'not_applicable',
          reasonCode: 'profile-role-does-not-select-pattern',
          values: [],
        },
        coordinatorModes: {
          status: 'not_applicable',
          reasonCode: 'profile-is-bound-by-consuming-loop',
          values: [],
        },
        roles: {
          status: 'bound',
          reasonCode: 'declared-profile-role',
          values: [scalar(text, 'name')],
        },
        executionSurfaces: {
          status: 'not_applicable',
          reasonCode: 'runtime-composition-selects-surface',
          values: [],
        },
      };
      return {
        profileId: scalar(text, 'name'),
        revisionId: registry.revision(ref),
        profileVersion: Number(scalar(text, 'version')),
        lifecycleStatus: scalar(text, 'lifecycle_status'),
        adoptionProjectionId: registry.adoption(adoption),
        compatibilityProjectionId: registry.compatibility(compatibility),
        outputContract: scalar(text, 'output_contract'),
        validatorDisposition: validatorBound
          ? 'bound_in_subject_revision'
          : 'inherited_from_consuming_loop',
      };
    });
}

function inventoryConsumers(registry) {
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
    'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/',
    'docs/report/loop-architecture-artifact-migration/',
  ];
  const extensions = new Set([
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
  return [...new Set(roots.flatMap(root => gitPaths(TARGET_COMMIT, root)))]
    .filter(ref => !excludedPrefixes.some(prefix => ref.startsWith(prefix)))
    .filter(ref => extensions.has(path.extname(ref)))
    .map(ref => [ref, gitText(TARGET_COMMIT, ref)])
    .filter(([, text]) => CONSUMER_SIGNALS.some(signal => text.toLowerCase().includes(signal)))
    .map(([ref, text]) => {
      const machine = ref.endsWith('.json') && !ref.includes('/schemas/');
      const adoption = {
        executionPolicy: disposition(
          'not_applicable',
          'bounded-consumer-does-not-select-execution',
        ),
        knowledgeProjection: disposition(
          machine ? 'bound' : 'inherited',
          machine
            ? 'machine-consumer-binds-exact-contract-reference'
            : 'consumer-resolves-through-owning-contract',
          [],
          true,
        ),
        executionContext: disposition(
          'inherited',
          'runtime-consumer-supplies-execution-context',
          [],
          true,
        ),
        promptContract: disposition(
          'not_applicable',
          'bounded-consumer-inventory-does-not-execute-model-prompt',
        ),
        instructionAdmission: disposition(
          'not_applicable',
          'bounded-consumer-inventory-does-not-admit-instruction',
        ),
      };
      return {
        consumerId: `consumer:${sha(ref).slice(7, 23)}`,
        revisionId: registry.revision(ref),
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
        matchedSignals: CONSUMER_SIGNALS.filter(signal => text.toLowerCase().includes(signal)),
        adoptionProjectionId: registry.adoption(adoption),
      };
    });
}

function reusableInventory(loops, agents, registry) {
  const refs = {
    loops: loops.map(row => row.revisionId),
    agents: agents.map(row => row.revisionId),
    skills: gitPaths(TARGET_COMMIT, 'artifacts/agents')
      .filter(ref => ref.endsWith('/SKILL.md'))
      .map(registry.revision),
    knowledge: gitPaths(TARGET_COMMIT, 'artifacts/knowledge')
      .filter(
        ref =>
          ref.endsWith('.md') &&
          !ref.includes('/templates/') &&
          !ref.endsWith('/README.md') &&
          !ref.endsWith('/index.md'),
      )
      .map(registry.revision),
    tools: gitPaths(TARGET_COMMIT, 'artifacts/knowledge/tools')
      .filter(ref => ref.endsWith('-capability-profile.md'))
      .map(registry.revision),
  };
  const revisionByRef = new Map(
    Object.entries(registry.output().contentRevisions).map(([id, value]) => [value.ref, id]),
  );
  const families = {};
  for (const [family, revisionIds] of Object.entries(refs)) {
    const selectedRefs = [...SELECTED_REUSABLE[family]].sort();
    const selectedSet = new Set(selectedRefs);
    families[family] = {
      evaluatedRevisionIds: [...revisionIds].sort(),
      selected: selectedRefs.map(ref => ({
        revisionId: revisionByRef.get(ref) || registry.revision(ref),
        rationaleCode: 'required-by-bounded-phase-50-generator-validation-and-migration-slice',
      })),
      excluded: revisionIds
        .filter(id => !selectedSet.has(registry.output().contentRevisions[id].ref))
        .sort()
        .map(revisionId => ({
          revisionId,
          reasonCode: 'not-required-for-bounded-phase-50-candidate',
        })),
    };
  }
  return {
    policy: 'evaluate-registered-same-purpose-artifacts-before-dynamic-composition',
    families,
    remainingGap: {
      status: 'none',
      reasonCode: 'registered-composition-covers-bounded-report-only-migration-candidate',
    },
    dynamicComposition: {
      selected: false,
      reasonCode: 'no-uncovered-workflow-or-responsibility-gap',
    },
    promotion: {
      status: 'not_applicable',
      reasonCode: 'no-task-local-dynamic-artifact-created',
    },
  };
}

function representativeCompositions(registry) {
  return MODES.map(mode => {
    const spec = COMPOSITION_SPECS[mode];
    return {
      compositionId: `phase-50-representative:${mode}`,
      mode,
      selectedRevisionIds: Object.fromEntries(
        ['loops', 'agents', 'skills', 'knowledge', 'tools'].map(family => [
          family,
          spec[family].map(registry.revision).sort(),
        ]),
      ),
      patternStack: spec.patterns,
      selectionRationaleCode: 'representative-compatible-report-shape-for-exact-mode',
      lifecycle: {
        selection: 'selected_for_report_only_evaluation',
        activation: 'unavailable_no_runtime_activation_claim',
        completion: 'unavailable_no_runtime_execution_claim',
        acceptance: 'unavailable_separate_owner_required',
        convergence: 'unavailable_runtime_and_settlement_joins_not_observed',
      },
      authorityEffect: 'none',
    };
  });
}

function relocationRecords(registry) {
  return RELOCATIONS.map(([sourceRef, destinationRef, classification, reconstructability]) => {
    const sourceBytes = gitBytes(BASE_COMMIT, sourceRef);
    const destinationBytes = gitBytes(TARGET_COMMIT, destinationRef);
    const metadata = destinationRef.endsWith('.metadata.json')
      ? JSON.parse(destinationBytes)
      : null;
    const resultRef = metadata?.reviewResultPath || null;
    let materializedResult = false;
    if (resultRef) {
      try {
        gitBytes(TARGET_COMMIT, resultRef);
        materializedResult = true;
      } catch {}
    }
    return {
      relocationId: `relocation:${sha(sourceRef).slice(7, 23)}`,
      sourceRef,
      sourceBlobSha1: git(['rev-parse', `${BASE_COMMIT}:${sourceRef}`], {
        encoding: 'utf8',
      }).trim(),
      sourceDigest: sha(sourceBytes),
      sourceBytes: sourceBytes.length,
      destinationRevisionId: registry.revision(destinationRef),
      contentParity: sourceBytes.equals(destinationBytes),
      classification,
      reconstructability,
      subjectResultBoundary: metadata
        ? {
            candidateId: metadata.candidateId,
            subjectManifestRevisionId: registry.revision(
              destinationRef.replace('.metadata.json', '.sha256'),
            ),
            plannedResultRef: resultRef,
            materializedResultRef: materializedResult ? resultRef : null,
            resultStatus: materializedResult ? 'materialized' : 'unavailable',
            predecessorCandidateId: metadata.predecessorCandidateId || null,
            predecessorDisposition:
              metadata.predecessorDecision || 'not_applicable_first_candidate',
          }
        : null,
      compatibility: {
        direction: 'legacy_to_canonical_only',
        oldPathIsWritable: false,
        destinationIsCanonical: true,
      },
    };
  });
}

function unavailable(metricId, limitation) {
  return { metricId, status: 'unavailable', value: null, limitation };
}

function sliceMeasurements(records) {
  const groups = [
    [
      'slice:documentation-progressive-disclosure',
      records.filter(row => row.sourceRef.includes('/documentation-progressive-disclosure/')),
    ],
    [
      'slice:project-knowledge-review-evidence',
      records.filter(row => row.sourceRef.startsWith('artifacts/review/')),
    ],
  ];
  return groups.map(([sliceId, rows]) => ({
    sliceId,
    receiptRef: RECEIPT_REF,
    receiptPointer: `/relocationSlices/${sliceId}`,
    observedMetricIds: [
      'files',
      'bytes',
      'recursiveObjectProperties',
      'payloadBytes',
      'exactReferenceReaderCount',
      'legacyRootPresence',
      'contentDigestDeduplication',
    ],
    unavailableMetrics: [
      unavailable(
        'lookupHops',
        'no runtime lookup trace was executed for the frozen historical readers',
      ),
      unavailable(
        'parseOperations',
        'static repository evidence does not observe runtime parse operations',
      ),
      unavailable(
        'hashOperations',
        'static repository evidence does not observe consumer hash operations',
      ),
      unavailable('checkOperations', 'no comparable before-and-after operation trace exists'),
      unavailable(
        'generatedOutputCount',
        'the historical slices do not declare a comparable generated-output boundary',
      ),
      unavailable(
        'compatibilityBranches',
        'source references do not prove executed compatibility branches',
      ),
      unavailable(
        'operatorMaintenance',
        'no bounded operator task/observation population was collected',
      ),
      unavailable('adapterCost', 'no accepted unit or bounded adapter observation exists'),
      unavailable('legacyCost', 'no accepted unit or bounded legacy-reader observation exists'),
      unavailable(
        'rollbackCost',
        'Git recoverability is proven but rollback effort was not executed or measured',
      ),
      unavailable(
        'coldWarmWallCpuRss',
        'no bounded cold/warm execution receipt was collected for this static relocation',
      ),
    ],
    relocationIds: rows.map(row => row.relocationId),
  }));
}

function buildCandidate() {
  const registry = createProjectionRegistry();
  const loops = inventoryLoops(registry);
  const agents = inventoryAgents(registry);
  const consumers = inventoryConsumers(registry);
  const reusableResolution = reusableInventory(loops, agents, registry);
  const compositions = representativeCompositions(registry);
  const relocations = relocationRecords(registry);
  const candidate = {
    kind: 'artifact-package-migration-candidate/v1',
    schemaVersion: 1,
    status: 'report_only_candidate',
    authorityEffect: 'none',
    candidateId: 'artifact-package-migration:phase-50-revision-4-replan-1',
    objectiveBinding: {
      baseCommit: BASE_COMMIT,
      baseTree: BASE_TREE,
      targetCommit: TARGET_COMMIT,
      targetTree: TARGET_TREE,
      phaseRef: PHASE_REF,
      phaseRevision: PHASE_REVISION,
      phaseDigest: sha(fs.readFileSync(path.join(REPO_ROOT, PHASE_REF))),
      predecessorRef: PREDECESSOR_REF,
      predecessorRevision: 2,
      predecessorDigest: sha(gitBytes(TARGET_COMMIT, PREDECESSOR_REF)),
      correctionFingerprint: ATTEMPT_FINGERPRINT,
      replanDecisionId: REPLAN_DECISION_ID,
      replanApprovedBy: REPLAN_APPROVER,
    },
    routingDecision: {
      selectedMode: 'orchestration',
      contributionShape: 'multiple_dependent',
      temporalShape: 'iterative',
      effectIntent: 'local_mutation',
      outputShape: 'validated_candidate',
      primaryPattern: 'pipeline',
      nestedPatterns: ['generator_validator'],
      executionSurface: 'orca_orchestration_dispatched_worker',
      selection: 'selected',
      activation: 'writer_dispatch_observed_for-bounded-revision-4-replan-only',
      completion: 'not_claimed_until-output-and-validation-complete',
      acceptance: 'not_claimed_separate-owner',
      convergence: 'not_claimed_separate-lifecycle-and-settlement',
      writerAttemptLimit: 1,
      independentValidatorAttemptLimit: 1,
      stopPolicy: 'return-to-hitl-on-any-revision-4-rejection',
    },
    normalizedProjections: registry.output(),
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
    reusableResolution,
    representativeCompositions: compositions,
    relocation: {
      roots: OLD_ROOTS.map(rootRef => ({
        rootRef,
        disposition: 'retired_absent_no_recreation',
      })),
      records: relocations,
      sourceCount: relocations.length,
      destinationCount: new Set(relocations.map(row => row.destinationRevisionId)).size,
      exactReferenceScanReceiptRef: RECEIPT_REF,
      dualWrite: false,
      compatibilityDirection: 'legacy_to_canonical_only',
    },
    measurements: sliceMeasurements(relocations),
    storageBudget: {
      receiptRef: RECEIPT_REF,
      maximumBytes: 375000,
      maximumRecursivePropertyCount: 6000,
      baselineBytes: 490298,
      baselineRecursivePropertyCount: 8055,
      policy:
        'generated-candidate-must-remain-strictly-below-rejected-baseline-and-within-both-fixed-limits',
    },
    requirementEvidence: [
      {
        requirementId: 'P-EWO-011',
        disposition: 'represented',
        evidenceRefs: [CANDIDATE_REF, RECEIPT_REF, REPORT_REF],
        evidenceDigestProjection:
          'normalized-content-revisions-and-receipt-derived-semantic-slices',
      },
      {
        requirementId: 'P-EWO-012',
        disposition: 'represented',
        evidenceRefs: [CANDIDATE_REF, RECEIPT_REF, REPORT_REF],
        evidenceDigestProjection:
          'base-target-git-blob-parity-exact-reference-scans-and-typed-unavailable-costs',
      },
    ],
    validation: {
      generatorRef:
        'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/scripts/generate_artifact_package_migration_candidate.cjs',
      checkerRef:
        'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/scripts/check_artifact_package_migration.cjs',
      fixtureRef: FIXTURE_REF,
      measurementReceiptRef: RECEIPT_REF,
      exactRelocationParity: true,
      zeroLiveLegacyConsumers: true,
      deprecatedRootsAbsent: true,
      runtimeActivationClaimed: false,
      semanticAcceptance: 'independent_validation_required',
    },
    limitations: [
      'target commit is the immutable relocation candidate; the revision-4 plan and replan attempt are bound separately',
      'candidate generation does not prove runtime support capability activation acceptance or convergence',
      'v3 review result remains unavailable and no review acceptance is inferred',
      'unobserved cost dimensions remain unavailable rather than zero or subjective savings',
      'static exact-reference scans do not prove runtime invocation',
    ],
    integrity: {
      algorithm: INTEGRITY_ALGORITHM,
      canonicalization: INTEGRITY_CANONICALIZATION,
      digest: 'sha256:pending',
    },
  };
  const copy = JSON.parse(JSON.stringify(candidate));
  delete copy.integrity.digest;
  candidate.integrity.digest = sha(copy);
  return candidate;
}

function exactReferenceMatches(commit, refs) {
  const byReference = {};
  for (const ref of refs) {
    let output = Buffer.alloc(0);
    try {
      output = git([
        'grep',
        '-l',
        '-z',
        '-F',
        ref,
        commit,
        '--',
        'artifacts',
        'config',
        'docs',
        'governance',
      ]);
    } catch (error) {
      output = error.stdout || Buffer.alloc(0);
    }
    byReference[ref] = [
      ...new Set(
        output
          .toString('utf8')
          .split('\0')
          .filter(Boolean)
          .map(item => item.slice(item.indexOf(':') + 1)),
      ),
    ].sort();
  }
  return byReference;
}

function exceptionClass(ref) {
  if (ref.startsWith('docs/plan/')) return 'historical_plan';
  if (ref.startsWith('docs/report/project-knowledge-operation/review-evidence/'))
    return 'immutable_relocated_subject';
  if (
    ref ===
    'artifacts/loop-architecture/package/engineering-optimization-contract/vocabularies/deprecated-artifact-root-baseline.json'
  )
    return 'historical_state_guard';
  if (ref.startsWith('artifacts/loop-architecture/package/artifact-package-migration-contract/'))
    return 'migration_contract_guard';
  if (
    ref.startsWith(
      'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/examples/',
    )
  )
    return 'immutable_historical_subject';
  if (ref === 'artifacts/loop-architecture/registry/by-admission.md')
    return 'historical_registry_projection';
  if (
    ref ===
    'artifacts/loop-architecture/package/documentation-surface-contract/vocabularies/documentation-surface-catalog.json'
  )
    return 'historical_documentation_projection';
  return null;
}

function propertyCountForJsonBytes(bytes, ref) {
  return ref.endsWith('.json') ? countJsonProperties(JSON.parse(bytes)) : 0;
}

function buildMeasurementReceipt(candidate, candidateContent) {
  const baseMatches = exactReferenceMatches(
    BASE_COMMIT,
    RELOCATIONS.map(row => row[0]),
  );
  const targetMatches = exactReferenceMatches(
    TARGET_COMMIT,
    RELOCATIONS.map(row => row[0]),
  );
  const destinationMatches = exactReferenceMatches(
    TARGET_COMMIT,
    RELOCATIONS.map(row => row[1]),
  );
  const groups = {
    'slice:documentation-progressive-disclosure': RELOCATIONS.filter(row =>
      row[0].includes('/documentation-progressive-disclosure/'),
    ),
    'slice:project-knowledge-review-evidence': RELOCATIONS.filter(row =>
      row[0].startsWith('artifacts/review/'),
    ),
  };
  const relocationSlices = {};
  for (const [sliceId, rows] of Object.entries(groups)) {
    const baseBytes = rows.map(([sourceRef]) => [sourceRef, gitBytes(BASE_COMMIT, sourceRef)]);
    const targetBytes = rows.map(([, destinationRef]) => [
      destinationRef,
      gitBytes(TARGET_COMMIT, destinationRef),
    ]);
    const baseReaders = [
      ...new Set(
        rows.flatMap(([sourceRef]) => baseMatches[sourceRef].filter(ref => ref !== sourceRef)),
      ),
    ].sort();
    const canonicalReaders = [
      ...new Set(
        rows.flatMap(([, destinationRef]) =>
          destinationMatches[destinationRef].filter(ref => ref !== destinationRef),
        ),
      ),
    ].sort();
    const legacyMatches = [
      ...new Set(rows.flatMap(([sourceRef]) => targetMatches[sourceRef])),
    ].sort();
    const allowedExceptions = legacyMatches.map(ref => ({
      ref,
      classification: exceptionClass(ref),
      targetBlobSha1: git(['rev-parse', `${TARGET_COMMIT}:${ref}`], {
        encoding: 'utf8',
      }).trim(),
      targetContentDigest: sha(gitBytes(TARGET_COMMIT, ref)),
    }));
    relocationSlices[sliceId] = {
      derivation: {
        baseCommit: BASE_COMMIT,
        targetCommit: TARGET_COMMIT,
        scanRoots: ['artifacts', 'config', 'docs', 'governance'],
        exactPathNeedles: rows.map(row => row[0]),
        readerDefinition:
          'unique tracked files containing an exact path, excluding the referenced source/destination file itself',
      },
      before: {
        files: baseBytes.length,
        bytes: baseBytes.reduce((sum, [, bytes]) => sum + bytes.length, 0),
        recursiveObjectProperties: baseBytes.reduce(
          (sum, [ref, bytes]) => sum + propertyCountForJsonBytes(bytes, ref),
          0,
        ),
        payloadBytes: baseBytes.reduce((sum, [, bytes]) => sum + bytes.length, 0),
        exactReferenceReaderCount: baseReaders.length,
        exactReferenceReaderRefs: baseReaders,
        legacyRootPresence: rows.every(([sourceRef]) =>
          gitPaths(BASE_COMMIT, sourceRef).includes(sourceRef),
        ),
      },
      after: {
        files: targetBytes.length,
        bytes: targetBytes.reduce((sum, [, bytes]) => sum + bytes.length, 0),
        recursiveObjectProperties: targetBytes.reduce(
          (sum, [ref, bytes]) => sum + propertyCountForJsonBytes(bytes, ref),
          0,
        ),
        payloadBytes: targetBytes.reduce((sum, [, bytes]) => sum + bytes.length, 0),
        exactReferenceReaderCount: canonicalReaders.length,
        exactReferenceReaderRefs: canonicalReaders,
        legacyRootPresence: OLD_ROOTS.some(root => gitPaths(TARGET_COMMIT, root).length > 0),
        liveLegacyReferenceCount: allowedExceptions.filter(item => item.classification === null)
          .length,
        allowedHistoricalAndGuardExceptions: allowedExceptions,
      },
      contentDigestDeduplication: {
        status: 'observed',
        relocationPairCount: rows.length,
        byteIdenticalPairCount: rows.filter(([sourceRef, destinationRef]) =>
          gitBytes(BASE_COMMIT, sourceRef).equals(gitBytes(TARGET_COMMIT, destinationRef)),
        ).length,
        uniqueContentDigestCount: new Set(targetBytes.map(([, bytes]) => sha(bytes))).size,
        runtimeCacheClaimed: false,
      },
    };
  }
  const receipt = {
    kind: 'artifact-package-migration-measurement-receipt/v1',
    status: 'derived_report_only',
    authorityEffect: 'none',
    subject: {
      baseCommit: BASE_COMMIT,
      baseTree: BASE_TREE,
      targetCommit: TARGET_COMMIT,
      targetTree: TARGET_TREE,
    },
    candidateStorage: {
      candidateRef: CANDIDATE_REF,
      contentDigest: sha(candidateContent),
      bytes: Buffer.byteLength(candidateContent),
      recursivePropertyCount: countJsonProperties(candidate),
      generatedOutputCount: 3,
      budget: {
        maximumBytes: candidate.storageBudget.maximumBytes,
        maximumRecursivePropertyCount: candidate.storageBudget.maximumRecursivePropertyCount,
        baselineBytes: candidate.storageBudget.baselineBytes,
        baselineRecursivePropertyCount: candidate.storageBudget.baselineRecursivePropertyCount,
      },
    },
    relocationSlices,
    unavailableMeasurements: candidate.measurements.flatMap(row =>
      row.unavailableMetrics.map(metric => ({ sliceId: row.sliceId, ...metric })),
    ),
    integrity: {
      algorithm: INTEGRITY_ALGORITHM,
      canonicalization: INTEGRITY_CANONICALIZATION,
      digest: 'sha256:pending',
    },
  };
  const copy = JSON.parse(JSON.stringify(receipt));
  delete copy.integrity.digest;
  receipt.integrity.digest = sha(copy);
  return receipt;
}

function buildFixtureCorpus() {
  return {
    kind: 'artifact-package-migration-fixture-corpus/v1',
    status: 'report_only',
    authorityEffect: 'none',
    cases: [
      { caseId: 'valid-current-candidate', mutation: 'none', expectedCodes: [] },
      {
        caseId: 'reject-forged-objective-revision',
        mutation: 'forge-objective-revision',
        expectedCodes: ['APM-OBJECTIVE-001'],
      },
      {
        caseId: 'reject-forged-content-revision',
        mutation: 'forge-content-revision',
        expectedCodes: ['APM-REVISION-001'],
      },
      {
        caseId: 'reject-forged-adoption',
        mutation: 'forge-adoption',
        expectedCodes: ['APM-ADOPTION-001'],
      },
      {
        caseId: 'reject-forged-family',
        mutation: 'forge-family-selection',
        expectedCodes: ['APM-REUSE-PARTITION-001'],
      },
      {
        caseId: 'reject-forged-family-rationale',
        mutation: 'forge-family-rationale',
        expectedCodes: ['APM-REUSE-RATIONALE-001'],
      },
      {
        caseId: 'reject-forged-composition',
        mutation: 'forge-composition',
        expectedCodes: ['APM-COMPOSITION-001'],
      },
      {
        caseId: 'reject-forged-measurement',
        mutation: 'forge-measurement',
        expectedCodes: ['APM-MEASUREMENT-001'],
      },
      {
        caseId: 'reject-forged-requirement',
        mutation: 'forge-requirement',
        expectedCodes: ['APM-REQUIREMENT-001'],
      },
      {
        caseId: 'reject-authority',
        mutation: 'claim-authority',
        expectedCodes: ['APM-ENVELOPE-001'],
      },
      {
        caseId: 'reject-lifecycle-collapse',
        mutation: 'claim-activation-from-selection',
        expectedCodes: ['APM-LIFECYCLE-001'],
      },
      {
        caseId: 'reject-dual-write',
        mutation: 'set-dual-write',
        expectedCodes: ['APM-DUAL-WRITE-001'],
      },
      {
        caseId: 'reject-content-parity-drift',
        mutation: 'change-source-digest',
        expectedCodes: ['APM-PARITY-001'],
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
        caseId: 'reject-root-recreation-state',
        mutation: 'recreate-retired-root',
        expectedCodes: ['APM-ROOT-ABSENCE-001'],
      },
      {
        caseId: 'reject-storage-budget-forgery',
        mutation: 'raise-storage-budget',
        expectedCodes: ['APM-STORAGE-BUDGET-001'],
      },
      {
        caseId: 'reject-receipt-unavailable-observed-saving',
        mutation: 'forge-receipt-unavailable-observed-saving',
        expectedCodes: ['APM-MEASUREMENT-001'],
      },
      {
        caseId: 'reject-receipt-extra-observed-valued-row',
        mutation: 'append-receipt-unavailable-observed-value',
        expectedCodes: ['APM-MEASUREMENT-001'],
      },
      {
        caseId: 'reject-receipt-omitted-unavailable-row',
        mutation: 'omit-receipt-unavailable-row',
        expectedCodes: ['APM-MEASUREMENT-001'],
      },
      {
        caseId: 'reject-receipt-duplicate-unavailable-row',
        mutation: 'duplicate-receipt-unavailable-row',
        expectedCodes: ['APM-MEASUREMENT-001'],
      },
      {
        caseId: 'reject-receipt-reordered-unavailable-rows',
        mutation: 'reorder-receipt-unavailable-rows',
        expectedCodes: ['APM-MEASUREMENT-001'],
      },
      {
        caseId: 'reject-receipt-changed-unavailable-slice',
        mutation: 'change-receipt-unavailable-slice',
        expectedCodes: ['APM-MEASUREMENT-001'],
      },
      {
        caseId: 'reject-receipt-changed-unavailable-metric',
        mutation: 'change-receipt-unavailable-metric',
        expectedCodes: ['APM-MEASUREMENT-001'],
      },
      {
        caseId: 'reject-receipt-changed-unavailable-limitation',
        mutation: 'change-receipt-unavailable-limitation',
        expectedCodes: ['APM-MEASUREMENT-001'],
      },
      {
        caseId: 'reject-receipt-storage-budget-forgery',
        mutation: 'forge-receipt-storage-budget',
        expectedCodes: ['APM-MEASUREMENT-001'],
      },
      {
        caseId: 'reject-fully-resealed-candidate-integrity-algorithm',
        mutation: 'change-candidate-integrity-algorithm',
        expectedCodes: ['APM-INTEGRITY-001'],
      },
      {
        caseId: 'reject-fully-resealed-candidate-integrity-canonicalization',
        mutation: 'change-candidate-integrity-canonicalization',
        expectedCodes: ['APM-INTEGRITY-001'],
      },
      {
        caseId: 'reject-fully-resealed-receipt-integrity-algorithm',
        mutation: 'change-receipt-integrity-algorithm',
        expectedCodes: ['APM-MEASUREMENT-001'],
      },
      {
        caseId: 'reject-fully-resealed-receipt-integrity-canonicalization',
        mutation: 'change-receipt-integrity-canonicalization',
        expectedCodes: ['APM-MEASUREMENT-001'],
      },
    ],
  };
}

module.exports = {
  BASE_COMMIT,
  BASE_TREE,
  CANDIDATE_REF,
  COMPOSITION_SPECS,
  CONSUMER_SIGNALS,
  FIXTURE_REF,
  INTEGRITY_ALGORITHM,
  INTEGRITY_CANONICALIZATION,
  MODES,
  OLD_ROOTS,
  PACKAGE_ROOT,
  PATTERNS,
  RECEIPT_REF,
  RELOCATIONS,
  REPORT_REF,
  REPO_ROOT,
  SELECTED_REUSABLE,
  TARGET_COMMIT,
  TARGET_TREE,
  buildCandidate,
  buildFixtureCorpus,
  buildMeasurementReceipt,
  canonical,
  countJsonProperties,
  exceptionClass,
  sha,
};
