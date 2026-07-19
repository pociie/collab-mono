import type {
  PromptRunContextEvidenceAttachment,
  PromptRunContextEvidenceMaterializationDecision,
  PromptRunContextEvidenceMaterializationStatus,
  PromptRunContextEvidenceSource,
  PromptRunMaterializedContextRef,
  PromptRunRoutingKnowledgeContext,
  PromptRunRoutingKnowledgeDocument,
} from './prompt-run-context-evidence-materialization-types.js';

function fileNameFromPath(path: string): string {
  return path.split('/').filter(Boolean).at(-1) ?? path;
}

function stableSourceRef(source: PromptRunContextEvidenceSource): string {
  return (source.sourceRef ?? source.path ?? source.label).replace(/[^a-zA-Z0-9._-]+/g, '-');
}

function truncateEvidence(value: string): string {
  const normalized = value.replace(/\s+/g, ' ').trim();
  return normalized.length > 1200 ? `${normalized.slice(0, 1200)}\n...(compacted evidence excerpt)` : normalized;
}

function findAttachment(
  attachments: readonly PromptRunContextEvidenceAttachment[],
  source: PromptRunContextEvidenceSource,
): PromptRunContextEvidenceAttachment | undefined {
  if (source.path) {
    const byPath = attachments.find(attachment => attachment.path === source.path);
    if (byPath) return byPath;
  }
  if (source.sourceRef) {
    const byRef = attachments.find(attachment => attachment.path === source.sourceRef || attachment.name === source.sourceRef);
    if (byRef) return byRef;
  }
  return attachments.find(attachment => attachment.name === source.label || attachment.path.endsWith(`/${source.label}`));
}

function findRoutingKnowledgeDocument(
  documents: readonly PromptRunRoutingKnowledgeDocument[],
  source: PromptRunContextEvidenceSource,
  requirementKind: string,
): PromptRunRoutingKnowledgeDocument | undefined {
  if (source.sourceRef) {
    const sourceRef = source.sourceRef;
    const byRef = documents.find(document =>
      document.id === sourceRef ||
      document.sourcePath === sourceRef ||
      document.tags.includes(sourceRef),
    );
    if (byRef) return byRef;
  }
  if (source.path) {
    const sourcePath = source.path;
    const byPath = documents.find(document => document.sourcePath === sourcePath || document.sourcePath.includes(sourcePath));
    if (byPath) return byPath;
  }
  const byRequirement = documents.find(document =>
    document.kind === requirementKind ||
    document.tags.includes(requirementKind) ||
    document.sourcePath.includes(requirementKind),
  );
  return byRequirement ?? documents[0];
}

function pathFor(
  ref: PromptRunMaterializedContextRef | undefined,
  source: PromptRunContextEvidenceSource,
): string | undefined {
  if (ref?.kind === 'workspace_file' || ref?.kind === 'workspace_directory') return ref.path;
  return source.path;
}

function compactedEvidenceExcerpt(input: {
  readonly source: PromptRunContextEvidenceSource;
  readonly document?: PromptRunRoutingKnowledgeDocument;
  readonly attachment?: PromptRunContextEvidenceAttachment;
}): string | undefined {
  if (input.document) {
    return [
      input.document.title,
      input.document.sourcePath,
      input.document.excerpt,
      input.document.policyHints.length ? `Policy hints: ${input.document.policyHints.join(', ')}` : '',
    ].filter(Boolean).join('\n');
  }
  if (input.attachment?.content) return truncateEvidence(input.attachment.content);
  const sourceLocator = input.source.path ?? input.source.sourceRef ?? input.source.collection;
  if (!sourceLocator) return undefined;
  return `${input.source.label}\n${sourceLocator}\nOriginal evidence was over budget, so this compact pointer is loaded instead of the full source.`;
}

export type PromptRunContextEvidenceSourceMaterializationStep =
  | {
      readonly kind: 'blocked';
      readonly reason: string;
    }
  | {
      readonly kind: 'materialized';
      readonly ref: PromptRunMaterializedContextRef;
      readonly reason: string;
    }
  | {
      readonly kind: 'unavailable';
      readonly reason: 'source_not_convertible';
    };

export class PromptRunContextEvidenceSourceProjection {
  private constructor(
    private readonly requirementKind: string,
    private readonly source: PromptRunContextEvidenceSource,
    private readonly attachments: readonly PromptRunContextEvidenceAttachment[],
    private readonly routingKnowledge: PromptRunRoutingKnowledgeContext | undefined,
  ) {}

  static from(input: {
    readonly requirementKind: string;
    readonly source: PromptRunContextEvidenceSource;
    readonly attachments?: readonly PromptRunContextEvidenceAttachment[];
    readonly routingKnowledge?: PromptRunRoutingKnowledgeContext;
  }): PromptRunContextEvidenceSourceProjection {
    return new PromptRunContextEvidenceSourceProjection(
      input.requirementKind,
      input.source,
      input.attachments ?? [],
      input.routingKnowledge,
    );
  }

