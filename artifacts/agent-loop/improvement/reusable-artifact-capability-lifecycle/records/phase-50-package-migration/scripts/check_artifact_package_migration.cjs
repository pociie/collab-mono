#!/usr/bin/env node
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
const CANDIDATE_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/examples/artifact-package-migration.phase-50.candidate.json';
const RECEIPT_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/examples/artifact-package-migration.phase-50.measurement-receipt.json';
const SCHEMA_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/schemas/artifact-package-migration.schema.json';
const RECEIPT_SCHEMA_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/schemas/artifact-package-migration-measurement-receipt.schema.json';
const PHASE_REF =
  'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/50-artifact-package-migration-and-compatibility.md';
const PREDECESSOR_REF =
  'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/40-knowledge-context-and-prompt-contract-binding.md';
const REPORT_REF =
  'docs/report/loop-architecture-artifact-migration/phase-50-migration-candidate.md';
const FIXTURE_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/fixtures/artifact-package-migration.phase-50-corpus.json';
const INTEGRITY_ALGORITHM = 'sha256';
const INTEGRITY_CANONICALIZATION = 'sorted-json-without-integrity-digest/v1';
const PHASE_REVISION = 4;
const ATTEMPT_FINGERPRINT =
  'sha256:5c1055f849db31a46bc303d7be0036502af83350563701d953d44b2a1989db15';
const REPLAN_DECISION_ID = 'hitl:phase-50-r3-knowledge-projection-reconciliation';
const REPLAN_APPROVER = '@judangs:bootstrap-domain-steward';
const MODES = [
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
  'session_control',
];
const ADOPTION_DIMENSIONS = [
  'executionPolicy',
  'knowledgeProjection',
  'executionContext',
  'promptContract',
  'instructionAdmission',
];
const OLD_ROOTS = ['artifacts/loop-architecture/evidence', 'artifacts/review'];
const RELOCATIONS = [
  [
    'artifacts/loop-architecture/evidence/documentation-progressive-disclosure/architecture-review.md',
    'docs/report/documentation-progressive-disclosure/architecture-review.md',
  ],
  [
    'artifacts/loop-architecture/evidence/documentation-progressive-disclosure/improvement-plan.md',
    'docs/report/documentation-progressive-disclosure/improvement-plan.md',
  ],
  [
    'artifacts/review/project-knowledge-operation/non-runtime-candidate-v1.metadata.json',
    'docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v1.metadata.json',
  ],
  [
    'artifacts/review/project-knowledge-operation/non-runtime-candidate-v1.sha256',
    'docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v1.sha256',
  ],
  [
    'artifacts/review/project-knowledge-operation/non-runtime-candidate-v2.metadata.json',
    'docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v2.metadata.json',
  ],
  [
    'artifacts/review/project-knowledge-operation/non-runtime-candidate-v2.sha256',
    'docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v2.sha256',
  ],
  [
    'artifacts/review/project-knowledge-operation/non-runtime-candidate-v3.metadata.json',
    'docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v3.metadata.json',
  ],
  [
    'artifacts/review/project-knowledge-operation/non-runtime-candidate-v3.sha256',
    'docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v3.sha256',
  ],
];
const SELECTED_REUSABLE = {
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
};
const COMPOSITIONS = {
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
      'artifacts/agents/engineering/skill/code-review-and-quality/SKILL.md',
      'artifacts/agents/engineering/skill/source-driven-development/SKILL.md',
    ],
    knowledge: [
      'artifacts/knowledge/operations/agent-workflow-pattern-selection-and-evaluation.md',
    ],
    tools: ['artifacts/knowledge/tools/git-capability-profile.md'],
    patterns: ['pipeline', 'generator_validator'],
  },
  loop: {
    loops: [
      'artifacts/agent-loop/operation/engineering-optimization/loop.yaml',
      'artifacts/agent-loop/operation/workflow-pattern-execution/loop.yaml',
    ],
    agents: [
      'artifacts/agents/engineering/agents/bounded-source-implementer.yaml',
      'artifacts/agents/engineering/agents/quality-reviewer.yaml',
    ],
    skills: [
      'artifacts/agents/engineering/skill/code-review-and-quality/SKILL.md',
      'artifacts/agents/engineering/skill/source-driven-development/SKILL.md',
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
      'artifacts/knowledge/tools/git-capability-profile.md',
      'artifacts/knowledge/tools/orca-cli-capability-profile.md',
    ],
    patterns: ['pipeline', 'generator_validator'],
  },
  session_control: {
    loops: [
      'artifacts/agent-loop/operation/execution-supervision/loop.yaml',
      'artifacts/agent-loop/operation/workflow-pattern-execution/loop.yaml',
    ],
    agents: [
      'artifacts/agents/agent-operation/agents/execution-bottleneck-inspector.yaml',
      'artifacts/agents/agent-operation/agents/work-orchestration-coordinator.yaml',
    ],
    skills: ['artifacts/agents/agent-operation/skill/orca-orchestration-execution/SKILL.md'],
    knowledge: [
      'artifacts/knowledge/operations/agent-workflow-pattern-selection-and-evaluation.md',
    ],
    tools: ['artifacts/knowledge/tools/orca-cli-capability-profile.md'],
    patterns: ['pipeline'],
  },
};
const CONSUMER_SIGNALS = [
  'knowledge-context-contract',
  'knowledge-projection',
  'execution-context',
  'prompt-engineering-contract',
  'instruction-execution-admission-contract',
  'agent-review-architecture',
  'project-knowledge-operation',
];
const EXPECTED_UNAVAILABLE = [
  'adapterCost',
  'checkOperations',
  'coldWarmWallCpuRss',
  'compatibilityBranches',
  'generatedOutputCount',
  'hashOperations',
  'legacyCost',
  'lookupHops',
  'operatorMaintenance',
  'parseOperations',
  'rollbackCost',
];
const EXPECTED_OBSERVED = [
  'bytes',
  'contentDigestDeduplication',
  'exactReferenceReaderCount',
  'files',
  'legacyRootPresence',
  'payloadBytes',
  'recursiveObjectProperties',
];
const gitByteCache = new Map();
const gitPathCache = new Map();
const normalizedRevisionCache = new Map();
const consumerRefCache = new Map();
const referenceMatchCache = new Map();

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

