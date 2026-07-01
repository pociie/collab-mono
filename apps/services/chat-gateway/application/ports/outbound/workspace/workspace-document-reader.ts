import type {
  PromptRunMissionDocumentBodySummary,
} from '../../../../domain/prompt-run/index.js';

export const WORKSPACE_DOCUMENT_READER = Symbol('WORKSPACE_DOCUMENT_READER');

export interface WorkspaceDocumentReader {
  readDocumentBody(teamId: string, documentId: string): Promise<PromptRunMissionDocumentBodySummary | null>;
}
