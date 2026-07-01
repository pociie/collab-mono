export interface CreateWorkspaceDocumentInput {
  teamId: string;
  projectId: string;
  workAreaId: string;
  title: string;
  dueDate: string;
  markdown: string;
}

export interface CreateWorkspaceDocumentResult {
  documentId: string;
  path: string;
  revision: string;
  syncedAt?: string;
}
