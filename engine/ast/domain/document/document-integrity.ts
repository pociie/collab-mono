import {
  validateAdjustmentArtifact,
  validateAdjustmentInteraction,
} from '../adjustment/adjustment-integrity.js';
import { diagnostic, type Diagnostic } from '../diagnostic.js';
import { validateVertexHierarchy } from '../hierarchy/hierarchy-integrity.js';
import type { Doc } from './active-document.js';
import type { MarkdownAnchorIndex } from './document-pair.js';

export type ValidateDocumentIntegrityInput = {
  doc: Doc;
  anchors: MarkdownAnchorIndex;
};

export const validateDocumentIntegrity = ({
  doc,
  anchors,
}: ValidateDocumentIntegrityInput): Diagnostic[] => {
  const diagnostics: Diagnostic[] = [];
  const rootId = doc.id;
  const workflowIds = new Set(doc.workflows.map(workflow => workflow.id));
  const promptTemplateIds = new Set(doc.promptTemplates.map(template => template.id));
  const adjustmentRequestIds = new Set(doc.adjustmentRequests.map(request => request.id));
  const goalIds = new Set(doc.missions.flatMap(mission => mission.goals.map(goal => goal.id)));
  const missionIds = new Set(doc.missions.map(mission => mission.id));

  if (!doc.id && !doc.ref)
    diagnostics.push(
      diagnostic('error', 'doc.identity_missing', 'doc.id 또는 doc.ref가 필요합니다.', 'doc'),
    );
  if (!doc.source)
    diagnostics.push(
      diagnostic('error', 'doc.source_missing', 'doc.source가 필요합니다.', 'doc.source'),
    );
  if (!doc.workAreaId) {
    diagnostics.push(
      diagnostic(
        'error',
        'doc.work_area_missing',
        'doc.workAreaId가 필요합니다.',
        'doc.workAreaId',
      ),
    );
  }
  if (!doc.dueDate) {
    diagnostics.push(
      diagnostic('error', 'doc.due_date_missing', 'doc.dueDate가 필요합니다.', 'doc.dueDate'),
    );
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(doc.dueDate)) {
    diagnostics.push(
      diagnostic(
        'error',
        'doc.due_date_invalid',
        'doc.dueDate는 YYYY-MM-DD 형식이어야 합니다.',
        'doc.dueDate',
      ),
    );
  }

  diagnostics.push(
    ...validateVertexHierarchy(
      doc.vertexHierarchy,
      {
        type: 'ActiveDoc',
        parentId: null,
        depth: 0,
        rootId,
      },
      'doc.vertexHierarchy',
    ),
  );

  doc.missions.forEach((mission, missionIndex) => {
    const missionPath = `missions[${missionIndex}]`;
    diagnostics.push(
      ...validateVertexHierarchy(
        mission.vertexHierarchy,
        {
          type: 'Mission',
          parentId: rootId,
          depth: 1,
          rootId,
        },
        `${missionPath}.vertexHierarchy`,
      ),
    );

    if (mission.sourceAnchor && !anchors[mission.sourceAnchor]) {
      diagnostics.push(
        diagnostic(
          'error',
          'mission.anchor_missing',
          `Anchor "${mission.sourceAnchor}"를 markdown에서 찾을 수 없습니다.`,
          `${missionPath}.sourceAnchor`,
        ),
      );
    }
    if (mission.due && !/^\d{4}-\d{2}-\d{2}$/.test(mission.due)) {
      diagnostics.push(
        diagnostic(
          'error',
          'mission.due_invalid',
          'Mission due는 YYYY-MM-DD 형식이어야 합니다.',
          `${missionPath}.due`,
        ),
      );
    }

    mission.goals.forEach((goal, goalIndex) => {
      const goalPath = `${missionPath}.goals[${goalIndex}]`;
      diagnostics.push(
        ...validateVertexHierarchy(
          goal.vertexHierarchy,
          {
            type: 'Goal',
            parentId: mission.id,
            depth: 2,
            rootId,
          },
          `${goalPath}.vertexHierarchy`,
        ),
      );

      if (goal.agentWorkflow && !workflowIds.has(goal.agentWorkflow.workflowId)) {
        diagnostics.push(
          diagnostic(
            'error',
            'goal.workflow_missing',
            `Workflow "${goal.agentWorkflow.workflowId}"를 찾을 수 없습니다.`,
            `${goalPath}.agentWorkflow.workflowId`,
          ),
        );
      }
    });
  });

  doc.workflows.forEach((workflow, workflowIndex) => {
    const path = `workflows[${workflowIndex}]`;
    if (!goalIds.has(workflow.goalId))
      diagnostics.push(
        diagnostic(
          'error',
          'workflow.goal_missing',
          `Goal "${workflow.goalId}"를 찾을 수 없습니다.`,
          `${path}.goalId`,
        ),
      );
    if (!missionIds.has(workflow.missionId))
      diagnostics.push(
        diagnostic(
          'error',
          'workflow.mission_missing',
          `Mission "${workflow.missionId}"을 찾을 수 없습니다.`,
          `${path}.missionId`,
        ),
      );
    workflow.steps.forEach((step, stepIndex) => {
      if (step.promptTemplateId && !promptTemplateIds.has(step.promptTemplateId)) {
        diagnostics.push(
          diagnostic(
            'error',
            'workflow.prompt_template_missing',
            `PromptTemplate "${step.promptTemplateId}"를 찾을 수 없습니다.`,
            `${path}.steps[${stepIndex}].promptTemplateId`,
          ),
        );
      }
      if (step.adjustmentRequestId && !adjustmentRequestIds.has(step.adjustmentRequestId)) {
        diagnostics.push(
          diagnostic(
            'error',
            'workflow.adjustment_missing',
            `AdjustmentRequest "${step.adjustmentRequestId}"를 찾을 수 없습니다.`,
            `${path}.steps[${stepIndex}].adjustmentRequestId`,
          ),
        );
      }
    });
  });

  doc.adjustmentRequests.forEach((request, requestIndex) => {
    const path = `adjustmentRequests[${requestIndex}]`;
    if (!goalIds.has(request.goalId))
      diagnostics.push(
        diagnostic(
          'error',
          'adjustment.goal_missing',
          `Goal "${request.goalId}"를 찾을 수 없습니다.`,
          `${path}.goalId`,
        ),
      );
    if (!missionIds.has(request.missionId))
      diagnostics.push(
        diagnostic(
          'error',
          'adjustment.mission_missing',
          `Mission "${request.missionId}"을 찾을 수 없습니다.`,
          `${path}.missionId`,
        ),
      );
    if (!workflowIds.has(request.workflowId))
      diagnostics.push(
        diagnostic(
          'error',
          'adjustment.workflow_missing',
          `Workflow "${request.workflowId}"를 찾을 수 없습니다.`,
          `${path}.workflowId`,
        ),
      );
    if (!promptTemplateIds.has(request.promptTemplateId))
      diagnostics.push(
        diagnostic(
          'error',
          'adjustment.prompt_template_missing',
          `PromptTemplate "${request.promptTemplateId}"를 찾을 수 없습니다.`,
          `${path}.promptTemplateId`,
        ),
      );
    request.options.forEach((option, optionIndex) => {
      option.artifacts?.forEach((artifact, artifactIndex) => {
        diagnostics.push(
          ...validateAdjustmentArtifact(
            artifact,
            `${path}.options[${optionIndex}].artifacts[${artifactIndex}]`,
          ),
        );
      });
    });
    if (request.interaction) {
      diagnostics.push(
        ...validateAdjustmentInteraction(request.interaction, `${path}.interaction`),
      );
    }
  });

  doc.shareSessions.forEach((session, sessionIndex) => {
    const path = `shareSessions[${sessionIndex}]`;
    if (!adjustmentRequestIds.has(session.adjustmentRequestId)) {
      diagnostics.push(
        diagnostic(
          'error',
          'share.adjustment_missing',
          `AdjustmentRequest "${session.adjustmentRequestId}"를 찾을 수 없습니다.`,
          `${path}.adjustmentRequestId`,
        ),
      );
    }
    if (!goalIds.has(session.goalId))
      diagnostics.push(
        diagnostic(
          'error',
          'share.goal_missing',
          `Goal "${session.goalId}"를 찾을 수 없습니다.`,
          `${path}.goalId`,
        ),
      );
    if (!missionIds.has(session.missionId))
      diagnostics.push(
        diagnostic(
          'error',
          'share.mission_missing',
          `Mission "${session.missionId}"을 찾을 수 없습니다.`,
          `${path}.missionId`,
        ),
      );
  });

  return diagnostics;
};
