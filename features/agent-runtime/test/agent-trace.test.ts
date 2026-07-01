import { describe, expect, it } from 'vitest';
import {
  InMemoryAgentTraceRepository,
} from '../adapters/outbound/in-memory/in-memory-agent-trace-repository.js';
import {
  AgentTrace,
  AgentTraceTimestamp,
  appendTraceEvent,
  cloneAgentExecutionTrace,
  completeTrace,
  createTrace,
  type AgentExecutionTrace,
  type AgentTraceEvent,
} from '../domain/trace/index.js';

describe('AgentExecutionTrace', () => {
  it('expresses trace timestamps as a domain value object', () => {
    expect(AgentTraceTimestamp.from(123).value()).toBe(123);
    expect(AgentTraceTimestamp.now().value()).toEqual(expect.any(Number));
  });

  it('owns event recording and streaming state through an aggregate root', () => {
    const trace = AgentTrace.start({
      runId: 'run-root',
      startedAt: 100,
    });
    const event: AgentTraceEvent = {
      kind: 'tool_call',
      agentId: 'agent-1',
      toolName: 'read_file',
      status: 'success',
      ts: 1,
      args: {
        paths: ['src/app.ts'],
      },
    };

    trace.recordEvent(event);
    (event.args as { paths: string[] }).paths.push('source-mutated.ts');

    const log = trace.eventLog();
    expect(log.hasEvents()).toBe(true);
    expect(log.eventCount()).toBe(1);
    expect((log.events()[0] as Extract<AgentTraceEvent, { kind: 'tool_call' }>).args)
      .toEqual({ paths: ['src/app.ts'] });

    const logSnapshot = log.snapshot() as unknown as {
      events: Array<Extract<AgentTraceEvent, { kind: 'tool_call' }>>;
    };
    (logSnapshot.events[0]!.args as { paths: string[] }).paths.push('snapshot-mutated.ts');

    expect((log.events()[0] as Extract<AgentTraceEvent, { kind: 'tool_call' }>).args)
      .toEqual({ paths: ['src/app.ts'] });

    trace.complete({ completedAt: 200 });
    expect(trace.streamingState().snapshot()).toEqual({
      runId: 'run-root',
      isStreaming: false,
      startedAt: 100,
      completedAt: 200,
    });
    expect(trace.streamingState().isComplete()).toBe(true);
  });

  it('expresses trace observation as a reusable read value object', () => {
    const trace = AgentTrace.start({
      runId: 'run-observation',
      startedAt: 100,
    });

    trace.recordEvent({
      kind: 'tool_call',
      agentId: 'agent-1',
      toolName: 'read_file',
      status: 'success',
      args: {
        paths: ['src/app.ts'],
      },
      ts: 1,
    });
    trace.complete({ completedAt: 200 });

    const observation = trace.observation();
    const snapshot = observation.snapshot() as MutableTraceObservationSnapshot;
    const executionTrace = observation.executionTrace() as MutableTraceFixture;

    (snapshot.eventLog.events[0]!.args as { paths: string[] }).paths.push('snapshot-mutated.ts');
    executionTrace.events[0]!.args.paths.push('execution-mutated.ts');

    expect(observation.runId()).toBe('run-observation');
    expect(observation.hasEvents()).toBe(true);
    expect(observation.eventCount()).toBe(1);
    expect(observation.isStreaming()).toBe(false);
    expect(observation.isComplete()).toBe(true);
    expect(observation.streamingState().snapshot()).toEqual({
      runId: 'run-observation',
      isStreaming: false,
      startedAt: 100,
      completedAt: 200,
    });
    expect((observation.eventLog().events()[0] as Extract<AgentTraceEvent, { kind: 'tool_call' }>).args)
      .toEqual({ paths: ['src/app.ts'] });
    expect((trace.snapshot().events[0] as Extract<AgentTraceEvent, { kind: 'tool_call' }>).args)
      .toEqual({ paths: ['src/app.ts'] });
  });

  it('answers event log summary as a reusable domain value object', () => {
    const trace = AgentTrace.start({
      runId: 'run-summary',
      startedAt: 100,
    });

    trace.recordEvent({
      kind: 'agent_message',
      agentId: 'agent-primary',
      content: 'Start work.',
      ts: 1,
    });
    trace.recordEvent({
      kind: 'tool_call',
      agentId: 'agent-primary',
      toolName: 'read_file',
      status: 'success',
      args: {
        paths: ['src/app.ts'],
      },
      ts: 2,
    });
    trace.recordEvent({
      kind: 'handoff',
      fromAgentId: 'agent-primary',
      toAgentId: 'agent-reviewer',
      ts: 3,
    });
    trace.recordEvent({
      kind: 'web_search',
      query: 'context engineering',
      ts: 4,
    });

    const log = trace.eventLog();
    const snapshot = log.snapshot() as MutableTraceEventLogSnapshot;
    const events = trace.eventsSnapshot() as MutableTraceFixture['events'];

    expect(log.eventCount()).toBe(4);
    expect(log.eventKinds()).toEqual(['agent_message', 'tool_call', 'handoff', 'web_search']);
    expect(log.agentIds()).toEqual(['agent-primary', 'agent-reviewer']);
    expect(log.toolCallCount()).toBe(1);
    expect(log.handoffCount()).toBe(1);
    expect(log.latestTimestamp()).toBe(4);
    expect(snapshot).toMatchObject({
      runId: 'run-summary',
      eventCount: 4,
      eventKinds: ['agent_message', 'tool_call', 'handoff', 'web_search'],
      agentIds: ['agent-primary', 'agent-reviewer'],
      toolCallCount: 1,
      handoffCount: 1,
      latestTimestamp: 4,
    });

    snapshot.eventKinds.push('file_change');
    snapshot.agentIds.push('agent-mutated');
    snapshot.events[1]!.kind = 'agent_message';
    (snapshot.events[1] as Extract<AgentTraceEvent, { kind: 'tool_call' }>).args = {
      paths: ['snapshot-mutated.ts'],
    };
    (events[1]!.args as { paths: string[] }).paths.push('events-snapshot-mutated.ts');

    expect(log.eventKinds()).toEqual(['agent_message', 'tool_call', 'handoff', 'web_search']);
    expect(log.agentIds()).toEqual(['agent-primary', 'agent-reviewer']);
    expect((log.events()[1] as Extract<AgentTraceEvent, { kind: 'tool_call' }>).args)
      .toEqual({ paths: ['src/app.ts'] });
    expect((trace.snapshot().events[1] as Extract<AgentTraceEvent, { kind: 'tool_call' }>).args)
      .toEqual({ paths: ['src/app.ts'] });
  });

  it('keeps appended tool-call payloads isolated', () => {
    const trace = createTrace('run-1');
    const event: AgentTraceEvent = {
      kind: 'tool_call',
      agentId: 'agent-1',
      toolName: 'read_file',
      status: 'success',
      ts: 1,
      args: {
        paths: ['src/app.ts'],
      },
    };

    const nextTrace = appendTraceEvent(trace, event);
    (event.args as { paths: string[] }).paths.push('source-mutated.ts');

    const cloned = cloneAgentExecutionTrace(nextTrace) as MutableTraceFixture;
    (cloned.events[0].args as { paths: string[] }).paths.push('clone-mutated.ts');

    const stable = cloneAgentExecutionTrace(nextTrace) as MutableTraceFixture;
    expect(stable.events[0].args.paths).toEqual(['src/app.ts']);
    expect((event.args as { paths: string[] }).paths).toEqual(['src/app.ts', 'source-mutated.ts']);
  });

  it('completes a cloned trace without sharing event payloads', () => {
    const trace = appendTraceEvent(createTrace('run-1'), {
      kind: 'tool_call',
      agentId: 'agent-1',
      toolName: 'read_file',
      status: 'success',
      ts: 1,
      args: {
        paths: ['src/app.ts'],
      },
    });

    const completed = completeTrace(trace) as MutableTraceFixture;
    (completed.events[0].args as { paths: string[] }).paths.push('completed-mutated.ts');

    const original = cloneAgentExecutionTrace(trace) as MutableTraceFixture;
    expect(original.events[0].args.paths).toEqual(['src/app.ts']);
    expect(completed.isStreaming).toBe(false);
  });
});

