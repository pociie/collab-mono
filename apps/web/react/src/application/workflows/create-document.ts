import {
  createWorkspaceServiceClient,
  type CreateWorkspaceDocumentInput,
  type CreateWorkspaceDocumentResult,
} from '@collab/workspace-contracts/client';
import { defineMutation } from '../mutations/application-mutation.js';
import { refresh } from '../mutations/effects/refresh.js';
import { projectWorkspaceResource } from '../resources/project-workspace-resource.js';
import { useWorkspaceDocumentUiStore } from '@/stores/workspace-document-ui-store.js';

const workspaceClient = createWorkspaceServiceClient({ baseUrl: '' });

export interface CreateDocumentInput extends CreateWorkspaceDocumentInput {
  userId: string;
}

function workspaceScope({ teamId, projectId, userId }: CreateDocumentInput) {
  return { teamId, projectId, userId };
}

export const createDocumentWorkflow = defineMutation<
  CreateDocumentInput,
  CreateWorkspaceDocumentResult
>({
  async execute(input) {
    const { userId: _userId, ...payload } = input;
    return workspaceClient.createDocument(payload);
  },

  afterCommit: [
    refresh(projectWorkspaceResource, ({ input }) => workspaceScope(input)),
    {
      async run({ input, output, runtime }) {
        useWorkspaceDocumentUiStore.getState().setActiveDocument(output.documentId);
        runtime.invalidateRscStorage();

        const team = encodeURIComponent(input.teamId);
        const user = input.userId ? `&userId=${encodeURIComponent(input.userId)}` : '';
        const doc = encodeURIComponent(output.documentId);

        runtime.invalidateRscGeneration(`/workspace.rsc?view=documents&teamId=${team}${user}`);
        runtime.invalidateRscGeneration(`/workspace.rsc?view=viewer&teamId=${team}${user}&docId=${doc}`);
      },
    },
  ],
});
