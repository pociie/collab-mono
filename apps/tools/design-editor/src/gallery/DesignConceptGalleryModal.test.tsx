import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiDesignVariant } from '../mcp/toolTypes';
import { DesignConceptGalleryModal } from './DesignConceptGalleryModal';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value() {
        this.setAttribute('open', '');
      },
    },
    close: {
      configurable: true,
      value() {
        this.removeAttribute('open');
      },
    },
  });
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

function executableVariant(id: string, title: string): AiDesignVariant {
  return {
    id,
    requestId: `request-${id}`,
    title,
    summary: `${title} summary`,
    targetNodeId: 'runtime-static-correlation',
    targetSelector: "[data-component='runtime-static-correlation']",
    operations: [
      { kind: 'css-variable', name: '--runtime-correlation-grid-opacity', value: '0.5' },
    ],
    status: 'generated',
    source: 'provider',
    sourceApplyAllowed: false,
    approvalRequired: true,
    preservesRuntimeData: true,
    createdAt: '2026-08-05T00:00:00.000Z',
  };
}

describe('DesignConceptGalleryModal image generation controls', () => {
  it('freezes the baseline and terminal comparison set while restoring preview in place', async () => {
    const onRestoreBaseline = vi.fn();
    const firstVariant = executableVariant('variant-first', 'Frozen first direction');
    await act(async () => {
      root.render(
        <DesignConceptGalleryModal
          open
          executableVariants={[firstVariant]}
          imageConcepts={[]}
          generationState="completed"
          previewActive
          activePreviewItemId={firstVariant.id}
          comparisonBaseline={{
            targetId: 'correlation-chart',
            targetLabel: 'Correlation graph before comparison',
            targetSelector: "[data-component='runtime-static-correlation']",
            targetKind: 'chart',
            artifactRevision: 7,
          }}
          onClose={() => undefined}
          onRestoreBaseline={onRestoreBaseline}
        />,
      );
    });

    expect(document.body.textContent).toContain('Frozen baseline');
    expect(document.body.textContent).toContain('Correlation graph before comparison');
    expect(document.body.textContent).toContain('artifact revision 7');
    expect(document.body.textContent).toContain('고정된 비교 결과 1개');
    expect(document.body.textContent).toContain('Frozen first direction');

    await act(async () => {
      root.render(
        <DesignConceptGalleryModal
          open
          executableVariants={[
            firstVariant,
            executableVariant('variant-late', 'Late mutable direction'),
          ]}
          imageConcepts={[]}
          generationState="completed"
          previewActive
          activePreviewItemId={firstVariant.id}
          comparisonBaseline={{
            targetId: 'correlation-chart',
            targetLabel: 'Mutable target that must not replace the baseline',
            targetSelector: "[data-component='runtime-static-correlation']",
            targetKind: 'container',
            artifactRevision: 8,
            runtimeStateHash: `sha256:${'a'.repeat(64)}`,
            runtimeBaselineCapturedAt: '2026-08-05T00:00:01.000Z',
            runtimeOperationCount: 1,
            runtimeRendererStateRevision: 4,
          }}
          onClose={() => undefined}
          onRestoreBaseline={onRestoreBaseline}
        />,
      );
    });

    expect(document.body.textContent).toContain('Correlation graph before comparison');
    expect(document.body.textContent).not.toContain('Mutable target that must not replace');
    expect(document.body.textContent).not.toContain('Late mutable direction');
    expect(document.body.textContent).toContain('고정된 비교 결과 1개');
    expect(
      document.querySelector('[data-runtime-baseline-receipt="content-addressed"]')?.textContent,
    ).toContain('sha256:aaaaaaaaaaaaaaaaa');

    await act(async () => {
      root.render(
        <DesignConceptGalleryModal
          open={false}
          retainComparisonSession
          executableVariants={[
            firstVariant,
            executableVariant('variant-late', 'Late mutable direction'),
          ]}
          imageConcepts={[]}
          generationState="completed"
          previewActive
          activePreviewItemId={firstVariant.id}
          comparisonBaseline={{
            targetLabel: 'Mutable target that must not replace the baseline',
            artifactRevision: 8,
          }}
          onClose={() => undefined}
          onRestoreBaseline={onRestoreBaseline}
        />,
      );
    });
    await act(async () => {
      root.render(
        <DesignConceptGalleryModal
          open
          retainComparisonSession
          executableVariants={[
            firstVariant,
            executableVariant('variant-late', 'Late mutable direction'),
          ]}
          imageConcepts={[]}
          generationState="completed"
          previewActive
          activePreviewItemId={firstVariant.id}
          comparisonBaseline={{
            targetLabel: 'Mutable target that must not replace the baseline',
            artifactRevision: 8,
          }}
          onClose={() => undefined}
          onRestoreBaseline={onRestoreBaseline}
        />,
      );
    });

    expect(document.body.textContent).toContain('Correlation graph before comparison');
    expect(document.body.textContent).not.toContain('Mutable target that must not replace');
    expect(document.body.textContent).not.toContain('Late mutable direction');
    expect(document.body.textContent).toContain('고정된 비교 결과 1개');

    const restore = [...document.querySelectorAll('button')].find(
      button => button.textContent?.trim() === '비교 기준선 복원',
    );
    expect(restore).toBeInstanceOf(HTMLButtonElement);
    expect((restore as HTMLButtonElement).disabled).toBe(false);
    await act(async () => restore?.click());
    expect(onRestoreBaseline).toHaveBeenCalledTimes(1);
    expect(document.querySelector('dialog[open]')).toBeInstanceOf(HTMLDialogElement);
  });

  it('renders a provider image in the card and offers reversible replacement for an image target', async () => {
    const onPreviewReference = vi.fn();
    await act(async () => {
      root.render(
        <DesignConceptGalleryModal
          open
          executableVariants={[]}
          imageConcepts={[
            {
              kind: 'image-concept',
              id: 'concept-provider',
              directionId: 'direction-a',
              title: 'Generated illustration',
              rationale: 'A generated replacement candidate.',
              altDescription: 'Generated interface illustration.',
              artifactRef: 'image-concepts/concept-provider.png',
              mimeType: 'image/png',
              width: 1536,
              height: 1024,
              aspectRatio: '3:2',
              contentHash: `sha256:${'a'.repeat(64)}`,
              origin: {
                kind: 'provider',
                providerId: 'openai-images',
                modelId: 'image-model',
                promptProfileVersion: 'design-editor/image-concept-prompt/v3',
              },
              executable: false,
              sourceApplyAllowed: false,
            },
          ]}
          generationState="completed"
          onClose={() => undefined}
          resolveImageSource={() => '/api/design-assets?conceptId=concept-provider'}
          referencePreviewAvailable
          onPreviewReference={onPreviewReference}
        />,
      );
    });

    const image = document.querySelector('.design-concept-card__preview img');
    expect(image).toBeInstanceOf(HTMLImageElement);
    expect(image?.getAttribute('src')).toContain('/api/design-assets');
    const preview = [...document.querySelectorAll('button')].find(
      button => button.textContent?.trim() === '현재 이미지에 미리보기',
    );
    await act(async () => preview?.click());
    expect(onPreviewReference).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'concept-provider' }),
    );
  });

  it('turns an asset load failure into an explicit non-selectable state with a retry', async () => {
    await act(async () => {
      root.render(
        <DesignConceptGalleryModal
          open
          executableVariants={[]}
          imageConcepts={[
            {
              kind: 'image-concept',
              id: 'concept-broken',
              directionId: 'direction-a',
              title: 'Broken generated illustration',
              rationale: 'The asset resolver rejects this image.',
              altDescription: 'A generated interface illustration that failed to load.',
              artifactRef: 'image-concepts/concept-broken.png',
              mimeType: 'image/png',
              width: 1536,
              height: 1024,
              aspectRatio: '3:2',
              contentHash: `sha256:${'b'.repeat(64)}`,
              origin: {
                kind: 'provider',
                providerId: 'openai-images',
                modelId: 'gpt-image-2',
                promptProfileVersion: 'design-editor/image-concept-prompt/v3',
              },
              executable: false,
              sourceApplyAllowed: false,
            },
          ]}
          generationState="completed"
          onClose={() => undefined}
          resolveImageSource={() => '/api/design-assets?conceptId=concept-broken'}
          referencePreviewAvailable
        />,
      );
    });

    const cardImage = document.querySelector('.design-concept-card__preview img');
    expect(cardImage).toBeInstanceOf(HTMLImageElement);
    await act(async () => cardImage?.dispatchEvent(new Event('error')));

    expect(document.body.textContent).toContain('이미지 자산을 불러오지 못했습니다.');
    expect(document.body.textContent).toContain('IMAGE ERROR');
    const preview = [...document.querySelectorAll('button')].find(
      button => button.textContent?.trim() === '현재 이미지에 미리보기',
    ) as HTMLButtonElement | undefined;
    const select = [...document.querySelectorAll('button')].find(
      button => button.textContent?.trim() === '작업 참고로 선택',
    ) as HTMLButtonElement | undefined;
    expect(preview?.disabled).toBe(true);
    expect(select?.disabled).toBe(true);

    const retry = [...document.querySelectorAll('button')].find(
      button => button.textContent?.trim() === '이미지 다시 불러오기',
    );
    await act(async () => retry?.click());
    expect(document.querySelector('.design-concept-card__preview img')).toBeInstanceOf(
      HTMLImageElement,
    );
  });

  it('starts an executable placement in keyboard mode without synthesizing a pointer drag', async () => {
    const onStartPlacement = vi.fn();
    await act(async () => {
      root.render(
        <DesignConceptGalleryModal
          open
          executableVariants={[
            {
              id: 'variant-keyboard',
              requestId: 'request-keyboard',
              title: 'Keyboard grid focus',
              summary: 'Adjust the registered graph grid.',
              targetNodeId: 'runtime-static-correlation',
              targetSelector: "[data-component='runtime-static-correlation']",
              operations: [
                {
                  kind: 'css-variable',
                  name: '--correlation-chart-grid-opacity',
                  value: '0.6',
                },
              ],
              status: 'generated',
              source: 'provider',
              sourceApplyAllowed: false,
              approvalRequired: true,
              preservesRuntimeData: true,
              createdAt: '2026-07-27T00:00:00.000Z',
              validation: {
                profileVersion: 'design-editor/provider-control-safety/v1',
                targetNodeId: 'runtime-static-correlation',
                targetSelector: "[data-component='runtime-static-correlation']",
                controlIds: ['correlation-chart-grid-opacity'],
              },
            },
          ]}
          imageConcepts={[]}
          generationState="completed"
          onClose={() => undefined}
          onStartPlacement={onStartPlacement}
        />,
      );
    });

    const placement = [...document.querySelectorAll('button')].find(
      button => button.textContent?.trim() === '드래그해 배치',
    );
    expect(placement).toBeInstanceOf(HTMLButtonElement);
    await act(async () => placement?.click());

    expect(onStartPlacement).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'variant-keyboard' }),
      { clientX: 0, clientY: 0 },
      'keyboard',
    );
  });

  it('exposes an accessible cancel action only while the image channel is generating', async () => {
    const onCancel = vi.fn();
    await act(async () => {
      root.render(
        <DesignConceptGalleryModal
          open
          executableVariants={[]}
          imageConcepts={[]}
          generationState="generating"
          generationChannels={{
            executable: { state: 'completed' },
            image: { state: 'generating' },
          }}
          onClose={() => undefined}
          onCancelImageGeneration={onCancel}
        />,
      );
    });

    const cancel = [...document.querySelectorAll('button')].find(
      button => button.textContent?.trim() === '이미지 생성 취소',
    );
    expect(cancel).toBeInstanceOf(HTMLButtonElement);
    await act(async () => cancel?.click());
    expect(onCancel).toHaveBeenCalledTimes(1);

    await act(async () => {
      root.render(
        <DesignConceptGalleryModal
          open
          executableVariants={[]}
          imageConcepts={[]}
          generationState="cancelled"
          generationChannels={{
            executable: { state: 'completed' },
            image: { state: 'cancelled' },
          }}
          onClose={() => undefined}
          onCancelImageGeneration={onCancel}
        />,
      );
    });
    expect(document.body.textContent).not.toContain('이미지 생성 취소');
  });

  it('announces and disables a cancellation request in progress', async () => {
    await act(async () => {
      root.render(
        <DesignConceptGalleryModal
          open
          executableVariants={[]}
          imageConcepts={[]}
          generationState="generating"
          onClose={() => undefined}
          onCancelImageGeneration={() => undefined}
          imageCancellationPending
          imageGenerationMetrics={{
            initialCandidateCount: 4,
            regeneratedCandidateCount: 1,
            regenerationRounds: 1,
            providerCandidateDispatchCount: 5,
            qualityEvaluatedCandidateCount: 5,
            qualityRejectedCandidateCount: 1,
            qualityCritiqueFailureCount: 0,
          }}
        />,
      );
    });

    const pending = [...document.querySelectorAll('button')].find(
      button => button.textContent?.trim() === '취소 요청 중…',
    );
    expect(pending).toBeInstanceOf(HTMLButtonElement);
    expect((pending as HTMLButtonElement).disabled).toBe(true);
    expect(document.body.textContent).toContain('누락 시안 1개를 1회 제한 재생성');
    expect(document.body.textContent).toContain('이미지 품질 평가 5개');
    expect(document.body.textContent).toContain('저품질 시안 1개 제외');
  });

  it('shows durable provider and settlement uncertainty after cancellation', async () => {
    await act(async () => {
      root.render(
        <DesignConceptGalleryModal
          open
          executableVariants={[]}
          imageConcepts={[]}
          generationState="cancelled"
          onClose={() => undefined}
          imageCancellationEvidence={{
            reason: 'cancelled-by-design-editor-user',
            requestedAt: '2026-08-05T00:00:00.000Z',
            origin: 'user',
            runtimeAbortObserved: true,
            providerCompletion: 'uncertain-after-abort',
            settlement: 'settled-observed-units',
          }}
        />,
      );
    });

    expect(document.querySelector('[data-image-cancellation-evidence="true"]')).not.toBeNull();
    expect(document.body.textContent).toContain('취소 기록 · 사용자 요청');
    expect(document.body.textContent).toContain('provider 중단 후 완료 여부 불확실');
    expect(document.body.textContent).toContain('관찰된 단위만 정산');
  });

  it('shows the accepted visual-quality evidence for a reference concept', async () => {
    await act(async () => {
      root.render(
        <DesignConceptGalleryModal
          open
          executableVariants={[]}
          imageConcepts={[
            {
              kind: 'image-concept',
              id: 'concept-a',
              directionId: 'direction-a',
              title: 'Heatmap concept',
              rationale: 'Emphasize correlation density.',
              altDescription: 'A correlation heatmap concept.',
              artifactRef: 'image-concepts/concept-a.png',
              mimeType: 'image/png',
              width: 1280,
              height: 800,
              aspectRatio: '16:10',
              contentHash: `sha256:${'a'.repeat(64)}`,
              critique: {
                profileVersion: 'design-editor/image-concept-critic/v1',
                semanticFingerprint: `sha256:${'b'.repeat(64)}`,
                deduplicationDisposition: 'accepted',
                quality: {
                  profileVersion: 'design-editor/image-quality-critic/v1',
                  providerId: 'quality-provider',
                  modelId: 'quality-model',
                  scores: {
                    requestFit: 86,
                    visualDistinctiveness: 82,
                    legibility: 78,
                    accessibility: 74,
                    dataFidelity: 90,
                    implementationFeasibility: 70,
                  },
                  overallScore: 82,
                  disposition: 'accepted',
                  rejectedCriteria: [],
                  findings: ['상관관계 밀도와 범례가 명확합니다.'],
                  regenerationGuidance: '현재 데이터 계층을 유지합니다.',
                  evaluatedAt: '2026-07-27T00:00:00.000Z',
                },
              },
              origin: {
                kind: 'provider',
                providerId: 'image-provider',
                modelId: 'image-model',
                promptProfileVersion: 'design-editor/image-concept-prompt/v1',
              },
              executable: false,
              sourceApplyAllowed: false,
            },
          ]}
          generationState="completed"
          onClose={() => undefined}
        />,
      );
    });

    expect(document.body.textContent).toContain('이미지 품질 평가 82/100');
    expect(document.body.textContent).toContain('데이터 충실도 90');
    expect(document.body.textContent).toContain('상관관계 밀도와 범례가 명확합니다.');
  });

  it('labels provider executable variants correctly and explains adaptive direction evidence', async () => {
    await act(async () => {
      root.render(
        <DesignConceptGalleryModal
          open
          executableVariants={[
            {
              id: 'variant-a',
              requestId: 'request-a',
              directionId: 'direction-distribution',
              directionFamily: 'core',
              title: 'Distribution focus',
              summary: 'Preserve points and clarify their distribution.',
              targetNodeId: 'runtime-static-correlation',
              targetSelector: "[data-component='runtime-static-correlation']",
              operations: [
                { kind: 'css-variable', name: '--runtime-correlation-grid-opacity', value: '0.5' },
              ],
              status: 'generated',
              source: 'provider',
              sourceApplyAllowed: false,
              approvalRequired: true,
              preservesRuntimeData: true,
              createdAt: '2026-07-27T00:00:00.000Z',
            },
          ]}
          imageConcepts={[]}
          directions={[
            {
              id: 'direction-distribution',
              family: 'core',
              axes: ['visual-metaphor-chart-grammar'],
              hypothesis: 'Distribution should remain primary.',
              promptIntent: 'Explore position-led grammars.',
              feasibility: 'executable',
              userGoalHypothesis: 'The user may want clusters and outliers to be clearer.',
              visualGrammarCandidates: ['scatter', 'density-contour'],
              candidateAllocation: 2,
              whyThisDiffers: 'Uses position rather than mark size.',
            },
          ]}
          generationState="completed"
          onClose={() => undefined}
        />,
      );
    });

    expect(document.body.textContent).toContain('실행 가능한 provider 시안');
    expect(document.body.textContent).not.toContain('참고 이미지 · 실행 불가');
    expect(document.body.textContent).toContain('이 방향을 제안한 이유');
    expect(document.body.textContent).toContain('density-contour');
    expect(document.body.textContent).toContain('이 방향에 배정된 초기 시안 2개');
  });
});
