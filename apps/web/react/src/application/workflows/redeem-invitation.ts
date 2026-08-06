import type {
  RedeemInvitationAcceptedDto,
  RedeemInvitationRequestDto,
} from '@collab/app-admin/inbound';

export type RedeemInvitationResult =
  | { readonly outcome: 'accepted' }
  | { readonly outcome: 'rejected' }
  | { readonly outcome: 'ambiguous' };

export type InvitationRedemptionFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

/**
 * Sends the plaintext only in one direct, uncached request closure. It never
 * returns the value or any server/provider error detail to React state.
 */
export async function redeemInvitation(
  untrustedCode: string,
  request: InvitationRedemptionFetch = globalThis.fetch.bind(globalThis),
): Promise<RedeemInvitationResult> {
  const code = untrustedCode.trim();
  const body: RedeemInvitationRequestDto = { code };

  let response: Response;
  try {
    response = await request('/auth/invitations/redeem', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      credentials: 'same-origin',
    });
  } catch {
    return { outcome: 'ambiguous' };
  }

  if (!response.ok) return { outcome: 'rejected' };

  try {
    const accepted = (await response.json()) as Partial<RedeemInvitationAcceptedDto>;
    return accepted.outcome === 'accepted' ? { outcome: 'accepted' } : { outcome: 'ambiguous' };
  } catch {
    return { outcome: 'ambiguous' };
  }
}
