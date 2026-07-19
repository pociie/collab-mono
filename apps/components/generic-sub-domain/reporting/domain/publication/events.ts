import type { PublicationPackage } from './publication-package.js';

export type PublicationPrepared = {
  type: 'publication.prepared';
  publication: PublicationPackage;
};

export type PublicationCompleted = {
  type: 'publication.completed';
  publicationId: string;
  completedAt: string;
  externalRef?: string;
};

export type PublicationEvent =
  | PublicationPrepared
  | PublicationCompleted;
