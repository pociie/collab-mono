export type PromptOutputSchema = {
  type: string;
  required?: string[];
  interactionKinds?: string[];
};

export type StoredPrompt = {
  provider: string;
  id: string;
  version?: string;
};

export type PromptTemplate = {
  id: string;
  version?: number;
  title: string;
  agent: string;
  category: 'Spec' | 'Design' | 'Code' | 'QA' | 'Doc' | 'Report' | string;
  purpose: 'adjustment_request' | 'visual_decision' | 'code_direction' | 'qa_review' | 'doc_review' | string;
  inputs: string[];
  template: string;
  storedPrompt?: StoredPrompt;
  outputSchema: PromptOutputSchema;
};
