#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const { canonicalDigest } = require('./collect_artifact_portfolio.cjs');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../../..');
const OUTPUT_PATH = path.join(
  PACKAGE_ROOT,
  'examples/artifact-semantic-consumer-graph.current.json',
);
const SNAPSHOT_PATH = path.join(PACKAGE_ROOT, 'examples/artifact-portfolio.current.snapshot.json');
const ADAPTER_CATALOG_PATH = path.join(
  PACKAGE_ROOT,
  'vocabularies/artifact-semantic-graph-adapter-policy.json',
);
const SNAPSHOT_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/examples/artifact-portfolio.current.snapshot.json';
const ADAPTER_CATALOG_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-semantic-graph-adapter-policy.json';
const OPERATIONS = ['create', 'improve', 'split', 'merge', 'retire', 'remove', 'retain'];

function sha256(buffer) {
  return `sha256:${crypto.createHash('sha256').update(buffer).digest('hex')}`;
}

function sourceDigest(sourceRef) {
  const absolute = path.resolve(REPO_ROOT, sourceRef);
  return absolute.startsWith(REPO_ROOT) && fs.existsSync(absolute) && fs.statSync(absolute).isFile()
    ? sha256(fs.readFileSync(absolute))
    : null;
}

function edgeId(parts) {
  return `edge:${crypto.createHash('sha256').update(parts.join('\0')).digest('hex').slice(0, 24)}`;
}

