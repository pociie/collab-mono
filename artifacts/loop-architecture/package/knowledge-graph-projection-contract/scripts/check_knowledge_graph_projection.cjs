#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');

const packageRoot = path.resolve(__dirname, '..');
const vocabulary = JSON.parse(
  fs.readFileSync(
    path.join(packageRoot, 'vocabularies/knowledge-graph-projection-vocabulary.json'),
    'utf8',
  ),
);
const schemaDocument = JSON.parse(
  fs.readFileSync(path.join(packageRoot, 'schemas/knowledge-graph-projection.schema.json'), 'utf8'),
);
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateSchema = ajv.compile(schemaDocument);

const topFields = new Set([
  'schema',
  'id',
  'revision',
  'sourceCatalog',
  'textUnits',
  'nodes',
  'edges',
  'derivedViews',
  'queryProfiles',
  'sync',
  'authorityEffect',
]);
const forbiddenPortableKeys =
  /^(?:provider|providerName|endpoint|workspace|queryDialect|rawResponse|rawContent|contentText|embeddingVector|score|credentials?|apiKey)$/i;
const sensitiveText =
  /(?:\/Users\/|\bterm_[0-9a-f-]{12,}\b|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|\bgh[pousr]_[A-Za-z0-9_]{20,}\b)/i;
const digestPattern = /^sha256:[a-f0-9]{64}$/;

