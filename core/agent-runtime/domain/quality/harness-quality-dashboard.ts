import type { QualityHeatmap, HarnessModule } from './quality-heatmap.js';
import {
  AppliedImprovementRollbackOutcome,
  AppliedImprovementRollbackPlan,
  type AppliedImprovement,
  type AppliedImprovementRollbackApplication,
} from './applied-improvement.js';
import type { ImprovementProposal } from './improvement-proposal.js';
import type { QualitySignal } from './quality-signal.js';
import type { WorkflowQualityProfile } from './workflow-quality-profile.js';
import type { HarnessMetricId } from '../preset/harness-metric-config.js';

export type HarnessQualityDashboard = {
  id: string;
  heatmap: QualityHeatmap;
  recentImprovements: AppliedImprovement[];
  pendingProposals: ImprovementProposal[];
  urgentSignals: QualitySignal[];
  lastAssessedAt: Date;
};

export interface HarnessDashboardStateSnapshot {
  readonly hasUrgentSignals: boolean;
  readonly urgentSignalCount: number;
  readonly focusedModule: HarnessModule;
}

export interface HarnessDashboardImprovementSelectionSnapshot {
  readonly dashboardId: string;
  readonly appliedImprovementId: string;
  readonly containsAppliedImprovement: boolean;
  readonly record?: AppliedImprovement;
}

export interface HarnessDashboardImprovementRollbackSnapshot {
  readonly rolledBack: boolean;
  readonly restoration: AppliedImprovementRollbackApplication;
}

export interface HarnessDashboardImprovementHistorySnapshot {
  readonly dashboardId: string;
  readonly records: readonly AppliedImprovement[];
}

export class HarnessDashboardImprovementRecording {
  private constructor(private readonly dashboardUpdatesValue: readonly HarnessQualityDashboard[]) {}

  static fromDashboard(input: {
    readonly dashboard?: HarnessQualityDashboard;
    readonly appliedImprovement: AppliedImprovement;
  }): HarnessDashboardImprovementRecording {
    if (!input.dashboard) return new HarnessDashboardImprovementRecording([]);
    return new HarnessDashboardImprovementRecording([
      improvementRecorded(input.dashboard, input.appliedImprovement),
    ]);
  }

  hasDashboardUpdate(): boolean {
    return this.dashboardUpdatesValue.length > 0;
  }

  dashboardUpdates(): readonly HarnessQualityDashboard[] {
    return this.dashboardUpdatesValue.map(cloneDashboard);
  }
}

export class HarnessDashboardRecentImprovements {
  private constructor(private readonly recordsValue: readonly AppliedImprovement[]) {}

  static fromDashboard(
    dashboard?: HarnessQualityDashboard,
  ): HarnessDashboardRecentImprovements {
    return HarnessDashboardRecentImprovements.fromHistory(
      dashboard ? HarnessDashboard.rehydrate(dashboard).improvementHistory() : undefined,
    );
  }

  static fromHistory(
    history?: HarnessDashboardImprovementHistory,
  ): HarnessDashboardRecentImprovements {
    return new HarnessDashboardRecentImprovements(history?.records() ?? []);
  }

  records(): readonly AppliedImprovement[] {
    return this.recordsValue.map(cloneAppliedImprovement);
  }

  isEmpty(): boolean {
    return this.recordsValue.length === 0;
  }
}

const DEFAULT_RECENT_IMPROVEMENT_LIMIT = 50;

export class HarnessDashboardRecentImprovementLimit {
  private constructor(private readonly recordCountValue: number) {}

  static defaults(): HarnessDashboardRecentImprovementLimit {
    return new HarnessDashboardRecentImprovementLimit(DEFAULT_RECENT_IMPROVEMENT_LIMIT);
  }

  static from(recordCount: number | undefined): HarnessDashboardRecentImprovementLimit {
    if (recordCount === undefined) return HarnessDashboardRecentImprovementLimit.defaults();

    const normalized = Math.trunc(recordCount);
    return new HarnessDashboardRecentImprovementLimit(
      Number.isFinite(normalized) ? Math.max(0, normalized) : DEFAULT_RECENT_IMPROVEMENT_LIMIT,
    );
  }

