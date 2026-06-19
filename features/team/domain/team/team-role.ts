export type MemberRole = 'owner' | 'member' | 'observer';
// owner    — 팀 설정·구성원 관리 전권. 최소 1명 유지 (hasMinimumStaff 불변식)
// member   — 일반 작업 참여 권한
// observer — 읽기 전용

export type TeamStatus = 'active' | 'archived';
