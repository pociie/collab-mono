import {
  PromptRunLifecycle,
} from '../lifecycle/prompt-run-lifecycle.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../snapshot/prompt-run-record.js';

export interface RunStatusTimelineInput {
  readonly orchestratorRuns: Iterable<OrchestratorRun>;
  readonly subAgentRuns: Iterable<SubAgentRun>;
}

export class RunStatusTimeline {
  private readonly orchestrators: readonly OrchestratorRun[];
  private readonly subAgents: readonly SubAgentRun[];

  private constructor(input: RunStatusTimelineInput) {
    this.orchestrators = [...input.orchestratorRuns].sort(newestFirst);
    this.subAgents = [...input.subAgentRuns].sort(newestFirst);
  }

  static from(input: RunStatusTimelineInput): RunStatusTimeline {
    return new RunStatusTimeline(input);
  }

  activeOrchestrators(): readonly OrchestratorRun[] {
    return this.orchestrators.filter(run =>
      PromptRunLifecycle.at(run.status).projectionState().belongsToActiveSnapshot());
  }

  activeSubAgents(): readonly SubAgentRun[] {
    return this.subAgents.filter(run =>
      PromptRunLifecycle.at(run.status).projectionState().belongsToActiveSnapshot());
  }

  recentCompletedOrchestrators(): readonly OrchestratorRun[] {
    return this.orchestrators
      .filter(run => PromptRunLifecycle.at(run.status).projectionState().belongsToRecentCompletedSnapshot())
      .slice(0, 8);
  }

  recentCompletedSubAgents(): readonly SubAgentRun[] {
    return this.subAgents
      .filter(run => PromptRunLifecycle.at(run.status).projectionState().belongsToRecentCompletedSnapshot())
      .slice(0, 12);
  }

  recentFailedRuns(): ReadonlyArray<OrchestratorRun | SubAgentRun> {
    return [
      ...this.orchestrators.filter(run =>
        PromptRunLifecycle.at(run.status).projectionState().belongsToRecentFailedSnapshot()),
      ...this.subAgents.filter(run =>
        PromptRunLifecycle.at(run.status).projectionState().belongsToRecentFailedSnapshot()),
    ].sort(newestFirst).slice(0, 8);
  }

  visibleRunIds(): ReadonlySet<string> {
    return new Set([
      ...this.activeOrchestrators().map(run => run.id),
      ...this.activeSubAgents().map(run => run.id),
      ...this.recentCompletedOrchestrators().map(run => run.id),
      ...this.recentCompletedSubAgents().map(run => run.id),
      ...this.recentFailedRuns().map(run => run.id),
    ]);
  }
}

interface CreatedRun {
  readonly createdAt: number;
}

const newestFirst = (
  left: CreatedRun,
  right: CreatedRun,
): number => right.createdAt - left.createdAt;
