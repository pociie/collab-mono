/**
 * Default provider-neutral fixture — used by Obsidian seed writer
 * to populate the dev vault with representative data.
 *
 * Users, teams, projects, and memberships mirror the vault's
 * collab/settings/*.collab.yaml state. Running the seed writer
 * is idempotent — existing documents are updated, not duplicated.
 */

import type { CollabFixture } from './collab-fixture.js';

export const defaultFixture: CollabFixture = {
  users: [
    { userId: 'user-lee-jisoo',     displayName: '이지수' },
    { userId: 'user-kim-minji',     displayName: '김민지' },
    { userId: 'user-choi-yoonjae', displayName: '최윤재' },
    { userId: 'user-park-jiwon',   displayName: '박지원' },
    { userId: 'user-jung-seoyeon', displayName: '정서연' },
    { userId: 'user-han-donghyun', displayName: '한동현' },
    { userId: 'user-yoon-sihyeon', displayName: '윤시현' },
    { userId: 'user-lim-chaeyeon', displayName: '임채연' },
  ],

  teams: [
    {
      teamId: 'collab-app',
      name: 'Collab App',
      short: 'CA',
      accent: '#818cf8',
      language: 'Korean',
      status: 'active',
      members: [
        { userId: 'user-lee-jisoo',     role: 'owner' },
        { userId: 'user-kim-minji',     role: 'member' },
        { userId: 'user-choi-yoonjae', role: 'member' },
        { userId: 'user-park-jiwon',   role: 'observer' },
      ],
      projects: [
        {
          projectId: 'plan',
          name: '계획',
          status: 'active',
          workAreas: [
            { workAreaId: 'plan',   label: '기획',    order: 1, active: true },
            { workAreaId: 'design', label: '디자인',  order: 2, active: true },
            { workAreaId: 'front',  label: '프론트',  order: 3, active: true },
            { workAreaId: 'back',   label: '백엔드',  order: 4, active: true, color: '#34d399' },
          ],
        },
      ],
    },
    {
      teamId: 'design-system',
      name: 'Design System',
      short: 'DS',
      accent: '#a78bfa',
      language: 'Korean',
      status: 'active',
      members: [
        { userId: 'user-jung-seoyeon', role: 'owner' },
        { userId: 'user-han-donghyun', role: 'member' },
        { userId: 'user-kim-minji',    role: 'observer' },
      ],
      projects: [
        {
          projectId: 'design',
          name: '디자인 시스템',
          status: 'active',
          workAreas: [
            { workAreaId: 'design', label: '컴포넌트', order: 1, active: true },
            { workAreaId: 'docs',   label: '문서',     order: 2, active: true },
          ],
        },
      ],
    },
    {
      teamId: 'infra-core',
      name: 'Infra Core',
      short: 'IC',
      accent: '#34d399',
      language: 'Korean',
      status: 'active',
      members: [
        { userId: 'user-yoon-sihyeon', role: 'owner' },
        { userId: 'user-lim-chaeyeon', role: 'member' },
        { userId: 'user-han-donghyun', role: 'member' },
      ],
      projects: [
        {
          projectId: 'back',
          name: '백엔드 인프라',
          status: 'active',
          workAreas: [
            { workAreaId: 'back',   label: '백엔드',  order: 1, active: true },
            { workAreaId: 'devops', label: 'DevOps',  order: 2, active: true },
          ],
        },
      ],
    },
    {
      teamId: 'data-platform',
      name: 'Data Platform',
      short: 'DP',
      accent: '#fbbf24',
      language: 'Korean',
      status: 'active',
      members: [
        { userId: 'user-park-jiwon',   role: 'owner' },
        { userId: 'user-lim-chaeyeon', role: 'member' },
        { userId: 'user-yoon-sihyeon', role: 'observer' },
      ],
      projects: [
        {
          projectId: 'data',
          name: '데이터 플랫폼',
          status: 'active',
          workAreas: [
            { workAreaId: 'data', label: '데이터',  order: 1, active: true },
            { workAreaId: 'test', label: '테스트',  order: 2, active: true },
          ],
        },
      ],
    },
  ],

  personalSettings: [
    {
      userId: 'user-lee-jisoo',
      teamId: 'collab-app',
      activeProjectId: 'plan',
      assignedWorkAreaIds: [],
    },
    {
      userId: 'user-jung-seoyeon',
      teamId: 'design-system',
      activeProjectId: 'design',
      assignedWorkAreaIds: [],
    },
  ],

  documents: [
    // ── collab-app / plan ──────────────────────────────────────────────────
    {
      slug: 'product-roadmap-2026',
      title: '제품 로드맵 2026',
      teamId: 'collab-app',
      projectId: 'plan',
      workAreaId: 'plan',
      dueDate: '2026-12-31',
      status: 'active',
      body: '# 제품 로드맵 2026\n\n계획 중인 기능과 일정을 기록합니다.\n',
      missions: [
        {
          missionId: 'mission-roadmap-001',
          title: 'Q1 목표 정의',
          status: 'active',
          estimatedDays: 3,
          dueDate: '2026-02-28',
        },
        {
          missionId: 'mission-roadmap-002',
          title: 'Q2 기능 우선순위 결정',
          status: 'pending',
          estimatedDays: 2,
        },
      ],
    },
    {
      slug: 'sprint-planning-q1',
      title: 'Q1 스프린트 계획',
      teamId: 'collab-app',
      projectId: 'plan',
      workAreaId: 'plan',
      dueDate: '2026-03-31',
      status: 'active',
      body: '# Q1 스프린트 계획\n\n스프린트 범위와 팀원별 작업을 정의합니다.\n',
      missions: [],
    },
    {
      slug: 'dashboard-ux-redesign',
      title: 'Dashboard UX 재설계',
      teamId: 'collab-app',
      projectId: 'plan',
      workAreaId: 'design',
      dueDate: '2026-04-30',
      status: 'active',
      body: '# Dashboard UX 재설계\n\n새 Dashboard 레이아웃과 상호작용 설계.\n',
      missions: [
        {
          missionId: 'mission-ux-001',
          title: '사용자 인터뷰 분석',
          status: 'completed',
          estimatedDays: 5,
        },
        {
          missionId: 'mission-ux-002',
          title: '와이어프레임 제작',
          status: 'active',
          estimatedDays: 7,
          assigneeUserId: 'user-kim-minji',
        },
        {
          missionId: 'mission-ux-003',
          title: '프로토타입 사용성 테스트',
          status: 'pending',
          estimatedDays: 4,
        },
      ],
    },
    {
      slug: 'sync-architecture-plan',
      title: '동기화 아키텍처 계획',
      teamId: 'collab-app',
      projectId: 'plan',
      workAreaId: 'back',
      dueDate: '2026-03-15',
      status: 'active',
      body: '# 동기화 아키텍처 계획\n\nWorkspace 저장소 동기화 설계 계획.\n',
      missions: [],
    },
    // ── design-system / design ─────────────────────────────────────────────
    {
      slug: 'token-system-v2',
      title: '디자인 토큰 시스템 v2',
      teamId: 'design-system',
      projectId: 'design',
      workAreaId: 'design',
      dueDate: '2026-05-31',
      status: 'active',
      body: '# 디자인 토큰 시스템 v2\n\n색상·타이포그래피·간격 토큰 재정의.\n',
      missions: [
        {
          missionId: 'mission-token-001',
          title: '색상 팔레트 결정',
          status: 'active',
          estimatedDays: 3,
          assigneeUserId: 'user-jung-seoyeon',
        },
      ],
    },
    {
      slug: 'component-guidelines',
      title: '컴포넌트 가이드라인',
      teamId: 'design-system',
      projectId: 'design',
      workAreaId: 'docs',
      dueDate: '2026-06-30',
      status: 'draft',
      body: '# 컴포넌트 가이드라인\n\n각 컴포넌트의 사용 규칙과 예시.\n',
      missions: [],
    },
    // ── infra-core / back ──────────────────────────────────────────────────
    {
      slug: 'microservice-migration',
      title: '마이크로서비스 이전 계획',
      teamId: 'infra-core',
      projectId: 'back',
      workAreaId: 'back',
      dueDate: '2026-07-31',
      status: 'active',
      body: '# 마이크로서비스 이전 계획\n\n모놀리스에서 마이크로서비스로의 단계적 이전.\n',
      missions: [
        {
          missionId: 'mission-micro-001',
          title: '서비스 경계 정의',
          status: 'completed',
          estimatedDays: 5,
        },
        {
          missionId: 'mission-micro-002',
          title: '팀 서비스 분리',
          status: 'active',
          estimatedDays: 10,
          assigneeUserId: 'user-yoon-sihyeon',
        },
      ],
    },
    {
      slug: 'ci-cd-pipeline',
      title: 'CI/CD 파이프라인 구축',
      teamId: 'infra-core',
      projectId: 'back',
      workAreaId: 'devops',
      dueDate: '2026-04-15',
      status: 'active',
      body: '# CI/CD 파이프라인 구축\n\nGitHub Actions 기반 자동화 배포 환경.\n',
      missions: [],
    },
    // ── data-platform / data ───────────────────────────────────────────────
    {
      slug: 'event-streaming-arch',
      title: '이벤트 스트리밍 아키텍처',
      teamId: 'data-platform',
      projectId: 'data',
      workAreaId: 'data',
      dueDate: '2026-08-31',
      status: 'active',
      body: '# 이벤트 스트리밍 아키텍처\n\nKafka 기반 실시간 이벤트 처리 설계.\n',
      missions: [
        {
          missionId: 'mission-stream-001',
          title: '토픽 스키마 정의',
          status: 'active',
          estimatedDays: 4,
          assigneeUserId: 'user-park-jiwon',
        },
      ],
    },
    {
      slug: 'e2e-test-strategy',
      title: 'E2E 테스트 전략',
      teamId: 'data-platform',
      projectId: 'data',
      workAreaId: 'test',
      dueDate: '2026-05-15',
      status: 'active',
      body: '# E2E 테스트 전략\n\nPlaywright 기반 End-to-End 테스트 계획.\n',
      missions: [],
    },
    // archived document example
    {
      slug: 'legacy-monolith-audit',
      title: '레거시 모놀리스 감사',
      teamId: 'infra-core',
      projectId: 'back',
      workAreaId: 'back',
      dueDate: '2025-12-31',
      status: 'archived',
      body: '# 레거시 모놀리스 감사\n\n완료된 감사 보고서.\n',
      missions: [],
    },
  ],
};
