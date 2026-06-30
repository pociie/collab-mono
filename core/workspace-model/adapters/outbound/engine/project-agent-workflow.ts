import type {
  AdjustmentInteraction as AstAdjustmentInteraction,
  AdjustmentOption as AstAdjustmentOption,
  AdjustmentArtifact as AstAdjustmentArtifact,
  AdjustmentRequestAny as AstAdjustmentRequest,
  PreparedDocumentGraph,
} from '@collab/engine';
import type {
  AdjustmentInteraction,
  AdjustmentOption,
  AdjustmentRequest,
  AgentWorkflow,
  WorkflowOutput,
} from '../../../domain/agent-workflow/agent-workflow.js';

export type CreateAgentWorkflowInput = {
  prepared: PreparedDocumentGraph;
  workflowId: string;
  outputsByStepId?: Record<string, WorkflowOutput[]>;
};

const outputKind = (artifact: AstAdjustmentArtifact): WorkflowOutput['kind'] => (
  artifact.kind === 'image' ? 'image'
    : artifact.kind === 'code' ? 'code'
      : artifact.kind === 'diff' ? 'diff'
        : artifact.kind === 'test_case' ? 'test_case'
          : 'text'
);

const outputPreview = (artifact: AstAdjustmentArtifact): string | undefined => {
  if (artifact.kind === 'code' || artifact.kind === 'diff' || artifact.kind === 'text') {
    return artifact.content;
  }
  return undefined;
};

const outputRef = (artifact: AstAdjustmentArtifact): string | undefined => {
  if (artifact.ref) return artifact.ref;
  if (artifact.kind === 'image') return artifact.url;
  if (artifact.kind === 'diff') return artifact.patchRef ?? artifact.afterRef;
  return undefined;
};

const createArtifactOutput = (
  artifact: AstAdjustmentArtifact,
  fallbackId: string,
): WorkflowOutput => ({
  id: artifact.id ?? fallbackId,
  label: artifact.label ?? artifact.kind,
  kind: outputKind(artifact),
  preview: outputPreview(artifact),
  ref: outputRef(artifact),
  source: 'adjustment_artifact',
});

const createAdjustmentOption = (
  requestId: string,
  option: AstAdjustmentOption,
  optionIndex: number,
): AdjustmentOption => ({
  id: option.id,
  label: option.label,
  shortLabel: option.shortLabel,
  description: option.description,
  rationale: option.rationale,
  tags: option.tags,
  criteria: option.criteria,
  artifacts: (option.artifacts ?? []).map((artifact, artifactIndex) => (
    createArtifactOutput(artifact, `${requestId}-option-${optionIndex + 1}-artifact-${artifactIndex + 1}`)
  )),
});

const createAdjustmentInteraction = (
  requestId: string,
  interaction: AstAdjustmentInteraction | undefined,
): AdjustmentInteraction | undefined => {
  if (!interaction) return undefined;
  if (interaction.kind === 'qa_review') {
    return {
      kind: interaction.kind,
      items: interaction.items.map((item, itemIndex) => ({
        id: item.id,
        label: item.label,
        description: item.description,
        priority: item.priority,
        artifacts: (item.artifacts ?? []).map((artifact, artifactIndex) => (
          createArtifactOutput(artifact, `${requestId}-review-${itemIndex + 1}-artifact-${artifactIndex + 1}`)
        )),
      })),
    };
  }
  if (interaction.kind === 'form') {
    return {
      kind: interaction.kind,
      fields: interaction.fields.map((field) => ({
        id: field.id,
        label: field.label,
        input: field.input,
        placeholder: field.placeholder,
        required: field.required,
        options: (field.options ?? []).map((option, optionIndex) => (
          createAdjustmentOption(requestId, option, optionIndex)
        )),
      })),
    };
  }
  return {
    kind: interaction.kind,
    options: interaction.options.map((option, optionIndex) => (
      createAdjustmentOption(requestId, option, optionIndex)
    )),
  };
};

const createAdjustmentRequest = (
  prepared: PreparedDocumentGraph,
  request: AstAdjustmentRequest,
): AdjustmentRequest => {
  const feedback = prepared.doc.shareSessions
    .filter((session) => session.adjustmentRequestId === request.id)
    .flatMap((session) => session.feedback);

  return {
    id: request.id,
    goalId: request.goalId,
    missionId: request.missionId,
    workflowId: request.workflowId,
    stepId: request.stepId,
    promptTemplateId: request.promptTemplateId,
    agentId: request.requestedBy.agentId,
    category: request.category,
    type: request.type,
    status: request.status,
    title: request.title,
    question: request.question,
    options: request.options.map((option, index) => createAdjustmentOption(request.id, option, index)),
    interaction: createAdjustmentInteraction(request.id, request.interaction),
    feedback,
    blocking: request.blocking ?? false,
    provenance: request.provenance,
  };
};

export const createAgentWorkflow = ({
  prepared,
  workflowId,
  outputsByStepId = {},
}: CreateAgentWorkflowInput): AgentWorkflow => {
  const workflow = prepared.doc.workflows.find((item) => item.id === workflowId);

  if (!workflow) throw new Error(`Agent workflow not found: ${workflowId}`);

  const adjustments = prepared.doc.adjustmentRequests
    .filter((request) => request.workflowId === workflow.id)
    .map((request) => createAdjustmentRequest(prepared, request));

  const adjustmentsByStepId = adjustments.reduce<Record<string, AdjustmentRequest[]>>(
    (byStepId, request) => {
      if (!request.stepId) return byStepId;
      byStepId[request.stepId] = [...(byStepId[request.stepId] ?? []), request];
      return byStepId;
    },
    {},
  );

  return {
    id: workflow.id,
    goalId: workflow.goalId,
    missionId: workflow.missionId,
    status: workflow.status,
    primaryAgent: workflow.primaryAgent,
    steps: workflow.steps.map((step) => ({
      id: step.id,
      agent: step.agent,
      status: step.status,
      promptTemplate: step.promptTemplateId
        ? prepared.doc.promptTemplates
          .filter((template) => template.id === step.promptTemplateId)
          .map((template) => ({
            id: template.id,
            title: template.title,
            agent: template.agent,
            category: template.category,
            purpose: template.purpose,
          }))[0]
        : undefined,
      outputs: outputsByStepId[step.id] ?? [],
      adjustments: adjustmentsByStepId[step.id] ?? [],
    })),
    adjustments,
  };
};
