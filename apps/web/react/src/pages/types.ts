/**
 * 모든 페이지 컴포넌트가 공유하는 props 계약
 *
 * - prefs : 현재 화면 표시 환경설정 (accent, density, layout 선택 등)
 * - setPref: 환경설정 단일 필드 변경 (페이지 내부에서 레이아웃 전환 등에 사용)
 */

import type { DisplayPrefs } from '@collab/app-display-system/read-model';

export interface PageProps {
  prefs:    DisplayPrefs;
  setPref:  <K extends keyof DisplayPrefs>(key: K, value: DisplayPrefs[K]) => void;
}
