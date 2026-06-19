import type { Diagnostic } from '../../../domain/diagnostic.js';
import type { SidecarManifest } from '../../../domain/document/sidecar-manifest.js';

export type SidecarDecodeResult = {
  snapshot: unknown;
  diagnostics: Diagnostic[];
};

export interface SidecarCodec {
  decode(body: string): SidecarDecodeResult;
  encode(manifest: SidecarManifest): string;
}
