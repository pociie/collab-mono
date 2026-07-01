import {
  Checkpoint,
  type CheckpointSnapshot,
} from './checkpoint.js';
import {
  CollaborationRef,
} from './collaboration-ref.js';
import {
  CollaborationState,
  type CollaborationStateSnapshot,
} from './collaboration-state.js';
import {
  Link,
  type LinkSnapshot,
} from './link.js';
import {
  Participant,
  type ParticipantRef,
  type ParticipantSnapshot,
} from './participant.js';
import {
  Rejection,
  type RejectionSnapshot,
} from './rejection.js';
import {
  Step,
  StepRef,
  type StepSnapshot,
} from './step.js';
import {
  WorkflowComposition,
} from './workflow-composition.js';

export interface CollaborationSnapshot {
  readonly id: string;
  readonly state: CollaborationStateSnapshot;
  readonly participants: readonly ParticipantSnapshot[];
  readonly steps: readonly StepSnapshot[];
  readonly links: readonly LinkSnapshot[];
  readonly checkpoints: readonly CheckpointSnapshot[];
  readonly rejections: readonly RejectionSnapshot[];
}

export interface CollaborationOpenInput {
  readonly id: string;
}

export interface CollaborationAgentUsageSnapshot {
  readonly agentIds: readonly string[];
}

export interface CollaborationRejectedOptionsSnapshot {
  readonly rejectedOptions: readonly RejectionSnapshot[];
  readonly count: number;
  readonly hasRejectedOptions: boolean;
}

export interface CollaborationWorkflowNodeSnapshot {
  readonly nodeId: string;
  readonly agentId?: string;
  readonly tier: ParticipantSnapshot['tier'];
  readonly role: string;
  readonly purpose: string;
  readonly source: ParticipantSnapshot['source'];
  readonly requiredContextKinds: readonly string[];
  readonly expectedOutput: StepSnapshot['expectedOutput'];
}

export interface CollaborationWorkflowNodesSnapshot {
  readonly nodes: readonly CollaborationWorkflowNodeSnapshot[];
  readonly count: number;
  readonly hasNodes: boolean;
}

export interface CollaborationWorkflowNodeTierPresenceSnapshot {
  readonly dynamicNodeCount: number;
  readonly requiresDynamicAgents: boolean;
}

export class CollaborationWorkflowNodeTierPresence {
  private constructor(private readonly value: CollaborationWorkflowNodeTierPresenceSnapshot) {}

  static from(nodes: readonly CollaborationWorkflowNodeSnapshot[]): CollaborationWorkflowNodeTierPresence {
    const dynamicNodeCount = nodes.filter(node => node.tier === 'dynamic').length;
    return new CollaborationWorkflowNodeTierPresence({
      dynamicNodeCount,
      requiresDynamicAgents: dynamicNodeCount > 0,
    });
  }

  requiresDynamicAgents(): boolean {
    return this.value.requiresDynamicAgents;
  }

  dynamicNodeCount(): number {
    return this.value.dynamicNodeCount;
  }

  snapshot(): CollaborationWorkflowNodeTierPresenceSnapshot {
    return { ...this.value };
  }
}

export interface CollaborationHandoffLinksSnapshot {
  readonly links: readonly LinkSnapshot[];
  readonly count: number;
  readonly hasLinks: boolean;
  readonly handoffStrategies: readonly LinkSnapshot['handoffStrategy'][];
}

export interface CollaborationWorkflowCheckpointsSnapshot {
  readonly checkpoints: readonly CheckpointSnapshot[];
  readonly count: number;
  readonly hasCheckpoints: boolean;
  readonly kinds: readonly CheckpointSnapshot['kind'][];
}

export interface CollaborationWorkflowPlanMaterialSnapshot {
  readonly nodes: readonly CollaborationWorkflowNodeSnapshot[];
  readonly edges: readonly LinkSnapshot[];
  readonly rejectedOptions: readonly RejectionSnapshot[];
  readonly nodeCount: number;
  readonly edgeCount: number;
  readonly rejectedOptionCount: number;
}

