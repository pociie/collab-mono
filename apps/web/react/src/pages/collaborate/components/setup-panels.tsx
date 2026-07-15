import type { ReactNode } from 'react';
import { Icon } from '@/features/display/ui';
import type {
  CollaborationDocumentView,
  CollaborationParticipantView,
  CollaborationRoomView,
} from '@/pages/collaborate/collaboration-view-model';
import styles from './setup-panels.module.css';

function statusLabel(status: CollaborationRoomView['status']): string {
  if (status === 'ready') return 'Ready';
  if (status === 'blocked') return 'Blocked';
  return 'Preparing';
}

function progressBucket(progress: number): '0' | '25' | '50' | '75' | '100' {
  if (progress <= 0) return '0';
  if (progress <= 25) return '25';
  if (progress <= 50) return '50';
  if (progress <= 75) return '75';
  return '100';
}

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0]?.toUpperCase())
      .join('') || 'U'
  );
}

function PanelShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.panel}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{eyebrow}</span>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className={styles.empty}>
      <Icon name="folder" size={22} />
      <strong>{title}</strong>
      <span>{description}</span>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={styles.metric}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function DocumentCard({ document }: { document: CollaborationDocumentView }) {
  return (
    <article className={styles.docCard}>
      <div className={styles.row}>
        <span className={styles.docIcon}>
          <Icon name="file" size={14} />
        </span>
        <div className={styles.docMain}>
          <div className={styles.title}>{document.title}</div>
          <div className={styles.subtle}>
            {document.workAreaLabel} · {document.source} · due {document.dueDate || 'unset'}
          </div>
        </div>
        <span className={styles.badge}>후보 {document.candidateCount}</span>
      </div>
      <div className={`${styles.metaRow} ${styles.topGap}`}>
        <span className={styles.muted}>미션 연결 {document.linkedMissionCount}건</span>
        <span className={styles.pill}>{document.active ? 'Active' : 'Reference'}</span>
      </div>
    </article>
  );
}

