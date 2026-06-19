import { useEffect, useState } from 'react';
import type { PageProps } from '@/pages/types';
import {
  LayoutAction,
  LayoutPlaceholder,
  LayoutTabs,
  PageHeader,
} from '@/features/display/ui/index';
import type { Slots } from '@/features/layout';
import {
  COLLAB_LIVE_SECTIONS,
  COLLAB_SETUP_SECTIONS,
  DiscussionWorkspaceSection,
} from '@/pages/collaborate/sections';
import type { LiveView, SetupView } from '@/pages/collaborate/layout-config';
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
type RoomTab = typeof ROOM_TABS[number]['id'];

const SETUP_SLOTS: Record<SetupView, Slots> = {
  rooms: {
    'room-list': (
      <LayoutPlaceholder
        slotId="room-list"
        title="Room List"
        description="생성된 회의실과 참여 상태"
        variant="list"
        rows={8}
        icon="users"
      />
    ),
    'room-detail': (
      <LayoutPlaceholder
        slotId="room-detail"
        title="Room Detail"
        description="주제, 아젠다, 참여 팀, 시작 조건"
        variant="document"
        rows={8}
        icon="file"
      />
    ),
  },
  create: {
    'room-form': (
      <LayoutPlaceholder
        slotId="room-form"
        title="Create Room"
        description="회의 제목, 주제, 시간, 참석 팀 설정"
        variant="form"
        rows={8}
        icon="settings"
      />
    ),
    'active-docs': (
      <LayoutPlaceholder
        slotId="active-docs"
        title="Active DOCS"
        description="회의 컨텍스트에 연결할 문서 선택"
        variant="list"
        rows={8}
        icon="folder"
      />
    ),
  },
  prep: {
    'active-docs': (
      <LayoutPlaceholder
        slotId="active-docs"
        title="Active DOCS Picker"
        description="팀별 제출 문서와 참조 문서 선택"
        variant="list"
        rows={8}
        icon="folder"
      />
    ),
    'submitted-docs': (
      <LayoutPlaceholder
        slotId="submitted-docs"
        title="Submitted Documents"
        description="업로드 상태와 검토 상태 테이블"
        variant="document"
        rows={8}
        icon="file"
      />
    ),
  },
  host: {
    'team-readiness': (
      <LayoutPlaceholder
        slotId="team-readiness"
        title="Team Readiness"
        description="팀별 참여와 문서 준비 현황"
        variant="list"
        rows={8}
        icon="users"
      />
    ),
    'meeting-materials': (
      <LayoutPlaceholder
        slotId="meeting-materials"
        title="Meeting Materials"
        description="업로드된 안건 문서와 검토 요청"
        variant="document"
        rows={8}
        icon="file"
      />
    ),
    'start-checklist': (
      <LayoutPlaceholder
        slotId="start-checklist"
        title="Start Checklist"
        description="회의 시작을 위한 필수 조건"
        variant="timeline"
        rows={8}
        icon="check"
      />
    ),
  },
};

const DISCUSSION_SLOTS = {
  'meeting-chat': (
    <LayoutPlaceholder
      slotId="meeting-chat"
      title="Meeting Chat"
      description="실시간 토론과 미션 생성"
      variant="chat"
      icon="users"
    />
  ),
  'mission-pool': (
    <LayoutPlaceholder
      slotId="mission-pool"
      title="Mission Pool"
      description="회의에서 추출된 미션 후보"
      variant="list"
      rows={4}
      icon="sparkles"
    />
  ),
};

