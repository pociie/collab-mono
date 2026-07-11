import {
  PreparationIssue,
  PreparationIssueReview,
  type PreparationIssueSnapshot,
} from './preparation-issue.js';
import {
  PreparationMaterial,
  type PreparationMaterialPresence,
  type PreparationMaterialPresenceSnapshot,
  type PreparationMaterialSnapshot,
  type PreparationMaterialSlot,
} from './preparation-material.js';
import type {
  RuntimePreparationClearanceInput,
} from './preparation-material-plan.js';
import {
  RuntimePreparationClearance,
  type RuntimePreparationMaterialPlan,
} from './preparation-material-plan.js';
import {
  RuntimePreparationRef,
  type RuntimePreparationRefSnapshot,
  type RuntimePreparationRefSource,
} from './preparation-ref.js';
import {
  PreparationState,
  type PreparationStateSnapshot,
} from './preparation-state.js';
import {
  RuntimePreparationReadinessCondition,
  type RuntimePreparationReadinessConditionSnapshot,
  RuntimePackageReadiness,
  type RuntimePackageReadinessSnapshot,
} from './runtime-package-readiness.js';

export interface RuntimePreparationCreateInput {
  readonly id: string;
  readonly plan: RuntimePreparationRefSource;
}

export interface RuntimePreparationSnapshot {
  readonly id: RuntimePreparationRefSnapshot;
  readonly state: PreparationStateSnapshot;
  readonly material: PreparationMaterialSnapshot;
  readonly issues: readonly PreparationIssueSnapshot[];
  readonly readinessConditions?: readonly RuntimePreparationReadinessConditionSnapshot[];
  readonly runtimePackageReadiness?: RuntimePackageReadinessSnapshot;
}

export interface RuntimePreparationIssuesSnapshot {
  readonly issues: readonly PreparationIssueSnapshot[];
  readonly issueCount: number;
  readonly blockingIssueCount: number;
  readonly primaryBlockingSummary?: string;
}

export interface RuntimePreparationReviewSnapshot {
  readonly state: PreparationStateSnapshot;
  readonly materialPresence: PreparationMaterialPresenceSnapshot;
  readonly issues: RuntimePreparationIssuesSnapshot;
  readonly runtimePackageReadiness: RuntimePackageReadinessSnapshot;
}

export class RuntimePreparationIssues {
  private constructor(private readonly reviewValue: PreparationIssueReview) {}

  static from(issues: readonly PreparationIssue[]): RuntimePreparationIssues {
    return new RuntimePreparationIssues(PreparationIssueReview.from(issues));
  }

  hasBlockingIssue(): boolean {
    return this.reviewValue.hasBlockingIssue();
  }

  issueCount(): number {
    return this.reviewValue.issueCount();
  }

  blockingIssueCount(): number {
    return this.reviewValue.blockingIssueCount();
  }

  primaryBlockingSummary(): string | undefined {
    return this.reviewValue.primaryBlockingSummary();
  }

  issues(): readonly PreparationIssueSnapshot[] {
    return this.reviewValue.issues();
  }

  snapshot(): RuntimePreparationIssuesSnapshot {
    return {
      issues: this.issues(),
      issueCount: this.issueCount(),
      blockingIssueCount: this.blockingIssueCount(),
      primaryBlockingSummary: this.primaryBlockingSummary(),
    };
  }
}

export class RuntimePreparationReview {
  private constructor(private readonly value: RuntimePreparationReviewSnapshot) {}

  static from(input: {
    readonly state: PreparationState;
    readonly materialPresence: PreparationMaterialPresence;
    readonly issueReview: RuntimePreparationIssues;
    readonly readiness: RuntimePackageReadiness;
  }): RuntimePreparationReview {
    return new RuntimePreparationReview({
      state: input.state.snapshot(),
      materialPresence: input.materialPresence.snapshot(),
      issues: input.issueReview.snapshot(),
      runtimePackageReadiness: input.readiness.snapshot(),
    });
  }

  canPrepareRuntimePackage(): boolean {
    return this.value.runtimePackageReadiness.canPrepareRuntimePackage;
  }

  hasBlockingIssue(): boolean {
    return this.value.issues.blockingIssueCount > 0;
  }

  missingMaterial(): readonly PreparationMaterialSlot[] {
    return [...this.value.materialPresence.missing];
  }

  primaryBlockingSummary(): string | undefined {
    return this.value.issues.primaryBlockingSummary;
  }

