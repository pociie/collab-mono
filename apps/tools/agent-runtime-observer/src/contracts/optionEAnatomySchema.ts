import type { OptionEComponentGroup, OptionEComponentId } from './optionEComponentRegistry';

export type OptionEAnatomyRect = {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};

export type OptionESlotAnatomy = {
  count: number;
  visibleCount: number;
  sampleText: string;
};

export type OptionEComponentAnatomy = {
  id: OptionEComponentId;
  group: OptionEComponentGroup;
  label: string;
  selector: string;
  exists: boolean;
  visible: boolean;
  rect?: OptionEAnatomyRect;
  slots: Record<string, OptionESlotAnatomy>;
  requiredSlotsPass: boolean;
  typography?: {
    fontSize: string;
    fontWeight: string;
    color: string;
    backgroundColor: string;
  };
};

export type OptionEVisualDiff = {
  id: OptionEComponentId;
  measured: boolean;
  diffPercent?: number;
  similarityPercent?: number;
  normalizedSize?: {
    width: number;
    height: number;
  };
  note?: string;
  reason?: string;
};

export type OptionEVisualSimilarity = {
  masked: boolean;
  dimension: 'masked-crop-pixel-diff';
  diffPercent?: number;
  similarityPercent?: number;
  reason?: string;
};

export type OptionEScorecardChecks = {
  rootVisible: boolean;
  requiredSlots: boolean;
  currentCrop: boolean;
  targetCrop: boolean;
  comparisonContract: boolean;
  packetRoute: boolean;
};

export type OptionEScoreDimensions = {
  structuralContract: {
    score: number;
    passed: number;
    total: number;
    checks: OptionEScorecardChecks;
  };
  maskedVisualSimilarity: {
    score: number;
    measured: boolean;
    diffPercent?: number;
    similarityPercent?: number;
    targetValueMaskCount: number;
  };
};

export type OptionEComponentScorecardItem = {
  id: OptionEComponentId;
  group: OptionEComponentGroup;
  label: string;
  selector: string;
  checks: OptionEScorecardChecks;
  score: number;
  scoreDimensions: OptionEScoreDimensions;
  currentCropPath?: string;
  targetCropPath?: string;
  targetMaskedCropPath?: string;
  anatomy?: OptionEComponentAnatomy;
  comparison: readonly string[];
  targetValueMaskCount: number;
  visualDiff?: OptionEVisualDiff;
  visualSimilarity?: OptionEVisualSimilarity;
  priority: 'high' | 'medium' | 'low';
  suggestedRoute: string;
  nextAction: string;
};

export type OptionERemediationPacket = {
  generatedAt: string;
  registryVersion: number;
  queueIndex: number;
  id: OptionEComponentId;
  group: OptionEComponentGroup;
  label: string;
  route: string;
  owner: string;
  priority: 'high' | 'medium' | 'low';
  score: number;
  nextAction: string;
  selector: string;
  writeScope: string[];
  comparisonDimensions: string[];
  failingDimensions: string[];
  validationCommands: string[];
  subagentPromptTemplate: string;
  checks: OptionEScorecardChecks;
  evidence: {
    currentCropPath?: string;
    targetCropPath?: string;
    targetMaskedCropPath?: string;
    targetValueMaskCount: number;
    visualDiff?: OptionEVisualDiff;
    visualSimilarity?: OptionEVisualSimilarity;
    anatomy?: Pick<OptionEComponentAnatomy, 'rect' | 'requiredSlotsPass' | 'slots' | 'typography'>;
  };
  scoreDimensions: OptionEScoreDimensions;
  guardrails: string[];
};
