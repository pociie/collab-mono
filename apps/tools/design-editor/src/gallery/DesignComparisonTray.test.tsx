import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DesignComparisonTray } from './DesignComparisonTray';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe('DesignComparisonTray', () => {
  it('focuses the live comparison and restores the baseline without accepting it', async () => {
    const onRestoreBaseline = vi.fn(async () => true);
    const onKeepPreview = vi.fn();
    await act(async () => {
      root.render(
        <DesignComparisonTray
          item={{
            id: 'recipe-a',
            title: 'Magnitude bubble recipe',
            kind: 'recipe',
            state: 'preview',
            targetLabel: 'Correlation graph',
          }}
          onReturnToGallery={() => undefined}
          onRestoreBaseline={onRestoreBaseline}
          onKeepPreview={onKeepPreview}
          onClose={() => undefined}
        />,
      );
    });

    expect(document.activeElement?.textContent).toContain('Magnitude bubble recipe');
    expect(document.body.textContent).toContain('실제 캔버스에서 확인 중');
    const restore = [...document.querySelectorAll('button')].find(
      button => button.textContent === '비교 기준선 복원',
    );
    await act(async () => restore?.click());
    expect(onRestoreBaseline).toHaveBeenCalledTimes(1);
    expect(onKeepPreview).not.toHaveBeenCalled();
  });

  it('shows a baseline-only tray without a preview acceptance action', async () => {
    await act(async () => {
      root.render(
        <DesignComparisonTray
          item={{
            id: 'recipe-a',
            title: 'Magnitude bubble recipe',
            kind: 'recipe',
            state: 'baseline',
            targetLabel: 'Correlation graph',
          }}
          onReturnToGallery={() => undefined}
          onRestoreBaseline={async () => true}
          onKeepPreview={() => undefined}
          onClose={() => undefined}
        />,
      );
    });

    expect(document.body.textContent).toContain('비교 기준선');
    expect(document.body.textContent).not.toContain('이 미리보기 유지');
    expect(document.body.textContent).not.toContain('비교 기준선 복원');
  });
});