  packageReadiness(): RuntimePackageReadiness {
    const conditions = (this.value.runtimePackageReadiness.conditions ?? [])
      .map(RuntimePreparationReadinessCondition.fromSnapshot);
    if (this.value.runtimePackageReadiness.kind === 'ready') {
      return RuntimePackageReadiness.ready(conditions);
    }

    return RuntimePackageReadiness.notReady(
      this.value.runtimePackageReadiness.reasons,
      conditions,
    );
  }

  runtimePackageReadiness(): RuntimePackageReadinessSnapshot {
    return this.packageReadiness().snapshot();
  }

  snapshot(): RuntimePreparationReviewSnapshot {
    return {
      state: { ...this.value.state },
      materialPresence: {
        ...this.value.materialPresence,
        present: [...this.value.materialPresence.present],
        missing: [...this.value.materialPresence.missing],
      },
      issues: {
        ...this.value.issues,
        issues: this.value.issues.issues.map(issue => ({ ...issue })),
      },
      runtimePackageReadiness: this.runtimePackageReadiness(),
    };
  }
}

export class RuntimePreparation {
  private readonly issues: PreparationIssue[];
  private readonly readinessConditions: RuntimePreparationReadinessCondition[];

  private constructor(
    private readonly id: RuntimePreparationRef,
    private readonly material: PreparationMaterial,
    private state: PreparationState,
    issues: readonly PreparationIssue[],
    readinessConditions: readonly RuntimePreparationReadinessCondition[] = [],
  ) {
    this.issues = [...issues];
    this.readinessConditions = [...readinessConditions];
  }

  static create(input: RuntimePreparationCreateInput): RuntimePreparation {
    const preparation = new RuntimePreparation(
      RuntimePreparationRef.of(input.id),
      PreparationMaterial.empty(),
      PreparationState.waiting(),
      [],
    );
    preparation.admit(input.plan);
    return preparation;
  }

  static rehydrate(snapshot: RuntimePreparationSnapshot): RuntimePreparation {
    return new RuntimePreparation(
      RuntimePreparationRef.fromSnapshot(snapshot.id),
      PreparationMaterial.fromSnapshot(snapshot.material),
      PreparationState.fromSnapshot(snapshot.state),
      snapshot.issues.map(PreparationIssue.fromSnapshot),
      snapshot.readinessConditions?.map(RuntimePreparationReadinessCondition.fromSnapshot) ?? [],
    );
  }

  ref(): RuntimePreparationRef {
    return this.id;
  }

  admit(plan: RuntimePreparationRefSource): void {
    this.ensureCanAdmitPlan();
    this.material.acceptPlan(plan.ref());
    this.state = PreparationState.admitted();
  }

  attachCapabilityManifest(manifest: RuntimePreparationRefSource): void {
    this.ensurePlanWasAdmitted();
    this.material.acceptCapabilityManifest(manifest.ref());
  }

  attachContextPackage(contextPackage: RuntimePreparationRefSource): void {
    this.ensurePlanWasAdmitted();
    this.material.acceptContextPackage(contextPackage.ref());
  }

  attachHandoffPackage(handoffPackage: RuntimePreparationRefSource): void {
    this.ensurePlanWasAdmitted();
    this.material.acceptHandoffPackage(handoffPackage.ref());
  }

  attachConfiguration(configuration: RuntimePreparationRefSource): void {
    this.ensurePlanWasAdmitted();
    this.material.acceptConfiguration(configuration.ref());
  }

  applyGate(gate: RuntimePreparationRefSource): void {
    this.ensurePlanWasAdmitted();
    this.material.acceptGate(gate.ref());
  }

  applyClearance(
    clearance: RuntimePreparationRefSource,
    input?: RuntimePreparationClearance | RuntimePreparationClearanceInput,
  ): void {
    this.ensurePlanWasAdmitted();
    this.material.acceptClearance(clearance.ref());
    const clearanceOutcome = this.clearanceOutcomeFrom(input);

    if (clearanceOutcome.interrupted()) {
      const issue = PreparationIssue.blockedClearance(
        clearanceOutcome.interruptionReason() ?? 'Runtime clearance blocks preparation.',
      );
      this.issues.push(issue);
      this.state = PreparationState.interrupted(issue.summary());
      return;
    }

    this.state = PreparationState.ready();
  }