function classifyAdapter(sourceRef) {
  if (/\/(registry|registries|vocabularies)\//.test(sourceRef))
    return {
      adapterId: 'adapter:registry-binding/v1',
      evidenceClass: 'declared',
      relation: 'registers',
    };
  if (/\/schemas\/.*\.json$/.test(sourceRef))
    return {
      adapterId: 'adapter:json-schema-ref/v1',
      evidenceClass: 'statically_derived',
      relation: 'validates',
    };
  if (sourceRef.endsWith('.md'))
    return {
      adapterId: 'adapter:markdown-link/v1',
      evidenceClass: 'statically_derived',
      relation: 'documents',
    };
  if (/\.(?:js|cjs|mjs|ts|tsx|py)$/.test(sourceRef))
    return {
      adapterId: 'adapter:source-import/v1',
      evidenceClass: 'statically_derived',
      relation: 'consumes',
    };
  return {
    adapterId: 'adapter:repository-path-reference/v1',
    evidenceClass: 'statically_derived',
    relation: 'references',
  };
}

function stronglyConnectedComponents(artifactIds, edges) {
  const adjacency = new Map(artifactIds.map(id => [id, []]));
  for (const edge of edges) {
    if (adjacency.has(edge.fromNodeId) && adjacency.has(edge.toNodeId))
      adjacency.get(edge.fromNodeId).push(edge.toNodeId);
  }
  let cursor = 0;
  const indices = new Map();
  const low = new Map();
  const stack = [];
  const onStack = new Set();
  const components = [];
  const visit = node => {
    indices.set(node, cursor);
    low.set(node, cursor);
    cursor += 1;
    stack.push(node);
    onStack.add(node);
    for (const next of adjacency.get(node) || []) {
      if (!indices.has(next)) {
        visit(next);
        low.set(node, Math.min(low.get(node), low.get(next)));
      } else if (onStack.has(next)) {
        low.set(node, Math.min(low.get(node), indices.get(next)));
      }
    }
    if (low.get(node) === indices.get(node)) {
      const component = [];
      let member;
      do {
        member = stack.pop();
        onStack.delete(member);
        component.push(member);
      } while (member !== node);
      if (component.length > 1) components.push(component.sort());
    }
  };
  for (const node of artifactIds) if (!indices.has(node)) visit(node);
  return components.sort((left, right) => left[0].localeCompare(right[0]));
}

function buildGraph(options = {}) {
  const snapshot = options.snapshot || JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
  const adapterCatalog =
    options.adapterCatalog || JSON.parse(fs.readFileSync(ADAPTER_CATALOG_PATH, 'utf8'));
  const nodes = new Map();
  const edges = new Map();
  const addNode = node => {
    if (!nodes.has(node.nodeId)) nodes.set(node.nodeId, node);
  };
  const addEdge = edge => {
    const key = [
      edge.fromNodeId,
      edge.toNodeId,
      edge.relation,
      edge.adapterId,
      edge.sourceRef,
    ].join('\0');
    if (!edges.has(key)) edges.set(key, { edgeId: edgeId(key.split('\0')), ...edge });
  };

  for (const artifact of snapshot.artifacts) {
    addNode({
      nodeId: artifact.artifactId,
      nodeType: 'artifact',
      sourceRef: artifact.sourceRef,
      sourceDigest: artifact.entryDigest,
      state: 'active',
    });
  }
  const artifactsById = new Map(
    snapshot.artifacts.map(artifact => [artifact.artifactId, artifact]),
  );
  for (const edge of snapshot.edges) {
    const source = artifactsById.get(edge.fromArtifactId);
    if (!source) continue;
    addEdge({
      fromNodeId: edge.fromArtifactId,
      toNodeId: edge.toArtifactId,
      relation: 'depends_on',
      adapterId: 'adapter:repository-path-reference/v1',
      evidenceClass: 'statically_derived',
      sourceRef: source.sourceRef,
      sourceDigest: source.entryDigest,
      observedRevision: snapshot.observedRevision.headCommit,
      lifecycleState: 'active',
      limitations: ['Derived from a bounded literal repository reference.'],
    });
  }
  for (const artifact of snapshot.artifacts) {
    for (const consumerRef of artifact.consumerRefs) {
      const consumerArtifact = snapshot.artifacts.find(
        candidate =>
          consumerRef === candidate.sourceRef ||
          consumerRef === candidate.contentRoot ||
          consumerRef.startsWith(`${candidate.contentRoot}/`),
      );
      const fromNodeId = consumerArtifact
        ? consumerArtifact.artifactId
        : `repository-file:${consumerRef}`;
      if (!consumerArtifact) {
        addNode({
          nodeId: fromNodeId,
          nodeType: 'repository_file',
          sourceRef: consumerRef,
          sourceDigest: sourceDigest(consumerRef),
          state: sourceDigest(consumerRef) ? 'active' : 'unknown',
        });
      }
      if (fromNodeId === artifact.artifactId) continue;
      const adapter = classifyAdapter(consumerRef);
      const digest = sourceDigest(consumerRef) || consumerArtifact?.entryDigest;
      if (!digest) continue;
      addEdge({
        fromNodeId,
        toNodeId: artifact.artifactId,
        relation: adapter.relation,
        adapterId: adapter.adapterId,
        evidenceClass: adapter.evidenceClass,
        sourceRef: consumerRef,
        sourceDigest: digest,
        observedRevision: snapshot.observedRevision.headCommit,
        lifecycleState: 'active',
        limitations: [
          'Edge meaning is bounded by the source adapter and requires owner/runtime corroboration.',
        ],
      });
    }
    if (artifact.ownerEvidence === 'declared') {
      const ownerNodeId = `owner-node:${artifact.ownerRef}`;
      addNode({
        nodeId: ownerNodeId,
        nodeType: 'owner',
        sourceRef: artifact.ownerRef,
        sourceDigest: null,
        state: 'active',
      });
      addEdge({
        fromNodeId: artifact.artifactId,
        toNodeId: ownerNodeId,
        relation: 'owned_by',
        adapterId: 'adapter:owner-attestation/v1',
        evidenceClass: 'owner_attested',
        sourceRef: artifact.sourceRef,
        sourceDigest: artifact.entryDigest,
        observedRevision: snapshot.observedRevision.headCommit,
        lifecycleState: 'active',
        limitations: ['Declared reusable stewardship is not a current effect assignment.'],
      });
    }
  }

  const edgeRows = [...edges.values()].sort((left, right) =>
    left.edgeId.localeCompare(right.edgeId),
  );
  const artifactRows = snapshot.artifacts;
  const declaredOwnerCount = artifactRows.filter(
    artifact => artifact.ownerEvidence === 'declared',
  ).length;
  const adapterCoverage = adapterCatalog.adapters.map(adapter => {
    let completeness = 'complete';
    const limitations = [];
    if (adapter.adapterId === 'adapter:owner-attestation/v1') {
      completeness = declaredOwnerCount === artifactRows.length ? 'complete' : 'partial';
      limitations.push(
        `${artifactRows.length - declaredOwnerCount} artifact(s) lack an explicit declared owner.`,
      );
    }
    if (adapter.adapterId === 'adapter:runtime-lineage/v1') {
      completeness = 'unavailable';
      limitations.push('No repository-contained runtime lineage population was selected.');
    }
    if (adapter.adapterId === 'adapter:worktree-settlement/v1') {
      completeness = 'unavailable';
      limitations.push('Mutable worktree settlement is outside the reusable graph snapshot.');
    }
    return {
      adapterId: adapter.adapterId,
      completeness,
      observedEdgeCount: edgeRows.filter(edge => edge.adapterId === adapter.adapterId).length,
      requiredOperations: adapter.requiredOperations,
      limitations,
    };
  });
  const coverageByAdapter = new Map(adapterCoverage.map(row => [row.adapterId, row]));
  const targetClosures = artifactRows.map(artifact => {
    const inbound = edgeRows.filter(
      edge => edge.toNodeId === artifact.artifactId && edge.relation !== 'owned_by',
    );
    return {
      artifactId: artifact.artifactId,
      activeConsumerCount: new Set(inbound.map(edge => edge.fromNodeId)).size,
      unresolvedInboundEdgeCount: inbound.filter(edge =>
        ['unknown', 'stale'].includes(edge.lifecycleState),
      ).length,
      operations: OPERATIONS.map(operation => {
        const required = adapterCatalog.adapters
          .filter(adapter => adapter.requiredOperations.includes(operation))
          .map(adapter => adapter.adapterId);
        const incomplete = required.filter(
          adapterId => coverageByAdapter.get(adapterId)?.completeness !== 'complete',
        );
        const status = incomplete.length === 0 ? 'complete' : 'incomplete';
        return {
          operation,
          status,
          incompleteAdapterIds: incomplete,
          zeroConsumerProven: status === 'complete' && inbound.length === 0,
        };
      }),
    };
  });
  const artifactIds = artifactRows.map(artifact => artifact.artifactId).sort();
  const scc = stronglyConnectedComponents(artifactIds, edgeRows);
  const connected = new Set(edgeRows.flatMap(edge => [edge.fromNodeId, edge.toNodeId]));
  const graph = {
    kind: 'artifact-semantic-consumer-graph/v1',
    schemaVersion: 1,
    status: 'report_only_observation',
    authorityEffect: 'none',
    graphId: 'artifact-semantic-consumer-graph:current-working-tree',
    observedRevision: {
      headCommit: snapshot.observedRevision.headCommit,
      artifactTreeDigest: snapshot.observedRevision.artifactTreeDigest,
    },
    portfolioSnapshot: { ref: SNAPSHOT_REF, digest: snapshot.snapshotDigest },
    adapterCatalog: {
      ref: ADAPTER_CATALOG_REF,
      digest: sha256(fs.readFileSync(ADAPTER_CATALOG_PATH)),
    },
    nodes: [...nodes.values()].sort((left, right) => left.nodeId.localeCompare(right.nodeId)),
    edges: edgeRows,
    adapterCoverage,
    targetClosures,
    graphAnalysis: {
      stronglyConnectedComponents: scc,
      stronglyConnectedComponentCount: scc.length,
      orphanArtifactIds: artifactIds.filter(id => !connected.has(id)),
    },
    readiness: {
      semanticConsumerClosure: adapterCoverage.every(row => row.completeness === 'complete')
        ? 'complete'
        : 'incomplete',
      completeTargetCountByOperation: Object.fromEntries(
        OPERATIONS.map(operation => [
          operation,
          targetClosures.filter(target =>
            target.operations.some(row => row.operation === operation && row.status === 'complete'),
          ).length,
        ]),
      ),
      zeroConsumerRemovalTargetCount: targetClosures.filter(target =>
        target.operations.some(
          row => row.operation === 'remove' && row.zeroConsumerProven === true,
        ),
      ).length,
      actualEvolutionDisposition: 'require_context',
      sourceMutation: false,
      removalExecuted: false,
    },
    limitations: [
      'Static path, Markdown, schema, source, and registry adapters do not prove runtime use or owner acceptance.',
      'Owner attestations are incomplete and current runtime/worktree evidence remains unavailable.',
      'Unknown adapter coverage propagates to target closure and forbids zero-consumer inference.',
      'The graph is a replaceable projection and grants no mutation, retirement, removal, or authority effect.',
    ],
    graphDigest: 'sha256:'.padEnd(71, '0'),
  };
  graph.graphDigest = canonicalDigest(graph, 'graphDigest');
  return graph;
}

function parseArgs(argv) {
  const args = { output: OUTPUT_PATH, check: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--output') args.output = path.resolve(argv[++index]);
    else if (argv[index] === '--check') args.check = true;
    else throw new Error(`unknown argument ${argv[index]}`);
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const serialized = `${JSON.stringify(buildGraph(), null, 2)}\n`;
  if (args.check) {
    if (!fs.existsSync(args.output) || fs.readFileSync(args.output, 'utf8') !== serialized) {
      process.stderr.write(`artifact semantic graph is stale: ${args.output}\n`);
      process.exitCode = 1;
      return;
    }
    process.stdout.write(`artifact semantic graph is current: ${args.output}\n`);
    return;
  }
  fs.mkdirSync(path.dirname(args.output), { recursive: true });
  fs.writeFileSync(args.output, serialized);
  process.stdout.write(`wrote ${args.output}\n`);
}

if (require.main === module) main();

module.exports = { ADAPTER_CATALOG_PATH, OUTPUT_PATH, SNAPSHOT_PATH, buildGraph };
