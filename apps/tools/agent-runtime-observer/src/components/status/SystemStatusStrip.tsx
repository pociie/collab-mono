import type { ObserverData, ObserverViewModel, Tone } from '../../observerModel';
import type { ConnectionStatus } from '../shell/GlobalCommandBar';

type StatusItem = {
  label: string;
  value: string;
  helper: string;
  tone: Tone;
};

type SystemStatusItem = StatusItem & {
  id: 'data-source' | 'ingestion-rate' | 'trace-storage' | 'inspection-status' | 'active-alerts';
};

export function SystemStatusStrip({
  viewModel,
  data,
  connectionStatus,
  connectionMessage,
}: {
  viewModel: ObserverViewModel;
  data: ObserverData;
  connectionStatus: ConnectionStatus;
  connectionMessage: string;
}) {
  const items = systemStatusItems(viewModel, data, connectionStatus, connectionMessage);
  return (
    <section
      id="system-status"
      className="system-status-strip"
      data-component="system-status-strip"
      aria-label="시스템 텔레메트리 상태"
    >
      {items.map(item => (
        <div
          key={item.id}
          className={`status-strip-item tone-${item.tone}`}
          data-component="status-strip-item"
          data-slot="status-item-body"
          data-status-slot={item.id}
        >
          <span data-slot="status-label">{item.label}</span>
          {item.id === 'trace-storage' ? (
            <StatusProgress value={item.value} helper={item.helper} tone={item.tone} />
          ) : item.id === 'active-alerts' ? (
            <div className="status-alerts" data-component="status-alerts" data-slot="status-alerts">
              <div
                className="status-alert-copy"
                data-component="status-alert-copy"
                data-slot="status-alert-copy"
              >
                <strong data-slot="status-value">{item.value}</strong>
                <em data-slot="status-helper">{item.helper}</em>
              </div>
              <AlertChipGroup
                riskCount={viewModel.risks.length}
                errorCount={data.importErrors.length}
              />
            </div>
          ) : (
            <>
              <strong data-slot="status-value">{item.value}</strong>
              <em data-slot="status-helper">{item.helper}</em>
            </>
          )}
        </div>
      ))}
    </section>
  );
}

function StatusProgress({ value, helper, tone }: { value: string; helper: string; tone: Tone }) {
  const percent = Number(helper.match(/(\d+)%/)?.[1] ?? '0');
  return (
    <div
      className="status-progress"
      data-component="trace-storage-progress"
      data-slot="trace-storage-progress"
    >
      <strong data-slot="status-value">{value}</strong>
      <div
        className="progress-track"
        data-component="trace-storage-progress-track"
        data-slot="progress-track"
        aria-label={`Trace 저장소 ${percent}%`}
      >
        <span
          className={`tone-${tone}`}
          data-component="trace-storage-progress-fill"
          data-slot="progress-fill"
          style={{ width: `${clamp(percent, 4, 100)}%` }}
        />
      </div>
      <em data-slot="status-helper">{helper}</em>
    </div>
  );
}

function AlertChipGroup({ riskCount, errorCount }: { riskCount: number; errorCount: number }) {
  const warningCount = riskCount;
  const infoCount = riskCount > 0 ? 1 : 0;
  return (
    <div
      className="alert-chip-group"
      data-component="alert-chip-group"
      data-slot="alert-chip-group"
      aria-label="활성 알림 그룹"
    >
      <span
        className="alert-chip tone-danger"
        data-component="alert-chip"
        data-slot="alert-chip"
        data-alert-kind="error"
      >
        <strong>{errorCount}</strong>
        <em>경고</em>
      </span>
      <span
        className="alert-chip tone-warn"
        data-component="alert-chip"
        data-slot="alert-chip"
        data-alert-kind="warning"
      >
        <strong>{warningCount}</strong>
        <em>주의</em>
      </span>
      <span
        className="alert-chip tone-info"
        data-component="alert-chip"
        data-slot="alert-chip"
        data-alert-kind="info"
      >
        <strong>{infoCount}</strong>
        <em>정보</em>
      </span>
    </div>
  );
}