  blockedReason(): string | undefined {
    if (this.source.policyStatus === 'blocked') return 'Source is blocked by context evidence policy.';
    if (this.source.policyStatus === 'needs_approval') return 'Source requires approval before it can be loaded.';
    return undefined;
  }

  materialize(): PromptRunMaterializedContextRef | undefined {
    const step = this.materializationStep();
    return step.kind === 'materialized' ? step.ref : undefined;
  }

  materializationStep(): PromptRunContextEvidenceSourceMaterializationStep {
    const blockedReason = this.blockedReason();
    if (blockedReason) {
      return {
        kind: 'blocked',
        reason: blockedReason,
      };
    }

    const ref = this.materializedRef();
    if (!ref) {
      return {
        kind: 'unavailable',
        reason: 'source_not_convertible',
      };
    }

    return {
      kind: 'materialized',
      ref,
      reason: this.loadedReason(),
    };
  }

  private materializedRef(): PromptRunMaterializedContextRef | undefined {
    if (this.source.budgetStatus === 'over_budget') return this.compactedRef();

    if (this.source.kind === 'workspace_file' || this.source.kind === 'metric_report') {
      if (!this.source.path) return undefined;
      return {
        kind: 'workspace_file',
        path: this.source.path,
        name: this.source.label || fileNameFromPath(this.source.path),
      };
    }

    if (this.source.kind === 'workspace_directory') {
      if (!this.source.path) return undefined;
      return {
        kind: 'workspace_directory',
        path: this.source.path,
        name: this.source.label || fileNameFromPath(this.source.path),
        role: 'context',
      };
    }

    if (this.source.kind === 'attached_file') {
      const attachment = findAttachment(this.attachments, this.source);
      if (!attachment) return undefined;
      return {
        kind: 'workspace_file',
        path: attachment.path,
        name: attachment.name || this.source.label || fileNameFromPath(attachment.path),
        ...(attachment.content ? { content: attachment.content } : {}),
      };
    }

    if (this.source.kind === 'routing_knowledge') {
      const document = findRoutingKnowledgeDocument(this.routingKnowledge?.documents ?? [], this.source, this.requirementKind);
      if (!document) return undefined;
      return {
        kind: 'mission_doc',
        id: `routing-knowledge:${document.id}`,
        label: this.source.label || document.title,
        excerpt: document.excerpt,
        body: [
          `Source: ${document.sourcePath}`,
          document.excerpt,
          document.policyHints.length ? `Policy hints: ${document.policyHints.join(', ')}` : '',
        ].filter(Boolean).join('\n\n'),
      };
    }

    if (this.source.kind === 'workspace_setting' && this.source.sourceRef) {
      return {
        kind: 'chat_message',
        id: `context-evidence:${this.requirementKind}:${stableSourceRef(this.source)}`,
        label: this.source.label,
        excerpt: this.source.sourceRef,
        content: this.source.sourceRef,
      };
    }

    return undefined;
  }

  decision(input: {
    readonly status: PromptRunContextEvidenceMaterializationStatus;
    readonly reason: string;
    readonly ref?: PromptRunMaterializedContextRef;
  }): PromptRunContextEvidenceMaterializationDecision {
    const path = pathFor(input.ref, this.source);
    return {
      requirementKind: this.requirementKind,
      sourceKind: this.source.kind,
      label: this.source.label,
      status: input.status,
      reason: input.reason,
      ...(input.ref ? { contextRefKind: input.ref.kind } : {}),
      ...(path ? { path } : {}),
      ...(this.source.sourceRef ? { sourceRef: this.source.sourceRef } : {}),
    };
  }

  loadedReason(): string {
    return this.source.budgetStatus === 'over_budget'
      ? 'Source exceeded the context budget, so a compacted evidence summary was loaded.'
      : this.source.budgetStatus === 'compact_required'
      ? 'Source was loaded and will pass through runtime context compaction.'
      : 'Source was loaded as runtime context evidence.';
  }

  private compactedRef(): PromptRunMaterializedContextRef | undefined {
    const document = this.source.kind === 'routing_knowledge'
      ? findRoutingKnowledgeDocument(this.routingKnowledge?.documents ?? [], this.source, this.requirementKind)
      : undefined;
    const attachment = this.source.kind === 'attached_file'
      ? findAttachment(this.attachments, this.source)
      : undefined;
    const excerpt = compactedEvidenceExcerpt({ source: this.source, document, attachment });
    if (!excerpt) return undefined;
    return {
      kind: 'chat_message',
      id: `context-evidence-compact:${this.requirementKind}:${stableSourceRef(this.source)}`,
      label: `Compacted evidence: ${this.source.label}`,
      excerpt,
      content: [
        `Context requirement: ${this.requirementKind}`,
        `Original source kind: ${this.source.kind}`,
        this.source.path ? `Original path: ${this.source.path}` : '',
        this.source.sourceRef ? `Original sourceRef: ${this.source.sourceRef}` : '',
        '',
        excerpt,
      ].filter(Boolean).join('\n'),
    };
  }
}
