import {
  Decision,
  type DecisionEffectSnapshot,
  type DecisionSnapshot,
} from './decision.js';
import {
  GateRef,
  type GateRefSnapshot,
} from './gate-ref.js';
import {
  GateProgress,
  type GateProgressSnapshot,
} from './gate-progress.js';
import {
  Requirement,
  type RequirementRef,
  type RequirementRefSnapshot,
  type RequirementSnapshot,
} from './requirement.js';
import {
  Revision,
  type RevisionRefSnapshot,
  type RevisionSnapshot,
} from './revision.js';
import {
  Signal,
  type SignalSnapshot,
} from './signal.js';

export interface GateCreateInput {
  readonly id: string;
  readonly signals?: readonly Signal[];
  readonly requirements?: readonly Requirement[];
  readonly revisions?: readonly Revision[];
  readonly decision?: Decision;
}

export interface GateSnapshot {
  readonly id: GateRefSnapshot;
  readonly signals: readonly SignalSnapshot[];
  readonly requirements: readonly RequirementSnapshot[];
  readonly revisions: readonly RevisionSnapshot[];
  readonly decision: DecisionSnapshot;
  readonly progress?: GateProgressSnapshot;
}

export interface GateSignalsSnapshot {
  readonly signals: readonly SignalSnapshot[];
  readonly signalCount: number;
  readonly signalKinds: readonly SignalSnapshot['kind'][];
  readonly hasBlockingSignal: boolean;
}

export class GateSignals {
  private constructor(private readonly signalCollection: GateSignalCollection) {}

  static from(signals: readonly Signal[]): GateSignals {
    return new GateSignals(GateSignalCollection.from(signals));
  }

  hasSignals(): boolean {
    return this.signalCollection.hasSignals();
  }

  hasBlockingSignal(): boolean {
    return this.signalCollection.hasBlockingSignal();
  }

  signalCount(): number {
    return this.signalCollection.signalCount();
  }

  signalKinds(): readonly SignalSnapshot['kind'][] {
    return this.signalCollection.signalKinds();
  }

  signals(): readonly SignalSnapshot[] {
    return this.signalCollection.signals();
  }

  snapshot(): GateSignalsSnapshot {
    return {
      signals: this.signals(),
      signalCount: this.signalCount(),
      signalKinds: this.signalKinds(),
      hasBlockingSignal: this.hasBlockingSignal(),
    };
  }
}

class GateSignalCollection {
  private constructor(private readonly signalsValue: readonly Signal[]) {}

  static from(signals: readonly Signal[]): GateSignalCollection {
    return new GateSignalCollection(signals.map(cloneSignal));
  }

  hasSignals(): boolean {
    return this.signalCount() > 0;
  }

  hasBlockingSignal(): boolean {
    return this.signalKinds().includes('guardrail');
  }

  signalCount(): number {
    return this.signalsValue.length;
  }

  signalKinds(): readonly SignalSnapshot['kind'][] {
    return this.signalsValue.map(signal => signal.snapshot().kind);
  }

  signals(): readonly SignalSnapshot[] {
    return this.signalsValue.map(signal => signal.snapshot());
  }
}

export interface GateRequirementsSnapshot {
  readonly requirements: readonly RequirementSnapshot[];
  readonly requirementCount: number;
  readonly openBlockingCount: number;
  readonly openBlockingRequirementRefs: readonly RequirementRefSnapshot[];
}

export class GateRequirements {
  private constructor(private readonly requirementCollection: GateRequirementCollection) {}

  static from(requirements: readonly Requirement[]): GateRequirements {
    return new GateRequirements(GateRequirementCollection.from(requirements));
  }

  hasOpenBlockingRequirement(): boolean {
    return this.requirementCollection.hasOpenBlockingRequirement();
  }

  requirementCount(): number {
    return this.requirementCollection.requirementCount();
  }

  openBlockingCount(): number {
    return this.requirementCollection.openBlockingCount();
  }

  openBlockingRequirementRefs(): readonly RequirementRefSnapshot[] {
    return this.requirementCollection.openBlockingRequirementRefs();
  }

  requirements(): readonly RequirementSnapshot[] {
    return this.requirementCollection.requirements();
  }

  snapshot(): GateRequirementsSnapshot {
    return {
      requirements: this.requirements(),
      requirementCount: this.requirementCount(),
      openBlockingCount: this.openBlockingCount(),
      openBlockingRequirementRefs: this.openBlockingRequirementRefs(),
    };
  }

}

class GateRequirementCollection {
  private constructor(private readonly requirementsValue: readonly Requirement[]) {}

