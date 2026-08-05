import type { RequestAuthority } from '@collab/app-admin/inbound';

export interface BrowserSessionAuthorityReader {
  read(
    sessionId: string,
  ): Promise<Extract<RequestAuthority, { readonly kind: 'browser' }> | undefined>;
}