function git(root, args, options = {}) {
  return execFileSync('git', args, {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  });
}

function gitBytes(root, commit, ref) {
  const key = `${root}\0${commit}\0${ref}`;
  if (!gitByteCache.has(key)) gitByteCache.set(key, git(root, ['show', `${commit}:${ref}`]));
  return gitByteCache.get(key);
}

function gitText(root, commit, ref) {
  return gitBytes(root, commit, ref).toString('utf8');
}

function gitPaths(root, commit, relativeRoot) {
  const key = `${root}\0${commit}\0${relativeRoot}`;
  if (!gitPathCache.has(key)) {
    gitPathCache.set(
      key,
      git(root, ['ls-tree', '-r', '-z', '--name-only', commit, '--', relativeRoot])
        .toString('utf8')
        .split('\0')
        .filter(Boolean)
        .sort(),
    );
  }
  return gitPathCache.get(key);
}

function finding(id, pathRef, reason) {
  return { id, path: pathRef || null, reason };
}

function integrityDigest(value) {
  const copy = JSON.parse(JSON.stringify(value));
  delete copy.integrity.digest;
  return sha(copy);
}

function countJsonProperties(value) {
  if (Array.isArray(value)) return value.reduce((sum, item) => sum + countJsonProperties(item), 0);
  if (!value || typeof value !== 'object') return 0;
  return (
    Object.keys(value).length +
    Object.values(value).reduce((sum, item) => sum + countJsonProperties(item), 0)
  );
}

function scalar(text, key) {
  const match = text.match(new RegExp(`^\\s*${key}:\\s*['"]?([^'"\\n]+?)['"]?\\s*$`, 'm'));
  return match ? match[1].trim() : null;
}

function normalizedRevision(root, ref) {
  const key = `${root}\0${ref}`;
  if (normalizedRevisionCache.has(key)) return normalizedRevisionCache.get(key);
  const bytes = gitBytes(root, TARGET_COMMIT, ref);
  const body = {
    ref,
    blobSha1: git(root, ['rev-parse', `${TARGET_COMMIT}:${ref}`], { encoding: 'utf8' }).trim(),
    contentDigest: sha(bytes),
    bytes: bytes.length,
  };
  const value = { id: `revision:${sha(body).slice(7, 23)}`, body };
  normalizedRevisionCache.set(key, value);
  return value;
}

function revisionMaps(candidate) {
  const content = candidate.normalizedProjections?.contentRevisions || {};
  return {
    byId: content,
    byRef: new Map(Object.entries(content).map(([id, value]) => [value.ref, id])),
  };
}

function resolveRef(candidate, revisionId) {
  return candidate.normalizedProjections?.contentRevisions?.[revisionId]?.ref || null;
}

function expectedDimension(candidate, status, reasonCode, refs, subjectRevision) {
  const maps = revisionMaps(candidate);
  return {
    status,
    reasonCode,
    evidence: {
      subjectRevision,
      revisionIds: refs.map(ref => maps.byRef.get(ref)).sort(),
    },
  };
}

function expectedLoopAdoption(candidate, text) {
  const matchRefs = pattern => [...new Set([...text.matchAll(pattern)].map(match => match[0]))];
  const contexts = matchRefs(
    /artifacts\/loop-architecture\/package\/knowledge-context-[A-Za-z0-9/_-]+(?:\.md)?/g,
  );
  const prompts = matchRefs(
    /artifacts\/loop-architecture\/package\/prompt-engineering-contract\/[A-Za-z0-9/_.-]+/g,
  );
  const admissions = matchRefs(
    /artifacts\/loop-architecture\/package\/instruction-execution-admission-contract\/[A-Za-z0-9/_.-]+/g,
  );
  return {
    executionPolicy: text.includes('\nexecutionPolicy:')
      ? expectedDimension(
          candidate,
          'bound',
          'loop-declares-report-only-execution-policy',
          [],
          true,
        )
      : expectedDimension(
          candidate,
          'inherited',
          'common-ai-execution-envelope-remains-owner',
          ['artifacts/loop-architecture/core/ai-execution-governance.md'],
          false,
        ),
    knowledgeProjection:
      contexts.length || text.includes('knowledgeProjection')
        ? expectedDimension(
            candidate,
            'bound',
            'loop-declares-knowledge-projection-reference',
            contexts,
            !contexts.length,
          )
        : expectedDimension(
            candidate,
            'inherited',
            'consumer-specific-projection-resolves-at-composition',
            ['artifacts/loop-architecture/package/knowledge-context-contract/README.md'],
            false,
          ),
    executionContext: contexts.length
      ? expectedDimension(
          candidate,
          'bound',
          'loop-declares-context-contract-reference',
          contexts,
          false,
        )
      : expectedDimension(
          candidate,
          'inherited',
          'execution-context-is-runtime-consumer-specific',
          ['artifacts/loop-architecture/package/knowledge-context-contract/README.md'],
          false,
        ),
    promptContract:
      prompts.length || text.includes('promptEngineeringContract')
        ? expectedDimension(
            candidate,
            'bound',
            'loop-declares-prompt-contract-reference',
            prompts,
            !prompts.length,
          )
        : expectedDimension(
            candidate,
            'inherited',
            'material-model-stage-binds-contract-during-composition',
            ['artifacts/loop-architecture/package/prompt-engineering-contract/README.md'],
            false,
          ),
    instructionAdmission: admissions.length
      ? expectedDimension(
          candidate,
          'bound',
          'loop-declares-instruction-admission-reference',
          admissions,
          false,
        )
      : expectedDimension(
          candidate,
          'inherited',
          'runtime-execution-owner-applies-admission',
          [
            'artifacts/loop-architecture/package/instruction-execution-admission-contract/README.md',
          ],
          false,
        ),
  };
}