  static from(requirements: readonly Requirement[]): GateRequirementCollection {
    return new GateRequirementCollection(requirements.map(cloneRequirement));
  }

  hasOpenBlockingRequirement(): boolean {
    return this.openBlockingCount() > 0;
  }

  requirementCount(): number {
    return this.requirementsValue.length;
  }

  openBlockingCount(): number {
    return this.openBlockingRequirements().length;
  }

  openBlockingRequirementRefs(): readonly RequirementRefSnapshot[] {
    return this.openBlockingRequirements().map(requirement => requirement.ref().snapshot());
  }

  requirements(): readonly RequirementSnapshot[] {
    return this.requirementsValue.map(requirement => requirement.snapshot());
  }

  private openBlockingRequirements(): readonly Requirement[] {
    return this.requirementsValue.filter(requirement => requirement.fulfillment().isOpenBlocking());
  }
}

export interface GateRevisionsSnapshot {
  readonly revisions: readonly RevisionSnapshot[];
  readonly revisionCount: number;
  readonly evidenceRefCount: number;
  readonly evidenceBackedRevisionRefs: readonly RevisionRefSnapshot[];
}

export interface GatePostureSnapshot {
  readonly decision: DecisionSnapshot;
  readonly effect: DecisionEffectSnapshot;
  readonly progress: GateProgressSnapshot;
  readonly signalCount: number;
  readonly openBlockingRequirementCount: number;
  readonly revisionRequestCount: number;
}

export interface GateClearanceReviewSnapshot {
  readonly gateRef: GateRefSnapshot;
  readonly canProceed: boolean;
  readonly interruptionReason?: string;
  readonly progress: GateProgressSnapshot;
}

export class GateRevisions {
  private constructor(private readonly revisionCollection: GateRevisionCollection) {}

  static from(revisions: readonly Revision[]): GateRevisions {
    return new GateRevisions(GateRevisionCollection.from(revisions));
  }

  hasRevisionRequests(): boolean {
    return this.revisionCollection.hasRevisionRequests();
  }

  revisionCount(): number {
    return this.revisionCollection.revisionCount();
  }

  evidenceRefCount(): number {
    return this.revisionCollection.evidenceRefCount();
  }

  evidenceBackedRevisionRefs(): readonly RevisionRefSnapshot[] {
    return this.revisionCollection.evidenceBackedRevisionRefs();
  }

  revisions(): readonly RevisionSnapshot[] {
    return this.revisionCollection.revisions();
  }

  snapshot(): GateRevisionsSnapshot {
    return {
      revisions: this.revisions(),
      revisionCount: this.revisionCount(),
      evidenceRefCount: this.evidenceRefCount(),
      evidenceBackedRevisionRefs: this.evidenceBackedRevisionRefs(),
    };
  }
}

class GateRevisionCollection {
  private constructor(private readonly revisionsValue: readonly Revision[]) {}

  static from(revisions: readonly Revision[]): GateRevisionCollection {
    return new GateRevisionCollection(revisions.map(cloneRevision));
  }

  hasRevisionRequests(): boolean {
    return this.revisionCount() > 0;
  }

  revisionCount(): number {
    return this.revisionsValue.length;
  }

  evidenceRefCount(): number {
    return this.evidenceBackedRevisions().length;
  }

  evidenceBackedRevisionRefs(): readonly RevisionRefSnapshot[] {
    return this.evidenceBackedRevisions().map(revision => revision.ref().snapshot());
  }

  revisions(): readonly RevisionSnapshot[] {
    return this.revisionsValue.map(revision => revision.snapshot());
  }

  private evidenceBackedRevisions(): readonly Revision[] {
    return this.revisionsValue.filter(revision => revision.evidence().hasEvidenceRef());
  }
}

export class GatePosture {
  private constructor(private readonly value: GatePostureSnapshot) {}

  static from(input: {
    readonly decision: Decision;
    readonly progress: GateProgress;
    readonly signals: GateSignals;
    readonly requirements: GateRequirements;
    readonly revisions: GateRevisions;
  }): GatePosture {
    return new GatePosture({
      decision: input.decision.snapshot(),
      effect: input.decision.effect().snapshot(),
      progress: input.progress.snapshot(),
      signalCount: input.signals.signalCount(),
      openBlockingRequirementCount: input.requirements.openBlockingCount(),
      revisionRequestCount: input.revisions.revisionCount(),
    });
  }

  canProceed(): boolean {
    return this.value.progress.canProceed;
  }

  blocks(): boolean {
    return this.value.effect.blocks;
  }

  requiresApproval(): boolean {
    return this.value.effect.requiresApproval;
  }

  requiresReview(): boolean {
    return this.value.effect.requiresReview;
  }

