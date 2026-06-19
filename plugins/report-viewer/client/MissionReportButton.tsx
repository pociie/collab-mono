'use client';

interface MissionReportButtonProps {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}

export function MissionReportButton({
  onClick,
  disabled = false,
  label = '보고서 보기',
}: MissionReportButtonProps) {
  return (
    <button
      type="button"
      className="plugin-report-viewer__mission-report-btn"
      disabled={disabled}
      onClick={onClick}
    >
      <span className="plugin-report-viewer__mission-report-icon" aria-hidden="true">
        📋
      </span>
      {label}
    </button>
  );
}
