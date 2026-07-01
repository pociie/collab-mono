export type ToolRecommendationCapability =
  | 'web.fetch'
  | 'browser.fetch'
  | 'browser.open'
  | 'git'
  | 'github'
  | 'node'
  | 'python'
  | 'ai.runtime'
  | 'local.command';

export type ToolRecommendationEvidenceSource =
  | 'message_url'
  | 'tool_descriptor'
  | 'lightrag'
  | 'routing_knowledge'
  | 'runtime_policy';

export interface ToolCapabilityRecommendationEvidence {
  readonly capability: ToolRecommendationCapability;
  readonly target?: string;
  readonly source: ToolRecommendationEvidenceSource;
  readonly confidence: number;
  readonly reason: string;
}

export interface ToolRecommendationPlanItem {
  readonly capability: ToolRecommendationCapability;
  readonly target: string;
  readonly reason: string;
}

export interface ToolRecommendationSelectionSnapshot {
  readonly items: readonly ToolRecommendationPlanItem[];
  readonly itemCount: number;
}

export interface ToolRecommendationPolicySource {
  readonly webSearch?: 'disabled' | 'allowed';
  readonly browserFetch?: 'disabled' | 'allowed';
}

export class PublicToolTarget {
  private constructor(private readonly targetValue: string) {}

  static from(rawTarget: string): PublicToolTarget | undefined {
    const target = removeTrailingPunctuation(rawTarget);
    if (!PublicToolTarget.accepts(target)) return undefined;
    return new PublicToolTarget(target);
  }

  value(): string {
    return this.targetValue;
  }

  private static accepts(target: string): boolean {
    try {
      const parsed = new URL(target);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }
}

export class ToolRecommendationRequestText {
  private constructor(private readonly textValue: string) {}

  static from(text: string): ToolRecommendationRequestText {
    return new ToolRecommendationRequestText(text);
  }

  publicUrlTargets(input?: {
    readonly limit?: number;
  }): readonly string[] {
    const limit = input?.limit ?? 3;
    return uniqueUrls(this.publicUrlMatches())
      .slice(0, limit);
  }

  publicUrlRecommendationEvidence(input?: {
    readonly limit?: number;
  }): readonly ToolCapabilityRecommendationEvidence[] {
    return this.publicUrlTargets(input).map(url => ({
      capability: 'web.fetch',
      target: url,
      source: 'message_url',
      confidence: 0.72,
      reason: '사용자 요청에 공개 웹 URL이 포함되어 있습니다.',
    }));
  }

  private urlMatches(): readonly string[] {
    return this.textValue.match(/https?:\/\/[^\s<>)"'`]+/g) ?? [];
  }

  private publicUrlMatches(): readonly string[] {
    return this.urlMatches()
      .map(rawTarget => PublicToolTarget.from(rawTarget)?.value())
      .filter((target): target is string => target !== undefined);
  }
}

export class ToolRecommendationPolicyAllowance {
  private constructor(private readonly allowedCapabilitiesValue: readonly ToolRecommendationCapability[]) {}

  static from(policy: ToolRecommendationPolicySource): ToolRecommendationPolicyAllowance {
    const allowedCapabilities: ToolRecommendationCapability[] = [];

    if (allowsWebRecommendation(policy)) {
      allowedCapabilities.push('web.fetch');
    }

    if (allowsBrowserRecommendation(policy)) {
      allowedCapabilities.push('browser.fetch');
    }

    return new ToolRecommendationPolicyAllowance(allowedCapabilities);
  }

  allowedCapabilities(): readonly ToolRecommendationCapability[] {
    return [...this.allowedCapabilitiesValue];
  }
}

export class ToolRecommendationSelection {
  private constructor(private readonly itemsValue: readonly ToolRecommendationPlanItem[]) {}

  static from(items: readonly ToolRecommendationPlanItem[]): ToolRecommendationSelection {
    return new ToolRecommendationSelection(items.map(clonePlanItem));
  }

