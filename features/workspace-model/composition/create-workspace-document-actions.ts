import type {
  MissionDocumentCommand as MissionDocumentAction,
} from '../application/ports/inbound/mission-command.js';
import {
  MissionDocumentCommandContract,
} from '../application/ports/inbound/mission-command.js';
import { bindInbound } from '../application/ports/inbound/inbound-contract.js';
import type { SavedMissionReader } from '../application/ports/outbound/saved-mission-reader.js';
import { createMissionDraftUseCase } from '../application/use-cases/create-mission-draft-use-case.js';
import { createOpenSavedMissionUseCase } from '../application/use-cases/open-saved-mission-use-case.js';
import type { Document } from '../domain/document.js';
import type { Mission } from '../domain/mission.js';

export type HandleWorkspaceDocumentActionInput = {
  action: MissionDocumentAction;
  document: Document;
};

export type CreateWorkspaceDocumentActionsInput = {
  savedMissionReader?: SavedMissionReader;
};

export const createWorkspaceDocumentActions = ({
  savedMissionReader,
}: CreateWorkspaceDocumentActionsInput = {}) => {
  const createDraft = createMissionDraftUseCase();
  const openSavedMission = savedMissionReader
    ? createOpenSavedMissionUseCase(savedMissionReader)
    : undefined;

  const handleAction = (
    document: Document,
  ): ((action: unknown) => Mission | undefined) => bindInbound(
    MissionDocumentCommandContract,
    action => {
    if (action.type === 'extract_mission') {
      const anchor = document.anchors[action.anchorId];

      if (!anchor) throw new Error(`Document anchor not found: ${action.anchorId}`);

      return createDraft.execute({
        documentId: document.id,
        documentTitle: document.title,
        icon: document.icon,
        anchorId: anchor.id,
        headingPath: anchor.headingPath,
        excerpt: anchor.excerpt,
      });
    }

    if (action.type === 'open_mission') {
      if (!openSavedMission) throw new Error('Saved mission reader is required to open a saved mission');
      return openSavedMission.execute(action.missionId);
    }

    return undefined;
    },
  );

  return ({
    action,
    document,
  }: HandleWorkspaceDocumentActionInput): Mission | undefined => (
    handleAction(document)(action)
  );
};
