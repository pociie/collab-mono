export type AnchorTarget = 'document-block' | 'chat-message';

export type AnchorContext = {
  target: AnchorTarget;
  targetId: string;
  excerpt: string;
  headingPath?: string[];
  authorId?: string;
  capturedAt: Date;
};

export class Anchor {
  private constructor(private readonly context: AnchorContext) {}

  static capture(
    target: AnchorTarget,
    targetId: string,
    excerpt: string,
    options?: { headingPath?: string[]; authorId?: string },
  ): Anchor {
    return new Anchor({
      target,
      targetId,
      excerpt,
      headingPath: options?.headingPath ? [...options.headingPath] : undefined,
      authorId: options?.authorId,
      capturedAt: new Date(),
    });
  }

  static fromSnapshot(context: AnchorContext): Anchor {
    return new Anchor({
      ...context,
      headingPath: context.headingPath ? [...context.headingPath] : undefined,
      capturedAt: new Date(context.capturedAt),
    });
  }

  describe(): string {
    const path = this.context.headingPath?.join(' > ') ?? '';
    const excerpt = this.context.excerpt.length > 40
      ? this.context.excerpt.slice(0, 40) + '...'
      : this.context.excerpt;
    return path ? `${path} > '${excerpt}'` : `'${excerpt}'`;
  }

  sameTargetAs(other: Anchor): boolean {
    const otherContext = other.toSnapshot();
    return this.context.target === otherContext.target && this.context.targetId === otherContext.targetId;
  }

  toSnapshot(): AnchorContext {
    return {
      ...this.context,
      headingPath: this.context.headingPath ? [...this.context.headingPath] : undefined,
      capturedAt: new Date(this.context.capturedAt),
    };
  }
}

/** 앵커 맥락 캡처 — 원본이 이후 변경되어도 이 시점의 맥락이 보존됨 */
export const anchorCaptured = (
  target: AnchorTarget,
  targetId: string,
  excerpt: string,
  options?: { headingPath?: string[]; authorId?: string },
): AnchorContext => Anchor.capture(target, targetId, excerpt, options).toSnapshot();

/** UI 표시용 한 줄 요약 */
export const describeAnchor = (anchor: AnchorContext): string => {
  return Anchor.fromSnapshot(anchor).describe();
};

/** 두 앵커가 동일한 대상을 가리키는지 */
export const isSameAnchor = (a: AnchorContext, b: AnchorContext): boolean =>
  Anchor.fromSnapshot(a).sameTargetAs(Anchor.fromSnapshot(b));
