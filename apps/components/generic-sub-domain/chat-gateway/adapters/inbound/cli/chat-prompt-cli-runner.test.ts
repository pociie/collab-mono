import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Readable, Writable } from 'node:stream';
import { describe, expect, it, vi } from 'vitest';
import { runChatPromptCli } from './chat-prompt-cli-runner.js';

describe('runChatPromptCli', () => {
  it('submits prompt requests through the existing SubmitPrompt port', async () => {
    const send = vi.fn(async (client, request) => {
      client.emit('reply_started', { requestRef: request.requestRef });
      client.emit('reply_delta', { delta: '안녕하세요' });
      client.emit('reply_completed', {});
    });
    const stdout = bufferWriter();
    const stderr = bufferWriter();

    const exitCode = await runChatPromptCli({
      argv: ['--content', '안녕', '--provider', 'openai', '--model', 'gpt-test'],
      io: {
        cwd: '/repo',
        env: {},
        stdin: Readable.from([]),
        stdout,
        stderr,
      },
      submitPrompt: { send },
    });

    expect(exitCode).toBe(0);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ id: expect.stringMatching(/^cli-/) }),
      expect.objectContaining({
        content: '안녕',
        providerId: 'openai',
        model: 'gpt-test',
      }),
    );
    expect(stdout.content()).toContain('[started]');
    expect(stdout.content()).toContain('안녕하세요');
    expect(stdout.content()).toContain('[completed]');
    expect(stderr.content()).toBe('');
  });

  it('prints usage errors without calling SubmitPrompt', async () => {
    const stdout = bufferWriter();
    const stderr = bufferWriter();
    const send = vi.fn();

    const exitCode = await runChatPromptCli({
      argv: ['--reasoning-effort', 'max'],
      io: {
        cwd: '/repo',
        env: {},
        stdin: Readable.from([]),
        stdout,
        stderr,
      },
      submitPrompt: { send },
    });

    expect(exitCode).toBe(2);
    expect(send).not.toHaveBeenCalled();
    expect(stderr.content()).toContain('--reasoning-effort must be low, medium, or high');
    expect(stderr.content()).toContain('Usage:');
    expect(stdout.content()).toBe('');
  });

  it('writes harness evidence JSON without writing patch work documents', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'chat-cli-evidence-'));
    const evidencePath = path.join(tempDir, 'evidence.json');
    const send = vi.fn(async (client, request) => {
      client.emit('chat_trace_event', {
        event: {
          type: 'route_workflow_expectation',
          routeKind: 'model_response',
          topology: 'single_agent',
          routeWorkflowExpectation: {
            routeKind: 'model_response',
            topology: 'single_agent',
            coordinationRequired: false,
            coordinationKinds: [],
          },
          routeContract: {
            routeKind: 'model_response',
            topology: 'single_agent',
            actionAuthority: 'read_only',
            finalAuthority: 'read_only',
            approvalPolicy: { required: false },
          },
          routeExecutionExpectation: {
            approvalRequired: false,
            workspaceEdit: 'disabled',
            webSearch: 'disabled',
            localTools: 'guided',
            canExecuteWithoutHumanDecision: true,
            missingContextKinds: [],
          },
        },
      });
      client.emit('runtime_manifest_snapshot', {
        manifest: {
          id: 'manifest-1',
          runId: 'run-1',
          providerId: 'codex',
          model: 'gpt-test',
          workspacePath: '/repo',
          instructions: 'large private prompt material should not be copied',
          toolPolicy: JSON.stringify({
            executionProfile: 'guided',
            shellCommand: 'disabled',
            workspaceEdit: 'proposalOnly',
            providerNativeTools: 'disabled',
            approvedRoots: ['/repo'],
          }),
          loadedContext: [
            { kind: 'workspace_root', label: 'repo', path: '/repo' },
            {
              kind: 'workspace_file',
              label: 'plan',
              path: '/repo/plan.md',
              excerpt: 'large excerpt',
            },
          ],
          skills: [
            {
              name: 'react',
              source: 'compiled-artifact',
              packageRef:
                'file://artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation',
              descriptorPath:
                'artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation/SKILL.md',
            },
          ],
          mcps: [
            {
              name: 'docs',
              capabilitySnapshot: {
                tools: ['search_docs'],
                resources: [],
                prompts: [],
              },
            },
          ],
          assistantHooks: [
            {
              name: 'review',
              source: 'compiled-artifact',
              trigger: 'before_response',
              path: 'artifacts/agent-loop/assessment/engineering-evaluation/engineering-evaluation-governance.md',
            },
          ],
          initScripts: ['compiled-artifact:initScript'],
          artifactPolicies: {
            source: 'compiled-artifact',
            contextPolicyKeys: ['requiredContext'],
            toolPolicyKeys: ['shellCommand'],
            handoffPolicyKeys: ['handoffRequired'],
            rawPolicy: { secret: 'must not be copied' },
          },
          assembly: {
            artifactSource: 'dynamic-fallback',
            selectedSkillNames: [],
            selectedMcpNames: [],
            selectedAssistantHookNames: [],
            selectedRuntimePolicyHookNames: ['validateWorkspaceRoot'],
            blockedToolCapabilities: [],
            requiredApprovals: ['workspace.edit'],
          },
        },
      });
      client.emit('run_trace_event', {
        event: {
          kind: 'phase_requirement',
          status: 'running',
          summary:
            'phase=phase-review · decision=review_required · roles=2 · artifacts=1 · interruptions=0 · findings=2',
          detail: {
            phaseId: 'phase-review',
            phaseName: 'Review',
            decision: 'review_required',
            agentRoleCount: 2,
            artifactBindingCount: 1,
            interruptionCount: 0,
            findingCount: 2,
            validationRefCount: 1,
            source: 'report_only',
            rawRequirement: 'must not be copied',
          },
        },
      });
      client.emit('reply_delta', { delta: '분류 결과' });
      client.emit('chat_reply', { content: '분류 결과' });
      expect(request.content).toBe('계획 문서를 분류해줘');
    });
    const stdout = bufferWriter();
    const stderr = bufferWriter();

    try {
      const exitCode = await runChatPromptCli({
        argv: [
          '--content',
          '계획 문서를 분류해줘',
          '--workspace',
          '.',
          '--provider',
          'openai',
          '--model',
          'gpt-test',
          '--evidence-json',
          evidencePath,
          '--patch-run-id',
          'run-1',
          '--scenario',
          'workspace_ui_plan',
          '--plan',
          'docs/plan/workspace-ui-design.md',
        ],
        io: {
          cwd: '/repo',
          env: {},
          stdin: Readable.from([]),
          stdout,
          stderr,
        },
        submitPrompt: { send },
      });

      const evidenceText = await readFile(evidencePath, 'utf8');
      const evidence = JSON.parse(evidenceText) as {
        runId: string;
        scenarioId: string;
        plan: string;
        execution: { executionSurface: string; finalEventKind: string };
        capturedEvidence: {
          selectedRoute: string;
          runtimeManifestSummary: {
            id: string;
            providerId: string;
            loadedContextCount: number;
            loadedContextKinds: string[];
            toolPolicy: { shellCommand: string; approvedRootCount: number };
            artifactPolicySummary: {
              source: string;
              contextPolicyKeys: string[];
              toolPolicyKeys: string[];
              handoffPolicyKeys: string[];
            };
            artifactAssetSummary: {
              skillSourceCounts: Record<string, number>;
              assistantHookSourceCounts: Record<string, number>;
              skillPackageRefCount: number;
              skillDescriptorPathCount: number;
              mcpCapabilitySnapshotCount: number;
              assistantHookTriggerCount: number;
              assistantHookPathCount: number;
              initScriptsCount: number;
            };
            assembly: { requiredApprovalCount: number };
            instructions?: string;
          };
          runtimeGrantSourceSummary: {
            observed: boolean;
            boundary: string;
            selectedAgentBoundaryObserved: boolean;
            skillLoadCount: number;
            skillPackageRefCount: number;
            skillDescriptorPathCount: number;
            selectedSkillCount: number;
            requiredApprovalCount: number;
            skillSourceCounts: Record<string, number>;
            toolGrantPolicyDecision: string;
          };
          phaseRequirementTraceSummary: {
            observedCount: number;
            phaseIds: string[];
            decisions: Record<string, number>;
            statusCounts: Record<string, number>;
            sourceCounts: Record<string, number>;
            totals: {
              agentRoleCount: number;
              artifactBindingCount: number;
              interruptionCount: number;
              findingCount: number;
              validationRefCount: number;
            };
          };
          toolAttemptSummary: {
            terminalAttemptCount: number;
            blockedTerminalAttemptCount: number;
            disabledPolicyBlockCount: number;
          };
          eventEnvelopeSummary: Array<{
            label: string;
            payloadKeys: string[];
            nestedEventKeys: string[];
            nestedEventType?: string;
          }>;
          finalOutputExcerpt: string;
          chatTraceEventLabels: string[];
        };
        conversationCheckpoint: {
          routeKind: string;
          actionAuthority: string;
          finalAuthority: string;
          approvalRequired: boolean;
          workspaceEdit: string;
          localTools: string;
          canExecuteWithoutHumanDecision: boolean;
          coordinationRequired: boolean;
        };
        defects: unknown[];
      };

      expect(exitCode).toBe(0);
      expect(evidence).toMatchObject({
        runId: 'run-1',
        scenarioId: 'workspace_ui_plan',
        plan: 'docs/plan/workspace-ui-design.md',
        execution: {
          executionSurface: 'local_cli',
          finalEventKind: 'chat_reply',
        },
        capturedEvidence: {
          selectedRoute: 'model_response',
          runtimeManifestSummary: {
            id: 'manifest-1',
            providerId: 'codex',
            loadedContextCount: 2,
            loadedContextKinds: ['workspace_root', 'workspace_file'],
            toolPolicy: {
              shellCommand: 'disabled',
              approvedRootCount: 1,
            },
            artifactPolicySummary: {
              source: 'compiled-artifact',
              contextPolicyKeys: ['requiredContext'],
              toolPolicyKeys: ['shellCommand'],
              handoffPolicyKeys: ['handoffRequired'],
            },
            artifactAssetSummary: {
              skillSourceCounts: { 'compiled-artifact': 1 },
              assistantHookSourceCounts: { 'compiled-artifact': 1 },
              skillPackageRefCount: 1,
              skillDescriptorPathCount: 1,
              mcpCapabilitySnapshotCount: 1,
              assistantHookTriggerCount: 1,
              assistantHookPathCount: 1,
              initScriptsCount: 1,
            },
            assembly: {
              requiredApprovalCount: 1,
            },
          },
          runtimeGrantSourceSummary: {
            observed: true,
            boundary: 'selected_agent_skill_refs_to_runtime_skill_loads_to_skill_grant_sources',
            selectedAgentBoundaryObserved: true,
            skillLoadCount: 1,
            skillPackageRefCount: 1,
            skillDescriptorPathCount: 1,
            selectedSkillCount: 0,
            requiredApprovalCount: 1,
            skillSourceCounts: { 'compiled-artifact': 1 },
            toolGrantPolicyDecision: 'not_selected',
          },
          phaseRequirementTraceSummary: {
            observedCount: 1,
            phaseIds: ['phase-review'],
            decisions: { review_required: 1 },
            statusCounts: { running: 1 },
            sourceCounts: { report_only: 1 },
            totals: {
              agentRoleCount: 2,
              artifactBindingCount: 1,
              interruptionCount: 0,
              findingCount: 2,
              validationRefCount: 1,
            },
          },
          toolAttemptSummary: {
            terminalAttemptCount: 0,
            blockedTerminalAttemptCount: 0,
            disabledPolicyBlockCount: 0,
          },
          eventEnvelopeSummary: [
            expect.objectContaining({
              label: 'chat_trace_event',
              payloadKeys: ['event'],
              nestedEventType: 'route_workflow_expectation',
            }),
            expect.objectContaining({
              label: 'runtime_manifest_snapshot',
              payloadKeys: ['manifest'],
            }),
            expect.objectContaining({
              label: 'run_trace_event',
              payloadKeys: ['event'],
              nestedEventKeys: ['detail', 'kind', 'status', 'summary'],
            }),
            expect.objectContaining({
              label: 'chat_reply_delta',
              payloadKeys: ['delta'],
            }),
            expect.objectContaining({
              label: 'chat_reply',
              payloadKeys: ['content'],
            }),
          ],
          finalOutputExcerpt: '분류 결과',
          chatTraceEventLabels: [
            'chat_trace_event',
            'runtime_manifest_snapshot',
            'run_trace_event',
            'reply_delta',
            'chat_reply',
          ],
        },
        conversationCheckpoint: {
          routeKind: 'model_response',
          actionAuthority: 'read_only',
          finalAuthority: 'read_only',
          approvalRequired: false,
          workspaceEdit: 'disabled',
          localTools: 'guided',
          canExecuteWithoutHumanDecision: true,
          coordinationRequired: false,
        },
      });
      expect(evidence.defects).toEqual([]);
      expect(evidence.capturedEvidence.runtimeManifestSummary.instructions).toBeUndefined();
      expect(evidenceText).not.toContain('must not be copied');
      expectNoPatchLoopProfileFields(evidence as unknown as Record<string, unknown>);
      expect(stdout.content()).toContain('분류 결과');
      expect(stderr.content()).toBe('');
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('records runtime execution defects when the CLI receives a chat reply error', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'chat-cli-evidence-'));
    const evidencePath = path.join(tempDir, 'evidence.json');
    const send = vi.fn(async client => {
      client.emit('chat_trace_event', {
        event: {
          type: 'route_workflow_expectation',
          routeKind: 'model_response',
          topology: 'direct',
          routeWorkflowExpectation: {
            routeKind: 'model_response',
            topology: 'direct',
            coordinationRequired: false,
            coordinationKinds: [],
          },
          routeContract: {
            routeKind: 'model_response',
            topology: 'direct',
            actionAuthority: 'read_only',
            finalAuthority: 'read_only',
            approvalPolicy: { required: false },
          },
          routeExecutionExpectation: {
            approvalRequired: false,
            workspaceEdit: 'disabled',
            webSearch: 'disabled',
            localTools: 'guided',
            canExecuteWithoutHumanDecision: true,
            missingContextKinds: [],
          },
        },
      });
      client.emit('chat_reply_error', {
        message: 'claude 모델 연결 방식을 실행할 수 없습니다.',
        requestRef: { id: 'request-1' },
        taskRef: { status: 'failed' },
      });
    });

    try {
      const exitCode = await runChatPromptCli({
        argv: [
          '--content',
          'CLI 실행 실패를 분류해줘',
          '--workspace',
          '.',
          '--provider',
          'openai',
          '--model',
          'gpt-test',
          '--evidence-json',
          evidencePath,
          '--patch-run-id',
          'run-1',
          '--scenario',
          'cli_work_directory_edit_smoke',
          '--plan',
          'prompt://cli_work_directory_edit_smoke',
        ],
        io: {
          cwd: '/repo',
          env: {},
          stdin: Readable.from([]),
          stdout: bufferWriter(),
          stderr: bufferWriter(),
        },
        submitPrompt: { send },
      });

      const evidence = JSON.parse(await readFile(evidencePath, 'utf8')) as {
        execution: { finalEventKind: string };
        capturedEvidence: { selectedRoute: string; missingOrMalformedEvidence?: string };
        defects: Array<{ finding: string; observedEvidence: string; patchKind: string }>;
      };

      expect(exitCode).toBe(0);
      expect(evidence.execution.finalEventKind).toBe('chat_reply_error');
      expect(evidence.capturedEvidence.selectedRoute).toBe('model_response');
      expect(evidence.capturedEvidence.missingOrMalformedEvidence).toBeUndefined();
      expect(evidence.defects).toEqual([
        expect.objectContaining({
          finding: 'chat_reply_error',
          patchKind: 'runtime_execution_failure',
          observedEvidence: expect.stringContaining('claude 모델 연결 방식을 실행할 수 없습니다.'),
        }),
      ]);
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('writes harness evidence when prompt submission throws after parsing the request', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'chat-cli-evidence-'));
    const evidencePath = path.join(tempDir, 'evidence.json');
    const send = vi.fn(async () => {
      throw new Error('팀 설정 조회 실패: 503');
    });
    const stderr = bufferWriter();

    try {
      const exitCode = await runChatPromptCli({
        argv: [
          '--content',
          '환경 실패를 evidence로 남겨줘',
          '--workspace',
          '.',
          '--provider',
          'openai',
          '--model',
          'gpt-test',
          '--evidence-json',
          evidencePath,
          '--patch-run-id',
          'run-env-unavailable',
          '--scenario',
          'team_settings_unavailable',
          '--plan',
          'prompt://team_settings_unavailable',
        ],
        io: {
          cwd: '/repo',
          env: {},
          stdin: Readable.from([]),
          stdout: bufferWriter(),
          stderr,
        },
        submitPrompt: { send },
      });

      const evidence = JSON.parse(await readFile(evidencePath, 'utf8')) as {
        status: string;
        execution: {
          provider: string;
          model: string;
          finalEventKind: string;
        };
        capturedEvidence: {
          missingOrMalformedEvidence: string;
          executionError: {
            name: string;
            message: string;
          };
        };
        defects: Array<{ finding: string; patchKind: string; observedEvidence: string }>;
      };

      expect(exitCode).toBe(1);
      expect(stderr.content()).toContain('팀 설정 조회 실패: 503');
      expect(evidence).toMatchObject({
        status: 'captured_by_chat_gateway_cli_error',
        execution: {
          provider: 'openai',
          model: 'gpt-test',
          finalEventKind: 'no_event',
        },
        capturedEvidence: {
          missingOrMalformedEvidence: 'no_cli_events_captured',
          executionError: {
            name: 'Error',
            message: '팀 설정 조회 실패: 503',
          },
        },
      });
      expect(evidence.defects).toEqual([
        expect.objectContaining({
          finding: 'no_cli_events_captured',
          patchKind: 'publication',
        }),
        expect.objectContaining({
          finding: 'cli_execution_error',
          patchKind: 'runtime_execution_failure',
          observedEvidence: expect.stringContaining('팀 설정 조회 실패: 503'),
        }),
      ]);
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('summarizes runtime policy interruption evidence without opening A2A behavior', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'chat-cli-evidence-'));
    const evidencePath = path.join(tempDir, 'evidence.json');
    const send = vi.fn(async client => {
      client.emit('chat_trace_event', {
        event: {
          type: 'route_workflow_expectation',
          routeKind: 'model_response',
          topology: 'direct',
          routeWorkflowExpectation: {
            routeKind: 'model_response',
            topology: 'direct',
            coordinationRequired: false,
            coordinationKinds: [],
          },
          routeContract: {
            routeKind: 'model_response',
            topology: 'direct',
            actionAuthority: 'read_only',
            finalAuthority: 'read_only',
            approvalPolicy: { required: false },
          },
          routeExecutionExpectation: {
            approvalRequired: false,
            workspaceEdit: 'disabled',
            localTools: 'guided',
            canExecuteWithoutHumanDecision: true,
            missingContextKinds: [],
          },
          interruptionProjection: {
            requestRefId: 'req-1',
            routeId: 'route-1',
            status: 'waiting',
            source: 'gateway_internal_projection',
            interruptions: [
              {
                kind: 'runtime_policy_interruption',
                owner: 'agent_runtime',
                summary: 'A2A was requested without a complete contract.',
                evidenceRefs: [
                  'policy:runtime-collaboration-policy',
                  'rejected:a2a_missing_contract',
                ],
                resumeRefs: ['runtime_policy_review'],
              },
            ],
          },
        },
      });
      client.emit('run_trace_event', {
        event: {
          type: 'collaboration_policy_snapshot',
          collaborationPolicySnapshot: {
            phaseId: 'phase-a2a-review',
            primaryPattern: 'fan_out_fan_in',
            requestedMode: 'a2a_policy_controlled',
            selectedMode: 'local_phase_execution',
            a2aEligibility: 'interruption_required',
            rejectedReasons: ['a2a_not_justified', 'a2a_missing_contract'],
            contractCount: 0,
            riskControlCount: 0,
            rejectedReasonCount: 2,
            findingCount: 1,
            source: 'report_only',
          },
        },
      });
      client.emit('chat_reply', { content: '검토 필요' });
    });

    try {
      const exitCode = await runChatPromptCli({
        argv: [
          '--content',
          'A2A 하드닝 여부를 판단해줘',
          '--provider',
          'codex',
          '--model',
          'gpt-test',
          '--evidence-json',
          evidencePath,
          '--patch-run-id',
          'run-a2a-policy',
          '--scenario',
          'a2a_policy_interruption_review',
          '--plan',
          'prompt://a2a_policy_interruption_review',
        ],
        io: {
          cwd: '/repo',
          env: {},
          stdin: Readable.from([]),
          stdout: bufferWriter(),
          stderr: bufferWriter(),
        },
        submitPrompt: { send },
      });

      const evidenceText = await readFile(evidencePath, 'utf8');
      const evidence = JSON.parse(evidenceText) as {
        capturedEvidence: {
          runtimePolicyInterruptionSummary: {
            interruptionProjectionCount: number;
            projectionStatusCounts: Record<string, number>;
            interruptionCount: number;
            agentRuntimeInterruptionCount: number;
            interruptionKindCounts: Record<string, number>;
            ownerCounts: Record<string, number>;
            evidenceRefCount: number;
            resumeRefCount: number;
            rejectedReasonCounts: Record<string, number>;
            collaborationPolicySnapshotSummary: {
              observedCount: number;
              requestedModeCounts: Record<string, number>;
              selectedModeCounts: Record<string, number>;
              a2aEligibilityCounts: Record<string, number>;
              rejectedReasonCounts: Record<string, number>;
              totals: {
                contractCount: number;
                riskControlCount: number;
                rejectedReasonCount: number;
                findingCount: number;
              };
            };
          };
        };
      };

      expect(exitCode).toBe(0);
      expect(evidence.capturedEvidence.runtimePolicyInterruptionSummary).toEqual({
        interruptionProjectionCount: 1,
        projectionStatusCounts: { waiting: 1 },
        interruptionCount: 1,
        agentRuntimeInterruptionCount: 1,
        interruptionKindCounts: { runtime_policy_interruption: 1 },
        ownerCounts: { agent_runtime: 1 },
        evidenceRefCount: 2,
        resumeRefCount: 1,
        rejectedReasonCounts: { a2a_missing_contract: 1 },
        collaborationPolicySnapshotSummary: {
          observedCount: 1,
          requestedModeCounts: { a2a_policy_controlled: 1 },
          selectedModeCounts: { local_phase_execution: 1 },
          a2aEligibilityCounts: { interruption_required: 1 },
          rejectedReasonCounts: {
            a2a_not_justified: 1,
            a2a_missing_contract: 1,
          },
          totals: {
            contractCount: 0,
            riskControlCount: 0,
            rejectedReasonCount: 2,
            findingCount: 1,
          },
        },
      });
      expect(evidenceText).not.toContain('A2A was requested without a complete contract.');
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('summarizes A2A reviewer lifecycle traces as count-only CLI evidence', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'chat-cli-evidence-'));
    const evidencePath = path.join(tempDir, 'evidence.json');
    const send = vi.fn(async client => {
      client.emit('chat_trace_event', {
        event: {
          type: 'route_workflow_expectation',
          routeKind: 'model_response',
          topology: 'direct',
          routeWorkflowExpectation: {
            routeKind: 'model_response',
            topology: 'direct',
            coordinationRequired: false,
            coordinationKinds: [],
          },
          routeContract: {
            routeKind: 'model_response',
            topology: 'direct',
            actionAuthority: 'read_only',
            finalAuthority: 'read_only',
            approvalPolicy: { required: false },
          },
          routeExecutionExpectation: {
            approvalRequired: false,
            workspaceEdit: 'disabled',
            localTools: 'guided',
            canExecuteWithoutHumanDecision: true,
            missingContextKinds: [],
          },
        },
      });
      client.emit('run_trace_event', {
        event: {
          kind: 'a2a_reviewer_lifecycle',
          status: 'running',
          summary:
            'scenario=p4 · decision=stopped_repeated_fingerprint · mode=local_phase_execution',
          detail: {
            scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
            mode: 'local_phase_execution',
            decision: 'stopped_repeated_fingerprint',
            runtimeBehavior: 'report_only',
            publicSurfaceImpact: 'none',
            roles: [
              {
                roleId: 'business_flow_reviewer',
                purpose: 'raw reviewer purpose must not be copied',
                evidenceRefs: ['tmp/harness/next-action-current.json'],
                expectedResponseContract: 'structured finding report only',
                timeoutBehavior: 'return unresolved finding before budget is exceeded',
              },
            ],
            roleCount: 1,
            evidenceRefs: ['tmp/harness/next-action-current.json'],
            controls: {
              workerCap: 3,
              maximumReviewRounds: 2,
              unchangedFingerprintLimit: 3,
              maximumRevisionCount: 2,
              aggregationRule: 'fan_out_fan_in with one synthesis owner',
              synthesisOwner: 'aggregation_reviewer',
              disagreementPolicy: 'escalate to targeted question',
              rollbackMode: 'local_phase_execution',
              allowedGrantKinds: [],
              tokenBudget: 'raw token budget label must not be copied',
              timeBudget: 'raw time budget label must not be copied',
            },
            fingerprint: {
              currentFingerprint: 'raw-fingerprint-must-not-be-copied',
              unchangedCount: 3,
            },
            stopReasons: ['unchanged_decision_fingerprint_limit_reached'],
            rejectedReasons: ['unchanged_decision_fingerprint_limit_reached'],
            boundaryGrantKinds: ['shellCommand'],
            problem: 'raw lifecycle problem must not be copied',
            rootCause: 'raw lifecycle root cause must not be copied',
            source: 'lifecycle_hardening_policy',
          },
        },
      });
      client.emit('chat_reply', { content: '요약 완료' });
    });

    try {
      const exitCode = await runChatPromptCli({
        argv: [
          '--content',
          'A2A lifecycle trace를 요약해줘',
          '--provider',
          'codex',
          '--model',
          'gpt-test',
          '--evidence-json',
          evidencePath,
          '--patch-run-id',
          'run-a2a-lifecycle',
          '--scenario',
          'a2a_reviewer_lifecycle_trace_summary',
          '--plan',
          'prompt://a2a_reviewer_lifecycle_trace_summary',
        ],
        io: {
          cwd: '/repo',
          env: {},
          stdin: Readable.from([]),
          stdout: bufferWriter(),
          stderr: bufferWriter(),
        },
        submitPrompt: { send },
      });

      const evidenceText = await readFile(evidencePath, 'utf8');
      const evidence = JSON.parse(evidenceText) as {
        capturedEvidence: {
          a2aReviewerLifecycleTraceSummary: {
            observedCount: number;
            decisions: Record<string, number>;
            statusCounts: Record<string, number>;
            modeCounts: Record<string, number>;
            stopReasonCounts: Record<string, number>;
            aggregationRuleCounts: Record<string, number>;
            synthesisOwnerCounts: Record<string, number>;
            rollbackModeCounts: Record<string, number>;
            totals: {
              roleCount: number;
              evidenceRefCount: number;
              rejectedReasonCount: number;
              boundaryConflictCount: number;
              workerCapTotal: number;
              maximumReviewRoundTotal: number;
              unchangedFingerprintLimitTotal: number;
              unchangedFingerprintCountTotal: number;
              maximumRevisionCountTotal: number;
            };
            runtimeBehaviorDecision: string;
            publicPayloadDecision: string;
          };
        };
      };

      expect(exitCode).toBe(0);
      expect(evidence.capturedEvidence.a2aReviewerLifecycleTraceSummary).toEqual({
        observedCount: 1,
        decisions: { stopped_repeated_fingerprint: 1 },
        statusCounts: { running: 1 },
        modeCounts: { local_phase_execution: 1 },
        stopReasonCounts: { unchanged_decision_fingerprint_limit_reached: 1 },
        aggregationRuleCounts: { 'fan_out_fan_in with one synthesis owner': 1 },
        synthesisOwnerCounts: { aggregation_reviewer: 1 },
        rollbackModeCounts: { local_phase_execution: 1 },
        totals: {
          roleCount: 1,
          evidenceRefCount: 1,
          rejectedReasonCount: 1,
          boundaryConflictCount: 1,
          workerCapTotal: 3,
          maximumReviewRoundTotal: 2,
          unchangedFingerprintLimitTotal: 3,
          unchangedFingerprintCountTotal: 3,
          maximumRevisionCountTotal: 2,
        },
        runtimeBehaviorDecision: 'not_selected',
        publicPayloadDecision: 'not_selected',
      });
      expect(evidenceText).not.toContain('raw reviewer purpose must not be copied');
      expect(evidenceText).not.toContain('raw lifecycle problem must not be copied');
      expect(evidenceText).not.toContain('raw lifecycle root cause must not be copied');
      expect(evidenceText).not.toContain('raw-fingerprint-must-not-be-copied');
      expect(evidenceText).not.toContain('raw token budget label must not be copied');
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('summarizes A2A reviewer worker synthesis traces as count-only CLI evidence', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'chat-cli-evidence-'));
    const evidencePath = path.join(tempDir, 'evidence.json');
    const send = vi.fn(async client => {
      client.emit('chat_trace_event', {
        event: {
          type: 'route_workflow_expectation',
          routeKind: 'model_response',
          topology: 'direct',
          routeWorkflowExpectation: {
            routeKind: 'model_response',
            topology: 'direct',
            coordinationRequired: false,
            coordinationKinds: [],
          },
          routeContract: {
            routeKind: 'model_response',
            topology: 'direct',
            actionAuthority: 'read_only',
            finalAuthority: 'read_only',
            approvalPolicy: { required: false },
          },
          routeExecutionExpectation: {
            approvalRequired: false,
            workspaceEdit: 'disabled',
            localTools: 'guided',
            canExecuteWithoutHumanDecision: true,
            missingContextKinds: [],
          },
        },
      });
      client.emit('run_trace_event', {
        event: {
          kind: 'a2a_reviewer_worker_synthesis',
          status: 'running',
          summary: 'scenario=p4 · decision=stopped_disagreement · state=targeted_question_required',
          detail: {
            scenarioId: 'p4_plan_loop_composition_local_phase_insufficiency',
            decision: 'stopped_disagreement',
            runtimeBehavior: 'report_only_synthesis',
            publicSurfaceImpact: 'none',
            driverDecision: 'executed_bounded_local',
            controls: {
              synthesisRoot: 'A2AReviewerWorkerSynthesisPolicy',
              synthesisOwner: 'aggregation_reviewer',
              aggregationRule: 'supervisor fan-in with one synthesis owner',
              workerBudget: 3,
              unchangedFingerprintLimit: 3,
              disagreementPolicy: 'escalate_to_targeted_question',
              rollbackMode: 'local_phase_execution',
              rawDetailExposure: 'disabled',
              publicSurfaceImpact: 'none',
              modelInvocation: 'disabled',
              toolInvocation: 'disabled',
              mcpInvocation: 'disabled',
              hookInvocation: 'disabled',
              allowedGrantKinds: [],
              tokenBudget: 'raw synthesis token budget label must not be copied',
              timeBudget: 'raw synthesis time budget label must not be copied',
            },
            completedWorkerCount: 3,
            acceptedFindingCount: 2,
            disagreementCount: 1,
            unresolvedFindingCount: 0,
            synthesisState: 'targeted_question_required',
            targetedQuestion: 'raw targeted question must not be copied',
            rollbackMode: 'local_phase_execution',
            rawReviewerDetail: 'not_exposed',
            boundaryGrantKinds: ['tool'],
            stopReasons: ['reviewer_disagreement:runtime_policy_reviewer'],
            source: 'worker_synthesis_policy',
            rawReviewerFinding: 'raw reviewer finding must not be copied',
            fingerprint: {
              decisionStateFingerprint: 'raw synthesis fingerprint must not be copied',
              unchangedCount: 3,
            },
          },
        },
      });
      client.emit('chat_reply', { content: '요약 완료' });
    });

    try {
      const exitCode = await runChatPromptCli({
        argv: [
          '--content',
          'A2A synthesis trace를 요약해줘',
          '--provider',
          'codex',
          '--model',
          'gpt-test',
          '--evidence-json',
          evidencePath,
          '--patch-run-id',
          'run-a2a-synthesis',
          '--scenario',
          'a2a_reviewer_worker_synthesis_trace_summary',
          '--plan',
          'prompt://a2a_reviewer_worker_synthesis_trace_summary',
        ],
        io: {
          cwd: '/repo',
          env: {},
          stdin: Readable.from([]),
          stdout: bufferWriter(),
          stderr: bufferWriter(),
        },
        submitPrompt: { send },
      });

      const evidenceText = await readFile(evidencePath, 'utf8');
      const evidence = JSON.parse(evidenceText) as {
        capturedEvidence: {
          a2aReviewerWorkerSynthesisTraceSummary: {
            observedCount: number;
            decisions: Record<string, number>;
            statusCounts: Record<string, number>;
            synthesisStateCounts: Record<string, number>;
            stopReasonCounts: Record<string, number>;
            aggregationRuleCounts: Record<string, number>;
            synthesisOwnerCounts: Record<string, number>;
            rollbackModeCounts: Record<string, number>;
            totals: {
              completedWorkerCount: number;
              acceptedFindingCount: number;
              disagreementCount: number;
              unresolvedFindingCount: number;
              boundaryConflictCount: number;
              workerBudgetTotal: number;
              unchangedFingerprintLimitTotal: number;
            };
            runtimeBehaviorDecision: string;
            publicPayloadDecision: string;
          };
        };
      };

      expect(exitCode).toBe(0);
      expect(evidence.capturedEvidence.a2aReviewerWorkerSynthesisTraceSummary).toEqual({
        observedCount: 1,
        decisions: { stopped_disagreement: 1 },
        statusCounts: { running: 1 },
        synthesisStateCounts: { targeted_question_required: 1 },
        stopReasonCounts: { 'reviewer_disagreement:runtime_policy_reviewer': 1 },
        aggregationRuleCounts: { 'supervisor fan-in with one synthesis owner': 1 },
        synthesisOwnerCounts: { aggregation_reviewer: 1 },
        rollbackModeCounts: { local_phase_execution: 1 },
        totals: {
          completedWorkerCount: 3,
          acceptedFindingCount: 2,
          disagreementCount: 1,
          unresolvedFindingCount: 0,
          boundaryConflictCount: 1,
          workerBudgetTotal: 3,
          unchangedFingerprintLimitTotal: 3,
        },
        runtimeBehaviorDecision: 'not_selected',
        publicPayloadDecision: 'not_selected',
      });
      expect(evidenceText).not.toContain('raw targeted question must not be copied');
      expect(evidenceText).not.toContain('raw reviewer finding must not be copied');
      expect(evidenceText).not.toContain('raw synthesis fingerprint must not be copied');
      expect(evidenceText).not.toContain('raw synthesis token budget label must not be copied');
      expect(evidenceText).not.toContain('raw synthesis time budget label must not be copied');
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('records route evidence defects when CLI events do not expose a route', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'chat-cli-evidence-'));
    const evidencePath = path.join(tempDir, 'evidence.json');
    const send = vi.fn(async client => {
      client.emit('reply_delta', { delta: '응답' });
      client.emit('chat_reply', { content: '응답' });
    });

    try {
      const exitCode = await runChatPromptCli({
        argv: [
          '--content',
          '계획 문서를 분류해줘',
          '--workspace',
          '.',
          '--provider',
          'codex',
          '--model',
          'gpt-test',
          '--evidence-json',
          evidencePath,
          '--patch-run-id',
          'run-1',
          '--scenario',
          'workspace_ui_plan',
          '--plan',
          'docs/plan/workspace-ui-design.md',
        ],
        io: {
          cwd: '/repo',
          env: {},
          stdin: Readable.from([]),
          stdout: bufferWriter(),
          stderr: bufferWriter(),
        },
        submitPrompt: { send },
      });

      const evidence = JSON.parse(await readFile(evidencePath, 'utf8')) as {
        capturedEvidence: { missingOrMalformedEvidence: string };
        conversationCheckpoint: {
          fitFindings: Array<{ finding: string }>;
          projectionComparison: Array<{ fit: string }>;
        };
        defects: Array<{ finding: string; patchKind: string }>;
      };

      expect(exitCode).toBe(0);
      expect(evidence.capturedEvidence.missingOrMalformedEvidence).toBe(
        'selected_route_not_emitted',
      );
      expect(evidence.conversationCheckpoint.fitFindings).toEqual([
        expect.objectContaining({ finding: 'selected_route_not_emitted' }),
      ]);
      expect(evidence.conversationCheckpoint.projectionComparison).toEqual([
        expect.objectContaining({ fit: 'missing_evidence' }),
      ]);
      expect(evidence.defects).toEqual([
        expect.objectContaining({
          finding: 'selected_route_not_emitted',
          patchKind: 'projection',
        }),
      ]);
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('summarizes blocked terminal tool attempts without storing command text', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'chat-cli-evidence-'));
    const evidencePath = path.join(tempDir, 'evidence.json');
    const send = vi.fn(async client => {
      client.emit('chat_trace_event', {
        event: {
          type: 'route_workflow_expectation',
          routeKind: 'model_response',
          topology: 'direct',
          routeWorkflowExpectation: {
            routeKind: 'model_response',
            topology: 'direct',
          },
          routeContract: {
            routeKind: 'model_response',
            topology: 'direct',
            actionAuthority: 'read_only',
            finalAuthority: 'read_only',
          },
          routeExecutionExpectation: {
            approvalRequired: false,
            workspaceEdit: 'disabled',
            localTools: 'guided',
            canExecuteWithoutHumanDecision: true,
          },
        },
      });
      client.emit('chat_trace_event', {
        event: {
          type: 'terminal',
          command: '/bin/zsh -lc "rg secret-looking-query"',
          status: 'blocked',
          policy: 'disabled',
        },
      });
      client.emit('chat_reply', { content: '완료' });
    });

    try {
      const exitCode = await runChatPromptCli({
        argv: [
          '--content',
          '요약해줘',
          '--provider',
          'codex',
          '--model',
          'gpt-test',
          '--evidence-json',
          evidencePath,
          '--patch-run-id',
          'run-tools',
          '--scenario',
          'general_harness_status_answer',
          '--plan',
          'prompt://general_harness_status_answer',
        ],
        io: {
          cwd: '/repo',
          env: {},
          stdin: Readable.from([]),
          stdout: bufferWriter(),
          stderr: bufferWriter(),
        },
        submitPrompt: { send },
      });

      const evidenceText = await readFile(evidencePath, 'utf8');
      const evidence = JSON.parse(evidenceText) as {
        capturedEvidence: {
          toolAttemptSummary: {
            terminalAttemptCount: number;
            blockedTerminalAttemptCount: number;
            disabledPolicyBlockCount: number;
          };
        };
      };

      expect(exitCode).toBe(0);
      expect(evidence.capturedEvidence.toolAttemptSummary).toEqual({
        terminalAttemptCount: 1,
        blockedTerminalAttemptCount: 1,
        disabledPolicyBlockCount: 1,
      });
      expect(evidenceText).not.toContain('secret-looking-query');
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('classifies pending approval as the final event when no reply completed', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'chat-cli-evidence-'));
    const evidencePath = path.join(tempDir, 'evidence.json');
    const send = vi.fn(async client => {
      client.emit('chat_trace_event', {
        event: {
          type: 'route_workflow_expectation',
          routeKind: 'workspace_edit_plan',
          topology: 'human_interrupt',
          routeWorkflowExpectation: {
            routeKind: 'workspace_edit_plan',
            topology: 'human_interrupt',
            coordinationRequired: true,
            coordinationKinds: ['approval_required'],
          },
          routeContract: {
            routeKind: 'workspace_edit_plan',
            topology: 'human_interrupt',
            actionAuthority: 'write_after_approval',
            finalAuthority: 'write_after_approval',
            approvalPolicy: { required: true },
          },
          routeExecutionExpectation: {
            approvalRequired: true,
            workspaceEdit: 'approval_required',
            localTools: 'allowed',
            canExecuteWithoutHumanDecision: false,
            missingContextKinds: [],
          },
        },
      });
      client.emit('approval_requested', {
        approval: {
          id: 'approval-1',
          status: 'pending',
        },
      });
      client.emit('run_trace_event', {
        event: {
          type: 'tool_call',
          status: 'running',
          summary: 'waiting',
        },
      });
    });

    try {
      const exitCode = await runChatPromptCli({
        argv: [
          '--content',
          'memo.md를 수정해줘',
          '--provider',
          'codex',
          '--model',
          'gpt-test',
          '--evidence-json',
          evidencePath,
          '--patch-run-id',
          'run-approval',
          '--scenario',
          'memo_patch_apply_with_target_dir',
          '--plan',
          'prompt://memo_patch_apply_with_target_dir',
        ],
        io: {
          cwd: '/repo',
          env: {},
          stdin: Readable.from([]),
          stdout: bufferWriter(),
          stderr: bufferWriter(),
        },
        submitPrompt: { send },
      });

      const evidence = JSON.parse(await readFile(evidencePath, 'utf8')) as {
        execution: { finalEventKind: string };
        conversationCheckpoint: {
          routeKind: string;
          approvalRequired: boolean;
          workspaceEdit: string;
          canExecuteWithoutHumanDecision: boolean;
        };
      };

      expect(exitCode).toBe(0);
      expect(evidence.execution.finalEventKind).toBe('approval_requested');
      expect(evidence.conversationCheckpoint).toMatchObject({
        routeKind: 'workspace_edit_plan',
        approvalRequired: true,
        workspaceEdit: 'approval_required',
        canExecuteWithoutHumanDecision: false,
      });
      expectNoPatchLoopProfileFields(evidence as unknown as Record<string, unknown>);
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('keeps CLI work-directory edit evidence business-only before loop profiling', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'chat-cli-evidence-'));
    const evidencePath = path.join(tempDir, 'evidence.json');
    const workDir = '/repo/docs/plan/harness/harness-develop-loop/patch/work/run-cli-edit';
    const send = vi.fn(async (client, request) => {
      expect(request.workspacePath).toBe(workDir);
      expect(request.contextRefs).toEqual([
        {
          kind: 'workspace_file',
          path: `${workDir}/README.md`,
          name: 'README.md',
        },
        {
          kind: 'workspace_directory',
          path: workDir,
          name: 'run-cli-edit',
          role: 'target',
        },
      ]);
      client.emit('chat_trace_event', {
        event: {
          type: 'route_workflow_expectation',
          routeKind: 'workspace_edit_plan',
          topology: 'human_interrupt',
          routeWorkflowExpectation: {
            routeKind: 'workspace_edit_plan',
            topology: 'human_interrupt',
            coordinationRequired: true,
            coordinationKinds: ['approval_required'],
          },
          routeContract: {
            routeKind: 'workspace_edit_plan',
            topology: 'human_interrupt',
            actionAuthority: 'write_after_approval',
            finalAuthority: 'write_after_approval',
            approvalPolicy: { required: true },
          },
          routeExecutionExpectation: {
            approvalRequired: true,
            workspaceEdit: 'approval_required',
            localTools: 'allowed',
            canExecuteWithoutHumanDecision: false,
            missingContextKinds: [],
          },
        },
      });
      client.emit('runtime_manifest_snapshot', {
        manifest: {
          id: 'manifest-work-dir',
          runId: 'run-cli-edit',
          providerId: 'codex',
          model: 'gpt-test',
          workspacePath: workDir,
          loadedContext: [
            { kind: 'workspace_root', label: 'work', path: workDir },
            { kind: 'workspace_file', label: 'README', path: `${workDir}/README.md` },
            { kind: 'workspace_directory', label: 'target', path: workDir },
          ],
          skills: [],
          mcps: [],
          assistantHooks: [],
          initScripts: [],
          assembly: {
            selectedSkillNames: [],
            selectedMcpNames: [],
            selectedAssistantHookNames: [],
            selectedRuntimePolicyHookNames: [],
            blockedToolCapabilities: [],
            requiredApprovals: ['workspace.edit'],
          },
        },
      });
      client.emit('approval_requested', {
        approval: {
          id: 'approval-work-dir',
          status: 'pending',
        },
      });
    });

    try {
      const exitCode = await runChatPromptCli({
        argv: [
          '--content',
          '이 work 디렉터리 문서를 점검하고 필요한 개선을 적용해줘',
          '--provider',
          'codex',
          '--model',
          'gpt-test',
          '--workspace',
          'docs/plan/harness/harness-develop-loop/patch/work/run-cli-edit',
          '--target-dir',
          '.',
          '--file',
          'README.md',
          '--task',
          'run-cli-edit:patch-work-edit',
          '--evidence-json',
          evidencePath,
          '--patch-run-id',
          'run-cli-edit',
          '--scenario',
          'cli_work_directory_edit_smoke',
          '--plan',
          'prompt://cli_work_directory_edit_smoke',
        ],
        io: {
          cwd: '/repo',
          env: {},
          stdin: Readable.from([]),
          stdout: bufferWriter(),
          stderr: bufferWriter(),
        },
        submitPrompt: { send },
      });

      const evidence = JSON.parse(await readFile(evidencePath, 'utf8')) as {
        execution: {
          workspacePath: string;
          finalEventKind: string;
        };
        capturedEvidence: {
          selectedRoute: string;
          runtimeManifestSummary: {
            workspacePath: string;
            loadedContextKinds: string[];
          };
        };
        conversationCheckpoint: {
          routeKind: string;
          approvalRequired: boolean;
          workspaceEdit: string;
          canExecuteWithoutHumanDecision: boolean;
        };
      };

      expect(exitCode).toBe(0);
      expect(evidence.execution).toMatchObject({
        workspacePath: workDir,
        finalEventKind: 'approval_requested',
      });
      expect(evidence.capturedEvidence).toMatchObject({
        selectedRoute: 'workspace_edit_plan',
        runtimeManifestSummary: {
          workspacePath: workDir,
          loadedContextKinds: ['workspace_root', 'workspace_file', 'workspace_directory'],
        },
      });
      expect(evidence.conversationCheckpoint).toMatchObject({
        routeKind: 'workspace_edit_plan',
        approvalRequired: true,
        workspaceEdit: 'approval_required',
        canExecuteWithoutHumanDecision: false,
      });
      expectNoPatchLoopProfileFields(evidence as unknown as Record<string, unknown>);
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('reconciles route missing context with runtime context evidence', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'chat-cli-evidence-'));
    const evidencePath = path.join(tempDir, 'evidence.json');
    const send = vi.fn(async client => {
      client.emit('chat_trace_event', {
        event: {
          type: 'route_workflow_expectation',
          routeKind: 'workspace_edit_plan',
          topology: 'human_interrupt',
          routeWorkflowExpectation: {
            routeKind: 'workspace_edit_plan',
            topology: 'human_interrupt',
            coordinationRequired: true,
            coordinationKinds: ['missing_context', 'approval_required'],
          },
          routeContract: {
            routeKind: 'workspace_edit_plan',
            topology: 'human_interrupt',
            actionAuthority: 'write_after_approval',
            finalAuthority: 'write_after_approval',
            approvalPolicy: { required: true },
          },
          routeExecutionExpectation: {
            approvalRequired: true,
            workspaceEdit: 'approval_required',
            localTools: 'allowed',
            canExecuteWithoutHumanDecision: false,
            missingContextKinds: ['workspace_path'],
          },
        },
      });
      client.emit('runtime_manifest_snapshot', {
        manifest: {
          id: 'manifest-context',
          runId: 'run-context',
          providerId: 'codex',
          model: 'gpt-test',
          workspacePath: '/repo',
          loadedContext: [
            { kind: 'workspace_root', label: 'repo', path: '/repo' },
            { kind: 'workspace_directory', label: 'target', path: '/repo' },
            { kind: 'workspace_file', label: 'memo', path: '/repo/memo.md' },
          ],
          skills: [],
          mcps: [],
          assistantHooks: [],
          initScripts: [],
          assembly: {
            selectedSkillNames: [],
            selectedMcpNames: [],
            selectedAssistantHookNames: [],
            selectedRuntimePolicyHookNames: [],
            blockedToolCapabilities: [],
            requiredApprovals: ['workspace.edit'],
          },
        },
      });
      client.emit('run_trace_event', {
        event: {
          type: 'context_inspection',
          status: 'sufficient',
        },
      });
      client.emit('approval_requested', {
        approval: {
          id: 'approval-context',
          status: 'pending',
        },
      });
    });

    try {
      const exitCode = await runChatPromptCli({
        argv: [
          '--content',
          'memo.md를 수정해줘',
          '--provider',
          'codex',
          '--model',
          'gpt-test',
          '--evidence-json',
          evidencePath,
          '--patch-run-id',
          'run-context',
          '--scenario',
          'memo_patch_apply_with_target_dir',
          '--plan',
          'prompt://memo_patch_apply_with_target_dir',
        ],
        io: {
          cwd: '/repo',
          env: {},
          stdin: Readable.from([]),
          stdout: bufferWriter(),
          stderr: bufferWriter(),
        },
        submitPrompt: { send },
      });

      const evidence = JSON.parse(await readFile(evidencePath, 'utf8')) as {
        capturedEvidence: {
          contextProjectionSummary: {
            routeMissingContextKinds: string[];
            runtimeLoadedContextKinds: string[];
            contextInspectionStatus: string;
            resolvedMissingContextKinds: string[];
            unresolvedMissingContextKinds: string[];
            fit: string;
          };
        };
        conversationCheckpoint: {
          projectionComparison: Array<{
            boundary: string;
            fit: string;
          }>;
        };
      };

      expect(exitCode).toBe(0);
      expect(evidence.capturedEvidence.contextProjectionSummary).toEqual({
        routeMissingContextKinds: ['workspace_path'],
        runtimeLoadedContextKinds: ['workspace_root', 'workspace_directory', 'workspace_file'],
        contextInspectionStatus: 'sufficient',
        resolvedMissingContextKinds: ['workspace_path'],
        unresolvedMissingContextKinds: [],
        fit: 'reconciled_by_runtime_context',
      });
      expect(evidence.conversationCheckpoint.projectionComparison).toEqual([
        expect.objectContaining({
          boundary: 'conversation route expectation -> runtime context readiness',
          fit: 'reconciled_by_runtime_context',
        }),
      ]);
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });
});

function bufferWriter(): Writable & { content(): string } {
  let content = '';
  const writable = new Writable({
    write(chunk, _encoding, callback) {
      content += chunk.toString();
      callback();
    },
  }) as Writable & { content(): string };
  writable.content = () => content;
  return writable;
}

function expectNoPatchLoopProfileFields(evidence: Record<string, unknown>): void {
  expect(evidence).not.toHaveProperty('iteration');
  expect(evidence).not.toHaveProperty('architecturePattern');
  expect(evidence).not.toHaveProperty('localSubagentAcceleration');
  expect(evidence).not.toHaveProperty('a2aDecision');
  expect(evidence).not.toHaveProperty('iterationMetrics');
  expect(evidence).not.toHaveProperty('subagents');
}
