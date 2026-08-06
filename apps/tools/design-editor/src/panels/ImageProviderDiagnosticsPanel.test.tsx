import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ImageProviderDiagnosticsPanel } from './ImageProviderDiagnosticsPanel';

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

describe('ImageProviderDiagnosticsPanel', () => {
  it('renders allowlisted readiness and aggregate ledger values without credentials', async () => {
    await act(async () => {
      root.render(
        <ImageProviderDiagnosticsPanel
          diagnostics={{
            schemaVersion: 'design-editor/image-provider-diagnostics/v1',
            generatedAt: '2026-07-27T00:00:00.000Z',
            aggregateReadiness: 'ready',
            generator: {
              readiness: 'ready',
              code: 'ready',
              providerId: 'openai-images',
              modelId: 'image-model',
              credential: 'configured',
              unit: 'generator-candidate',
              currency: 'USD',
              unitCostMinor: 2,
              unitLimit: 12,
              supportsAbort: true,
            },
            critic: {
              readiness: 'ready',
              code: 'ready',
              providerId: 'openai-responses-vision',
              modelId: 'critic-model',
              credential: 'configured',
              unit: 'vision-critic-evaluation',
              currency: 'USD',
              unitCostMinor: 3,
              unitLimit: 12,
              supportsAbort: true,
            },
            governance: {
              readiness: 'ready',
              maxCostMinor: 100,
              generatorQuotaUnits: 12,
              criticQuotaUnits: 12,
              reservedMinorUnits: 20,
              settledMinorUnits: 5,
              consumedGeneratorUnits: 1,
              consumedCriticUnits: 1,
            },
            redaction: {
              credentialValuesExposed: false,
              environmentDumpExposed: false,
              authorizationHeadersExposed: false,
            },
          }}
        />,
      );
    });

    expect(host.textContent).toContain('통합 준비 상태: 준비됨');
    expect(host.textContent).toContain('생성기 1/12 · critic 1/12');
    expect(host.textContent).toContain('예약 20/100 · 정산 5');
    expect(host.textContent).not.toContain('sk-phase25-sentinel');
    expect(host.textContent).not.toContain('Bearer');
    expect(host.querySelector('[role="status"]')).not.toBeNull();
  });

  it('shows a safe remediation when image generation is not configured', async () => {
    await act(async () => {
      root.render(
        <ImageProviderDiagnosticsPanel
          diagnostics={{
            schemaVersion: 'design-editor/image-provider-diagnostics/v1',
            generatedAt: '2026-07-27T00:00:00.000Z',
            aggregateReadiness: 'incomplete',
            generator: {
              readiness: 'incomplete',
              code: 'credential-missing',
              providerId: 'openai-images',
              credential: 'missing',
              unit: 'generator-candidate',
              currency: 'USD',
              supportsAbort: true,
            },
            critic: {
              readiness: 'disabled',
              code: 'provider-not-selected',
              providerId: 'openai-responses-vision',
              credential: 'missing',
              unit: 'vision-critic-evaluation',
              currency: 'USD',
              supportsAbort: true,
            },
            governance: { readiness: 'incomplete' },
            redaction: {
              credentialValuesExposed: false,
              environmentDumpExposed: false,
              authorizationHeadersExposed: false,
            },
          }}
        />,
      );
    });

    expect(host.textContent).toContain('React 모델 연결');
    expect(host.textContent).toContain('Images HTTP capability');
    expect(host.textContent).toContain('값 자체는 이 화면에 표시되지 않습니다.');
    expect(host.textContent).not.toContain('OPENAI_API_KEY');
    expect(host.querySelector('.diagnostic-remediation')).not.toBeNull();
  });
});
