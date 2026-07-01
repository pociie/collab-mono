import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../../domain/prompt-run/index.js';
import type {
  ContextEvidenceContinuationCommand,
} from '../../../../../domain/coordination/index.js';
import {
  PromptRunContextEvidenceContinuation,
  PromptRunContextEvidenceContinuationDecision,
} from '../../../../../domain/prompt-run/index.js';
import type {
  SubmittedPromptRequest,
  SubmitPromptRequest,
} from '../../../../ports/inbound/prompt-submission-use-case-ports.js';

export class ContinuablePromptRequests {
  private readonly requestRefs = new Map<string, PromptRunRequestRef>();
  private readonly taskRefs = new Map<string, PromptRunTaskRef | undefined>();
  private readonly snapshots = new Map<string, SubmittedPromptRequest>();

  requestRefById(requestRefId: string): PromptRunRequestRef | undefined {
    return this.requestRefs.get(requestRefId);
  }

  taskRefByRequestId(requestRefId: string): PromptRunTaskRef | undefined {
    return this.taskRefs.get(requestRefId);
  }

  remember(input: {
    readonly requestRef: PromptRunRequestRef;
    readonly request: SubmitPromptRequest;
    readonly workspacePath?: string;
  }): void {
    this.requestRefs.set(input.requestRef.id, input.requestRef);
    this.taskRefs.set(input.requestRef.id, input.request.taskRef);
    if (this.snapshots.has(input.requestRef.id)) return;
    this.snapshots.set(input.requestRef.id, {
      ...input.request,
      requestRef: input.requestRef,
      workspacePath: input.workspacePath,
      attachments: input.request.attachments ? [...input.request.attachments] : undefined,
      contextRefs: input.request.contextRefs ? [...input.request.contextRefs] : undefined,
      history: [...input.request.history],
    });
  }

  prepareContinuation(command: ContextEvidenceContinuationCommand): PromptRunContextEvidenceContinuationDecision<
    SubmittedPromptRequest,
    PromptRunRequestRef
  > {
    const snapshot = this.snapshots.get(command.requestRefId);
    const requestRef = this.requestRefById(command.requestRefId);
    const continuation = PromptRunContextEvidenceContinuation.from(command);
    if (!snapshot || !requestRef) {
      return PromptRunContextEvidenceContinuationDecision
        .missingOriginalRequest(continuation.missingOriginalRequestRef(command.requestRefId));
    }
    return PromptRunContextEvidenceContinuationDecision.ready({
      ...snapshot,
      requestRef,
      content: continuation.content(snapshot.content),
      contextRefs: [
        ...(snapshot.contextRefs ?? []),
        ...continuation.evidenceRefs(),
      ],
      history: [...snapshot.history],
      taskRef: snapshot.taskRef ? { ...snapshot.taskRef, status: 'running' } : undefined,
    });
  }
}
