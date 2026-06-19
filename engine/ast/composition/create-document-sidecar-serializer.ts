import { yamlSidecarCodec } from '../adapters/outbound/sidecar/yaml-sidecar-codec.js';
import type { SidecarCodec } from '../application/ports/outbound/sidecar-codec.js';
import { createSerializeDocumentSidecarUseCase } from '../application/use-cases/serialize-document-sidecar/serialize-document-sidecar-use-case.js';

export type CreateDocumentSidecarSerializerInput = {
  sidecarCodec?: SidecarCodec;
};

export const createDocumentSidecarSerializer = ({
  sidecarCodec = yamlSidecarCodec,
}: CreateDocumentSidecarSerializerInput = {}) => (
  createSerializeDocumentSidecarUseCase(sidecarCodec)
);
