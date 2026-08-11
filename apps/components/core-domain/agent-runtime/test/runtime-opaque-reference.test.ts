import { describe, expect, it } from 'vitest';

import {
  isRuntimeOpaqueReference,
  RuntimeOpaqueReferenceError,
  runtimeOpaqueReferenceFrom,
  runtimeOpaqueReferenceNamespaceOf,
} from '../domain/reference/runtime-opaque-reference.js';

describe('runtime opaque reference', () => {
  it.each([
    'content:request-abcdef',
    'evidence:observable-selection',
    'evidence:draw-analysis',
    'evidence:strawman',
    'owner-decision:workspace_write',
    'action:provide_budget_availability',
  ])('accepts a legitimate namespaced opaque reference: %s', reference => {
    const parsed = runtimeOpaqueReferenceFrom(reference);
    expect(parsed).toBe(reference);
    expect(runtimeOpaqueReferenceNamespaceOf(parsed)).toBe(
      reference.slice(0, reference.indexOf(':')),
    );
    expect(isRuntimeOpaqueReference(reference)).toBe(true);
  });

  it.each([
    'evidence:systemPrompt-private',
    'owner:credentialPayload-private',
    'evidence:APIKey-private',
    'evidence:accessToken-private',
    'evidence:refresh_token-private',
    'evidence:raw-content',
    'content:rawPayload-private',
    'evidence:secret-private',
    'evidence:secret_containment',
    'evidence:secretToken-private',
    'evidence:clientSecret-private',
    'evidence:secretKey-private',
    'evidence:secretkey-private',
    'evidence:clientsecret-private',
    'evidence:systemprompt-private',
    'evidence:credentialpayload-private',
    'evidence:rawcontent-private',
    'evidence:rawprompt-private',
    'evidence:passwordhash-private',
    'evidence:promptpayload-private',
    'evidence:authorizationheader-private',
    'evidence:apikey-private',
    'evidence:accesstoken-private',
    'evidence:refreshtoken-private',
    'safety:network_access:secret_containment',
    'evidence:safety:network_access:secret_containment',
    'safety:filesystem:secret_containment',
    'evidence:safety:filesystem:secret_containment',
    'safety:secret_containment',
    'evidence:safety:network_access:secret_containment:extra',
  ])('rejects sensitive material hidden across identifier boundaries: %s', reference => {
    let error: unknown;
    try {
      runtimeOpaqueReferenceFrom(reference);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(RuntimeOpaqueReferenceError);
    expect(error).toMatchObject({ reason: 'reference_identifier_sensitive', wouldBlock: true });
    expect(String(error)).not.toContain(reference);
    expect(isRuntimeOpaqueReference(reference)).toBe(false);
  });

  it.each(['credential:opaque-value', 'not-namespaced', ' evidence:trimmed', 'evidence:'])(
    'rejects malformed or unrecognized reference material: %s',
    reference => {
      expect(() => runtimeOpaqueReferenceFrom(reference)).toThrow(RuntimeOpaqueReferenceError);
      expect(isRuntimeOpaqueReference(reference)).toBe(false);
    },
  );
});