export interface CollaborationHandoffPlanning {
  edgesFor(nodes: readonly CollaborationWorkflowNodeSnapshot[]): readonly LinkSnapshot[];
}

export class CollaborationAgentUsage {
  private constructor(private readonly agentIdsValue: readonly string[]) {}

  static from(participants: readonly Participant[]): CollaborationAgentUsage {
    return new CollaborationAgentUsage(CollaborationAgentUsage.agentIdsFrom(participants));
  }

  usedAgentIds(): ReadonlySet<string> {
    return new Set(this.agentIdsValue);
  }

  includes(agentId: string): boolean {
    return this.agentIdsValue.includes(agentId);
  }

  snapshot(): CollaborationAgentUsageSnapshot {
    return {
      agentIds: [...this.agentIdsValue],
    };
  }

  private static agentIdsFrom(participants: readonly Participant[]): readonly string[] {
    return participants
      .map(participant => participant.agentId())
      .filter((agentId): agentId is string => agentId !== undefined);
  }
}

export class CollaborationHandoffLinks {
  private constructor(private readonly linksValue: readonly Link[]) {}

  static from(links: readonly Link[]): CollaborationHandoffLinks {
    return new CollaborationHandoffLinks(links.map(cloneLink));
  }

  toHandoffLinks(): readonly LinkSnapshot[] {
    return this.linksValue.map(link => link.toSnapshot());
  }

  handoffStrategies(): readonly LinkSnapshot['handoffStrategy'][] {
    return this.linksValue.map(link => link.toSnapshot().handoffStrategy);
  }

  count(): number {
    return this.linksValue.length;
  }

  hasLinks(): boolean {
    return this.linksValue.length > 0;
  }

  snapshot(): CollaborationHandoffLinksSnapshot {
    return {
      links: this.toHandoffLinks(),
      count: this.count(),
      hasLinks: this.hasLinks(),
      handoffStrategies: this.handoffStrategies(),
    };
  }
}

export class CollaborationWorkflowCheckpoints {
  private constructor(private readonly checkpointsValue: readonly Checkpoint[]) {}

  static from(checkpoints: readonly Checkpoint[]): CollaborationWorkflowCheckpoints {
    return new CollaborationWorkflowCheckpoints(checkpoints.map(cloneCheckpoint));
  }

  toCheckpoints(): readonly CheckpointSnapshot[] {
    return this.checkpointsValue.map(checkpoint => checkpoint.toSnapshot());
  }

  kinds(): readonly CheckpointSnapshot['kind'][] {
    return this.checkpointsValue.map(checkpoint => checkpoint.toSnapshot().kind);
  }

  count(): number {
    return this.checkpointsValue.length;
  }

  hasCheckpoints(): boolean {
    return this.checkpointsValue.length > 0;
  }

  snapshot(): CollaborationWorkflowCheckpointsSnapshot {
    return {
      checkpoints: this.toCheckpoints(),
      count: this.count(),
      hasCheckpoints: this.hasCheckpoints(),
      kinds: this.kinds(),
    };
  }
}

export class CollaborationRejectedOptions {
  private constructor(private readonly rejections: readonly Rejection[]) {}

  static from(rejections: readonly Rejection[]): CollaborationRejectedOptions {
    return new CollaborationRejectedOptions(rejections.map(cloneRejection));
  }

  toRejectedOptions(): readonly RejectionSnapshot[] {
    return this.rejections.map(rejection => rejection.toSnapshot());
  }

  count(): number {
    return this.rejections.length;
  }

  hasRejectedOptions(): boolean {
    return this.rejections.length > 0;
  }

  snapshot(): CollaborationRejectedOptionsSnapshot {
    return {
      rejectedOptions: this.toRejectedOptions(),
      count: this.count(),
      hasRejectedOptions: this.hasRejectedOptions(),
    };
  }
}

export class CollaborationWorkflowNodes {
  private constructor(private readonly nodesValue: readonly CollaborationWorkflowNodeSnapshot[]) {}

