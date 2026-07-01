import type {
  PromptRunRoutingQualitySignal,
  PromptRunRoutingQualitySnapshot,
} from './prompt-run-routing-context-types.js';

export function qualitySignalsFor(snapshot: PromptRunRoutingQualitySnapshot | undefined): readonly PromptRunRoutingQualitySignal[] {
  return (snapshot?.profiles ?? []).flatMap(profile => (
    profile.urgentSignals.map(signal => ({
      declarationId: profile.declarationId,
      metricId: signal.metricId,
      status: signal.status,
      currentValue: signal.currentValue,
      trend: signal.trend,
    }))
  ));
}
