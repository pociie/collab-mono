import type {
  Link,
} from './link.js';
import {
  StepRef,
} from './step.js';

export type WorkflowCompositionKind = 'empty' | 'single_agent' | 'multi_agent';

export interface WorkflowCompositionSnapshot {
  readonly kind: WorkflowCompositionKind;
  readonly stepCount: number;
  readonly hasPrimaryStep: boolean;
  readonly canPrepareWorkflow: boolean;
  readonly blockingReasons: readonly string[];
}

export interface WorkflowCompositionInput {
  readonly stepRefs: readonly StepRef[];
  readonly links: readonly Link[];
  readonly primaryStepRef: StepRef;
}

export interface WorkflowStepReferencesSnapshot {
  readonly stepCount: number;
  readonly hasPrimaryStep: boolean;
  readonly linksTargetKnownSteps: boolean;
}

export class WorkflowStepReferences {
  private constructor(
    private readonly stepRefs: readonly StepRef[],
    private readonly primaryStepRef: StepRef,
  ) {}

  static from(input: {
    readonly stepRefs: readonly StepRef[];
    readonly primaryStepRef: StepRef;
  }): WorkflowStepReferences {
    return new WorkflowStepReferences(
      input.stepRefs.map(ref => StepRef.of(ref.toString())),
      StepRef.of(input.primaryStepRef.toString()),
    );
  }

  stepCount(): number {
    return this.stepRefs.length;
  }

  hasPrimaryStep(): boolean {
    return this.hasStep(this.primaryStepRef);
  }

  linksTargetKnownSteps(links: readonly Link[]): boolean {
    return links.every(link => this.linkTargetsKnownSteps(link));
  }

  snapshot(links: readonly Link[] = []): WorkflowStepReferencesSnapshot {
    return {
      stepCount: this.stepCount(),
      hasPrimaryStep: this.hasPrimaryStep(),
      linksTargetKnownSteps: this.linksTargetKnownSteps(links),
    };
  }

  private linkTargetsKnownSteps(link: Link): boolean {
    return this.hasStep(link.fromStepRef()) && this.hasStep(link.toStepRef());
  }

  private hasStep(ref: StepRef): boolean {
    return this.stepRefs.some(stepRef => stepRef.equals(ref));
  }
}

export class WorkflowComposition {
  private constructor(private readonly value: WorkflowCompositionSnapshot) {}

  static from(input: WorkflowCompositionInput): WorkflowComposition {
    const stepReferences = WorkflowStepReferences.from(input);
    const stepCount = stepReferences.stepCount();
    const linksTargetKnownSteps = stepReferences.linksTargetKnownSteps(input.links);
    const blockingReasons = [
      ...(stepCount === 0 ? ['workflow에 할당된 step이 없습니다.'] : []),
      ...(!linksTargetKnownSteps ? ['workflow link가 알 수 없는 step을 참조합니다.'] : []),
    ];

    return new WorkflowComposition({
      kind: WorkflowComposition.kindOf(stepCount),
      stepCount,
      hasPrimaryStep: stepReferences.hasPrimaryStep(),
      canPrepareWorkflow: blockingReasons.length === 0,
      blockingReasons,
    });
  }

  requiresMultipleAgents(): boolean {
    return this.value.kind === 'multi_agent';
  }

  canPrepareWorkflow(): boolean {
    return this.value.canPrepareWorkflow;
  }

  hasPrimaryStep(): boolean {
    return this.value.hasPrimaryStep;
  }

  stepCount(): number {
    return this.value.stepCount;
  }

  blockingReasons(): readonly string[] {
    return [...this.value.blockingReasons];
  }

  snapshot(): WorkflowCompositionSnapshot {
    return {
      kind: this.value.kind,
      stepCount: this.value.stepCount,
      hasPrimaryStep: this.value.hasPrimaryStep,
      canPrepareWorkflow: this.value.canPrepareWorkflow,
      blockingReasons: [...this.value.blockingReasons],
    };
  }

  private static kindOf(stepCount: number): WorkflowCompositionKind {
    if (stepCount === 0) return 'empty';
    if (stepCount === 1) return 'single_agent';
    return 'multi_agent';
  }
}
