import type { AdjustmentRequestAny, ShareSession } from '../adjustment/adjustment-request.js';
import type { Edge } from '../hierarchy/vertex-hierarchy.js';
import type { AgentWorkflow } from '../workflow/agent-workflow.js';
import type { PromptTemplate } from '../workflow/prompt-template.js';
import type { Doc, Mission } from './active-document.js';

export type SidecarManifest = {
  version: number;
  doc: Partial<Omit<Doc, 'kind' | 'missions' | 'promptTemplates' | 'workflows' | 'adjustmentRequests' | 'shareSessions'>>;
  missions?: Array<Partial<Omit<Mission, 'kind'>>>;
  edges?: Edge[];
  promptTemplates?: PromptTemplate[];
  workflows?: AgentWorkflow[];
  adjustmentRequests?: AdjustmentRequestAny[];
  shareSessions?: ShareSession[];
};
