import type {
  DynamicWorkflowMaterializationEdge,
} from '../workflow-declaration/index.js';
import {
  StepRef,
} from './step.js';

export type LinkSnapshot = DynamicWorkflowMaterializationEdge;

export class Link {
  private constructor(
    private readonly fromStep: StepRef,
    private readonly toStep: StepRef,
    private readonly handoffStrategyValue: LinkSnapshot['handoffStrategy'],
    private readonly reasonValue: string,
  ) {}

  static connect(input: LinkSnapshot): Link {
    return new Link(
      StepRef.of(input.fromNodeId),
      StepRef.of(input.toNodeId),
      input.handoffStrategy,
      input.reason,
    );
  }

  static rehydrate(snapshot: LinkSnapshot): Link {
    return Link.connect(snapshot);
  }

  fromStepRef(): StepRef {
    return this.fromStep;
  }

  toStepRef(): StepRef {
    return this.toStep;
  }

  toSnapshot(): LinkSnapshot {
    return {
      fromNodeId: this.fromStep.toString(),
      toNodeId: this.toStep.toString(),
      handoffStrategy: this.handoffStrategyValue,
      reason: this.reasonValue,
    };
  }
}

