import type { StepContextDto } from '@collab/app-admin';
import type { WorkflowModification } from '../../application/workflows/workflow-modification.js';

export type { StepContextDto };

// ── Inbound (client → server) ─────────────────────────────────────────────────

export interface ChatHistoryMessageDto {
  role: 'user' | 'assistant';
  content: string;
}

export type ChatReasoningEffort = 'low' | 'medium' | 'high';

export type ChatPromptExecutionShapeDto =
  | {
      kind: 'direct_response';
    }
  | {
      kind: 'sourced_inspection';
      mutationIntent: 'none';
    }
  | {
      kind: 'bounded_task';
      primaryTaskBoundaryRef: string;
      outputContractRef: string;
    };

export type ConversationInstructionRoute =
  | 'status_query'
  | 'workspace_edit_plan'
  | 'model_response'
  | 'context_request'
  | 'approval_flow'
  | 'agent_configuration'
  | 'workflow_management'
  | 'failure_recovery';

export type AgentWorkflowTopology =
  | 'direct'
  | 'chain'
  | 'parallel'
  | 'orchestrator_worker'
  | 'evaluator_optimizer'
  | 'human_interrupt'
  | 'configuration_update';

// 로컬 파일 시스템 경로를 참조하는 첨부 파일 (chat 서비스와 동일 머신에서 읽음)
export interface ChatAttachmentDto {
  path: string;
  name: string;
  content?: string;
}

export type ChatContextRefDto =
  | {
      kind: 'chat_message';
      id: string;
      label: string;
      excerpt: string;
      content: string;
    }
  | {
      kind: 'workspace_file';
      path: string;
      name: string;
      content?: string;
    }
  | {
      kind: 'workspace_directory';
      path: string;
      name: string;
      role?: 'target' | 'context';
    }
  | {
      kind: 'mission_doc';
      id: string;
      label: string;
      excerpt?: string;
      body?: string;
    }
  | {
      kind: 'git_diff';
      id: string;
      label: string;
      excerpt?: string;
      summary?: string;
      files?: Array<{
        path: string;
        additions?: number;
        deletions?: number;
        binary?: boolean;
        status?: string;
        patch?: string;
      }>;
    }
  | {
      kind: 'orchestrator_run';
      runId: string;
      label: string;
      excerpt?: string;
    }
  | {
      kind: 'sub_agent_run';
      runId: string;
      label: string;
      excerpt?: string;
    };

export interface ChatRequestRefDto {
  id: string;
  label: string;
  excerpt: string;
}

export interface ChatTaskRefDto {
  id: string;
  label: string;
  status?: 'queued' | 'running' | 'completed' | 'failed';
}

export interface AgentWorkflowRouteContractDto {
  id: string;
  requestRefId: string;
  routeKind: ConversationInstructionRoute;
  topology: AgentWorkflowTopology;
  selectedAgents: readonly {
    agentId: string;
    role: string;
    reason: string;
  }[];
  modelSelection: {
    tier: 'small' | 'default' | 'strong';
    providerId?: string;
    modelId?: string;
  };
  contextPlan: {
    requiredKinds: readonly string[];
    optionalKinds: readonly string[];
    missingKinds: readonly string[];
  };
  toolPolicy: {
    workspaceEdit: 'disabled' | 'approval_required' | 'enabled';
    webSearch: 'disabled' | 'allowed';
    localTools: 'disabled' | 'guided' | 'allowed';
  };
  approvalPolicy: {
    required: boolean;
    reason?: string;
    approvalKind?: 'workspace_edit' | 'agent_config' | 'external_tool' | 'high_risk';
  };
  controlPlane: WorkflowControlPlaneDto;
  trace: {
    classifier: 'llm_structured' | 'deterministic' | 'profile_cache' | 'fallback';
    confidence: number;
    reasoning: string;
    evidenceIds: readonly string[];
    policyRuleIds: readonly string[];
  };
}

