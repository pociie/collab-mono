import { useState } from 'react';
import type { PageProps } from '@/pages/types';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor';
import { confirmDeployMissionWorkflow } from '@/application/workflows/confirm-deploy-mission';
import { OutputPublicationSection } from '@/pages/output/sections';
import { useOutputPublicationViewModel } from '@/pages/output/output-publication-view-model';
import {
  OutputReportCanvasPanel,
  PublicationSettingsPanel,
} from '@/pages/output/components/output-publication-panels';
import pageStyles from '@/pages/page-layout.module.css';
import outputStyles from '@/pages/output/components/output-publication-panels.module.css';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority';

export default function OutputPage(_: PageProps) {
  const executor = useMutationExecutor();
  const activeTeamId = useProjectWorkspaceStore(state => state.activeTeamId);
  const authority = useTeamSessionAuthority(activeTeamId || undefined);
  const [selectedReportId, setSelectedReportId] = useState<string | undefined>(undefined);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | undefined>(undefined);
  const [confirmSuccess, setConfirmSuccess] = useState<string | undefined>(undefined);
  const output = useOutputPublicationViewModel(selectedReportId);

  async function handleConfirm() {
    if (!authority.canWrite || !output.confirmInput || !output.canConfirm || confirming) return;
    setConfirming(true);
    setConfirmError(undefined);
    setConfirmSuccess(undefined);
    try {
      const result = await executor.run(confirmDeployMissionWorkflow, output.confirmInput);
      setConfirmSuccess(`저장 확정 완료 · ${result.confirmedAt}`);
    } catch (error) {
      setConfirmError(error instanceof Error ? error.message : '저장 확정에 실패했습니다.');
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className={pageStyles.outputPage}>
      <header className={pageStyles.outputToolbar}>
        <div>
          <h2>Output · AI 리포트</h2>
          <p>
            {output.selectedReport
              ? `${output.selectedReport.title} · ${output.selectedReport.reportId ?? 'report draft 필요'}`
              : '공유와 피드백 결과를 반영한 최종 산출물 검토 화면'}
          </p>
        </div>
        <div className={pageStyles.statusItems}>
          <button className={outputStyles.disabledButton} type="button" disabled>
            PDF 계약 필요
          </button>
          <button className={outputStyles.disabledButton} type="button" disabled>
            Preview 계약 필요
          </button>
          <button
            className={outputStyles.primaryButton}
            type="button"
            disabled={!authority.canWrite || !output.canConfirm || confirming}
            onClick={handleConfirm}
          >
            {confirming ? '저장 중...' : '저장 실행'}
          </button>
        </div>
      </header>

      <main className={pageStyles.reportStage}>
        <OutputPublicationSection
          slots={{
            'output-report-canvas': (
              <OutputReportCanvasPanel
                reports={output.reports}
                selectedReport={output.selectedReport}
                unloaded={output.unloaded}
                onSelectReport={setSelectedReportId}
              />
            ),
            'publication-settings': (
              <PublicationSettingsPanel
                publication={output.publication}
                selectedReport={output.selectedReport}
                confirming={confirming}
                confirmError={confirmError}
                confirmSuccess={confirmSuccess}
                canConfirm={authority.canWrite}
                onConfirm={handleConfirm}
              />
            ),
          }}
        />
      </main>
    </div>
  );
}