  recordCount(): number {
    return this.recordCountValue;
  }

  limitToRecent(records: readonly AppliedImprovement[]): readonly AppliedImprovement[] {
    return records.slice(0, this.recordCountValue).map(cloneAppliedImprovement);
  }
}

export class HarnessDashboardImprovementHistory {
  private constructor(
    private readonly dashboardIdValue: string,
    private readonly recordsValue: readonly AppliedImprovement[],
  ) {}

  static from(input: {
    readonly dashboardId: string;
    readonly records: readonly AppliedImprovement[];
  }): HarnessDashboardImprovementHistory {
    return new HarnessDashboardImprovementHistory(
      input.dashboardId,
      input.records.map(cloneAppliedImprovement),
    );
  }

  records(): readonly AppliedImprovement[] {
    return this.recordsValue.map(cloneAppliedImprovement);
  }

  isEmpty(): boolean {
    return this.recordsValue.length === 0;
  }

  snapshot(): HarnessDashboardImprovementHistorySnapshot {
    return {
      dashboardId: this.dashboardIdValue,
      records: this.records(),
    };
  }
}

export class HarnessDashboardImprovementSelection {
  private constructor(
    private readonly dashboardIdValue: string,
    private readonly appliedImprovementIdValue: string,
    private readonly recordValue?: AppliedImprovement,
  ) {}

  static none(input: {
    readonly appliedImprovementId: string;
    readonly dashboardId?: string;
  }): HarnessDashboardImprovementSelection {
    return new HarnessDashboardImprovementSelection(
      input.dashboardId ?? 'dashboard-unavailable',
      input.appliedImprovementId,
    );
  }

  static fromDashboard(input: {
    readonly dashboard?: HarnessQualityDashboard;
    readonly appliedImprovementId: string;
  }): HarnessDashboardImprovementSelection {
    if (!input.dashboard) {
      return HarnessDashboardImprovementSelection.none({
        appliedImprovementId: input.appliedImprovementId,
      });
    }

    return HarnessDashboard
      .rehydrate(input.dashboard)
      .appliedImprovementSelection(input.appliedImprovementId);
  }

  static from(input: {
    readonly dashboardId: string;
    readonly appliedImprovementId: string;
    readonly record?: AppliedImprovement;
  }): HarnessDashboardImprovementSelection {
    return new HarnessDashboardImprovementSelection(
      input.dashboardId,
      input.appliedImprovementId,
      input.record ? cloneAppliedImprovement(input.record) : undefined,
    );
  }

  containsAppliedImprovement(): boolean {
    return this.recordValue !== undefined;
  }

  record(): AppliedImprovement {
    if (!this.recordValue) {
      throw new Error(`Applied improvement not found: ${this.appliedImprovementIdValue}`);
    }
    return cloneAppliedImprovement(this.recordValue);
  }

  rollbackRestoration(input: {
    readonly profiles: readonly WorkflowQualityProfile[];
  }): HarnessDashboardImprovementRollback {
    return HarnessDashboardImprovementRollback.fromSelection({
      selection: this,
      profiles: input.profiles,
    });
  }

  snapshot(): HarnessDashboardImprovementSelectionSnapshot {
    return {
      dashboardId: this.dashboardIdValue,
      appliedImprovementId: this.appliedImprovementIdValue,
      containsAppliedImprovement: this.containsAppliedImprovement(),
      record: this.recordValue ? cloneAppliedImprovement(this.recordValue) : undefined,
    };
  }
}

export class HarnessDashboardImprovementRollback {
  private constructor(
    private readonly rolledBackValue: boolean,
    private readonly restorationValue: AppliedImprovementRollbackOutcome,
  ) {}

  static fromSelection(input: {
    readonly selection: HarnessDashboardImprovementSelection;
    readonly profiles: readonly WorkflowQualityProfile[];
  }): HarnessDashboardImprovementRollback {
    if (!input.selection.containsAppliedImprovement()) {
      return new HarnessDashboardImprovementRollback(
        false,
        AppliedImprovementRollbackOutcome.from({}),
      );
    }

    return new HarnessDashboardImprovementRollback(
      true,
      AppliedImprovementRollbackPlan.from({
        record: input.selection.record(),
        profiles: input.profiles,
      }).restoration(),
    );
  }

