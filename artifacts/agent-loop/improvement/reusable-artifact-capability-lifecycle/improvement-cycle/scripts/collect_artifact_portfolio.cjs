#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../../..');
const OUTPUT_PATH = path.join(PACKAGE_ROOT, 'examples/artifact-portfolio.current.snapshot.json');
const PROFILE_PATH = path.join(PACKAGE_ROOT, 'vocabularies/artifact-rsi-profile-policy.json');
const RESPONSIBILITY_PATH = path.resolve(
  REPO_ROOT,
  'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/vocabularies/component-responsibility-policy.json',
);
const PROFILE_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-rsi-profile-policy.json';
const RESPONSIBILITY_REF =
  'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/vocabularies/component-responsibility-policy.json';
const OUTPUT_REF = path.relative(REPO_ROOT, OUTPUT_PATH).replaceAll(path.sep, '/');
const SHADOW_REPORT_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/examples/artifact-operation-shadow-report.example.json';
const GENERATED_REPORT_REFS = new Set([
  OUTPUT_REF,
  SHADOW_REPORT_REF,
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/examples/artifact-operation-historical-corpus.current.json',
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/examples/artifact-semantic-consumer-graph.current.json',
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/examples/artifact-operation-historical-replay.current.json',
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/examples/artifact-evolution-candidate.current.json',
]);
const WORK_ITEM_BINDING_SEGMENTS = new Set(['records', 'outputs']);
const COMPONENT_CLASSES = [
  'workflow',
  'loop',
  'loop_architecture_component',
  'loop_architecture_composition',
  'agent_profile',
  'agent_architecture',
  'agent_swarm',
  'skill',
  'plugin',
  'hook',
  'gate',
  'contract_checker',
  'knowledge_reference',
  'dynamic_blueprint',
];
const TEXT_EXTENSIONS = new Set([
  '.md',
  '.json',
  '.yaml',
  '.yml',
  '.js',
  '.cjs',
  '.mjs',
  '.ts',
  '.tsx',
  '.py',
]);
const EXCLUDED_DIRS = new Set([
  '.git',
  '.collab',
  'node_modules',
  'dist',
  'coverage',
  '.turbo',
  '.tmp',
  '__pycache__',
]);
const EXCLUDED_FILES = new Set(['.DS_Store']);
const EXCLUDED_EXTENSIONS = new Set(['.pyc', '.pyo']);

function rel(filePath) {
  return path.relative(REPO_ROOT, filePath).replaceAll(path.sep, '/');
}

function sha256(buffer) {
  return `sha256:${crypto.createHash('sha256').update(buffer).digest('hex')}`;
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map(key => [key, stable(value[key])]),
  );
}

function canonicalDigest(value, omittedKey) {
  const copy = JSON.parse(JSON.stringify(value));
  delete copy[omittedKey];
  return sha256(Buffer.from(JSON.stringify(stable(copy))));
}

function currentStateProjection(value) {
  const copy = JSON.parse(JSON.stringify(value));
  if (copy.observedRevision && typeof copy.observedRevision === 'object') {
    copy.observedRevision.headCommit = null;
  }
  copy.history = null;
  if (Array.isArray(copy.artifacts)) {
    for (const artifact of copy.artifacts) artifact.history = null;
  }
  copy.snapshotDigest = null;
  return stable(copy);
}

function matchesCurrentState(left, right) {
  return (
    JSON.stringify(currentStateProjection(left)) === JSON.stringify(currentStateProjection(right))
  );
}

function walk(root, predicate = () => true) {
  if (!fs.existsSync(root)) return [];
  const files = [];
  const visit = current => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.isDirectory() && EXCLUDED_DIRS.has(entry.name)) continue;
      const item = path.join(current, entry.name);
      if (entry.isDirectory()) visit(item);
      else if (
        entry.isFile() &&
        !EXCLUDED_FILES.has(entry.name) &&
        !EXCLUDED_EXTENSIONS.has(path.extname(entry.name)) &&
        predicate(item)
      )
        files.push(item);
    }
  };
  visit(root);
  return files.sort();
}