function validate(record) {
  const issues = [];
  const add = issue => issues.push(issue);
  if (!record || typeof record !== 'object' || Array.isArray(record))
    return ['record must be an object'];
  if (!validateSchema(record)) {
    for (const error of validateSchema.errors || []) {
      add(`schema ${error.instancePath || '/'} ${error.message}`);
    }
  }

  for (const key of Object.keys(record))
    if (!topFields.has(key)) add(`unknown top-level field ${key}`);
  for (const key of topFields) if (!(key in record)) add(`missing top-level field ${key}`);
  if (record.schema !== schemaDocument.title) add(`schema must be ${schemaDocument.title}`);
  if (record.authorityEffect !== 'none') add('authorityEffect must be none');
  if (!Number.isInteger(record.revision) || record.revision < 1)
    add('revision must be a positive integer');
  scanForbidden(record, '$', add);

  const sourceCatalog = record.sourceCatalog || {};
  if (!sourceCatalog.ref || !digestPattern.test(sourceCatalog.digest || ''))
    add('sourceCatalog requires ref and sha256 digest');
  const sourceIds = new Set(Array.isArray(sourceCatalog.sourceIds) ? sourceCatalog.sourceIds : []);
  if (!sourceIds.size) add('sourceCatalog.sourceIds must be non-empty');

  const textUnits = array(record.textUnits, 'textUnits', add);
  const nodes = array(record.nodes, 'nodes', add);
  const edges = array(record.edges, 'edges', add);
  const views = array(record.derivedViews, 'derivedViews', add);
  const profiles = array(record.queryProfiles, 'queryProfiles', add);
  if (!nodes.length) add('at least one node is required');
  if (!profiles.length) add('at least one query profile is required');

  const groups = [
    ['textUnit', textUnits],
    ['node', nodes],
    ['edge', edges],
    ['derivedView', views],
    ['queryProfile', profiles],
  ];
  const allIds = new Set();
  for (const [kind, values] of groups) {
    for (const value of values) {
      if (!value || typeof value.id !== 'string') {
        add(`${kind} requires an id`);
        continue;
      }
      if (allIds.has(value.id)) add(`duplicate identity ${value.id}`);
      allIds.add(value.id);
    }
  }

  const textUnitIds = ids(textUnits);
  const nodeIds = ids(nodes);
  const edgeIds = ids(edges);
  const viewIds = ids(views);

  for (const unit of textUnits) {
    if (!sourceIds.has(unit.sourceRef))
      add(`textUnit ${unit.id} has unknown source ${unit.sourceRef}`);
    if (
      !digestPattern.test(unit.sourceDigest || '') ||
      !digestPattern.test(unit.contentDigest || '')
    )
      add(`textUnit ${unit.id} requires source and content sha256 digests`);
    if (!unit.contentRef) add(`textUnit ${unit.id} requires contentRef`);
    enumField(unit, 'accessClass', vocabulary.accessClasses, `textUnit ${unit.id}`, add);
    enumField(unit, 'lifecycle', vocabulary.lifecycles, `textUnit ${unit.id}`, add);
  }

  const nodeById = new Map(nodes.map(node => [node.id, node]));
  for (const node of nodes) {
    enumField(node, 'nodeType', vocabulary.nodeTypes, `node ${node.id}`, add);
    enumField(node, 'origin', vocabulary.origins, `node ${node.id}`, add);
    enumField(node, 'lifecycle', vocabulary.lifecycles, `node ${node.id}`, add);
    refsResolve(node.sourceRefs, sourceIds, `node ${node.id}.sourceRefs`, add);
    refsResolve(node.textUnitRefs, textUnitIds, `node ${node.id}.textUnitRefs`, add);
    refsResolve(node.contextFacetRefs, nodeIds, `node ${node.id}.contextFacetRefs`, add);
    if (node.lifecycle === 'active' && !(node.sourceRefs?.length || node.textUnitRefs?.length))
      add(`active node ${node.id} requires source or TextUnit lineage`);
    for (const facetRef of node.contextFacetRefs || []) {
      const facet = nodeById.get(facetRef);
      if (facet && facet.nodeType !== 'context_facet')
        add(`node ${node.id} contextFacetRef ${facetRef} is not a context_facet node`);
    }
  }

  const edgeBySemanticKey = new Map();
  for (const edge of edges) {
    enumField(edge, 'type', vocabulary.edgeTypes, `edge ${edge.id}`, add);
    enumField(edge, 'origin', vocabulary.origins, `edge ${edge.id}`, add);
    enumField(edge, 'lifecycle', vocabulary.lifecycles, `edge ${edge.id}`, add);
    refsResolve([edge.sourceNodeRef, edge.targetNodeRef], nodeIds, `edge ${edge.id} nodes`, add);
    refsResolve(edge.sourceRefs, sourceIds, `edge ${edge.id}.sourceRefs`, add);
    refsResolve(edge.textUnitRefs, textUnitIds, `edge ${edge.id}.textUnitRefs`, add);
    if (edge.sourceNodeRef === edge.targetNodeRef)
      add(`edge ${edge.id} cannot be self-referential`);
    if (
      edge.lifecycle === 'active' &&
      !(edge.sourceRefs?.length || edge.textUnitRefs?.length || edge.claimRefs?.length)
    )
      add(`active edge ${edge.id} requires source, TextUnit, or claim evidence`);
    const key = `${edge.type}|${edge.sourceNodeRef}|${edge.targetNodeRef}`;
    const peers = edgeBySemanticKey.get(key) || [];
    peers.push(edge);
    edgeBySemanticKey.set(key, peers);
  }
  for (const [key, peers] of edgeBySemanticKey) {
    const active = peers.filter(
      edge => edge.lifecycle !== 'rejected' && edge.lifecycle !== 'tombstone',
    );
    if (
      active.some(edge => edge.origin === 'model_inferred') &&
      active.some(edge => edge.origin !== 'model_inferred')
    ) {
      add(`model-inferred edge duplicates higher-precedence edge ${key}`);
    }
  }

  const graphInputIds = new Set([...textUnitIds, ...nodeIds, ...edgeIds, ...viewIds]);
  for (const view of views) {
    enumField(view, 'kind', vocabulary.derivedViewKinds, `derivedView ${view.id}`, add);
    enumField(view, 'lifecycle', vocabulary.lifecycles, `derivedView ${view.id}`, add);
    refsResolve(view.inputRefs, graphInputIds, `derivedView ${view.id}.inputRefs`, add);
    refsResolve(view.memberNodeRefs, nodeIds, `derivedView ${view.id}.memberNodeRefs`, add);
    if (!view.methodRef || !view.methodRevision || !digestPattern.test(view.outputDigest || ''))
      add(`derivedView ${view.id} requires method identity and output digest`);
    if (!Array.isArray(view.limitations) || !view.limitations.length)
      add(`derivedView ${view.id} requires limitations`);
    if (view.authorityEffect !== 'none') add(`derivedView ${view.id} authorityEffect must be none`);
  }

  for (const profile of profiles) {
    enumField(profile, 'intent', vocabulary.queryIntents, `queryProfile ${profile.id}`, add);
    enumField(profile, 'strategy', vocabulary.queryStrategies, `queryProfile ${profile.id}`, add);
    enumField(profile, 'fallback', vocabulary.queryStrategies, `queryProfile ${profile.id}`, add);
    if (!['catalog_lexical', 'hybrid'].includes(profile.fallback))
      add(`queryProfile ${profile.id} fallback must be catalog_lexical or hybrid`);
    if (!Array.isArray(profile.requiredEvidence) || !profile.requiredEvidence.length)
      add(`queryProfile ${profile.id} requires evidence conditions`);
    if (!Array.isArray(profile.abstainConditions) || !profile.abstainConditions.length)
      add(`queryProfile ${profile.id} requires abstain conditions`);
  }

  const sync = record.sync || {};
  enumField(sync, 'sourceFreshness', vocabulary.freshnessStates, 'sync', add);
  enumField(sync, 'projectionState', vocabulary.syncStates, 'sync', add);
  refsResolve(sync.changedSourceRefs, sourceIds, 'sync.changedSourceRefs', add);
  refsResolve(sync.tombstonedTextUnitRefs, textUnitIds, 'sync.tombstonedTextUnitRefs', add);
  refsResolve(sync.tombstonedNodeRefs, nodeIds, 'sync.tombstonedNodeRefs', add);
  refsResolve(sync.tombstonedEdgeRefs, edgeIds, 'sync.tombstonedEdgeRefs', add);
  refsResolve(sync.affectedRefs, graphInputIds, 'sync.affectedRefs', add);

  requireTombstoneAgreement(textUnits, sync.tombstonedTextUnitRefs, 'textUnit', add);
  requireTombstoneAgreement(nodes, sync.tombstonedNodeRefs, 'node', add);
  requireTombstoneAgreement(edges, sync.tombstonedEdgeRefs, 'edge', add);

  const changedSources = new Set(sync.changedSourceRefs || []);
  if (changedSources.size) {
    if (!['stale', 'rebuild_required'].includes(sync.projectionState))
      add('changed sources require stale or rebuild_required projectionState');
    const expected = computeAffectedClosure(changedSources, textUnits, nodes, edges, views);
    const declared = new Set(sync.affectedRefs || []);
    for (const ref of expected) if (!declared.has(ref)) add(`sync.affectedRefs misses ${ref}`);
  }

  return [...new Set(issues)];
}