  static from(input: {
    readonly steps: readonly Step[];
    readonly participants: readonly Participant[];
  }): CollaborationWorkflowNodes {
    return new CollaborationWorkflowNodes(
      input.steps.map(step => CollaborationWorkflowNodes.nodeForStep(step, input.participants)),
    );
  }

  nodes(): readonly CollaborationWorkflowNodeSnapshot[] {
    return this.nodesValue.map(node => ({
      ...node,
      requiredContextKinds: [...node.requiredContextKinds],
    }));
  }

  count(): number {
    return this.nodesValue.length;
  }

  hasNodes(): boolean {
    return this.nodesValue.length > 0;
  }

  requiresDynamicAgents(): boolean {
    return this.tierPresence().requiresDynamicAgents();
  }

  tierPresence(): CollaborationWorkflowNodeTierPresence {
    return CollaborationWorkflowNodeTierPresence.from(this.nodesValue);
  }

  snapshot(): CollaborationWorkflowNodesSnapshot {
    return {
      nodes: this.nodes(),
      count: this.count(),
      hasNodes: this.hasNodes(),
    };
  }

  private static nodeForStep(
    step: Step,
    participants: readonly Participant[],
  ): CollaborationWorkflowNodeSnapshot {
    const participant = CollaborationWorkflowNodes.participantForStep(step, participants);

    return {
      nodeId: step.ref().toString(),
      agentId: participant.agentId(),
      tier: participant.tier(),
      role: step.role(),
      purpose: step.purpose(),
      source: participant.source(),
      requiredContextKinds: step.requiredContextKinds(),
      expectedOutput: step.expectedOutput(),
    };
  }

  private static participantForStep(
    step: Step,
    participants: readonly Participant[],
  ): Participant {
    const participant = participants.find(item => item.matches(step.participantRef()));

    if (!participant) {
      throw new Error(`Collaboration step references unknown participant: ${step.participantRef().toString()}`);
    }

    return participant;
  }

}

export class CollaborationWorkflowPlanMaterial {
  private constructor(
    private readonly nodesValue: CollaborationWorkflowNodes,
    private readonly handoffsValue: CollaborationHandoffLinks,
    private readonly rejectionsValue: CollaborationRejectedOptions,
  ) {}

  static from(input: {
    readonly workflowNodes: CollaborationWorkflowNodes;
    readonly handoffLinks: CollaborationHandoffLinks;
    readonly rejectedOptions: CollaborationRejectedOptions;
  }): CollaborationWorkflowPlanMaterial {
    return new CollaborationWorkflowPlanMaterial(
      input.workflowNodes,
      input.handoffLinks,
      input.rejectedOptions,
    );
  }

  workflowNodes(): CollaborationWorkflowNodes {
    return this.nodesValue;
  }

  handoffLinks(): CollaborationHandoffLinks {
    return this.handoffsValue;
  }

  rejectedOptions(): CollaborationRejectedOptions {
    return this.rejectionsValue;
  }

  nodes(): readonly CollaborationWorkflowNodeSnapshot[] {
    return this.nodesValue.nodes();
  }

  edges(): readonly LinkSnapshot[] {
    return this.handoffsValue.toHandoffLinks();
  }

  rejectedOptionItems(): readonly RejectionSnapshot[] {
    return this.rejectionsValue.toRejectedOptions();
  }

  snapshot(): CollaborationWorkflowPlanMaterialSnapshot {
    return {
      nodes: this.nodes(),
      edges: this.edges(),
      rejectedOptions: this.rejectedOptionItems(),
      nodeCount: this.nodesValue.count(),
      edgeCount: this.handoffsValue.count(),
      rejectedOptionCount: this.rejectionsValue.count(),
    };
  }
}

export class Collaboration {
  private constructor(
    private readonly id: CollaborationRef,
    private state: CollaborationState,
    private readonly participants: Participant[],
    private readonly steps: Step[],
    private readonly links: Link[],
    private readonly checkpoints: Checkpoint[],
    private readonly rejections: Rejection[],
  ) {}

