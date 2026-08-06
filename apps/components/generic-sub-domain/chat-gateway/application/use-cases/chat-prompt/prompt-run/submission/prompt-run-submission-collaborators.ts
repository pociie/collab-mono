import type { ContinuablePromptRequests } from '../context/context-evidence-continuation.js';
import type { TraceEventPublisher } from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type { PromptRunSubmissionWorkflowCollaborators } from './prompt-run-submission-workflow.js';
import type { CloseRuntimeRouteSession } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunCancellationSessionRegistry } from '../../../../ports/outbound/run/prompt-run-cancellation-session-registry.js';
import {
  PromptRunFailureCollaboration,
  type PromptRunFailureCollaborationInput,
} from './prompt-run-failure-collaboration.js';
import {
  PromptRunExecutionCollaboration,
  type PromptRunExecutionCollaborationInput,
} from './prompt-run-execution-collaboration.js';
import {
  PromptRunOpeningCollaborationFactory,
  type PromptRunOpeningCollaborationFactoryInput,
} from './prompt-run-opening-collaboration.js';
import {
  PromptRouteCollaboration,
  type PromptRouteCollaborationDependencies,
} from './prompt-route-collaboration.js';
import {
  PromptRouteExecutionCollaboration,
  type PromptRouteExecutionCollaborationInput,
} from './prompt-route-execution-collaboration.js';
import { PromptRunQualityView, type PromptRunQualityViewInput } from './prompt-run-quality-view.js';
import type { PromptRunShadowModeBindingLifetimeOwner } from '../lifetime/prompt-run-shadow-mode-binding-lifetime-owner.js';
import type { PromptRunCommunicationActivation } from '../communication/prompt-run-communication-activation.js';

export {
  PromptRunFailureCollaboration,
  type PromptRunFailureCollaborationInput,
} from './prompt-run-failure-collaboration.js';
export {
  PromptRunExecutionCollaboration,
  type PromptRunExecutionCollaborationInput,
} from './prompt-run-execution-collaboration.js';
export {
  PromptRunOpeningCollaboration,
  PromptRunOpeningCollaborationFactory,
  type PromptRunOpeningCollaborationFactoryInput,
  type PromptRunOpeningCollaborationInput,
} from './prompt-run-opening-collaboration.js';
export { PromptRunPresence, type PromptRunPresenceInput } from './prompt-run-presence.js';
export { PromptRunQualityView, type PromptRunQualityViewInput } from './prompt-run-quality-view.js';
export {
  PromptRouteCollaboration,
  type PromptRouteCollaborationDependencies,
} from './prompt-route-collaboration.js';
export {
  PromptRouteExecutionCollaboration,
  type PromptRouteExecutionCollaborationInput,
} from './prompt-route-execution-collaboration.js';

export interface PromptRunSubmissionCollaborationInput {
  readonly communicationModeEnabled: boolean;
  readonly communicationActivation: PromptRunCommunicationActivation;
  readonly tracePublisher: TraceEventPublisher;
  readonly closeRuntimeRouteSession: CloseRuntimeRouteSession;
  readonly cancellationSessions: PromptRunCancellationSessionRegistry;
  readonly shadowBindingLifetime?: PromptRunShadowModeBindingLifetimeOwner;
  readonly continuationTransfer: PromptRunSubmissionWorkflowCollaborators['continuationTransfer'];
  readonly continuationReadiness: PromptRunSubmissionWorkflowCollaborators['continuationReadiness'];
  readonly opening: PromptRunOpeningCollaborationFactoryInput;
  readonly route: PromptRouteCollaborationDependencies;
  readonly routeExecution: PromptRouteExecutionCollaborationInput;
  readonly runExecution: PromptRunExecutionCollaborationInput;
  readonly failure: PromptRunFailureCollaborationInput;
  readonly quality: PromptRunQualityViewInput;
}

export interface PromptRunSubmissionCollaborationGroups {
  readonly communicationModeEnabled: boolean;
  readonly communicationActivation: PromptRunCommunicationActivation;
  readonly tracePublisher: TraceEventPublisher;
  readonly closeRuntimeRouteSession: CloseRuntimeRouteSession;
  readonly cancellationSessions: PromptRunCancellationSessionRegistry;
  readonly shadowBindingLifetime?: PromptRunShadowModeBindingLifetimeOwner;
  readonly continuationTransfer: PromptRunSubmissionWorkflowCollaborators['continuationTransfer'];
  readonly continuationReadiness: PromptRunSubmissionWorkflowCollaborators['continuationReadiness'];
  readonly opening: PromptRunOpeningCollaborationFactory;
  readonly route: PromptRouteCollaboration;
  readonly routeExecution: PromptRouteExecutionCollaboration;
  readonly runExecution: PromptRunExecutionCollaboration;
  readonly failure: PromptRunFailureCollaboration;
  readonly quality: PromptRunQualityView;
}

export class PromptRunSubmissionCollaborations {
  private constructor(private readonly groups: PromptRunSubmissionCollaborationGroups) {}

  static compose(
    groups: PromptRunSubmissionCollaborationGroups,
  ): PromptRunSubmissionCollaborations {
    return new PromptRunSubmissionCollaborations(groups);
  }

  static from(input: PromptRunSubmissionCollaborationInput): PromptRunSubmissionCollaborations {
    return PromptRunSubmissionCollaborations.compose({
      communicationModeEnabled: input.communicationModeEnabled,
      communicationActivation: input.communicationActivation,
      tracePublisher: input.tracePublisher,
      closeRuntimeRouteSession: input.closeRuntimeRouteSession,
      cancellationSessions: input.cancellationSessions,
      ...(input.shadowBindingLifetime === undefined
        ? {}
        : { shadowBindingLifetime: input.shadowBindingLifetime }),
      continuationTransfer: input.continuationTransfer,
      continuationReadiness: input.continuationReadiness,
      opening: PromptRunOpeningCollaborationFactory.from(input.opening),
      route: PromptRouteCollaboration.from(input.route),
      routeExecution: PromptRouteExecutionCollaboration.from(input.routeExecution),
      runExecution: PromptRunExecutionCollaboration.from(input.runExecution),
      failure: PromptRunFailureCollaboration.from(input.failure),
      quality: PromptRunQualityView.from(input.quality),
    });
  }

  collaborators(
    continuableRequests: ContinuablePromptRequests,
  ): PromptRunSubmissionWorkflowCollaborators {
    return {
      communicationModeEnabled: this.groups.communicationModeEnabled,
      communicationActivation: this.groups.communicationActivation,
      continuableRequests,
      tracePublisher: this.groups.tracePublisher,
      closeRuntimeRouteSession: this.groups.closeRuntimeRouteSession,
      cancellationSessions: this.groups.cancellationSessions,
      ...(this.groups.shadowBindingLifetime === undefined
        ? {}
        : { shadowBindingLifetime: this.groups.shadowBindingLifetime }),
      continuationTransfer: this.groups.continuationTransfer,
      continuationReadiness: this.groups.continuationReadiness,
      openingReadiness: this.groups.opening.ordinaryForRequests(continuableRequests),
      reservedOpeningReadiness: this.groups.opening.reservedForRequests(continuableRequests),
      routeCollaborationReadiness: this.groups.route,
      routeExecutionPreparation: client => this.groups.routeExecution.forClient(client),
      preparedRouteExecution: this.groups.runExecution,
      failureResponse: this.groups.failure,
      qualitySnapshot: () => this.groups.quality.current(),
    };
  }
}