export type WorkflowArtifactKindDto = 'image' | 'design_mockup' | 'document' | 'patch' | 'summary';

export interface WorkflowArtifactExpectationDto {
  id: string;
  kind: WorkflowArtifactKindDto;
  title: string;
  count: number;
  required: boolean;
  producedBy?: string;
  acceptanceHint?: string;
}

export interface WorkflowControlActionDto {
  id: NegotiationResolutionActionDto;
  label: string;
  description: string;
}

export interface BaseWorkflowControlSurfaceDto {
  id: string;
  kind:
    | 'design_alternative_gallery'
    | 'clarification_request'
    | 'permission_gate'
    | 'scope_adjustment'
    | 'review_checklist';
  title: string;
  summary: string;
  blocking: boolean;
  requiredDecision: 'user' | 'orchestrator' | 'quorum' | 'single_agent';
  recommendedAction: NegotiationResolutionActionDto;
  coordinationKind: NegotiationSessionKindDto;
  actions: readonly WorkflowControlActionDto[];
}

export type WorkflowControlSurfaceDto =
  | (BaseWorkflowControlSurfaceDto & {
      kind: 'design_alternative_gallery';
      artifactExpectationIds: readonly string[];
      alternativeCount: number;
      presentation: 'image_gallery';
      selectionMode: 'single' | 'compare';
    })
  | (BaseWorkflowControlSurfaceDto & {
      kind: 'clarification_request';
      fields: readonly AdjustmentFieldDto[];
    })
  | (BaseWorkflowControlSurfaceDto & {
      kind: 'permission_gate';
      permission: string;
      approvalKind?: 'workspace_edit' | 'agent_config' | 'external_tool' | 'high_risk';
    })
  | (BaseWorkflowControlSurfaceDto & {
      kind: 'scope_adjustment';
      proposedScope: 'plan_only' | 'bounded_write' | 'read_only';
    })
  | (BaseWorkflowControlSurfaceDto & {
      kind: 'review_checklist';
      checklistItems: readonly string[];
    });

export interface WorkflowControlPlaneDto {
  artifactExpectations: readonly WorkflowArtifactExpectationDto[];
  surfaces: readonly WorkflowControlSurfaceDto[];
  defaultSurfaceId?: string;
}

export type ChatTraceEventDto =
  | {
      type: 'step';
      label: string;
      content?: string;
      detail?: unknown;
    }
  | {
      type: 'tool';
      toolName: string;
      status: 'running' | 'success' | 'failed';
      summary?: string;
      detail?: unknown;
    }
  | {
      type: 'file';
      action: 'explored' | 'edited';
      count: number;
      paths?: readonly string[];
      summary?: string;
      detail?: unknown;
    }
  | {
      type: 'web';
      action: 'fetched' | 'rendered';
      url: string;
      status: string;
      summary?: string;
      detail?: unknown;
    }
  | {
      type: 'workspace_edit_plan';
      summary: string;
      fileCount: number;
      paths?: readonly string[];
      detail?: unknown;
    }
  | {
      type: 'workspace_file_edit';
      action: 'create' | 'update' | 'skip';
      path: string;
      status: 'running' | 'success' | 'failed';
      summary?: string;
      patch?: string;
      detail?: unknown;
    }
  | {
      type: 'verification';
      command: string;
      status: 'running' | 'success' | 'failed';
      summary?: string;
      detail?: unknown;
    }
  | {
      type: 'git_diff';
      status: 'success' | 'failed';
      summary: string;
      files: Array<{
        path: string;
        additions?: number;
        deletions?: number;
        binary?: boolean;
        status?: string;
        patch?: string;
      }>;
    }
  | {
      type: 'terminal';
      command: string;
      cwd?: string;
      status: 'blocked' | 'running' | 'success' | 'failed';
      stdout?: string;
      stderr?: string;
      exitCode?: number;
      policy?: 'disabled' | 'readOnly' | 'allowed';
    };