  static open(input: CollaborationOpenInput): Collaboration {
    return new Collaboration(
      CollaborationRef.of(input.id),
      CollaborationState.planning(),
      [],
      [],
      [],
      [],
      [],
    );
  }

  static rehydrate(snapshot: CollaborationSnapshot): Collaboration {
    return new Collaboration(
      CollaborationRef.of(snapshot.id),
      CollaborationState.fromSnapshot(snapshot.state),
      snapshot.participants.map(Participant.rehydrate),
      snapshot.steps.map(Step.rehydrate),
      snapshot.links.map(Link.rehydrate),
      snapshot.checkpoints.map(Checkpoint.rehydrate),
      snapshot.rejections.map(Rejection.rehydrate),
    );
  }

  assignPrimary(participant: Participant, step: Step): void {
    this.ensureRegisteredParticipant(participant);
    this.assignParticipantStep(participant, step);
  }

  assignRegistered(participant: Participant, step: Step): void {
    this.ensureRegisteredParticipant(participant);
    this.assignParticipantStep(participant, step);
  }

  assignDynamic(step: Step): void {
    const participant = Participant.dynamic({
      id: step.participantRef().toString(),
    });
    this.assignParticipantStep(participant, step);
  }

  rejectOption(rejection: Rejection): void {
    this.rejections.push(cloneRejection(rejection));
  }

  connect(link: Link): void {
    this.ensureLinkTargetsKnownSteps(link);
    this.links.push(cloneLink(link));
  }

  connectPlannedHandoffs(links: readonly LinkSnapshot[]): void {
    for (const link of links) {
      this.connect(Link.connect(link));
    }
  }

  planHandoffsWith(planning: CollaborationHandoffPlanning): void {
    this.connectPlannedHandoffs(planning.edgesFor(this.workflowNodes().nodes()));
  }

  addCheckpoint(checkpoint: Checkpoint): void {
    this.ensureCheckpointTargetsKnownStep(checkpoint);
    this.checkpoints.push(cloneCheckpoint(checkpoint));
  }

  markReady(): void {
    this.ensureHasAssignedStep();
    this.state = this.state.markReady();
  }

  workflowComposition(): WorkflowComposition {
    return WorkflowComposition.from({
      stepRefs: this.steps.map(step => step.ref()),
      links: this.links,
      primaryStepRef: StepRef.of('node-primary'),
    });
  }

  requiresMultipleAgents(): boolean {
    return this.workflowComposition().requiresMultipleAgents();
  }

  canPrepareWorkflow(): boolean {
    return this.workflowComposition().canPrepareWorkflow();
  }

  stepCount(): number {
    return this.workflowComposition().stepCount();
  }

  hasPrimaryStep(): boolean {
    return this.workflowComposition().hasPrimaryStep();
  }

  agentUsage(): CollaborationAgentUsage {
    return CollaborationAgentUsage.from(this.participants);
  }

  rejectedOptions(): CollaborationRejectedOptions {
    return CollaborationRejectedOptions.from(this.rejections);
  }

  workflowNodes(): CollaborationWorkflowNodes {
    return CollaborationWorkflowNodes.from({
      steps: this.steps,
      participants: this.participants,
    });
  }

  handoffLinks(): CollaborationHandoffLinks {
    return CollaborationHandoffLinks.from(this.links);
  }

  workflowCheckpoints(): CollaborationWorkflowCheckpoints {
    return CollaborationWorkflowCheckpoints.from(this.checkpoints);
  }

  workflowPlanMaterial(): CollaborationWorkflowPlanMaterial {
    return CollaborationWorkflowPlanMaterial.from({
      workflowNodes: this.workflowNodes(),
      handoffLinks: this.handoffLinks(),
      rejectedOptions: this.rejectedOptions(),
    });
  }

  linksSnapshot(): readonly LinkSnapshot[] {
    return this.handoffLinks().toHandoffLinks();
  }

  checkpointsSnapshot(): readonly CheckpointSnapshot[] {
    return this.workflowCheckpoints().toCheckpoints();
  }

