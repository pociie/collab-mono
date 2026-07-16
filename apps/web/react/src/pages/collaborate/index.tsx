import { useEffect, useState } from 'react';
import type { PageProps } from '@/pages/types';
import { LayoutAction, LayoutTabs, PageHeader } from '@/features/display/ui/index';
import type { Slots } from '@/features/layout';
import {
  COLLAB_LIVE_SECTIONS,
  COLLAB_SETUP_SECTIONS,
  DiscussionWorkspaceSection,
} from '@/pages/collaborate/sections';
import type { LiveView, SetupView } from '@/pages/collaborate/layout-config';
import { useCollaborationSetupViewModel } from '@/pages/collaborate/collaboration-view-model';
import {
  ActiveDocsPickerPanel,
  AssignmentDetailPanel,
  BridgeAnalysisPanel,
  CreateRoomFormPanel,
  MeetingChatPanel,
  MeetingDocumentListPanel,
  MeetingDocumentPreviewPanel,
  MeetingMaterialsPanel,
  MissionKanbanPanel,
  MissionPoolPanel,
  ProgressReviewPanel,
  RoomDetailPanel,
  RoomListPanel,
  ReviewActionsPanel,
  SharedDocumentPanel,
  StartChecklistPanel,
  SubmittedDocumentsPanel,
  TeamReadinessPanel,
} from '@/pages/collaborate/components/setup-panels';
import pageStyles from '@/pages/page-layout.module.css';

const SETUP_TABS = [
  { id: 'rooms', label: '회의실 목록' },
  { id: 'create', label: '새 회의실' },
  { id: 'prep', label: '자료 준비' },
  { id: 'host', label: 'Host Dashboard' },
] as const;

const ROOM_TABS = [
  { id: 'room', label: '회의 진행' },
  { id: 'docs', label: '회의 자료실' },
] as const;

const LIVE_STEPS = ['문서 정렬', '작업 분배', '진행 검토'] as const;
type RoomTab = (typeof ROOM_TABS)[number]['id'];