function expectedAgentAdoption(candidate, text) {
  const knowledge = /\n\s*knowledge_use:/.test(text);
  const prompt = /\n\s*instruction_contract:/.test(text);
  return {
    executionPolicy: expectedDimension(
      candidate,
      'not_applicable',
      'profile-does-not-select-or-activate-execution',
      [],
      false,
    ),
    knowledgeProjection: knowledge
      ? expectedDimension(candidate, 'bound', 'profile-declares-knowledge-use-contract', [], true)
      : expectedDimension(
          candidate,
          'inherited',
          'consuming-loop-owns-projection-selection',
          ['artifacts/loop-architecture/package/knowledge-context-contract/README.md'],
          false,
        ),
    executionContext: knowledge
      ? expectedDimension(
          candidate,
          'bound',
          'profile-declares-consumer-context-boundary',
          [],
          true,
        )
      : expectedDimension(
          candidate,
          'inherited',
          'consuming-loop-owns-execution-context',
          ['artifacts/loop-architecture/package/knowledge-context-contract/README.md'],
          false,
        ),
    promptContract: prompt
      ? expectedDimension(
          candidate,
          'bound',
          'profile-declares-reference-only-instruction-contract',
          [],
          true,
        )
      : expectedDimension(
          candidate,
          'inherited',
          'material-model-consumer-binds-prompt-contract',
          ['artifacts/loop-architecture/package/prompt-engineering-contract/README.md'],
          false,
        ),
    instructionAdmission: expectedDimension(
      candidate,
      'not_applicable',
      'profile-cannot-admit-runtime-instruction',
      [],
      false,
    ),
  };
}

function expectedConsumerAdoption(candidate, ref) {
  const machine = ref.endsWith('.json') && !ref.includes('/schemas/');
  return {
    executionPolicy: expectedDimension(
      candidate,
      'not_applicable',
      'bounded-consumer-does-not-select-execution',
      [],
      false,
    ),
    knowledgeProjection: expectedDimension(
      candidate,
      machine ? 'bound' : 'inherited',
      machine
        ? 'machine-consumer-binds-exact-contract-reference'
        : 'consumer-resolves-through-owning-contract',
      [],
      true,
    ),
    executionContext: expectedDimension(
      candidate,
      'inherited',
      'runtime-consumer-supplies-execution-context',
      [],
      true,
    ),
    promptContract: expectedDimension(
      candidate,
      'not_applicable',
      'bounded-consumer-inventory-does-not-execute-model-prompt',
      [],
      false,
    ),
    instructionAdmission: expectedDimension(
      candidate,
      'not_applicable',
      'bounded-consumer-inventory-does-not-admit-instruction',
      [],
      false,
    ),
  };
}

