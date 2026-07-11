import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import {
  comparePromptRunEventEnvelopeEvidenceFiles,
  parsePromptRunEventEnvelopeEvidenceComparatorArgs,
} from './prompt-run-event-envelope-evidence-comparator.js';
import { summarizePromptRunEventEnvelopes } from './prompt-run-event-envelope-parity.js';

describe('prompt run event envelope evidence comparator', () => {
  it('compares stored CLI and socket evidence files and writes patch evidence output', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'prompt-run-envelope-comparison-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    const socketEvidencePath = join(tempDir, 'socket-evidence.json');
    const outputPath = join(tempDir, 'comparison.json');
    const intakeOutputPath = join(tempDir, 'promotion-intake.json');
    await writeFile(cliEvidencePath, JSON.stringify({
      runId: 'fixture-run',
      scenarioId: 'workspace-edit-smoke',
      execution: {
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace',
      },
      capturedEvidence: {
        directDownstreamParityEvidence: {
          kind: 'paired_cli_socket_same_execution',
          captureId: 'paired-fixture-1',
        },
        eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
          { event: 'reply_delta', payload: { delta: 'cli text', requestRef: { id: 'request-1' } } },
          { event: 'chat_reply', payload: { content: 'cli final', requestRef: { id: 'request-1' } } },
        ], 'cli'),
      },
    }), 'utf8');
    await writeFile(socketEvidencePath, JSON.stringify({
      runId: 'fixture-run',
      scenarioId: 'workspace-edit-smoke',
      execution: {
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace',
      },
      capturedEvidence: {
        directDownstreamParityEvidence: {
          kind: 'paired_cli_socket_same_execution',
          captureId: 'paired-fixture-1',
        },
        eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
          { event: 'chat_reply_delta', payload: { delta: 'socket text', requestRef: { id: 'request-1' } } },
          { event: 'chat_reply', payload: { content: 'socket final', requestRef: { id: 'request-1' } } },
        ], 'socket'),
      },
    }), 'utf8');

    const report = await comparePromptRunEventEnvelopeEvidenceFiles({
      cliEvidencePath,
      socketEvidencePath,
      outputPath,
      intakeOutputPath,
    });

    expect(report.status).toBe('match');
    expect(report.classification).toBe('no_drift');
    expect(report.comparedEventCount).toBe(2);
    expect(report.evidenceRefs).toMatchObject({
      cliEvidencePath,
      socketEvidencePath,
    });
    expect(report.nextAction).toContain('do not open feature code');
    expect(report.directDownstreamParityEvidenceSignal).toBe(
      'directDownstreamParityEvidence: direct same-run CLI/socket capture; same scenario identity; runId=fixture-run',
    );
    expect(report.promotionIntakeHint).toMatchObject({
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'reject_or_defer',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: 'downstream websocket parity comparison record',
      runtimeImpact: 'none',
      publicSurfaceImpact: 'none',
    });
    expect(report.promotionIntakeHint.localEvidenceRefs).toContain(outputPath);
    expect(report.promotionIntakeHint.validationCommands[0]).toContain('--cli-evidence');
    expect(report.promotionIntakeHint.validationCommands[0]).toContain('--intake-output');
    expect(report.promotionIntakeDraft).toMatchObject({
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'reject_or_defer',
      selectedArchitecturePattern: 'generator_validator',
      decisionClassification: 'no_drift',
      typescriptHandoffTarget: 'not_applicable_support_only',
      runtimeImpact: 'none',
      publicSurfaceImpact: 'none',
    });
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toContain(`Inspect comparison report: ${outputPath}`);
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toContain(
      'event envelope comparison signal: status=match; classification=no_drift; decisionClassification=no_drift; comparedEventCount=2; findingCount=0; findings=none',
    );
    expect(report.promotionIntakeDraft.perspectiveFindings).toEqual([
      expect.stringContaining('patch_evidence_reviewer'),
      expect.stringContaining('test_scope_reviewer'),
      expect.stringContaining('synthesis_reviewer'),
      expect.stringContaining('directDownstreamParityEvidence: direct same-run'),
      expect.stringContaining('event envelope comparison signal'),
    ]);
    const saved = JSON.parse(await readFile(outputPath, 'utf8')) as typeof report;
    const savedIntake = JSON.parse(await readFile(intakeOutputPath, 'utf8')) as typeof report.promotionIntakeDraft;
    expect(saved).toMatchObject({
      kind: 'prompt_run_event_envelope_evidence_comparison',
      status: 'match',
      classification: 'no_drift',
    });
    expect(savedIntake).toMatchObject({
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'reject_or_defer',
      selectedArchitecturePattern: 'generator_validator',
      decisionClassification: 'no_drift',
    });
    expect(JSON.stringify(saved)).not.toContain('socket final');
  });

  it('maps patch-owned drift comparison reports to patch evidence intake hints', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'prompt-run-envelope-comparison-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    const socketEvidencePath = join(tempDir, 'socket-evidence.json');
    await writeFile(cliEvidencePath, JSON.stringify({
      runId: 'fixture-run',
      scenarioId: 'workspace-edit-smoke',
      execution: {
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace',
      },
      capturedEvidence: {
        directDownstreamParityEvidence: {
          kind: 'paired_cli_socket_same_execution',
          captureId: 'paired-fixture-drift',
        },
        eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
          { event: 'chat_reply', payload: { content: 'cli final', requestRef: { id: 'request-1' } } },
        ], 'cli'),
      },
    }), 'utf8');
    await writeFile(socketEvidencePath, JSON.stringify({
      runId: 'fixture-run',
      scenarioId: 'workspace-edit-smoke',
      execution: {
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace',
      },
      capturedEvidence: {
        directDownstreamParityEvidence: {
          kind: 'paired_cli_socket_same_execution',
          captureId: 'paired-fixture-drift',
        },
        eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
          { event: 'chat_reply', payload: { content: 'socket final', requestRef: { id: 'request-1' } } },
          { event: 'chat_trace_event', payload: { event: { type: 'route_workflow_expectation' } } },
        ], 'socket'),
      },
    }), 'utf8');

    const report = await comparePromptRunEventEnvelopeEvidenceFiles({
      cliEvidencePath,
      socketEvidencePath,
    });

    expect(report.classification).toBe('patch_owned_drift');
    expect(report.directDownstreamParityEvidenceSignal).toBe(
      'directDownstreamParityEvidence: direct same-run CLI/socket capture; same scenario identity; runId=fixture-run',
    );
    expect(report.promotionIntakeHint).toMatchObject({
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'open_patch_evidence_task',
      ownerModule: 'chat-gateway',
      changedArtifact: 'chat-gateway CLI/socket event-envelope parity regression',
      nextPacket: 'patch scenario packet: resources/plan/harness/downstream-websocket-parity-live-derived-replay-regression-slice.md',
    });
    expect(report.promotionIntakeDraft).toMatchObject({
      selectedArchitecturePattern: 'generator_validator',
      ownerModule: 'chat-gateway',
      typescriptHandoffTarget: 'chat-gateway',
      moduleExecutionFlowBinding: 'socket ingress -> SubmitPrompt -> publication envelope compared with CLI ingress evidence',
      publicSurfaceImpact: 'none',
    });
    expect(report.promotionIntakeDraft.perspectiveFindings).toEqual([
      expect.stringContaining('module_owner_reviewer'),
      expect.stringContaining('patch_evidence_reviewer'),
      expect.stringContaining('test_scope_reviewer'),
      expect.stringContaining('synthesis_reviewer'),
      expect.stringContaining('patch_evidence_reviewer observed'),
      expect.stringContaining('directDownstreamParityEvidence: direct same-run'),
      expect.stringContaining('event envelope comparison signal'),
    ]);
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toEqual(expect.arrayContaining([
      'directDownstreamParityEvidence: direct same-run CLI/socket capture; same scenario identity; runId=fixture-run',
    ]));
    expect(report.promotionIntakeDraft.testJustification).toContain('expected behavior');
  });

  it('does not treat matching user supplied run ids as direct same-run proof', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'prompt-run-envelope-comparison-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    const socketEvidencePath = join(tempDir, 'socket-evidence.json');
    const scenario = {
      runId: 'user-supplied-same-run',
      scenarioId: 'workspace-edit-smoke',
      execution: {
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace',
      },
    };
    await writeFile(cliEvidencePath, JSON.stringify({
      ...scenario,
      capturedEvidence: {
        eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
          { event: 'chat_reply', payload: { content: 'cli final', requestRef: { id: 'request-1' } } },
        ], 'cli'),
      },
    }), 'utf8');
    await writeFile(socketEvidencePath, JSON.stringify({
      ...scenario,
      capturedEvidence: {
        eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
          { event: 'chat_reply', payload: { content: 'socket final', requestRef: { id: 'request-1' } } },
          { event: 'coordination_requested', payload: { coordination: { id: 'coordination-1' } } },
        ], 'socket'),
      },
    }), 'utf8');

    const report = await comparePromptRunEventEnvelopeEvidenceFiles({
      cliEvidencePath,
      socketEvidencePath,
    });

    expect(report.status).toBe('inconclusive');
    expect(report.classification).toBe('missing_capture_evidence');
    expect(report.directDownstreamParityEvidenceSignal).toBe(
      'directDownstreamParityEvidence: missing; matching run ids were observed but paired same-execution capture proof is absent.',
    );
    expect(report.findings).toEqual([
      expect.objectContaining({
        finding: 'unverified_same_run_event_label_count_drift',
        classification: 'missing_capture_evidence',
        observedEvidence: 'coordination_requested: cli=0; socket=1',
      }),
    ]);
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toEqual(expect.arrayContaining([
      'directDownstreamParityEvidence: missing; matching run ids were observed but paired same-execution capture proof is absent.',
    ]));
  });

  it('adds an expected-behavior gate for live-derived shared replay drift', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'prompt-run-envelope-comparison-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    const socketEvidencePath = join(tempDir, 'socket-evidence.json');
    const sharedReplaySource = {
      kind: 'stored_event_envelope_summary',
      cliRunId: 'run-p3-live-codex-cli',
      socketRunId: 'run-p3-live-codex-socket',
      independentRunPair: true,
      expectedBehaviorDecisionRequired: true,
    };
    await writeFile(cliEvidencePath, JSON.stringify({
      runId: 'shared-replay-from-live-p3-codex',
      scenarioId: 'p3_live_codex_minimal_response',
      execution: {
        provider: 'codex',
        model: 'gpt-5.5',
        workspacePath: '/workspace',
      },
      sharedReplaySource,
      capturedEvidence: {
        eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
          { event: 'run_trace_event', payload: { event: { type: 'context_assembly' } } },
          { event: 'chat_reply', payload: { content: 'cli final' } },
        ], 'cli'),
      },
    }), 'utf8');
    await writeFile(socketEvidencePath, JSON.stringify({
      runId: 'shared-replay-from-live-p3-codex',
      scenarioId: 'p3_live_codex_minimal_response',
      execution: {
        provider: 'codex',
        model: 'gpt-5.5',
        workspacePath: '/workspace',
      },
      sharedReplaySource,
      capturedEvidence: {
        eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
          { event: 'coordination_requested', payload: { coordination: { id: 'coordination-1' } } },
          { event: 'run_trace_event', payload: { event: { type: 'context_assembly' } } },
          { event: 'run_trace_event', payload: { event: { type: 'guardrail' } } },
          { event: 'chat_reply', payload: { content: 'socket final' } },
        ], 'socket'),
      },
    }), 'utf8');

    const report = await comparePromptRunEventEnvelopeEvidenceFiles({
      cliEvidencePath,
      socketEvidencePath,
    });

    expect(report.classification).toBe('patch_owned_drift');
    expect(report.decisionClassification).toBe('source_bound_replay_decision_required');
    expect(report.directDownstreamParityEvidenceSignal).toContain('source-bound replay only');
    expect(report.replaySourceSignal).toContain('expectedBehaviorDecisionRequired=true');
    expect(report.nextAction).toContain('Choose expected behavior');
    expect(report.expectedBehaviorDecisionGate).toEqual({
      required: true,
      reason: 'The shared replay was derived from stored event-envelope summaries from independent live run ids, so it can triage drift but cannot authorize product publication changes by itself.',
      recommendedDecision: 'defer_product_patch_until_direct_or_repeated_evidence',
      allowedDecisions: [
        'cli_capture_parity',
        'socket_publication_parity',
        'classifier_acceptance',
        'public_contract_gate',
      ],
      nextPacket: 'resources/plan/harness/downstream-websocket-parity-live-derived-replay-regression-slice.md',
    });
    expect('expectedBehaviorDecisionGate' in report.promotionIntakeDraft).toBe(false);
    expect(report.promotionIntakeDraft.decisionClassification).toBe('source_bound_replay_decision_required');
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toEqual(expect.arrayContaining([
      'expectedBehaviorDecisionGate: defer_product_patch_until_direct_or_repeated_evidence',
      expect.stringContaining('directDownstreamParityEvidence: source-bound replay only'),
    ]));
    expect(report.promotionIntakeDraft.rejectedEvidence).toEqual(expect.arrayContaining([
      expect.stringContaining('expected behavior decision gate: recommendedDecision=defer_product_patch_until_direct_or_repeated_evidence'),
      expect.stringContaining('decisionClassification=source_bound_replay_decision_required'),
    ]));
  });

  it('keeps single independent live CLI/socket count drift in evidence capture mode', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'prompt-run-envelope-comparison-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    const socketEvidencePath = join(tempDir, 'socket-evidence.json');
    const scenario = {
      scenarioId: 'p3_live_codex_minimal_response',
      execution: {
        provider: 'codex',
        model: 'gpt-5.5',
        workspacePath: '/workspace',
      },
    };
    const traceEvents = (types: readonly string[]) => types.map(type => ({
      event: 'run_trace_event',
      payload: { event: { type } },
    }));
    const cliTraceTypes = [
      'instruction_created',
      'routing_decision',
      'reasoning_delta',
      'handoff',
      'instruction_created',
      'context_assembly',
      'guardrail',
      'guardrail',
      'context_inspection',
      'confidence',
      'model_started',
      'model_started',
      'model_started',
      'output_created',
    ];
    const socketTraceTypes = [
      'instruction_created',
      'context_assembly',
      'routing_decision',
      'reasoning_delta',
      'handoff',
      'instruction_created',
      'guardrail',
      'context_assembly',
      'guardrail',
      'guardrail',
      'context_inspection',
      'confidence',
      'model_started',
      'model_started',
      'model_started',
      'output_created',
    ];

    await writeFile(cliEvidencePath, JSON.stringify({
      runId: 'run-p3-live-codex-cli',
      ...scenario,
      capturedEvidence: {
        eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
          { event: 'chat_trace_event', payload: { event: { type: 'route_workflow_expectation' } } },
          ...traceEvents(cliTraceTypes),
          { event: 'chat_reply', payload: { content: 'harness parity ok' } },
        ], 'cli'),
      },
    }), 'utf8');
    await writeFile(socketEvidencePath, JSON.stringify({
      runId: 'run-p3-live-codex-socket',
      ...scenario,
      capturedEvidence: {
        eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
          { event: 'chat_trace_event', payload: { event: { type: 'route_workflow_expectation' } } },
          { event: 'negotiation_session_started', payload: { session: { id: 'session-1' } } },
          { event: 'coordination_requested', payload: { coordination: { id: 'coordination-1' } } },
          ...traceEvents(socketTraceTypes),
          { event: 'chat_reply', payload: { content: 'harness parity ok' } },
        ], 'socket'),
      },
    }), 'utf8');

    const report = await comparePromptRunEventEnvelopeEvidenceFiles({
      cliEvidencePath,
      socketEvidencePath,
    });

    expect(report.status).toBe('inconclusive');
    expect(report.classification).toBe('missing_capture_evidence');
    expect(report.promotionIntakeDraft).toMatchObject({
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'open_patch_evidence_task',
      ownerModule: 'chat-gateway',
      typescriptHandoffTarget: 'chat-gateway',
      changedArtifact: 'production-like CLI/socket evidence capture',
      typescriptTestScope: 'prompt-run-event-envelope-evidence-comparator.test.ts and capture evidence validation before product tests',
    });
    expect(report.findings.map(finding => finding.finding)).toEqual([
      'single_independent_run_event_label_count_drift',
      'single_independent_run_event_label_count_drift',
      'single_independent_run_trace_type_count_drift',
      'single_independent_run_trace_type_count_drift',
    ]);
    expect(new Set(report.findings.map(finding => finding.classification))).toEqual(new Set([
      'missing_capture_evidence',
    ]));
    expect(report.findings.map(finding => finding.observedEvidence)).toEqual([
      'coordination_requested: cli=0; socket=1',
      'negotiation_session_started: cli=0; socket=1',
      'run_trace_event.context_assembly: cli=1; socket=2',
      'run_trace_event.guardrail: cli=2; socket=3',
    ]);
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toEqual(expect.arrayContaining([
      expect.stringContaining('event envelope comparison signal: status=inconclusive; classification=missing_capture_evidence; decisionClassification=missing_capture_evidence; comparedEventCount=16; findingCount=4'),
      expect.stringContaining('directDownstreamParityEvidence: missing'),
    ]));
    expect(report.promotionIntakeDraft.patchEvidencePlan).toContain('direct same-run or repeated-stable');
    expect(report.promotionIntakeDraft.patchEvidencePlan).toContain('SubmitPromptRequest');
    expect(report.promotionIntakeDraft.patchEvidencePlan).toContain('public socket payload');
  });

  it('maps missing capture evidence to a patch evidence capture intake draft', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'prompt-run-envelope-comparison-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    const socketEvidencePath = join(tempDir, 'socket-evidence.json');
    await writeFile(cliEvidencePath, JSON.stringify({
      runId: 'run-cli',
      scenarioId: 'workspace-edit-smoke',
      execution: {
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace',
      },
      capturedEvidence: {
        eventEnvelopeSummary: [],
        missingOrMalformedEvidence: 'selected_route_not_emitted',
      },
    }), 'utf8');
    await writeFile(socketEvidencePath, JSON.stringify({
      runId: 'run-socket',
      scenarioId: 'workspace-edit-smoke',
      execution: {
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace',
      },
      capturedEvidence: {
        eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
          { event: 'chat_reply', payload: { content: 'socket final' } },
        ], 'socket'),
      },
    }), 'utf8');

    const report = await comparePromptRunEventEnvelopeEvidenceFiles({
      cliEvidencePath,
      socketEvidencePath,
    });

    expect(report.status).toBe('inconclusive');
    expect(report.classification).toBe('missing_capture_evidence');
    expect(report.promotionIntakeDraft).toMatchObject({
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'open_patch_evidence_task',
      ownerModule: 'chat-gateway',
      changedArtifact: 'production-like CLI/socket evidence capture',
      typescriptHandoffTarget: 'chat-gateway',
      publicSurfaceImpact: 'none',
      typescriptTestScope: 'prompt-run-event-envelope-evidence-comparator.test.ts and capture evidence validation before product tests',
    });
    expect(report.promotionIntakeDraft.perspectiveFindings).toEqual([
      expect.stringContaining('patch_evidence_reviewer found incomplete'),
      expect.stringContaining('test_scope_reviewer rejected product tests'),
      expect.stringContaining('synthesis_reviewer kept downstream websocket parity'),
      expect.stringContaining('patch_evidence_reviewer observed'),
      expect.stringContaining('patch_evidence_reviewer observed'),
      expect.stringContaining('directDownstreamParityEvidence: missing'),
      expect.stringContaining('event envelope comparison signal'),
    ]);
  });

  it('maps scenario identity mismatches to targeted user decision intake drafts', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'prompt-run-envelope-comparison-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    const socketEvidencePath = join(tempDir, 'socket-evidence.json');
    const eventEnvelopeSummary = summarizePromptRunEventEnvelopes([
      { event: 'chat_reply', payload: { content: 'done' } },
    ], 'cli');
    await writeFile(cliEvidencePath, JSON.stringify({
      runId: 'run-cli',
      scenarioId: 'workspace-edit-smoke-cli',
      execution: {
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace/cli',
      },
      capturedEvidence: {
        eventEnvelopeSummary,
      },
    }), 'utf8');
    await writeFile(socketEvidencePath, JSON.stringify({
      runId: 'run-socket',
      scenarioId: 'workspace-edit-smoke-socket',
      execution: {
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace/socket',
      },
      capturedEvidence: {
        eventEnvelopeSummary: eventEnvelopeSummary.map(summary => ({ ...summary, surface: 'socket' })),
      },
    }), 'utf8');

    const report = await comparePromptRunEventEnvelopeEvidenceFiles({
      cliEvidencePath,
      socketEvidencePath,
    });

    expect(report.status).toBe('inconclusive');
    expect(report.classification).toBe('out_of_scope');
    expect(report.promotionIntakeDraft).toMatchObject({
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'ask_user_for_decision',
      selectedArchitecturePattern: 'fan_out_fan_in',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: 'scenario identity selection',
      typescriptHandoffTarget: 'not_applicable_support_only',
      publicSurfaceImpact: 'none',
    });
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'Do not classify drift from CLI/socket evidence with different scenario identity.',
    );
    expect(report.promotionIntakeDraft.rejectedEvidence).toEqual(expect.arrayContaining([
      expect.stringContaining('event envelope comparison signal: status=inconclusive; classification=out_of_scope'),
    ]));
  });

  it('maps public socket payload expansion to a public contract gate intake draft', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'prompt-run-envelope-comparison-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    const socketEvidencePath = join(tempDir, 'socket-evidence.json');
    await writeFile(cliEvidencePath, JSON.stringify({
      runId: 'run-cli',
      scenarioId: 'workspace-edit-smoke',
      execution: {
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace',
      },
      capturedEvidence: {
        eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
          { event: 'chat_trace_event', payload: { event: { type: 'route_workflow_expectation' } } },
        ], 'cli'),
      },
    }), 'utf8');
    await writeFile(socketEvidencePath, JSON.stringify({
      runId: 'run-socket',
      scenarioId: 'workspace-edit-smoke',
      execution: {
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace',
      },
      capturedEvidence: {
        eventEnvelopeSummary: summarizePromptRunEventEnvelopes([
          {
            event: 'chat_trace_event',
            payload: {
              event: { type: 'route_workflow_expectation' },
              routeWorkflowExpectation: { routeKind: 'model_response' },
            },
          },
        ], 'socket'),
      },
    }), 'utf8');

    const report = await comparePromptRunEventEnvelopeEvidenceFiles({
      cliEvidencePath,
      socketEvidencePath,
    });

    expect(report.status).toBe('drift_detected');
    expect(report.classification).toBe('public_contract_gate_required');
    expect(report.promotionIntakeDraft).toMatchObject({
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'reject_or_defer',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: 'public socket payload contract gate',
      typescriptHandoffTarget: 'not_applicable_support_only',
      publicSurfaceImpact: 'public_contract_gate_required',
      nextPacket: 'public contract gate before downstream websocket parity implementation',
    });
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'Do not patch public socket payload expansion without public_contract_gate.',
    );
    expect(report.promotionIntakeDraft.rejectedEvidence).toEqual(expect.arrayContaining([
      expect.stringContaining('event envelope comparison signal: status=drift_detected; classification=public_contract_gate_required'),
    ]));
  });

  it('rejects missing evidence paths before comparison', () => {
    expect(() => parsePromptRunEventEnvelopeEvidenceComparatorArgs([
      '--cli-evidence',
      'cli.json',
    ])).toThrow('--socket-evidence is required.');
  });
});
