export type KnowledgeSourceOrigin = 'upload' | 'github' | 'notion' | 'url';

export type KnowledgeSource = {
  readonly id: string;
  readonly name: string;
  readonly origin: KnowledgeSourceOrigin;
  readonly ref: string;          // URL, path, or identifier
  readonly attachedAt: Date;
};