const LIVE_SLOTS: Record<LiveView, Slots> = {
  discussion: {
    'shared-document': (
      <LayoutPlaceholder
        slotId="shared-document"
        title="Shared Document"
        description="함께 보는 ACTIVE DOCS와 인라인 정렬 지점"
        variant="document"
        rows={12}
        icon="file"
      />
    ),
    'discussion-rail': <DiscussionWorkspaceSection slots={DISCUSSION_SLOTS} />,
  },
  allocation: {
    'mission-kanban': (
      <LayoutPlaceholder
        slotId="mission-kanban"
        title="Team Mission Kanban"
        description="팀별 미션 할당과 우선순위 조정"
        variant="board"
        icon="grid"
      />
    ),
    'assignment-detail': (
      <LayoutPlaceholder
        slotId="assignment-detail"
        title="Assignment Detail"
        description="선택 미션의 담당 팀, 우선순위, 완료 조건"
        variant="form"
        rows={6}
        icon="settings"
      />
    ),
  },
  review: {
    'review-report': (
      <LayoutPlaceholder
        slotId="review-report"
        title="Progress Review"
        description="회의 결정과 작업 진행 검토 보고서"
        variant="report"
        rows={12}
        icon="file"
      />
    ),
    'review-actions': (
      <LayoutPlaceholder
        slotId="review-actions"
        title="Review Actions"
        description="미션 수정, 담당 팀 확정, Workspace 전환"
        variant="form"
        rows={6}
        icon="check"
      />
    ),
  },
  docs: {
    'meeting-doc-list': (
      <LayoutPlaceholder
        slotId="meeting-doc-list"
        title="Meeting Documents"
        description="회의 자료 업로드, 분류, 공유 상태"
        variant="list"
        rows={10}
        icon="folder"
      />
    ),
    'meeting-doc-preview': (
      <LayoutPlaceholder
        slotId="meeting-doc-preview"
        title="Document Preview"
        description="선택한 회의 자료 본문과 검토 상태"
        variant="document"
        rows={12}
        icon="file"
      />
    ),
  },
};

export default function CollaboratePage(_: PageProps) {
  const [phase, setPhase] = useState<'setup' | 'live'>('setup');
  const [setupView, setSetupView] = useState<SetupView>('rooms');
  const [roomTab, setRoomTab] = useState<RoomTab>('room');
  const [step, setStep] = useState(0);
  const [bridgeOpen, setBridgeOpen] = useState(false);
  const [elapsed, setElapsed] = useState(5077);

  useEffect(() => {
    if (phase !== 'live') return;
    const timer = window.setInterval(() => setElapsed(value => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const time = [
    Math.floor(elapsed / 3600),
    Math.floor((elapsed % 3600) / 60),
    elapsed % 60,
  ].map(value => String(value).padStart(2, '0')).join(':');

  if (phase === 'setup') {
    const SetupSection = COLLAB_SETUP_SECTIONS[setupView];

    return (
      <div className={pageStyles.page}>
        <PageHeader
          eyebrow="Collaboration Setup"
          title="회의실 준비"
          description="회의실 목록, 문서 준비, 팀별 참여 상태, 시작 조건을 구성합니다."
          actions={
            <LayoutAction primary onClick={() => setPhase('live')}>
              선택 회의 입장
            </LayoutAction>
          }
        />

        <LayoutTabs items={SETUP_TABS} value={setupView} onChange={setSetupView} />

        <div className={pageStyles.content}>
          <SetupSection
            key={setupView}
            slots={SETUP_SLOTS[setupView]}
          />
        </div>
      </div>
    );
  }

  const liveLayoutKey: LiveView = roomTab === 'docs'
    ? 'docs'
    : step === 0
      ? 'discussion'
      : step === 1
        ? 'allocation'
        : 'review';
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
        <LiveSection
          key={liveLayoutKey}
          slots={LIVE_SLOTS[liveLayoutKey]}
        />
      </div>

      {bridgeOpen && (
        <div className={pageStyles.drawerBackdrop} onClick={() => setBridgeOpen(false)}>
          <aside className={pageStyles.drawer} onClick={event => event.stopPropagation()}>
            <h3>Communication Bridge</h3>
            <p>팀별 용어, 개념 공백, 번역 차이를 정렬하는 보조 패널입니다.</p>
            <div className={pageStyles.drawerContent}>
              <LayoutPlaceholder
                slotId="communication-bridge"
                title="Bridge Analysis"
                description="용어 불일치와 미션 정렬 후보"
                variant="timeline"
                rows={9}
                icon="branch"
              />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
