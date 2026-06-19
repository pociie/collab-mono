import { indexTrackingGraph } from './index-tracking-graph.js';
import type { TrackingGraph } from './tracking-graph.js';
import type { TrackingLink } from './tracking-link.js';
import type { TrackingNode } from './tracking-node.js';
import type { TrackingSeed } from './tracking-seed.js';

const nodeId = {
  mission: (id: string) => `mission:${id}`,
  goal: (id: string) => `goal:${id}`,
  workflow: (snapshotId: string, id: string) => `workflow:${snapshotId}:${id}`,
  step: (snapshotId: string, id: string) => `step:${snapshotId}:${id}`,
  promptRun: (id: string) => `prompt-run:${id}`,
  adjustment: (id: string) => `adjustment:${id}`,
  feedback: (id: string) => `feedback:${id}`,
  decision: (id: string) => `decision:${id}`,
  evidence: (id: string) => `evidence:${id}`,
  publication: (id: string) => `publication:${id}`,
};

const linkKey = (link: TrackingLink): string => `${link.type}:${link.from}:${link.to}`;

export const projectTrackingGraph = (seed: TrackingSeed): TrackingGraph => {
  const nodesById: Record<string, TrackingNode> = {};
  const links: TrackingLink[] = [];
  const linkKeys = new Set<string>();
  const addNode = (node: TrackingNode): void => {
    nodesById[node.id] = node;
  };
  const addLink = (link: TrackingLink): void => {
    const key = linkKey(link);
    if (linkKeys.has(key)) return;
    linkKeys.add(key);
    links.push(link);
  };
  const missionId = nodeId.mission(seed.missionId);

  addNode({ kind: 'mission', id: missionId, missionId: seed.missionId });

  seed.snapshots.forEach((snapshot) => {
    addNode({ kind: 'mission', id: missionId, missionId: seed.missionId, hierarchy: snapshot.missionHierarchy });
    snapshot.previousMissionIds.forEach((previousMissionId) => {
      const previousId = nodeId.mission(previousMissionId);
      addNode({ kind: 'mission', id: previousId, missionId: previousMissionId });
      addLink({ type: 'derived_from', from: missionId, to: previousId });
    });
    snapshot.goals.forEach((goal) => {
      const goalId = nodeId.goal(goal.goalId);
      addNode({ kind: 'goal', id: goalId, goalId: goal.goalId, hierarchy: goal.hierarchy });
      addLink({ type: 'contains', from: missionId, to: goalId });
      if (!goal.workflow) return;

      const workflowId = nodeId.workflow(snapshot.id, goal.workflow.workflowId);
      addNode({ kind: 'workflow_snapshot', id: workflowId, snapshotId: snapshot.id, workflowId: goal.workflow.workflowId });
      addLink({ type: 'contains', from: goalId, to: workflowId });

      goal.workflow.steps.forEach((step, index) => {
        const stepId = nodeId.step(snapshot.id, step.stepId);
        addNode({ kind: 'step_snapshot', id: stepId, snapshotId: snapshot.id, stepId: step.stepId });
        addLink({ type: 'contains', from: workflowId, to: stepId });
        const previous = goal.workflow?.steps[index - 1];
        if (previous) addLink({ type: 'follows', from: nodeId.step(snapshot.id, previous.stepId), to: stepId });
        step.promptRunIds.forEach((promptRunId) => {
          const id = nodeId.promptRun(promptRunId);
          addNode({ kind: 'prompt_run', id, promptRunId });
          addLink({ type: 'uses_prompt', from: stepId, to: id });
        });
        step.adjustmentRequestIds.forEach((adjustmentRequestId) => {
          const id = nodeId.adjustment(adjustmentRequestId);
          addNode({ kind: 'adjustment', id, adjustmentRequestId });
          addLink({ type: 'raised_during', from: stepId, to: id });
        });
        step.evidenceIds.forEach((evidenceId) => {
          const id = nodeId.evidence(evidenceId);
          addNode({ kind: 'evidence', id, evidenceId });
          addLink({ type: 'produced', from: stepId, to: id });
        });
      });
    });
  });

  seed.reviewSessions.forEach((session) => {
    session.feedback.forEach((feedback) => {
      const feedbackId = nodeId.feedback(feedback.id);
      addNode({ kind: 'feedback', id: feedbackId, feedbackId: feedback.id });
      if (feedback.adjustmentRequestId) {
        const adjustmentId = nodeId.adjustment(feedback.adjustmentRequestId);
        addNode({ kind: 'adjustment', id: adjustmentId, adjustmentRequestId: feedback.adjustmentRequestId });
        addLink({ type: 'responds_to', from: feedbackId, to: adjustmentId });
      }
    });
    session.decisions.forEach((decision) => {
      const decisionId = nodeId.decision(decision.id);
      addNode({ kind: 'decision', id: decisionId, decisionId: decision.id });
      if (decision.adjustmentRequestId) {
        const adjustmentId = nodeId.adjustment(decision.adjustmentRequestId);
        addNode({ kind: 'adjustment', id: adjustmentId, adjustmentRequestId: decision.adjustmentRequestId });
        addLink({ type: 'resolved_by', from: adjustmentId, to: decisionId });
      }
    });
  });

  seed.evidence.forEach((evidence) => {
    const evidenceId = nodeId.evidence(evidence.id);
    addNode({ kind: 'evidence', id: evidenceId, evidenceId: evidence.id });
    if (evidence.adjustmentRequestId) {
      const adjustmentId = nodeId.adjustment(evidence.adjustmentRequestId);
      addNode({ kind: 'adjustment', id: adjustmentId, adjustmentRequestId: evidence.adjustmentRequestId });
      addLink({ type: 'produced', from: adjustmentId, to: evidenceId });
    }
    if (evidence.stepId) {
      Object.values(nodesById)
        .filter((node) => node.kind === 'step_snapshot' && node.stepId === evidence.stepId)
        .forEach((node) => addLink({ type: 'produced', from: node.id, to: evidenceId }));
    }
  });
  seed.publications.forEach((publication) => {
    const publicationId = nodeId.publication(publication.id);
    addNode({ kind: 'publication', id: publicationId, publicationId: publication.id });
    publication.evidenceIds.forEach((evidenceId) => {
      addLink({ type: 'published_as', from: nodeId.evidence(evidenceId), to: publicationId });
    });
  });

  return indexTrackingGraph(nodesById, links);
};