function contentFiles(contentRoot, sourceRef) {
  const absolute = path.resolve(REPO_ROOT, contentRoot);
  const candidates = fs.statSync(absolute).isDirectory() ? walk(absolute) : [absolute];
  return candidates
    .map(rel)
    .filter(item => !GENERATED_REPORT_REFS.has(item))
    .filter(
      item =>
        item === sourceRef ||
        !item.split('/').some(segment => WORK_ITEM_BINDING_SEGMENTS.has(segment)),
    )
    .filter(item => fs.existsSync(path.resolve(REPO_ROOT, item)))
    .sort();
}

function contentDigest(files) {
  const hash = crypto.createHash('sha256');
  for (const file of files) {
    hash.update(file);
    hash.update('\0');
    hash.update(fs.readFileSync(path.resolve(REPO_ROOT, file)));
    hash.update('\0');
  }
  return `sha256:${hash.digest('hex')}`;
}

function artifactId(componentClass, sourceRef) {
  return `artifact:${componentClass}:${sourceRef
    .replace(/^artifacts\//, '')
    .replace(/\/(README\.md|SKILL\.md|loop\.yaml)$/, '')
    .replace(/\.[^.\/]+$/, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}`;
}

function responsibilityState(componentClass, text) {
  const patterns = {
    workflow:
      /"kind"\s*:\s*"(workflow-pattern-execution-record\/v2|workflow-composition\/(?:v1|v2))"/,
    loop: /(^|\n)workflow:\s*\n|(^|\n)outputs:\s*\n/,
    loop_architecture_component: /"kind"\s*:\s*"loop-architecture-component\/v1"/,
    loop_architecture_composition:
      /"kind"\s*:\s*"loop-architecture-component-composition\/(?:v1|v2)"/,
    agent_profile: /(^|\n)role:\s*\n[\s\S]*?purpose:/,
    agent_architecture: /"kind"\s*:\s*"agent-review-architecture\/v1"/,
    skill: /(^|\n)description:\s*.+|(^|\n)## Workflow\s*$/m,
    plugin: /"kind"\s*:\s*"artifact-plugin\/(?:v1|v2)"/,
    hook: /(^|\n)## Purpose\s*$/m,
    gate: /(^|\n)## Purpose\s*$/m,
    contract_checker: /(^|\n)## Purpose\s*$/m,
    knowledge_reference: /(^|\n)## Summary\s*$/m,
    dynamic_blueprint: /"kind"\s*:\s*"dynamic-(agent|loop)-blueprint\/(?:v1|v2)"/,
  };
  return patterns[componentClass] && patterns[componentClass].test(text)
    ? 'declared'
    : 'missing_or_unparsed';
}

