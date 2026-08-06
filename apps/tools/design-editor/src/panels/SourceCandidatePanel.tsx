import { SettingsPanel } from '../design-system/SettingsPanel';
import { publicControlLabel } from '../design-system/publicLabels';
import type { SourcePatchCandidate } from '../source/sourceCandidateModel';
import { summarizeSourceCandidates } from '../source/sourceCandidateModel';
import type { ComponentRecipeSourceCandidate } from '../source/componentRecipeSourceCandidate';

export function SourceCandidatePanel({
  candidates,
  recipeCandidates = [],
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
  recipeCandidates?: ComponentRecipeSourceCandidate[];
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
  const ordinaryCandidates = candidates.filter(
    candidate => candidate.operationKind !== 'component-recipe',
  );
  const summary = summarizeSourceCandidates(ordinaryCandidates);
  const recipeApprovalRequired = recipeCandidates.filter(
    candidate => candidate.status === 'approval-required',
  ).length;
  const recipeBlocked = recipeCandidates.filter(candidate => candidate.status === 'stale').length;
  return (
    <SettingsPanel eyebrow="소스 후보" title="미리보기-소스 매핑">
      <div className="metric-row compact">
        <strong>{summary.total + recipeCandidates.length}</strong>
        <span>후보</span>
        <strong>{summary.approvalRequired + recipeApprovalRequired}</strong>
        <span>승인</span>
        <strong>{summary.blocked + recipeBlocked}</strong>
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
        {recipeCandidates.map(candidate => (
          <article
            key={candidate.id}
            className={`source-candidate-card status-${candidate.status}`}
          >
            <header>
              <strong>Component recipe 배치</strong>
              <span>high 위험</span>
            </header>
            <code>{candidate.dropTarget.selector}</code>
            <small>
              recipe {candidate.recipeIdentity.recipeId}@{candidate.recipeIdentity.recipeRevision} ·
              mapping {candidate.sourceMappingRevision}
            </small>
            <small>
              placement {candidate.placementProvenance.previewSemantics} ·{' '}
              {candidate.placementProvenance.integrityHash.slice(0, 19)}…
            </small>
            <p>
              {candidate.status === 'stale'
                ? `미리보기 상태가 변경되어 후보가 만료되었습니다: ${candidate.staleReason}.`
                : '배치 receipt와 app-owned mapping/write-scope identity가 고정되었습니다. 등록된 source adapter 작업이며 별도 소스·병합 승인 전에는 적용되지 않습니다.'}
            </p>
            <small>
              manifest {candidate.recipeIdentity.manifestHash.slice(0, 19)}… · scope{' '}
              {candidate.writeScopeHash.slice(0, 19)}… · operation{' '}
              {candidate.sourceMappingOperationHash.slice(0, 19)}…
            </small>
            <footer>
              <span>{candidate.status}</span>
              <em>apply: false</em>
            </footer>
          </article>
        ))}
        {ordinaryCandidates.slice(0, 6).map(candidate => (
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
            {candidate.placementProvenance ? (
              <small>
                provenance {candidate.placementProvenance.previewSemantics} ·{' '}
                {candidate.placementProvenance.integrityHash.slice(0, 19)}…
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
        {candidates.length === 0 && recipeCandidates.length === 0 ? (
          <p className="empty-state">
            스타일, 표시 여부, 레이아웃 미리보기를 실행하면 소스 후보가 생성됩니다.
          </p>
        ) : null}
      </div>
    </SettingsPanel>
  );
}
