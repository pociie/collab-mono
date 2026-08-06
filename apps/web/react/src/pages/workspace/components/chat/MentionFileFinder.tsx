'use client';

import { useEffect, useRef } from 'react';
import type { MentionGroup, MentionItem } from './use-mention-search';
import styles from '@/pages/workspace/workspace.module.css';

interface MentionFileFinderProps {
  groups: MentionGroup[];
  activeIndex: number;
  onHover: (index: number) => void;
  onSelect: (item: MentionItem) => void;
}

function iconFor(item: MentionItem): string {
  if (item.kind === 'mission-doc') return '📋';
  if (item.kind === 'connect-prompt') return '🔗';
  if (item.kind === 'chat-context') return '💬';
  if (item.kind === 'git-diff') return 'Δ';
  if (item.kind === 'workspace-directory') return '📁';
  if (item.kind === 'recent-file') return '🕘';
  return '📄';
}

export function MentionFileFinder({
  groups,
  activeIndex,
  onHover,
  onSelect,
}: MentionFileFinderProps) {
  let runningIndex = -1;
  const activeItemRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  return (
    <div className={styles.mentionPopover}>
      <div className={styles.mentionHint}>입력한 문자와 일치하는 파일을 실시간으로 검색합니다.</div>
      <div className={styles.mentionScroll}>
        {groups.length === 0 && <div className={styles.mentionEmpty}>일치하는 항목이 없습니다</div>}
        {groups.map(group => (
          <div key={group.label} className={styles.mentionGroup}>
            <div className={styles.mentionGroupLabel}>{group.label}</div>
            {group.items.map(item => {
              runningIndex += 1;
              const isActive = runningIndex === activeIndex;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={styles.mentionItem}
                  ref={isActive ? activeItemRef : undefined}
                  data-active={isActive ? 'true' : 'false'}
                  data-kind={item.kind}
                  onMouseEnter={() => onHover(runningIndex)}
                  onClick={() => onSelect(item)}
                >
                  <span className={styles.mentionItemIcon}>{iconFor(item)}</span>
                  <span className={styles.mentionItemBody}>
                    <span className={styles.mentionItemLabel}>
                      {item.label}
                      {item.sourceId && (
                        <span className={styles.mentionItemSource}>#{item.sourceId.slice(-6)}</span>
                      )}
                    </span>
                    <span className={styles.mentionItemSubtitle}>{item.subtitle}</span>
                    {item.summary && (
                      <span className={styles.mentionItemSummary}>{item.summary}</span>
                    )}
                  </span>
                  {item.badge && <span className={styles.mentionItemBadge}>{item.badge}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className={styles.mentionFooter}>
        <span>↑↓ 이동</span>
        <span>Enter 선택</span>
        <span>Esc 닫기</span>
      </div>
    </div>
  );
}
