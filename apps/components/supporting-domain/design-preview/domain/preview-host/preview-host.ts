import type {
  DesignPreviewRequestKind,
  PreviewInteractionMode,
  PreviewSelectionTarget,
} from '../preview-protocol/index.js';

export const DEFAULT_PREVIEW_SUPPORTED_KINDS: DesignPreviewRequestKind[] = [
  'handshake',
  'measure',
  'apply',
  'reset',
  'set-interaction-mode',
];

export const PREVIEW_PLACEMENT_SUPPORTED_KIND = 'hit-test' as const;
export const PREVIEW_COMPONENT_RECIPE_REPORT_SUPPORTED_KIND = 'report-component-recipe' as const;
export const PREVIEW_COMPONENT_RECIPE_APPLY_SUPPORTED_KIND = 'apply-component-recipe' as const;
export const PREVIEW_COMPONENT_RECIPE_RESET_SUPPORTED_KIND = 'reset-component-recipe' as const;
export const PREVIEW_RUNTIME_BASELINE_SUPPORTED_KINDS = [
  'capture-runtime-baseline',
  'restore-runtime-baseline',
  'release-runtime-baseline',
] as const;

export type PreviewHostOptions = {
  appId: string;
  allowedOrigins: string[];
  supportedKinds?: DesignPreviewRequestKind[];
};

export type PreviewHostState = {
  interactionMode: PreviewInteractionMode;
};

export type PreviewTargetDescriptor = PreviewSelectionTarget;

export type InstalledPreviewHost = {
  appId: string;
  dispose(): void;
};