function computeAffectedClosure(changedSources, textUnits, nodes, edges, views) {
  const affected = new Set();
  for (const unit of textUnits) if (changedSources.has(unit.sourceRef)) affected.add(unit.id);
  let changed = true;
  while (changed) {
    changed = false;
    for (const node of nodes) {
      if (
        (node.sourceRefs || []).some(ref => changedSources.has(ref)) ||
        (node.textUnitRefs || []).some(ref => affected.has(ref)) ||
        (node.contextFacetRefs || []).some(ref => affected.has(ref))
      )
        changed = addOnce(affected, node.id) || changed;
    }
    for (const edge of edges) {
      if (
        (edge.sourceRefs || []).some(ref => changedSources.has(ref)) ||
        (edge.textUnitRefs || []).some(ref => affected.has(ref)) ||
        affected.has(edge.sourceNodeRef) ||
        affected.has(edge.targetNodeRef)
      )
        changed = addOnce(affected, edge.id) || changed;
    }
    for (const view of views) {
      if (
        (view.inputRefs || []).some(ref => affected.has(ref)) ||
        (view.memberNodeRefs || []).some(ref => affected.has(ref))
      )
        changed = addOnce(affected, view.id) || changed;
    }
  }
  return affected;
}

function addOnce(set, value) {
  if (set.has(value)) return false;
  set.add(value);
  return true;
}

function requireTombstoneAgreement(values, declaredRefs, kind, add) {
  const declared = new Set(declaredRefs || []);
  for (const value of values) {
    if (value.lifecycle === 'tombstone' && !declared.has(value.id))
      add(`${kind} ${value.id} is tombstone but absent from sync`);
    if (declared.has(value.id) && value.lifecycle !== 'tombstone')
      add(`${kind} ${value.id} is named as tombstone but lifecycle is ${value.lifecycle}`);
  }
}

function array(value, name, add) {
  if (!Array.isArray(value)) {
    add(`${name} must be an array`);
    return [];
  }
  return value;
}

function ids(values) {
  return new Set(
    values
      .filter(Boolean)
      .map(value => value.id)
      .filter(Boolean),
  );
}

function refsResolve(refs, allowed, name, add) {
  if (!Array.isArray(refs)) {
    add(`${name} must be an array`);
    return;
  }
  for (const ref of refs) if (!allowed.has(ref)) add(`${name} has unresolved ref ${ref}`);
}

function enumField(value, field, allowed, name, add) {
  if (!value || !allowed.includes(value[field]))
    add(`${name}.${field} has unknown value ${value?.[field]}`);
}

function scanForbidden(value, location, add) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => scanForbidden(item, `${location}[${index}]`, add));
    return;
  }
  if (!value || typeof value !== 'object') {
    if (typeof value === 'string' && sensitiveText.test(value))
      add(`${location} contains sensitive or local-runtime text`);
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    if (forbiddenPortableKeys.test(key))
      add(`${location}.${key} is adapter-private or raw content`);
    if (/authorityEffect/i.test(key) && child !== 'none') add(`${location}.${key} must be none`);
    scanForbidden(child, `${location}.${key}`, add);
  }
}

function main() {
  const input = process.argv[2];
  if (!input) {
    console.error('usage: check_knowledge_graph_projection.cjs <record.json>');
    process.exit(2);
  }
  let record;
  try {
    record = JSON.parse(fs.readFileSync(input, 'utf8'));
  } catch (error) {
    console.error(`invalid input: ${error.message}`);
    process.exit(2);
  }
  const issues = validate(record);
  if (issues.length) {
    issues.forEach(issue => console.error(`[knowledge graph] ${issue}`));
    process.exit(1);
  }
  console.log('[knowledge graph] ok');
}

if (require.main === module) main();
module.exports = { validate };
