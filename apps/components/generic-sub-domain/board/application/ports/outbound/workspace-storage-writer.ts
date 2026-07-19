import type { WriteMissionDeployRecordInput } from '@collab/feature-workspace-model/inbound';
import type {
  CreateWorkspaceDocumentInput,
  CreateWorkspaceDocumentResult,
} from '../inbound/create-workspace-document.js';

export interface WorkspaceStorageWriterPort {
  createDocument(input: CreateWorkspaceDocumentInput): Promise<CreateWorkspaceDocumentResult>;
  writeExtractionRecord(documentId: string, extractedAnchorIds: string[]): Promise<void>;
  updateSidecarMissionStatus(
    missionId: string,
    documentId: string,
    status: 'deployed' | 'active' | 'pending',
  ): Promise<void>;
  writeMissionDeployRecord(input: WriteMissionDeployRecordInput): Promise<void>;
}
