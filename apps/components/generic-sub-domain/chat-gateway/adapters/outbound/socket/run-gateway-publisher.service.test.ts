import { describe, expect, it, vi } from 'vitest';
import { RunGatewayPublisherService } from './run-gateway-publisher.service.js';

describe('RunGatewayPublisherService public compatibility', () => {
  it('keeps all six public event envelopes exact and shadow-free', () => {
    const emit = vi.fn();
    const client = { emit } as never;
    const publisher = new RunGatewayPublisherService();
    const orchestrator = { id: 'run-1', status: 'running' } as never;
    const subAgent = { id: 'sub-1', status: 'running' } as never;
    const trace = { type: 'reasoning_delta', status: 'running' } as never;
    const manifest = { id: 'manifest-1' } as never;

    publisher.orchestratorRunStarted(client, orchestrator);
    publisher.orchestratorRunUpdated(client, orchestrator);
    publisher.subAgentRunStarted(client, subAgent);
    publisher.subAgentRunUpdated(client, subAgent);
    publisher.runTraceRecorded(client, trace);
    publisher.runtimeManifestSnapshotRecorded(client, manifest);

    expect(emit.mock.calls).toEqual([
      ['orchestrator_run_started', { run: orchestrator }],
      ['orchestrator_run_updated', { run: orchestrator }],
      ['sub_agent_run_started', { run: subAgent }],
      ['sub_agent_run_updated', { run: subAgent }],
      ['run_trace_event', { event: trace }],
      ['runtime_manifest_snapshot', { manifest }],
    ]);
    expect(JSON.stringify(emit.mock.calls)).not.toMatch(
      /executionMode|shadow|policyVersion|workstreams|capabilityIds|enforcementPosture/,
    );
  });
});
