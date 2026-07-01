import { parse, stringify } from 'yaml';
import { diagnostic } from '../../../domain/diagnostic.js';
import type { SidecarCodec } from '../../../application/ports/outbound/sidecar-codec.js';

export const yamlSidecarCodec: SidecarCodec = {
  decode: (body) => {
    try {
      const snapshot: unknown = parse(body);
      if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
        return {
          snapshot: {},
          diagnostics: [diagnostic('error', 'sidecar.root_invalid', 'Sidecar root는 YAML object여야 합니다.')],
        };
      }
      return { snapshot, diagnostics: [] };
    } catch (error) {
      return {
        snapshot: {},
        diagnostics: [
          diagnostic(
            'error',
            'sidecar.parse_failed',
            error instanceof Error ? error.message : 'Sidecar YAML 파싱에 실패했습니다.',
          ),
        ],
      };
    }
  },
  encode: (manifest) => stringify(manifest, { lineWidth: 0 }),
};
