export const RUNTIME_OPAQUE_REFERENCE_NAMESPACES = Object.freeze([
  'action',
  'approval',
  'authority',
  'budget',
  'candidate',
  'capability',
  'content',
  'context',
  'decision',
  'derivation',
  'evidence',
  'human',
  'lifecycle',
  'observation',
  'outcome',
  'owner',
  'owner-decision',
  'owner-policy',
  'policy',
  'reasoning',
  'request',
  'safety',
  'session',
  'slice',
  'subject',
  'tool',
  'validation',
] as const);

export type RuntimeOpaqueReferenceNamespace = (typeof RUNTIME_OPAQUE_REFERENCE_NAMESPACES)[number];

declare const runtimeOpaqueReferenceBrand: unique symbol;

export type RuntimeOpaqueReference = string & {
  readonly [runtimeOpaqueReferenceBrand]: true;
};

export function runtimeOpaqueReferenceNamespaceOf(
  reference: RuntimeOpaqueReference,
): RuntimeOpaqueReferenceNamespace {
  return reference.slice(0, reference.indexOf(':')) as RuntimeOpaqueReferenceNamespace;
}

export type RuntimeOpaqueReferenceErrorReason =
  | 'reference_material_invalid'
  | 'reference_namespace_invalid'
  | 'reference_identifier_sensitive';

export class RuntimeOpaqueReferenceError extends Error {
  readonly name = 'RuntimeOpaqueReferenceError';
  readonly wouldBlock = true;

  constructor(readonly reason: RuntimeOpaqueReferenceErrorReason) {
    super(`runtime opaque reference blocked: ${reason}`);
  }
}

const MAX_REFERENCE_LENGTH = 256;
const IDENTIFIER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._~:/@+-]*$/;
const SENSITIVE_EMBEDDED_ROOTS = Object.freeze([
  'secret',
  'credential',
  'password',
  'prompt',
  'payload',
  'authorization',
] as const);
const SENSITIVE_CONCATENATED_TOKENS = new Set(['accesstoken', 'apikey', 'refreshtoken']);
const SENSITIVE_TOKEN_PAIRS = new Set(['access token', 'api key', 'refresh token']);

export function runtimeOpaqueReferenceFrom(value: unknown): RuntimeOpaqueReference {
  if (
    typeof value !== 'string' ||
    value.trim() !== value ||
    value.length === 0 ||
    value.length > MAX_REFERENCE_LENGTH
  ) {
    throw new RuntimeOpaqueReferenceError('reference_material_invalid');
  }

  const separator = value.indexOf(':');
  const namespace = separator > 0 ? value.slice(0, separator) : '';
  const identifier = separator > 0 ? value.slice(separator + 1) : '';
  if (
    !RUNTIME_OPAQUE_REFERENCE_NAMESPACES.some(candidate => candidate === namespace) ||
    !IDENTIFIER_PATTERN.test(identifier)
  ) {
    throw new RuntimeOpaqueReferenceError('reference_namespace_invalid');
  }
  if (identifierContainsSensitiveMaterial(identifier, namespace)) {
    throw new RuntimeOpaqueReferenceError('reference_identifier_sensitive');
  }
  return value as RuntimeOpaqueReference;
}

export function isRuntimeOpaqueReference(value: unknown): value is RuntimeOpaqueReference {
  try {
    runtimeOpaqueReferenceFrom(value);
    return true;
  } catch {
    return false;
  }
}

function identifierContainsSensitiveMaterial(identifier: string, namespace: string): boolean {
  const tokens = identifierTokens(identifier);
  if (
    tokens.some(
      token =>
        tokenContainsSensitiveMaterial(token) || (namespace !== 'content' && token === 'content'),
    )
  ) {
    return true;
  }
  return tokens.some((token, index) =>
    SENSITIVE_TOKEN_PAIRS.has(`${token} ${tokens[index + 1] ?? ''}`),
  );
}

function tokenContainsSensitiveMaterial(token: string): boolean {
  return (
    SENSITIVE_EMBEDDED_ROOTS.some(root => token.includes(root)) ||
    token === 'raw' ||
    token.startsWith('raw') ||
    SENSITIVE_CONCATENATED_TOKENS.has(token)
  );
}

function identifierTokens(identifier: string): readonly string[] {
  return identifier
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map(token => token.toLowerCase());
}
