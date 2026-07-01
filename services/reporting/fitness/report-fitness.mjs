import {
  check,
  checkRequiredFiles,
  exists,
  filesUnder,
  moduleFile,
  modulePath,
  read,
  sourceFilesUnder,
} from '../../../features/fitness/fitness-helpers.mjs';
import { pathToFileURL } from 'node:url';

const root = modulePath('service-reporting');
const file = path => moduleFile('service-reporting', path);

const required = [
  file('index.ts'),
  file('domain/report/report.ts'),
  file('domain/report/report-event.ts'),
  file('domain/report/evolve-report.ts'),
  file('application/ports/inbound/report-command-port.ts'),
  file('application/ports/inbound/deploy-mission-report.ts'),
  file('application/ports/inbound/report-reader-port.ts'),
  file('application/ports/outbound/report-repository.ts'),
  file('application/use-cases/create-report-command-use-cases.ts'),
  file('application/use-cases/deploy-mission-report-use-case.ts'),
  file('application/use-cases/read-report-use-case.ts'),
  file('composition/create-report-composition.ts'),
  file('adapters/inbound/ui/report-ui-action.ts'),
  file('adapters/inbound/ui/report-ui-state.ts'),
  file('adapters/inbound/ui/select-report-ui-state.ts'),
  file('adapters/inbound/engine/create-report-seed.ts'),
  file('adapters/outbound/event-sourcing/event-sourced-report-repository.ts'),
  file('adapters/outbound/event-sourcing/replay-report.ts'),
  file('adapters/outbound/memory/in-memory-report-event-journal.ts'),
  file('test/deploy-mission-report-use-case.test.ts'),
];

