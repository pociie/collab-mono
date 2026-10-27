import type { RouteInstructionRequestOutput } from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type { PromptExecutionShape } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type {
  SelectedOperatingShape,
  SelectOperatingShape,
  SelectOperatingShapeInput,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';

type ConversationRouteOutput = RouteInstructionRequestOutput;
type ResolvedOperatingShape = Extract<SelectedOperatingShape, { readonly status: 'resolved' }>;

interface PromptRunOperatingShapeInputOverrides {
  readonly sessionControl?: SelectOperatingShapeInput['sessionControl'];
  readonly collaboration?: SelectOperatingShapeInput['collaboration'];
  readonly iteration?: SelectOperatingShapeInput['iteration'];
  readonly boundedTask?: SelectOperatingShapeInput['boundedTask'];
  readonly inspection?: SelectOperatingShapeInput['inspection'];
  readonly directResponse?: SelectOperatingShapeInput['directResponse'];
}

export type PromptRunOperatingShapeReadinessDecision =
  | {
      readonly status: 'ready';
      readonly selection: ResolvedOperatingShape;
    }
  | {
      readonly status: 'require_context';
      readonly selection: SelectedOperatingShape;
      readonly reason: 'operating_shape_unresolved' | 'unsupported_browser_operating_shape';
    };

export type PromptRunOperatingShapeReadinessFailureReason = Extract<
  PromptRunOperatingShapeReadinessDecision,
  { readonly status: 'require_context' }
>['reason'];

export interface PromptRunOperatingShapeReadinessInput {
  readonly executionShape?: PromptExecutionShape;
  readonly routeOutput: ConversationRouteOutput;
}

export class PromptRunOperatingShapeReadiness {
  constructor(private readonly selectOperatingShape: SelectOperatingShape) {}

  assess(input: PromptRunOperatingShapeReadinessInput): PromptRunOperatingShapeReadinessDecision {
    const selection = this.selectOperatingShape.conduct(
      operatingShapeInput(input.executionShape, input.routeOutput),
    );
    if (selection.status !== 'resolved') {
      return Object.freeze({
        status: 'require_context',
        selection,
        reason: 'operating_shape_unresolved',
      });
    }
    if (
      selection.recommendedCandidate === 'loop' ||
      selection.recommendedCandidate === 'orchestration' ||
      selection.recommendedCandidate === 'session_control'
    ) {
      return Object.freeze({
        status: 'require_context',
        selection,
        reason: 'unsupported_browser_operating_shape',
      });
    }
    return Object.freeze({ status: 'ready', selection });
  }
}

function operatingShapeInput(
  executionShape: PromptExecutionShape | undefined,
  routeOutput: ConversationRouteOutput,
): SelectOperatingShapeInput {
  if (executionShape) return explicitShapeInput(executionShape);
  const contract = routeOutput.routeContract;
  const routeEvidenceRef = `decision:${contract.id}`;
  if (
    contract.governanceOutcome?.allowed === false ||
    contract.governanceOutcome?.status === 'blocked'
  ) {
    return shapeInput();
  }
  if (contract.governanceOutcome?.status === 'needs_context') {
    return shapeInput({
      boundedTask: {
        primaryTaskBoundaryRef: `request:${contract.requestRefId}`,
        evidenceRefs: [routeEvidenceRef],
      },
    });
  }
  if (contract.routeKind === 'model_response') {
    return shapeInput({
      directResponse: {
        eligible: true,
        requiresExecutionState: false,
        requiresEffect: false,
        evidenceRefs: [routeEvidenceRef],
      },
    });
  }
  if (contract.routeKind === 'status_query') {
    return shapeInput({
      inspection: {
        evidenceBacked: true,
        mutationIntent: 'none',
        evidenceRefs: [routeEvidenceRef],
      },
    });
  }
  if (
    contract.routeKind === 'workspace_edit_plan' ||
    contract.routeKind === 'agent_configuration'
  ) {
    return shapeInput({
      boundedTask: {
        primaryTaskBoundaryRef: `request:${contract.requestRefId}`,
        outputContractRef: routeEvidenceRef,
        evidenceRefs: [routeEvidenceRef],
      },
    });
  }
  if (contract.routeKind === 'context_request') {
    return shapeInput({
      boundedTask: {
        primaryTaskBoundaryRef: `request:${contract.requestRefId}`,
        evidenceRefs: [routeEvidenceRef],
      },
    });
  }
  return shapeInput({
    sessionControl: {
      requestedActions: [sessionActionFor(contract.routeKind)],
      evidenceRefs: [routeEvidenceRef],
    },
  });
}

function explicitShapeInput(executionShape: PromptExecutionShape): SelectOperatingShapeInput {
  if (executionShape.kind === 'direct_response') {
    return shapeInput({
      directResponse: {
        eligible: true,
        requiresExecutionState: false,
        requiresEffect: false,
        evidenceRefs: ['request:execution-shape'],
      },
    });
  }
  if (executionShape.kind === 'sourced_inspection') {
    return shapeInput({
      inspection: {
        evidenceBacked: true,
        mutationIntent: executionShape.mutationIntent,
        evidenceRefs: ['request:execution-shape'],
      },
    });
  }
  return shapeInput({
    boundedTask: {
      primaryTaskBoundaryRef: executionShape.primaryTaskBoundaryRef,
      outputContractRef: executionShape.outputContractRef,
      evidenceRefs: ['request:execution-shape'],
    },
  });
}

function sessionActionFor(
  routeKind: ConversationRouteOutput['routeContract']['routeKind'],
): 'observe' | 'recover' {
  return routeKind === 'failure_recovery' ? 'recover' : 'observe';
}

function shapeInput(overrides: PromptRunOperatingShapeInputOverrides = {}): SelectOperatingShapeInput {
  return {
    sessionControl: {
      requestedActions: [],
      evidenceRefs: [],
    },
    collaboration: {
      assignmentCount: 0,
      specialistCount: 0,
      independentValidatorCount: 0,
      branchCount: 0,
      leadCount: 0,
      aggregationRequirement: 'not_required',
      evidenceRefs: [],
    },
    iteration: {
      checkpointed: false,
      iterative: false,
      multiPhase: false,
      stopConditionRefs: [],
      evidenceRefs: [],
    },
    boundedTask: {
      evidenceRefs: [],
    },
    inspection: {
      evidenceBacked: false,
      mutationIntent: 'none',
      evidenceRefs: [],
    },
    directResponse: {
      eligible: false,
      requiresExecutionState: false,
      requiresEffect: false,
      evidenceRefs: [],
    },
    ...overrides,
  };
}

export class PromptRunOperatingShapeReadinessError extends Error {
  readonly name = 'PromptRunOperatingShapeReadinessError';

  constructor(readonly reason: PromptRunOperatingShapeReadinessFailureReason) {
    super('Prompt execution requires additional operating-shape context');
  }
}
