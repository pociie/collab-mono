import type { DesignImageProviderDiagnostics } from '../mcp/toolTypes';

export function ImageProviderDiagnosticsPanel({
  diagnostics,
}: {
  diagnostics?: DesignImageProviderDiagnostics;
}) {
  if (!diagnostics) {
    return (
      <section className="diagnostic-card" aria-labelledby="image-provider-diagnostics-title">
        <h3 id="image-provider-diagnostics-title">이미지 provider</h3>
        <p role="status">provider 진단 정보를 불러올 수 없습니다.</p>
      </section>
    );
  }
  return (
    <section className="diagnostic-card" aria-labelledby="image-provider-diagnostics-title">
      <h3 id="image-provider-diagnostics-title">이미지 provider</h3>
      <p role="status" aria-live="polite">
        통합 준비 상태: {readinessLabel(diagnostics.aggregateReadiness)}
      </p>
      <dl className="image-provider-diagnostics-grid">
        <ProviderReadinessRow label="이미지 생성기" provider={diagnostics.generator} />
        <ProviderReadinessRow label="비전 품질 평가" provider={diagnostics.critic} />
        <div>
          <dt>비용 장부</dt>
          <dd>
            {governanceLabel(diagnostics.governance.readiness)}
            {diagnostics.governance.maxCostMinor === undefined
              ? ''
              : ` · 예약 ${diagnostics.governance.reservedMinorUnits ?? 0}/${diagnostics.governance.maxCostMinor} · 정산 ${diagnostics.governance.settledMinorUnits ?? 0}`}
          </dd>
        </div>
        <div>
          <dt>호출 단위</dt>
          <dd>
            생성기 {diagnostics.governance.consumedGeneratorUnits ?? 0}/
            {diagnostics.governance.generatorQuotaUnits ?? 0} · critic{' '}
            {diagnostics.governance.consumedCriticUnits ?? 0}/
            {diagnostics.governance.criticQuotaUnits ?? 0}
          </dd>
        </div>
      </dl>
      {diagnostics.aggregateReadiness !== 'ready' ? (
        <p className="diagnostic-remediation" role="note">
          {readinessNextStep(diagnostics)}
        </p>
      ) : null}
      <p className="diagnostic-redaction-note">
        자격증명 값과 요청 헤더는 이 진단 화면에 노출되지 않습니다.
      </p>
    </section>
  );
}

function ProviderReadinessRow({
  label,
  provider,
}: {
  label: string;
  provider: DesignImageProviderDiagnostics['generator'];
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {readinessLabel(provider.readiness)} · {provider.code}
        {provider.modelId ? ` · ${provider.modelId}` : ''}
        {provider.unitCostMinor === undefined ? '' : ` · 단위 비용 ${provider.unitCostMinor}`}
      </dd>
    </div>
  );
}

function readinessLabel(readiness: DesignImageProviderDiagnostics['aggregateReadiness']) {
  if (readiness === 'ready') return '준비됨';
  if (readiness === 'disabled') return '사용 안 함';
  if (readiness === 'denied') return '승인 거부';
  return '설정 필요';
}

function readinessNextStep(diagnostics: DesignImageProviderDiagnostics) {
  if (diagnostics.generator.readiness === 'disabled') {
    return 'React 도구 설정에서 image.generate 인증 연결과 이미지 실행 정책을 선택하세요.';
  }
  const generator = providerNextStep(diagnostics.generator, 'generator');
  if (generator) return generator;
  const critic = providerNextStep(diagnostics.critic, 'critic');
  if (critic) return critic;
  if (diagnostics.governance.readiness === 'incomplete') {
    return 'React 도구 설정에서 운영자 지정 단위 비용, quota와 세션 비용 상한을 확인하세요.';
  }
  if (diagnostics.governance.readiness === 'ledger-mismatch') {
    return '비용 장부가 현재 정책 revision과 맞지 않습니다. 새 run으로 Design Editor를 다시 여세요.';
  }
  return 'React 도구 설정의 인증 연결, 모델과 이미지 실행 정책을 확인하세요.';
}

function providerNextStep(
  provider: DesignImageProviderDiagnostics['generator'],
  kind: 'generator' | 'critic',
) {
  if (provider.readiness === 'ready' || provider.readiness === 'disabled') return undefined;
  if (provider.code === 'credential-missing') {
    return 'React 모델 연결에서 Images HTTP capability가 있는 인증 연결을 선택하세요. 자격증명 값 자체는 이 화면에 표시되지 않습니다.';
  }
  if (provider.code === 'model-missing') {
    return `React 도구 설정에서 사용할 ${kind === 'generator' ? '이미지' : '평가'} 모델을 선택하세요.`;
  }
  if (provider.code === 'quote-missing') {
    return 'React 도구 설정에서 운영자 지정 단위 비용과 견적 revision을 입력하세요.';
  }
  if (provider.code === 'quota-missing') {
    return 'React 도구 설정에서 세션 호출 quota를 확인하세요.';
  }
  return 'React 도구 설정의 인증 연결과 이미지 실행 정책을 확인하세요.';
}

function governanceLabel(readiness: DesignImageProviderDiagnostics['governance']['readiness']) {
  if (readiness === 'ready') return '준비됨';
  if (readiness === 'ledger-mismatch') return '장부 설정 불일치';
  return '설정 필요';
}
