export const WORKFLOW_PLAN_SCHEMA = {
  type: 'object',
  required: ['reasoning', 'confidence', 'steps', 'risks', 'warnings'],
  additionalProperties: false,
  properties: {
    reasoning:  { type: 'string' },
    confidence: { type: 'number', minimum: 0, maximum: 1 },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        required: ['goalId', 'agentId', 'agentRole', 'parallelWith', 'trigger', 'decisionGate', 'reasoning'],
        additionalProperties: false,
        properties: {
          goalId:        { type: 'string' },
          agentId:       { type: 'string' },
          agentRole:     { type: 'string', enum: ['plan', 'design', 'front', 'back', 'data', 'devops', 'review', 'doc'] },
          parallelWith:  { type: 'array', items: { type: 'string' } },
          trigger:       { type: 'string', enum: ['always', 'upstream_complete', 'approval_required'] },
          decisionGate:  { type: 'string', enum: ['auto', 'confirm'] },
          harnessFlowId: { type: 'string' },
          reasoning:     { type: 'string' },
        },
      },
    },
    risks: { type: 'array', items: { type: 'string' } },
    warnings: {
      type: 'array',
      items: {
        type: 'object',
        required: ['kind', 'message'],
        additionalProperties: false,
        properties: {
          kind:    { type: 'string', enum: ['scope_gap', 'no_harness_flow', 'low_confidence', 'cycle_detected'] },
          message: { type: 'string' },
          goalId:  { type: 'string' },
        },
      },
    },
  },
} as const;
