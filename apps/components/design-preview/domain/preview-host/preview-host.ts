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
