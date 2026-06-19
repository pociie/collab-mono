import { LayoutAction } from '@/features/display/ui';
import { useNavigator } from '@/features/route/navigator';
import { useWorkspaceSessionStore } from '@/pages/workspace/workspace-session';
import {
  useMissionExecutionSummary,
  useSelectedMissionSummary,
} from '@/application/selectors/workspace-execution-selectors';
import styles from '@/pages/workspace/workspace.module.css';

export function SubmitWorkspaceModal() {
  const { navigate } = useNavigator();
  const closeSubmitModal = useWorkspaceSessionStore(s => s.closeSubmitModal);

  const mission = useSelectedMissionSummary();
  const { blockingAdjustmentCount, totalOutputCount, isLoading } = useMissionExecutionSummary();

  const hasBlockingDecision = blockingAdjustmentCount > 0;

  function navigateWithContext(route: 'share' | 'output') {
    // Route navigation — in future passes missionId and outputId as search params
    navigate(route);
    closeSubmitModal();
  }

  return (
    <div className={styles.modalBackdrop} onClick={closeSubmitModal}>
      <div className={styles.modal} onClick={event => event.stopPropagation()}>
        <h3>작업 제출</h3>

        {mission && (
          <div className={styles.submitMeta}>
            <span className={styles.submitMissionTitle}>{mission.title}</span>
            <span className={styles.submitProgress}>{mission.goalProgress.label}</span>
          </div>
        )}

        {hasBlockingDecision && (
          <div className={styles.submitWarning}>
            조정 대기 중인 항목 {blockingAdjustmentCount}건이 있습니다.
            모든 조정을 완료한 후 제출할 수 있습니다.
          </div>
        )}

        {!isLoading && totalOutputCount === 0 && (
          <p>아직 생성된 산출물이 없습니다. 산출물 없이 진행할 수도 있습니다.</p>
        )}

        {!hasBlockingDecision && (
          <p>검토 화면 또는 최종 보고서 화면으로 이동합니다.</p>
        )}

        <div className={styles.modalActions}>
          <LayoutAction onClick={closeSubmitModal}>취소</LayoutAction>
          <LayoutAction
            onClick={() => navigateWithContext('share')}
            primary={false}
          >
            공유 및 피드백
          </LayoutAction>
          <LayoutAction
            primary
            onClick={hasBlockingDecision ? undefined : () => navigateWithContext('output')}
          >
            보고서 생성
          </LayoutAction>
        </div>
      </div>
    </div>
  );
}
