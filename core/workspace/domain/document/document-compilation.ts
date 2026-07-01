export type DocumentCompilationSource = {
  path: string;
  body: string;
};

export type DocumentCompilationInput = {
  markdown: DocumentCompilationSource;
  sidecar: DocumentCompilationSource;
};
