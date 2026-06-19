export type PublicationTarget = 'github' | 'pdf' | 'notion';

export type PublicationPackage = {
  id: string;
  target: PublicationTarget;
  evidenceIds: string[];
  status: 'prepared' | 'completed' | 'failed';
  preparedAt: string;
  completedAt?: string;
  externalRef?: string;
};