  usedAgentIds(): ReadonlySet<string> {
    return this.agentUsage().usedAgentIds();
  }

  ref(): CollaborationRef {
    return this.id;
  }

  snapshot(): CollaborationSnapshot {
    return {
      id: this.id.toString(),
      state: this.state.toSnapshot(),
      participants: this.participants.map(participant => participant.toSnapshot()),
      steps: this.steps.map(step => step.toSnapshot()),
      links: this.linksSnapshot(),
      checkpoints: this.checkpointsSnapshot(),
      rejections: this.rejections.map(rejection => rejection.toSnapshot()),
    };
  }

  private assignParticipantStep(participant: Participant, step: Step): void {
    this.ensureStepParticipantMatches(step, participant);
    this.acceptParticipant(participant);
    this.acceptStep(step);
  }

  private acceptParticipant(participant: Participant): void {
    if (this.hasParticipant(participant.ref())) {
      return;
    }
    this.ensureParticipantAgentIsNew(participant);
    this.participants.push(cloneParticipant(participant));
  }

  private acceptStep(step: Step): void {
    this.ensureStepParticipantExists(step);
    this.ensureStepIsNotDuplicated(step);
    this.steps.push(cloneStep(step));
  }

  private ensureRegisteredParticipant(participant: Participant): void {
    if (participant.source() !== 'registered-agent') {
      throw new Error('Registered collaboration step requires a registered participant.');
    }
  }

  private ensureParticipantAgentIsNew(participant: Participant): void {
    const agentId = participant.agentId();
    if (agentId === undefined) {
      return;
    }
    if (this.hasAgentParticipant(agentId)) {
      throw new Error('Collaboration already contains this agent participant.');
    }
  }

  private ensureStepParticipantMatches(step: Step, participant: Participant): void {
    if (!participant.matches(step.participantRef())) {
      throw new Error('Step references a different participant.');
    }
  }

  private ensureStepParticipantExists(step: Step): void {
    if (!this.hasParticipant(step.participantRef())) {
      throw new Error('Step references unknown participant.');
    }
  }

  private ensureStepIsNotDuplicated(step: Step): void {
    if (this.alreadyHasStep(step)) {
      throw new Error('Collaboration step already exists.');
    }
  }

  private ensureLinkTargetsKnownSteps(link: Link): void {
    if (!this.hasStep(link.fromStepRef()) || !this.hasStep(link.toStepRef())) {
      throw new Error('Collaboration link references unknown step.');
    }
  }

  private ensureCheckpointTargetsKnownStep(checkpoint: Checkpoint): void {
    if (!this.hasStep(checkpoint.stepRef())) {
      throw new Error('Collaboration checkpoint references unknown step.');
    }
  }

  private ensureHasAssignedStep(): void {
    if (!this.hasAssignedSteps()) {
      throw new Error('Collaboration cannot become ready without assigned steps.');
    }
  }

  private hasAssignedSteps(): boolean {
    return this.steps.length > 0;
  }

  private hasParticipant(ref: ParticipantRef): boolean {
    return this.participants.some(participant => participant.matches(ref));
  }

  private hasAgentParticipant(agentId: string): boolean {
    return this.participants.some(participant => participant.agentId() === agentId);
  }

  private hasStep(ref: StepRef): boolean {
    return this.steps.some(step => step.matches(ref));
  }

  private alreadyHasStep(step: Step): boolean {
    return this.steps.some(existing => existing.sameAs(step));
  }

}

function cloneParticipant(participant: Participant): Participant {
  return Participant.rehydrate(participant.toSnapshot());
}

function cloneStep(step: Step): Step {
  return Step.rehydrate(step.toSnapshot());
}

function cloneLink(link: Link): Link {
  return Link.rehydrate(link.toSnapshot());
}

function cloneCheckpoint(checkpoint: Checkpoint): Checkpoint {
  return Checkpoint.rehydrate(checkpoint.toSnapshot());
}

function cloneRejection(rejection: Rejection): Rejection {
  return Rejection.rehydrate(rejection.toSnapshot());
}
