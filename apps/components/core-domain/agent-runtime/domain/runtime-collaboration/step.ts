import type {
  DynamicWorkflowMaterializationExpectedOutput,
} from '../workflow-declaration/index.js';
import {
  ParticipantRef,
} from './participant.js';

export interface StepSnapshot {
  readonly id: string;
  readonly participantRef: string;
  readonly role: string;
  readonly purpose: string;
  readonly requiredContextKinds: readonly string[];
  readonly expectedOutput: DynamicWorkflowMaterializationExpectedOutput;
}

export class StepRef {
  private constructor(private readonly value: string) {
    if (!value.trim()) {
      throw new Error('Step ref cannot be empty.');
    }
  }

  static of(value: string): StepRef {
    return new StepRef(value);
  }

  equals(other: StepRef): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}

export class Step {
  private constructor(
    private readonly id: StepRef,
    private readonly participant: ParticipantRef,
    private readonly roleValue: string,
    private readonly purposeValue: string,
    private readonly requiredContextKindsValue: readonly string[],
    private readonly expectedOutputValue: DynamicWorkflowMaterializationExpectedOutput,
  ) {}

  static assign(input: StepSnapshot): Step {
    return new Step(
      StepRef.of(input.id),
      ParticipantRef.of(input.participantRef),
      input.role,
      input.purpose,
      [...input.requiredContextKinds],
      input.expectedOutput,
    );
  }

  static rehydrate(snapshot: StepSnapshot): Step {
    return Step.assign(snapshot);
  }

  ref(): StepRef {
    return this.id;
  }

  participantRef(): ParticipantRef {
    return this.participant;
  }

  role(): string {
    return this.roleValue;
  }

  purpose(): string {
    return this.purposeValue;
  }

  requiredContextKinds(): readonly string[] {
    return [...this.requiredContextKindsValue];
  }

  expectedOutput(): DynamicWorkflowMaterializationExpectedOutput {
    return this.expectedOutputValue;
  }

  matches(ref: StepRef): boolean {
    return this.id.equals(ref);
  }

  sameAs(other: Step): boolean {
    return this.id.equals(other.id);
  }

  toSnapshot(): StepSnapshot {
    return {
      id: this.id.toString(),
      participantRef: this.participant.toString(),
      role: this.roleValue,
      purpose: this.purposeValue,
      requiredContextKinds: [...this.requiredContextKindsValue],
      expectedOutput: this.expectedOutputValue,
    };
  }
}