  rolledBack(): boolean {
    return this.rolledBackValue;
  }

  workflowDeclarationRestorations() {
    return this.restorationValue.workflowDeclarationRestorations();
  }

  agentDefinitionRestorations() {
    return this.restorationValue.agentDefinitionRestorations();
  }

  qualityProfileRestorations(): readonly WorkflowQualityProfile[] {
    return this.restorationValue.qualityProfileRestorations();
  }

  snapshot(): HarnessDashboardImprovementRollbackSnapshot {
    return {
      rolledBack: this.rolledBackValue,
      restoration: this.restorationValue.application(),
    };
  }
}

export class HarnessDashboardState {
  private constructor(private readonly value: HarnessDashboardStateSnapshot) {}

  static from(dashboard: HarnessQualityDashboard): HarnessDashboardState {
    return new HarnessDashboardState({
      hasUrgentSignals: dashboard.urgentSignals.length > 0,
      urgentSignalCount: dashboard.urgentSignals.length,
      focusedModule: dashboard.heatmap.hottestModule,
    });
  }

  hasUrgentSignals(): boolean {
    return this.value.hasUrgentSignals;
  }

  urgentSignalCount(): number {
    return this.value.urgentSignalCount;
  }

  focusedModule(): HarnessModule {
    return this.value.focusedModule;
  }

  snapshot(): HarnessDashboardStateSnapshot {
    return { ...this.value };
  }
}

export class HarnessDashboard {
  private readonly recentImprovementsValue: AppliedImprovement[];
  private readonly pendingProposalsValue: ImprovementProposal[];
  private readonly urgentSignalsValue: QualitySignal[];

  private constructor(
    private readonly idValue: string,
    private readonly heatmapValue: QualityHeatmap,
    recentImprovements: readonly AppliedImprovement[],
    pendingProposals: readonly ImprovementProposal[],
    urgentSignals: readonly QualitySignal[],
    private lastAssessedAtValue: Date,
  ) {
    this.recentImprovementsValue = recentImprovements.map(cloneAppliedImprovement);
    this.pendingProposalsValue = pendingProposals.map(cloneImprovementProposal);
    this.urgentSignalsValue = urgentSignals.map(cloneQualitySignal);
  }

  static rehydrate(snapshot: HarnessQualityDashboard): HarnessDashboard {
    return new HarnessDashboard(
      snapshot.id,
      cloneHeatmap(snapshot.heatmap),
      snapshot.recentImprovements,
      snapshot.pendingProposals,
      snapshot.urgentSignals,
      new Date(snapshot.lastAssessedAt),
    );
  }

  recordImprovement(applied: AppliedImprovement): void {
    this.recentImprovementsValue.splice(
      0,
      this.recentImprovementsValue.length,
      cloneAppliedImprovement(applied),
      ...this.recentImprovementsValue,
    );
    this.trimRecentImprovements();
    this.removePendingProposal(applied.proposalId);
  }

  raiseUrgentSignal(signal: QualitySignal): void {
    const next = [
      ...this.urgentSignalsExcept(signal.metricId),
      cloneQualitySignal(signal),
    ];
    this.urgentSignalsValue.splice(0, this.urgentSignalsValue.length, ...next);
  }

  resolveUrgentSignal(metricId: HarnessMetricId): void {
    this.urgentSignalsValue.splice(
      0,
      this.urgentSignalsValue.length,
      ...this.urgentSignalsExcept(metricId),
    );
  }

  appliedImprovementSelection(appliedImprovementId: string): HarnessDashboardImprovementSelection {
    return HarnessDashboardImprovementSelection.from({
      dashboardId: this.idValue,
      appliedImprovementId,
      record: this.findAppliedImprovement(appliedImprovementId),
    });
  }

  improvementHistory(): HarnessDashboardImprovementHistory {
    return HarnessDashboardImprovementHistory.from({
      dashboardId: this.idValue,
      records: this.recentImprovementsValue,
    });
  }