export type RunStatusDto =
  | 'queued'
  | 'running'
  | 'waiting_context'
  | 'waiting_approval'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type ApprovalStatusDto = 'pending' | 'approved' | 'rejected' | 'cancelled';

export type NegotiationSessionKindDto =
  | 'permission_gate'
  | 'context_request'
  | 'agent_disagreement'
  | 'scope_adjustment'
  | 'tool_policy_adjustment'
  | 'handoff_review';

export type NegotiationProposalStanceDto =
  | 'approve'
  | 'reject'
  | 'request_context'
  | 'modify_scope'
  | 'defer';

export type NegotiationSessionStatusDto = 'open' | 'resolved' | 'rejected' | 'expired';

export type NegotiationResolutionActionDto =
  | 'promote_to_approval'
  | 'apply_scope_change'
  | 'request_context'
  | 'resume_without_approval'
  | 'reject_and_cancel';

export interface NegotiationProposalDto {
  id: string;
  participantRunId: string;
  participantLabel: string;
  stance: NegotiationProposalStanceDto;
  confidence: number;
  rationale: string;
  requestedPermissions: readonly string[];
  suggestedChanges?: unknown;
  risks: readonly string[];
  traceEventIds: readonly string[];
  createdAt: number;
}

export interface NegotiationRoundDto {
  id: string;
  index: number;
  status: 'collecting' | 'ready' | 'closed';
  proposals: readonly NegotiationProposalDto[];
  summary: string;
  createdAt: number;
  closedAt?: number;
}

export interface NegotiationResponseDto {
  id: string;
  responderId: string;
  response: unknown;
  createdAt: number;
}

export interface NegotiationSessionDto {
  id: string;
  requestRefId: string;
  orchestratorRunId: string;
  subAgentRunIds: readonly string[];
  kind: NegotiationSessionKindDto;
  status: NegotiationSessionStatusDto;
  title: string;
  summary: string;
  decisionOwner: 'user' | 'orchestrator' | 'quorum' | 'policy';
  participants: readonly {
    runId: string;
    label: string;
    role: 'orchestrator' | 'sub_agent' | 'policy' | 'tool';
  }[];
  rounds: readonly NegotiationRoundDto[];
  responses: readonly NegotiationResponseDto[];
  recommendedAction: NegotiationResolutionActionDto;
  controlSurface?: WorkflowControlSurfaceDto;
  artifactExpectations?: readonly WorkflowArtifactExpectationDto[];
  consensus?: {
    decision: string;
    agreementScore: number;
    quorumStatus: string;
    dissentCount: number;
    unresolvedRisks: readonly string[];
    recommendations: readonly string[];
  };
  createdAt: number;
  updatedAt: number;
  resolvedAt?: number;
}

export type CoordinationRequestKindDto = NegotiationSessionKindDto;
export type CoordinationRequestStatusDto = NegotiationSessionStatusDto;
export type CoordinationResolutionActionDto = NegotiationResolutionActionDto;
export type AgentCoordinationStanceDto = NegotiationProposalStanceDto;

export interface AgentCoordinationProposalDto {
  id: string;
  agentRunId: string;
  agentLabel: string;
  stance: AgentCoordinationStanceDto;
  confidence: number;
  rationale: string;
  requestedPermissions?: readonly string[];
  suggestedChanges?: unknown;
  risks?: readonly string[];
  traceEventIds?: readonly string[];
  createdAt: number;
}

export interface CoordinationResponseDto {
  id: string;
  responderId: string;
  response: unknown;
  createdAt: number;
}

export type AdjustmentOptionDto = {
  id: string;
  label: string;
  shortLabel?: string;
  description?: string;
  rationale?: string;
  tags?: string[];
  artifacts?: Array<{
    id?: string;
    kind: 'image' | 'code' | 'diff' | 'test_case' | 'text';
    label?: string;
    ref?: string;
    role?: 'preview' | 'source' | 'diff' | 'evidence' | 'attachment';
    url?: string;
    alt?: string;
    content?: string;
  }>;
};

