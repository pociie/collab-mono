export type RepositoryPurpose = 'docs' | 'code' | 'domain';
// docs   — 문서형 산출물 (PRD, 회의록, Output 리포트): Notion / GitHub / Confluence
// code   — 코드·기술 문서 (API 스펙, ADR, PR diff): GitHub / GitLab / Bitbucket
// domain — 도메인 지식 (유비쿼터스 언어, 아키텍처 결정): Notion / Confluence / GitHub Wiki

export type RepositoryKind =
  | 'github'
  | 'notion'
  | 'gitlab'
  | 'bitbucket'
  | 'confluence'
  | 'github-wiki'
  | 'other';

export type SyncMode = 'bidirectional' | 'pr-creation' | 'read-only' | 'manual';

export type RepositoryConnection = {
  readonly id: string;
  readonly purpose: RepositoryPurpose;
  readonly kind: RepositoryKind;
  readonly label: string;
  readonly target: string;       // "pebble-app/spec", "Pebble v2 / Product Docs"
  readonly path?: string;        // "main · docs/payments", "PRDs · Mission Reports"
  readonly syncMode: SyncMode;
  readonly connectedAt: Date;
};
