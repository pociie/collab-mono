import { ModeControl }    from '@/features/display/design/mode';
import { ThemeControl }   from '@/features/display/design/color-theme';
import { SidebarControl } from '@/features/display/design/side-control';
import { FontControl } from '@/features/display/design/font';
import type { DisplayPrefs } from '@collab/app-display-system/read-model';

interface DesignPanelProps {
  prefs:        DisplayPrefs;
  onPrefChange: <K extends keyof DisplayPrefs>(key: K, value: DisplayPrefs[K]) => void;
}

export function DesignPanel({ prefs, onPrefChange }: DesignPanelProps) {
  return (
    <>
      <div className="stm-section">외관</div>

      <div className="stm-row">
        <div className="stm-row-meta">
          <div className="stm-row-label">테마 모드</div>
          <div className="stm-row-desc">다크 모드 또는 라이트 모드를 선택합니다.</div>
        </div>
        <ModeControl
          value={prefs.theme}
          onChange={v => onPrefChange('theme', v)}
        />
      </div>

      <div className="stm-section">색상 테마</div>

      <div className="stm-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
        <div className="stm-row-label">강조 색상</div>
        <div className="stm-row-desc" style={{ marginTop: -4 }}>
          액션 버튼, 링크, 활성 상태에 사용되는 주요 색상입니다.
        </div>
        <ThemeControl
          value={prefs.colorTheme}
          darkMode={prefs.theme === 'dark'}
          onChange={v => onPrefChange('colorTheme', v)}
        />
      </div>

      <div className="stm-section">타이포그래피</div>

      <div className="stm-row stm-row--stacked">
        <div className="stm-row-meta">
          <div className="stm-row-label">애플리케이션 글꼴</div>
          <div className="stm-row-desc">
            문서, 패널, 내비게이션에 공통으로 적용할 글꼴과 크기를 선택합니다.
          </div>
        </div>
        <FontControl
          family={prefs.fontFamily}
          scale={prefs.fontScale}
          onFamilyChange={value => onPrefChange('fontFamily', value)}
          onScaleChange={value => onPrefChange('fontScale', value)}
        />
      </div>

      <div className="stm-section">레이아웃</div>

      <div className="stm-row">
        <div className="stm-row-meta">
          <div className="stm-row-label">사이드바</div>
          <div className="stm-row-desc">사이드바를 접으면 아이콘만 표시됩니다.</div>
        </div>
        <SidebarControl
          collapsed={prefs.sidebarCollapsed}
          onChange={v => onPrefChange('sidebarCollapsed', v)}
        />
      </div>
    </>
  );
}
