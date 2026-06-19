export type ArtifactRole = 'preview' | 'source' | 'diff' | 'evidence' | 'attachment';

export type Artifact = {
  id?: string;
  label?: string;
  ref?: string;
  role?: ArtifactRole;
};

export type ImageArtifact = Artifact & {
  kind: 'image';
  url: string;
  alt?: string;
};

export type CodeArtifact = Artifact & {
  kind: 'code';
  language: string;
  filePath?: string;
  content?: string;
};

export type DiffArtifact = Artifact & {
  kind: 'diff';
  format?: 'unified' | 'split';
  filePath?: string;
  content?: string;
  beforeRef?: string;
  afterRef?: string;
  patchRef?: string;
};

export type TestCaseArtifact = Artifact & {
  kind: 'test_case';
  testCaseId?: string;
  priority?: 'low' | 'normal' | 'high';
  expectedResult?: string;
};

export type TextArtifact = Artifact & {
  kind: 'text';
  content: string;
};

export type AdjustmentArtifact =
  | ImageArtifact
  | CodeArtifact
  | DiffArtifact
  | TestCaseArtifact
  | TextArtifact;

export type OptionSemantic = {
  role: 'choice' | 'recommendation' | 'risk' | 'constraint' | 'test_case' | 'suggestion';
  impact?: 'low' | 'medium' | 'high';
  appliesTo?: string[];
};

export type Reference = {
  kind: 'file' | 'verify' | 'decision' | 'anchor';
  text?: string;
  ref?: string;
};

export type AdjustmentOption = {
  id: string;
  label: string;
  shortLabel?: string;
  description?: string;
  rationale?: string;
  tags?: string[];
  criteria?: string[];
  semantic?: OptionSemantic;
  artifacts?: AdjustmentArtifact[];
  references?: Reference[];
};

export type DecisionOption = AdjustmentOption & {
  decisionValue?: string;
  example?: string;
};

export type VisualOption = AdjustmentOption & {
  comparisonGroup?: string;
  outcomes?: string[];
  state?: string;
  editable?: boolean;
};

export type CodeOption = AdjustmentOption & {
  strategy?: string;
  complexity?: number;
  testImpact?: string;
};

export type DocSuggestionOption = AdjustmentOption & {
  excerpt?: string;
  suggestedText?: string;
};

export type AdjustmentReviewItem = {
  id: string;
  label: string;
  description?: string;
  priority?: 'low' | 'normal' | 'high';
  artifacts?: AdjustmentArtifact[];
};

export type AdjustmentField = {
  id: string;
  label: string;
  input: 'text' | 'textarea' | 'select';
  placeholder?: string;
  required?: boolean;
  options?: AdjustmentOption[];
};

export type AdjustmentInteraction<O extends AdjustmentOption = AdjustmentOption> =
  | { kind: 'single_select'; options: O[] }
  | { kind: 'visual_select'; options: O[] }
  | { kind: 'code_direction'; options: O[] }
  | { kind: 'qa_review'; items: AdjustmentReviewItem[] }
  | { kind: 'form'; fields: AdjustmentField[] };