  isEmpty(): boolean {
    return this.itemsValue.length === 0;
  }

  itemCount(): number {
    return this.itemsValue.length;
  }

  items(): readonly ToolRecommendationPlanItem[] {
    return this.itemsValue.map(clonePlanItem);
  }

  snapshot(): ToolRecommendationSelectionSnapshot {
    return {
      items: this.items(),
      itemCount: this.itemCount(),
    };
  }
}

export class ToolCapabilityRecommendationSet {
  private constructor(private readonly evidenceValue: readonly ToolCapabilityRecommendationEvidence[]) {}

  static from(evidence?: readonly ToolCapabilityRecommendationEvidence[]): ToolCapabilityRecommendationSet {
    return new ToolCapabilityRecommendationSet(
      (evidence ?? []).map(cloneEvidence),
    );
  }

  withEvidence(
    evidence?: readonly ToolCapabilityRecommendationEvidence[],
  ): ToolCapabilityRecommendationSet {
    return ToolCapabilityRecommendationSet.from([
      ...this.evidenceValue,
      ...(evidence ?? []),
    ]);
  }

  select(input: {
    readonly allowedCapabilities: readonly ToolRecommendationCapability[];
    readonly minimumConfidence?: number;
  }): ToolRecommendationSelection {
    const minimumConfidence = input.minimumConfidence ?? 0.5;
    const allowed = new Set<ToolRecommendationCapability>(input.allowedCapabilities);
    const selected: ToolRecommendationPlanItem[] = [];
    const seen = new Set<string>();

    for (const evidence of this.evidenceValue) {
      if (!this.canSelectEvidence({
        evidence,
        allowed,
        minimumConfidence,
      })) continue;

      const item = {
        capability: evidence.capability,
        target: evidence.target as string,
        reason: evidence.reason,
      };
      const key = this.selectionKey(item);

      if (seen.has(key)) continue;

      seen.add(key);
      selected.push(item);
    }

    return ToolRecommendationSelection.from(selected);
  }

  evidence(): readonly ToolCapabilityRecommendationEvidence[] {
    return this.evidenceValue.map(cloneEvidence);
  }

  private selectionKey(item: ToolRecommendationPlanItem): string {
    return `${item.capability}:${item.target}`;
  }

  private canSelectEvidence(input: {
    readonly evidence: ToolCapabilityRecommendationEvidence;
    readonly allowed: ReadonlySet<ToolRecommendationCapability>;
    readonly minimumConfidence: number;
  }): boolean {
    return input.allowed.has(input.evidence.capability) &&
      input.evidence.confidence >= input.minimumConfidence &&
      this.hasSelectableTarget(input.evidence);
  }

  private hasSelectableTarget(evidence: ToolCapabilityRecommendationEvidence): evidence is ToolCapabilityRecommendationEvidence & {
    readonly target: string;
  } {
    return evidence.target !== undefined && PublicToolTarget.from(evidence.target) !== undefined;
  }
}

export function isPublicToolTarget(target: string): boolean {
  return PublicToolTarget.from(target) !== undefined;
}

const cloneEvidence = (
  evidence: ToolCapabilityRecommendationEvidence,
): ToolCapabilityRecommendationEvidence => ({
  ...evidence,
});

const clonePlanItem = (item: ToolRecommendationPlanItem): ToolRecommendationPlanItem => ({
  ...item,
});

function uniqueUrls(urls: readonly string[]): string[] {
  return [...new Set(urls)];
}

function removeTrailingPunctuation(value: string): string {
  return value.replace(/[.,;!?]+$/, '');
}

const allowsWebRecommendation = (policy: ToolRecommendationPolicySource): boolean =>
  policy.webSearch === 'allowed';

const allowsBrowserRecommendation = (policy: ToolRecommendationPolicySource): boolean =>
  policy.browserFetch === 'allowed';