export default function CollaboratePage(_: PageProps) {
  const [phase, setPhase] = useState<'setup' | 'live'>('setup');
  const [setupView, setSetupView] = useState<SetupView>('rooms');
  const [roomTab, setRoomTab] = useState<RoomTab>('room');
  const [step, setStep] = useState(0);
  const [bridgeOpen, setBridgeOpen] = useState(false);
  const [elapsed, setElapsed] = useState(5077);
  const [selectedRoomId, setSelectedRoomId] = useState<string | undefined>();
  const setupModel = useCollaborationSetupViewModel(selectedRoomId);
  const resolvedRoomId = setupModel.selectedRoom?.id;
  const setupSlots: Record<SetupView, Slots> = {
    rooms: {
      'room-list': (
        <RoomListPanel
          rooms={setupModel.rooms}
          selectedRoomId={resolvedRoomId}
          unloaded={setupModel.unloaded}
          onSelectRoom={setSelectedRoomId}
        />
      ),
      'room-detail': <RoomDetailPanel room={setupModel.selectedRoom} />,
    },
    create: {
      'room-form': <CreateRoomFormPanel room={setupModel.selectedRoom} />,
      'active-docs': (
        <ActiveDocsPickerPanel
          documents={setupModel.selectedRoom?.documents ?? setupModel.documents}
        />
      ),
    },
    prep: {
      'active-docs': (
        <ActiveDocsPickerPanel
          documents={setupModel.selectedRoom?.documents ?? setupModel.documents}
        />
      ),
      'submitted-docs': (
        <SubmittedDocumentsPanel
          documents={setupModel.selectedRoom?.documents ?? setupModel.documents}
        />
      ),
    },
    host: {
      'team-readiness': <TeamReadinessPanel participants={setupModel.participants} />,
      'meeting-materials': <MeetingMaterialsPanel room={setupModel.selectedRoom} />,
      'start-checklist': <StartChecklistPanel room={setupModel.selectedRoom} />,
    },
  };
  const discussionSlots: Slots = {
    'meeting-chat': <MeetingChatPanel room={setupModel.selectedRoom} />,
    'mission-pool': <MissionPoolPanel room={setupModel.selectedRoom} />,
  };
  const liveSlots: Record<LiveView, Slots> = {
    discussion: {
      'shared-document': <SharedDocumentPanel room={setupModel.selectedRoom} />,
      'discussion-rail': <DiscussionWorkspaceSection slots={discussionSlots} />,
    },
    allocation: {
      'mission-kanban': <MissionKanbanPanel room={setupModel.selectedRoom} />,
      'assignment-detail': <AssignmentDetailPanel room={setupModel.selectedRoom} />,
    },
    review: {
      'review-report': <ProgressReviewPanel room={setupModel.selectedRoom} />,
      'review-actions': <ReviewActionsPanel room={setupModel.selectedRoom} />,
    },
    docs: {
      'meeting-doc-list': <MeetingDocumentListPanel room={setupModel.selectedRoom} />,
      'meeting-doc-preview': <MeetingDocumentPreviewPanel room={setupModel.selectedRoom} />,
    },
  };

  useEffect(() => {
    if (phase !== 'live') return;
    const timer = setInterval(() => setElapsed(value => value + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const time = [Math.floor(elapsed / 3600), Math.floor((elapsed % 3600) / 60), elapsed % 60]
    .map(value => String(value).padStart(2, '0'))
    .join(':');

  if (phase === 'setup') {
    const SetupSection = COLLAB_SETUP_SECTIONS[setupView];

    return (
      <div className={pageStyles.page}>
        <PageHeader
          eyebrow="Collaboration Setup"
          title="회의실 준비"
          description="회의실 목록, 문서 준비, 팀별 참여 상태, 시작 조건을 구성합니다."
          actions={
            <LayoutAction
              primary
              onClick={setupModel.selectedRoom ? () => setPhase('live') : undefined}
            >
              선택 회의 입장
            </LayoutAction>
          }
        />

        <LayoutTabs items={SETUP_TABS} value={setupView} onChange={setSetupView} />

        <div className={pageStyles.content}>
          <SetupSection key={setupView} slots={setupSlots[setupView]} />
        </div>
      </div>
    );
  }

  const liveLayoutKey: LiveView =
    roomTab === 'docs' ? 'docs' : step === 0 ? 'discussion' : step === 1 ? 'allocation' : 'review';
  const LiveSection = COLLAB_LIVE_SECTIONS[liveLayoutKey];

  return (
    <div className={pageStyles.page}>
      <PageHeader
        eyebrow="Live Collaboration"
        title="실시간 협업 회의실"
        description="다국어 문서 정렬, 충돌 해결, 작업 분배를 단계별로 진행합니다."
        actions={
          <>
            <span className={pageStyles.liveBadge}>LIVE {time}</span>
            <LayoutAction onClick={() => setPhase('setup')}>회의 설정</LayoutAction>
          </>
        }
      />

      <LayoutTabs items={ROOM_TABS} value={roomTab} onChange={setRoomTab} />

      {roomTab === 'room' && (
        <div className={pageStyles.workflowStrip}>
          <div className={pageStyles.workflowItems}>
            {LIVE_STEPS.map((label, index) => (
              <button
                type="button"
                key={label}
                className={`${pageStyles.workflowItem} ${step === index ? pageStyles.workflowItemActive : ''}`}
                onClick={() => setStep(index)}
              >
                {index + 1}. {label}
              </button>
            ))}
          </div>
          <div className={pageStyles.statusItems}>
            {step === 0 && (
              <LayoutAction onClick={() => setBridgeOpen(open => !open)}>Bridge 분석</LayoutAction>
            )}
            <LayoutAction
              primary
              onClick={() => setStep(current => Math.min(current + 1, LIVE_STEPS.length - 1))}
            >
              다음 단계
            </LayoutAction>
          </div>
        </div>
      )}

      <div className={pageStyles.content}>
        <LiveSection key={liveLayoutKey} slots={liveSlots[liveLayoutKey]} />
      </div>

      {bridgeOpen && (
        <div className={pageStyles.drawerBackdrop} onClick={() => setBridgeOpen(false)}>
          <aside className={pageStyles.drawer} onClick={event => event.stopPropagation()}>
            <h3>Communication Bridge</h3>
            <p>팀별 용어, 개념 공백, 번역 차이를 정렬하는 보조 패널입니다.</p>
            <div className={pageStyles.drawerContent}>
              <BridgeAnalysisPanel room={setupModel.selectedRoom} />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
