import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const absolute = path => join(projectRoot, path);
const exists = path => existsSync(absolute(path));
const read = path => readFileSync(absolute(path), 'utf8');
const filesUnder = (path) => {
  const root = absolute(path);
  if (!existsSync(root)) return [];
  return readdirSync(root).flatMap((name) => {
    const entry = join(root, name);
    return statSync(entry).isDirectory()
      ? filesUnder(relative(projectRoot, entry))
      : [relative(projectRoot, entry)];
  });
};
const sourceFilesUnder = path => filesUnder(path).filter(file => file.endsWith('.ts'));

const failures = [];
const check = (condition, rule, detail = '') => {
  if (!condition) failures.push({ rule, detail });
};

[
  'engine/graph/index.ts',
  'engine/graph/document-graph.ts',
  'engine/graph/domain/document-graph.ts',
  'engine/graph/domain/project-document-graph.ts',
  'engine/graph/domain/hierarchy/materialized-hierarchy.ts',
  'engine/graph/domain/hierarchy/hierarchy-snapshot.ts',
  'engine/graph/domain/hierarchy/hierarchy-relation.ts',
  'engine/graph/domain/hierarchy/project-hierarchy.ts',
  'engine/graph/domain/hierarchy/validate-hierarchy.ts',
  'engine/graph/domain/hierarchy/hierarchy-query.ts',
  'engine/graph/domain/sequence/graph-adjacency.ts',
  'engine/graph/domain/sequence/normalize-sequence-edges.ts',
  'engine/graph/domain/sequence/index-sequence-edges.ts',
  'engine/graph/domain/sequence/validate-sequence.ts',
  'engine/graph/domain/sequence/sequence-query.ts',
  'engine/graph/domain/sequence/find-sequence-path.ts',
  'engine/graph/application/ports/inbound/prepare-document-graph.ts',
  'engine/graph/application/ports/inbound/read-document-hierarchy.ts',
  'engine/graph/application/ports/inbound/read-document-sequence.ts',
  'engine/graph/application/ports/inbound/inspect-hierarchy-relation.ts',
  'engine/graph/application/ports/outbound/document-ast-compiler.ts',
  'engine/graph/application/use-cases/prepare-document-graph-use-case.ts',
  'engine/graph/application/use-cases/create-document-hierarchy-reader.ts',
  'engine/graph/application/use-cases/create-document-sequence-reader.ts',
  'engine/graph/application/use-cases/create-hierarchy-relation-inspector.ts',
  'engine/graph/adapters/outbound/ast/document-ast-compiler.ts',
  'engine/graph/composition/create-document-graph-preparer.ts',
].forEach(file => check(exists(file), 'required file exists', file));

const domainSources = sourceFilesUnder('engine/graph/domain');
const applicationSources = sourceFilesUnder('engine/graph/application');
const useCase = read('engine/graph/application/use-cases/prepare-document-graph-use-case.ts');
const hierarchyValidator = read('engine/graph/domain/hierarchy/validate-hierarchy.ts');
const hierarchyRelation = read('engine/graph/domain/hierarchy/hierarchy-relation.ts');
const graphEntry = read('engine/graph/index.ts');
const engineEntry = read('engine/index.ts');
const missionProjection = read('features/mission/adapters/outbound/engine/project-saved-mission.ts');
const goalProjection = read('features/goal/adapters/outbound/engine/project-goal-workspace.ts');
const reportSeed = read('services/report/adapters/inbound/engine/create-report-seed.ts');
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

check(!exists('engine/pipeline'), 'legacy pipeline directory stays removed', 'engine/pipeline');
check(!exists('engine/trace'), 'legacy trace directory stays removed', 'engine/trace');
check(!engineEntry.includes('./pipeline/'), 'engine entry no longer exports pipeline', 'engine/index.ts');
check(!engineEntry.includes('./trace/'), 'engine entry no longer exports trace', 'engine/index.ts');
check(useCase.includes('validateHierarchy(ast.doc, graph.hierarchy)'), 'prepare use case validates hierarchy projection', 'prepare-document-graph-use-case.ts');
check(useCase.includes('validateGraph(graph)'), 'prepare use case validates sequence projection', 'prepare-document-graph-use-case.ts');
check(hierarchyValidator.includes('graph.hierarchy.parent_type_invalid'), 'hierarchy validator constrains parent type', 'validate-hierarchy.ts');
check(hierarchyValidator.includes('graph.hierarchy.path_invalid'), 'hierarchy validator constrains materialized path', 'validate-hierarchy.ts');
check(hierarchyValidator.includes('graph.hierarchy.cycle'), 'hierarchy validator detects parent cycle', 'validate-hierarchy.ts');
check(hierarchyValidator.includes('inspectHierarchyRelation({'), 'hierarchy validator reuses relation policy', 'validate-hierarchy.ts');
check(hierarchyRelation.includes('hierarchy.relation.path_invalid'), 'hierarchy relation policy checks snapshot breadcrumb', 'hierarchy-relation.ts');
check(!graphEntry.includes("domain/hierarchy/hierarchy-query"), 'graph index hides hierarchy query implementation', 'engine/graph/index.ts');
check(!graphEntry.includes("domain/hierarchy/hierarchy-relation"), 'graph index hides hierarchy relation implementation', 'engine/graph/index.ts');
check(!graphEntry.includes("domain/sequence/sequence-query"), 'graph index hides sequence query implementation', 'engine/graph/index.ts');
check(missionProjection.includes('createDocumentHierarchyReader(prepared.graph)'), 'mission projection binds hierarchy reader port', 'project-saved-mission.ts');
check(missionProjection.includes('createDocumentSequenceReader(prepared.graph)'), 'mission projection binds sequence reader port', 'project-saved-mission.ts');
check(goalProjection.includes('createDocumentHierarchyReader(prepared.graph)'), 'goal projection binds hierarchy reader port', 'project-goal-workspace.ts');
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
