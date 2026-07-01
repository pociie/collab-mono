import type { SerializeDocumentSidecar } from '../../ports/inbound/serialize-document-sidecar.js';
import type { SidecarCodec } from '../../ports/outbound/sidecar-codec.js';
import { createSidecarSnapshot } from './create-sidecar-snapshot.js';

export const createSerializeDocumentSidecarUseCase = (
  sidecarCodec: SidecarCodec,
): SerializeDocumentSidecar => ({
  execute: (doc, edges = []) => sidecarCodec.encode(createSidecarSnapshot(doc, edges)),
});