  acceptMaterialPlan(materialPlan: RuntimePreparationMaterialPlan): void {
    this.ensurePlanWasAdmitted();
    this.ensureMaterialPlanTargetsThisPreparation(materialPlan);
    this.ensureMaterialPlanTargetsAdmittedPlan(materialPlan);

    this.attachContextPackage(materialPlan.contextPackage());
    this.attachPlannedHandoffPackage(materialPlan);
    this.attachConfiguration(materialPlan.configuration());
    this.attachPlannedCapabilityManifest(materialPlan);
    this.applyGate(materialPlan.gate());
    this.applyClearance(materialPlan.clearance(), materialPlan.clearanceOutcome());
  }

  recordIssues(issues: readonly PreparationIssue[]): void {
    this.issues.push(...issues);
    const issueReview = this.issueReview();

    if (issueReview.hasBlockingIssue()) {
      this.state = PreparationState.blocked(
        issueReview.primaryBlockingSummary() ?? 'Runtime preparation is blocked.',
      );
      return;
    }
  }

  recordReadinessConditions(conditions: readonly RuntimePreparationReadinessCondition[]): void {
    this.readinessConditions.push(...conditions);
  }

  canPrepareRuntimePackage(): boolean {
    return this.preparationReview().canPrepareRuntimePackage();
  }

  runtimePackageReadiness(): RuntimePackageReadiness {
    return RuntimePackageReadiness.assess({
      state: this.state,
      material: this.material,
      issues: this.issues,
      conditions: this.readinessConditions,
    });
  }

  issueReview(): RuntimePreparationIssues {
    return RuntimePreparationIssues.from(this.issues);
  }

  issuesSnapshot(): readonly PreparationIssueSnapshot[] {
    return this.issueReview().issues();
  }

  materialPresence(required: readonly PreparationMaterialSlot[] = []): PreparationMaterialPresence {
    return this.material.presence(required);
  }

  materialSnapshot(): PreparationMaterialSnapshot {
    return this.material.snapshot();
  }

  preparationReview(required: readonly PreparationMaterialSlot[] = []): RuntimePreparationReview {
    return RuntimePreparationReview.from({
      state: this.state,
      materialPresence: this.materialPresence(required),
      issueReview: this.issueReview(),
      readiness: this.runtimePackageReadiness(),
    });
  }

  snapshot(): RuntimePreparationSnapshot {
    const review = this.preparationReview();
    return {
      id: this.id.snapshot(),
      state: review.snapshot().state,
      material: this.materialSnapshot(),
      issues: review.snapshot().issues.issues,
      readinessConditions: this.readinessConditions.map(condition => condition.snapshot()),
      runtimePackageReadiness: review.runtimePackageReadiness(),
    };
  }

  private ensureCanAdmitPlan(): void {
    if (!this.state.isWaiting()) {
      throw new Error('Runtime preparation cannot admit another plan.');
    }
  }

  private ensurePlanWasAdmitted(): void {
    if (!this.material.hasPlan()) {
      throw new Error('Runtime preparation must admit a plan before material can be attached.');
    }
  }

  private ensureMaterialPlanTargetsAdmittedPlan(materialPlan: RuntimePreparationMaterialPlan): void {
    if (!this.material.matchesPlan(materialPlan.plan().ref())) {
      throw new Error('Runtime preparation material plan targets a different plan.');
    }
  }

  private ensureMaterialPlanTargetsThisPreparation(materialPlan: RuntimePreparationMaterialPlan): void {
    if (!this.id.equals(RuntimePreparationRef.of(materialPlan.preparationId()))) {
      throw new Error('Runtime preparation material plan targets a different preparation.');
    }
  }

  private attachPlannedHandoffPackage(materialPlan: RuntimePreparationMaterialPlan): void {
    const handoffPackage = materialPlan.handoffPackage();

    if (!handoffPackage) {
      return;
    }

    this.attachHandoffPackage(handoffPackage);
  }

  private attachPlannedCapabilityManifest(materialPlan: RuntimePreparationMaterialPlan): void {
    const capabilityManifest = materialPlan.capabilityManifest();

    if (!capabilityManifest) {
      return;
    }

    this.attachCapabilityManifest(capabilityManifest);
  }

  private clearanceOutcomeFrom(
    input: RuntimePreparationClearance | RuntimePreparationClearanceInput | undefined,
  ): RuntimePreparationClearance {
    if (input instanceof RuntimePreparationClearance) {
      return input;
    }
    return RuntimePreparationClearance.from({
      canProceed: input?.canProceed ?? true,
      interruptionReason: input?.interruptionReason,
    });
  }
}