export function RoomListPanel({
  rooms,
  selectedRoomId,
  unloaded,
  onSelectRoom,
}: {
  rooms: CollaborationRoomView[];
  selectedRoomId?: string;
  unloaded: boolean;
  onSelectRoom: (roomId: string) => void;
}) {
  return (
    <PanelShell
      eyebrow="Room Directory"
      title="회의실 목록"
      description="워크스페이스 문서와 미션을 기준으로 파생한 협업 회의실입니다."
    >
      {rooms.length === 0 ? (
        <EmptyState
          title={unloaded ? '워크스페이스 로딩 중' : '회의실 후보 없음'}
          description={
            unloaded
              ? '프로젝트 스냅샷이 hydrate되면 회의실 후보가 표시됩니다.'
              : '활성 프로젝트에 연결된 work area, 문서, 미션이 필요합니다.'
          }
        />
      ) : (
        <div className={styles.stack}>
          {rooms.map(room => (
            <button
              key={room.id}
              type="button"
              className={`${styles.roomCard} ${room.id === selectedRoomId ? styles.roomCardActive : ''}`}
              onClick={() => onSelectRoom(room.id)}
              aria-pressed={room.id === selectedRoomId}
            >
              <div className={styles.roomTop}>
                <span className={styles.title}>{room.title}</span>
                <span className={styles.statusBadge} data-status={room.status}>
                  {statusLabel(room.status)}
                </span>
              </div>
              <p className={styles.muted}>{room.topic}</p>
              <div className={styles.progressTrack} aria-label={`readiness ${room.readiness}%`}>
                <div
                  className={styles.progressBar}
                  data-progress={progressBucket(room.readiness)}
                />
              </div>
              <div className={`${styles.metaRow} ${styles.topGap}`}>
                <span className={styles.subtle}>{room.workAreaLabel}</span>
                <span className={styles.subtle}>
                  문서 {room.documentCount} · 미션 {room.missionCount} · 참여{' '}
                  {room.participantCount}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function RoomDetailPanel({ room }: { room?: CollaborationRoomView }) {
  return (
    <PanelShell
      eyebrow="Room Detail"
      title="회의실 상세"
      description="회의 주제, 준비 상태, 아젠다, 연결된 문서와 미션을 확인합니다."
    >
      {!room ? (
        <EmptyState
          title="선택된 회의실 없음"
          description="왼쪽 목록에서 회의실 후보를 선택해 주세요."
        />
      ) : (
        <div className={styles.stack}>
          <div className={styles.metrics}>
            <Metric label="readiness" value={`${room.readiness}%`} />
            <Metric label="documents" value={room.documentCount} />
            <Metric label="missions" value={room.missionCount} />
          </div>
          <div className={styles.fieldCard}>
            <span className={styles.eyebrow}>Topic</span>
            <p className={styles.muted}>{room.topic}</p>
          </div>
          <div className={styles.fieldCard}>
            <span className={styles.eyebrow}>Agenda</span>
            <div className={styles.stack}>
              {room.agendas.map((agenda, index) => (
                <div key={`${agenda}-${index}`} className={styles.checkRow}>
                  <span className={styles.row}>
                    <Icon name="list" size={14} />
                    <span className={styles.title}>
                      {index + 1}. {agenda}
                    </span>
                  </span>
                  <span className={styles.pill}>derived</span>
                </div>
              ))}
            </div>
          </div>
          <div className={styles.grid}>
            {room.documents.slice(0, 4).map(document => (
              <DocumentCard key={document.id} document={document} />
            ))}
          </div>
        </div>
      )}
    </PanelShell>
  );
}

export function CreateRoomFormPanel({ room }: { room?: CollaborationRoomView }) {
  return (
    <PanelShell
      eyebrow="Create Room"
      title="새 회의실"
      description="현재 backend command가 준비되기 전까지는 workspace 기반 초안으로만 표시합니다."
    >
      <div className={styles.split}>
        <div className={styles.stack}>
          <label className={styles.fieldCard}>
            <span className={styles.eyebrow}>회의실 제목</span>
            <input
              className={styles.readonlyField}
              value={room?.title ?? ''}
              readOnly
              aria-label="회의실 제목"
            />
          </label>
          <label className={styles.fieldCard}>
            <span className={styles.eyebrow}>회의 주제</span>
            <textarea
              className={styles.readonlyField}
              value={room?.topic ?? ''}
              readOnly
              aria-label="회의 주제"
            />
          </label>
          <button className={styles.disabledAction} type="button" disabled>
            Room create command 필요
          </button>
        </div>
        <div className={styles.stack}>
          <Metric label="participants" value={room?.participantCount ?? 0} />
          <Metric label="documents" value={room?.documentCount ?? 0} />
          <Metric label="missions" value={room?.missionCount ?? 0} />
        </div>
      </div>
    </PanelShell>
  );
}

export function ActiveDocsPickerPanel({ documents }: { documents: CollaborationDocumentView[] }) {
  return (
    <PanelShell
      eyebrow="Active DOCS"
      title="연결 문서"
      description="활성 프로젝트 문서와 미션 추출 후보를 확인합니다."
    >
      {documents.length === 0 ? (
        <EmptyState
          title="연결 문서 없음"
          description="workspace snapshot에 활성 프로젝트 문서가 없습니다."
        />
      ) : (
        <div className={styles.stack}>
          {documents.map(document => (
            <DocumentCard key={document.id} document={document} />
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function SubmittedDocumentsPanel({ documents }: { documents: CollaborationDocumentView[] }) {
  const submitted = documents.filter(document => document.active || document.candidateCount > 0);
  return (
    <PanelShell
      eyebrow="Submitted Documents"
      title="제출 문서"
      description="회의 전 검토에 사용할 수 있는 문서 상태입니다."
    >
      {submitted.length === 0 ? (
        <EmptyState
          title="제출 문서 없음"
          description="후보 블록이 있거나 active 상태인 문서가 표시됩니다."
        />
      ) : (
        <div className={styles.stack}>
          {submitted.map(document => (
            <DocumentCard key={document.id} document={document} />
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function TeamReadinessPanel({
  participants,
}: {
  participants: CollaborationParticipantView[];
}) {
  return (
    <PanelShell
      eyebrow="Team Readiness"
      title="팀 참여 상태"
      description="현재 팀 멤버십을 기준으로 회의 참여 후보를 표시합니다."
    >
      {participants.length === 0 ? (
        <EmptyState title="참여 후보 없음" description="team membership context가 필요합니다." />
      ) : (
        <div className={styles.stack}>
          {participants.map(participant => (
            <article className={styles.participantCard} key={participant.id}>
              <span className={styles.avatar}>{initials(participant.name)}</span>
              <div className={styles.docMain}>
                <div className={styles.title}>{participant.name}</div>
                <div className={styles.subtle}>{participant.role}</div>
              </div>
              <span className={styles.pill}>
                {participant.status === 'ready' ? 'ready' : 'invited'}
              </span>
            </article>
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function MeetingMaterialsPanel({ room }: { room?: CollaborationRoomView }) {
  return (
    <PanelShell
      eyebrow="Meeting Materials"
      title="회의 자료"
      description="선택된 회의실에 연결된 문서와 미션 근거입니다."
    >
      {!room ? (
        <EmptyState title="자료 없음" description="회의실을 먼저 선택해 주세요." />
      ) : (
        <div className={styles.stack}>
          {room.documents.map(document => (
            <DocumentCard key={document.id} document={document} />
          ))}
          {room.missions.map(mission => (
            <article className={styles.missionCard} key={mission.id}>
              <div className={styles.row}>
                <Icon name="sparkles" size={15} />
                <div className={styles.docMain}>
                  <div className={styles.title}>{mission.title}</div>
                  <div className={styles.subtle}>
                    목표 {mission.completedGoalCount}/{mission.goalCount} · {mission.status}
                  </div>
                </div>
                <span className={styles.pill}>mission</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function StartChecklistPanel({ room }: { room?: CollaborationRoomView }) {
  const checks = [
    {
      label: '문서 연결',
      done: (room?.documentCount ?? 0) > 0,
      detail: `${room?.documentCount ?? 0}개 문서`,
    },
    {
      label: '미션 후보',
      done: (room?.missionCount ?? 0) > 0,
      detail: `${room?.missionCount ?? 0}개 미션`,
    },
    {
      label: '팀 참여',
      done: (room?.participantCount ?? 0) > 1,
      detail: `${room?.participantCount ?? 0}명`,
    },
    {
      label: '회의 시작 command',
      done: false,
      detail: 'backend contract 필요',
    },
  ];

  return (
    <PanelShell
      eyebrow="Start Checklist"
      title="시작 조건"
      description="실제 시작 command가 준비되기 전까지 readiness만 검증합니다."
    >
      <div className={styles.stack}>
        {checks.map(check => (
          <div className={styles.checkRow} key={check.label}>
            <span className={styles.row}>
              <Icon
                name={check.done ? 'check' : 'circle'}
                size={14}
                className={check.done ? styles.checkIcon : undefined}
              />
              <span className={styles.title}>{check.label}</span>
            </span>
            <span className={styles.subtle}>{check.detail}</span>
          </div>
        ))}
        <button className={styles.disabledAction} type="button" disabled>
          Room start command 필요
        </button>
      </div>
    </PanelShell>
  );
}

export function SharedDocumentPanel({ room }: { room?: CollaborationRoomView }) {
  const primary = room?.documents.find(document => document.active) ?? room?.documents[0];
  return (
    <PanelShell
      eyebrow="Shared Document"
      title="공유 문서"
      description="회의에서 함께 볼 active document와 연결 mission을 확인합니다."
    >
      {!room || !primary ? (
        <EmptyState
          title="공유 문서 없음"
          description="회의실에 연결된 active document가 필요합니다."
        />
      ) : (
        <div className={styles.stack}>
          <div className={styles.fieldCard}>
            <span className={styles.eyebrow}>현재 문서</span>
            <h3 className={styles.cardTitle}>{primary.title}</h3>
            <p className={styles.muted}>
              {primary.workAreaLabel} · {primary.source} · 후보 {primary.candidateCount}건 · 연결
              미션 {primary.linkedMissionCount}건
            </p>
          </div>
          <div className={styles.grid}>
            {room.documents.slice(0, 4).map(document => (
              <DocumentCard document={document} key={document.id} />
            ))}
          </div>
        </div>
      )}
    </PanelShell>
  );
}

export function MeetingChatPanel({ room }: { room?: CollaborationRoomView }) {
  return (
    <PanelShell
      eyebrow="Meeting Chat"
      title="회의 대화"
      description="chat transcript 계약 전까지 agenda와 command guard를 표시합니다."
    >
      {!room ? (
        <EmptyState title="회의실 없음" description="회의실을 선택하면 agenda가 표시됩니다." />
      ) : (
        <div className={styles.stack}>
          {room.agendas.map((agenda, index) => (
            <div className={styles.checkRow} key={`${agenda}-${index}`}>
              <span className={styles.row}>
                <Icon name="users" size={14} />
                <span className={styles.title}>{agenda}</span>
              </span>
              <span className={styles.pill}>agenda</span>
            </div>
          ))}
          <button className={styles.disabledAction} type="button" disabled>
            Meeting chat transcript command 필요
          </button>
        </div>
      )}
    </PanelShell>
  );
}

export function MissionPoolPanel({ room }: { room?: CollaborationRoomView }) {
  return (
    <PanelShell
      eyebrow="Mission Pool"
      title="미션 후보"
      description="회의실 문서에서 연결된 mission 후보를 표시합니다."
    >
      {!room || room.missions.length === 0 ? (
        <EmptyState title="미션 후보 없음" description="문서에서 추출된 mission이 필요합니다." />
      ) : (
        <div className={styles.stack}>
          {room.missions.map(mission => (
            <article className={styles.missionCard} key={mission.id}>
              <div className={styles.metaRow}>
                <span className={styles.title}>{mission.title}</span>
                <span className={styles.pill}>{mission.status}</span>
              </div>
              <p className={styles.muted}>
                goals {mission.goalCount} · completed {mission.completedGoalCount}
                {mission.sourceDocumentTitle ? ` · ${mission.sourceDocumentTitle}` : ''}
              </p>
            </article>
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function MissionKanbanPanel({ room }: { room?: CollaborationRoomView }) {
  const lanes = [
    { id: 'pending', label: 'Pending' },
    { id: 'active', label: 'Active' },
    { id: 'deployed', label: 'Deployed' },
  ] as const;
  return (
    <PanelShell
      eyebrow="Mission Kanban"
      title="팀 미션 보드"
      description="mission 상태별 분포를 회의 중 검토합니다."
    >
      {!room || room.missions.length === 0 ? (
        <EmptyState title="미션 없음" description="할당할 mission 후보가 없습니다." />
      ) : (
        <div className={styles.kanbanGrid}>
          {lanes.map(lane => (
            <section className={styles.kanbanLane} key={lane.id}>
              <strong>{lane.label}</strong>
              <div className={styles.stack}>
                {room.missions
                  .filter(mission => mission.status === lane.id)
                  .map(mission => (
                    <article className={styles.missionCard} key={mission.id}>
                      <span className={styles.title}>{mission.title}</span>
                      <p className={styles.muted}>goals {mission.goalCount}</p>
                    </article>
                  ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function AssignmentDetailPanel({ room }: { room?: CollaborationRoomView }) {
  const mission = room?.missions[0];
  return (
    <PanelShell
      eyebrow="Assignment Detail"
      title="할당 상세"
      description="첫 번째 mission의 담당 영역과 완료 조건을 확인합니다."
    >
      {!room || !mission ? (
        <EmptyState title="선택 mission 없음" description="할당할 mission 후보가 필요합니다." />
      ) : (
        <div className={styles.stack}>
          <Metric label="room" value={room.workAreaLabel} />
          <Metric label="goals" value={mission.goalCount} />
          <Metric label="completed" value={mission.completedGoalCount} />
          <div className={styles.fieldCard}>
            <span className={styles.eyebrow}>Mission</span>
            <h3 className={styles.cardTitle}>{mission.title}</h3>
            <p className={styles.muted}>
              {mission.sourceDocumentTitle ?? 'manual mission'} · {mission.status}
            </p>
          </div>
          <button className={styles.disabledAction} type="button" disabled>
            Mission assignment command 필요
          </button>
        </div>
      )}
    </PanelShell>
  );
}

export function ProgressReviewPanel({ room }: { room?: CollaborationRoomView }) {
  return (
    <PanelShell
      eyebrow="Progress Review"
      title="회의 진행 검토"
      description="문서, mission, 참여 준비 상태를 최종 확인합니다."
    >
      {!room ? (
        <EmptyState title="회의실 없음" description="회의실을 선택해 주세요." />
      ) : (
        <div className={styles.stack}>
          <div className={styles.metrics}>
            <Metric label="readiness" value={`${room.readiness}%`} />
            <Metric label="documents" value={room.documentCount} />
            <Metric label="missions" value={room.missionCount} />
          </div>
          <div className={styles.fieldCard}>
            <span className={styles.eyebrow}>Review Summary</span>
            <p className={styles.muted}>
              {room.title}은 {room.status} 상태입니다. Workspace 전환 전 문서 후보와 담당 mission을
              확인하세요.
            </p>
          </div>
          {room.missions.map(mission => (
            <article className={styles.missionCard} key={mission.id}>
              <span className={styles.title}>{mission.title}</span>
              <p className={styles.muted}>
                goals {mission.completedGoalCount}/{mission.goalCount} · {mission.status}
              </p>
            </article>
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function ReviewActionsPanel({ room }: { room?: CollaborationRoomView }) {
  return (
    <PanelShell
      eyebrow="Review Actions"
      title="검토 액션"
      description="workspace 전환과 미션 수정 command 준비 상태를 보여줍니다."
    >
      {!room ? (
        <EmptyState title="액션 없음" description="회의실을 선택하면 가능한 액션이 표시됩니다." />
      ) : (
        <div className={styles.stack}>
          <div className={styles.checkRow}>
            <span className={styles.title}>문서 연결</span>
            <span className={styles.pill}>{room.documentCount > 0 ? 'ready' : 'blocked'}</span>
          </div>
          <div className={styles.checkRow}>
            <span className={styles.title}>미션 연결</span>
            <span className={styles.pill}>{room.missionCount > 0 ? 'ready' : 'blocked'}</span>
          </div>
          <button className={styles.disabledAction} type="button" disabled>
            Workspace transition command 필요
          </button>
        </div>
      )}
    </PanelShell>
  );
}

export function MeetingDocumentListPanel({ room }: { room?: CollaborationRoomView }) {
  return (
    <PanelShell
      eyebrow="Meeting Documents"
      title="회의 자료"
      description="회의에 연결된 문서를 목록으로 확인합니다."
    >
      {!room || room.documents.length === 0 ? (
        <EmptyState title="회의 자료 없음" description="회의실에 연결된 문서가 없습니다." />
      ) : (
        <div className={styles.stack}>
          {room.documents.map(document => (
            <DocumentCard document={document} key={document.id} />
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function MeetingDocumentPreviewPanel({ room }: { room?: CollaborationRoomView }) {
  const document = room?.documents.find(item => item.active) ?? room?.documents[0];
  return (
    <PanelShell
      eyebrow="Document Preview"
      title="문서 미리보기"
      description="문서 본문 DTO 없이 snapshot metadata와 extraction 상태를 표시합니다."
    >
      {!document ? (
        <EmptyState title="문서 없음" description="미리볼 회의 자료가 없습니다." />
      ) : (
        <div className={styles.stack}>
          <div className={styles.fieldCard}>
            <span className={styles.eyebrow}>Document</span>
            <h3 className={styles.cardTitle}>{document.title}</h3>
            <p className={styles.muted}>
              {document.workAreaLabel} · {document.source} · due {document.dueDate}
            </p>
          </div>
          <div className={styles.metrics}>
            <Metric label="candidates" value={document.candidateCount} />
            <Metric label="missions" value={document.linkedMissionCount} />
            <Metric label="state" value={document.active ? 'active' : 'reference'} />
          </div>
        </div>
      )}
    </PanelShell>
  );
}

export function BridgeAnalysisPanel({ room }: { room?: CollaborationRoomView }) {
  return (
    <PanelShell
      eyebrow="Communication Bridge"
      title="Bridge Analysis"
      description="문서 후보와 mission agenda를 기준으로 정렬 지점을 확인합니다."
    >
      {!room ? (
        <EmptyState title="분석 대상 없음" description="회의실을 선택한 뒤 Bridge를 열어주세요." />
      ) : (
        <div className={styles.stack}>
          {room.agendas.map((agenda, index) => (
            <div className={styles.checkRow} key={`${agenda}-${index}`}>
              <span className={styles.title}>{agenda}</span>
              <span className={styles.pill}>align</span>
            </div>
          ))}
          <div className={styles.fieldCard}>
            <span className={styles.eyebrow}>Bridge guard</span>
            <p className={styles.muted}>
              용어 불일치와 번역 차이 분석은 transcript/read-model 계약이 추가되면 자동화합니다.
            </p>
          </div>
        </div>
      )}
    </PanelShell>
  );
}