  requiresNegotiation(): boolean {
    return this.value.effect.requiresNegotiation;
  }

  requiresRevision(): boolean {
    return this.value.effect.requiresRevision;
  }

  hasOpenBlockingRequirement(): boolean {
    return this.value.openBlockingRequirementCount > 0;
  }

  hasRevisionRequests(): boolean {
    return this.value.revisionRequestCount > 0;
  }

  primaryReason(): string | undefined {
    return this.primaryProgressReason();
  }

  snapshot(): GatePostureSnapshot {
    return {
      decision: cloneDecisionSnapshot(this.value.decision),
      effect: { ...this.value.effect },
      progress: cloneProgressSnapshot(this.value.progress),
      signalCount: this.value.signalCount,
      openBlockingRequirementCount: this.value.openBlockingRequirementCount,
      revisionRequestCount: this.value.revisionRequestCount,
    };
  }

  private primaryProgressReason(): string | undefined {
    return this.value.progress.reasons[0];
  }
}

export class GateClearanceReview {
  private constructor(private readonly value: GateClearanceReviewSnapshot) {}

  static from(input: {
    readonly gateRef: GateRef;
    readonly progress: GateProgress;
  }): GateClearanceReview {
    const progress = input.progress.snapshot();
    return new GateClearanceReview({
      gateRef: input.gateRef.snapshot(),
      canProceed: progress.canProceed,
      interruptionReason: input.progress.primaryReason(),
      progress,
    });
  }

  gateRef(): string {
    return this.value.gateRef.id;
  }

  canProceed(): boolean {
    return this.value.canProceed;
  }

  interruptionReason(): string | undefined {
    return this.value.interruptionReason;
  }

  progress(): GateProgressSnapshot {
    return cloneProgressSnapshot(this.value.progress);
  }

  snapshot(): GateClearanceReviewSnapshot {
    return {
      gateRef: { ...this.value.gateRef },
      canProceed: this.value.canProceed,
      interruptionReason: this.value.interruptionReason,
      progress: cloneProgressSnapshot(this.value.progress),
    };
  }
}

export class Gate {
  private readonly signals: Signal[];
  private readonly requirements: Requirement[];
  private readonly revisions: Revision[];

  private constructor(
    private readonly id: GateRef,
    signals: readonly Signal[],
    requirements: readonly Requirement[],
    revisions: readonly Revision[],
    private decisionValue: Decision,
  ) {
    this.signals = signals.map(cloneSignal);
    this.requirements = requirements.map(cloneRequirement);
    this.revisions = revisions.map(cloneRevision);
    this.decisionValue = cloneDecision(decisionValue);
  }

  static create(input: GateCreateInput): Gate {
    return new Gate(
      GateRef.of(input.id),
      input.signals ?? [],
      input.requirements ?? [],
      input.revisions ?? [],
      input.decision ?? Decision.pending(),
    );
  }

  static rehydrate(snapshot: GateSnapshot): Gate {
    return new Gate(
      GateRef.fromSnapshot(snapshot.id),
      snapshot.signals.map(Signal.of),
      snapshot.requirements.map(Requirement.fromSnapshot),
      snapshot.revisions.map(Revision.fromSnapshot),
      Decision.fromSnapshot(snapshot.decision),
    );
  }

  ref(): GateRef {
    return this.id;
  }

  record(signal: Signal): void {
    this.signals.push(cloneSignal(signal));
  }

  require(requirement: Requirement): void {
    this.ensureRequirementIsNew(requirement.ref());
    const acceptedRequirement = cloneRequirement(requirement);
    this.requirements.push(acceptedRequirement);
    this.decisionValue = this.decisionFor(acceptedRequirement);
  }

  requestRevision(revision: Revision): void {
    this.ensureRevisionHasEvidence(revision);
    const acceptedRevision = cloneRevision(revision);
    this.revisions.push(acceptedRevision);
    this.decisionValue = Decision.needsRevision(acceptedRevision.ref());
  }

  satisfy(requirementRef: RequirementRef): void {
    const requirement = this.findRequirement(requirementRef);
    requirement.satisfy();

    if (this.hasOpenBlockingRequirement()) {
      return;
    }

    this.decisionValue = Decision.proceed();
  }

  pass(decision: Decision = Decision.proceed()): void {
    this.ensureNoBlockingRequirement();

    if (!decision.effect().canProceed()) {
      throw new Error('Gate pass requires a proceeding decision.');
    }

    this.decisionValue = cloneDecision(decision);
  }

  block(decision: Decision): void {
    this.ensureBlockingDecisionHasEvidence(decision);
    this.decisionValue = cloneDecision(decision);
  }