function expectedConsumerRefs(root) {
  if (consumerRefCache.has(root)) return consumerRefCache.get(root);
  const roots = [
    'artifacts/agent-loop',
    'artifacts/agents',
    'artifacts/knowledge',
    'artifacts/loop-architecture',
    'docs/reference',
    'docs/report',
    'governance',
  ];
  const excluded = [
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
  const refs = [...new Set(roots.flatMap(ref => gitPaths(root, TARGET_COMMIT, ref)))]
    .filter(ref => !excluded.some(prefix => ref.startsWith(prefix)))
    .filter(ref => extensions.has(path.extname(ref)))
    .filter(ref => {
      const text = gitText(root, TARGET_COMMIT, ref).toLowerCase();
      return CONSUMER_SIGNALS.some(signal => text.includes(signal));
    })
    .sort();
  consumerRefCache.set(root, refs);
  return refs;
}

function validateTopLevelSchema(root, candidate) {
  const schema = JSON.parse(fs.readFileSync(path.join(root, SCHEMA_REF), 'utf8'));
  const findings = [];
  const allowed = new Set(Object.keys(schema.properties));
  for (const key of schema.required) {
    if (!(key in candidate))
      findings.push(finding('APM-SCHEMA-001', key, 'required property is missing'));
  }
  for (const key of Object.keys(candidate)) {
    if (!allowed.has(key))
      findings.push(finding('APM-SCHEMA-002', key, 'unknown top-level property'));
  }
  if (candidate.kind !== schema.properties.kind.const)
    findings.push(finding('APM-SCHEMA-003', 'kind', 'candidate kind is invalid'));
  return findings;
}

function validateObjective(root, candidate) {
  const findings = [];
  const binding = candidate.objectiveBinding || {};
  const exact = {
    baseCommit: BASE_COMMIT,
    baseTree: BASE_TREE,
    targetCommit: TARGET_COMMIT,
    targetTree: TARGET_TREE,
    phaseRef: PHASE_REF,
    phaseRevision: PHASE_REVISION,
    phaseDigest: sha(fs.readFileSync(path.join(root, PHASE_REF))),
    predecessorRef: PREDECESSOR_REF,
    predecessorRevision: 2,
    predecessorDigest: sha(gitBytes(root, TARGET_COMMIT, PREDECESSOR_REF)),
    correctionFingerprint: ATTEMPT_FINGERPRINT,
    replanDecisionId: REPLAN_DECISION_ID,
    replanApprovedBy: REPLAN_APPROVER,
  };
  const observedBaseTree = git(root, ['rev-parse', `${BASE_COMMIT}^{tree}`], {
    encoding: 'utf8',
  }).trim();
  const observedTargetTree = git(root, ['rev-parse', `${TARGET_COMMIT}^{tree}`], {
    encoding: 'utf8',
  }).trim();
  if (
    canonical(binding) !== canonical(exact) ||
    observedBaseTree !== BASE_TREE ||
    observedTargetTree !== TARGET_TREE
  )
    findings.push(
      finding(
        'APM-OBJECTIVE-001',
        'objectiveBinding',
        'base/target Git object binding is not exact',
      ),
    );
  return findings;
}

function validateRevisions(root, candidate) {
  const findings = [];
  const revisions = candidate.normalizedProjections?.contentRevisions || {};
  if (candidate.normalizedProjections?.targetCommit !== TARGET_COMMIT)
    findings.push(
      finding('APM-REVISION-001', 'normalizedProjections', 'target revision is not exact'),
    );
  for (const [id, body] of Object.entries(revisions)) {
    try {
      const expected = normalizedRevision(root, body.ref);
      if (id !== expected.id || canonical(body) !== canonical(expected.body))
        findings.push(
          finding(
            'APM-REVISION-001',
            body.ref,
            'normalized content revision differs from target Git blob',
          ),
        );
    } catch {
      findings.push(
        finding(
          'APM-REVISION-001',
          body.ref,
          'normalized content revision does not resolve in target Git tree',
        ),
      );
    }
  }
  for (const [id, projection] of Object.entries(
    candidate.normalizedProjections?.adoptionProjections || {},
  )) {
    if (id !== `adoption:${sha(projection).slice(7, 23)}`)
      findings.push(
        finding('APM-ADOPTION-001', id, 'normalized adoption projection id is invalid'),
      );
  }
  for (const [id, projection] of Object.entries(
    candidate.normalizedProjections?.compatibilityProjections || {},
  )) {
    if (id !== `compatibility:${sha(projection).slice(7, 23)}`)
      findings.push(
        finding('APM-REVISION-001', id, 'normalized compatibility projection id is invalid'),
      );
  }
  return findings;
}

function validateInventoriesAndAdoption(root, candidate) {
  const findings = [];
  const inventories = candidate.inventories || {};
  const revisions = candidate.normalizedProjections?.contentRevisions || {};
  const adoptions = candidate.normalizedProjections?.adoptionProjections || {};
  const sets = {
    loopPackages: gitPaths(root, TARGET_COMMIT, 'artifacts/agent-loop').filter(ref =>
      ref.endsWith('/loop.yaml'),
    ),
    agentProfiles: gitPaths(root, TARGET_COMMIT, 'artifacts/agents').filter(
      ref => ref.endsWith('.yaml') && /^profile:/m.test(gitText(root, TARGET_COMMIT, ref)),
    ),
    knowledgeReviewConsumers: expectedConsumerRefs(root),
  };
  for (const [key, expectedRefs] of Object.entries(sets)) {
    const rows = inventories[key] || [];
    const actualRefs = rows.map(row => revisions[row.revisionId]?.ref).sort();
    if (
      inventories.counts?.[key] !== expectedRefs.length ||
      rows.length !== expectedRefs.length ||
      canonical(actualRefs) !== canonical(expectedRefs)
    )
      findings.push(
        finding(
          'APM-INVENTORY-001',
          key,
          'inventory does not equal the independently scanned target Git set',
        ),
      );
  }
  const groups = [
    ['loopPackages', expectedLoopAdoption],
    ['agentProfiles', expectedAgentAdoption],
    ['knowledgeReviewConsumers', (value, _text, ref) => expectedConsumerAdoption(value, ref)],
  ];
  for (const [key, expectedFn] of groups) {
    for (const row of inventories[key] || []) {
      const ref = revisions[row.revisionId]?.ref;
      const projection = adoptions[row.adoptionProjectionId];
      if (!ref || !projection) {
        findings.push(
          finding(
            'APM-ADOPTION-001',
            ref || key,
            'inventory row lacks resolvable revision/adoption projection',
          ),
        );
        continue;
      }
      const text = gitText(root, TARGET_COMMIT, ref);
      const expected = expectedFn(candidate, text, ref);
      if (
        canonical(Object.keys(projection).sort()) !== canonical([...ADOPTION_DIMENSIONS].sort()) ||
        canonical(projection) !== canonical(expected)
      )
        findings.push(
          finding(
            'APM-ADOPTION-001',
            ref,
            'all five adoption dimensions must equal exact revision-derived dispositions',
          ),
        );
    }
  }
  return findings;
}

function reusableSets(root, candidate) {
  return {
    loops: (candidate.inventories?.loopPackages || []).map(row => row.revisionId).sort(),
    agents: (candidate.inventories?.agentProfiles || []).map(row => row.revisionId).sort(),
    skills: gitPaths(root, TARGET_COMMIT, 'artifacts/agents')
      .filter(ref => ref.endsWith('/SKILL.md'))
      .map(ref => revisionMaps(candidate).byRef.get(ref))
      .sort(),
    knowledge: gitPaths(root, TARGET_COMMIT, 'artifacts/knowledge')
      .filter(
        ref =>
          ref.endsWith('.md') &&
          !ref.includes('/templates/') &&
          !ref.endsWith('/README.md') &&
          !ref.endsWith('/index.md'),
      )
      .map(ref => revisionMaps(candidate).byRef.get(ref))
      .sort(),
    tools: gitPaths(root, TARGET_COMMIT, 'artifacts/knowledge/tools')
      .filter(ref => ref.endsWith('-capability-profile.md'))
      .map(ref => revisionMaps(candidate).byRef.get(ref))
      .sort(),
  };
}

function validateReuse(root, candidate) {
  const findings = [];
  const expectedFamilies = reusableSets(root, candidate);
  const families = candidate.reusableResolution?.families || {};
  for (const [family, expectedIds] of Object.entries(expectedFamilies)) {
    const state = families[family] || {};
    const selected = state.selected || [];
    const excluded = state.excluded || [];
    const actualPartition = [
      ...selected.map(row => row.revisionId),
      ...excluded.map(row => row.revisionId),
    ].sort();
    const expectedSelectedRefs = [...SELECTED_REUSABLE[family]].sort();
    const actualSelectedRefs = selected.map(row => resolveRef(candidate, row.revisionId)).sort();
    if (
      canonical(state.evaluatedRevisionIds || []) !== canonical(expectedIds) ||
      canonical(actualPartition) !== canonical(expectedIds) ||
      new Set(actualPartition).size !== expectedIds.length ||
      canonical(actualSelectedRefs) !== canonical(expectedSelectedRefs)
    )
      findings.push(
        finding(
          'APM-REUSE-PARTITION-001',
          family,
          'selected and excluded exact revisions must partition the independently scanned family',
        ),
      );
    if (
      selected.some(
        row =>
          row.rationaleCode !==
          'required-by-bounded-phase-50-generator-validation-and-migration-slice',
      )
    )
      findings.push(
        finding(
          'APM-REUSE-RATIONALE-001',
          family,
          'selected revisions lack the exact bounded rationale',
        ),
      );
    if (excluded.some(row => row.reasonCode !== 'not-required-for-bounded-phase-50-candidate'))
      findings.push(
        finding(
          'APM-REUSE-PARTITION-001',
          family,
          'excluded revisions lack the exact bounded reason',
        ),
      );
  }
  if (
    candidate.reusableResolution?.dynamicComposition?.selected !== false ||
    candidate.reusableResolution?.promotion?.status !== 'not_applicable'
  )
    findings.push(
      finding(
        'APM-PROMOTION-001',
        null,
        'covered report-only composition cannot select or promote a dynamic artifact',
      ),
    );
  return findings;
}

function validateCompositions(candidate) {
  const findings = [];
  const compositions = candidate.representativeCompositions || [];
  const modes = [...new Set(compositions.map(row => row.mode))].sort();
  if (canonical(modes) !== canonical([...MODES].sort()) || compositions.length !== MODES.length)
    findings.push(
      finding('APM-MODE-COVERAGE-001', null, 'compositions must cover all six modes exactly'),
    );
  for (const row of compositions) {
    const spec = COMPOSITIONS[row.mode];
    if (!spec) continue;
    const actual = Object.fromEntries(
      ['loops', 'agents', 'skills', 'knowledge', 'tools'].map(family => [
        family,
        (row.selectedRevisionIds?.[family] || []).map(id => resolveRef(candidate, id)).sort(),
      ]),
    );
    const expected = Object.fromEntries(
      ['loops', 'agents', 'skills', 'knowledge', 'tools'].map(family => [
        family,
        [...spec[family]].sort(),
      ]),
    );
    if (
      row.compositionId !== `phase-50-representative:${row.mode}` ||
      canonical(actual) !== canonical(expected) ||
      canonical(row.patternStack) !== canonical(spec.patterns) ||
      row.selectionRationaleCode !== 'representative-compatible-report-shape-for-exact-mode'
    )
      findings.push(
        finding(
          'APM-COMPOSITION-001',
          row.mode,
          'composition does not equal exact revision-bound representative selection',
        ),
      );
    if (
      row.authorityEffect !== 'none' ||
      row.lifecycle?.selection !== 'selected_for_report_only_evaluation' ||
      !String(row.lifecycle?.activation).startsWith('unavailable_') ||
      !String(row.lifecycle?.completion).startsWith('unavailable_') ||
      !String(row.lifecycle?.acceptance).startsWith('unavailable_') ||
      !String(row.lifecycle?.convergence).startsWith('unavailable_')
    )
      findings.push(
        finding(
          'APM-LIFECYCLE-001',
          row.mode,
          'selection must remain separate from activation completion acceptance and convergence',
        ),
      );
  }
  return findings;
}

function allowedLegacyException(ref) {
  if (ref.startsWith('docs/plan/')) return 'historical_plan';
  if (ref.startsWith('docs/report/project-knowledge-operation/review-evidence/'))
    return 'immutable_relocated_subject';
  if (
    ref ===
    'artifacts/loop-architecture/package/engineering-optimization-contract/vocabularies/deprecated-artifact-root-baseline.json'
  )
    return 'historical_state_guard';
  if (
    [
      'artifacts/loop-architecture/package/artifact-package-migration-contract/examples/artifact-package-migration.phase-50.candidate.json',
      'artifacts/loop-architecture/package/artifact-package-migration-contract/examples/artifact-package-migration.phase-50.measurement-receipt.json',
      'artifacts/loop-architecture/package/artifact-package-migration-contract/schemas/artifact-package-migration.schema.json',
      'artifacts/loop-architecture/package/artifact-package-migration-contract/fixtures/artifact-package-migration.phase-50-corpus.json',
      'artifacts/loop-architecture/package/artifact-package-migration-contract/README.md',
      'artifacts/loop-architecture/package/artifact-package-migration-contract/scripts/artifact_package_migration_model.cjs',
      'artifacts/loop-architecture/package/artifact-package-migration-contract/scripts/check_artifact_package_migration.cjs',
      'artifacts/loop-architecture/package/artifact-package-migration-contract/scripts/test_check_artifact_package_migration.cjs',
    ].includes(ref)
  )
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

function repositoryTextFiles(root) {
  const result = [];
  const visit = current => {
    if (!fs.existsSync(current)) return;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const child = path.join(current, entry.name);
      if (entry.isDirectory()) visit(child);
      else if (entry.isFile()) result.push(path.relative(root, child).split(path.sep).join('/'));
    }
  };
  for (const relative of ['artifacts', 'config', 'docs', 'governance'])
    visit(path.join(root, relative));
  return result.sort();
}

function validHistoricalStateGuard(root, ref) {
  try {
    const baseline = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
    if (
      baseline.kind !== 'deprecated-artifact-root-baseline/v2' ||
      baseline.status !== 'report_only' ||
      baseline.authorityEffect !== 'none'
    )
      return false;
    for (const rootRow of baseline.roots || []) {
      if (rootRow.writePolicy !== 'retired_absent_no_recreation') return false;
      for (const entry of rootRow.entries || []) {
        for (const outbound of entry.outboundRefs || []) {
          if (outbound.ref.startsWith(`${rootRow.rootRef}/`) && outbound.state === 'present')
            return false;
          if (
            outbound.state === 'relocated' &&
            (fs.existsSync(path.join(root, outbound.ref)) ||
              !outbound.canonicalRef ||
              !fs.existsSync(path.join(root, outbound.canonicalRef)))
          )
            return false;
        }
      }
    }
    return true;
  } catch {
    return false;
  }
}

function exactReferenceMatches(root, commit, refs) {
  const result = {};
  for (const ref of refs) {
    const key = `${root}\0${commit}\0${ref}`;
    if (!referenceMatchCache.has(key)) {
      let output = Buffer.alloc(0);
      try {
        output = git(root, [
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
      referenceMatchCache.set(
        key,
        [
          ...new Set(
            output
              .toString('utf8')
              .split('\0')
              .filter(Boolean)
              .map(item => item.slice(item.indexOf(':') + 1)),
          ),
        ].sort(),
      );
    }
    result[ref] = referenceMatchCache.get(key);
  }
  return result;
}

function expectedReceiptSlices(root) {
  const baseMatches = exactReferenceMatches(
    root,
    BASE_COMMIT,
    RELOCATIONS.map(row => row[0]),
  );
  const targetMatches = exactReferenceMatches(
    root,
    TARGET_COMMIT,
    RELOCATIONS.map(row => row[0]),
  );
  const destinationMatches = exactReferenceMatches(
    root,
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
  return Object.fromEntries(
    Object.entries(groups).map(([sliceId, rows]) => {
      const before = rows.map(([ref]) => [ref, gitBytes(root, BASE_COMMIT, ref)]);
      const after = rows.map(([, ref]) => [ref, gitBytes(root, TARGET_COMMIT, ref)]);
      const baseReaders = [
        ...new Set(
          rows.flatMap(([ref]) => baseMatches[ref].filter(candidateRef => candidateRef !== ref)),
        ),
      ].sort();
      const canonicalReaders = [
        ...new Set(
          rows.flatMap(([, ref]) =>
            destinationMatches[ref].filter(candidateRef => candidateRef !== ref),
          ),
        ),
      ].sort();
      const legacyMatches = [...new Set(rows.flatMap(([ref]) => targetMatches[ref]))].sort();
      const exceptions = legacyMatches.map(ref => ({
        ref,
        classification: allowedLegacyException(ref),
        targetBlobSha1: git(root, ['rev-parse', `${TARGET_COMMIT}:${ref}`], {
          encoding: 'utf8',
        }).trim(),
        targetContentDigest: sha(gitBytes(root, TARGET_COMMIT, ref)),
      }));
      const properties = values =>
        values.reduce(
          (sum, [ref, bytes]) =>
            sum + (ref.endsWith('.json') ? countJsonProperties(JSON.parse(bytes)) : 0),
          0,
        );
      return [
        sliceId,
        {
          derivation: {
            baseCommit: BASE_COMMIT,
            targetCommit: TARGET_COMMIT,
            scanRoots: ['artifacts', 'config', 'docs', 'governance'],
            exactPathNeedles: rows.map(row => row[0]),
            readerDefinition:
              'unique tracked files containing an exact path, excluding the referenced source/destination file itself',
          },
          before: {
            files: before.length,
            bytes: before.reduce((sum, [, bytes]) => sum + bytes.length, 0),
            recursiveObjectProperties: properties(before),
            payloadBytes: before.reduce((sum, [, bytes]) => sum + bytes.length, 0),
            exactReferenceReaderCount: baseReaders.length,
            exactReferenceReaderRefs: baseReaders,
            legacyRootPresence: rows.every(([ref]) =>
              gitPaths(root, BASE_COMMIT, ref).includes(ref),
            ),
          },
          after: {
            files: after.length,
            bytes: after.reduce((sum, [, bytes]) => sum + bytes.length, 0),
            recursiveObjectProperties: properties(after),
            payloadBytes: after.reduce((sum, [, bytes]) => sum + bytes.length, 0),
            exactReferenceReaderCount: canonicalReaders.length,
            exactReferenceReaderRefs: canonicalReaders,
            legacyRootPresence: OLD_ROOTS.some(
              ref => gitPaths(root, TARGET_COMMIT, ref).length > 0,
            ),
            liveLegacyReferenceCount: exceptions.filter(item => item.classification === null)
              .length,
            allowedHistoricalAndGuardExceptions: exceptions,
          },
          contentDigestDeduplication: {
            status: 'observed',
            relocationPairCount: rows.length,
            byteIdenticalPairCount: rows.filter(([sourceRef, destinationRef]) =>
              gitBytes(root, BASE_COMMIT, sourceRef).equals(
                gitBytes(root, TARGET_COMMIT, destinationRef),
              ),
            ).length,
            uniqueContentDigestCount: new Set(after.map(([, bytes]) => sha(bytes))).size,
            runtimeCacheClaimed: false,
          },
        },
      ];
    }),
  );
}

function validateRelocation(root, candidate, filesystemChecks) {
  const findings = [];
  const relocation = candidate.relocation || {};
  const declaredRoots = new Map(
    (relocation.roots || []).map(row => [row.rootRef, row.disposition]),
  );
  if (
    relocation.dualWrite !== false ||
    relocation.compatibilityDirection !== 'legacy_to_canonical_only'
  )
    findings.push(
      finding('APM-DUAL-WRITE-001', null, 'migration must remain one-way with no dual write'),
    );
  if (
    relocation.records?.length !== RELOCATIONS.length ||
    relocation.sourceCount !== RELOCATIONS.length ||
    relocation.destinationCount !== RELOCATIONS.length
  )
    findings.push(
      finding(
        'APM-RELOCATION-COUNT-001',
        null,
        'relocation inventory must contain exactly eight unique pairs',
      ),
    );
  const bySource = new Map((relocation.records || []).map(row => [row.sourceRef, row]));
  for (const [sourceRef, destinationRef] of RELOCATIONS) {
    const row = bySource.get(sourceRef);
    try {
      const sourceBytes = gitBytes(root, BASE_COMMIT, sourceRef);
      const destinationBytes = gitBytes(root, TARGET_COMMIT, destinationRef);
      const sourceBlob = git(root, ['rev-parse', `${BASE_COMMIT}:${sourceRef}`], {
        encoding: 'utf8',
      }).trim();
      const destinationRevision = normalizedRevision(root, destinationRef);
      if (
        !row ||
        row.sourceBlobSha1 !== sourceBlob ||
        row.sourceDigest !== sha(sourceBytes) ||
        row.sourceBytes !== sourceBytes.length ||
        row.destinationRevisionId !== destinationRevision.id ||
        !sourceBytes.equals(destinationBytes) ||
        row.contentParity !== true
      )
        findings.push(
          finding(
            'APM-PARITY-001',
            sourceRef,
            'source and destination Git blobs or declared digests differ',
          ),
        );
      try {
        gitBytes(root, TARGET_COMMIT, sourceRef);
        findings.push(
          finding('APM-DUAL-WRITE-001', sourceRef, 'target Git tree retains legacy source'),
        );
      } catch {}
    } catch (error) {
      findings.push(finding('APM-PARITY-001', sourceRef, `Git blob read failed: ${error.message}`));
    }
    if (filesystemChecks) {
      if (fs.existsSync(path.join(root, sourceRef)))
        findings.push(
          finding('APM-DUAL-WRITE-001', sourceRef, 'working tree recreated legacy source'),
        );
      if (!fs.existsSync(path.join(root, destinationRef)))
        findings.push(
          finding('APM-DESTINATION-001', destinationRef, 'working destination is missing'),
        );
      else if (
        !fs
          .readFileSync(path.join(root, destinationRef))
          .equals(gitBytes(root, TARGET_COMMIT, destinationRef))
      )
        findings.push(
          finding(
            'APM-STALE-TARGET-001',
            destinationRef,
            'working destination differs from target Git blob',
          ),
        );
    }
  }
  for (const rootRef of OLD_ROOTS) {
    if (declaredRoots.get(rootRef) !== 'retired_absent_no_recreation')
      findings.push(
        finding('APM-ROOT-ABSENCE-001', rootRef, 'declared retired-root state is invalid'),
      );
    if (gitPaths(root, TARGET_COMMIT, rootRef).length)
      findings.push(
        finding('APM-ROOT-ABSENCE-001', rootRef, 'target Git tree contains deprecated root'),
      );
    if (filesystemChecks && fs.existsSync(path.join(root, rootRef)))
      findings.push(
        finding('APM-ROOT-ABSENCE-001', rootRef, 'working tree contains deprecated root'),
      );
  }
  if (filesystemChecks) {
    const files = repositoryTextFiles(root);
    for (const ref of files) {
      let text;
      try {
        text = fs.readFileSync(path.join(root, ref), 'utf8');
      } catch {
        continue;
      }
      for (const [sourceRef] of RELOCATIONS) {
        if (!text.includes(sourceRef)) continue;
        const classification = allowedLegacyException(ref);
        if (!classification)
          findings.push(
            finding('APM-LEGACY-CONSUMER-001', sourceRef, `unclassified live reference in ${ref}`),
          );
        else if (
          classification === 'historical_state_guard' &&
          !validHistoricalStateGuard(root, ref)
        )
          findings.push(
            finding(
              'APM-HISTORICAL-EXCEPTION-001',
              ref,
              'historical state guard does not validate relocated outbound states',
            ),
          );
        else if (
          !['migration_contract_guard', 'historical_state_guard'].includes(classification) &&
          fs.existsSync(path.join(root, ref)) &&
          (() => {
            try {
              return !fs
                .readFileSync(path.join(root, ref))
                .equals(gitBytes(root, TARGET_COMMIT, ref));
            } catch {
              return true;
            }
          })()
        )
          findings.push(
            finding(
              'APM-HISTORICAL-EXCEPTION-001',
              ref,
              'historical exception is stale or not target-blob-bound',
            ),
          );
      }
    }
  }
  return findings;
}

function validateMeasurements(root, candidate, receipt, candidateContent) {
  const findings = [];
  const measurements = candidate.measurements || [];
  const expectedSlices = [
    'slice:documentation-progressive-disclosure',
    'slice:project-knowledge-review-evidence',
  ];
  if (canonical(measurements.map(row => row.sliceId).sort()) !== canonical(expectedSlices))
    findings.push(finding('APM-MEASUREMENT-001', null, 'measurement slices are not exact'));
  for (const row of measurements) {
    const unavailableIds = (row.unavailableMetrics || []).map(metric => metric.metricId).sort();
    if (
      row.receiptRef !== RECEIPT_REF ||
      row.receiptPointer !== `/relocationSlices/${row.sliceId}` ||
      canonical([...(row.observedMetricIds || [])].sort()) !== canonical(EXPECTED_OBSERVED) ||
      canonical(unavailableIds) !== canonical(EXPECTED_UNAVAILABLE) ||
      (row.unavailableMetrics || []).some(
        metric => metric.status !== 'unavailable' || metric.value !== null || !metric.limitation,
      )
    )
      findings.push(
        finding(
          'APM-MEASUREMENT-001',
          row.sliceId,
          'measurements must resolve through the bounded receipt or remain explicitly unavailable',
        ),
      );
  }
  const budget = candidate.storageBudget || {};
  if (
    budget.receiptRef !== RECEIPT_REF ||
    budget.maximumBytes !== 375000 ||
    budget.maximumRecursivePropertyCount !== 6000 ||
    budget.baselineBytes !== 490298 ||
    budget.baselineRecursivePropertyCount !== 8055
  )
    findings.push(
      finding('APM-STORAGE-BUDGET-001', 'storageBudget', 'deterministic storage budget was forged'),
    );
  if (!receipt) {
    findings.push(finding('APM-MEASUREMENT-001', RECEIPT_REF, 'measurement receipt is missing'));
    return findings;
  }
  const receiptSchema = JSON.parse(fs.readFileSync(path.join(root, RECEIPT_SCHEMA_REF), 'utf8'));
  const allowedReceiptKeys = new Set(Object.keys(receiptSchema.properties));
  if (
    receiptSchema.required.some(key => !(key in receipt)) ||
    Object.keys(receipt).some(key => !allowedReceiptKeys.has(key)) ||
    receipt.kind !== receiptSchema.properties.kind.const
  )
    findings.push(
      finding('APM-MEASUREMENT-001', RECEIPT_REF, 'measurement receipt schema is invalid'),
    );
  if (
    receipt.kind !== 'artifact-package-migration-measurement-receipt/v1' ||
    receipt.status !== 'derived_report_only' ||
    receipt.authorityEffect !== 'none' ||
    receipt.integrity?.algorithm !== INTEGRITY_ALGORITHM ||
    receipt.integrity?.canonicalization !== INTEGRITY_CANONICALIZATION
  )
    findings.push(
      finding(
        'APM-MEASUREMENT-001',
        RECEIPT_REF,
        'measurement receipt envelope or immutable integrity metadata is invalid',
      ),
    );
  else if (receipt.integrity.digest !== integrityDigest(receipt))
    findings.push(
      finding('APM-MEASUREMENT-001', RECEIPT_REF, 'measurement receipt digest is invalid'),
    );
  const expectedUnavailableMeasurements = measurements.flatMap(row =>
    (row.unavailableMetrics || []).map(metric => ({
      sliceId: row.sliceId,
      metricId: metric.metricId,
      status: metric.status,
      value: metric.value,
      limitation: metric.limitation,
    })),
  );
  if (canonical(receipt.unavailableMeasurements) !== canonical(expectedUnavailableMeasurements))
    findings.push(
      finding(
        'APM-MEASUREMENT-001',
        'unavailableMeasurements',
        'receipt unavailable measurements do not exactly match candidate declarations',
      ),
    );
  const expectedSubject = {
    baseCommit: BASE_COMMIT,
    baseTree: BASE_TREE,
    targetCommit: TARGET_COMMIT,
    targetTree: TARGET_TREE,
  };
  if (
    canonical(receipt.subject) !== canonical(expectedSubject) ||
    canonical(receipt.relocationSlices) !== canonical(expectedReceiptSlices(root)) ||
    Object.values(receipt.relocationSlices || {}).some(
      slice =>
        slice.after?.liveLegacyReferenceCount !== 0 ||
        (slice.after?.allowedHistoricalAndGuardExceptions || []).some(
          item => item.classification === null,
        ),
    )
  )
    findings.push(
      finding(
        'APM-MEASUREMENT-001',
        'relocationSlices',
        'file byte property reader root and dedup facts are not independently derived from base/target Git blobs and scans',
      ),
    );
  const content = candidateContent || `${JSON.stringify(candidate, null, 2)}\n`;
  const storage = receipt.candidateStorage || {};
  const observedBytes = Buffer.byteLength(content);
  const observedProperties = countJsonProperties(candidate);
  const expectedStorage = {
    candidateRef: CANDIDATE_REF,
    contentDigest: sha(content),
    bytes: observedBytes,
    recursivePropertyCount: observedProperties,
    generatedOutputCount: 3,
    budget: {
      maximumBytes: budget.maximumBytes,
      maximumRecursivePropertyCount: budget.maximumRecursivePropertyCount,
      baselineBytes: budget.baselineBytes,
      baselineRecursivePropertyCount: budget.baselineRecursivePropertyCount,
    },
  };
  if (canonical(storage) !== canonical(expectedStorage))
    findings.push(
      finding(
        'APM-MEASUREMENT-001',
        'candidateStorage',
        'candidate overhead is not derived from candidate bytes/properties',
      ),
    );
  if (
    observedBytes > 375000 ||
    observedProperties > 6000 ||
    observedBytes >= 490298 ||
    observedProperties >= 8055
  )
    findings.push(
      finding(
        'APM-STORAGE-BUDGET-001',
        'candidateStorage',
        'candidate exceeds fixed or rejected-baseline storage limits',
      ),
    );
  return findings;
}

function validateRequirements(candidate) {
  const findings = [];
  const expected = {
    'P-EWO-011': 'normalized-content-revisions-and-receipt-derived-semantic-slices',
    'P-EWO-012': 'base-target-git-blob-parity-exact-reference-scans-and-typed-unavailable-costs',
  };
  const rows = candidate.requirementEvidence || [];
  for (const [requirementId, projection] of Object.entries(expected)) {
    const matching = rows.filter(row => row.requirementId === requirementId);
    if (
      matching.length !== 1 ||
      matching[0].disposition !== 'represented' ||
      canonical(matching[0].evidenceRefs) !== canonical([CANDIDATE_REF, RECEIPT_REF, REPORT_REF]) ||
      matching[0].evidenceDigestProjection !== projection
    )
      findings.push(
        finding(
          'APM-REQUIREMENT-001',
          requirementId,
          'requirement evidence is not exact and receipt-bound',
        ),
      );
  }
  if (rows.length !== 2)
    findings.push(
      finding(
        'APM-REQUIREMENT-001',
        null,
        'requirement evidence contains an extra or omitted record',
      ),
    );
  return findings;
}

function evaluate(candidate, options = {}) {
  const root = options.root || REPO_ROOT;
  const filesystemChecks = options.filesystemChecks !== false;
  const findings = validateTopLevelSchema(root, candidate);
  if (
    candidate.kind !== 'artifact-package-migration-candidate/v1' ||
    candidate.schemaVersion !== 1 ||
    candidate.status !== 'report_only_candidate' ||
    candidate.authorityEffect !== 'none'
  )
    findings.push(
      finding(
        'APM-ENVELOPE-001',
        null,
        'candidate must remain report-only v1 with no authority effect',
      ),
    );
  if (
    !candidate.integrity ||
    candidate.integrity.algorithm !== INTEGRITY_ALGORITHM ||
    candidate.integrity.canonicalization !== INTEGRITY_CANONICALIZATION
  )
    findings.push(
      finding('APM-INTEGRITY-001', null, 'candidate immutable integrity metadata is invalid'),
    );
  else if (candidate.integrity.digest !== integrityDigest(candidate))
    findings.push(finding('APM-INTEGRITY-001', null, 'candidate integrity digest is invalid'));
  findings.push(...validateObjective(root, candidate));
  findings.push(...validateRevisions(root, candidate));
  findings.push(...validateInventoriesAndAdoption(root, candidate));
  findings.push(...validateReuse(root, candidate));
  findings.push(...validateCompositions(candidate));
  findings.push(...validateRelocation(root, candidate, filesystemChecks));
  findings.push(
    ...validateMeasurements(root, candidate, options.receipt, options.candidateContent),
  );
  findings.push(...validateRequirements(candidate));
  if (
    candidate.routingDecision?.acceptance !== 'not_claimed_separate-owner' ||
    candidate.routingDecision?.convergence !== 'not_claimed_separate-lifecycle-and-settlement' ||
    candidate.validation?.runtimeActivationClaimed !== false ||
    candidate.validation?.semanticAcceptance !== 'independent_validation_required'
  )
    findings.push(
      finding(
        'APM-LIFECYCLE-001',
        'routingDecision',
        'routing lifecycle or authority separation is invalid',
      ),
    );
  return findings;
}

function main() {
  const args = process.argv.slice(2);
  const inputIndex = args.indexOf('--input');
  const receiptIndex = args.indexOf('--receipt');
  const inputRef = inputIndex >= 0 ? args[inputIndex + 1] : CANDIDATE_REF;
  const receiptRef = receiptIndex >= 0 ? args[receiptIndex + 1] : RECEIPT_REF;
  const pretty = args.includes('--pretty');
  let candidate;
  let receipt;
  let candidateContent;
  try {
    candidateContent = fs.readFileSync(path.resolve(REPO_ROOT, inputRef), 'utf8');
    candidate = JSON.parse(candidateContent);
    receipt = JSON.parse(fs.readFileSync(path.resolve(REPO_ROOT, receiptRef), 'utf8'));
  } catch (error) {
    process.stderr.write(`candidate or receipt read failure: ${error.message}\n`);
    return 2;
  }
  const findings = evaluate(candidate, { receipt, candidateContent });
  process.stdout.write(
    `${JSON.stringify(
      {
        kind: 'artifact-package-migration-check-report/v1',
        status: 'report_only',
        authorityEffect: 'none',
        candidateRef: inputRef,
        receiptRef,
        candidateDigest: candidate.integrity?.digest || null,
        valid: findings.length === 0,
        findings,
      },
      null,
      pretty ? 2 : 0,
    )}\n`,
  );
  return findings.length ? 1 : 0;
}

if (require.main === module) process.exitCode = main();

module.exports = {
  evaluate,
  integrityDigest,
  validateRelocation,
  validateTopLevelSchema,
};
