#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const { canonicalDigest } = require('./collect_artifact_portfolio.cjs');
const {
  ADAPTER_CATALOG_PATH,
  OUTPUT_PATH,
  SNAPSHOT_PATH,
  buildGraph,
} = require('./collect_artifact_semantic_graph.cjs');

function sha256File(filePath) {
  return `sha256:${crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex')}`;
}

function validateGraph(graph, options = {}) {
  const errors = [];
  const add = (pathRef, message) => errors.push(`${pathRef}: ${message}`);
  if (!graph || graph.kind !== 'artifact-semantic-consumer-graph/v1')
    return ['$.kind: must equal artifact-semantic-consumer-graph/v1'];
  if (graph.schemaVersion !== 1) add('$.schemaVersion', 'must equal 1');
  if (graph.status !== 'report_only_observation')
    add('$.status', 'must equal report_only_observation');
  if (graph.authorityEffect !== 'none') add('$.authorityEffect', 'must equal none');
  if (graph.graphDigest !== canonicalDigest(graph, 'graphDigest'))
    add('$.graphDigest', 'does not match canonical graph content');
  if (graph.adapterCatalog?.digest !== sha256File(ADAPTER_CATALOG_PATH))
    add('$.adapterCatalog.digest', 'does not match current adapter catalog');
  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
  if (graph.portfolioSnapshot?.digest !== snapshot.snapshotDigest)
    add('$.portfolioSnapshot.digest', 'does not match current portfolio snapshot');

  const adapterCatalog = JSON.parse(fs.readFileSync(ADAPTER_CATALOG_PATH, 'utf8'));
  const adapterIds = new Set(adapterCatalog.adapters.map(adapter => adapter.adapterId));
  const nodes = Array.isArray(graph.nodes) ? graph.nodes : [];
  const nodeIds = new Set();
  for (const [index, node] of nodes.entries()) {
    if (nodeIds.has(node.nodeId)) add(`$.nodes[${index}].nodeId`, 'must be unique');
    nodeIds.add(node.nodeId);
  }
  const edgeIds = new Set();
  for (const [index, edge] of (graph.edges || []).entries()) {
    if (edgeIds.has(edge.edgeId)) add(`$.edges[${index}].edgeId`, 'must be unique');
    edgeIds.add(edge.edgeId);
    if (!nodeIds.has(edge.fromNodeId) || !nodeIds.has(edge.toNodeId))
      add(`$.edges[${index}]`, 'edge endpoints must resolve');
    if (edge.fromNodeId === edge.toNodeId) add(`$.edges[${index}]`, 'self edge is prohibited');
    if (!adapterIds.has(edge.adapterId)) add(`$.edges[${index}].adapterId`, 'unknown adapter');
    const adapter = adapterCatalog.adapters.find(item => item.adapterId === edge.adapterId);
    if (adapter && !adapter.relations.includes(edge.relation))
      add(`$.edges[${index}].relation`, 'is not admitted by the source adapter');
    if (adapter && adapter.evidenceClass !== edge.evidenceClass)
      add(`$.edges[${index}].evidenceClass`, 'does not match the source adapter');
    if (!/^sha256:[0-9a-f]{64}$/.test(edge.sourceDigest || ''))
      add(`$.edges[${index}].sourceDigest`, 'must be a sha256 digest');
  }
  const coverage = Array.isArray(graph.adapterCoverage) ? graph.adapterCoverage : [];
  if (coverage.length !== adapterIds.size)
    add('$.adapterCoverage', 'must contain every adapter exactly once');
  for (const adapterId of adapterIds) {
    const row = coverage.find(item => item.adapterId === adapterId);
    if (!row) {
      add('$.adapterCoverage', `missing ${adapterId}`);
      continue;
    }
    const count = (graph.edges || []).filter(edge => edge.adapterId === adapterId).length;
    if (row.observedEdgeCount !== count)
      add(`$.adapterCoverage.${adapterId}.observedEdgeCount`, 'does not match edge inventory');
  }
  const coverageById = new Map(coverage.map(row => [row.adapterId, row]));
  for (const [index, target] of (graph.targetClosures || []).entries()) {
    if (!nodeIds.has(target.artifactId))
      add(`$.targetClosures[${index}].artifactId`, 'must resolve to a graph node');
    for (const operation of target.operations || []) {
      const required = adapterCatalog.adapters
        .filter(adapter => adapter.requiredOperations.includes(operation.operation))
        .map(adapter => adapter.adapterId);
      const incomplete = required.filter(
        adapterId => coverageById.get(adapterId)?.completeness !== 'complete',
      );
      if (operation.status === 'complete' && incomplete.length > 0)
        add(
          `$.targetClosures[${index}].operations.${operation.operation}.status`,
          'cannot be complete while a required adapter is incomplete',
        );
      if (
        JSON.stringify([...(operation.incompleteAdapterIds || [])].sort()) !==
        JSON.stringify([...incomplete].sort())
      )
        add(
          `$.targetClosures[${index}].operations.${operation.operation}.incompleteAdapterIds`,
          'must equal the incomplete required adapter set',
        );
      if (operation.zeroConsumerProven && operation.status !== 'complete')
        add(
          `$.targetClosures[${index}].operations.${operation.operation}.zeroConsumerProven`,
          'requires complete operation closure',
        );
    }
  }
  if (graph.readiness?.actualEvolutionDisposition !== 'require_context')
    add('$.readiness.actualEvolutionDisposition', 'must remain require_context');
  if (graph.readiness?.sourceMutation !== false || graph.readiness?.removalExecuted !== false)
    add('$.readiness', 'source mutation and removal execution must be false');
  if (options.compareCurrent && JSON.stringify(graph) !== JSON.stringify(buildGraph()))
    add('$', 'graph is stale relative to current repository state');
  return errors;
}

function parseArgs(argv) {
  const args = { input: OUTPUT_PATH, pretty: false, compareCurrent: true };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') args.input = path.resolve(argv[++index]);
    else if (argv[index] === '--pretty') args.pretty = true;
    else if (argv[index] === '--no-current-compare') args.compareCurrent = false;
    else throw new Error(`unknown argument ${argv[index]}`);
  }
  return args;
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const graph = JSON.parse(fs.readFileSync(args.input, 'utf8'));
    const errors = validateGraph(graph, { compareCurrent: args.compareCurrent });
    const report = {
      kind: 'artifact-semantic-consumer-graph-check/v1',
      valid: errors.length === 0,
      input: path.relative(process.cwd(), args.input),
      nodeCount: graph.nodes?.length || 0,
      edgeCount: graph.edges?.length || 0,
      semanticConsumerClosure: graph.readiness?.semanticConsumerClosure,
      authorityEffect: 'none',
      errors,
    };
    process.stdout.write(`${JSON.stringify(report, null, args.pretty ? 2 : 0)}\n`);
    process.exitCode = errors.length === 0 ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();

module.exports = { validateGraph };