export type AdjustmentFieldDto = {
  id: string;
  label: string;
  input: 'text' | 'textarea' | 'select';
  placeholder?: string;
  required?: boolean;
  options?: AdjustmentOptionDto[];
};

export type AdjustmentProposalDto = {
  schemaVersion: 1;
  category: string;
  type: string;
  title: string;
  question: string;
  rationale?: string;
  blocking: boolean;
  interaction:
    | { kind: 'single_select'; options: AdjustmentOptionDto[] }
    | { kind: 'visual_select'; options: AdjustmentOptionDto[] }
    | { kind: 'code_direction'; options: AdjustmentOptionDto[] }
    | {
        kind: 'qa_review';
        items: Array<{
          id: string;
          label: string;
          description?: string;
          priority?: 'low' | 'normal' | 'high';
        }>;
      }
    | { kind: 'form'; fields: AdjustmentFieldDto[] };
};

export interface CoordinationRequestDto {
  id: string;
  orchestratorRunId: string;
  subAgentRunIds: readonly string[];
  requestRefId: string;
  taskRefId?: string;
  kind: CoordinationRequestKindDto;
  status: CoordinationRequestStatusDto;
  title: string;
  summary: string;
  requiredDecision: 'user' | 'orchestrator' | 'quorum' | 'single_agent';
  proposals: readonly AgentCoordinationProposalDto[];
  responses: readonly CoordinationResponseDto[];
  recommendedAction: CoordinationResolutionActionDto;
  controlSurface?: WorkflowControlSurfaceDto;
  artifactExpectations?: readonly WorkflowArtifactExpectationDto[];
  adjustment?: AdjustmentProposalDto;
  adjustmentRequestId?: string;
  approvalRequestId?: string;
  createdAt: number;
  updatedAt: number;
  resolvedAt?: number;
}

export interface ApprovalRuntimeDecisionDto {
  kind:
    | 'context'
    | 'skill'
    | 'mcp'
    | 'assistant_hook'
    | 'runtime_policy_hook'
    | 'tool'
    | 'consensus';
  name: string;
  status: 'selected' | 'allowed' | 'blocked' | 'requires_approval' | 'warning' | 'not_applicable';
  source?: string;
  reason?: string;
}

export interface RuntimeManifestSnapshotDto {
  id: string;
  runId: string;
  providerId?: string;
  model?: string;
  workspacePath?: string;
  instructions?: string;
  toolPolicy?: string;
  skills: Array<{ name: string; source: string; path?: string; description?: string }>;
  mcps: Array<{ name: string; transport?: string; command?: string; description?: string }>;
  initScripts: string[];
  loadedContext?: Array<{
    kind: ChatContextRefDto['kind'] | 'workspace_root' | 'agent_instruction' | 'session_recall';
    label: string;
    path?: string;
    excerpt?: string;
  }>;
  handoff?: {
    flowId: string;
    fromAgentId?: string;
    toAgentId?: string;
    trigger?: string;
    context?: string;
    policy?: {
      maxSessionWait?: string;
      maxCoordination?: number;
    };
    confidencePolicy?: {
      threshold: number;
      spawnBudgetHint: number;
      lowConfidenceAction: 'request_context' | 'add_review_agent' | 'request_approval' | 'stop';
    };
  };
  handoffPackage?: {
    id: string;
    workflowDeclarationId: string;
    continuationStateId?: string;
    fromAgentId?: string;
    toAgentId?: string;
    trigger?: string;
    status: 'ready' | 'blocked' | 'needs_context' | 'needs_approval';
    context?: {
      initial?: readonly unknown[];
      private?: readonly unknown[];
      reusable?: readonly unknown[];
      synthesisOnly?: readonly unknown[];
      neverPropagate?: readonly unknown[];
    };
    diagnosis?: {
      currentUnderstanding?: string;
      rejectedApproaches: readonly string[];
      contextMines: readonly string[];
    };
    summary: {
      status: 'ready' | 'blocked' | 'needs_context' | 'needs_approval';
      files: readonly string[];
      decisions: readonly string[];
      blockers: readonly string[];
      next: readonly string[];
    };
    neverPropagate: readonly string[];
    revision?: unknown;
    reloadPlan?: {
      requestIds: readonly string[];
      includeRefIds: readonly string[];
      excludeRefIds: readonly string[];
      requiredContextKinds: readonly string[];
      requiresOperatorReview: boolean;
    };
  };
  agentProfile?: {
    activeTeamId: string;
    activeProjectId: string;
    assignedWorkAreaIds: string[];
    overrideCount: number;
    authenticatedModelCount: number;
  };
}