export const checkReportFitness = () => {
  const failures = [];
  checkRequiredFiles(failures, required);

  const rootFiles = filesUnder(root).filter(item => item.startsWith(`${root}/`) && item.slice(root.length + 1).split('/').length === 1);
  const domainSources = sourceFilesUnder(file('domain'));
  const applicationSources = sourceFilesUnder(file('application'));
  const uiSources = sourceFilesUnder(file('adapters/inbound/ui'));
  const coreEntry = read(file('index.ts'));
  const packageJson = read(file('package.json'));
  const report = read(file('domain/report/report.ts'));
  const evolve = read(file('domain/report/evolve-report.ts'));
  const repository = read(file('adapters/outbound/event-sourcing/event-sourced-report-repository.ts'));
  const memoryJournal = read(file('adapters/outbound/memory/in-memory-report-event-journal.ts'));
  const dispatcher = read(file('adapters/inbound/ui/report-ui-action.ts'));
  const seed = read(file('adapters/inbound/engine/create-report-seed.ts'));
  const uiState = read(file('adapters/inbound/ui/report-ui-state.ts'));
  const composition = read(file('composition/create-report-composition.ts'));
  const engine = read(file('engine.ts'));
  const commandUseCases = read(file('application/use-cases/create-report-command-use-cases.ts'));
  const deployMissionUseCase = read(file('application/use-cases/deploy-mission-report-use-case.ts'));
  const reportEvents = read(file('domain/report/report-event.ts'));
  const reportController = read('apps/components/report/report-http.controller.ts');
  const deployMissionTest = read(file('test/deploy-mission-report-use-case.test.ts'));
  const appReportPackage = read('apps/components/report/package.json');
  const appModule = read('apps/components/report/app.module.ts');
  const grpcController = read('apps/components/report/report.controller.ts');
  const reportProviders = read('apps/components/report/providers/report.providers.ts');
  const reportTokens = read('apps/components/report/providers/report.tokens.ts');
  const cqrsIndex = read('apps/components/report/cqrs/index.ts');
  const deployCommandHandler = read('apps/components/report/cqrs/handlers/deploy-mission-report.handler.ts');
  const readQueryHandler = read('apps/components/report/cqrs/handlers/read-report.handler.ts');
  const deployedEventHandler = read('apps/components/report/cqrs/handlers/report-mission-deployed.handler.ts');
  const allowedRootFiles = [
    file('README.md'),
    file('client.ts'),
    file('engine.ts'),
    file('index.ts'),
    file('package.json'),
    file('tsconfig.json'),
    file('ui.ts'),
  ];

  check(
    failures,
    rootFiles.every(item => allowedRootFiles.includes(item)),
    'report root exposes documented package entry files only',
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

  check(failures, !coreEntry.includes('adapters/'), 'core index does not export adapters', file('index.ts'));
  check(failures, !exists(file('application/services')), 'application orchestration uses the use-cases directory', file('application/services'));
  check(failures, !report.includes('documentId'), 'Report aggregate starts at Mission boundary', file('domain/report/report.ts'));
  check(failures, !evolve.includes('EventEnvelope'), 'domain replay does not depend on storage envelopes', file('domain/report/evolve-report.ts'));
  check(failures, !exists(file('application/commands')), 'feature command folders stay removed', file('application/commands'));
  check(failures, !exists(file('application/queries')), 'page query folders stay removed', file('application/queries'));
  check(failures, !exists(file('application/event-sourcing')), 'event sourcing stays in outbound adapter', file('application/event-sourcing'));
  check(failures, !exists(file('adapters/inbound/nest')), 'NestJS inbound adapter stays removed', file('adapters/inbound/nest'));
  check(failures, !exists(file('adapters/inbound/dapr-pubsub')), 'Dapr inbound adapter stays removed', file('adapters/inbound/dapr-pubsub'));
  check(failures, !exists(file('adapters/outbound/dapr')), 'Dapr outbound adapter stays removed', file('adapters/outbound/dapr'));
  check(failures, !exists(file('composition/create-report-sidecar.ts')), 'sidecar composition filename stays removed', file('composition/create-report-sidecar.ts'));
  check(failures, !composition.includes('createReportSidecar'), 'composition uses Report capability naming', 'create-report-composition.ts');
  check(failures, composition.includes('createReportComposition'), 'composition exposes Report composition factory', 'create-report-composition.ts');
  check(failures, composition.includes('createInMemoryReportComposition'), 'composition exposes local in-memory factory', 'create-report-composition.ts');
  check(failures, engine.includes("from './composition/create-report-composition.js'"), 'engine entry re-exports composition factory', 'engine.ts');
  check(failures, repository.includes('expectedSequence: input.expectedRevision'), 'repository appends with optimistic stream revision', 'event-sourced-report-repository.ts');
  check(failures, memoryJournal.includes('Event stream version conflict'), 'memory journal rejects stale append', 'in-memory-report-event-journal.ts');
  check(failures, reportEvents.includes('DocumentTrackingEvent'), 'Report event union includes document snapshot tracking events', 'report-event.ts');
  check(failures, evolve.includes("'document.snapshot_captured'"), 'Report replay restores document snapshot events', 'evolve-report.ts');
  check(failures, commandUseCases.includes('captureDocumentSnapshot(record.report, command.snapshot)'), 'document snapshot command appends a Report event', 'create-report-command-use-cases.ts');
  check(failures, deployMissionUseCase.includes('createDeployMissionReportUseCase'), 'deploy mission orchestration lives in application use-case', 'deploy-mission-report-use-case.ts');
  check(failures, packageJson.includes('"test": "vitest run --dir test"'), 'service-reporting exposes focused regression tests', 'package.json');
  check(failures, deployMissionTest.includes('records document snapshots through the Report event stream'), 'document snapshot event replay regression is tested', 'deploy-mission-report-use-case.test.ts');
  check(failures, reportController.indexOf("@Get('health')") < reportController.indexOf("@Get(':reportId')"), 'Report health route is registered before reportId route', 'report-http.controller.ts');
  check(failures, appReportPackage.includes('"@nestjs/cqrs"'), 'Report app declares NestJS CQRS runtime dependency', 'apps/components/report/package.json');
  check(failures, appModule.includes('CqrsModule'), 'Report app imports NestJS CqrsModule', 'apps/components/report/app.module.ts');
  check(failures, appModule.includes('...reportCommandHandlers'), 'Report app registers command handlers', 'apps/components/report/app.module.ts');
  check(failures, appModule.includes('...reportQueryHandlers'), 'Report app registers query handlers', 'apps/components/report/app.module.ts');
  check(failures, appModule.includes('...reportEventHandlers'), 'Report app registers event handlers', 'apps/components/report/app.module.ts');
  check(failures, reportTokens.includes('Symbol('), 'Report app uses symbol DI tokens', 'apps/components/report/providers/report.tokens.ts');
  check(failures, reportProviders.includes('createInMemoryReportComposition'), 'Report app providers own runtime composition wiring', 'apps/components/report/providers/report.providers.ts');
  check(failures, grpcController.includes('@Inject(REPORT_COMMANDS)'), 'gRPC controller injects command port through DI token', 'apps/components/report/report.controller.ts');
  check(failures, grpcController.includes('@Inject(REPORT_READER)'), 'gRPC controller injects reader port through DI token', 'apps/components/report/report.controller.ts');
  check(failures, reportController.includes('private readonly commandBus: CommandBus'), 'Report HTTP commands go through CommandBus', 'apps/components/report/report-http.controller.ts');
  check(failures, reportController.includes('private readonly queryBus: QueryBus'), 'Report HTTP queries go through QueryBus', 'apps/components/report/report-http.controller.ts');
  check(failures, !reportController.includes('REPORT_DEPLOY_MISSION') && !reportController.includes('REPORT_READER'), 'Report HTTP controller does not inject application ports directly', 'apps/components/report/report-http.controller.ts');
  check(failures, cqrsIndex.includes('reportCommandHandlers') && cqrsIndex.includes('reportQueryHandlers') && cqrsIndex.includes('reportEventHandlers'), 'Report CQRS handlers are grouped for module registration', 'apps/components/report/cqrs/index.ts');
  check(failures, deployCommandHandler.includes('@CommandHandler(DeployMissionReportCommand)'), 'DeployMissionReport command has a NestJS CQRS handler', 'deploy-mission-report.handler.ts');
  check(failures, deployCommandHandler.includes('private readonly eventBus: EventBus'), 'DeployMissionReport handler publishes through EventBus', 'deploy-mission-report.handler.ts');
  check(failures, deployCommandHandler.includes('new ReportMissionDeployedEvent'), 'DeployMissionReport handler emits app runtime event', 'deploy-mission-report.handler.ts');
  check(failures, readQueryHandler.includes('@QueryHandler(ReadReportQuery)'), 'ReadReport query has a NestJS CQRS handler', 'read-report.handler.ts');
  check(failures, deployedEventHandler.includes('@EventsHandler(ReportMissionDeployedEvent)'), 'Report mission deployed event has a NestJS CQRS handler', 'report-mission-deployed.handler.ts');
  check(failures, applicationSources.every(file => !/@nestjs[/']cqrs/.test(read(file))), 'service-reporting application stays independent from NestJS CQRS', 'application/');
  check(failures, domainSources.every(file => !/@nestjs[/']cqrs/.test(read(file))), 'service-reporting domain stays independent from NestJS CQRS', 'domain/');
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
  check(failures, !exists(file('adapters/inbound/engine/create-engine-trace-hierarchy-relation-inspector.ts')), 'Report does not validate Tracker graph relations', 'create-engine-trace-hierarchy-relation-inspector.ts');

  return failures;
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const failures = checkReportFitness();
  if (failures.length) {
    console.error(`Report fitness failed (${failures.length})`);
    failures.forEach(({ rule, detail }) => {
      console.error(`- ${rule}${detail ? `: ${detail}` : ''}`);
    });
    process.exitCode = 1;
  } else {
    console.log('Report fitness passed');
  }
}