describe('InMemoryAgentTraceRepository', () => {
  it('does not expose stored trace instances through save or find', () => {
    const repository = new InMemoryAgentTraceRepository();
    const trace = appendTraceEvent(createTrace('run-1'), {
      kind: 'tool_call',
      agentId: 'agent-1',
      toolName: 'read_file',
      status: 'success',
      ts: 1,
      args: {
        paths: ['src/app.ts'],
      },
    }) as MutableTraceFixture;

    repository.save(trace);
    (trace.events[0].args as { paths: string[] }).paths.push('source-mutated.ts');

    const found = repository.findByRunId('run-1') as MutableTraceFixture | undefined;
    expect(found?.events[0].args.paths).toEqual(['src/app.ts']);
    found?.events[0].args.paths.push('found-mutated.ts');

    const foundAgain = repository.findByRunId('run-1') as MutableTraceFixture | undefined;
    expect(foundAgain?.events[0].args.paths).toEqual(['src/app.ts']);
  });
});

type MutableTraceFixture = AgentExecutionTrace & {
  events: Array<AgentTraceEvent & {
    args: {
      paths: string[];
    };
  }>;
};

type MutableTraceEventLogSnapshot = ReturnType<ReturnType<AgentTrace['eventLog']>['snapshot']> & {
  events: Array<AgentTraceEvent & {
    args?: {
      paths: string[];
    };
  }>;
  eventKinds: AgentTraceEvent['kind'][];
  agentIds: string[];
};

type MutableTraceObservationSnapshot = ReturnType<ReturnType<AgentTrace['observation']>['snapshot']> & {
  eventLog: MutableTraceEventLogSnapshot;
};
