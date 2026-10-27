'use client';

import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { useNavigator } from '@/features/route/navigator';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor';
import { deployMissionWorkflow } from '@/application/workflows/deploy-mission';
import { confirmDeployMissionWorkflow } from '@/application/workflows/confirm-deploy-mission';
import { setMissionActiveWorkflow } from '@/application/workflows/mission-commands';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority';
import { LocalFileFinderModal } from '@/pages/workspace/components/chat/LocalFileFinderModal';
import { resolveAbsolutePath } from '@/pages/workspace/components/chat/local-fs-store';
import { MissionReportButton } from '../../../../../../../plugins/report-viewer/client/MissionReportButton';
import type {
  GoalStatusDto,
  MissionStatusDto,
  WorkspaceGoalSnapshotDto,
  WorkspaceMissionDetailSnapshotDto,
} from '@collab/app-board';
import { missionDetailToDescription } from './mission-detail.js';
import { MissionReportGoalDetails } from './mission-report-goal-details.js';

// ── Constants ─────────────────────────────────────────────────────────────────

const CATEGORY_COLORS: Record<string, string> = {
  Spec: '#8E97E8',
  Design: '#D070BC',
  Code: '#2C7CD1',
  QA: '#3BB371',
  Doc: '#E3A53A',
  Report: '#C77700',
  기타: '#8E9BB3',
};

type AgentKind = 'spec' | 'code' | 'design' | 'qa' | 'doc' | 'report';

const AGENT_META: Record<AgentKind, { name: string; color: string }> = {
  spec: { name: 'Spec', color: '#6366f1' },
  code: { name: 'Code', color: '#10b981' },
  design: { name: 'Design', color: '#B5489E' },
  qa: { name: 'QA', color: '#3BB371' },
  doc: { name: 'Doc', color: '#f59e0b' },
  report: { name: 'Report', color: '#ef4444' },
};

const LIFECYCLE_PHASES = [
  { id: 'discuss', label: '논의', color: '#8E97E8', bg: 'rgba(142,151,232,0.12)' },
  { id: 'deployed', label: '배포', color: '#3BB371', bg: 'rgba(59,179,113,0.12)' },
  { id: 'progress', label: '진행', color: '#2C7CD1', bg: 'rgba(44,124,209,0.12)' },
  { id: 'closed', label: '완료', color: '#8E9BB3', bg: 'rgba(142,155,179,0.12)' },
] as const;
type LifecyclePhase = (typeof LIFECYCLE_PHASES)[number]['id'];

const GOAL_STATUS_LABEL: Record<GoalStatusDto, string> = {
  planned: '대기',
  executing: '진행',
  decision_pending: '조정',
  fulfilled: '완료',
  rejected: '반려',
};

const GOAL_STATUS_COLOR: Record<GoalStatusDto, string> = {
  planned: '#8E9BB3',
  executing: 'var(--primary)',
  decision_pending: 'var(--warn)',
  fulfilled: '#3BB371',
  rejected: 'var(--danger)',
};

