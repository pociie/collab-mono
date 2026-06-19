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
const sourcesUnder = path => filesUnder(path).filter(file => file.endsWith('.ts'));

const failures = [];
const check = (condition, rule, detail = '') => {
  if (!condition) failures.push({ rule, detail });
};

[
  'services/tracker/index.ts',
  'services/tracker/domain/diagnostics/tracking-diagnostic.ts',
  'services/tracker/domain/graph/tracking-node.ts',
  'services/tracker/domain/graph/tracking-hierarchy-relation.ts',
  'services/tracker/domain/graph/tracking-link.ts',
  'services/tracker/domain/graph/tracking-graph.ts',
  'services/tracker/domain/graph/tracking-seed.ts',
  'services/tracker/domain/graph/index-tracking-graph.ts',
  'services/tracker/domain/graph/project-tracking-graph.ts',
  'services/tracker/domain/graph/validate-tracking-graph.ts',
  'services/tracker/domain/graph/walk-tracking-graph.ts',
  'services/tracker/domain/provenance/provenance-path.ts',
  'services/tracker/domain/provenance/trace-provenance.ts',
  'services/tracker/application/ports/inbound/trace-evidence.ts',
  'services/tracker/application/ports/inbound/trace-publication.ts',
  'services/tracker/application/ports/outbound/report-trace-reader.ts',
  'services/tracker/application/ports/outbound/hierarchy-relation-inspector.ts',
  'services/tracker/application/use-cases/trace-evidence-use-case.ts',
  'services/tracker/application/use-cases/trace-publication-use-case.ts',
  'services/tracker/adapters/outbound/report/map-report-record-to-tracking-seed.ts',
  'services/tracker/adapters/outbound/report/create-local-report-trace-reader.ts',
  'services/tracker/adapters/outbound/engine/create-engine-hierarchy-relation-inspector.ts',
  'services/tracker/composition/create-tracker-service.ts',
].forEach(file => check(exists(file), 'required file exists', file));

const rootFiles = filesUnder('services/tracker').filter(file => /^services\/tracker\/[^/]+$/.test(file));
const index = read('services/tracker/index.ts');
const domainSources = sourcesUnder('services/tracker/domain');
const applicationSources = sourcesUnder('services/tracker/application');
const validator = read('services/tracker/domain/graph/validate-tracking-graph.ts');
const walker = read('services/tracker/domain/graph/walk-tracking-graph.ts');
const projector = read('services/tracker/domain/graph/project-tracking-graph.ts');
const localMapper = read('services/tracker/adapters/outbound/report/map-report-record-to-tracking-seed.ts');
const engineInspector = read('services/tracker/adapters/outbound/engine/create-engine-hierarchy-relation-inspector.ts');
const composition = read('services/tracker/composition/create-tracker-service.ts');
const evidenceUseCase = read('services/tracker/application/use-cases/trace-evidence-use-case.ts');
const seed = read('services/report/adapters/inbound/engine/create-report-seed.ts');

check(rootFiles.every(file => [
  'services/tracker/README.md',
  'services/tracker/index.ts',
].includes(file)), 'tracker root exposes index and README only', rootFiles.join(', '));

domainSources.forEach(file => {
  check(!/services[/']report|adapters[/']|application[/']|@nestjs|\bReact\b/.test(read(file)), 'tracker domain stays inward-facing', file);
});
applicationSources.forEach(file => {
  check(!/adapters[/']|@nestjs|\bReact\b/.test(read(file)), 'tracker application stays adapter-independent', file);
});

check(!index.includes('adapters/'), 'tracker index does not export adapters', 'services/tracker/index.ts');
check(validator.includes("'mission:goal'"), 'tracker constrains Mission to Goal contains links', 'validate-tracking-graph.ts');
check(validator.includes("'goal:workflow_snapshot'"), 'tracker constrains Goal to Workflow contains links', 'validate-tracking-graph.ts');
check(validator.includes("'workflow_snapshot:step_snapshot'"), 'tracker constrains Workflow to Step contains links', 'validate-tracking-graph.ts');
check(!validator.includes('samePath'), 'tracker validator delegates snapshot hierarchy policy', 'validate-tracking-graph.ts');
check(validator.includes('inspectHierarchyRelation({'), 'tracker validator uses injected hierarchy inspector', 'validate-tracking-graph.ts');
check(walker.includes('new Set([startId])'), 'tracker traversal tracks visited nodes', 'walk-tracking-graph.ts');
check(walker.includes('policy.maxDepth'), 'tracker traversal limits depth', 'walk-tracking-graph.ts');
check(evidenceUseCase.includes('tracker.traversal_depth_exceeded'), 'tracker reports truncated provenance paths', 'trace-evidence-use-case.ts');
check(projector.includes('indexTrackingGraph'), 'Tracker domain projection builds adjacency index', 'project-tracking-graph.ts');
check(projector.includes('const linkKeys = new Set<string>()'), 'Tracker projection removes duplicate links efficiently', 'project-tracking-graph.ts');
check(localMapper.includes('sourceRevision: record.revision'), 'local Report adapter preserves source revision', 'map-report-record-to-tracking-seed.ts');
check(!exists('services/tracker/adapters/outbound/report/create-grpc-report-trace-reader.ts'), 'Tracker excludes deferred gRPC consumer adapters', 'create-grpc-report-trace-reader.ts');
check(engineInspector.includes('createHierarchyRelationInspector()'), 'engine adapter binds hierarchy relation inspector', 'create-engine-hierarchy-relation-inspector.ts');
check(composition.includes('createTrackerUseCases'), 'composition exposes port-driven Tracker use cases', 'create-tracker-service.ts');
check(composition.includes('createLocalTrackerService'), 'composition keeps a local Report convenience binding', 'create-tracker-service.ts');
check(seed.includes("prepared.diagnostics.find((item) => item.level === 'error')"), 'report seed rejects invalid prepared graph diagnostics', 'create-report-seed.ts');

if (failures.length) {
  console.error(`Tracker fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Tracker fitness passed');
}