export interface OrchestratorRunDto {
  id: string;
  requestRefId: string;
  taskRef?: ChatTaskRefDto;
  userInstruction: string;
  status: RunStatusDto;
  contextRefs: ChatContextRefDto[];
  subAgentRunIds: string[];
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  finalAnswer?: string;
  reasoningStream?: string;
  boundFlowIds?: string[];
}

export interface SubAgentRunDto {
  id: string;
  orchestratorRunId: string;
  label: string;
  purpose: string;
  instruction: string;
  status: RunStatusDto;
  contextRefs: ChatContextRefDto[];
  providerId?: string;
  model?: string;
  manifestSnapshotId?: string;
  flowId?: string;
  output?: {
    kind: 'text' | 'structured' | 'workspace_edit' | 'error';
    summary: string;
    content?: string;
    data?: unknown;
  };
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  reasoningStream?: string;
}

export interface RunTraceEventDto {
  id: string;
  runId: string;
  runKind: 'orchestrator' | 'sub_agent';
  ts: number;
  type:
    | 'instruction_created'
    | 'routing_decision'
    | 'context_resolved'
    | 'model_started'
    | 'reasoning_delta'
    | 'tool_call'
    | 'tool_result'
    | 'web_fetch'
    | 'file_plan'
    | 'file_edit'
    | 'verification'
    | 'handoff'
    | 'continuation_loaded'
    | 'handoff_package_created'
    | 'handoff_context_filtered'
    | 'handoff_revision_recorded'
    | 'handoff_reload_loaded'
    | 'handoff_reload_deferred'
    | 'handoff_reload_requested'
    | 'guardrail'
    | 'context_assembly'
    | 'runtime_tools_projected'
    | 'context_inspection'
    | 'context_compaction'
    | 'context_sufficiency'
    | 'confidence'
    | 'dynamic_workflow_plan'
    | 'consensus'
    | 'output_created'
    | 'error';
  status?: 'running' | 'success' | 'failed';
  summary: string;
  detail?: unknown;
}

