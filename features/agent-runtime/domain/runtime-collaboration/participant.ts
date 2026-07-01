import type {
  DynamicWorkflowMaterializationNodeSource,
  DynamicWorkflowMaterializationNodeTier,
} from '../workflow-declaration/index.js';

export interface ParticipantSnapshot {
  readonly id: string;
  readonly agentId?: string;
  readonly tier: DynamicWorkflowMaterializationNodeTier;
  readonly source: DynamicWorkflowMaterializationNodeSource;
}

export class ParticipantRef {
  private constructor(private readonly value: string) {
    if (!value.trim()) {
      throw new Error('Participant ref cannot be empty.');
    }
  }

  static of(value: string): ParticipantRef {
    return new ParticipantRef(value);
  }

  equals(other: ParticipantRef): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}

export class Participant {
  private constructor(
    private readonly id: ParticipantRef,
    private readonly agentIdValue: string | undefined,
    private readonly tierValue: DynamicWorkflowMaterializationNodeTier,
    private readonly sourceValue: DynamicWorkflowMaterializationNodeSource,
  ) {}

  static registered(input: {
    readonly id: string;
    readonly agentId: string;
    readonly tier: DynamicWorkflowMaterializationNodeTier;
  }): Participant {
    return new Participant(
      ParticipantRef.of(input.id),
      input.agentId,
      input.tier,
      'registered-agent',
    );
  }

  static dynamic(input: {
    readonly id: string;
  }): Participant {
    return new Participant(
      ParticipantRef.of(input.id),
      undefined,
      'dynamic',
      'ai-generated',
    );
  }

  static rehydrate(snapshot: ParticipantSnapshot): Participant {
    return new Participant(
      ParticipantRef.of(snapshot.id),
      snapshot.agentId,
      snapshot.tier,
      snapshot.source,
    );
  }

  ref(): ParticipantRef {
    return this.id;
  }

  matches(ref: ParticipantRef): boolean {
    return this.id.equals(ref);
  }

  agentId(): string | undefined {
    return this.agentIdValue;
  }

  tier(): DynamicWorkflowMaterializationNodeTier {
    return this.tierValue;
  }

  source(): DynamicWorkflowMaterializationNodeSource {
    return this.sourceValue;
  }

  toSnapshot(): ParticipantSnapshot {
    return {
      id: this.id.toString(),
      agentId: this.agentIdValue,
      tier: this.tierValue,
      source: this.sourceValue,
    };
  }
}

