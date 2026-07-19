import { describe, expect, it } from 'vitest';
import {
  InMemoryAgentTraceRepository,
} from '../adapters/outbound/in-memory/in-memory-agent-trace-repository.js';
import {
  InMemoryWorkflowQualityProfileRepository,
} from '../adapters/outbound/in-memory/in-memory-workflow-quality-profile-repository.js';
import type { HarnessMetricConfigRepository } from '../application/ports/outbound/repositories.js';
import {
  createRecordExecutionTraceUseCase,
  ExecutionTraceRecordingWriter,
  type ExecutionTraceInitializationAssembly,
} from '../application/use-cases/record-execution-trace-use-case.js';
import {
  createRecordWorkflowObservationUseCase,
  WorkflowObservationRecordingRunner,
  type WorkflowQualityProfileAssembly,
} from '../application/use-cases/record-workflow-observation-use-case.js';
import {
  QualityProfile,
  type WorkflowObservation,
} from '../domain/quality/index.js';

describe('record runtime observation use-cases', () => {
  it('records an execution trace lifecycle through the trace writer collaborator', () => {
    const repository = new InMemoryAgentTraceRepository();
    const writer = new ExecutionTraceRecordingWriter(repository);

    writer.initialize({ runId: 'run-trace' });
    writer.append({
      runId: 'run-trace',
      event: {
        kind: 'agent_message',
        agentId: 'agent-primary',
        content: 'Starting.',
        ts: 10,
      },
    });
    writer.complete('run-trace');

    const trace = repository.findByRunId('run-trace');
    expect(trace?.runId).toBe('run-trace');
    expect(trace?.events).toHaveLength(1);
    expect(trace?.isStreaming).toBe(false);
  });

  it('keeps the execution trace inbound port delegated to the writer collaborator', () => {
    const repository = new InMemoryAgentTraceRepository();
    const useCase = createRecordExecutionTraceUseCase(repository);

    useCase.init({ runId: 'run-port' });
    useCase.append({
      runId: 'run-port',
      event: {
        kind: 'tool_call',
        agentId: 'agent-primary',
        toolName: 'read_file',
        status: 'success',
        args: {
          paths: ['src/app.ts'],
        },
        ts: 20,
      },
    });
    useCase.complete('run-port');

    const trace = repository.findByRunId('run-port');
    expect(trace?.events[0]).toMatchObject({
      kind: 'tool_call',
      agentId: 'agent-primary',
      toolName: 'read_file',
      status: 'success',
    });
    expect(trace?.isStreaming).toBe(false);
  });

  it('uses the injected runtime clock for execution trace lifecycle timestamps', () => {
    const repository = new InMemoryAgentTraceRepository();
    const observedTimes = [1_000, 1_250];
    const useCase = createRecordExecutionTraceUseCase(repository, {
      clock: {
        now: () => new Date('2026-06-30T00:00:00.000Z'),
        nowMs: () => observedTimes.shift() ?? 1_250,
      },
    });

    useCase.init({ runId: 'run-clocked-trace' });
    useCase.complete('run-clocked-trace');

    expect(repository.findByRunId('run-clocked-trace')).toMatchObject({
      startedAt: 1_000,
      completedAt: 1_250,
      isStreaming: false,
    });
  });

  it('assembles initial execution trace through an injected initialization assembler', () => {
    const repository = new InMemoryAgentTraceRepository();
    const received: unknown[] = [];
    const initializationAssembler: ExecutionTraceInitializationAssembly = {
      assemble(input) {
        received.push(input);
        return {
          runId: input.runId,
          events: [{
            kind: 'reasoning_step',
            agentId: 'agent-bootstrap',
            summary: 'Injected trace initialization.',
            ts: 99,
          }],
          isStreaming: true,
          startedAt: 99,
        };
      },
    };
    const useCase = createRecordExecutionTraceUseCase(repository, {
      initializationAssembler,
    });

    useCase.init({ runId: 'run-injected-trace' });

    expect(repository.findByRunId('run-injected-trace')).toEqual({
      runId: 'run-injected-trace',
      events: [{
        kind: 'reasoning_step',
        agentId: 'agent-bootstrap',
        summary: 'Injected trace initialization.',
        ts: 99,
      }],
      isStreaming: true,
      startedAt: 99,
    });
    expect(received).toEqual([{ runId: 'run-injected-trace' }]);
  });

  it('records workflow observations through the quality profile runner collaborator', () => {
    const profileRepo = new InMemoryWorkflowQualityProfileRepository();
    const metricRepo = emptyMetricRepository();
    const runner = new WorkflowObservationRecordingRunner({
      profileSource: profileRepo,
      profileWriter: profileRepo,
      metricSource: metricRepo,
    });

    runner.record({
      declarationId: 'workflow-1',
      observation: observationFor('workflow-1', 'run-quality'),
    });

    const profile = profileRepo.findByDeclaration('workflow-1');
    expect(profile?.declarationId).toBe('workflow-1');
    expect(profile?.observations).toHaveLength(1);
    expect(profile?.observations[0]?.runId).toBe('run-quality');
    expect(profile?.signals).toEqual([]);
  });

  it('assembles workflow quality profile through an injected profile assembler', () => {
    const profileRepo = new InMemoryWorkflowQualityProfileRepository();
    const received: unknown[] = [];
    const profileAssembler: WorkflowQualityProfileAssembly = {
      assemble(input) {
        received.push({
          declarationId: input.declarationId,
          hasExistingProfile: input.existingProfile !== undefined,
        });
        return QualityProfile.start({
          id: `injected-${input.declarationId}`,
          declarationId: input.declarationId,
        });
      },
    };
    const runner = new WorkflowObservationRecordingRunner({
      profileSource: profileRepo,
      profileWriter: profileRepo,
      metricSource: emptyMetricRepository(),
      profileAssembler,
    });

    runner.record({
      declarationId: 'workflow-injected',
      observation: observationFor('workflow-injected', 'run-injected-quality'),
    });

    expect(profileRepo.findByDeclaration('workflow-injected')).toMatchObject({
      id: 'injected-workflow-injected',
      declarationId: 'workflow-injected',
      observations: [expect.objectContaining({
        runId: 'run-injected-quality',
      })],
    });
    expect(received).toEqual([{
      declarationId: 'workflow-injected',
      hasExistingProfile: false,
    }]);
  });

  it('keeps the workflow observation inbound port delegated to the runner collaborator', () => {
    const profileRepo = new InMemoryWorkflowQualityProfileRepository();
    const useCase = createRecordWorkflowObservationUseCase(
      profileRepo,
      emptyMetricRepository(),
    );

    useCase.conduct({
      declarationId: 'workflow-2',
      observation: observationFor('workflow-2', 'run-port-quality'),
    });

    expect(profileRepo.findByDeclaration('workflow-2')?.observations[0]?.runId)
      .toBe('run-port-quality');
  });
});

const emptyMetricRepository = (): HarnessMetricConfigRepository => ({
  findAll: () => [],
  saveAll: () => {},
});

const observationFor = (
  declarationId: string,
  runId: string,
): WorkflowObservation => ({
  runId,
  declarationId,
  capturedAt: new Date('2026-01-01T00:00:00.000Z'),
  spans: {
    agentTurns: 1,
    toolCalls: 2,
    failedToolCalls: 0,
    handoffs: 0,
    guardrailRejections: 0,
    totalTokens: 500,
    durationMs: 1200,
    reasoningSteps: 4,
  },
  outcome: 'completed',
});
