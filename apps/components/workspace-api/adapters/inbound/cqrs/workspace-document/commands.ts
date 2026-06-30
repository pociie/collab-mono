import type { CreateWorkspaceDocumentInput } from '@collab/app-workspace-api';

export class CreateWorkspaceDocumentCommand {
  constructor(readonly input: CreateWorkspaceDocumentInput) {}
}
