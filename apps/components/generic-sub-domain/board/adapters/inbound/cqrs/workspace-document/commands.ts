import type { CreateWorkspaceDocumentInput } from '@collab/app-board';

export class CreateWorkspaceDocumentCommand {
  constructor(readonly input: CreateWorkspaceDocumentInput) {}
}
