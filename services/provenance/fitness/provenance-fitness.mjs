import {
  exists,
  filesUnder,
  moduleFile,
  modulePath,
  read,
  sourceFilesUnder,
} from '../../../features/fitness/fitness-helpers.mjs';

const failures = [];
const check = (condition, rule, detail = '') => {
  if (!condition) failures.push({ rule, detail });
};
const root = modulePath('service-provenance');
const file = path => moduleFile('service-provenance', path);
const reportFile = path => moduleFile('service-reporting', path);

[
  file('index.ts'),
  file('domain/diagnostics/tracking-diagnostic.ts'),
  file('domain/graph/tracking-node.ts'),
  file('domain/graph/tracking-hierarchy-relation.ts'),
  file('domain/graph/tracking-link.ts'),
  file('domain/graph/tracking-graph.ts'),
  file('domain/graph/tracking-seed.ts'),
  file('domain/graph/index-tracking-graph.ts'),
  file('domain/graph/project-tracking-graph.ts'),
  file('domain/graph/validate-tracking-graph.ts'),
  file('domain/graph/walk-tracking-graph.ts'),
  file('domain/provenance/provenance-path.ts'),
  file('domain/provenance/trace-provenance.ts'),
  file('application/ports/inbound/trace-evidence.ts'),
  file('application/ports/inbound/trace-publication.ts'),
  file('application/ports/outbound/report-trace-reader.ts'),
  file('application/ports/outbound/hierarchy-relation-inspector.ts'),
  file('application/use-cases/trace-evidence-use-case.ts'),
  file('application/use-cases/trace-publication-use-case.ts'),
  file('adapters/outbound/report/map-report-record-to-tracking-seed.ts'),
  file('adapters/outbound/report/create-local-report-trace-reader.ts'),
  file('adapters/outbound/engine/create-engine-hierarchy-relation-inspector.ts'),
  file('adapters/inbound/grpc/provenance-grpc-adapter.ts'),
  file('adapters/inbound/grpc/provenance.proto'),
  file('composition/create-provenance-service.ts'),
].forEach(file => check(exists(file), 'required file exists', file));

const rootFiles = filesUnder(root).filter(item => item.startsWith(`${root}/`) && item.slice(root.length + 1).split('/').length === 1);
const index = read(file('index.ts'));
const domainSources = sourceFilesUnder(file('domain'));
const applicationSources = sourceFilesUnder(file('application'));
const validator = read(file('domain/graph/validate-tracking-graph.ts'));
const walker = read(file('domain/graph/walk-tracking-graph.ts'));
const projector = read(file('domain/graph/project-tracking-graph.ts'));
const localMapper = read(file('adapters/outbound/report/map-report-record-to-tracking-seed.ts'));
const engineInspector = read(file('adapters/outbound/engine/create-engine-hierarchy-relation-inspector.ts'));
const grpcAdapter = read(file('adapters/inbound/grpc/provenance-grpc-adapter.ts'));
const grpcContract = read(file('adapters/inbound/grpc/provenance.proto'));
const composition = read(file('composition/create-provenance-service.ts'));
const evidenceUseCase = read(file('application/use-cases/trace-evidence-use-case.ts'));
const seed = read(reportFile('adapters/inbound/engine/create-report-seed.ts'));
const allowedRootFiles = [
  file('README.md'),
  file('engine.ts'),
  file('index.ts'),
  file('package.json'),
  file('tsconfig.json'),
];

check(rootFiles.every(item => allowedRootFiles.includes(item)), 'provenance root exposes documented package entry files only', rootFiles.join(', '));

domainSources.forEach(file => {
  check(!/services[/']report|adapters[/']|application[/']|@nestjs|\bReact\b/.test(read(file)), 'provenance domain stays inward-facing', file);
});
applicationSources.forEach(file => {
  check(!/adapters[/']|@nestjs|\bReact\b/.test(read(file)), 'provenance application stays adapter-independent', file);
});

check(!index.includes('adapters/'), 'provenance index does not export adapters', file('index.ts'));
check(validator.includes("'mission:goal'"), 'provenance constrains Mission to Goal contains links', 'validate-tracking-graph.ts');
check(validator.includes("'goal:workflow_snapshot'"), 'provenance constrains Goal to Workflow contains links', 'validate-tracking-graph.ts');
check(validator.includes("'workflow_snapshot:step_snapshot'"), 'provenance constrains Workflow to Step contains links', 'validate-tracking-graph.ts');
check(!validator.includes('samePath'), 'provenance validator delegates snapshot hierarchy policy', 'validate-tracking-graph.ts');
check(validator.includes('inspectHierarchyRelation({'), 'provenance validator uses injected hierarchy inspector', 'validate-tracking-graph.ts');
check(walker.includes('new Set([startId])'), 'provenance traversal tracks visited nodes', 'walk-tracking-graph.ts');
check(walker.includes('policy.maxDepth'), 'provenance traversal limits depth', 'walk-tracking-graph.ts');
check(evidenceUseCase.includes('tracker.traversal_depth_exceeded'), 'provenance reports truncated paths with legacy diagnostic code', 'trace-evidence-use-case.ts');
check(projector.includes('indexTrackingGraph'), 'provenance domain projection builds adjacency index', 'project-tracking-graph.ts');
check(projector.includes('const linkKeys = new Set<string>()'), 'provenance projection removes duplicate links efficiently', 'project-tracking-graph.ts');
check(localMapper.includes('sourceRevision: record.revision'), 'local Report adapter preserves source revision', 'map-report-record-to-tracking-seed.ts');
check(!exists(file('adapters/outbound/report/create-grpc-report-trace-reader.ts')), 'provenance excludes deferred gRPC consumer adapters', 'create-grpc-report-trace-reader.ts');
check(engineInspector.includes('createHierarchyRelationInspector()'), 'engine adapter binds hierarchy relation inspector', 'create-engine-hierarchy-relation-inspector.ts');
check(composition.includes('createProvenanceUseCases'), 'composition exposes port-driven provenance use cases', 'create-provenance-service.ts');
check(composition.includes('createLocalProvenanceService'), 'composition keeps a local Report convenience binding', 'create-provenance-service.ts');
check(grpcContract.includes('package collab.provenance.v1;'), 'gRPC contract uses provenance package', 'provenance.proto');
check(grpcContract.includes('service ProvenanceService'), 'gRPC contract uses provenance service name', 'provenance.proto');
check(grpcAdapter.includes('ProvenanceGrpcHandler'), 'gRPC adapter uses provenance handler name', 'provenance-grpc-adapter.ts');
check(grpcAdapter.includes('createProvenanceGrpcAdapter'), 'gRPC adapter uses provenance factory name', 'provenance-grpc-adapter.ts');
check(!exists(file('adapters/inbound/grpc/tracker-grpc-adapter.ts')), 'gRPC adapter does not use legacy tracker filename', 'tracker-grpc-adapter.ts');
check(!exists(file('adapters/inbound/grpc/tracker.proto')), 'gRPC contract does not use legacy tracker filename', 'tracker.proto');
check(seed.includes("prepared.diagnostics.find((item) => item.level === 'error')"), 'report seed rejects invalid prepared graph diagnostics', 'create-report-seed.ts');

if (failures.length) {
  console.error(`Provenance fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Provenance fitness passed');
}
