export type RuntimeEnvironment = 'ts5-node20' | 'ts4-node18' | 'js-node20' | 'python312';
export type ImportOrder =
  | 'external-internal-relative'
  | 'alphabetical'
  | 'group-by-directory';
export type ApiSpecFormat = 'openapi31' | 'graphql-sdl' | 'markdown-table';

export type ExecutionSettings = {
  readonly runtime: RuntimeEnvironment;
  readonly formatterEnabled: boolean;
  readonly semicolons: boolean;
  readonly importOrder: ImportOrder;
  readonly prdTemplate: string;          // "Notion 표준 · 9 sections"
  readonly apiSpecFormat: ApiSpecFormat;
  readonly mixedLanguageAllowed: boolean;
  readonly decisionAutomation: string;   // "확신도 ≥ 85%"
  readonly decisionTimeout: string;      // "4시간"
};

export type CommunicationSettings = {
  readonly requestStyle: string;         // "자연어 (한국어)"
  readonly outputFormat: string;         // "Markdown"
  readonly detailLevel: string;          // "중간 (핵심 설명 포함)"
  readonly confirmBeforeExecute: boolean;
  readonly showAlternatives: boolean;
};

export const defaultExecutionSettings = (): ExecutionSettings => ({
  runtime: 'ts5-node20',
  formatterEnabled: true,
  semicolons: true,
  importOrder: 'external-internal-relative',
  prdTemplate: 'Notion 표준 · 9 sections',
  apiSpecFormat: 'openapi31',
  mixedLanguageAllowed: false,
  decisionAutomation: '확신도 ≥ 85%',
  decisionTimeout: '4시간',
});

export const defaultCommunicationSettings = (): CommunicationSettings => ({
  requestStyle: '자연어 (한국어)',
  outputFormat: 'Markdown',
  detailLevel: '중간 (핵심 설명 포함)',
  confirmBeforeExecute: true,
  showAlternatives: false,
});