export interface RunStatusSnapshotDto {
  now: string;
  activeOrchestratorRuns: OrchestratorRunDto[];
  activeSubAgentRuns: SubAgentRunDto[];
  recentCompletedOrchestratorRuns: OrchestratorRunDto[];
  recentCompletedSubAgentRuns: SubAgentRunDto[];
  recentFailedRuns: Array<OrchestratorRunDto | SubAgentRunDto>;
  tracesByRunId: Record<string, RunTraceEventDto[]>;
  manifestsById: Record<string, RuntimeManifestSnapshotDto>;
  activeCoordinations: CoordinationRequestDto[];
  recentResolvedCoordinations: CoordinationRequestDto[];
  activeNegotiationSessions: NegotiationSessionDto[];
  recentResolvedNegotiationSessions: NegotiationSessionDto[];
  quality?: {
    profileCount: number;
    pendingProposalCount: number;
    pendingHandoffReloadRequestCount: number;
    blockingHandoffReloadRequestCount: number;
    handoffReloadRequests: Array<{
      id: string;
      handoffPackageId?: string;
      continuationStateId?: string;
      runId: string;
      requestRefId?: string;
      severity: 'info' | 'warning' | 'blocking';
      reason: string;
      summary: string;
      missingEvidence: readonly string[];
      reloadPlan: {
        requiredContextKinds: readonly string[];
        includeRefs: readonly string[];
        excludeRefs: readonly string[];
        preferLatestHandoff: boolean;
        requireOperatorReview: boolean;
      };
      status: 'open' | 'loaded' | 'resolved' | 'dismissed';
      createdAt: string;
    }>;
    profiles: Array<{
      declarationId: string;
      observationCount: number;
      urgentSignals: Array<{
        metricId: string;
        status: string;
        currentValue: number;
        threshold: string;
        trend: string;
      }>;
      pendingProposals: Array<{
        id: string;
        signalIds: readonly string[];
        targetKind: string;
        rationale?: string;
        confidence: number;
      }>;
      routeSummaries: Array<{
        routeKind: string;
        topology?: string;
        classifier?: string;
        observationCount: number;
        missingContextCount: number;
        policyAdjustmentCount: number;
        approvalRequiredCount: number;
        completedCount: number;
        errorCount: number;
      }>;
      routeRecommendations: Array<{
        id: string;
        scope: 'user' | 'team' | 'project';
        targetKind: string;
        proposedChange: unknown;
        rationale: string;
        evidence: readonly string[];
        confidence: number;
        status: 'pending' | 'accepted' | 'dismissed';
      }>;
    }>;
  };
}

export type ChatRenderableComponentKindDto =
  | 'chat-run-status-card'
  | 'chat-trace-timeline'
  | 'chat-approval-card'
  | 'chat-coordination-card'
  | 'workflow-modification-proposal-card';

export type ChatComponentSettingsSourceDto = 'web-preset' | 'observer-local' | 'gateway-default';

export interface ChatComponentSettingsScopeDto {
  source: ChatComponentSettingsSourceDto;
  scopeId?: string;
  providerId?: string;
  model?: string;
  reasoningEffort?: string;
}

export interface ChatRenderableComponentDescriptorDto {
  id: string;
  kind: ChatRenderableComponentKindDto;
  endpoint: string;
  title: string;
  summary: string;
  revision: string;
  settingsScope: ChatComponentSettingsScopeDto;
}

export interface ApprovalRequestDto {
  id: string;
  orchestratorRunId: string;
  subAgentRunId: string;
  requestRefId: string;
  title: string;
  summary: string;
  reason: string;
  action: 'workspace_edit' | 'tool_use' | 'shell_command';
  status: ApprovalStatusDto;
  requestedAt: number;
  resolvedAt?: number;
  files?: Array<{ path: string; action: 'create' | 'update'; patch?: string }>;
  detail?: {
    route: string;
    manifestSnapshotId?: string;
    handoffPackageIds?: readonly string[];
    contextRefCount?: number;
    toolPolicy?: unknown;
    requiredApprovals?: readonly string[];
    decisions: readonly ApprovalRuntimeDecisionDto[];
    consensus?: {
      decision: string;
      agreementScore: number;
      quorumStatus: string;
      dissentCount: number;
      unresolvedRisks: readonly string[];
      recommendations: readonly string[];
    };
  };
}

export type ContextRequiredDispositionDto =
  | 'provided'
  | 'insufficient_information'
  | 'defer'
  | 'decline';

export interface ContextRequiredQuestionDto {
  id: string;
  informationClass:
    | 'intended_outcome'
    | 'acceptance_criteria'
    | 'effect_boundary'
    | 'risk_tolerance'
    | 'missing_higher_mode_fact';
  sourceGap: string;
  question: string;
  whyNeeded: string;
  answerShape: 'free_text';
}

