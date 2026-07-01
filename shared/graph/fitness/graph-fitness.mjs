import {
  exists,
  moduleFile,
  read,
  sourceFilesUnder,
} from '../../../features/fitness/fitness-helpers.mjs';

const failures = [];
const check = (condition, rule, detail = '') => {
  if (!condition) failures.push({ rule, detail });
};

[
  'shared/graph/index.ts',
  'shared/graph/document-graph.ts',
  'shared/graph/domain/document-graph.ts',
  'shared/graph/domain/project-document-graph.ts',
  'shared/graph/domain/hierarchy/materialized-hierarchy.ts',
  'shared/graph/domain/hierarchy/hierarchy-snapshot.ts',
  'shared/graph/domain/hierarchy/hierarchy-relation.ts',
  'shared/graph/domain/hierarchy/project-hierarchy.ts',
  'shared/graph/domain/hierarchy/validate-hierarchy.ts',
  'shared/graph/domain/hierarchy/hierarchy-query.ts',
  'shared/graph/domain/sequence/graph-adjacency.ts',
  'shared/graph/domain/sequence/normalize-sequence-edges.ts',
  'shared/graph/domain/sequence/index-sequence-edges.ts',
  'shared/graph/domain/sequence/validate-sequence.ts',
  'shared/graph/domain/sequence/sequence-query.ts',
  'shared/graph/domain/sequence/find-sequence-path.ts',
  'shared/graph/application/ports/inbound/prepare-document-graph.ts',
  'shared/graph/application/ports/inbound/read-document-hierarchy.ts',
  'shared/graph/application/ports/inbound/read-document-sequence.ts',
  'shared/graph/application/ports/inbound/inspect-hierarchy-relation.ts',
  'shared/graph/application/ports/outbound/document-ast-compiler.ts',
  'shared/graph/application/use-cases/prepare-document-graph-use-case.ts',
  'shared/graph/application/use-cases/create-document-hierarchy-reader.ts',
  'shared/graph/application/use-cases/create-document-sequence-reader.ts',
  'shared/graph/application/use-cases/create-hierarchy-relation-inspector.ts',
  'shared/graph/adapters/outbound/ast/document-ast-compiler.ts',
  'shared/graph/composition/create-document-graph-preparer.ts',
].forEach(file => check(exists(file), 'required file exists', file));

const domainSources = sourceFilesUnder('shared/graph/domain');
const applicationSources = sourceFilesUnder('shared/graph/application');
const useCase = read('shared/graph/application/use-cases/prepare-document-graph-use-case.ts');
const hierarchyValidator = read('shared/graph/domain/hierarchy/validate-hierarchy.ts');
const hierarchyRelation = read('shared/graph/domain/hierarchy/hierarchy-relation.ts');
const graphEntry = read('shared/graph/index.ts');
const engineEntry = read('shared/index.ts');
const missionProjection = read(moduleFile('feature-workspace-model', 'adapters/outbound/engine/project-saved-mission.ts'));
const goalProjection = read(moduleFile('feature-workspace-model', 'adapters/outbound/engine/project-goal-workspace.ts'));
const reportSeed = read(moduleFile('service-reporting', 'adapters/inbound/engine/create-report-seed.ts'));
const consumerSources = [
  ...sourceFilesUnder('features'),
  ...sourceFilesUnder('services'),
];

domainSources.forEach(file => {
  check(!/adapters[/']|composition[/']|application[/']/.test(read(file)), 'graph domain stays inward-facing', file);
});
applicationSources.forEach(file => {
  check(!/adapters[/']|composition[/']/.test(read(file)), 'graph application stays adapter-independent', file);
});
consumerSources.forEach(file => {
  check(
    !/engine[/']graph[/']domain[/'](?:hierarchy[/']hierarchy-query|sequence[/']sequence-query|sequence[/']find-sequence-path)/.test(read(file)),
    'graph consumers use inbound readers instead of domain query imports',
    file,
  );
});

check(!exists('shared/pipeline'), 'legacy pipeline directory stays removed', 'shared/pipeline');
check(!exists('shared/trace'), 'legacy trace directory stays removed', 'shared/trace');
check(!engineEntry.includes('./pipeline/'), 'engine entry no longer exports pipeline', 'shared/index.ts');
check(!engineEntry.includes('./trace/'), 'engine entry no longer exports trace', 'shared/index.ts');
check(useCase.includes('validateHierarchy(ast.doc, graph.hierarchy)'), 'prepare use case validates hierarchy projection', 'prepare-document-graph-use-case.ts');
check(useCase.includes('validateGraph(graph)'), 'prepare use case validates sequence projection', 'prepare-document-graph-use-case.ts');
check(hierarchyValidator.includes('graph.hierarchy.parent_type_invalid'), 'hierarchy validator constrains parent type', 'validate-hierarchy.ts');
check(hierarchyValidator.includes('graph.hierarchy.path_invalid'), 'hierarchy validator constrains materialized path', 'validate-hierarchy.ts');
check(hierarchyValidator.includes('graph.hierarchy.cycle'), 'hierarchy validator detects parent cycle', 'validate-hierarchy.ts');
check(hierarchyValidator.includes('inspectHierarchyRelation({'), 'hierarchy validator reuses relation policy', 'validate-hierarchy.ts');
check(hierarchyRelation.includes('hierarchy.relation.path_invalid'), 'hierarchy relation policy checks snapshot breadcrumb', 'hierarchy-relation.ts');
check(!graphEntry.includes("domain/hierarchy/hierarchy-query"), 'graph index hides hierarchy query implementation', 'shared/graph/index.ts');
check(!graphEntry.includes("domain/hierarchy/hierarchy-relation"), 'graph index hides hierarchy relation implementation', 'shared/graph/index.ts');
check(!graphEntry.includes("domain/sequence/sequence-query"), 'graph index hides sequence query implementation', 'shared/graph/index.ts');
check(missionProjection.includes('createDocumentHierarchyReader(prepared.graph)'), 'workspace mission projection binds hierarchy reader port', 'project-saved-mission.ts');
check(missionProjection.includes('createDocumentSequenceReader(prepared.graph)'), 'workspace mission projection binds sequence reader port', 'project-saved-mission.ts');
check(goalProjection.includes('createDocumentHierarchyReader(prepared.graph)'), 'workspace goal projection binds hierarchy reader port', 'project-goal-workspace.ts');
check(reportSeed.includes('createDocumentHierarchyReader(prepared.graph)'), 'report seed binds hierarchy reader port', 'create-report-seed.ts');
check(reportSeed.includes('createDocumentSequenceReader(prepared.graph)'), 'report seed binds sequence reader port', 'create-report-seed.ts');
check(reportSeed.includes('missionHierarchy: snapshotHierarchy(missionVertex)'), 'report seed captures Mission hierarchy snapshot', 'create-report-seed.ts');
check(reportSeed.includes('hierarchy: snapshotHierarchy(goalVertex)'), 'report seed captures Goal hierarchy snapshot', 'create-report-seed.ts');

if (failures.length) {
  console.error(`Graph fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Graph fitness passed');
}
