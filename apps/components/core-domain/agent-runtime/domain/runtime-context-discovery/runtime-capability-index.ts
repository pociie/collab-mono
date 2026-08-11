export const RUNTIME_CAPABILITY_KINDS = Object.freeze(['agent', 'skill', 'mcp', 'loop'] as const);

export type RuntimeCapabilityKind = (typeof RUNTIME_CAPABILITY_KINDS)[number];

export const RUNTIME_DISCLOSURE_LEVELS = Object.freeze([
  'inventory',
  'descriptor',
  'body',
] as const);

export type RuntimeDisclosureLevel = (typeof RUNTIME_DISCLOSURE_LEVELS)[number];

export interface RuntimeCapabilityDescriptorSnapshot {
  readonly id: string;
  readonly kind: RuntimeCapabilityKind;
  readonly name: string;
  readonly summary: string;
  readonly tags: readonly string[];
  readonly sourceRef: string;
  readonly sourceDigest: string;
  readonly maxDisclosureLevel: RuntimeDisclosureLevel;
  readonly estimatedBodyTokens: number;
  readonly authorityEffect: 'none';
}

export interface RuntimeCapabilityIndexSnapshot {
  readonly indexDigest: string;
  readonly sourceRevision: string;
  readonly descriptors: readonly RuntimeCapabilityDescriptorSnapshot[];
  readonly authorityEffect: 'none';
}

const DISCLOSURE_LEVEL_RANK: Readonly<Record<RuntimeDisclosureLevel, number>> = {
  inventory: 0,
  descriptor: 1,
  body: 2,
};

const MAX_DESCRIPTOR_ID_CHARS = 256;
const MAX_DESCRIPTOR_NAME_CHARS = 160;
const MAX_DESCRIPTOR_SUMMARY_CHARS = 400;
const MAX_DESCRIPTOR_TAGS = 32;
const MAX_DESCRIPTOR_TAG_CHARS = 64;
const MAX_SOURCE_REF_CHARS = 1_024;
const MAX_SOURCE_DIGEST_CHARS = 256;
const MAX_INDEX_IDENTITY_CHARS = 512;

export function runtimeDisclosureLevelPermits(
  ceiling: RuntimeDisclosureLevel,
  requested: RuntimeDisclosureLevel,
): boolean {
  return DISCLOSURE_LEVEL_RANK[requested] <= DISCLOSURE_LEVEL_RANK[ceiling];
}

export function runtimeDisclosureLevelRank(level: RuntimeDisclosureLevel): number {
  return DISCLOSURE_LEVEL_RANK[level];
}

export function isRuntimeDisclosureLevel(value: unknown): value is RuntimeDisclosureLevel {
  return typeof value === 'string' && RUNTIME_DISCLOSURE_LEVELS.some(level => level === value);
}

export class RuntimeCapabilityIndex {
  private readonly value: RuntimeCapabilityIndexSnapshot;
  private readonly descriptorsById: ReadonlyMap<string, RuntimeCapabilityDescriptorSnapshot>;

  private constructor(input: RuntimeCapabilityIndexSnapshot) {
    const descriptors = input.descriptors.map(descriptorSnapshotFrom);
    const descriptorsById = new Map<string, RuntimeCapabilityDescriptorSnapshot>();

    for (const descriptor of descriptors) {
      if (descriptorsById.has(descriptor.id)) {
        throw new Error(`runtime capability descriptor id must be unique: ${descriptor.id}`);
      }
      descriptorsById.set(descriptor.id, descriptor);
    }

    this.value = {
      indexDigest: requiredText(input.indexDigest, 'index digest', MAX_INDEX_IDENTITY_CHARS),
      sourceRevision: requiredText(
        input.sourceRevision,
        'source revision',
        MAX_INDEX_IDENTITY_CHARS,
      ),
      descriptors,
      authorityEffect: 'none',
    };
    this.descriptorsById = descriptorsById;
  }

  static from(input: RuntimeCapabilityIndexSnapshot): RuntimeCapabilityIndex {
    return new RuntimeCapabilityIndex(input);
  }

  descriptor(id: string): RuntimeCapabilityDescriptorSnapshot | undefined {
    const descriptor = this.descriptorsById.get(id);
    return descriptor ? descriptorSnapshotFrom(descriptor) : undefined;
  }

  snapshot(): RuntimeCapabilityIndexSnapshot {
    return {
      indexDigest: this.value.indexDigest,
      sourceRevision: this.value.sourceRevision,
      descriptors: this.value.descriptors.map(descriptorSnapshotFrom),
      authorityEffect: 'none',
    };
  }
}

function descriptorSnapshotFrom(
  input: RuntimeCapabilityDescriptorSnapshot,
): RuntimeCapabilityDescriptorSnapshot {
  if (!RUNTIME_CAPABILITY_KINDS.some(kind => kind === input.kind)) {
    throw new Error(`unsupported runtime capability kind: ${String(input.kind)}`);
  }
  if (!isRuntimeDisclosureLevel(input.maxDisclosureLevel)) {
    throw new Error(`unsupported runtime disclosure level: ${String(input.maxDisclosureLevel)}`);
  }
  if (!Number.isSafeInteger(input.estimatedBodyTokens) || input.estimatedBodyTokens < 0) {
    throw new Error('estimated body tokens must be a non-negative safe integer');
  }
  if (input.maxDisclosureLevel === 'body' && input.estimatedBodyTokens === 0) {
    throw new Error('body-capable descriptors require a positive token estimate');
  }

  return {
    id: requiredText(input.id, 'descriptor id', MAX_DESCRIPTOR_ID_CHARS),
    kind: input.kind,
    name: requiredText(input.name, 'descriptor name', MAX_DESCRIPTOR_NAME_CHARS),
    summary: requiredText(input.summary, 'descriptor summary', MAX_DESCRIPTOR_SUMMARY_CHARS),
    tags: uniqueText(input.tags),
    sourceRef: requiredText(input.sourceRef, 'source ref', MAX_SOURCE_REF_CHARS),
    sourceDigest: requiredText(input.sourceDigest, 'source digest', MAX_SOURCE_DIGEST_CHARS),
    maxDisclosureLevel: input.maxDisclosureLevel,
    estimatedBodyTokens: input.estimatedBodyTokens,
    authorityEffect: 'none',
  };
}

function requiredText(value: string, label: string, maxChars: number): string {
  const normalized = value.trim();
  if (!normalized) throw new Error(`${label} must not be empty`);
  if (normalized.length > maxChars) throw new Error(`${label} exceeds ${maxChars} characters`);
  return normalized;
}

function uniqueText(values: readonly string[]): readonly string[] {
  if (values.length > MAX_DESCRIPTOR_TAGS) {
    throw new Error(`descriptor tags exceed ${MAX_DESCRIPTOR_TAGS} items`);
  }
  const unique = new Set<string>();
  for (const value of values) {
    const normalized = value.trim();
    if (!normalized) continue;
    if (normalized.length > MAX_DESCRIPTOR_TAG_CHARS) {
      throw new Error(`descriptor tag exceeds ${MAX_DESCRIPTOR_TAG_CHARS} characters`);
    }
    unique.add(normalized);
  }
  return [...unique];
}
