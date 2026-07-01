import {
  Collaboration,
  type CollaborationOpenInput,
  type CollaborationSnapshot,
} from './collaboration.js';

export interface CollaborationFactory {
  create(input: CollaborationOpenInput): Collaboration;
  rehydrate(snapshot: CollaborationSnapshot): Collaboration;
}

export class DefaultCollaborationFactory implements CollaborationFactory {
  create(input: CollaborationOpenInput): Collaboration {
    return Collaboration.open(input);
  }

  rehydrate(snapshot: CollaborationSnapshot): Collaboration {
    return Collaboration.rehydrate(snapshot);
  }
}

