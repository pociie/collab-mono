import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';

export type ContextRequiredDisposition =
  | 'provided'
  | 'insufficient_information'
  | 'defer'
  | 'decline';

export interface ContextRequiredQuestion {
  readonly id: string;
  readonly informationClass:
    | 'intended_outcome'
    | 'acceptance_criteria'
    | 'effect_boundary'
    | 'risk_tolerance'
    | 'missing_higher_mode_fact';
  readonly sourceGap: string;
  readonly question: string;
  readonly whyNeeded: string;
  readonly answerShape: 'free_text';
}

export interface ContextRequiredInstructionContext {
  readonly kind: 'plan_document_generation';
  readonly profile: 'plan-document-generation/v1';
  readonly sourceRefs: readonly string[];
  readonly outputContractRefs: readonly string[];
  readonly retainedAcrossResume: true;
}

export interface ContextRequiredRequest {
  readonly id: string;
  readonly workflowRunId: string;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly status: 'presented';
  readonly purpose: 'clarification';
  readonly informationClass: ContextRequiredQuestion['informationClass'];
  readonly question: string;
  readonly questions: readonly ContextRequiredQuestion[];
  readonly explanation: string;
  readonly expectedImpact: string;
  readonly noAnswerDisposition: 'defer';
  readonly resumeTarget: 'prompt_run_pre_execution_re_evaluation';
  readonly gapFingerprint: string;
  readonly authorityEffect: 'none';
  readonly feedbackUse: 'request_re_evaluation_only';
  readonly retention: 'runtime_private';
  readonly missingContext: readonly string[];
  readonly instructionContext?: ContextRequiredInstructionContext;
  readonly allowedDispositions: readonly ContextRequiredDisposition[];
  readonly createdAt: number;
  readonly expiresAt: number;
}

export interface ContextRequiredResponse {
  readonly disposition: ContextRequiredDisposition;
  readonly content?: string;
}

export interface ContextRequiredWorkflowSuspension {
  readonly request: ContextRequiredRequest;
  readonly response: Promise<ContextRequiredResponse>;
}

export interface OpenContextRequiredWorkflowInput {
  readonly connectionId: string;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly score: number;
  readonly threshold: number;
  readonly missingContext: readonly string[];
  readonly risks: readonly string[];
  readonly userRequest?: string;
  readonly instructionContext?: ContextRequiredInstructionContext;
}

export interface ResumeContextRequiredWorkflowInput {
  readonly connectionId: string;
  readonly contextRequestId: string;
  readonly requestRefId: string;
  readonly response: ContextRequiredResponse;
}

export interface ContextRequiredWorkflow {
  open(input: OpenContextRequiredWorkflowInput): Promise<ContextRequiredWorkflowSuspension>;
  resume(input: ResumeContextRequiredWorkflowInput): Promise<ContextRequiredResponse>;
}