export interface ContextRequiredInstructionContextDto {
  kind: 'plan_document_generation';
  profile: 'plan-document-generation/v1';
  sourceRefs: readonly string[];
  outputContractRefs: readonly string[];
  retainedAcrossResume: true;
}

export interface ContextRequiredRequestDto {
  id: string;
  workflowRunId: string;
  requestRef: ChatRequestRefDto;
  taskRef?: ChatTaskRefDto;
  status: 'presented';
  purpose: 'clarification';
  informationClass: ContextRequiredQuestionDto['informationClass'];
  question: string;
  questions: readonly ContextRequiredQuestionDto[];
  explanation: string;
  expectedImpact: string;
  noAnswerDisposition: 'defer';
  resumeTarget: 'prompt_run_pre_execution_re_evaluation';
  gapFingerprint: string;
  authorityEffect: 'none';
  feedbackUse: 'request_re_evaluation_only';
  retention: 'runtime_private';
  missingContext: readonly string[];
  instructionContext?: ContextRequiredInstructionContextDto;
  allowedDispositions: readonly ContextRequiredDispositionDto[];
  createdAt: number;
  expiresAt: number;
}

export interface SessionSearchHitDto {
  kind: 'message' | 'run_output' | 'trace' | 'manifest_context';
  refId: string;
  sessionId: string;
  runId?: string;
  excerpt: string;
  source: string;
  createdAt: number;
}

export type ChatInboundCommand =
  | { kind: 'open_session'; channelId: string; userId: string }
  | { kind: 'search_session'; queryId: string; query: string; workspacePath?: string }
  | {
      kind: 'send_instruction';
      channelId: string;
      content: string;
      authorId: string;
      exchangeId: string;
      executionId: string;
    }
  | { kind: 'halt_execution'; channelId: string; executionId: string }
  | {
      kind: 'submit_adjustment';
      adjustmentId: string;
      executionId: string;
      responderId: string;
      response: string;
    }
  | {
      kind: 'submit_coordination_response';
      sessionId: string;
      responderId: string;
      response: unknown;
    }
  | {
      kind: 'resolve_coordination';
      coordinationId: string;
      approved: boolean;
      action?: CoordinationResolutionActionDto;
    }
  | {
      kind: 'parse_workflow_modification';
      teamId: string;
      userId: string;
      text: string;
      stepContext: StepContextDto[];
    }
  | { kind: 'resolve_approval'; approvalId: string; approved: boolean }
  | { kind: 'resolve_negotiation'; sessionId: string; approved: boolean }
  | {
      kind: 'submit_context_response';
      contextRequestId: string;
      requestRefId: string;
      disposition: ContextRequiredDispositionDto;
      content?: string;
    }
  | { kind: 'cancel_run'; runId: string }
  | { kind: 'request_run_status' }
  | { kind: 'settle_routing_recommendation'; id: string; status: 'accepted' | 'dismissed' }
  | {
      kind: 'send_chat_prompt';
      teamId: string;
      userId: string;
      content: string;
      history: ChatHistoryMessageDto[];
      providerId?: string;
      model?: string;
      reasoningEffort?: ChatReasoningEffort;
      attachments?: ChatAttachmentDto[];
      contextRefs?: ChatContextRefDto[];
      workspacePath?: string;
      executionShape?: ChatPromptExecutionShapeDto;
      requestRef?: ChatRequestRefDto;
      taskRef?: ChatTaskRefDto;
    };

// ── Outbound (server → client) ────────────────────────────────────────────────

