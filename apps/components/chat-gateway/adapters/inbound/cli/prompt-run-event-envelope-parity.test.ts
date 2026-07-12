import { describe, expect, it } from 'vitest';
import {
  comparePromptRunEventEnvelopeEvidence,
  comparePromptRunEventEnvelopes,
  summarizePromptRunEventEnvelopes,
} from './prompt-run-event-envelope-parity.js';

describe('prompt run event envelope parity', () => {
  it('matches CLI and socket captures by event labels and envelope shape without comparing AI text values', () => {
    const cliEvents = [
      {
        event: 'reply_delta',
        payload: {
          delta: 'CLI text',
          requestRef: { id: 'request-1' },
          taskRef: { id: 'task-1', status: 'running' },
        },
      },
      {
        event: 'chat_trace_event',
        payload: {
          event: {
            type: 'route_workflow_expectation',
            routeKind: 'model_response',
            routeWorkflowExpectation: { routeKind: 'model_response' },
          },
          requestRef: { id: 'request-1' },
          taskRef: { id: 'task-1', status: 'running' },
        },
      },
      {
        event: 'chat_reply',
        payload: {
          content: 'CLI final text',
          requestRef: { id: 'request-1' },
          taskRef: { id: 'task-1', status: 'completed' },
        },
      },
    ];
    const socketEvents = [
      {
        event: 'chat_reply_delta',
        payload: {
          delta: 'Socket text',
          requestRef: { id: 'request-1' },
          taskRef: { id: 'task-1', status: 'running' },
        },
      },
      {
        event: 'chat_trace_event',
        payload: {
          event: {
            type: 'route_workflow_expectation',
            routeKind: 'workspace_edit_plan',
            routeWorkflowExpectation: { routeKind: 'workspace_edit_plan' },
          },
          requestRef: { id: 'request-1' },
          taskRef: { id: 'task-1', status: 'running' },
        },
      },
      {
        event: 'chat_reply',
        payload: {
          content: 'Socket final text',
          requestRef: { id: 'request-1' },
          taskRef: { id: 'task-1', status: 'completed' },
        },
      },
    ];

    const comparison = comparePromptRunEventEnvelopes({
      cliEvents,
      socketEvents,
      cliScenario: {
        scenarioId: 'socket_work_directory_edit_smoke',
        providerId: 'openai',
        model: 'gpt-test',
        workspacePath: '/repo',
      },
      socketScenario: {
        scenarioId: 'socket_work_directory_edit_smoke',
        providerId: 'openai',
        model: 'gpt-test',
        workspacePath: '/repo',
      },
    });

    expect(comparison.status).toBe('match');
    expect(comparison.classification).toBe('no_drift');
    expect(comparison.findings).toEqual([]);
    expect(comparison.cliEventEnvelopes.map(event => event.label)).toEqual([
      'chat_reply_delta',
      'chat_trace_event',
      'chat_reply',
    ]);
  });

  it('classifies missing labels and envelope mismatches as patch-owned drift', () => {
    const comparison = comparePromptRunEventEnvelopes({
      cliEvents: [{
        event: 'chat_trace_event',
        payload: {
          event: {
            type: 'route_workflow_expectation',
            routeKind: 'model_response',
          },
          requestRef: { id: 'request-1' },
        },
      }],
      socketEvents: [
        {
          event: 'chat_trace_event',
          payload: {
            event: {
              type: 'route_workflow_expectation',
              routeKind: 'model_response',
              routeContract: { routeKind: 'model_response' },
            },
            requestRef: { id: 'request-1' },
            taskRef: { id: 'task-1', status: 'running' },
          },
        },
        {
          event: 'chat_reply',
          payload: {
            content: 'done',
            requestRef: { id: 'request-1' },
          },
        },
      ],
    });

    expect(comparison.status).toBe('drift_detected');
    expect(comparison.classification).toBe('patch_owned_drift');
    expect(comparison.findings).toEqual([
      expect.objectContaining({ finding: 'event_label_count_drift' }),
      expect.objectContaining({ finding: 'payload_envelope_shape_drift' }),
      expect.objectContaining({ finding: 'diagnostic_event_envelope_shape_drift' }),
    ]);
  });

  it('classifies run trace count drift by nested trace type', () => {
    const comparison = comparePromptRunEventEnvelopes({
      cliEvents: [
        {
          event: 'run_trace_event',
          payload: { event: { type: 'context_assembly' } },
        },
        {
          event: 'run_trace_event',
          payload: { event: { type: 'guardrail' } },
        },
      ],
      socketEvents: [
        {
          event: 'run_trace_event',
          payload: { event: { type: 'context_assembly' } },
        },
        {
          event: 'run_trace_event',
          payload: { event: { type: 'context_assembly' } },
        },
        {
          event: 'run_trace_event',
          payload: { event: { type: 'guardrail' } },
        },
        {
          event: 'run_trace_event',
          payload: { event: { type: 'guardrail' } },
        },
      ],
    });

    expect(comparison.status).toBe('drift_detected');
    expect(comparison.classification).toBe('patch_owned_drift');
    expect(comparison.findings.map(finding => finding.observedEvidence)).toEqual([
      'run_trace_event.context_assembly: cli=1; socket=2',
      'run_trace_event.guardrail: cli=1; socket=2',
    ]);
    expect(comparison.findings).toEqual([
      expect.objectContaining({ finding: 'run_trace_event_type_count_drift' }),
      expect.objectContaining({ finding: 'run_trace_event_type_count_drift' }),
    ]);
  });

  it('keeps scenario identity mismatches inconclusive instead of calling them runtime drift', () => {
    const comparison = comparePromptRunEventEnvelopes({
      cliEvents: [{ event: 'chat_reply', payload: { content: 'done' } }],
      socketEvents: [{ event: 'chat_reply', payload: { content: 'done' } }],
      cliScenario: {
        scenarioId: 'cli_work_directory_edit_smoke',
        providerId: 'openai',
        model: 'gpt-test',
        workspacePath: '/repo/a',
      },
      socketScenario: {
        scenarioId: 'socket_work_directory_edit_smoke',
        providerId: 'openai',
        model: 'gpt-test',
        workspacePath: '/repo/b',
      },
    });

    expect(comparison.status).toBe('inconclusive');
    expect(comparison.classification).toBe('out_of_scope');
    expect(comparison.findings).toEqual([
      expect.objectContaining({
        finding: 'scenario_identity_mismatch',
        classification: 'out_of_scope',
      }),
    ]);
  });

  it('requires a public contract gate for top-level diagnostic material in socket payloads', () => {
    const comparison = comparePromptRunEventEnvelopes({
      cliEvents: [{
        event: 'chat_trace_event',
        payload: {
          event: { type: 'route_workflow_expectation', routeKind: 'model_response' },
        },
      }],
      socketEvents: [{
        event: 'chat_trace_event',
        payload: {
          event: { type: 'route_workflow_expectation', routeKind: 'model_response' },
          routeWorkflowExpectation: { routeKind: 'model_response' },
        },
      }],
    });

    expect(comparison.status).toBe('drift_detected');
    expect(comparison.classification).toBe('public_contract_gate_required');
    expect(comparison.findings).toContainEqual(expect.objectContaining({
      finding: 'socket_public_payload_expansion',
      classification: 'public_contract_gate_required',
    }));
  });

  it('summarizes event envelopes without copying payload values', () => {
    const summary = summarizePromptRunEventEnvelopes([
      {
        event: 'chat_trace_event',
        payload: {
          event: {
            type: 'terminal',
            command: 'secret command',
            status: 'blocked',
          },
          requestRef: { id: 'request-1' },
        },
      },
    ], 'cli');

    expect(summary).toEqual([{
      surface: 'cli',
      label: 'chat_trace_event',
      originalLabel: 'chat_trace_event',
      payloadKeys: ['event', 'requestRef'],
      nestedEventKeys: ['command', 'status', 'type'],
      nestedEventType: 'terminal',
      publicContractGateRequired: false,
    }]);
    expect(JSON.stringify(summary)).not.toContain('secret command');
  });

  it('compares CLI and socket evidence records from stored event envelope summaries', () => {
    const cliSummary = summarizePromptRunEventEnvelopes([
      {
        event: 'reply_delta',
        payload: {
          delta: 'cli text',
          requestRef: { id: 'request-1' },
        },
      },
      {
        event: 'chat_reply',
        payload: {
          content: 'cli final',
          requestRef: { id: 'request-1' },
        },
      },
    ], 'cli');
    const socketSummary = summarizePromptRunEventEnvelopes([
      {
        event: 'chat_reply_delta',
        payload: {
          delta: 'socket text',
          requestRef: { id: 'request-1' },
        },
      },
      {
        event: 'chat_reply',
        payload: {
          content: 'socket final',
          requestRef: { id: 'request-1' },
        },
      },
    ], 'socket');

    const comparison = comparePromptRunEventEnvelopeEvidence({
      cliEvidence: {
        runId: 'run-cli',
        scenarioId: 'workspace-parity',
        execution: {
          provider: 'openai',
          model: 'gpt-test',
          workspacePath: '/repo',
        },
        capturedEvidence: {
          eventEnvelopeSummary: cliSummary,
        },
      },
      socketEvidence: {
        runId: 'run-socket',
        scenarioId: 'workspace-parity',
        execution: {
          provider: 'openai',
          model: 'gpt-test',
          workspacePath: '/repo',
        },
        capturedEvidence: {
          eventEnvelopeSummary: socketSummary,
        },
      },
    });

    expect(comparison.status).toBe('match');
    expect(comparison.classification).toBe('no_drift');
    expect(comparison.comparedEventCount).toBe(2);
    expect(JSON.stringify(comparison)).not.toContain('socket final');
  });

  it('keeps single independent stored count drift inconclusive before patch-owned drift', () => {
    const comparison = comparePromptRunEventEnvelopeEvidence({
      cliEvidence: {
        runId: 'run-cli',
        scenarioId: 'workspace-parity',
        execution: {
          provider: 'openai',
          model: 'gpt-test',
          workspacePath: '/repo',
        },
        capturedEvidence: {
          eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
            { event: 'chat_reply', payload: { content: 'cli final' } },
          ], 'cli'),
        },
      },
      socketEvidence: {
        runId: 'run-socket',
        scenarioId: 'workspace-parity',
        execution: {
          provider: 'openai',
          model: 'gpt-test',
          workspacePath: '/repo',
        },
        capturedEvidence: {
          eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
            { event: 'coordination_requested', payload: { coordination: { id: 'coordination-1' } } },
            { event: 'chat_reply', payload: { content: 'socket final' } },
          ], 'socket'),
        },
      },
    });

    expect(comparison.status).toBe('inconclusive');
    expect(comparison.classification).toBe('missing_capture_evidence');
    expect(comparison.findings).toEqual([
      expect.objectContaining({
        finding: 'single_independent_run_event_label_count_drift',
        classification: 'missing_capture_evidence',
        observedEvidence: 'coordination_requested: cli=0; socket=1',
      }),
    ]);
  });

  it('keeps malformed evidence records inconclusive before drift classification', () => {
    const comparison = comparePromptRunEventEnvelopeEvidence({
      cliEvidence: {
        scenarioId: 'workspace-parity',
        execution: {
          provider: 'openai',
          model: 'gpt-test',
          workspacePath: '/repo',
        },
        capturedEvidence: {
          eventEnvelopeSummary: [],
          missingOrMalformedEvidence: 'selected_route_not_emitted',
        },
      },
      socketEvidence: {
        scenarioId: 'workspace-parity',
        execution: {
          provider: 'openai',
          model: 'gpt-test',
          workspacePath: '/repo',
        },
        capturedEvidence: {
          eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
            { event: 'chat_reply', payload: { content: 'done' } },
          ], 'socket'),
        },
      },
    });

    expect(comparison.status).toBe('inconclusive');
    expect(comparison.classification).toBe('missing_capture_evidence');
    expect(comparison.findings).toEqual([
      expect.objectContaining({ finding: 'missing_capture_evidence' }),
      expect.objectContaining({ finding: 'missing_or_malformed_capture_evidence' }),
    ]);
  });
});
