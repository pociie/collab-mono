export type {
  CreateWorkspaceDocumentInput,
  CreateWorkspaceDocumentResult,
} from '../../../domain/workspace-document/create-document.js';

import type {
  CreateWorkspaceDocumentInput,
  CreateWorkspaceDocumentResult,
} from '../../../domain/workspace-document/create-document.js';

export interface CreateWorkspaceDocument {
  conduct(input: CreateWorkspaceDocumentInput): Promise<CreateWorkspaceDocumentResult>;
}
