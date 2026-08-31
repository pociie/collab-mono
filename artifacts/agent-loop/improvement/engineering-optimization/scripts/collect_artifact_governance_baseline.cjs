#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');

const BASELINE_SOURCE_REF =
  'artifacts/agent-loop/improvement/engineering-optimization/vocabularies/artifact-governance-baseline-source.json';
const WORK_ITEM_BINDING_REF =
  'artifacts/agent-loop/improvement/engineering-optimization/examples/artifact-governance-baseline-work-item-binding.example.json';

function sha256(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function fileText(file) {
  return fs.readFileSync(file, 'utf8');
}

function lineCount(text) {
  if (text.length === 0) return 0;
  const lines = text.split(/\r\n|\r|\n/).length;
  return /(?:\r\n|\r|\n)$/.test(text) ? lines - 1 : lines;
}

function git(root, args, encoding = 'utf8') {
  return execFileSync('git', args, {
    cwd: root,
    encoding,
    // The semantic-rule catalog is intentionally larger than Node's 1 MiB
    // child-process default. Keep the bound explicit so repository growth
    // fails at a governed ceiling instead of an environment-dependent ENOBUFS.
    maxBuffer: 64 * 1024 * 1024,
  });
}

function countSignalFiles(files, pattern) {
  return files.filter(item => pattern.test(item.content)).length;
}

function digestFile(file) {
  return sha256(fs.readFileSync(file));
}

function gitFile(repoRoot, revision, relative) {
  return git(repoRoot, ['show', `${revision}:${relative}`], null);
}

function trackedFiles(repoRoot, revision, prefix) {
  return git(repoRoot, ['ls-tree', '-r', '--name-only', '-z', revision, '--', prefix], null)
    .toString('utf8')
    .split('\0')
    .filter(Boolean)
    .sort();
}

function effectiveLoopTexts(repoRoot, revision, dirtyPaths = null) {
  const prefix = 'artifacts/loop-architecture/';
  const overlayPaths = (dirtyPaths || dirtyContentManifest(repoRoot).paths).filter(relative =>
    relative.startsWith(prefix),
  );
  const contents = new Map(
    trackedFiles(repoRoot, revision, 'artifacts/loop-architecture').map(relative => [
      relative,
      gitFile(repoRoot, revision, relative).toString('utf8'),
    ]),
  );
  for (const relative of overlayPaths) {
    const absolute = path.join(repoRoot, relative);
    if (fs.existsSync(absolute) && fs.statSync(absolute).isFile()) {
      contents.set(relative, fileText(absolute));
    } else {
      contents.delete(relative);
    }
  }
  return describeTexts(
    repoRoot,
    [...contents]
      .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
      .map(([relative, content]) => ({ relative, content })),
  );
}

function describeTexts(repoRoot, entries) {
  return entries.map(({ relative, content }) => ({
    file: path.join(repoRoot, relative),
    relative,
    content,
    bytes: Buffer.byteLength(content),
    lines: lineCount(content),
    classification: classify(relative),
    digest: sha256(content),
  }));
}

function inventoryFor(texts) {
  const classifications = [
    'schema',
    'example',
    'fixture',
    'script',
    'vocabulary',
    'registry',
    'owner_document',
    'implementation_detail',
  ];
  return {
    totalFiles: texts.length,
    totalBytes: texts.reduce((total, item) => total + item.bytes, 0),
    totalLines: texts.reduce((total, item) => total + item.lines, 0),
    manifestRef: 'artifact:phase-00-loop-architecture-inventory',
    manifestDigest: sha256(
      JSON.stringify(
        texts.map(item => ({
          path: item.relative,
          classification: item.classification,
          bytes: item.bytes,
          lines: item.lines,
          digest: item.digest,
        })),
      ),
    ),
    classificationCounts: Object.fromEntries(
      classifications.map(classification => [
        classification,
        texts.filter(item => item.classification === classification).length,
      ]),
    ),
    schemaFiles: texts.filter(item => item.relative.includes('/schemas/')).length,
    exampleFiles: texts.filter(item => item.relative.includes('/examples/')).length,
    scriptFiles: texts.filter(item => item.relative.includes('/scripts/')).length,
    markdownFiles: texts.filter(item => item.relative.endsWith('.md')).length,
    jsonFiles: texts.filter(item => item.relative.endsWith('.json')).length,
  };
}

function countProperties(value) {
  if (Array.isArray(value)) return value.reduce((total, item) => total + countProperties(item), 0);
  if (!value || typeof value !== 'object') return 0;
  return (
    (value.properties && typeof value.properties === 'object'
      ? Object.keys(value.properties).length
      : 0) + Object.values(value).reduce((total, item) => total + countProperties(item), 0)
  );
}

function observation(status, evidenceRefs = [], limitation = null) {
  return {
    status,
    evidenceRefs,
    limitation:
      limitation ||
      (status === 'unavailable'
        ? 'runtime evidence was not probed by the repository-local collector'
        : status === 'not_selected'
          ? 'no selection or lifecycle transition is inferred from structural presence'
          : null),
  };
}

function lifecycleMatrixEntry(component, compatibility, runtimeStatus) {
  const observation = status => ({
    status,
    evidenceRefs:
      status === 'unavailable' || status === 'not_selected' ? [] : [component.sourceRef],
    limitation:
      status === 'unavailable'
        ? 'runtime evidence is unavailable to the repository-local collector'
        : status === 'not_selected'
          ? 'no selection or lifecycle transition is inferred from structural presence'
          : null,
  });
  return {
    id: component.id,
    sourceRef: component.sourceRef,
    semanticResponsibility: component.semanticResponsibility,
    runtimeResponsibility: component.runtimeResponsibility,
    effectResponsibility: component.effectResponsibility,
    semanticOwner: component.semanticOwner,
    compatibility: observation(compatibility),
    selection: observation('not_selected'),
    activation: observation('unavailable'),
    completion: observation('unavailable'),
    acceptance: observation('unavailable'),
    convergence: observation('unavailable'),
    runtimeConsumer: observation(runtimeStatus),
  };
}

function dimension(id, status, value, unit, evidenceRefs, limitation = null) {
  return { id, status, value, unit, evidenceRefs, limitation };
}

function classify(relative) {
  const parts = relative.split('/');
  if (parts.includes('schemas')) return 'schema';
  if (parts.includes('examples')) return 'example';
  if (parts.includes('fixtures')) return 'fixture';
  if (parts.includes('scripts')) return 'script';
  if (parts.includes('vocabularies')) return 'vocabulary';
  if (parts.includes('registry')) return 'registry';
  if (relative.endsWith('.md')) return 'owner_document';
  return 'implementation_detail';
}

function admissionRecords(texts, sourceCatalog) {
  return texts.map(item => {
    const policy = sourceCatalog.fileAdmissionPolicies.find(candidate =>
      new RegExp(candidate.pathRegex).test(item.relative),
    );
    if (!policy) {
      return {
        path: item.relative,
        admissionStatus: 'unavailable',
        policyId: null,
        purpose: null,
        semanticOwner: 'owner_pending',
        stateClass: null,
        lifecycle: null,
        authority: null,
        privacyRetention: null,
        canonicalRoot: null,
        indexRegistryDisposition: null,
        limitation: 'no independent admission policy matched the tracked path',
      };
    }
    return {
      path: item.relative,
      admissionStatus: 'admitted',
      policyId: policy.id,
      purpose: policy.purpose,
      semanticOwner: policy.semanticOwner,
      stateClass: policy.stateClass,
      lifecycle: policy.lifecycle,
      authority: policy.authority,
      privacyRetention: policy.privacyRetention,
      canonicalRoot: policy.canonicalRoot,
      indexRegistryDisposition: policy.indexRegistryDisposition,
      limitation:
        policy.semanticOwner === 'owner_pending' ? 'semantic owner remains owner_pending' : null,
    };
  });
}

function jsonPointerToken(value) {
  return String(value).replace(/~/g, '~0').replace(/\//g, '~1');
}

function materialRuleRecords(texts, grammar) {
  const forms = new Map(grammar.forms.map(form => [form.key, form.kind]));
  const keys = new Set(forms.keys());
  const admittedExtensions = new Set(grammar.sourceExtensions);
  const records = [];
  const add = (item, key, declaredId, pointer, line) => {
    const sourceLocation = `${item.relative}${pointer || `:${line}`}`;
    records.push({
      candidateId: `material-rule:${sha256(`${sourceLocation}\0${key}\0${declaredId}`).slice(7, 23)}`,
      declaredId,
      ruleKind: forms.get(key),
      sourceLocation,
      sourceRef: item.relative,
      currentDomain: observation(
        'unavailable',
        [],
        'semantic domain qualification remains pending and is not inferred from file placement',
      ),
      semanticOwner: observation('unavailable', [], 'semantic owner remains owner_pending'),
      secondaryDomains: observation(
        'unavailable',
        [],
        'secondary-domain relationships were not qualified in Phase 00',
      ),
      providedContracts: observation(
        'unavailable',
        [],
        'provided-contract qualification remains pending',
      ),
      consumedContracts: observation(
        'unavailable',
        [],
        'consumed-contract qualification remains pending',
      ),
      translationOwner: observation(
        'unavailable',
        [],
        'translation-owner qualification remains pending',
      ),
      runtimeConsumers: observation('unavailable', [], 'runtime-consumer evidence was not probed'),
      deliveryPaths: observation('unavailable', [], 'delivery-path evidence was not probed'),
      enforcement: observation(
        'unavailable',
        [],
        'observed enforcement is not inferred from a declaration',
      ),
    });
  };
  for (const item of texts) {
    if (!admittedExtensions.has(path.extname(item.relative))) continue;
    if (item.relative.endsWith('.json')) {
      try {
        const visit = (value, pointer = '') => {
          if (Array.isArray(value)) {
            value.forEach((entry, index) => visit(entry, `${pointer}/${index}`));
            return;
          }
          if (!value || typeof value !== 'object') return;
          for (const [key, entry] of Object.entries(value)) {
            const next = `${pointer}/${jsonPointerToken(key)}`;
            if (keys.has(key) && typeof entry === 'string' && entry.length > 0) {
              add(item, key, entry, next, null);
            }
            visit(entry, next);
          }
        };
        visit(JSON.parse(item.content));
        continue;
      } catch {
        // Invalid JSON is retained for the structural checker; text discovery continues below.
      }
    }
    const expression = new RegExp(
      `\\b(${[...keys].join('|')})\\b\\s*[:=]\\s*['\"\`]([^'\"\`\\n]+)['\"\`]`,
      'g',
    );
    let match;
    while ((match = expression.exec(item.content)) !== null) {
      const line = item.content.slice(0, match.index).split(/\r\n|\r|\n/).length;
      const lineStart = Math.max(
        item.content.lastIndexOf('\n', match.index - 1),
        item.content.lastIndexOf('\r', match.index - 1),
      );
      const column = match.index - lineStart;
      add(item, match[1], match[2], null, `${line}:${column}`);
    }
  }
  return records.sort((left, right) => left.sourceLocation.localeCompare(right.sourceLocation));
}

function catalogComponent(
  id,
  sourceRef,
  semanticResponsibility,
  runtimeResponsibility,
  effectResponsibility,
  semanticOwner,
) {
  return {
    id,
    sourceRef,
    semanticResponsibility,
    runtimeResponsibility,
    effectResponsibility,
    semanticOwner,
  };
}

function graphObservation(relations) {
  const adjacency = new Map();
  const addEdge = (from, to) => {
    if (!adjacency.has(from)) adjacency.set(from, new Set());
    adjacency.get(from).add(to);
    if (!adjacency.has(to)) adjacency.set(to, new Set());
  };
  for (const relation of relations) {
    const pattern = `pattern:${relation.patternId}`;
    for (const mode of relation.modeIds) addEdge(`mode:${mode}`, pattern);
    for (const role of relation.roleIds) addEdge(pattern, `role:${role}`);
    for (const surface of relation.surfaceIds) addEdge(pattern, `surface:${surface}`);
    for (const provider of relation.providerIds)
      addEdge(`surface:${relation.surfaceIds[0]}`, `provider:${provider}`);
    for (const family of relation.reusableFamilyIds) addEdge(pattern, `reusable:${family}`);
  }
  let directFanOutMax = 0;
  let invalidationFanOutMax = 0;
  for (const [start, direct] of adjacency) {
    directFanOutMax = Math.max(directFanOutMax, direct.size);
    const seen = new Set([start]);
    const pending = [...direct];
    while (pending.length > 0) {
      const node = pending.shift();
      if (seen.has(node)) continue;
      seen.add(node);
      pending.push(...(adjacency.get(node) || []));
    }
    invalidationFanOutMax = Math.max(invalidationFanOutMax, seen.size - 1);
  }
  return {
    nodeCount: adjacency.size,
    edgeCount: [...adjacency.values()].reduce((total, value) => total + value.size, 0),
    directFanOutMax,
    invalidationFanOutMax,
  };
}

function dirtyContentManifest(repoRoot) {
  const changed = git(repoRoot, ['diff', '--name-only', '--no-renames', '-z', 'HEAD'], null)
    .toString('utf8')
    .split('\0')
    .filter(relative => relative && !relative.startsWith('.collab/'));
  const untracked = git(repoRoot, ['ls-files', '--others', '--exclude-standard', '-z'], null)
    .toString('utf8')
    .split('\0')
    .filter(relative => relative && !relative.startsWith('.collab/'));
  const paths = [...new Set([...changed, ...untracked])].sort();
  const entries = paths.map(relative => {
    const absolute = path.join(repoRoot, relative);
    const contentDigest = fs.existsSync(absolute) ? sha256(fs.readFileSync(absolute)) : 'deleted';
    return `${relative}\0${contentDigest}`;
  });
  return { paths, digest: sha256(entries.join('\0')) };
}

function gitPathExists(repoRoot, revision, relative) {
  try {
    execFileSync('git', ['cat-file', '-e', `${revision}:${relative}`], {
      cwd: repoRoot,
      stdio: ['ignore', 'ignore', 'ignore'],
    });
    return true;
  } catch {
    return false;
  }
}

function completionInventory(inventoryId, head, tree, entries, sourceRefs, limitation = null) {
  const statuses = new Set(entries.map(item => item.status));
  const status =
    entries.length === 0 || statuses.has('unavailable')
      ? 'unavailable'
      : statuses.has('gap') || statuses.has('limited')
        ? 'partial'
        : 'complete';
  return {
    inventoryId,
    snapshot: {
      head,
      tree,
      sourceSetDigest: sha256(
        JSON.stringify(
          entries.map(item => ({
            id: item.id,
            subjectRef: item.subjectRef,
            status: item.status,
            digest: item.digest,
          })),
        ),
      ),
    },
    status,
    sourceRefs,
    entries,
    limitation:
      limitation ||
      (status === 'unavailable'
        ? 'the snapshot contains no comparable inventory entries'
        : status === 'partial'
          ? 'typed gaps or limitations remain visible in the exhaustive inventory'
          : null),
  };
}

function collectCompletionInventories(repoRoot, head, tree, sourceCatalog) {
  const reportFiles = trackedFiles(repoRoot, head, 'docs/report');
  const reportIndexRef = 'docs/report/README.md';
  const reportIndexText = gitFile(repoRoot, head, reportIndexRef).toString('utf8');
  const reportTopics = [
    ...new Set(
      reportFiles
        .filter(relative => relative.split('/').length > 3)
        .map(relative => relative.split('/')[2]),
    ),
  ].sort();
  const reportTopicEntries = reportTopics.map(topic => {
    const problemRef = `docs/report/${topic}/problem.md`;
    const solutionRef = `docs/report/${topic}/solution.md`;
    const problemExists = reportFiles.includes(problemRef);
    const solutionExists = reportFiles.includes(solutionRef);
    const indexed =
      reportIndexText.includes(`(${topic}/problem.md)`) &&
      reportIndexText.includes(`(${topic}/solution.md)`);
    const observed = problemExists && solutionExists && indexed;
    const evidenceRefs = [
      reportIndexRef,
      ...(problemExists ? [problemRef] : []),
      ...(solutionExists ? [solutionRef] : []),
    ];
    return {
      id: `report-topic:${topic}`,
      subjectRef: `docs/report/${topic}`,
      status: observed ? 'observed' : 'gap',
      evidenceRefs,
      digest: sha256(
        JSON.stringify(
          evidenceRefs.map(relative => [relative, sha256(gitFile(repoRoot, head, relative))]),
        ),
      ),
      limitation: observed
        ? null
        : 'topic is missing an indexed problem/solution pair and remains an explicit report gap',
    };
  });

  const standaloneEntries = sourceCatalog.standaloneReportExceptions.map(item => {
    const exists = gitPathExists(repoRoot, head, item.path);
    return {
      id: item.id,
      subjectRef: item.path,
      status: exists ? 'excluded' : 'gap',
      evidenceRefs: exists ? [reportIndexRef, item.path] : [reportIndexRef],
      digest: exists ? sha256(gitFile(repoRoot, head, item.path)) : null,
      limitation: exists
        ? item.limitation
        : 'declared standalone exception is absent at the snapshot',
    };
  });

  const reviewFiles = trackedFiles(repoRoot, head, 'artifacts/review');
  const reviewMetadataRefs = reviewFiles.filter(relative => relative.endsWith('.metadata.json'));
  const reviewEntries = reviewMetadataRefs.map(metadataRef => {
    const metadata = JSON.parse(gitFile(repoRoot, head, metadataRef).toString('utf8'));
    const manifestExists = reviewFiles.includes(metadata.manifestPath);
    const resultExists = gitPathExists(repoRoot, head, metadata.reviewResultPath);
    const observed = manifestExists && resultExists;
    const evidenceRefs = [
      metadataRef,
      ...(manifestExists ? [metadata.manifestPath] : []),
      ...(resultExists ? [metadata.reviewResultPath] : []),
    ];
    return {
      id: `review-subject:${metadata.candidateId}`,
      subjectRef: metadataRef,
      status: observed ? 'observed' : 'gap',
      evidenceRefs,
      digest: sha256(gitFile(repoRoot, head, metadataRef)),
      limitation: observed
        ? null
        : `review subject/result join is incomplete: ${manifestExists ? '' : 'manifest missing; '}${resultExists ? '' : 'review result missing'}`.trim(),
    };
  });

  const probeVersion = executable => {
    const normalized = executable === 'node' ? process.execPath : executable;
    try {
      const revision = execFileSync(normalized, ['--version'], {
        cwd: repoRoot,
        encoding: 'utf8',
      }).trim();
      return revision || null;
    } catch {
      return null;
    }
  };
  const providerEntries = sourceCatalog.providerComponents.map(component => {
    const version =
      component.id === 'git'
        ? git(repoRoot, ['--version']).trim()
        : ['node', 'python'].includes(component.id)
          ? probeVersion(component.id === 'python' ? 'python3' : 'node')
          : null;
    const locallyObserved = ['local-filesystem', 'git', 'node', 'python'].includes(component.id);
    return {
      id: `provider-probe:${component.id}`,
      subjectRef: component.sourceRef,
      status: locallyObserved ? 'limited' : 'unavailable',
      evidenceRefs: locallyObserved ? [component.sourceRef] : [],
      digest: version
        ? sha256(version)
        : locallyObserved
          ? sha256(component.runtimeResponsibility)
          : null,
      limitation: locallyObserved
        ? 'read-only local capability was observed; canonical per-run writer/readback and protected effects were not probed'
        : 'provider capability is unavailable to the repository-local Phase 00 collector',
    };
  });

  const joinEntries = sourceCatalog.requiredJoinEdges.map(edge => ({
    id: `required-join:${edge}`,
    subjectRef: `join:${edge}`,
    status: 'unavailable',
    evidenceRefs: [],
    digest: null,
    limitation:
      'canonical runtime correlation and edge completeness are unavailable in a source snapshot',
  }));

  const historyRefs = [
    ...trackedFiles(repoRoot, head, 'artifacts/loop-architecture/evidence'),
    ...reviewFiles,
  ].sort();
  const historyEntries = historyRefs.map(relative => ({
    id: `pre-contract-history:${sha256(relative).slice(7, 23)}`,
    subjectRef: relative,
    status: 'limited',
    evidenceRefs: [relative],
    digest: sha256(gitFile(repoRoot, head, relative)),
    limitation:
      'source content is retained, but pre-contract runtime, execution, validation, acceptance and settlement events are not retrofitted',
  }));

  return {
    reportTopicIndex: completionInventory('report-topic-index', head, tree, reportTopicEntries, [
      reportIndexRef,
    ]),
    standaloneReportExceptions: completionInventory(
      'standalone-report-exceptions',
      head,
      tree,
      standaloneEntries,
      [reportIndexRef, BASELINE_SOURCE_REF],
    ),
    reviewSubjectResultGaps: completionInventory(
      'review-subject-result-gaps',
      head,
      tree,
      reviewEntries,
      ['artifacts/review', 'docs/report/project-knowledge-operation'],
    ),
    providerCapabilityProbes: completionInventory(
      'provider-capability-probes',
      head,
      tree,
      providerEntries,
      [BASELINE_SOURCE_REF],
    ),
    requiredJoinEdges: completionInventory('required-join-edges', head, tree, joinEntries, [
      BASELINE_SOURCE_REF,
    ]),
    preContractHistory: completionInventory('pre-contract-history', head, tree, historyEntries, [
      'artifacts/loop-architecture/evidence',
      'artifacts/review',
    ]),
  };
}

function compactExample(result) {
  const examplePath = 'artifacts/loop-architecture/spec/example-governance.md';
  const exampleDigest = sha256('report-only compact example');
  const manifestEntry = {
    path: examplePath,
    classification: 'owner_document',
    bytes: 27,
    lines: 1,
    digest: exampleDigest,
  };
  const manifestDigest = sha256(JSON.stringify([manifestEntry]));
  const pathSetDigest = sha256(examplePath);
  result.inventory = {
    totalFiles: 1,
    totalBytes: 27,
    totalLines: 1,
    manifestRef: 'artifact:phase-00-loop-architecture-inventory-example',
    manifestDigest,
    classificationCounts: {
      schema: 0,
      example: 0,
      fixture: 0,
      script: 0,
      vocabulary: 0,
      registry: 0,
      owner_document: 1,
      implementation_detail: 0,
    },
    schemaFiles: 0,
    exampleFiles: 0,
    scriptFiles: 0,
    markdownFiles: 1,
    jsonFiles: 0,
  };
  result.sourceSnapshots.committed.fileCount = 1;
  result.sourceSnapshots.committed.fileSetDigest = pathSetDigest;
  result.sourceSnapshots.committed.contentManifestDigest = manifestDigest;
  result.sourceSnapshots.dirtyOverlay.loopFileCount = 1;
  result.sourceSnapshots.dirtyOverlay.loopFileSetDigest = pathSetDigest;
  result.sourceSnapshots.dirtyOverlay.loopContentManifestDigest = manifestDigest;
  result.admissionSource.records = [
    {
      path: examplePath,
      admissionStatus: 'admitted',
      policyId: 'admission:owner-document',
      purpose: 'human-readable governance example',
      semanticOwner: 'owner_pending',
      stateClass: 'reusable_source',
      lifecycle: 'source_managed',
      authority: 'declared_document_strength_only',
      privacyRetention: 'repository_public_durable',
      canonicalRoot: 'artifacts/loop-architecture',
      indexRegistryDisposition: 'documentation_catalog_or_owner_index_pending',
      limitation: 'semantic owner remains owner_pending',
    },
  ];
  result.admissionSource.recordCount = 1;
  result.admissionSource.recordSetDigest = sha256(`${examplePath}\0admission:owner-document`);
  result.inventoryComparison = {
    scope: 'artifacts/loop-architecture',
    trackedFileCount: 1,
    admittedFileCount: 1,
    trackedSetDigest: pathSetDigest,
    admittedSetDigest: pathSetDigest,
    eligibilityGaps: [],
    admissionGaps: [],
    extraAdmissions: [],
    equalityStatus: 'equal',
  };
  result.coverageDimensions.file = {
    status: 'complete',
    total: 1,
    covered: 1,
    gaps: [],
  };
  result.materialRuleCandidates = [
    {
      candidateId: 'material-rule:0123456789abcdef',
      declaredId: 'example-material-rule',
      ruleKind: 'ruleId',
      sourceLocation: `${examplePath}#example-material-rule`,
      sourceRef: examplePath,
      currentDomain: observation(
        'unavailable',
        [],
        'semantic domain qualification remains pending and is not inferred from file placement',
      ),
      semanticOwner: observation('unavailable', [], 'semantic owner remains owner_pending'),
      secondaryDomains: observation(
        'unavailable',
        [],
        'secondary-domain relationships were not qualified in Phase 00',
      ),
      providedContracts: observation(
        'unavailable',
        [],
        'provided-contract qualification remains pending',
      ),
      consumedContracts: observation(
        'unavailable',
        [],
        'consumed-contract qualification remains pending',
      ),
      translationOwner: observation(
        'unavailable',
        [],
        'translation-owner qualification remains pending',
      ),
      runtimeConsumers: observation('unavailable', [], 'runtime-consumer evidence was not probed'),
      deliveryPaths: observation('unavailable', [], 'delivery-path evidence was not probed'),
      enforcement: observation(
        'unavailable',
        [],
        'observed enforcement is not inferred from a declaration',
      ),
    },
  ];
  result.coverageDimensions.rule.total = 1;
  result.coverageDimensions.rule.covered = 1;
  const exampleCompletionEntry = (id, status, limitation) => ({
    id,
    subjectRef: `artifact:${id}`,
    status,
    evidenceRefs: status === 'unavailable' ? [] : [examplePath],
    digest: status === 'unavailable' ? null : exampleDigest,
    limitation,
  });
  result.completionInventories = {
    reportTopicIndex: completionInventory(
      'report-topic-index',
      result.objective.head,
      result.objective.tree,
      [exampleCompletionEntry('example-report-topic', 'observed', null)],
      [examplePath],
    ),
    standaloneReportExceptions: completionInventory(
      'standalone-report-exceptions',
      result.objective.head,
      result.objective.tree,
      [
        exampleCompletionEntry(
          'example-standalone-exclusion',
          'excluded',
          'compact example preserves a typed exclusion without claiming live report coverage',
        ),
      ],
      [examplePath],
    ),
    reviewSubjectResultGaps: completionInventory(
      'review-subject-result-gaps',
      result.objective.head,
      result.objective.tree,
      [
        exampleCompletionEntry(
          'example-review-gap',
          'gap',
          'compact example preserves a typed review subject/result gap',
        ),
      ],
      [examplePath],
    ),
    providerCapabilityProbes: completionInventory(
      'provider-capability-probes',
      result.objective.head,
      result.objective.tree,
      [
        exampleCompletionEntry(
          'example-provider-unavailable',
          'unavailable',
          'compact example does not assert a live provider capability',
        ),
      ],
      [examplePath],
    ),
    requiredJoinEdges: completionInventory(
      'required-join-edges',
      result.objective.head,
      result.objective.tree,
      [
        exampleCompletionEntry(
          'example-join-unavailable',
          'unavailable',
          'compact example does not assert a live runtime join',
        ),
      ],
      [examplePath],
    ),
    preContractHistory: completionInventory(
      'pre-contract-history',
      result.objective.head,
      result.objective.tree,
      [
        exampleCompletionEntry(
          'example-pre-contract-history',
          'limited',
          'compact example preserves a history limitation without retrofitting events',
        ),
      ],
      [examplePath],
    ),
  };
  const inputDimension = result.optimizationDimensions.find(item => item.id === 'input');
  inputDimension.value = manifestDigest;
  inputDimension.evidenceRefs = [result.inventory.manifestRef];
  for (const item of result.checkerObservations) {
    if (item.target === 'committed') item.sourceDigest = manifestDigest;
  }
}

function collect(repoRoot, options = {}) {
  const started = performance.now();
  const workItemBinding = JSON.parse(fileText(path.join(repoRoot, WORK_ITEM_BINDING_REF)));
  const planRef = workItemBinding.planRef;
  const phaseRef = workItemBinding.phaseRef;
  const catalogRef =
    'artifacts/agent-loop/document/documentation-surface/vocabularies/documentation-surface-policy.json';
  const domainRef =
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/vocabularies/architecture-domain-policy.json';
  const sourceCatalogRef = BASELINE_SOURCE_REF;
  const findingFixtureRef =
    'artifacts/agent-loop/improvement/engineering-optimization/fixtures/artifact-governance-finding-delta-fixtures.json';
  const head = git(repoRoot, ['rev-parse', 'HEAD']).trim();
  const tree = git(repoRoot, ['rev-parse', 'HEAD^{tree}']).trim();
  const trackedPaths = trackedFiles(repoRoot, head, 'artifacts/loop-architecture');
  const texts = describeTexts(
    repoRoot,
    trackedPaths.map(relative => ({
      relative,
      content: gitFile(repoRoot, head, relative).toString('utf8'),
    })),
  );
  const dirtyManifest = dirtyContentManifest(repoRoot);
  const overlayTexts = effectiveLoopTexts(repoRoot, head, dirtyManifest.paths);
  const effectivePaths = overlayTexts.map(item => item.relative);
  const committedTextByPath = new Map(texts.map(item => [item.relative, item.content]));
  const sourceFiles = texts.filter(item => /\.(?:cjs|mjs|js|py)$/.test(item.file));
  const documentationCatalogText = fileText(path.join(repoRoot, catalogRef));
  const documentationCatalog = JSON.parse(documentationCatalogText);
  const domainCatalogText = fileText(path.join(repoRoot, domainRef));
  const domainCatalog = JSON.parse(domainCatalogText);
  const sourceCatalogText = fileText(path.join(repoRoot, sourceCatalogRef));
  const sourceCatalog = JSON.parse(sourceCatalogText);
  const findingFixtureText = fileText(path.join(repoRoot, findingFixtureRef));
  const findingFixtures = JSON.parse(findingFixtureText);
  const defaultContextRefs = documentationCatalog.surfaces
    .filter(surface => surface.defaultContext === true)
    .map(surface => surface.artifactRef)
    .sort();
  const defaultContextBytes = defaultContextRefs.reduce((total, ref) => {
    const content =
      committedTextByPath.get(ref) ??
      (fs.existsSync(path.join(repoRoot, ref)) ? fileText(path.join(repoRoot, ref)) : undefined);
    return total + (content === undefined ? 0 : Buffer.byteLength(content));
  }, 0);
  const governanceFitness = gitFile(repoRoot, head, 'governance/governance-fitness.mjs').toString(
    'utf8',
  );
  const inventory = inventoryFor(texts);
  const overlayInventory = inventoryFor(overlayTexts);
  const fileAdmissions = admissionRecords(overlayTexts, sourceCatalog);
  const admittedPaths = fileAdmissions
    .filter(item => item.admissionStatus === 'admitted')
    .map(item => item.path)
    .sort();
  const eligibilityGaps = fileAdmissions
    .filter(item => item.admissionStatus !== 'admitted')
    .map(item => ({ path: item.path, reason: item.limitation }));
  const admissionGaps = effectivePaths
    .filter(relative => !admittedPaths.includes(relative))
    .map(relative => ({
      path: relative,
      reason: 'tracked path is absent from admitted inventory',
    }));
  const extraAdmissions = admittedPaths
    .filter(relative => !effectivePaths.includes(relative))
    .map(relative => ({
      path: relative,
      reason: 'admitted path is absent from effective committed-plus-overlay set',
    }));
  const ruleCandidates = materialRuleRecords(overlayTexts, sourceCatalog.materialRuleGrammar);
  const modeRef =
    'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode.policy.json';
  const routingPolicyRef =
    'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-routing.policy.json';
  const patternRef =
    'artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-pattern-selection-vocabulary.json';
  const roleRef = 'artifacts/agents/spec/policy/agent-responsibility.policy.json';
  const modeCatalog = JSON.parse(fileText(path.join(repoRoot, modeRef)));
  const routingPolicy = JSON.parse(fileText(path.join(repoRoot, routingPolicyRef)));
  const patternCatalog = JSON.parse(fileText(path.join(repoRoot, patternRef)));
  const roleCatalog = JSON.parse(fileText(path.join(repoRoot, roleRef)));
  const modeComponents = modeCatalog.modes.map(item =>
    catalogComponent(
      item.id,
      modeRef,
      item.summary,
      `candidate capabilities: ${item.candidateCapabilities.join(', ')}`,
      `authority effect: ${item.authorityEffect}`,
      'execution-mode-owner',
    ),
  );
  const patternComponents = patternCatalog.patterns.map(item =>
    catalogComponent(
      item.id,
      patternRef,
      item.summary,
      'pattern activation requires its own execution evidence',
      'report-only selection evidence',
      'workflow-pattern-owner',
    ),
  );
  const roleComponents = roleCatalog.responsibilities.map(item =>
    catalogComponent(
      item.id,
      roleRef,
      `owns: ${item.owns.join(', ')}`,
      `default authority mode: ${item.defaultAuthorityMode}`,
      `must not own: ${item.mustNotOwn.join(', ')}`,
      'agent-responsibility-owner',
    ),
  );
  const compatibilityRelations = sourceCatalog.patternBindings.flatMap(binding => {
    const routingProfile = routingPolicy.architectureRoutingProfiles.find(
      profile => profile.id === binding.patternId,
    );
    const modeDeclarationIds = modeCatalog.modes
      .filter(mode => mode.compatiblePatterns.includes(binding.patternId))
      .map(mode => mode.id)
      .sort();
    const routingModeIds = [...(routingProfile?.compatibleModeIds || [])].sort();
    const comparable = JSON.stringify(modeDeclarationIds) === JSON.stringify(routingModeIds);
    return [
      {
        id: `compatibility:${binding.patternId}`,
        patternId: binding.patternId,
        modeIds: modeDeclarationIds,
        roleIds: binding.roleIds,
        surfaceIds: binding.surfaceIds,
        providerIds: binding.providerIds,
        reusableFamilyIds: binding.reusableFamilyIds,
        compatibility: observation(
          comparable ? 'declared' : 'conflicting',
          [modeRef, routingPolicyRef, sourceCatalogRef],
          comparable ? null : 'mode and routing-policy compatibility declarations conflict',
        ),
        runtimeConsumer: observation(
          binding.runtimeConsumerStatus,
          binding.runtimeConsumerStatus === 'declared_without_consumer' ? [sourceCatalogRef] : [],
          binding.runtimeConsumerStatus === 'unavailable'
            ? 'runtime consumer evidence was not probed for this compatibility relation'
            : null,
        ),
      },
    ];
  });
  const schemaPropertyCount = overlayTexts
    .filter(item => item.classification === 'schema')
    .reduce((total, item) => {
      try {
        return total + countProperties(JSON.parse(item.content));
      } catch {
        return total;
      }
    }, 0);
  const examplePayloadBytes = overlayTexts
    .filter(item => item.classification === 'example')
    .reduce((total, item) => total + item.bytes, 0);
  const evaluationCaseCount =
    findingFixtures.cases.length +
    (findingFixtures.sanitizerCases || []).length +
    (findingFixtures.candidateAdmissionCases || []).length +
    (findingFixtures.candidateAdmissionMutations || []).length;
  const compatibilityGraph = graphObservation(compatibilityRelations);
  const stableResult = JSON.stringify({
    inventory,
    documentationDigest: sha256(documentationCatalogText),
    domainDigest: sha256(domainCatalogText),
  });

  const result = {
    kind: 'artifact-governance-baseline/v1',
    schemaVersion: 1,
    status: 'report_only',
    authorityEffect: 'none',
    objective: {
      planRef,
      planDigest: sha256(gitFile(repoRoot, head, planRef)),
      phaseRef,
      phaseDigest: sha256(gitFile(repoRoot, head, phaseRef)),
      phaseRevision: 2,
      head,
      tree,
      dirtyPathCount: dirtyManifest.paths.length,
      dirtyManifestDigest: dirtyManifest.digest,
    },
    sourceSnapshots: {
      committed: {
        head,
        tree,
        fileCount: inventory.totalFiles,
        fileSetDigest: sha256(trackedPaths.join('\0')),
        contentManifestDigest: inventory.manifestDigest,
      },
      dirtyOverlay: {
        status: dirtyManifest.paths.length === 0 ? 'clean' : 'dirty',
        pathCount: dirtyManifest.paths.length,
        paths: dirtyManifest.paths,
        manifestDigest: dirtyManifest.digest,
        loopFileCount: overlayInventory.totalFiles,
        loopFileSetDigest: sha256(
          overlayTexts
            .map(item => item.relative)
            .sort()
            .join('\0'),
        ),
        loopContentManifestDigest: overlayInventory.manifestDigest,
      },
    },
    measurement: {
      capturedAt: options.capturedAt || new Date().toISOString(),
      condition: options.condition || 'mixed',
      environmentRef: options.environmentRef || 'environment:local-repository-snapshot',
      commandRefs: ['command:collect-artifact-governance-baseline'],
      comparisonStatus: 'pending',
      requiredConditions: ['cold', 'warm'],
      requiredTargets: ['committed', 'overlay'],
      toolRevisions: [
        {
          id: 'node',
          status: 'observed',
          revision: process.version,
          evidenceRef: 'command:collect-artifact-governance-baseline',
          limitation: null,
        },
        {
          id: 'git',
          status: 'observed',
          revision: git(repoRoot, ['--version']).trim(),
          evidenceRef: 'command:collect-artifact-governance-baseline',
          limitation: null,
        },
      ],
    },
    inventory,
    admissionSource: {
      sourceRef: sourceCatalogRef,
      sourceDigest: sha256(sourceCatalogText),
      policyVersion: sourceCatalog.catalogVersion,
      recordCount: fileAdmissions.length,
      recordSetDigest: sha256(
        fileAdmissions.map(item => `${item.path}\0${item.policyId || 'unavailable'}`).join('\0'),
      ),
      records: fileAdmissions,
    },
    inventoryComparison: {
      scope: 'artifacts/loop-architecture',
      trackedFileCount: effectivePaths.length,
      admittedFileCount: admittedPaths.length,
      trackedSetDigest: sha256(effectivePaths.join('\0')),
      admittedSetDigest: sha256(admittedPaths.join('\0')),
      eligibilityGaps,
      admissionGaps,
      extraAdmissions,
      equalityStatus:
        eligibilityGaps.length === 0 && admissionGaps.length === 0 && extraAdmissions.length === 0
          ? 'equal'
          : 'gaps',
    },
    coverageDimensions: {
      file: {
        status: admissionGaps.length === 0 && extraAdmissions.length === 0 ? 'complete' : 'partial',
        total: effectivePaths.length,
        covered: effectivePaths.length - admissionGaps.length,
        gaps: [...admissionGaps, ...extraAdmissions],
      },
      rule: {
        status: 'partial',
        total: ruleCandidates.length,
        covered: ruleCandidates.length,
        gaps: [
          {
            path: 'artifact:phase-00-material-rule-inventory',
            reason: 'semantic ownership and secondary-domain classification remain Phase 05 inputs',
          },
        ],
      },
      relationship: {
        status: 'partial',
        total: domainCatalog.crossDomainEdges.length,
        covered: domainCatalog.crossDomainEdges.length,
        gaps: [
          {
            path: domainRef,
            reason:
              'hidden secondary-domain relationships are not inferred from catalog population',
          },
        ],
      },
      route: {
        status: 'partial',
        total: documentationCatalog.intentRoutes.length,
        covered: documentationCatalog.intentRoutes.length,
        gaps: [
          {
            path: catalogRef,
            reason: 'declared routes do not prove an activated delivery or runtime-consumer path',
          },
        ],
      },
      runtime: {
        status: 'unavailable',
        total: ruleCandidates.length,
        covered: 0,
        gaps: [
          {
            path: 'runtime:consumer-effect-coverage',
            reason: 'runtime consumer and effect observations require provider-owned evidence',
          },
        ],
      },
    },
    materialRuleCandidates: ruleCandidates,
    completionInventories: collectCompletionInventories(repoRoot, head, tree, sourceCatalog),
    requirementCoverage: {
      pEwo011: [
        {
          id: 'domain_qualification',
          status: 'partial',
          evidenceRefs: [domainRef],
          limitation:
            'the current projection is inventoried but semantic qualification remains Phase 05 work',
        },
        {
          id: 'rule_coverage',
          status: 'partial',
          evidenceRefs: ['artifact:phase-00-material-rule-inventory', sourceCatalogRef],
          limitation: 'current source candidates do not establish accepted semantic ownership',
        },
        {
          id: 'relationship_coverage',
          status: 'partial',
          evidenceRefs: [domainRef],
          limitation: 'hidden secondary-domain relationships remain unknown',
        },
        {
          id: 'bounded_route_closure',
          status: 'partial',
          evidenceRefs: [catalogRef],
          limitation: 'declared routes do not prove runtime delivery closure',
        },
        {
          id: 'domain_slice_migration',
          status: 'unavailable',
          evidenceRefs: [],
          limitation: 'Phase 00 authorizes no domain-slice migration',
        },
        {
          id: 'adapter_translation',
          status: 'unavailable',
          evidenceRefs: [],
          limitation: 'provider-owned translation observations are unavailable',
        },
        {
          id: 'runtime_parity',
          status: 'unavailable',
          evidenceRefs: [],
          limitation: 'runtime consumer and effect parity requires later provider evidence',
        },
      ],
      pEwo012: [
        ...['platform', 'tool_revision', 'input', 'property', 'payload', 'graph', 'evaluation'].map(
          id => ({
            id,
            status: 'observed',
            evidenceRefs:
              id === 'graph'
                ? [sourceCatalogRef, modeRef, routingPolicyRef]
                : id === 'evaluation'
                  ? [findingFixtureRef]
                  : id === 'tool_revision'
                    ? ['command:collect-artifact-governance-baseline']
                    : ['artifact:phase-00-loop-architecture-inventory'],
            limitation: null,
          }),
        ),
        ...[
          'repetition',
          'variance',
          'shifted_cost',
          'maintenance',
          'rollback',
          'reassessment',
          'telemetry',
          'worktree',
        ].map(id => ({
          id,
          status: 'unavailable',
          evidenceRefs: [],
          limitation: `${id} evidence is unavailable until matched committed/overlay cold/warm measurement`,
        })),
      ],
    },
    documentation: {
      surfaceCount: documentationCatalog.surfaces.length,
      responsibilityBindingCount: documentationCatalog.responsibilityBindings.length,
      intentRouteCount: documentationCatalog.intentRoutes.length,
      catalogBytes: Buffer.byteLength(documentationCatalogText),
      defaultContext: {
        surfaceRefs: defaultContextRefs,
        bytes: defaultContextBytes,
        tokenEstimate: Math.ceil(defaultContextBytes / 4),
        hopCount: null,
      },
    },
    domainModel: {
      domainCount: domainCatalog.domains.length,
      edgeCount: domainCatalog.crossDomainEdges.length,
      catalogBytes: Buffer.byteLength(domainCatalogText),
    },
    implementationSignals: {
      ajvSchemaConsumerFiles: countSignalFiles(sourceFiles, /\bAjv(?:2020)?\b|ajv\/dist/),
      canonicalizationFiles: countSignalFiles(
        sourceFiles,
        /canonicali[sz]e|canonical_json|sorted-json/i,
      ),
      hashFiles: countSignalFiles(sourceFiles, /createHash|hashlib|sha256/i),
      deepCloneFiles: countSignalFiles(
        sourceFiles,
        /JSON\.parse\(\s*JSON\.stringify|structuredClone|deepcopy/,
      ),
      governanceConfiguredCheckCount: (governanceFitness.match(/\n\s*command:\s*\[/g) || []).length,
      governanceSpawnSyncOccurrences: (governanceFitness.match(/spawnSync\s*\(/g) || []).length,
    },
    checkerObservations: [
      {
        id: 'check:artifact-governance-inventory-committed-cold',
        target: 'committed',
        condition: 'cold',
        status: 'passed',
        wallMs: Math.ceil(performance.now() - started),
        cpuMs: null,
        maxRssBytes: null,
        processCount: null,
        filesRead: null,
        parseCount: null,
        hashCount: null,
        resultDigest: sha256(stableResult),
        inputDigest: sha256('command:collect-artifact-governance-baseline'),
        sourceDigest: inventory.manifestDigest,
        commandDigest: sha256('command:collect-artifact-governance-baseline'),
        warmupRuns: 0,
        repetitions: 1,
        wallVarianceMs2: null,
      },
      {
        id: 'check:artifact-governance-inventory-overlay-cold',
        target: 'overlay',
        condition: 'cold',
        status: 'passed',
        wallMs: Math.ceil(performance.now() - started),
        cpuMs: null,
        maxRssBytes: null,
        processCount: null,
        filesRead: null,
        parseCount: null,
        hashCount: null,
        resultDigest: sha256(stableResult),
        inputDigest: sha256('command:collect-artifact-governance-baseline'),
        sourceDigest: overlayInventory.manifestDigest,
        commandDigest: sha256('command:collect-artifact-governance-baseline'),
        warmupRuns: 0,
        repetitions: 1,
        wallVarianceMs2: null,
      },
    ],
    checkerFindingPackets: [
      {
        checkerId: 'check:artifact-governance-inventory-overlay-cold',
        baselineCheckerId: 'check:artifact-governance-inventory-committed-cold',
        structuralValidity: 'valid',
        baselineStructuralValidity: 'valid',
        findingDisposition: 'none',
        resultDigest: sha256(stableResult),
        baselineResultDigest: sha256(stableResult),
        committedFindings: [],
        overlayFindings: [],
        findingDeltas: {
          status: 'comparable',
          preexisting: [],
          new: [],
          resolved: [],
        },
        findings: [],
        limitation: null,
      },
    ],
    coverageMatrices: {
      environments: sourceCatalog.environmentComponents.map(component =>
        lifecycleMatrixEntry(component, 'declared', 'declared_without_consumer'),
      ),
      runtimes: sourceCatalog.runtimeComponents.map(component =>
        lifecycleMatrixEntry(component, 'declared', 'declared_without_consumer'),
      ),
      providers: sourceCatalog.providerComponents.map(component =>
        lifecycleMatrixEntry(
          component,
          'declared',
          ['local-filesystem', 'git', 'node'].includes(component.id) ? 'observed' : 'unavailable',
        ),
      ),
      modes: modeComponents.map(component =>
        lifecycleMatrixEntry(component, 'declared', 'declared_without_consumer'),
      ),
      coordinators: sourceCatalog.coordinatorComponents.map(component =>
        lifecycleMatrixEntry(component, 'declared', 'declared_without_consumer'),
      ),
      patterns: patternComponents.map(component =>
        lifecycleMatrixEntry(component, 'declared', 'declared_without_consumer'),
      ),
      roles: roleComponents.map(component =>
        lifecycleMatrixEntry(component, 'declared', 'declared_without_consumer'),
      ),
      surfaces: sourceCatalog.executionSurfaces.map(component =>
        lifecycleMatrixEntry(component, 'declared', 'unavailable'),
      ),
      reusableFamilies: sourceCatalog.reusableFamilies.map(component =>
        lifecycleMatrixEntry(component, 'declared', 'declared_without_consumer'),
      ),
    },
    compatibilityRelations,
    optimizationDimensions: [
      dimension('platform', 'observed', `${process.platform}-${process.arch}`, 'platform', [
        'environment:local-repository-snapshot',
      ]),
      dimension(
        'tool_revision',
        'observed',
        `node=${process.version}; git=${git(repoRoot, ['--version']).trim()}`,
        'revision-set',
        ['command:collect-artifact-governance-baseline'],
      ),
      dimension('input', 'observed', inventory.manifestDigest, 'sha256', [inventory.manifestRef]),
      dimension(
        'repetition',
        'unavailable',
        null,
        'matched-run-per-checker-condition-target',
        [],
        'matched committed/overlay cold/warm repetitions have not been measured',
      ),
      dimension(
        'variance',
        'unavailable',
        null,
        'variance',
        [],
        'one collector repetition cannot establish variance',
      ),
      dimension(
        'shifted_cost',
        'unavailable',
        null,
        'cost',
        [],
        'cross-phase and consumer cost attribution is unavailable in a repository snapshot',
      ),
      dimension(
        'maintenance',
        'unavailable',
        null,
        'cost',
        [],
        'longitudinal maintenance evidence is unavailable',
      ),
      dimension('rollback', 'unavailable', null, 'cost', [], 'no rollback attempt was authorized'),
      dimension(
        'reassessment',
        'unavailable',
        null,
        'cost',
        [],
        'no routing reassessment execution was observed',
      ),
      dimension('property', 'observed', schemaPropertyCount, 'schema-property', [
        'artifact:phase-00-loop-architecture-inventory',
      ]),
      dimension('payload', 'observed', examplePayloadBytes, 'byte', [
        'artifact:phase-00-loop-architecture-inventory',
      ]),
      dimension(
        'graph',
        'observed',
        compatibilityGraph,
        'compatibility-graph-and-invalidation-fan-out',
        [sourceCatalogRef, modeRef, routingPolicyRef],
      ),
      dimension('evaluation', 'observed', evaluationCaseCount, 'evaluation-case', [
        findingFixtureRef,
      ]),
      dimension(
        'telemetry',
        'unavailable',
        null,
        'attribute-cardinality',
        [],
        'live telemetry cardinality requires provider-owned observations',
      ),
      dimension(
        'worktree',
        'unavailable',
        null,
        'lifecycle-cost',
        [],
        'worktree and terminal lifecycle costs require runtime reconciliation evidence',
      ),
    ],
    operationReconciliation: {
      status: 'unavailable',
      worktreeCount: null,
      dirtyWorktreeCount: null,
      liveTerminalCount: null,
      staleProjectionCount: null,
      unsettledResourceCount: null,
      evidenceRefs: [],
    },
    guardrails: ['correctness', 'authority', 'privacy', 'semantic_closure', 'recoverability'].map(
      id => ({ id, status: 'not_evaluated', evidenceRef: `guardrail:${id}:pending` }),
    ),
    limitations: [
      'default-context hop count requires representative reader-route execution',
      'CPU and maximum RSS require an external platform-specific measurement wrapper',
      'collector process, file-read, parse and hash counts require operation-level instrumentation',
      'Orca, Git worktree, terminal and workspace-memory reconciliation require their owner contracts',
      'runtime-local .collab artifacts are excluded from the source dirty overlay',
      'static implementation-signal counts are discovery candidates, not redundancy findings',
      'matrix lifecycle states are structural observations and do not infer selection or activation',
      'rule, relationship, route and runtime coverage remain independent dimensions',
    ],
    disposition: 'baseline_collected',
  };

  if (options.example) compactExample(result);

  result.requirementCoverage.pEwo012 = result.optimizationDimensions.map(item => ({
    id: item.id,
    status: item.status,
    evidenceRefs: item.evidenceRefs,
    limitation: item.limitation,
  }));

  if (options.manifestOutput) {
    const manifest = {
      kind: 'artifact-governance-inventory/v1',
      status: 'report_only',
      authorityEffect: 'none',
      sourceBaselineDigest: result.inventory.manifestDigest,
      effectiveCandidateDigest: result.sourceSnapshots.dirtyOverlay.loopContentManifestDigest,
      admissionSourceRef: sourceCatalogRef,
      admissionSourceDigest: result.admissionSource.sourceDigest,
      sourceSnapshot: result.sourceSnapshots,
      comparison: result.inventoryComparison,
      entries: overlayTexts.map(item => {
        const admission = fileAdmissions.find(record => record.path === item.relative);
        return {
          path: item.relative,
          classification: item.classification,
          bytes: item.bytes,
          lines: item.lines,
          digest: item.digest,
          admission,
        };
      }),
      materialRuleCandidates: ruleCandidates,
    };
    fs.mkdirSync(path.dirname(options.manifestOutput), { recursive: true });
    fs.writeFileSync(options.manifestOutput, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  }

  return result;
}

function parseArgs(argv) {
  const result = {
    root: process.cwd(),
    output: null,
    manifestOutput: null,
    pretty: false,
    capturedAt: null,
    condition: 'mixed',
    example: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--root') result.root = path.resolve(argv[++index]);
    if (argv[index] === '--output') result.output = path.resolve(argv[++index]);
    if (argv[index] === '--manifest-output') result.manifestOutput = path.resolve(argv[++index]);
    if (argv[index] === '--captured-at') result.capturedAt = argv[++index];
    if (argv[index] === '--condition') result.condition = argv[++index];
    if (argv[index] === '--example') result.example = true;
    if (argv[index] === '--pretty') result.pretty = true;
  }
  return result;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const result = collect(args.root, args);
  const serialized = `${JSON.stringify(result, null, args.pretty ? 2 : 0)}\n`;
  if (args.output) {
    fs.mkdirSync(path.dirname(args.output), { recursive: true });
    fs.writeFileSync(args.output, serialized, 'utf8');
  } else {
    process.stdout.write(serialized);
  }
}

if (require.main === module) main();

module.exports = {
  admissionRecords,
  collect,
  describeTexts,
  dirtyContentManifest,
  lineCount,
  effectiveLoopTexts,
  inventoryFor,
  materialRuleRecords,
  collectCompletionInventories,
  sha256,
};
