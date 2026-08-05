import { useEffect, useRef, useState } from 'react';

export type DesignComparisonTrayItem = {
  id: string;
  title: string;
  kind: 'style' | 'recipe' | 'image';
  state: 'preview' | 'baseline';
  targetLabel: string;
};

export function DesignComparisonTray({
  item,
  onReturnToGallery,
  onRestoreBaseline,
  onKeepPreview,
  onClose,
}: {
  item: DesignComparisonTrayItem;
  onReturnToGallery(): void;
  onRestoreBaseline(): Promise<boolean>;
  onKeepPreview(): void;
  onClose(): void | Promise<void>;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const restore = async () => {
    setRestoring(true);
    try {
      await onRestoreBaseline();
    } finally {
      setRestoring(false);
    }
  };

  return (
    <aside
      className="design-comparison-tray"
      data-preview-comparison-tray="live-canvas"
      data-state={item.state}
      aria-labelledby="design-comparison-tray-title"
    >
      <div>
        <span>Live canvas comparison</span>
        <h2 id="design-comparison-tray-title" ref={headingRef} tabIndex={-1}>
          {item.state === 'preview' ? item.title : '비교 기준선'}
        </h2>
        <p>
          {item.targetLabel} ·{' '}
          {item.state === 'preview'
            ? `${comparisonKindLabel(item.kind)} 시안을 실제 캔버스에서 확인 중`
            : '비교 시작 상태를 실제 캔버스에서 확인 중'}
        </p>
      </div>
      <div className="design-comparison-tray__actions">
        <button type="button" onClick={onReturnToGallery}>
          다른 시안 비교
        </button>
        {item.state === 'preview' ? (
          <>
            <button type="button" disabled={restoring} onClick={() => void restore()}>
              {restoring ? '기준선 복원 중…' : '비교 기준선 복원'}
            </button>
            <button type="button" onClick={onKeepPreview}>
              이 미리보기 유지
            </button>
          </>
        ) : null}
        <button type="button" onClick={() => void onClose()}>
          비교 종료
        </button>
      </div>
    </aside>
  );
}

function comparisonKindLabel(kind: DesignComparisonTrayItem['kind']): string {
  if (kind === 'recipe') return 'component recipe';
  if (kind === 'image') return '이미지';
  return 'style';
}
