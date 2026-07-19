import { SettingsPanel } from '../design-system/SettingsPanel';
import { publicControlLabel } from '../design-system/publicLabels';
import type { SourcePatchCandidate } from '../source/sourceCandidateModel';
import { summarizeSourceCandidates } from '../source/sourceCandidateModel';

export function SourceCandidatePanel({
  candidates,
  exportBusy,
  exportPlanBusy,
  exportWorkBusy,
  exportMergeBusy,
  exportMergeApplyBusy,
  onExportCandidates,
  onExportPlanDraft,
  onExportWorkPackets,
  onExportMergeProposal,
  onExportMergeApplyReport,
}: {
  candidates: SourcePatchCandidate[];
  exportBusy?: boolean;
  exportPlanBusy?: boolean;
  exportWorkBusy?: boolean;
  exportMergeBusy?: boolean;
  exportMergeApplyBusy?: boolean;
  onExportCandidates?(): Promise<void>;
  onExportPlanDraft?(): Promise<void>;
  onExportWorkPackets?(): Promise<void>;
  onExportMergeProposal?(): Promise<void>;
  onExportMergeApplyReport?(): Promise<void>;
}) {
  const summary = summarizeSourceCandidates(candidates);
  return (
    <SettingsPanel eyebrow="소스 후보" title="미리보기-소스 매핑">
      <div className="metric-row compact">
        <strong>{summary.total}</strong>
        <span>후보</span>
        <strong>{summary.approvalRequired}</strong>
        <span>승인</span>
        <strong>{summary.blocked}</strong>
        <span>차단</span>
      </div>
      <div className="source-candidate-guard">
        <span>소스 적용</span>
        <strong>승인 필요</strong>
        <p>미리보기 작업은 후보로만 매핑됩니다. 이 도구는 아직 소스를 직접 쓰지 않습니다.</p>
        {onExportCandidates ? (
          <button
            className="panel-action-button"
            type="button"
            disabled={candidates.length === 0 || exportBusy}
            onClick={() => void onExportCandidates()}
          >
            {exportBusy ? '후보 내보내는 중...' : '후보 내보내기'}
          </button>
        ) : null}
        {onExportPlanDraft ? (
          <button
            className="panel-action-button secondary"
            type="button"
            disabled={candidates.length === 0 || exportPlanBusy}
            onClick={() => void onExportPlanDraft()}
          >
            {exportPlanBusy ? '계획 초안 작성 중...' : '소스 계획 초안 내보내기'}
          </button>
        ) : null}
        {onExportWorkPackets ? (
          <button
            className="panel-action-button secondary"
            type="button"
            disabled={exportWorkBusy}
            onClick={() => void onExportWorkPackets()}
          >
            {exportWorkBusy ? '작업 패킷 작성 중...' : '작업 패킷 초안 내보내기'}
          </button>
        ) : null}
        {onExportMergeProposal ? (
          <button
            className="panel-action-button secondary"
            type="button"
            disabled={exportMergeBusy}
            onClick={() => void onExportMergeProposal()}
          >
            {exportMergeBusy ? '병합 제안 작성 중...' : '병합 제안 내보내기'}
          </button>
        ) : null}
        {onExportMergeApplyReport ? (
          <button
            className="panel-action-button secondary"
            type="button"
            disabled={exportMergeApplyBusy}
            onClick={() => void onExportMergeApplyReport()}
          >
            {exportMergeApplyBusy ? '병합 dry-run 작성 중...' : '병합 dry-run 내보내기'}
          </button>
        ) : null}
      </div>
      <div className="source-candidate-list">
        {candidates.slice(0, 6).map(candidate => (
          <article
            key={candidate.id}
            className={`source-candidate-card status-${candidate.status}`}
          >
            <header>
              <strong>{publicControlLabel(candidate.property, candidate.operationKind)}</strong>
              <span>{candidate.sourceRisk} 위험</span>
            </header>
            <code>{candidate.targetSelector}</code>
            {candidate.editStrategy || candidate.layoutContextSummary ? (
              <small>
                {[
                  candidate.editStrategy ? `strategy: ${candidate.editStrategy}` : undefined,
                  candidate.layoutContextSummary,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            ) : null}
            <p>{candidate.reason}</p>
            <small>{candidate.guardrailChecks.slice(0, 3).join(' · ')}</small>
            <footer>
              <span>{candidate.guardrailLevel.replace(/-/g, ' ')}</span>
              <em>
                {candidate.tokenPath
                  ? `token: ${candidate.tokenPath}`
                  : `apply: ${String(candidate.sourceApplyAllowed)}`}
              </em>
            </footer>
          </article>
        ))}
        {candidates.length === 0 ? (
          <p className="empty-state">
            스타일, 표시 여부, 레이아웃 미리보기를 실행하면 소스 후보가 생성됩니다.
          </p>
        ) : null}
      </div>
    </SettingsPanel>
  );
}