  decision(): Decision {
    return Decision.fromSnapshot(this.decisionValue.snapshot());
  }

  canProceed(): boolean {
    return this.posture().canProceed();
  }

  progress(): GateProgress {
    return GateProgress.assess({
      decision: this.decisionValue,
      requirements: this.requirements,
    });
  }

  recordedSignals(): GateSignals {
    return GateSignals.from(this.signals);
  }

  signalsSnapshot(): readonly SignalSnapshot[] {
    return this.recordedSignals().signals();
  }

  requirementReview(): GateRequirements {
    return GateRequirements.from(this.requirements);
  }

  requirementsSnapshot(): readonly RequirementSnapshot[] {
    return this.requirementReview().requirements();
  }

  revisionRequests(): GateRevisions {
    return GateRevisions.from(this.revisions);
  }

  revisionsSnapshot(): readonly RevisionSnapshot[] {
    return this.revisionRequests().revisions();
  }

  posture(): GatePosture {
    return GatePosture.from({
      decision: this.decisionValue,
      progress: this.progress(),
      signals: this.recordedSignals(),
      requirements: this.requirementReview(),
      revisions: this.revisionRequests(),
    });
  }

  clearanceReview(): GateClearanceReview {
    return GateClearanceReview.from({
      gateRef: this.id,
      progress: this.progress(),
    });
  }

  snapshot(): GateSnapshot {
    const posture = this.posture();
    return {
      id: this.id.snapshot(),
      signals: this.signalsSnapshot(),
      requirements: this.requirementsSnapshot(),
      revisions: this.revisionsSnapshot(),
      decision: posture.snapshot().decision,
      progress: posture.snapshot().progress,
    };
  }

  private ensureRequirementIsNew(requirementRef: RequirementRef): void {
    if (this.hasRequirement(requirementRef)) {
      throw new Error('Gate already contains this requirement.');
    }
  }

  private ensureRevisionHasEvidence(revision: Revision): void {
    if (!revision.evidence().hasEvidenceRef()) {
      throw new Error('Gate revision must identify the evidence that needs repair.');
    }
  }

  private ensureNoBlockingRequirement(): void {
    if (this.hasOpenBlockingRequirement()) {
      throw new Error('Gate cannot pass while blocking requirements are open.');
    }
  }

  private ensureBlockingDecisionHasEvidence(decision: Decision): void {
    if (decision.effect().blocks() && this.signals.length === 0 && this.requirements.length === 0) {
      throw new Error('Blocking gate decision must include signal or requirement evidence.');
    }
  }

  private hasRequirement(requirementRef: RequirementRef): boolean {
    return this.requirements.some(requirement => requirement.ref().equals(requirementRef));
  }

  private hasOpenBlockingRequirement(): boolean {
    return this.requirementReview().hasOpenBlockingRequirement();
  }

  private findRequirement(requirementRef: RequirementRef): Requirement {
    const requirement = this.requirements.find(candidate => candidate.ref().equals(requirementRef));

    if (!requirement) {
      throw new Error('Gate requirement does not exist.');
    }

    return requirement;
  }

  private decisionFor(requirement: Requirement): Decision {
    if (requirement.kind() === 'approval') return Decision.needsApproval(requirement.ref());
    if (requirement.kind() === 'review') return Decision.needsReview(requirement.ref());
    if (requirement.kind() === 'negotiation') return Decision.needsNegotiation(requirement.ref());
    return Decision.blocked(requirement.fulfillment().summary());
  }
}

function cloneSignal(signal: Signal): Signal {
  return Signal.of(signal.snapshot());
}

function cloneRequirement(requirement: Requirement): Requirement {
  return Requirement.fromSnapshot(requirement.snapshot());
}

function cloneRevision(revision: Revision): Revision {
  return Revision.fromSnapshot(revision.snapshot());
}

function cloneDecision(decision: Decision): Decision {
  return Decision.fromSnapshot(decision.snapshot());
}

function cloneDecisionSnapshot(snapshot: DecisionSnapshot): DecisionSnapshot {
  return {
    kind: snapshot.kind,
    summary: snapshot.summary,
    requirementRef: snapshot.requirementRef
      ? { ...snapshot.requirementRef }
      : undefined,
    revisionRef: snapshot.revisionRef
      ? { ...snapshot.revisionRef }
      : undefined,
  };
}

function cloneProgressSnapshot(snapshot: GateProgressSnapshot): GateProgressSnapshot {
  return {
    kind: snapshot.kind,
    canProceed: snapshot.canProceed,
    reasons: [...snapshot.reasons],
  };
}