  state(): HarnessDashboardState {
    return HarnessDashboardState.from(this.snapshot());
  }

  snapshot(): HarnessQualityDashboard {
    return {
      id: this.idValue,
      heatmap: cloneHeatmap(this.heatmapValue),
      recentImprovements: this.recentImprovementsValue.map(cloneAppliedImprovement),
      pendingProposals: this.pendingProposalsValue.map(cloneImprovementProposal),
      urgentSignals: this.urgentSignalsValue.map(cloneQualitySignal),
      lastAssessedAt: new Date(this.lastAssessedAtValue),
    };
  }

  private findAppliedImprovement(appliedImprovementId: string): AppliedImprovement | undefined {
    return this.recentImprovementsValue.find(record => record.id === appliedImprovementId);
  }

  private trimRecentImprovements(): void {
    const recent = HarnessDashboardRecentImprovementLimit
      .defaults()
      .limitToRecent(this.recentImprovementsValue);
    this.recentImprovementsValue.splice(0, this.recentImprovementsValue.length, ...recent);
  }

  private removePendingProposal(proposalId: string): void {
    const next = this.pendingProposalsValue.filter(proposal => proposal.id !== proposalId);
    this.pendingProposalsValue.splice(0, this.pendingProposalsValue.length, ...next);
  }

  private urgentSignalsExcept(metricId: HarnessMetricId): readonly QualitySignal[] {
    return this.urgentSignalsValue
      .filter(signal => signal.metricId !== metricId)
      .map(cloneQualitySignal);
  }
}

export const heatmapRefreshed = (
  dashboard: HarnessQualityDashboard,
  heatmap: QualityHeatmap,
): HarnessQualityDashboard =>
  ({ ...dashboard, heatmap, lastAssessedAt: new Date(heatmap.computedAt.getTime()) });

export const improvementRecorded = (
  dashboard: HarnessQualityDashboard,
  applied: AppliedImprovement,
): HarnessQualityDashboard => {
  const root = HarnessDashboard.rehydrate(dashboard);
  root.recordImprovement(applied);
  return root.snapshot();
};

export const urgentSignalRaised = (
  dashboard: HarnessQualityDashboard,
  signal: QualitySignal,
): HarnessQualityDashboard => {
  const root = HarnessDashboard.rehydrate(dashboard);
  root.raiseUrgentSignal(signal);
  return root.snapshot();
};

export const urgentSignalResolved = (
  dashboard: HarnessQualityDashboard,
  metricId: HarnessMetricId,
): HarnessQualityDashboard => {
  const root = HarnessDashboard.rehydrate(dashboard);
  root.resolveUrgentSignal(metricId);
  return root.snapshot();
};

export const hasUrgentSignals = (dashboard: HarnessQualityDashboard): boolean =>
  HarnessDashboard.rehydrate(dashboard).state().hasUrgentSignals();

export const focusedModule = (dashboard: HarnessQualityDashboard): HarnessModule =>
  HarnessDashboard.rehydrate(dashboard).state().focusedModule();

const cloneHeatmap = (heatmap: QualityHeatmap): QualityHeatmap =>
  cloneUnknown(heatmap) as QualityHeatmap;

const cloneAppliedImprovement = (record: AppliedImprovement): AppliedImprovement =>
  cloneUnknown(record) as AppliedImprovement;

const cloneImprovementProposal = (proposal: ImprovementProposal): ImprovementProposal =>
  cloneUnknown(proposal) as ImprovementProposal;

const cloneQualitySignal = (signal: QualitySignal): QualitySignal => ({ ...signal });

const cloneDashboard = (dashboard: HarnessQualityDashboard): HarnessQualityDashboard =>
  cloneUnknown(dashboard) as HarnessQualityDashboard;

const cloneUnknown = (value: unknown): unknown => {
  if (value instanceof Date) {
    return new Date(value);
  }
  if (Array.isArray(value)) {
    return value.map(item => cloneUnknown(item));
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, cloneUnknown(item)]),
    );
  }
  return value;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object';
