import type { QualityHeatmap, HarnessModule } from './quality-heatmap.js';
import type { AppliedImprovement } from './applied-improvement.js';
import type { ImprovementProposal } from './improvement-proposal.js';
import type { QualitySignal } from './quality-signal.js';
import type { HarnessMetricId } from '../preset/harness-metric-config.js';

export type HarnessQualityDashboard = {
  id: string;
  heatmap: QualityHeatmap;
  recentImprovements: AppliedImprovement[];
  pendingProposals: ImprovementProposal[];
  urgentSignals: QualitySignal[];
  lastAssessedAt: Date;
};

const RECENT_LIMIT = 50;

export const heatmapRefreshed = (
  dashboard: HarnessQualityDashboard,
  heatmap: QualityHeatmap,
): HarnessQualityDashboard =>
  ({ ...dashboard, heatmap, lastAssessedAt: new Date() });

export const improvementRecorded = (
  dashboard: HarnessQualityDashboard,
  applied: AppliedImprovement,
): HarnessQualityDashboard => ({
  ...dashboard,
  recentImprovements: [applied, ...dashboard.recentImprovements].slice(0, RECENT_LIMIT),
  pendingProposals: dashboard.pendingProposals.filter(p => p.id !== applied.proposalId),
});

export const urgentSignalRaised = (
  dashboard: HarnessQualityDashboard,
  signal: QualitySignal,
): HarnessQualityDashboard => ({
  ...dashboard,
  urgentSignals: [
    ...dashboard.urgentSignals.filter(s => s.metricId !== signal.metricId),
    signal,
  ],
});

export const urgentSignalResolved = (
  dashboard: HarnessQualityDashboard,
  metricId: HarnessMetricId,
): HarnessQualityDashboard => ({
  ...dashboard,
  urgentSignals: dashboard.urgentSignals.filter(s => s.metricId !== metricId),
});

export const hasUrgentSignals = (dashboard: HarnessQualityDashboard): boolean =>
  dashboard.urgentSignals.length > 0;

export const focusedModule = (dashboard: HarnessQualityDashboard): HarnessModule =>
  dashboard.heatmap.hottestModule;