function systemStatusItems(
  viewModel: ObserverViewModel,
  data: ObserverData,
  connectionStatus: ConnectionStatus,
  connectionMessage: string,
): SystemStatusItem[] {
  const isLocalMonitor = data.sourceLabel.startsWith('Local ');
  const reportBacked =
    data.sourceMode === 'static-report' ||
    data.sourceMode === 'context-report' ||
    data.sourceMode === 'combined';
  const socketState = connectionStatus === 'idle' ? '소켓 대기' : `소켓 ${connectionStatus}`;
  const sourceStatus =
    data.sourceMode === 'live'
      ? 'Socket'
      : reportBacked
        ? '워크스페이스 리포트'
        : isLocalMonitor
          ? '로컬 모니터'
          : data.sourceMode === 'imported'
            ? '가져온 스냅샷'
            : '소스 없음';
  const sourceHelper =
    data.sourceMode === 'live'
      ? `${socketState} · ${shortStatusMessage(connectionMessage)}`
      : reportBacked
        ? `${data.sourceReports?.length ?? 0}개 리포트 · ${socketState}`
        : isLocalMonitor
          ? `워크스페이스 스냅샷 · ${socketState}`
          : data.sourceMode === 'imported'
            ? `오프라인 리포트 · ${socketState}`
            : '게이트웨이를 연결하거나 워크스페이스를 분석하세요';
  const sourceTone =
    data.sourceMode === 'live'
      ? toneFromConnection(connectionStatus)
      : reportBacked || isLocalMonitor
        ? 'good'
        : data.sourceMode === 'imported'
          ? 'warn'
          : 'neutral';
  const ingestionValue =
    data.sourceMode === 'live'
      ? `${viewModel.trace.runTraceEventCount} events/s`
      : viewModel.trace.runTraceEventCount > 0
        ? `${viewModel.trace.runTraceEventCount} sampled`
        : 'No flow';
  const ingestionHelper =
    data.sourceMode === 'live'
      ? viewModel.trace.modelSelection
      : reportBacked
        ? 'report-backed analysis, no socket rate'
        : isLocalMonitor
          ? 'local analysis, no socket rate'
          : data.sourceMode === 'imported'
            ? 'imported snapshot, no live rate'
            : 'waiting for telemetry';
  const alertTotal = viewModel.risks.length + data.importErrors.length;
  const alertHelper =
    data.importErrors.length > 0
      ? `${data.importErrors.length} error · ${viewModel.risks.length} risk`
      : viewModel.risks.length > 0
        ? `${viewModel.risks.length} risk · review queue`
        : 'no active alert';
  return [
    {
      id: 'data-source',
      label: '데이터 소스',
      value: sourceStatus,
      helper: sourceHelper,
      tone: sourceTone,
    },
    {
      id: 'ingestion-rate',
      label: '수집 속도',
      value: ingestionValue,
      helper: ingestionHelper,
      tone: viewModel.trace.runTraceEventCount > 0 ? 'good' : 'warn',
    },
    {
      id: 'trace-storage',
      label: 'Trace 저장소',
      value: `${viewModel.trace.runTraceEventCount} traces`,
      helper: `${Math.round(viewModel.trace.traceCompleteness)}% 완성도`,
      tone:
        viewModel.trace.traceCompleteness > 70
          ? 'good'
          : viewModel.trace.traceCompleteness > 35
            ? 'warn'
            : 'danger',
    },
    {
      id: 'inspection-status',
      label: '점검 상태',
      value: viewModel.context.inspectionStatus,
      helper: `${viewModel.context.budgetRows.length}개 예산 유형`,
      tone: viewModel.context.readinessTone,
    },
    {
      id: 'active-alerts',
      label: '활성 알림',
      value: `${alertTotal}개`,
      helper: alertHelper,
      tone: data.importErrors.length > 0 ? 'danger' : viewModel.risks.length > 0 ? 'warn' : 'good',
    },
  ];
}

function shortStatusMessage(message: string) {
  return message.split('·')[0]?.trim() || 'status pending';
}

function toneFromConnection(status: ConnectionStatus): Tone {
  if (status === 'connected') return 'good';
  if (status === 'connecting') return 'info';
  if (status === 'error') return 'danger';
  if (status === 'disconnected') return 'warn';
  return 'neutral';
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}
