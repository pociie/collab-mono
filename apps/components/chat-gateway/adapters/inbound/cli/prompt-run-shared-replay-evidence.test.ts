import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  parsePromptRunSharedReplayEvidenceArgs,
  writePromptRunSharedReplayEvidence,
} from './prompt-run-shared-replay-evidence.js';

describe('prompt run shared replay evidence', () => {
  it('writes deterministic CLI/socket evidence and a validator-ready patch intake', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'prompt-run-shared-replay-'));
    const fixturePath = join(tempDir, 'fixture.json');
    const outputDir = join(tempDir, 'out');
    await writeFile(fixturePath, JSON.stringify({
      runId: 'shared-replay-p3',
      scenarioId: 'p3_shared_replay_coordination_drift',
      plan: 'resources/plan/harness/downstream-websocket-parity-production-evidence-task.md',
      execution: {
        provider: 'codex',
        model: 'gpt-5.5',
        workspacePath: '/workspace',
      },
      cliEvents: [
        { event: 'chat_trace_event', payload: { event: { type: 'route_workflow_expectation' } } },
        { event: 'run_trace_event', payload: { event: { type: 'context_assembly' } } },
        { event: 'chat_reply', payload: { content: 'done' } },
      ],
      socketEvents: [
        { event: 'chat_trace_event', payload: { event: { type: 'route_workflow_expectation' } } },
        { event: 'coordination_requested', payload: { coordination: { id: 'coordination-1' } } },
        { event: 'run_trace_event', payload: { event: { type: 'context_assembly' } } },
        { event: 'run_trace_event', payload: { event: { type: 'guardrail' } } },
        { event: 'chat_reply', payload: { content: 'done' } },
      ],
    }), 'utf8');

    const output = await writePromptRunSharedReplayEvidence({ fixturePath, outputDir });

    const cliEvidence = JSON.parse(await readFile(output.cliEvidencePath, 'utf8')) as Record<string, unknown>;
    const socketEvidence = JSON.parse(await readFile(output.socketEvidencePath, 'utf8')) as Record<string, unknown>;
    const comparison = JSON.parse(await readFile(output.comparisonPath, 'utf8')) as {
      classification: string;
      status: string;
      findings: Array<{ finding: string; observedEvidence: string }>;
      promotionIntakeDraft: Record<string, unknown>;
    };
    const intake = JSON.parse(await readFile(output.intakePath, 'utf8')) as Record<string, unknown>;

    expect(cliEvidence).toMatchObject({
      runId: 'shared-replay-p3',
      status: 'captured_by_chat_gateway_cli_shared_replay',
      execution: {
        executionSurface: 'local_cli_shared_replay',
        provider: 'codex',
        model: 'gpt-5.5',
        workspacePath: '/workspace',
      },
      sharedReplaySource: {
        kind: 'fixture',
        independentRunPair: false,
        expectedBehaviorDecisionRequired: false,
      },
    });
    expect(socketEvidence).toMatchObject({
      runId: 'shared-replay-p3',
      status: 'captured_by_chat_gateway_socket_shared_replay',
      capturedEvidence: {
        chatTraceEventLabels: [
          'chat_trace_event',
          'coordination_requested',
          'run_trace_event',
          'run_trace_event',
          'chat_reply',
        ],
      },
    });
    expect(comparison).toMatchObject({
      status: 'drift_detected',
      classification: 'patch_owned_drift',
      promotionIntakeDraft: {
        promotionDecision: 'open_patch_evidence_task',
        ownerModule: 'chat-gateway',
      },
    });
    expect(comparison.findings.map(finding => finding.observedEvidence)).toEqual([
      'coordination_requested: cli=0; socket=1',
      'run_trace_event.guardrail: cli=0; socket=1',
    ]);
    expect(intake).toMatchObject({
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'open_patch_evidence_task',
      changedArtifact: 'chat-gateway CLI/socket event-envelope parity regression',
    });
    expect(JSON.stringify(comparison)).not.toContain('done');
  });

  it('derives value-free shared replay evidence from stored CLI and socket envelope summaries', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'prompt-run-shared-replay-from-evidence-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    const socketEvidencePath = join(tempDir, 'socket-evidence.json');
    const outputDir = join(tempDir, 'out');
    await writeFile(cliEvidencePath, JSON.stringify({
      runId: 'live-cli-run',
      scenarioId: 'p3_live_codex_minimal_response',
      plan: 'resources/plan/harness/downstream-websocket-parity-production-evidence-task.md',
      execution: {
        provider: 'codex',
        model: 'gpt-5.5',
        workspacePath: '/workspace',
      },
      promptText: 'must not be copied',
      capturedEvidence: {
        eventEnvelopeSummary: [
          {
            surface: 'cli',
            label: 'chat_trace_event',
            originalLabel: 'chat_trace_event',
            payloadKeys: ['event', 'requestRef'],
            nestedEventKeys: ['summary', 'type'],
            nestedEventType: 'route_workflow_expectation',
            publicContractGateRequired: false,
          },
          {
            surface: 'cli',
            label: 'run_trace_event',
            originalLabel: 'run_trace_event',
            payloadKeys: ['event'],
            nestedEventKeys: ['detail', 'type'],
            nestedEventType: 'context_assembly',
            publicContractGateRequired: false,
          },
        ],
      },
    }), 'utf8');
    await writeFile(socketEvidencePath, JSON.stringify({
      runId: 'live-socket-run',
      scenarioId: 'p3_live_codex_minimal_response',
      execution: {
        provider: 'codex',
        model: 'gpt-5.5',
        workspacePath: '/workspace',
      },
      capturedEvidence: {
        eventEnvelopeSummary: [
          {
            surface: 'socket',
            label: 'chat_trace_event',
            originalLabel: 'chat_trace_event',
            payloadKeys: ['event', 'requestRef'],
            nestedEventKeys: ['summary', 'type'],
            nestedEventType: 'route_workflow_expectation',
            publicContractGateRequired: false,
          },
          {
            surface: 'socket',
            label: 'coordination_requested',
            originalLabel: 'coordination_requested',
            payloadKeys: ['coordination'],
            nestedEventKeys: [],
            publicContractGateRequired: false,
          },
          {
            surface: 'socket',
            label: 'run_trace_event',
            originalLabel: 'run_trace_event',
            payloadKeys: ['event'],
            nestedEventKeys: ['detail', 'type'],
            nestedEventType: 'context_assembly',
            publicContractGateRequired: false,
          },
        ],
      },
    }), 'utf8');

    const output = await writePromptRunSharedReplayEvidence({
      cliEvidencePath,
      socketEvidencePath,
      replayRunId: 'shared-replay-from-live',
      outputDir,
    });

    const cliEvidence = JSON.parse(await readFile(output.cliEvidencePath, 'utf8')) as Record<string, unknown>;
    const socketEvidence = JSON.parse(await readFile(output.socketEvidencePath, 'utf8')) as Record<string, unknown>;
    const comparison = JSON.parse(await readFile(output.comparisonPath, 'utf8')) as {
      classification: string;
      status: string;
      findings: Array<{ finding: string; observedEvidence: string }>;
      replaySourceSignal?: string;
      promotionIntakeDraft?: {
        evidenceSearchPlan?: readonly string[];
        rejectedEvidence?: readonly string[];
      };
    };

    expect(cliEvidence).toMatchObject({
      runId: 'shared-replay-from-live',
      scenarioId: 'p3_live_codex_minimal_response',
      status: 'captured_by_chat_gateway_cli_shared_replay',
      sharedReplaySource: {
        kind: 'stored_event_envelope_summary',
        cliRunId: 'live-cli-run',
        socketRunId: 'live-socket-run',
        independentRunPair: true,
        expectedBehaviorDecisionRequired: true,
      },
    });
    expect(socketEvidence).toMatchObject({
      sharedReplaySource: {
        kind: 'stored_event_envelope_summary',
        cliRunId: 'live-cli-run',
        socketRunId: 'live-socket-run',
        independentRunPair: true,
        expectedBehaviorDecisionRequired: true,
      },
    });
    expect(JSON.stringify(cliEvidence)).toContain('expected-behavior decision');
    expect(comparison).toMatchObject({
      status: 'drift_detected',
      classification: 'patch_owned_drift',
    });
    expect(comparison.findings.map(finding => finding.observedEvidence)).toEqual([
      'coordination_requested: cli=0; socket=1',
    ]);
    expect(comparison.replaySourceSignal).toBe(
      'shared replay source signal: kind=stored_event_envelope_summary; cliRunId=live-cli-run; socketRunId=live-socket-run; independentRunPair=true; expectedBehaviorDecisionRequired=true',
    );
    expect(comparison.promotionIntakeDraft?.evidenceSearchPlan).toContain(comparison.replaySourceSignal);
    expect(comparison.promotionIntakeDraft?.rejectedEvidence).toContain(
      'Do not treat shared replay source metadata as product behavior approval before the expected-behavior decision is selected.',
    );
    expect(JSON.stringify(cliEvidence)).not.toContain('must not be copied');
    expect(JSON.stringify(comparison)).not.toContain('must not be copied');
  });

  it('requires fixture and output directory arguments', () => {
    expect(() => parsePromptRunSharedReplayEvidenceArgs([])).toThrow('--output-dir is required.');
    expect(() => parsePromptRunSharedReplayEvidenceArgs(['--fixture', 'fixture.json'])).toThrow('--output-dir is required.');
    expect(() => parsePromptRunSharedReplayEvidenceArgs([
      '--cli-evidence', 'cli.json',
      '--socket-evidence', 'socket.json',
      '--output-dir', 'out',
    ])).toThrow('--fixture or --cli-evidence, --socket-evidence, and --run-id are required.');
    expect(parsePromptRunSharedReplayEvidenceArgs([
      '--cli-evidence', 'cli.json',
      '--socket-evidence', 'socket.json',
      '--run-id', 'shared-run',
      '--output-dir', 'out',
    ])).toEqual({
      cliEvidencePath: 'cli.json',
      socketEvidencePath: 'socket.json',
      replayRunId: 'shared-run',
      outputDir: 'out',
    });
  });
});
