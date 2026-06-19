import { RemoteSlot, withSlotBoundary } from '@/lib/rsc';
import { DashboardPanel } from '@/pages/dashboard/dashboard-slots';

function DeadlineRscInner({ teamId }: { teamId: string }) {
  return (
    <DashboardPanel label="마감 임박" variant="section">
      <RemoteSlot
        endpoint={`/workspace.rsc?view=deadline&teamId=${encodeURIComponent(teamId)}`}
      />
    </DashboardPanel>
  );
}

export const DeadlineSlot = withSlotBoundary({
  slotId: 'deadline',
  loadingLabel: '마감 임박 Mission을 불러오는 중입니다',
  errorTitle: '마감 임박 정보를 불러오지 못했습니다',
  errorDetail: '다른 패널은 계속 사용할 수 있습니다.',
})(DeadlineRscInner);