function ownerState(componentClass, text) {
  const patterns = [
    /(^|\n)\s*owner_ref:\s*['"]?([^\s'"\n]+)/,
    /(^|\n)- Owners:\s*`([^`]+)`/,
    /(^|\n)\s*ownerRef:\s*['"]?([^\s'"\n]+)/,
    /"ownerRef"\s*:\s*"([^"]+)"/,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return { ownerRef: match[2] || match[1], ownerEvidence: 'declared' };
  }
  if (componentClass === 'hook') {
    return { ownerRef: 'owner:loop-architecture-hooks', ownerEvidence: 'class_default' };
  }
  if (componentClass === 'gate') {
    return { ownerRef: 'owner:loop-architecture-gates', ownerEvidence: 'class_default' };
  }
  if (componentClass === 'contract_checker') {
    return { ownerRef: 'owner:package-specific', ownerEvidence: 'class_default' };
  }
  return { ownerRef: 'unknown', ownerEvidence: 'missing' };
}

function discoverArtifacts() {
  const rows = [];
  const add = (componentClass, sourceRef, contentRoot = sourceRef) => {
    if (rows.some(row => row.sourceRef === sourceRef)) return;
    const entryPath = path.resolve(REPO_ROOT, sourceRef);
    if (!fs.existsSync(entryPath)) return;
    const files = contentFiles(contentRoot, sourceRef);
    const entryText = fs.readFileSync(entryPath, 'utf8');
    const owner = ownerState(componentClass, entryText);
    rows.push({
      artifactId: artifactId(componentClass, sourceRef),
      componentClass,
      rsiProfileRef: `artifact-rsi:${componentClass.replaceAll('_', '-')}/v1`,
      sourceRef,
      contentRoot,
      entryDigest: sha256(fs.readFileSync(entryPath)),
      contentDigest: contentDigest(files),
      contentFileCount: files.length,
      responsibilityEvidence: responsibilityState(componentClass, entryText),
      ...owner,
      consumerRefs: [],
      dependencyArtifactIds: [],
      history: {
        commitCount: 0,
        added: 0,
        modified: 0,
        deleted: 0,
        renamed: 0,
        topCoChangeArtifactIds: [],
      },
    });
  };

  for (const file of walk(
    path.join(REPO_ROOT, 'artifacts/loop-architecture/components'),
    item => item.endsWith('/component.json'),
  )) {
    add('loop_architecture_component', rel(file), rel(path.dirname(file)));
  }
  for (const file of walk(
    path.join(REPO_ROOT, 'artifacts/loop-architecture/compositions'),
    item => item.endsWith('/composition.json'),
  )) {
    add('loop_architecture_composition', rel(file), rel(path.dirname(file)));
  }

  for (const file of walk(path.join(REPO_ROOT, 'artifacts/agent-loop'), item =>
    item.endsWith('/loop.yaml'),
  )) {
    add('loop', rel(file), rel(path.dirname(file)));
  }
  const workflowRegistryRef =
    'artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/policy/workflow-pattern-kernels.json';
  const workflowRegistry = JSON.parse(
    fs.readFileSync(path.resolve(REPO_ROOT, workflowRegistryRef), 'utf8'),
  );
  for (const kernel of workflowRegistry.kernels || []) {
    if (typeof kernel.canonicalV2ExampleRef === 'string') {
      add('workflow', kernel.canonicalV2ExampleRef);
    }
  }
  for (const file of walk(path.join(REPO_ROOT, 'artifacts/workflows'), item =>
    item.endsWith('/workflow.json'),
  )) {
    add('workflow', rel(file), rel(path.dirname(file)));
  }
  for (const file of walk(path.join(REPO_ROOT, 'artifacts/agents'), item =>
    /\/agents\/[^/]+\.yaml$/.test(item),
  )) {
    const relative = rel(file);
    if (/\/skill\/[^/]+\/agents\//.test(relative)) continue;
    add('agent_profile', relative);
  }
  for (const root of [
    path.join(REPO_ROOT, 'artifacts/agents'),
    path.join(REPO_ROOT, 'artifacts/agent-loop'),
  ]) {
    for (const file of walk(root, item => item.endsWith('/SKILL.md'))) {
      add('skill', rel(file), rel(path.dirname(file)));
    }
  }
  for (const file of walk(path.join(REPO_ROOT, 'artifacts/plugins'), item =>
    item.endsWith('/artifact-plugin.json'),
  )) {
    add('plugin', rel(file), rel(path.dirname(file)));
  }
  for (const file of walk(path.join(REPO_ROOT, 'artifacts/gates/hooks'), item =>
    item.endsWith('/hook.json'),
  )) {
    add('hook', rel(file));
  }
  for (const file of walk(path.join(REPO_ROOT, 'artifacts/gates'), item =>
    item.endsWith('/gate.json'),
  )) {
    add('gate', rel(file));
  }
  for (const file of walk(path.join(REPO_ROOT, 'artifacts'), item =>
    /\/scripts\/check[_-].*\.(?:cjs|mjs|js|py)$/.test(item),
  )) {
    add('contract_checker', rel(file), rel(path.dirname(path.dirname(file))));
  }
  for (const file of walk(path.join(REPO_ROOT, 'artifacts/knowledge'), item =>
    item.endsWith('.md'),
  )) {
    const relative = rel(file);
    if (/\/templates\//.test(relative) || /\/(README|index)\.md$/.test(relative)) continue;
    add('knowledge_reference', relative);
  }
  for (const relative of [
    'artifacts/agents/spec/dynamic-agent-composition/examples/dynamic-agent-blueprint.example.json',
    'artifacts/agent-loop/spec/dynamic-loop-composition/examples/dynamic-loop-blueprint.example.json',
  ]) {
    add('dynamic_blueprint', relative);
  }
  for (const file of walk(
    path.join(REPO_ROOT, 'artifacts/agent-loop/assessment/agent-review/examples'),
    item => item.endsWith('.json'),
  )) {
    const text = fs.readFileSync(file, 'utf8');
    if (/"kind"\s*:\s*"agent-review-architecture\/v1"/.test(text)) {
      add('agent_architecture', rel(file));
    }
  }
  return rows.sort((left, right) => left.artifactId.localeCompare(right.artifactId));
}

function extractReferences(file, text) {
  const refs = new Set();
  const add = raw => {
    const clean = raw.replace(/^<|>$/g, '').split('#')[0].split('?')[0];
    if (!clean || /^(https?:|mailto:|#)/.test(clean)) return;
    const absolute = clean.startsWith('/')
      ? path.resolve(REPO_ROOT, `.${clean}`)
      : clean.startsWith('artifacts/') ||
          clean.startsWith('docs/') ||
          clean.startsWith('governance/') ||
          clean.startsWith('config/')
        ? path.resolve(REPO_ROOT, clean)
        : path.resolve(path.dirname(file), clean);
    if (absolute.startsWith(REPO_ROOT) && fs.existsSync(absolute)) refs.add(rel(absolute));
  };
  for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) add(match[1]);
  for (const match of text.matchAll(/\b(?:artifacts|docs|governance|config)\/[A-Za-z0-9._@\/-]+/g))
    add(match[0].replace(/[),.;:]+$/, ''));
  for (const match of text.matchAll(/(?:\.\.\/|\.\/)+(?:[A-Za-z0-9._@-]+\/)*[A-Za-z0-9._@-]+/g))
    add(match[0].replace(/[),.;:]+$/, ''));
  return [...refs];
}

function findNodeForRef(nodes, reference) {
  const exact = nodes.find(node => node.sourceRef === reference);
  if (exact) return exact;
  return nodes.find(
    node => reference === node.contentRoot || reference.startsWith(`${node.contentRoot}/`),
  );
}

function addReferenceGraph(nodes) {
  const edgeMap = new Map();
  const consumers = new Map(nodes.map(node => [node.artifactId, new Set()]));
  const dependencies = new Map(nodes.map(node => [node.artifactId, new Set()]));
  const files = walk(REPO_ROOT, item => TEXT_EXTENSIONS.has(path.extname(item)));
  for (const file of files) {
    const sourceRef = rel(file);
    if (GENERATED_REPORT_REFS.has(sourceRef)) continue;
    let text;
    try {
      text = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    const fromNode = findNodeForRef(nodes, sourceRef);
    for (const reference of extractReferences(file, text)) {
      const targetNode = findNodeForRef(nodes, reference);
      if (!targetNode) continue;
      if (fromNode && fromNode.artifactId === targetNode.artifactId) continue;
      const consumerRef = fromNode ? fromNode.artifactId : sourceRef;
      consumers.get(targetNode.artifactId).add(consumerRef);
      if (fromNode) {
        dependencies.get(fromNode.artifactId).add(targetNode.artifactId);
        const key = `${fromNode.artifactId}\0${targetNode.artifactId}`;
        edgeMap.set(key, {
          fromArtifactId: fromNode.artifactId,
          toArtifactId: targetNode.artifactId,
          relation: 'literal_reference',
        });
      }
    }
  }
  for (const node of nodes) {
    node.consumerRefs = [...consumers.get(node.artifactId)].sort();
    node.dependencyArtifactIds = [...dependencies.get(node.artifactId)].sort();
  }
  return [...edgeMap.values()].sort((left, right) =>
    `${left.fromArtifactId}:${left.toArtifactId}`.localeCompare(
      `${right.fromArtifactId}:${right.toArtifactId}`,
    ),
  );
}

function addHistory(nodes, limit = 200) {
  let output = '';
  try {
    output = execFileSync(
      'git',
      ['log', `-n${limit}`, '--format=@@%H', '--name-status', '--', 'artifacts'],
      { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 },
    );
  } catch {
    return { commitWindow: limit, observedCommitCount: 0, historicalOperationLabelCount: 0 };
  }
  const commits = [];
  let current = null;
  for (const line of output.split('\n')) {
    if (line.startsWith('@@')) {
      current = { commitRef: line.slice(2), changes: [] };
      commits.push(current);
      continue;
    }
    if (!current || !line.trim()) continue;
    const parts = line.split('\t');
    const status = parts[0];
    const changedRef = status.startsWith('R') ? parts[2] : parts[1];
    if (changedRef) current.changes.push({ status, changedRef });
  }
  const coChange = new Map();
  for (const commit of commits) {
    const touched = new Set();
    for (const change of commit.changes) {
      const node = findNodeForRef(nodes, change.changedRef);
      if (!node) continue;
      touched.add(node.artifactId);
      node.history.commitCount += 1;
      if (change.status.startsWith('A')) node.history.added += 1;
      else if (change.status.startsWith('M')) node.history.modified += 1;
      else if (change.status.startsWith('D')) node.history.deleted += 1;
      else if (change.status.startsWith('R')) node.history.renamed += 1;
    }
    const ids = [...touched].sort();
    for (let left = 0; left < ids.length; left += 1) {
      for (let right = left + 1; right < ids.length; right += 1) {
        const key = `${ids[left]}\0${ids[right]}`;
        coChange.set(key, (coChange.get(key) || 0) + 1);
      }
    }
  }
  for (const node of nodes) {
    const related = [];
    for (const [key, count] of coChange) {
      const [left, right] = key.split('\0');
      if (left === node.artifactId) related.push({ artifactId: right, count });
      else if (right === node.artifactId) related.push({ artifactId: left, count });
    }
    node.history.topCoChangeArtifactIds = related
      .sort((a, b) => b.count - a.count || a.artifactId.localeCompare(b.artifactId))
      .slice(0, 3);
  }
  return {
    commitWindow: limit,
    observedCommitCount: commits.length,
    historicalOperationLabelCount: 0,
  };
}

function buildSnapshot() {
  const profileCatalog = JSON.parse(fs.readFileSync(PROFILE_PATH, 'utf8'));
  const responsibilityCatalog = JSON.parse(fs.readFileSync(RESPONSIBILITY_PATH, 'utf8'));
  const nodes = discoverArtifacts();
  const edges = addReferenceGraph(nodes);
  const history = addHistory(nodes);
  const profileClasses = profileCatalog.profiles.map(profile => profile.componentClass).sort();
  const responsibilityClasses = responsibilityCatalog.components
    .map(component => component.id)
    .sort();
  const coverage = COMPONENT_CLASSES.map(componentClass => {
    const rows = nodes.filter(node => node.componentClass === componentClass);
    return {
      componentClass,
      rsiProfileRef: `artifact-rsi:${componentClass.replaceAll('_', '-')}/v1`,
      artifactCount: rows.length,
      responsibilityDeclaredCount: rows.filter(node => node.responsibilityEvidence === 'declared')
        .length,
      ownerDeclaredCount: rows.filter(node => node.ownerEvidence === 'declared').length,
    };
  });
  const artifactFiles = walk(path.join(REPO_ROOT, 'artifacts'))
    .map(rel)
    .filter(item => !GENERATED_REPORT_REFS.has(item))
    .filter(item => !item.split('/').some(segment => WORK_ITEM_BINDING_SEGMENTS.has(segment)));
  const snapshot = {
    kind: 'artifact-portfolio-snapshot/v1',
    schemaVersion: 1,
    status: 'report_only_observation',
    authorityEffect: 'none',
    snapshotId: 'artifact-portfolio:current-working-tree',
    observedRevision: {
      headCommit: execFileSync('git', ['rev-parse', 'HEAD'], {
        cwd: REPO_ROOT,
        encoding: 'utf8',
      }).trim(),
      artifactTreeDigest: contentDigest(artifactFiles),
      includesVisibleUntrackedArtifacts: true,
    },
    profileCatalog: { ref: PROFILE_REF, digest: sha256(fs.readFileSync(PROFILE_PATH)) },
    responsibilityCatalog: {
      ref: RESPONSIBILITY_REF,
      digest: sha256(fs.readFileSync(RESPONSIBILITY_PATH)),
    },
    scope: {
      root: 'artifacts',
      componentClasses: COMPONENT_CLASSES,
      excluded: [
        'templates',
        'indices',
        'runtime state',
        'generated current snapshot and shadow report',
      ],
      referenceSemantics: 'bounded_literal_reference',
    },
    artifacts: nodes,
    edges,
    coverage,
    history: {
      ...history,
      labelStatus: 'unavailable',
      coChangeSemantics: 'candidate_discovery_only',
    },
    readiness: {
      profileClassParity:
        JSON.stringify(profileClasses) === JSON.stringify(responsibilityClasses) &&
        JSON.stringify(profileClasses) === JSON.stringify([...COMPONENT_CLASSES].sort()),
      consumerClosure: 'partial_literal_reference_only',
      historicalLabelCoverage: 'unavailable',
      actualEvolutionDisposition: 'require_context',
      sourceMutation: false,
      retirementExecuted: false,
      removalExecuted: false,
    },
    limitations: [
      'Literal repository references do not prove semantic dependency or exhaustive consumer closure.',
      'Current paths cannot classify deleted historical artifacts that no longer map to a live entry artifact.',
      'Co-change counts discover review candidates but do not prove split or merge semantics.',
      'Historical create, improve, split, merge, retire, and remove labels require independent curation.',
      'The snapshot cannot authorize source mutation, promotion, retirement, or removal.',
    ],
    snapshotDigest: 'sha256:'.padEnd(71, '0'),
  };
  snapshot.snapshotDigest = canonicalDigest(snapshot, 'snapshotDigest');
  return snapshot;
}

function parseArgs(argv) {
  const args = { output: OUTPUT_PATH, check: false, pretty: true };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--output') args.output = path.resolve(argv[++index]);
    else if (argv[index] === '--check') args.check = true;
    else if (argv[index] === '--compact') args.pretty = false;
    else throw new Error(`unknown argument ${argv[index]}`);
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const snapshot = buildSnapshot();
  const serialized = `${JSON.stringify(snapshot, null, args.pretty ? 2 : 0)}\n`;
  if (args.check) {
    const committed = fs.existsSync(args.output)
      ? JSON.parse(fs.readFileSync(args.output, 'utf8'))
      : null;
    if (!committed || !matchesCurrentState(committed, snapshot)) {
      process.stderr.write(`artifact portfolio snapshot is stale: ${rel(args.output)}\n`);
      process.exitCode = 1;
      return;
    }
    process.stdout.write(`artifact portfolio snapshot is current: ${rel(args.output)}\n`);
    return;
  }
  fs.mkdirSync(path.dirname(args.output), { recursive: true });
  fs.writeFileSync(args.output, serialized);
  process.stdout.write(`wrote ${rel(args.output)}\n`);
}

if (require.main === module) main();

module.exports = {
  COMPONENT_CLASSES,
  OUTPUT_PATH,
  PROFILE_PATH,
  RESPONSIBILITY_PATH,
  buildSnapshot,
  canonicalDigest,
  currentStateProjection,
  matchesCurrentState,
  walk,
};
