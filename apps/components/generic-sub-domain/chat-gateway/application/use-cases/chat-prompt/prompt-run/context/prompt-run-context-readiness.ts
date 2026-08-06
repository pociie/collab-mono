import type { TeamModelSettings } from '../../../../../domain/prompt-run/index.js';
import type { PromptRunRequestRef } from '../../../../../domain/prompt-run/index.js';
import type { ContinuationSignal } from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type { PromptRunContextRef } from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunContextAssemblySettlement,
  type PromptRunRoutingKnowledgeSearchContext,
} from '../../../../../domain/prompt-run/index.js';
import type { SubmitPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type { PromptRouteContext } from '../../prompt-route/index.js';
import type { PromptRunExecutionContextReadinessSnapshot } from './prompt-run-execution-context-readiness.js';
import {
  createPromptRunContextReadinessContext,
  type PromptRunContextReadinessContext,
  type PromptRunContextReadinessContextInput,
} from './prompt-run-context-readiness-collaborators.js';

export type {
  PromptRunContextReadinessContext,
  PromptRunContextReadinessContextInput,
  PromptRunExecutionContextPreparer,
} from './prompt-run-context-readiness-collaborators.js';

type PromptRunContextAssembly = PromptRunContextAssemblySettlement<PromptRunContextRef>;

export interface PromptRunContextReadinessSnapshot extends PromptRunExecutionContextReadinessSnapshot {
  readonly contextAssembly: PromptRunContextAssembly;
}

export interface PromptRunContextRequest {
  readonly teamId: SubmitPromptRequest['teamId'];
  readonly content: SubmitPromptRequest['content'];
  readonly contextRefs?: SubmitPromptRequest['contextRefs'];
  readonly attachments?: SubmitPromptRequest['attachments'];
  readonly workSessionId?: SubmitPromptRequest['workSessionId'];
}

export interface PromptRunContinuationSignalSource {
  continuationSignal(): ContinuationSignal;
}

export interface PromptRunContextEvidenceSettings {
  readonly contextEvidence?: TeamModelSettings['contextEvidence'];
}

export interface PromptRunContextReadinessInput {
  readonly request: PromptRunContextRequest;
  readonly workspacePath?: string;
  readonly requestRef: PromptRunRequestRef;
  readonly routedPrompt: PromptRunContinuationSignalSource;
  readonly routeContext: PromptRouteContext;
  readonly teamSettings: PromptRunContextEvidenceSettings;
  readonly routingKnowledge: PromptRunRoutingKnowledgeSearchContext;
}

export class PromptRunContextReadiness {
  private constructor(private readonly context: PromptRunContextReadinessContext) {}

  static from(input: PromptRunContextReadinessContextInput): PromptRunContextReadiness {
    return new PromptRunContextReadiness(createPromptRunContextReadinessContext(input));
  }

  async prepare(input: PromptRunContextReadinessInput): Promise<PromptRunContextReadinessSnapshot> {
    const contextAssembly = PromptRunContextAssemblySettlement.fromRoute<PromptRunContextRef>({
      route: {
        missingRequirementKinds: input.routeContext.missingRequirementKinds(),
        contextEvidence: input.routeContext.contextEvidenceRouteContext(),
      },
      sourcesByRequirement: input.teamSettings.contextEvidence,
      existingRefs: input.request.contextRefs,
      attachments: input.request.attachments,
      routingKnowledge: input.routingKnowledge,
    });
    const executionContext = await this.context.executionContextReadiness.prepare({
      signal: input.routedPrompt.continuationSignal(),
      workspacePath: input.workspacePath,
      teamId: input.request.teamId,
      ...(input.request.workSessionId ? { workSessionId: input.request.workSessionId } : {}),
      requestRef: input.requestRef,
      instruction: input.request.content,
      routeContext: input.routeContext,
      contextRefs: contextAssembly.requestedContextRefs(),
    });
    return {
      contextAssembly,
      ...executionContext,
    };
  }
}
