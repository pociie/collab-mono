import {
  trackingDiagnostic,
  type TrackingDiagnostic,
} from '../diagnostics/tracking-diagnostic.js';
import type { TrackingGraph } from './tracking-graph.js';
import type { TrackingLink, TrackingLinkType } from './tracking-link.js';
import type { TrackingNode } from './tracking-node.js';
import type { InspectTrackingHierarchyRelation } from './tracking-hierarchy-relation.js';

const allowedEndpoints: Record<TrackingLinkType, Set<string>> = {
  contains: new Set([
    'mission:goal',
    'goal:workflow_snapshot',
    'workflow_snapshot:step_snapshot',
  ]),
  derived_from: new Set(['mission:mission']),
  follows: new Set(['step_snapshot:step_snapshot']),
  uses_prompt: new Set(['step_snapshot:prompt_run']),
  raised_during: new Set(['step_snapshot:adjustment']),
  responds_to: new Set(['feedback:adjustment']),
  resolved_by: new Set(['adjustment:decision']),
  produced: new Set(['step_snapshot:evidence', 'adjustment:evidence']),
  published_as: new Set(['evidence:publication']),
};

const validateGoalHierarchy = (
  mission: Extract<TrackingNode, { kind: 'mission' }>,
  goal: Extract<TrackingNode, { kind: 'goal' }>,
  inspectHierarchyRelation: InspectTrackingHierarchyRelation,
): TrackingDiagnostic[] => inspectHierarchyRelation({
  parent: { id: mission.missionId, hierarchy: mission.hierarchy },
  child: { id: goal.goalId, hierarchy: goal.hierarchy },
});

const validateSnapshotPair = (
  workflow: Extract<TrackingNode, { kind: 'workflow_snapshot' }>,
  step: Extract<TrackingNode, { kind: 'step_snapshot' }>,
): TrackingDiagnostic[] => (
  workflow.snapshotId === step.snapshotId
    ? []
    : [trackingDiagnostic('error', 'tracker.step_snapshot_invalid', `Step "${step.stepId}"과 Workflow "${workflow.workflowId}"의 snapshot이 일치하지 않습니다.`)]
);

const validateLink = (
  graph: TrackingGraph,
  link: TrackingLink,
  inspectHierarchyRelation: InspectTrackingHierarchyRelation,
): TrackingDiagnostic[] => {
  const diagnostics: TrackingDiagnostic[] = [];
  const from = graph.nodesById[link.from];
  const to = graph.nodesById[link.to];

  if (!from) {
    diagnostics.push(trackingDiagnostic('error', 'tracker.link_from_missing', `Tracking node "${link.from}"를 찾을 수 없습니다.`));
  }
  if (!to) {
    diagnostics.push(trackingDiagnostic('error', 'tracker.link_to_missing', `Tracking node "${link.to}"를 찾을 수 없습니다.`));
  }
  if (!from || !to) return diagnostics;

  if (!allowedEndpoints[link.type].has(`${from.kind}:${to.kind}`)) {
    diagnostics.push(trackingDiagnostic('error', 'tracker.link_relationship_invalid', `${link.type} 관계는 ${from.kind} -> ${to.kind} 연결을 허용하지 않습니다.`));
    return diagnostics;
  }
  if (link.type === 'contains' && from.kind === 'mission' && to.kind === 'goal') {
    diagnostics.push(...validateGoalHierarchy(from, to, inspectHierarchyRelation));
  }
  if (link.type === 'contains' && from.kind === 'workflow_snapshot' && to.kind === 'step_snapshot') {
    diagnostics.push(...validateSnapshotPair(from, to));
  }
  return diagnostics;
};

export const validateTrackingGraph = (
  graph: TrackingGraph,
  inspectHierarchyRelation: InspectTrackingHierarchyRelation,
): TrackingDiagnostic[] => (
  graph.links.flatMap((link) => validateLink(graph, link, inspectHierarchyRelation))
);
