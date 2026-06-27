export type AnchorTarget = 'document-block' | 'chat-message';

export type AnchorContext = {
  target: AnchorTarget;
  targetId: string;
  excerpt: string;
  headingPath?: string[];
  authorId?: string;
  capturedAt: Date;
};

/** 앵커 맥락 캡처 — 원본이 이후 변경되어도 이 시점의 맥락이 보존됨 */
export const anchorCaptured = (
  target: AnchorTarget,
  targetId: string,
  excerpt: string,
  options?: { headingPath?: string[]; authorId?: string },
): AnchorContext => ({
  target,
  targetId,
  excerpt,
  headingPath: options?.headingPath,
  authorId:    options?.authorId,
  capturedAt: new Date(),
});

/** UI 표시용 한 줄 요약 */
export const describeAnchor = (anchor: AnchorContext): string => {
  const path = anchor.headingPath?.join(' > ') ?? '';
  const excerpt = anchor.excerpt.length > 40
    ? anchor.excerpt.slice(0, 40) + '...'
    : anchor.excerpt;
  return path ? `${path} > '${excerpt}'` : `'${excerpt}'`;
};

/** 두 앵커가 동일한 대상을 가리키는지 */
export const isSameAnchor = (a: AnchorContext, b: AnchorContext): boolean =>
  a.target === b.target && a.targetId === b.targetId;