function toLifecyclePhase(status: MissionStatusDto): LifecyclePhase {
  if (status === 'active') return 'progress';
  if (status === 'deployed') return 'deployed';
  if ((status as string) === 'closed') return 'closed';
  return 'discuss';
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface Attachment {
  id: string;
  type: 'link' | 'code' | 'file' | 'image';
  name: string;
  url?: string;
  path?: string;
  relPath?: string;
  content?: string;
  dataUrl?: string;
  size?: number;
}

interface StepDraft {
  id: string;
  goalId?: string;
  goal: string;
  description: string;
  category: string;
  agentKind: AgentKind | null;
  agentInstruction: string;
  attachments: Attachment[];
  goalStatus?: GoalStatusDto;
  goalProgress?: number;
}

interface MissionReportMember {
  id: string;
  name: string;
  role: string;
  approved?: boolean;
}

interface MissionReportStep {
  id: string;
  label: string;
  title: string;
  description: string;
  category: string;
  agentKind: AgentKind | null;
  agentInstruction: string;
  attachments: Attachment[];
  goalStatus?: GoalStatusDto;
  goalProgress?: number;
}

interface MissionReportViewModel {
  reportId: string;
  title: string;
  status: LifecyclePhase;
  generatedAt: string;
  sourceTitle?: string;
  sourceIcon: string;
  teamName: string;
  dueDate?: string;
  assignee?: MissionReportMember;
  collaborators: MissionReportMember[];
  reviewers: MissionReportMember[];
  approvedCount: number;
  steps: MissionReportStep[];
  summary: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map(w => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function formatReportDate(value: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
}

function initSteps(
  goals: WorkspaceGoalSnapshotDto[],
  detail?: WorkspaceMissionDetailSnapshotDto,
): StepDraft[] {
  const extractedDescription = missionDetailToDescription(detail);
  return [...goals]
    .sort((a, b) => a.order - b.order)
    .map((g, index) => ({
      id: g.id,
      goalId: g.id,
      goal: g.title,
      description:
        missionDetailToDescription(g.detail) || (index === 0 ? extractedDescription : ''),
      category: '기타',
      agentKind: null,
      agentInstruction: '',
      attachments: [],
      goalStatus: g.status,
      goalProgress: g.progress,
    }));
}

// ── MissionEditorModal ────────────────────────────────────────────────────────

export function MissionEditorModal() {
  const { navigate } = useNavigator();
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);
  const missionEditorOpen = useWorkspaceMissionUiStore(s => s.missionEditorOpen);
  const setMissionEditorOpen = useWorkspaceMissionUiStore(s => s.setMissionEditorOpen);
  const selectMission = useWorkspaceMissionUiStore(s => s.selectMission);
  const setMissionFromEditor = useWorkspaceMissionUiStore(s => s.setMissionFromEditor);
  const setLaunchOrchestratorOnEnter = useWorkspaceMissionUiStore(
    s => s.setLaunchOrchestratorOnEnter,
  );
  const missionsById = useProjectWorkspaceStore(s => s.missionsById);
  const usersById = useProjectWorkspaceStore(s => s.usersById);
  const workAreasById = useProjectWorkspaceStore(s => s.workAreasById);
  const projectsById = useProjectWorkspaceStore(s => s.projectsById);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const authority = useTeamSessionAuthority(activeTeamId || undefined);
  const assignedWorkAreaIds = useProjectWorkspaceStore(s => s.assignedWorkAreaIds);
  const documentsById = useProjectWorkspaceStore(s => s.documentsById);
  const slotPluginMap = useProjectWorkspaceStore(s => s.slotPluginMap);

  const mission = selectedMissionId ? missionsById[selectedMissionId] : undefined;
  const sourceDoc = mission?.fromDocId ? documentsById[mission.fromDocId] : undefined;

  const executor = useMutationExecutor();

  // ── Local state ──────────────────────────────────────────────────────────────
  const [lcPhase, setLcPhase] = useState<LifecyclePhase>('discuss');
  const [title, setTitle] = useState('');
  const [steps, setSteps] = useState<StepDraft[]>([]);
  const [dueDate, setDueDate] = useState('');
  const [teamName, setTeamName] = useState('');
  const [assignee, setAssignee] = useState<string | null>(null);
  const [collaborators, setCollaborators] = useState<string[]>([]);
  const [reviewers, setReviewers] = useState<string[]>([]);
  const [approvals, setApprovals] = useState<Record<string, boolean>>({});
  const [activeStep, setActiveStep] = useState(0);
  const [highlightedStep, setHighlightedStep] = useState<number | null>(null);
  const [addingAttType, setAddingAttType] = useState<'link' | 'code' | null>(null);
  const [attStepIdx, setAttStepIdx] = useState<number | null>(null);
  const [fileFinderStepIdx, setFileFinderStepIdx] = useState<number | null>(null);
  const [linkInput, setLinkInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [showAssigneeMenu, setShowAssigneeMenu] = useState(false);
  const [deployedReportId, setDeployedReportId] = useState<string | null>(null);
  const [reportGeneratedAt, setReportGeneratedAt] = useState<string | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [deployError, setDeployError] = useState<string | null>(null);
  const [deployConfirmed, setDeployConfirmed] = useState(false);
  const [confirmingDeploy, setConfirmingDeploy] = useState(false);

  const stepRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Re-initialize when modal opens for a new mission
  useEffect(() => {
    if (!missionEditorOpen || !mission) return;
    setTitle(mission.title);
    setLcPhase(toLifecyclePhase(mission.status));
    const missionWorkAreaLabel = mission.workAreaId
      ? (workAreasById[mission.workAreaId]?.label ?? '')
      : '';
    const fallbackCategory = missionWorkAreaLabel || availableWorkAreas[0]?.label || '기타';
    setSteps(
      initSteps(mission.goals, mission.detail).map(step => ({
        ...step,
        category: fallbackCategory,
      })),
    );
    setAssignee(mission.goals.find(g => g.assigneeId)?.assigneeId ?? null);
    setTeamName(missionWorkAreaLabel);
    setCollaborators([]);
    setReviewers([]);
    setApprovals({});
    setDueDate(sourceDoc?.dueDate ?? '');
    setActiveStep(0);
    setAddingAttType(null);
    setAttStepIdx(null);
    setDeployedReportId(mission.reportId ?? null);
    setReportGeneratedAt(null);
    setReportModalOpen(false);
    setDeploying(false);
    setDeployError(null);
    setDeployConfirmed(!!mission.reportId);
    setConfirmingDeploy(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missionEditorOpen, selectedMissionId]);

  const allUsers = useMemo(() => Object.values(usersById), [usersById]);
  const availableWorkAreas = useMemo(() => {
    const project = projectsById[activeProjectId];
    const activeIds = project?.activeWorkAreaIds ?? [];
    const scopedIds =
      assignedWorkAreaIds.length > 0
        ? activeIds.filter(id => assignedWorkAreaIds.includes(id))
        : [];
    return scopedIds
      .map(id => workAreasById[id])
      .filter((area): area is NonNullable<typeof area> => Boolean(area));
  }, [activeProjectId, assignedWorkAreaIds, projectsById, workAreasById]);
  const defaultWorkAreaLabel =
    (mission?.workAreaId ? workAreasById[mission.workAreaId]?.label : undefined) ??
    availableWorkAreas[0]?.label ??
    '기타';
  const categoryColor = (category: string) =>
    availableWorkAreas.find(area => area.label === category || area.workAreaId === category)
      ?.color ??
    CATEGORY_COLORS[category] ??
    '#8E9BB3';
  const allApproved = reviewers.length > 0 && reviewers.every(id => approvals[id]);
  const approvedCount = reviewers.filter(id => approvals[id]).length;
  const curPhaseIdx = LIFECYCLE_PHASES.findIndex(p => p.id === lcPhase);
  const canDeploy = authority.canWrite && !(reviewers.length > 0 && !allApproved);
  const isReportViewerActive = slotPluginMap['report-content']?.includes('report-viewer') ?? false;
  const isLocked =
    !authority.canWrite || lcPhase === 'deployed' || lcPhase === 'progress' || lcPhase === 'closed';
  const availCollab = allUsers.filter(
    u =>
      u.userId !== assignee && !collaborators.includes(u.userId) && !reviewers.includes(u.userId),
  );
  const availReviewers = allUsers.filter(
    u =>
      u.userId !== assignee && !reviewers.includes(u.userId) && !collaborators.includes(u.userId),
  );
  const reportViewModel = useMemo<MissionReportViewModel | null>(() => {
    if (!deployedReportId) return null;
    const userMember = (
      id: string,
      role: string,
      approved?: boolean,
    ): MissionReportMember | null => {
      const user = usersById[id];
      if (!user) return null;
      return { id, name: user.displayName, role, approved };
    };
    return {
      reportId: deployedReportId,
      title: title.trim() || mission?.title || 'Untitled Mission',
      status: lcPhase,
      generatedAt: reportGeneratedAt ?? new Date().toISOString(),
      sourceTitle: sourceDoc?.title,
      sourceIcon: sourceDoc ? '📄' : '🧭',
      teamName: teamName || 'Product Team',
      dueDate: dueDate || undefined,
      assignee: assignee ? (userMember(assignee, '작업자') ?? undefined) : undefined,
      collaborators: collaborators
        .map(id => userMember(id, '공동 참여자'))
        .filter((m): m is MissionReportMember => Boolean(m)),
      reviewers: reviewers
        .map(id => userMember(id, '검토자', !!approvals[id]))
        .filter((m): m is MissionReportMember => Boolean(m)),
      approvedCount,
      steps: steps.map((step, idx) => ({
        id: step.id,
        label: `Goal ${idx + 1}`,
        title: step.goal.trim() || `Goal ${idx + 1}`,
        description: step.description.trim() || '상세 설명이 아직 작성되지 않았습니다.',
        category: step.category,
        agentKind: step.agentKind,
        agentInstruction: step.agentInstruction.trim(),
        attachments: step.attachments,
        goalStatus: step.goalStatus,
        goalProgress: step.goalProgress,
      })),
      summary:
        mission?.detail?.purpose?.trim() || `${steps.length}개의 Goal로 구성된 미션 보고서입니다.`,
    };
  }, [
    assignee,
    approvals,
    approvedCount,
    collaborators,
    deployedReportId,
    dueDate,
    lcPhase,
    mission?.detail?.purpose,
    mission?.title,
    reportGeneratedAt,
    reviewers,
    sourceDoc,
    steps,
    teamName,
    title,
    usersById,
  ]);

  useEffect(() => {
    if (!isReportViewerActive) setReportModalOpen(false);
  }, [isReportViewerActive]);

  useEffect(() => {
    if (!missionEditorOpen || availableWorkAreas.length === 0) return;
    const allowed = new Set(availableWorkAreas.map(area => area.label));
    const fallback = availableWorkAreas[0]?.label;
    if (!fallback) return;
    setSteps(prev =>
      prev.map(step => (allowed.has(step.category) ? step : { ...step, category: fallback })),
    );
  }, [availableWorkAreas, missionEditorOpen]);

  if (!missionEditorOpen || !mission) return null;

  const activeMission = mission;
  const userId = assignee ?? activeMission.goals.find(g => g.assigneeId)?.assigneeId ?? 'unknown';

  // ── Handlers ─────────────────────────────────────────────────────────────────
  function handleClose() {
    setMissionEditorOpen(false);
    selectMission(undefined);
  }

  function handleGoToWorkspace() {
    setLcPhase('progress');
    setReportModalOpen(false);
    if (authority.canWrite) {
      void executor.runSettled(setMissionActiveWorkflow, {
        missionId: activeMission.id,
        documentId: activeMission.fromDocId,
      });
      setMissionFromEditor(true);
      setLaunchOrchestratorOnEnter(true);
    }
    setMissionEditorOpen(false);
    navigate('workspace');
  }

  function buildConfirmInput(reportId: string) {
    return {
      missionId: activeMission.id,
      reportId,
      title: title.trim() || activeMission.title,
      confirmedAt: new Date().toISOString(),
      sourceDocumentId: activeMission.fromDocId,
      sourceDocumentTitle: sourceDoc?.title,
      teamName: teamName || 'Product Team',
      assigneeId: assignee ?? undefined,
      collaboratorIds: collaborators,
      reviewerIds: reviewers,
      goals: steps.map(s => ({
        id: s.goalId ?? s.id,
        title: s.goal.trim() || s.id,
        category: s.category,
        agentKind: s.agentKind,
        status: s.goalStatus,
        progress: s.goalProgress,
      })),
      scope: { teamId: activeMission.teamId, projectId: activeMission.projectId, userId },
    };
  }

  async function handleConfirm() {
    if (!authority.canWrite || !deployedReportId || confirmingDeploy) return;
    setConfirmingDeploy(true);
    setDeployError(null);
    try {
      await executor.run(confirmDeployMissionWorkflow, buildConfirmInput(deployedReportId));
      setDeployConfirmed(true);
      setLcPhase('deployed');
      setReportModalOpen(false);
    } catch (err) {
      setDeployError(err instanceof Error ? err.message : '배포 확정에 실패했습니다');
    } finally {
      setConfirmingDeploy(false);
    }
  }

  async function handleDeploy() {
    if (!canDeploy || deploying || !mission) return;
    setDeploying(true);
    setDeployError(null);
    try {
      const result = await executor.run(deployMissionWorkflow, {
        teamId: activeTeamId,
        missionId: mission.id,
        missionTitle: title,
        sections: steps.map((step, idx) => ({
          id: step.id,
          goalId: step.goalId,
          title: step.goal.trim() || `Step ${idx + 1}`,
          summary:
            step.description.trim() ||
            step.category ||
            GOAL_STATUS_LABEL[step.goalStatus ?? 'planned'],
          order: idx,
        })),
        sourceDocumentId: mission.fromDocId,
      });
      setDeployedReportId(result.reportId);
      setReportGeneratedAt(new Date().toISOString());

      if (isReportViewerActive) {
        // Plugin active: open modal for review → user clicks "배포 확정" → lcPhase becomes 'deployed'
        setReportModalOpen(true);
      } else {
        // Plugin inactive: confirm immediately → lcPhase = 'deployed'
        setConfirmingDeploy(true);
        try {
          await executor.run(confirmDeployMissionWorkflow, buildConfirmInput(result.reportId));
          setDeployConfirmed(true);
        } finally {
          setConfirmingDeploy(false);
        }
        setLcPhase('deployed');
      }
    } catch (err) {
      setDeployError(err instanceof Error ? err.message : '미션 배포에 실패했습니다');
    } finally {
      setDeploying(false);
    }
  }

  function flashStep(idx: number, stepId: string) {
    setActiveStep(idx);
    setHighlightedStep(idx);
    setTimeout(() => setHighlightedStep(null), 1400);
    setTimeout(
      () => stepRefs.current[stepId]?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      30,
    );
  }

  function updateStep(idx: number, patch: Partial<StepDraft>) {
    setSteps(prev => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }

  function addStep() {
    const newId = 'step-' + Date.now();
    const newIdx = steps.length;
    setSteps(prev => [
      ...prev,
      {
        id: newId,
        goal: '',
        description: '',
        category: prev[prev.length - 1]?.category ?? defaultWorkAreaLabel,
        agentKind: null,
        agentInstruction: '',
        attachments: [],
      },
    ]);
    setTimeout(() => flashStep(newIdx, newId), 80);
  }

  function removeStep(idx: number) {
    if (steps.length <= 1) return;
    setSteps(prev => prev.filter((_, i) => i !== idx));
    setActiveStep(prev => Math.max(0, Math.min(prev, steps.length - 2)));
  }

  function addAttachment(stepIdx: number, att: Omit<Attachment, 'id'>) {
    setSteps(prev =>
      prev.map((s, i) =>
        i === stepIdx
          ? { ...s, attachments: [...s.attachments, { id: 'att-' + Date.now(), ...att }] }
          : s,
      ),
    );
  }

  function removeAttachment(stepIdx: number, attId: string) {
    setSteps(prev =>
      prev.map((s, i) =>
        i === stepIdx ? { ...s, attachments: s.attachments.filter(a => a.id !== attId) } : s,
      ),
    );
  }

  function confirmLink() {
    if (linkInput.trim() && attStepIdx !== null)
      addAttachment(attStepIdx, { type: 'link', url: linkInput.trim(), name: linkInput.trim() });
    setLinkInput('');
    setAddingAttType(null);
    setAttStepIdx(null);
  }

  function confirmCode() {
    if (codeInput.trim() && attStepIdx !== null)
      addAttachment(attStepIdx, { type: 'code', content: codeInput, name: '코드 스니펫' });
    setCodeInput('');
    setAddingAttType(null);
    setAttStepIdx(null);
  }

  function attachLocalFiles(
    files: { relPath?: string; path?: string; name: string; content?: string }[],
  ) {
    if (fileFinderStepIdx === null) return;
    files.forEach(file => {
      addAttachment(fileFinderStepIdx, {
        type: 'file',
        name: file.name,
        relPath: file.relPath,
        path: file.path ?? (file.relPath ? resolveAbsolutePath(file.relPath) : undefined),
        content: file.content,
      });
    });
    setFileFinderStepIdx(null);
  }

  function handleStepPaste(event: React.ClipboardEvent<HTMLTextAreaElement>, stepIdx: number) {
    const imageItems = [...event.clipboardData.items].filter(item =>
      item.type.startsWith('image/'),
    );
    if (imageItems.length === 0) return;
    event.preventDefault();

    imageItems.forEach((item, index) => {
      const file = item.getAsFile();
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl) return;
        addAttachment(stepIdx, {
          type: 'image',
          name: file.name || `붙여넣은 이미지 ${index + 1}`,
          dataUrl,
          size: file.size,
        });
      };
      reader.readAsDataURL(file);
    });
  }

  function toggleCollaborator(id: string) {
    setCollaborators(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  }
  function toggleReviewer(id: string) {
    setReviewers(prev => {
      const r = prev.includes(id);
      if (r)
        setApprovals(a => {
          const n = { ...a };
          delete n[id];
          return n;
        });
      return r ? prev.filter(x => x !== id) : [...prev, id];
    });
  }
  function toggleApproval(id: string) {
    setApprovals(prev => ({ ...prev, [id]: !prev[id] }));
  }

  const iconBtnStyle: React.CSSProperties = {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: 4,
    borderRadius: 6,
    display: 'flex',
    alignItems: 'center',
    color: 'var(--fg-subtle)',
    transition: 'background 100ms',
  };
  const sectionLabel: React.CSSProperties = {
    fontSize: 9,
    fontWeight: 700,
    color: 'var(--fg-subtle)',
    textTransform: 'uppercase',
    letterSpacing: '0.09em',
    marginBottom: 6,
  };

  return (
    <>
      <div
        onClick={handleClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.52)',
          zIndex: 200,
          backdropFilter: 'blur(4px)',
        }}
      />
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 201,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          pointerEvents: 'none',
        }}
      >
        <div
          onClick={e => e.stopPropagation()}
          style={{
            width: '100%',
            maxWidth: 940,
            height: '90vh',
            maxHeight: 780,
            background: 'var(--bg)',
            borderRadius: 16,
            border: '1px solid var(--border)',
            boxShadow: '0 32px 80px rgba(0,0,0,0.35)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            pointerEvents: 'all',
          }}
        >
          {/* ── 헤더 ── */}
          <div
            style={{
              padding: '11px 18px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: 'var(--bg-elev-1)',
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              onClick={handleClose}
              style={iconBtnStyle}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.background = 'var(--bg-subtle)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.background = 'none';
              }}
            >
              ✕
            </button>
            <div style={{ flex: 1, fontSize: 11.5, color: 'var(--fg-subtle)' }}>
              {sourceDoc ? (
                <>
                  <span>📋 </span>
                  <span>{sourceDoc.title.split(' · ')[0]}</span>
                  <span style={{ margin: '0 5px', opacity: 0.4 }}>→</span>
                  <span>미션 편집</span>
                </>
              ) : (
                '새 미션'
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* 승인 대기 안내 (논의 단계에서만) */}
              {lcPhase === 'discuss' && reviewers.length > 0 && !allApproved && (
                <span
                  style={{
                    fontSize: 11,
                    color: 'var(--warn)',
                    fontWeight: 500,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  ⏳ {approvedCount}/{reviewers.length} 승인
                </span>
              )}
              {/* report-viewer 플러그인: 배포/진행 미션의 보고서를 워크스페이스 이동 전 확인 */}
              {(lcPhase === 'deployed' || lcPhase === 'progress') &&
                isReportViewerActive &&
                deployedReportId && (
                  <MissionReportButton onClick={() => setReportModalOpen(true)} />
                )}
              {/* 상태별 메인 액션 */}
              {lcPhase === 'closed' ? (
                <span
                  style={{
                    height: 28,
                    padding: '0 12px',
                    borderRadius: 6,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 12,
                    fontWeight: 700,
                    background: 'var(--bg-elev-2)',
                    border: '1px solid var(--border)',
                    color: 'var(--fg-subtle)',
                  }}
                >
                  완료
                </span>
              ) : lcPhase === 'deployed' || lcPhase === 'progress' ? (
                <button
                  type="button"
                  onClick={handleGoToWorkspace}
                  style={{
                    height: 28,
                    padding: '0 14px',
                    borderRadius: 6,
                    fontFamily: 'inherit',
                    border: '1px solid transparent',
                    background: '#2C7CD1',
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {authority.canWrite ? '내 워크스페이스로 이동' : '워크스페이스 보기'}
                </button>
              ) : (
                /* 논의 단계: 미션 배포 */
                <button
                  type="button"
                  disabled={!canDeploy || deploying}
                  onClick={handleDeploy}
                  style={{
                    height: 28,
                    padding: '0 12px',
                    borderRadius: 6,
                    fontFamily: 'inherit',
                    border: canDeploy ? '1px solid transparent' : '1px solid var(--border)',
                    background: canDeploy ? 'var(--primary)' : 'var(--bg-elev-2)',
                    color: canDeploy ? '#fff' : 'var(--fg)',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: canDeploy && !deploying ? 'pointer' : 'default',
                    opacity: canDeploy && !deploying ? 1 : 0.5,
                    transition: 'opacity 120ms',
                  }}
                >
                  {deploying ? '배포 중…' : '미션 배포'}
                </button>
              )}
            </div>
          </div>

          {/* ── 라이프사이클 스텝퍼 ── */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '11px 22px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--bg-elev-1)',
              flexShrink: 0,
            }}
          >
            {LIFECYCLE_PHASES.map((phase, pi) => {
              const done = pi < curPhaseIdx;
              const current = pi === curPhaseIdx;
              return (
                <React.Fragment key={phase.id}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <span
                      style={{
                        width: 21,
                        height: 21,
                        borderRadius: '50%',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: done ? phase.color : current ? phase.bg : 'var(--bg-inset)',
                        border: `1.5px solid ${done || current ? phase.color : 'var(--border)'}`,
                        color: done ? '#fff' : current ? phase.color : 'var(--fg-subtle)',
                        fontSize: 10,
                        fontWeight: 800,
                        boxShadow: current ? `0 0 0 3px ${phase.color}26` : 'none',
                        transition: 'all 160ms',
                      }}
                    >
                      {done ? '✓' : pi + 1}
                    </span>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: current ? 700 : 500,
                        color: done || current ? phase.color : 'var(--fg-subtle)',
                        whiteSpace: 'nowrap',
                        transition: 'color 160ms',
                      }}
                    >
                      {phase.label}
                    </span>
                  </div>
                  {pi < LIFECYCLE_PHASES.length - 1 && (
                    <div
                      style={{
                        flex: 1,
                        minWidth: 16,
                        height: 1.5,
                        margin: '0 12px',
                        background: pi < curPhaseIdx ? phase.color : 'var(--border)',
                        transition: 'background 160ms',
                      }}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* ── 바디 ── */}
          <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
            {/* ── 좌: 사이드바 ── */}
            <div
              style={{
                width: 222,
                flexShrink: 0,
                borderRight: '1px solid var(--border)',
                background: 'var(--bg-elev-1)',
                overflowY: 'auto',
                overflowX: 'hidden',
                position: 'relative',
              }}
            >
              {/* Sticky 메타 섹션 */}
              <div
                style={{
                  position: 'sticky',
                  top: 0,
                  zIndex: 10,
                  background: 'var(--bg-elev-1)',
                  borderBottom: '1px solid var(--border)',
                  padding: '14px 12px 16px',
                }}
              >
                {/* 팀 이름 */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    marginBottom: 14,
                    paddingBottom: 14,
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      flexShrink: 0,
                      background: teamName ? 'var(--primary-soft)' : 'var(--bg-inset)',
                      border: `1px solid ${teamName ? 'transparent' : 'var(--border)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <span style={{ fontSize: 14 }}>👥</span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ ...sectionLabel, marginBottom: 3 }}>팀 이름</div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: 'var(--fg)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {teamName || 'Product Team'}
                    </div>
                  </div>
                </div>

                {/* 작업자 */}
                <div style={{ marginBottom: 12 }}>
                  <div style={sectionLabel}>작업자</div>
                  <div
                    onClick={() => setShowAssigneeMenu(v => !v)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      padding: '7px 9px',
                      borderRadius: 8,
                      background: 'var(--bg-inset)',
                      border: '1px solid var(--border)',
                      cursor: 'pointer',
                    }}
                  >
                    {assignee && usersById[assignee] ? (
                      <>
                        <span
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: '50%',
                            background: 'var(--primary)',
                            color: '#fff',
                            fontSize: 11,
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {initials(usersById[assignee]!.displayName)}
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 12.5,
                              fontWeight: 600,
                              color: 'var(--fg)',
                              lineHeight: 1.3,
                            }}
                          >
                            {usersById[assignee]!.displayName}
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)', marginTop: 1 }}>
                            작업자
                          </div>
                        </div>
                      </>
                    ) : (
                      <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>담당자 미지정</span>
                    )}
                  </div>
                  {showAssigneeMenu && (
                    <div
                      style={{
                        marginTop: 4,
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        background: 'var(--bg-elev-2)',
                        overflow: 'hidden',
                      }}
                    >
                      {allUsers
                        .filter(
                          u => !collaborators.includes(u.userId) && !reviewers.includes(u.userId),
                        )
                        .map(u => (
                          <button
                            key={u.userId}
                            type="button"
                            onClick={() => {
                              setAssignee(u.userId);
                              setShowAssigneeMenu(false);
                            }}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              width: '100%',
                              padding: '7px 10px',
                              fontFamily: 'inherit',
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              fontSize: 12,
                              color: assignee === u.userId ? 'var(--primary-soft-fg)' : 'var(--fg)',
                            }}
                          >
                            <span
                              style={{
                                width: 20,
                                height: 20,
                                borderRadius: '50%',
                                background:
                                  assignee === u.userId ? 'var(--primary)' : 'var(--bg-inset)',
                                color: assignee === u.userId ? '#fff' : 'var(--fg-subtle)',
                                fontSize: 9,
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              {initials(u.displayName)}
                            </span>
                            {u.displayName}
                            {assignee === u.userId && (
                              <span style={{ marginLeft: 'auto', fontSize: 11 }}>✓</span>
                            )}
                          </button>
                        ))}
                    </div>
                  )}
                </div>

                {/* 작업 상태 */}
                <div style={{ marginBottom: 12 }}>
                  <div style={sectionLabel}>작업 상태</div>
                  {(() => {
                    const ph = LIFECYCLE_PHASES.find(p => p.id === lcPhase) ?? LIFECYCLE_PHASES[0];
                    return (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: `1px solid ${ph.color}55`,
                          background: ph.bg,
                        }}
                      >
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: ph.color,
                            flexShrink: 0,
                            boxShadow: `0 0 0 3px ${ph.color}30`,
                          }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: ph.color }}>
                            {ph.label}
                          </div>
                        </div>
                        <span
                          style={{
                            fontSize: 9,
                            fontWeight: 700,
                            color: ph.color,
                            opacity: 0.7,
                            textTransform: 'uppercase',
                            letterSpacing: '0.06em',
                            flexShrink: 0,
                          }}
                        >
                          자동
                        </span>
                      </div>
                    );
                  })()}
                </div>

                {/* 마감일 */}
                <div>
                  <div style={sectionLabel}>마감일</div>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '7px 10px',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      background: 'var(--bg-inset)',
                      color: 'var(--fg)',
                      fontSize: 12,
                      fontFamily: 'inherit',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* 작업 단계 목록 */}
              <div style={{ padding: '14px 10px 6px' }}>
                <div
                  style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    color: 'var(--fg-subtle)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    paddingLeft: 10,
                    marginBottom: 8,
                  }}
                >
                  작업 단계
                </div>
                {steps.map((s, i) => {
                  const cc = categoryColor(s.category);
                  const isActive = activeStep === i;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => flashStep(i, s.id)}
                      onMouseEnter={e => {
                        if (!isActive)
                          (e.currentTarget as HTMLElement).style.background = 'var(--bg-subtle)';
                      }}
                      onMouseLeave={e => {
                        if (!isActive)
                          (e.currentTarget as HTMLElement).style.background = 'transparent';
                      }}
                      style={{
                        display: 'block',
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        borderRadius: 8,
                        marginBottom: 2,
                        background: isActive ? 'var(--primary-soft)' : 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                        color: isActive ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                        transition: 'background 100ms',
                      }}
                    >
                      <div
                        style={{
                          fontSize: 9.5,
                          fontWeight: 700,
                          letterSpacing: '0.06em',
                          color: isActive ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)',
                          marginBottom: 2,
                          textTransform: 'uppercase',
                        }}
                      >
                        Step {i + 1}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 500,
                          color: isActive ? 'var(--primary-soft-fg)' : 'var(--fg)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {s.goal || (
                          <span style={{ opacity: 0.45, fontStyle: 'italic' }}>목표 없음</span>
                        )}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          marginTop: 5,
                          flexWrap: 'wrap',
                        }}
                      >
                        {s.category && (
                          <span
                            style={{
                              fontSize: 9.5,
                              fontWeight: 600,
                              padding: '1px 7px',
                              borderRadius: 999,
                              background: cc + '28',
                              color: cc,
                            }}
                          >
                            {s.category}
                          </span>
                        )}
                        {s.goalStatus && (
                          <span
                            style={{
                              fontSize: 9.5,
                              fontWeight: 600,
                              color: GOAL_STATUS_COLOR[s.goalStatus],
                            }}
                          >
                            · {GOAL_STATUS_LABEL[s.goalStatus]}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={addStep}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = 'var(--primary)';
                    (e.currentTarget as HTMLElement).style.color = 'var(--primary-soft-fg)';
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
                    (e.currentTarget as HTMLElement).style.color = 'var(--fg-subtle)';
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    width: '100%',
                    padding: '7px 10px',
                    borderRadius: 8,
                    marginTop: 4,
                    background: 'none',
                    border: '1px dashed var(--border)',
                    color: 'var(--fg-subtle)',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    fontSize: 11.5,
                    transition: 'border-color 100ms, color 100ms',
                  }}
                >
                  + 단계 추가
                </button>
              </div>

              {/* 공동 참여자 */}
              <SidebarSection
                title="공동 참여자"
                badge={collaborators.length ? `${collaborators.length}명` : undefined}
              >
                {collaborators.length > 0 && (
                  <div
                    style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 9 }}
                  >
                    {collaborators.map(id => {
                      const u = usersById[id];
                      return u ? (
                        <div
                          key={id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 9,
                            padding: '6px 9px',
                            borderRadius: 8,
                            background: 'var(--bg-inset)',
                            border: '1px solid var(--border)',
                          }}
                        >
                          <Avatar name={u.displayName} size={20} />
                          <span
                            style={{
                              fontSize: 11.5,
                              color: 'var(--fg)',
                              fontWeight: 500,
                              flex: 1,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {u.displayName}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCollaborator(id)}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              padding: 0,
                              display: 'flex',
                              color: 'var(--fg-subtle)',
                              flexShrink: 0,
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      ) : null;
                    })}
                  </div>
                )}
                {availCollab.length > 0 ? (
                  <div>
                    <div
                      style={{
                        fontSize: 9,
                        fontWeight: 700,
                        color: 'var(--fg-subtle)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.07em',
                        marginBottom: 6,
                      }}
                    >
                      추가 가능
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {availCollab.map(u => (
                        <UserAddButton
                          key={u.userId}
                          name={u.displayName}
                          onClick={() => toggleCollaborator(u.userId)}
                        />
                      ))}
                    </div>
                  </div>
                ) : collaborators.length === 0 ? (
                  <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>
                    추가할 수 있는 팀원이 없어요
                  </div>
                ) : null}
              </SidebarSection>

              {/* 검토자 */}
              <SidebarSection
                title="검토자"
                badge={
                  reviewers.length > 0 ? `${approvedCount}/${reviewers.length} 승인` : undefined
                }
                badgeColor={allApproved ? '#3BB371' : undefined}
              >
                {reviewers.length === 0 && (
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 7,
                      marginBottom: 9,
                      background: 'var(--bg-subtle)',
                      fontSize: 11,
                      color: 'var(--fg-subtle)',
                      lineHeight: 1.5,
                    }}
                  >
                    검토자를 지정하면 전원 승인 후 배포가 활성화됩니다.
                  </div>
                )}
                {reviewers.length > 0 && (
                  <div
                    style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 9 }}
                  >
                    {reviewers.map(id => {
                      const u = usersById[id];
                      const approved = !!approvals[id];
                      return u ? (
                        <div
                          key={id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: '6px 9px',
                            borderRadius: 8,
                            background: approved ? 'rgba(59,179,113,0.08)' : 'var(--bg-inset)',
                            border: `1px solid ${approved ? 'rgba(59,179,113,0.3)' : 'var(--border)'}`,
                          }}
                        >
                          <Avatar name={u.displayName} size={20} />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                fontSize: 11.5,
                                color: 'var(--fg)',
                                fontWeight: 500,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {u.displayName}
                            </div>
                            <div
                              style={{
                                fontSize: 10,
                                color: approved ? '#3BB371' : 'var(--fg-subtle)',
                                marginTop: 1,
                              }}
                            >
                              {approved ? '승인 완료' : '검토 대기'}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleApproval(id)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: 22,
                              height: 22,
                              borderRadius: '50%',
                              flexShrink: 0,
                              cursor: 'pointer',
                              border: `1px solid ${approved ? '#3BB371' : 'var(--border-strong)'}`,
                              background: approved ? '#3BB371' : 'transparent',
                              transition: 'all 150ms',
                            }}
                          >
                            {approved && <span style={{ color: '#fff', fontSize: 12 }}>✓</span>}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleReviewer(id)}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              padding: 2,
                              display: 'flex',
                              color: 'var(--fg-subtle)',
                              flexShrink: 0,
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      ) : null;
                    })}
                  </div>
                )}
                {allApproved && reviewers.length > 0 && (
                  <div
                    style={{
                      padding: '7px 10px',
                      borderRadius: 7,
                      marginBottom: 9,
                      background: 'rgba(59,179,113,0.1)',
                      border: '1px solid rgba(59,179,113,0.3)',
                      fontSize: 11,
                      color: '#3BB371',
                      fontWeight: 500,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    ✓ 전원 승인 — 배포 가능
                  </div>
                )}
                {availReviewers.length > 0 && (
                  <div>
                    <div
                      style={{
                        fontSize: 9,
                        fontWeight: 700,
                        color: 'var(--fg-subtle)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.07em',
                        marginBottom: 6,
                      }}
                    >
                      검토자 지정
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {availReviewers.map(u => (
                        <UserAddButton
                          key={u.userId}
                          name={u.displayName}
                          onClick={() => toggleReviewer(u.userId)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </SidebarSection>
            </div>

            {/* ── 우: 문서 편집기 ── */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                minWidth: 0,
                overflow: 'hidden',
              }}
            >
              <style>{`
                @keyframes nd-step-highlight {
                  0%, 12% { background: var(--primary-soft); }
                  100%     { background: transparent; }
                }
                .nd-step-hl { animation: nd-step-highlight 1400ms ease-out forwards; border-radius: 12px; }
              `}</style>
              <div style={{ flex: 1, overflowY: 'auto' }}>
                {isLocked && (
                  <div
                    style={{
                      margin: '16px 20px 0',
                      padding: '9px 14px',
                      borderRadius: 8,
                      background: 'var(--bg-elev-1)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span style={{ fontSize: 13 }}>🔒</span>
                    <span style={{ fontSize: 12, color: 'var(--fg-muted)', fontWeight: 500 }}>
                      {lcPhase === 'deployed' &&
                        '배포된 미션입니다 — 워크스페이스로 이동하여 작업을 시작하세요.'}
                      {lcPhase === 'progress' && '진행 중인 미션입니다.'}
                      {lcPhase === 'closed' && '완료된 미션입니다 — 수정할 수 없습니다.'}
                    </span>
                  </div>
                )}
                <div style={{ maxWidth: 680, margin: '0 auto', padding: '36px 44px 72px' }}>
                  {/* 출처 + 에이전트 배지 */}
                  <div
                    style={{
                      display: 'flex',
                      gap: 8,
                      marginBottom: 18,
                      flexWrap: 'wrap',
                      alignItems: 'center',
                    }}
                  >
                    {sourceDoc && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '3px 10px',
                          borderRadius: 6,
                          background: 'var(--primary-soft)',
                          fontSize: 11,
                          color: 'var(--primary-soft-fg)',
                          fontWeight: 500,
                        }}
                      >
                        📄 {sourceDoc.title.split(' · ')[0]}
                      </span>
                    )}
                    {steps
                      .flatMap(s => (s.agentKind ? [s.agentKind] : []))
                      .filter((v, i, a) => a.indexOf(v) === i)
                      .map(kind => (
                        <span
                          key={kind}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '3px 8px',
                            borderRadius: 6,
                            background: AGENT_META[kind].color + '18',
                            border: `1px solid ${AGENT_META[kind].color}40`,
                            fontSize: 11,
                            color: AGENT_META[kind].color,
                            fontWeight: 600,
                          }}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: AGENT_META[kind].color,
                            }}
                          />
                          {AGENT_META[kind].name}
                        </span>
                      ))}
                  </div>

                  {/* 편집 가능한 제목 */}
                  <textarea
                    value={title}
                    readOnly={isLocked}
                    onChange={
                      isLocked
                        ? undefined
                        : e => {
                            setTitle(e.target.value);
                            e.target.style.height = 'auto';
                            e.target.style.height = e.target.scrollHeight + 'px';
                          }
                    }
                    placeholder="미션 제목..."
                    rows={1}
                    style={{
                      width: '100%',
                      border: 'none',
                      outline: 'none',
                      resize: 'none',
                      fontSize: 28,
                      fontWeight: 800,
                      letterSpacing: '-0.03em',
                      color: 'var(--fg)',
                      background: 'transparent',
                      fontFamily: 'inherit',
                      lineHeight: 1.2,
                      padding: 0,
                      boxSizing: 'border-box',
                      overflow: 'hidden',
                      marginBottom: 18,
                      cursor: isLocked ? 'default' : undefined,
                    }}
                  />

                  {/* 인라인 메타 칩 */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 6,
                      alignItems: 'center',
                      marginBottom: 28,
                      paddingBottom: 22,
                      borderBottom: '2px solid var(--border)',
                    }}
                  >
                    {(() => {
                      const ph = LIFECYCLE_PHASES.find(p => p.id === lcPhase);
                      return ph ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '3px 10px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            background: ph.bg,
                            color: ph.color,
                          }}
                        >
                          <span
                            style={{
                              width: 5,
                              height: 5,
                              borderRadius: '50%',
                              background: ph.color,
                              flexShrink: 0,
                            }}
                          />
                          {ph.label}
                        </span>
                      ) : null;
                    })()}
                    {dueDate && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '3px 10px',
                          borderRadius: 999,
                          fontSize: 11,
                          background: 'var(--bg-elev-2)',
                          border: '1px solid var(--border)',
                          color: 'var(--fg-muted)',
                        }}
                      >
                        📅 {dueDate}
                      </span>
                    )}
                    {teamName && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '3px 10px',
                          borderRadius: 999,
                          fontSize: 11,
                          background: 'var(--bg-elev-2)',
                          border: '1px solid var(--border)',
                          color: 'var(--fg-muted)',
                        }}
                      >
                        {teamName}
                      </span>
                    )}
                    {assignee && usersById[assignee] && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '2px 9px 2px 4px',
                          borderRadius: 999,
                          fontSize: 11,
                          background: 'var(--bg-elev-2)',
                          border: '1px solid var(--border)',
                          color: 'var(--fg-muted)',
                        }}
                      >
                        <span
                          style={{
                            width: 16,
                            height: 16,
                            borderRadius: '50%',
                            background: 'var(--primary)',
                            color: '#fff',
                            fontSize: 8,
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {initials(usersById[assignee]!.displayName)}
                        </span>
                        {usersById[assignee]!.displayName}
                      </span>
                    )}
                    {reviewers.length > 0 && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '3px 10px',
                          borderRadius: 999,
                          fontSize: 11,
                          background: allApproved ? 'rgba(59,179,113,0.12)' : 'var(--bg-elev-2)',
                          border: `1px solid ${allApproved ? 'rgba(59,179,113,0.35)' : 'var(--border)'}`,
                          color: allApproved ? '#3BB371' : 'var(--fg-muted)',
                          fontWeight: allApproved ? 600 : 400,
                        }}
                      >
                        {allApproved ? '✓' : '⏳'} 검토 {approvedCount}/{reviewers.length}
                      </span>
                    )}
                  </div>

                  {/* 원문 컨텍스트 */}
                  {sourceDoc && (
                    <div
                      style={{
                        borderLeft: '3px solid var(--primary)',
                        borderRadius: '0 8px 8px 0',
                        padding: '10px 16px',
                        marginBottom: 30,
                        background: 'var(--primary-soft)',
                      }}
                    >
                      <div
                        style={{
                          fontSize: 9.5,
                          fontWeight: 700,
                          color: 'var(--primary-soft-fg)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.08em',
                          marginBottom: 7,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        📄 원문 컨텍스트
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.7 }}>
                        {sourceDoc.title}
                      </div>
                    </div>
                  )}

                  {/* 미션 목표 헤더 */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 20,
                      paddingBottom: 12,
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <span
                      style={{
                        width: 3,
                        height: 14,
                        background: 'var(--primary)',
                        borderRadius: 999,
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--fg)' }}>
                      미션 목표
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                      각 단계가 곧 미션의 목표입니다 · {steps.length}개
                    </span>
                  </div>

                  {/* 단계 블록 */}
                  {steps.map((s, i) => {
                    const cc = categoryColor(s.category);
                    const isAtt = attStepIdx === i;
                    return (
                      <div
                        key={s.id}
                        ref={el => {
                          stepRefs.current[s.id] = el;
                        }}
                        className={highlightedStep === i ? 'nd-step-hl' : ''}
                        style={{ padding: '4px 16px', marginBottom: 0 }}
                      >
                        {i > 0 && (
                          <div
                            style={{
                              height: 1,
                              background: 'var(--border)',
                              margin: '20px 0 24px',
                              opacity: 0.6,
                            }}
                          />
                        )}

                        {/* §N + 제목 input + 카테고리 칩 */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 12,
                            marginBottom: 8,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 11.5,
                              fontWeight: 800,
                              color: cc,
                              letterSpacing: '0.04em',
                              paddingTop: 4,
                              minWidth: 28,
                              flexShrink: 0,
                              opacity: 0.85,
                              fontFamily: 'monospace',
                            }}
                          >
                            §{i + 1}
                          </span>
                          <input
                            value={s.goal}
                            readOnly={isLocked}
                            onChange={
                              isLocked ? undefined : e => updateStep(i, { goal: e.target.value })
                            }
                            placeholder={`Step ${i + 1} 목표를 입력하세요`}
                            style={{
                              flex: 1,
                              border: 'none',
                              outline: 'none',
                              background: 'transparent',
                              fontFamily: 'inherit',
                              fontSize: 18,
                              fontWeight: 700,
                              color: 'var(--fg)',
                              letterSpacing: '-0.01em',
                              boxSizing: 'border-box',
                              cursor: isLocked ? 'default' : undefined,
                            }}
                          />
                          <div
                            style={{
                              display: 'flex',
                              gap: 6,
                              flexShrink: 0,
                              flexWrap: 'wrap',
                              maxWidth: 280,
                              justifyContent: 'flex-end',
                              paddingTop: 0,
                            }}
                          >
                            {availableWorkAreas.length > 0 ? (
                              availableWorkAreas.map(area => {
                                const catC = area.color ?? '#8E9BB3';
                                const isAct = s.category === area.label;
                                return (
                                  <button
                                    key={area.workAreaId}
                                    type="button"
                                    onClick={() => updateStep(i, { category: area.label })}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 7,
                                      minHeight: 30,
                                      padding: '0 10px 0 7px',
                                      borderRadius: 10,
                                      fontSize: 11,
                                      fontWeight: isAct ? 750 : 550,
                                      cursor: 'pointer',
                                      fontFamily: 'inherit',
                                      border: `1px solid ${isAct ? catC : 'var(--border)'}`,
                                      background: isAct
                                        ? `linear-gradient(90deg, ${catC}24, var(--bg-inset) 72%)`
                                        : 'var(--bg-inset)',
                                      color: isAct ? 'var(--fg)' : 'var(--fg-muted)',
                                      boxShadow: isAct
                                        ? `inset 3px 0 0 ${catC}`
                                        : 'inset 3px 0 0 var(--border)',
                                      transition: 'all 100ms',
                                    }}
                                  >
                                    <span
                                      style={{
                                        width: 8,
                                        height: 8,
                                        borderRadius: 3,
                                        background: catC,
                                        boxShadow: isAct ? `0 0 0 3px ${catC}24` : undefined,
                                        flexShrink: 0,
                                      }}
                                    />
                                    {area.label}
                                  </button>
                                );
                              })
                            ) : (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  minHeight: 24,
                                  padding: '0 9px',
                                  borderRadius: 999,
                                  border: '1px dashed var(--border)',
                                  color: 'var(--fg-subtle)',
                                  fontSize: 10.5,
                                }}
                              >
                                담당 범주 미선택
                              </span>
                            )}
                          </div>
                        </div>

                        {/* 상세 설명 */}
                        <div style={{ paddingLeft: 40 }}>
                          <textarea
                            value={s.description}
                            readOnly={isLocked}
                            onChange={
                              isLocked
                                ? undefined
                                : e => {
                                    updateStep(i, { description: e.target.value });
                                    e.target.style.height = 'auto';
                                    e.target.style.height =
                                      Math.max(72, e.target.scrollHeight) + 'px';
                                  }
                            }
                            onPaste={isLocked ? undefined : e => handleStepPaste(e, i)}
                            placeholder="이 단계에 대한 상세 설명을 자유롭게 서술하세요. 목표 달성 방법, 고려사항, 제약 조건 등."
                            rows={3}
                            style={{
                              display: 'block',
                              width: '100%',
                              border: 'none',
                              outline: 'none',
                              resize: 'none',
                              background: 'transparent',
                              fontFamily: 'inherit',
                              boxSizing: 'border-box',
                              fontSize: 13.5,
                              lineHeight: 1.82,
                              color: 'var(--fg)',
                              minHeight: 72,
                              caretColor: 'var(--primary)',
                              cursor: isLocked ? 'default' : undefined,
                            }}
                          />

                          {/* 첨부 칩 */}
                          {s.attachments.length > 0 && (
                            <div
                              style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 8 }}
                            >
                              {s.attachments.map(att => (
                                <span
                                  key={att.id}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 7,
                                    maxWidth: att.type === 'image' ? 220 : 260,
                                    padding:
                                      att.type === 'image' ? '5px 7px 5px 5px' : '5px 8px 5px 7px',
                                    borderRadius: 9,
                                    background: 'var(--bg-inset)',
                                    border: '1px solid var(--border)',
                                    fontSize: 11,
                                    color: 'var(--fg-muted)',
                                  }}
                                >
                                  {att.type === 'image' && att.dataUrl ? (
                                    <img
                                      src={att.dataUrl}
                                      alt={att.name}
                                      style={{
                                        width: 34,
                                        height: 34,
                                        objectFit: 'cover',
                                        borderRadius: 6,
                                        border: '1px solid var(--border)',
                                        flexShrink: 0,
                                      }}
                                    />
                                  ) : (
                                    <span
                                      style={{
                                        width: 22,
                                        height: 22,
                                        borderRadius: 6,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        background: 'var(--bg-elev-1)',
                                        flexShrink: 0,
                                      }}
                                    >
                                      {att.type === 'code'
                                        ? '⌨'
                                        : att.type === 'file'
                                          ? '📎'
                                          : '🔗'}
                                    </span>
                                  )}
                                  <span style={{ display: 'grid', minWidth: 0 }}>
                                    <span
                                      style={{
                                        maxWidth: 170,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        color: 'var(--fg)',
                                        fontWeight: 650,
                                      }}
                                    >
                                      {att.name || att.url}
                                    </span>
                                    {(att.path || att.relPath || att.url) && (
                                      <span
                                        style={{
                                          maxWidth: 170,
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                          whiteSpace: 'nowrap',
                                          fontSize: 9.5,
                                          color: 'var(--fg-subtle)',
                                        }}
                                      >
                                        {att.relPath ? `/${att.relPath}` : (att.path ?? att.url)}
                                      </span>
                                    )}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => removeAttachment(i, att.id)}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      cursor: 'pointer',
                                      padding: 1,
                                      display: 'flex',
                                      color: 'var(--fg-subtle)',
                                    }}
                                  >
                                    ✕
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}

                          {/* 링크 입력 */}
                          {isAtt && addingAttType === 'link' && (
                            <div
                              style={{
                                display: 'flex',
                                gap: 6,
                                marginBottom: 8,
                                alignItems: 'center',
                                padding: '6px 10px',
                                borderRadius: 8,
                                background: 'var(--bg-inset)',
                                border: '1px solid var(--primary)',
                              }}
                            >
                              <span>🔗</span>
                              <input
                                autoFocus
                                value={linkInput}
                                onChange={e => setLinkInput(e.target.value)}
                                placeholder="https://..."
                                style={{
                                  flex: 1,
                                  border: 'none',
                                  outline: 'none',
                                  fontSize: 12.5,
                                  background: 'transparent',
                                  fontFamily: 'inherit',
                                  color: 'var(--fg)',
                                }}
                                onKeyDown={e => {
                                  if (e.key === 'Enter') confirmLink();
                                  if (e.key === 'Escape') {
                                    setAddingAttType(null);
                                    setAttStepIdx(null);
                                    setLinkInput('');
                                  }
                                }}
                              />
                              <button
                                type="button"
                                onClick={confirmLink}
                                style={{
                                  height: 22,
                                  padding: '0 9px',
                                  borderRadius: 5,
                                  fontSize: 11,
                                  background: 'var(--primary-soft)',
                                  border: '1px solid var(--primary)',
                                  color: 'var(--primary-soft-fg)',
                                  cursor: 'pointer',
                                  fontFamily: 'inherit',
                                  fontWeight: 500,
                                }}
                              >
                                추가
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setAddingAttType(null);
                                  setAttStepIdx(null);
                                  setLinkInput('');
                                }}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  cursor: 'pointer',
                                  padding: 2,
                                  display: 'flex',
                                  color: 'var(--fg-subtle)',
                                }}
                              >
                                ✕
                              </button>
                            </div>
                          )}

                          {/* 코드 입력 */}
                          {isAtt && addingAttType === 'code' && (
                            <div
                              style={{
                                marginBottom: 8,
                                borderRadius: 8,
                                background: 'var(--bg-inset)',
                                border: '1px solid var(--primary)',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  padding: '6px 10px',
                                  borderBottom: '1px solid var(--border)',
                                  background: 'var(--bg-elev-1)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                }}
                              >
                                <span style={{ fontSize: 11, color: 'var(--fg-subtle)', flex: 1 }}>
                                  ⌨ 코드 스니펫
                                </span>
                                <button
                                  type="button"
                                  onClick={confirmCode}
                                  style={{
                                    height: 20,
                                    padding: '0 8px',
                                    borderRadius: 4,
                                    fontSize: 10.5,
                                    background: 'var(--primary-soft)',
                                    border: '1px solid var(--primary)',
                                    color: 'var(--primary-soft-fg)',
                                    cursor: 'pointer',
                                    fontFamily: 'inherit',
                                    fontWeight: 500,
                                  }}
                                >
                                  추가
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAddingAttType(null);
                                    setAttStepIdx(null);
                                    setCodeInput('');
                                  }}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    padding: 2,
                                    display: 'flex',
                                    color: 'var(--fg-subtle)',
                                  }}
                                >
                                  ✕
                                </button>
                              </div>
                              <textarea
                                autoFocus
                                value={codeInput}
                                onChange={e => setCodeInput(e.target.value)}
                                placeholder="// 코드를 입력하세요..."
                                rows={4}
                                style={{
                                  display: 'block',
                                  width: '100%',
                                  border: 'none',
                                  outline: 'none',
                                  padding: '10px 12px',
                                  fontSize: 11.5,
                                  lineHeight: 1.65,
                                  background: 'transparent',
                                  resize: 'vertical',
                                  fontFamily: 'monospace',
                                  color: 'var(--fg)',
                                  boxSizing: 'border-box',
                                }}
                              />
                            </div>
                          )}

                          {/* 첨부 추가 + 단계 삭제 */}
                          <div style={{ display: 'flex', alignItems: 'center', marginTop: 4 }}>
                            {[
                              {
                                type: 'link' as const,
                                icon: '🔗',
                                label: '링크',
                                onClick: () => {
                                  setAttStepIdx(i);
                                  setAddingAttType(
                                    isAtt && addingAttType === 'link' ? null : 'link',
                                  );
                                  setCodeInput('');
                                },
                              },
                              {
                                type: 'code' as const,
                                icon: '⌨',
                                label: '코드',
                                onClick: () => {
                                  setAttStepIdx(i);
                                  setAddingAttType(
                                    isAtt && addingAttType === 'code' ? null : 'code',
                                  );
                                  setLinkInput('');
                                },
                              },
                              {
                                type: 'file' as const,
                                icon: '📎',
                                label: '파일',
                                onClick: () => {
                                  setFileFinderStepIdx(i);
                                  setAddingAttType(null);
                                  setAttStepIdx(null);
                                },
                              },
                            ].map(btn => {
                              const active =
                                btn.type !== 'file' && isAtt && addingAttType === btn.type;
                              return (
                                <button
                                  key={btn.type}
                                  type="button"
                                  onClick={btn.onClick}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    height: 26,
                                    padding: '0 9px',
                                    borderRadius: 6,
                                    fontSize: 11,
                                    fontWeight: 500,
                                    background: active ? 'var(--primary-soft)' : 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontFamily: 'inherit',
                                    color: active ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)',
                                    transition: 'all 100ms',
                                  }}
                                >
                                  {btn.icon} {btn.label}
                                </button>
                              );
                            })}
                            {steps.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeStep(i)}
                                onMouseEnter={e => {
                                  (e.currentTarget as HTMLElement).style.color = 'var(--danger)';
                                }}
                                onMouseLeave={e => {
                                  (e.currentTarget as HTMLElement).style.color = 'var(--fg-subtle)';
                                }}
                                style={{
                                  marginLeft: 'auto',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  height: 26,
                                  padding: '0 9px',
                                  borderRadius: 6,
                                  fontSize: 11,
                                  background: 'transparent',
                                  border: 'none',
                                  cursor: 'pointer',
                                  fontFamily: 'inherit',
                                  color: 'var(--fg-subtle)',
                                  transition: 'color 100ms',
                                }}
                              >
                                🗑 단계 삭제
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* 단계 추가 버튼 (하단, 잠금 시 숨김) */}
                  {!isLocked && (
                    <div
                      style={{
                        paddingLeft: 40,
                        paddingTop: 16,
                        marginTop: 12,
                        borderTop: '1px dashed var(--border)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={addStep}
                        onMouseEnter={e => {
                          (e.currentTarget as HTMLElement).style.borderColor = 'var(--primary)';
                          (e.currentTarget as HTMLElement).style.color = 'var(--primary-soft-fg)';
                        }}
                        onMouseLeave={e => {
                          (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
                          (e.currentTarget as HTMLElement).style.color = 'var(--fg-subtle)';
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          height: 30,
                          padding: '0 14px',
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 500,
                          background: 'var(--bg-inset)',
                          border: '1px dashed var(--border)',
                          color: 'var(--fg-subtle)',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                          transition: 'all 100ms',
                        }}
                      >
                        + 단계 추가
                      </button>
                    </div>
                  )}

                  {deployError && (
                    <div
                      style={{
                        marginTop: 20,
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: '1px solid var(--danger)',
                        background: 'rgba(226,102,102,0.12)',
                        color: 'var(--danger)',
                        fontSize: 12,
                        lineHeight: 1.5,
                      }}
                    >
                      {deployError}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {reportModalOpen && reportViewModel && isReportViewerActive && (
        <MissionReportModal
          report={reportViewModel}
          onClose={() => setReportModalOpen(false)}
          onConfirm={handleConfirm}
          confirmingDeploy={confirmingDeploy}
          deployConfirmed={deployConfirmed}
          onGoToWorkspace={handleGoToWorkspace}
        />
      )}
      <LocalFileFinderModal
        open={fileFinderStepIdx !== null}
        onClose={() => setFileFinderStepIdx(null)}
        onAttach={attachLocalFiles}
      />
    </>
  );
}

// ── Small reusable sub-components ─────────────────────────────────────────────

function Avatar({ name, size }: { name: string; size: number }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: 'var(--primary)',
        color: '#fff',
        fontSize: size * 0.42,
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {initials(name)}
    </span>
  );
}

function UserAddButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={e => {
        (e.currentTarget as HTMLElement).style.borderColor = 'var(--primary)';
        (e.currentTarget as HTMLElement).style.background = 'var(--bg-subtle)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
        (e.currentTarget as HTMLElement).style.background = 'transparent';
      }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 9,
        padding: '6px 9px',
        borderRadius: 8,
        background: 'transparent',
        border: '1px solid var(--border)',
        cursor: 'pointer',
        fontFamily: 'inherit',
        transition: 'all 100ms',
        width: '100%',
      }}
    >
      <span
        style={{
          width: 20,
          height: 20,
          borderRadius: '50%',
          background: 'var(--bg-inset)',
          color: 'var(--fg-subtle)',
          fontSize: 9,
          fontWeight: 700,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {initials(name)}
      </span>
      <span
        style={{
          fontSize: 11.5,
          color: 'var(--fg)',
          flex: 1,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {name}
      </span>
      <span style={{ fontSize: 12, color: 'var(--primary-soft-fg)', flexShrink: 0 }}>+</span>
    </button>
  );
}

function SidebarSection({
  title,
  badge,
  badgeColor,
  children,
}: {
  title: string;
  badge?: string;
  badgeColor?: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ padding: '14px 12px 18px', borderTop: '1px solid var(--border)', marginTop: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 9 }}>
        <div
          style={{
            fontSize: 9.5,
            fontWeight: 700,
            color: 'var(--fg-subtle)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          {title}
        </div>
        {badge && (
          <span style={{ fontSize: 10, fontWeight: 600, color: badgeColor ?? 'var(--fg-subtle)' }}>
            {badge}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

// ── MissionReportModal ────────────────────────────────────────────────────────

function MissionReportModal({
  report,
  onClose,
  onConfirm,
  confirmingDeploy,
  deployConfirmed,
  onGoToWorkspace,
}: {
  report: MissionReportViewModel;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  confirmingDeploy: boolean;
  deployConfirmed: boolean;
  onGoToWorkspace: () => void;
}) {
  const generatedAt = formatReportDate(report.generatedAt);

  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(12,16,24,0.62)',
          zIndex: 220,
          backdropFilter: 'blur(6px)',
        }}
      />
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 221,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          pointerEvents: 'none',
        }}
      >
        <div
          onClick={e => e.stopPropagation()}
          style={{
            width: '100%',
            maxWidth: 640,
            maxHeight: '90vh',
            background: 'var(--bg)',
            border: '1px solid var(--border)',
            borderRadius: 16,
            boxShadow: '0 32px 88px rgba(0,0,0,0.38)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            pointerEvents: 'all',
          }}
        >
          {/* ── 헤더 ── */}
          <div
            style={{
              padding: '13px 18px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--bg-elev-1)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              flexShrink: 0,
            }}
          >
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  color: 'var(--fg-subtle)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.12em',
                  flexShrink: 0,
                }}
              >
                MISSION REPORT
              </span>
              {generatedAt && (
                <span style={{ fontSize: 11, color: 'var(--fg-subtle)', flexShrink: 0 }}>
                  {generatedAt} 생성
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                border: '1px solid var(--border)',
                background: 'var(--bg)',
                color: 'var(--fg-subtle)',
                cursor: 'pointer',
                fontFamily: 'inherit',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
              }}
            >
              ✕
            </button>
          </div>

          {/* ── 검토 안내 배너 ── */}
          <div
            style={{
              padding: '9px 18px',
              background: 'rgba(142,151,232,0.07)',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize: 13 }}>👥</span>
            <span style={{ fontSize: 12, color: 'var(--fg-muted)' }}>
              배포 전 검토 · 아래 내용을 확인한 후 워크스페이스로 이동하세요.
            </span>
          </div>

          {/* ── 콘텐츠 ── */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '22px 24px 24px' }}>
            {/* 제목 */}
            <h2
              style={{
                margin: '0 0 10px',
                fontSize: 22,
                fontWeight: 850,
                color: 'var(--fg)',
                letterSpacing: '-0.025em',
                lineHeight: 1.3,
              }}
            >
              {report.title}
            </h2>

            {/* 상태 칩 */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 7,
                marginBottom: 22,
                paddingBottom: 18,
                borderBottom: '1px solid var(--border)',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: 'rgba(59,179,113,0.08)',
                  color: '#3BB371',
                  border: '1px solid rgba(59,179,113,0.35)',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#3BB371' }} />
                배포
              </span>
              {report.dueDate && (
                <span style={{ fontSize: 11.5, color: 'var(--fg-subtle)' }}>
                  · 마감 {report.dueDate}
                </span>
              )}
              <span style={{ fontSize: 11.5, color: 'var(--fg-subtle)' }}>
                · {generatedAt} 생성
              </span>
            </div>

            {/* 구성원 섹션 */}
            <section style={{ marginBottom: 20 }}>
              <div
                style={{
                  fontSize: 9.5,
                  fontWeight: 800,
                  color: 'var(--fg-subtle)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.09em',
                  marginBottom: 10,
                }}
              >
                구성원
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  borderRadius: 10,
                  overflow: 'hidden',
                  border: '1px solid var(--border)',
                }}
              >
                {/* 작업자 */}
                <div style={{ padding: '13px 14px', background: 'var(--bg-elev-1)' }}>
                  <div
                    style={{
                      fontSize: 9,
                      fontWeight: 700,
                      color: 'var(--fg-subtle)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      marginBottom: 9,
                    }}
                  >
                    작업자
                  </div>
                  {report.assignee ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Avatar name={report.assignee.name} size={26} />
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 12.5,
                            fontWeight: 700,
                            color: 'var(--fg)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {report.assignee.name}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--fg-subtle)', marginTop: 1 }}>
                          {report.assignee.role}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>지정 안 됨</span>
                  )}
                </div>

                {/* 공동 작업 */}
                <div
                  style={{
                    padding: '13px 14px',
                    background: 'var(--bg-elev-1)',
                    borderLeft: '1px solid var(--border)',
                    borderRight: '1px solid var(--border)',
                  }}
                >
                  <div
                    style={{
                      fontSize: 9,
                      fontWeight: 700,
                      color: 'var(--fg-subtle)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      marginBottom: 9,
                    }}
                  >
                    공동 작업
                  </div>
                  {report.collaborators.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {report.collaborators.map(m => (
                        <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Avatar name={m.name} size={20} />
                          <span
                            style={{
                              fontSize: 11.5,
                              color: 'var(--fg)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {m.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>없음</span>
                  )}
                </div>

                {/* 검토자 */}
                <div style={{ padding: '13px 14px', background: 'var(--bg-elev-1)' }}>
                  <div
                    style={{
                      fontSize: 9,
                      fontWeight: 700,
                      color: 'var(--fg-subtle)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      marginBottom: 9,
                    }}
                  >
                    검토자
                  </div>
                  {report.reviewers.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {report.reviewers.map(m => (
                        <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Avatar name={m.name} size={20} />
                          <span
                            style={{
                              fontSize: 11.5,
                              color: 'var(--fg)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {m.name}
                          </span>
                          {m.approved !== undefined && (
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 800,
                                color: m.approved ? '#3BB371' : 'var(--warn)',
                                flexShrink: 0,
                              }}
                            >
                              {m.approved ? '✓' : '⏳'}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>지정 안 됨</span>
                  )}
                </div>
              </div>
            </section>

            {/* 개요 섹션 */}
            <section style={{ marginBottom: 22 }}>
              <div
                style={{
                  fontSize: 9.5,
                  fontWeight: 800,
                  color: 'var(--fg-subtle)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.09em',
                  marginBottom: 8,
                }}
              >
                개요
              </div>
              <p
                style={{
                  margin: 0,
                  padding: '12px 14px',
                  borderRadius: 8,
                  background: 'var(--bg-elev-1)',
                  border: '1px solid var(--border)',
                  color: 'var(--fg-muted)',
                  fontSize: 13,
                  lineHeight: 1.72,
                }}
              >
                {report.summary}
              </p>
            </section>

            {/* 작업 단계 섹션 */}
            <section>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <span
                  style={{
                    width: 3,
                    height: 14,
                    borderRadius: 999,
                    background: 'var(--primary)',
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 13, fontWeight: 850, color: 'var(--fg)' }}>
                  Goals · 목표 상세
                </span>
                <span style={{ fontSize: 11.5, color: 'var(--fg-subtle)' }}>
                  {report.steps.length}개
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {report.steps.map(step => (
                  <ReportStepBlock key={step.id} step={step} />
                ))}
              </div>
            </section>
          </div>

          {/* ── 푸터 ── */}
          <div
            style={{
              padding: '12px 18px',
              borderTop: '1px solid var(--border)',
              background: 'var(--bg-elev-1)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              flexShrink: 0,
            }}
          >
            <span style={{ flex: 1, fontSize: 11.5, color: 'var(--fg-subtle)' }}>
              보고서 생성: {generatedAt}
            </span>
            {deployConfirmed ? (
              <button
                type="button"
                onClick={onGoToWorkspace}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  height: 32,
                  padding: '0 16px',
                  borderRadius: 7,
                  border: '1px solid transparent',
                  background: '#2C7CD1',
                  color: '#fff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                내 워크스페이스로 이동
              </button>
            ) : (
              <button
                type="button"
                onClick={onConfirm}
                disabled={confirmingDeploy}
                style={{
                  height: 32,
                  padding: '0 18px',
                  borderRadius: 7,
                  border: '1px solid transparent',
                  background: confirmingDeploy ? 'var(--bg-elev-2)' : '#3BB371',
                  color: confirmingDeploy ? 'var(--fg-subtle)' : '#fff',
                  fontSize: 12.5,
                  fontWeight: 800,
                  fontFamily: 'inherit',
                  cursor: confirmingDeploy ? 'default' : 'pointer',
                  opacity: confirmingDeploy ? 0.7 : 1,
                  transition: 'opacity 120ms',
                }}
              >
                {confirmingDeploy ? '처리 중…' : '배포 확정'}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function ReportStepBlock({ step }: { step: MissionReportStep }) {
  const categoryColor = CATEGORY_COLORS[step.category] ?? '#8E9BB3';
  const agent = step.agentKind ? AGENT_META[step.agentKind] : undefined;
  return (
    <article
      style={{
        borderRadius: 8,
        border: '1px solid var(--border)',
        background: 'var(--bg-elev-1)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
          padding: '12px 14px',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <span style={{ fontSize: 11, fontWeight: 850, color: categoryColor, minWidth: 44 }}>
          {step.label}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 850, color: 'var(--fg)', lineHeight: 1.35 }}>
            {step.title}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 7 }}>
            <span
              style={{
                padding: '2px 8px',
                borderRadius: 999,
                background: `${categoryColor}20`,
                color: categoryColor,
                border: `1px solid ${categoryColor}40`,
                fontSize: 10.5,
                fontWeight: 800,
              }}
            >
              {step.category}
            </span>
            {step.goalStatus && (
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: `${GOAL_STATUS_COLOR[step.goalStatus]}18`,
                  color: GOAL_STATUS_COLOR[step.goalStatus],
                  border: `1px solid ${GOAL_STATUS_COLOR[step.goalStatus]}35`,
                  fontSize: 10.5,
                  fontWeight: 800,
                }}
              >
                {GOAL_STATUS_LABEL[step.goalStatus]}
                {step.goalProgress !== undefined ? ` · ${step.goalProgress}%` : ''}
              </span>
            )}
            {agent && (
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: `${agent.color}18`,
                  color: agent.color,
                  border: `1px solid ${agent.color}35`,
                  fontSize: 10.5,
                  fontWeight: 800,
                }}
              >
                {agent.name}
              </span>
            )}
          </div>
        </div>
      </div>
      <div style={{ padding: '12px 14px 14px' }}>
        <MissionReportGoalDetails title={step.title} description={step.description} />
        {step.agentInstruction && (
          <div
            style={{
              marginTop: 10,
              padding: '10px 11px',
              borderRadius: 8,
              background: 'var(--bg-inset)',
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 850, color: 'var(--fg)', marginBottom: 5 }}>
              에이전트 workflow 지침
            </div>
            <div
              style={{
                fontSize: 12,
                color: 'var(--fg-muted)',
                lineHeight: 1.65,
                whiteSpace: 'pre-wrap',
              }}
            >
              {step.agentInstruction}
            </div>
          </div>
        )}
        {step.attachments.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {step.attachments.map(att => (
              <span
                key={att.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  maxWidth: 210,
                  padding: '4px 8px',
                  borderRadius: 6,
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--fg-muted)',
                  fontSize: 11,
                }}
              >
                {att.type === 'image' && att.dataUrl ? (
                  <img
                    src={att.dataUrl}
                    alt={att.name}
                    style={{
                      width: 22,
                      height: 22,
                      objectFit: 'cover',
                      borderRadius: 4,
                      border: '1px solid var(--border)',
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <span>{att.type === 'code' ? '⌨' : att.type === 'file' ? '📎' : '🔗'}</span>
                )}
                <span
                  style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  {att.name || att.url || att.path || '첨부'}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
