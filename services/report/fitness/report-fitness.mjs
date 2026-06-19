import {
  check,
  checkRequiredFiles,
  exists,
  filesUnder,
  read,
  sourceFilesUnder,
} from '../../../features/fitness/fitness-helpers.mjs';

const required = [
  'services/report/index.ts',
  'services/report/domain/report/report.ts',
  'services/report/domain/report/report-event.ts',
  'services/report/domain/report/evolve-report.ts',
  'services/report/application/ports/inbound/report-command-port.ts',
  'services/report/application/ports/inbound/report-reader-port.ts',
  'services/report/application/ports/outbound/report-repository.ts',
  'services/report/application/use-cases/create-report-command-use-cases.ts',
  'services/report/application/use-cases/read-report-use-case.ts',
  'services/report/composition/create-report-sidecar.ts',
  'services/report/adapters/inbound/ui/report-ui-action.ts',
  'services/report/adapters/inbound/ui/report-ui-state.ts',
  'services/report/adapters/inbound/ui/select-report-ui-state.ts',
  'services/report/adapters/inbound/engine/create-report-seed.ts',
  'services/report/adapters/outbound/event-sourcing/event-sourced-report-repository.ts',
  'services/report/adapters/outbound/event-sourcing/replay-report.ts',
  'services/report/adapters/outbound/memory/in-memory-report-event-journal.ts',
];

export const checkReportFitness = () => {
  const failures = [];
  checkRequiredFiles(failures, required);

  const rootFiles = filesUnder('services/report').filter(file => /^services\/report\/[^/]+$/.test(file));
  const domainSources = sourceFilesUnder('services/report/domain');
  const applicationSources = sourceFilesUnder('services/report/application');
  const uiSources = sourceFilesUnder('services/report/adapters/inbound/ui');
  const coreEntry = read('services/report/index.ts');
  const report = read('services/report/domain/report/report.ts');
  const evolve = read('services/report/domain/report/evolve-report.ts');
  const repository = read('services/report/adapters/outbound/event-sourcing/event-sourced-report-repository.ts');
  const memoryJournal = read('services/report/adapters/outbound/memory/in-memory-report-event-journal.ts');
  const dispatcher = read('services/report/adapters/inbound/ui/report-ui-action.ts');
  const seed = read('services/report/adapters/inbound/engine/create-report-seed.ts');
  const uiState = read('services/report/adapters/inbound/ui/report-ui-state.ts');

  check(
    failures,
    rootFiles.every(file => [
      'services/report/README.md',
      'services/report/index.ts',
    ].includes(file)),
    'report root exposes core index and README only',
    rootFiles.join(', '),
  );

  domainSources.forEach(file => {
    check(failures, !/\bReact\b|adapters[/']|application[/']|engine[/']|@nestjs|\bDapr\b/.test(read(file)), 'report domain stays framework-agnostic', file);
  });
  applicationSources.forEach(file => {
    check(failures, !/adapters[/']|@nestjs|\bDapr\b/.test(read(file)), 'report application stays adapter-agnostic', file);
  });
  uiSources.forEach(file => {
    check(failures, !/\bReact\b|engine[/']|composition[/']|@nestjs|\bDapr\b/.test(read(file)), 'UI adapter is framework-agnostic and depends on application/domain contracts only', file);
  });

  check(failures, !coreEntry.includes('adapters/'), 'core index does not export adapters', 'services/report/index.ts');
  check(failures, !exists('services/report/application/services'), 'application orchestration uses the use-cases directory', 'services/report/application/services');
  check(failures, !report.includes('documentId'), 'Report aggregate starts at Mission boundary', 'services/report/domain/report/report.ts');
  check(failures, !evolve.includes('EventEnvelope'), 'domain replay does not depend on storage envelopes', 'services/report/domain/report/evolve-report.ts');
  check(failures, !exists('services/report/application/commands'), 'feature command folders stay removed', 'services/report/application/commands');
  check(failures, !exists('services/report/application/queries'), 'page query folders stay removed', 'services/report/application/queries');
  check(failures, !exists('services/report/application/event-sourcing'), 'event sourcing stays in outbound adapter', 'services/report/application/event-sourcing');
  check(failures, !exists('services/report/adapters/inbound/nest'), 'NestJS inbound adapter stays removed', 'services/report/adapters/inbound/nest');
  check(failures, !exists('services/report/adapters/inbound/dapr-pubsub'), 'Dapr inbound adapter stays removed', 'services/report/adapters/inbound/dapr-pubsub');
  check(failures, !exists('services/report/adapters/outbound/dapr'), 'Dapr outbound adapter stays removed', 'services/report/adapters/outbound/dapr');
  check(failures, repository.includes('expectedSequence: input.expectedRevision'), 'repository appends with optimistic stream revision', 'event-sourced-report-repository.ts');
  check(failures, memoryJournal.includes('Event stream version conflict'), 'memory journal rejects stale append', 'in-memory-report-event-journal.ts');
  check(failures, dispatcher.includes('dispatch.read = async'), 'UI dispatcher exposes local state read', 'report-ui-action.ts');
  check(failures, dispatcher.includes('selectReportUiState'), 'UI dispatcher returns derived UI state', 'report-ui-action.ts');
  check(failures, !uiState.includes('trace:'), 'Report UI state excludes Tracker graph projection', 'report-ui-state.ts');
  check(failures, seed.includes('createDocumentSequenceReader(prepared.graph)'), 'engine adapter binds sequence reader port', 'create-report-seed.ts');
  check(failures, seed.includes('sequence.traceBackward(missionId)'), 'engine adapter captures previous mission trace', 'create-report-seed.ts');
  check(failures, seed.includes('createDocumentHierarchyReader(prepared.graph)'), 'engine adapter binds hierarchy reader port', 'create-report-seed.ts');
  check(failures, seed.includes("hierarchy.getChildrenOfType(missionId, 'Goal')"), 'engine adapter reads constrained Goal hierarchy', 'create-report-seed.ts');
  check(failures, seed.includes('hierarchy does not match its Goal declarations'), 'engine adapter rejects incomplete Goal hierarchy', 'create-report-seed.ts');
  check(failures, seed.includes("prepared.diagnostics.find((item) => item.level === 'error')"), 'engine adapter rejects invalid prepared graph diagnostics', 'create-report-seed.ts');
  check(failures, seed.includes('request.provenance?.promptRunId'), 'engine adapter captures prompt run provenance', 'create-report-seed.ts');
  check(failures, seed.includes('adjustmentRequestIds'), 'engine adapter captures adjustment references', 'create-report-seed.ts');
  check(failures, !exists('services/report/adapters/inbound/engine/create-engine-trace-hierarchy-relation-inspector.ts'), 'Report does not validate Tracker graph relations', 'create-engine-trace-hierarchy-relation-inspector.ts');

  return failures;
};