export type ChatOutboundEvent =
  | { kind: 'session_opened'; channelId: string }
  | { kind: 'instruction_accepted'; channelId: string; executionId: string }
  | { kind: 'agent_started'; agentId: string }
  | { kind: 'text_delta'; agentId: string; delta: string }
  | { kind: 'tool_called'; agentId: string; toolName: string }
  | { kind: 'handoff_initiated'; fromAgentId: string; toAgentId: string }
  | { kind: 'adjustment_requested'; adjustmentId: string; executionId: string }
  | { kind: 'workflow_completed'; executionId: string; finalOutput: string }
  | { kind: 'adjustment_settled'; adjustmentId: string }
  | { kind: 'workflow_modification_proposed'; modification: WorkflowModification | null }
  | { kind: 'orchestrator_run_started'; run: OrchestratorRunDto }
  | { kind: 'orchestrator_run_updated'; run: OrchestratorRunDto }
  | { kind: 'sub_agent_run_started'; run: SubAgentRunDto }
  | { kind: 'sub_agent_run_updated'; run: SubAgentRunDto }
  | { kind: 'run_trace_event'; event: RunTraceEventDto }
  | { kind: 'run_status_snapshot'; snapshot: RunStatusSnapshotDto }
  | { kind: 'chat_component_ready'; component: ChatRenderableComponentDescriptorDto }
  | { kind: 'chat_component_updated'; component: ChatRenderableComponentDescriptorDto }
  | { kind: 'chat_component_removed'; component: ChatRenderableComponentDescriptorDto }
  | { kind: 'runtime_manifest_snapshot'; manifest: RuntimeManifestSnapshotDto }
  | { kind: 'session_search_results'; queryId: string; hits: SessionSearchHitDto[] }
  | { kind: 'approval_requested'; approval: ApprovalRequestDto }
  | { kind: 'approval_updated'; approval: ApprovalRequestDto }
  | { kind: 'coordination_requested'; coordination: CoordinationRequestDto }
  | { kind: 'coordination_updated'; coordination: CoordinationRequestDto }
  | { kind: 'coordination_resolved'; coordination: CoordinationRequestDto }
  | { kind: 'negotiation_session_started'; session: NegotiationSessionDto }
  | { kind: 'negotiation_session_updated'; session: NegotiationSessionDto }
  | { kind: 'context_required'; request: ContextRequiredRequestDto }
  | {
      kind: 'chat_reply_started';
      requestRef?: ChatRequestRefDto;
      taskRef?: ChatTaskRefDto;
      startedAt?: number;
    }
  | {
      kind: 'chat_reasoning_delta';
      delta: string;
      source: 'model';
      format: 'summary_delta';
      requestRef?: ChatRequestRefDto;
      taskRef?: ChatTaskRefDto;
    }
  | {
      kind: 'chat_trace_event';
      event: ChatTraceEventDto;
      requestRef?: ChatRequestRefDto;
      taskRef?: ChatTaskRefDto;
    }
  | {
      kind: 'chat_reply_delta';
      delta: string;
      requestRef?: ChatRequestRefDto;
      taskRef?: ChatTaskRefDto;
    }
  | {
      kind: 'chat_reply';
      content: string;
      requestRef?: ChatRequestRefDto;
      taskRef?: ChatTaskRefDto;
      completedAt?: number;
    }
  | {
      kind: 'chat_reply_error';
      message: string;
      requestRef?: ChatRequestRefDto;
      taskRef?: ChatTaskRefDto;
    }
  | { kind: 'error'; code: string; message: string };

// ── Connection state ──────────────────────────────────────────────────────────

export type ChatConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'processor_unconfigured'
  | 'error'
  | 'closed';

// ── Message model (view) ──────────────────────────────────────────────────────

export type ChatMessageRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  role: ChatMessageRole;
  content: string;
  agentId?: string;
  contextRefs?: readonly ChatContextRefDto[];
  requestRef?: ChatRequestRefDto;
  taskRef?: ChatTaskRefDto;
  streamState?: 'running' | 'completed' | 'failed';
  reasoningSummary?: string;
  traceEvents?: readonly ChatTraceEventDto[];
  startedAt?: number;
  completedAt?: number;
  timestamp: number;
}
