import { SettingsRadio } from '@/features/layout/frame/SettingsPanelPrimitives';
import type { ThemeMode } from '@collab/app-display-system/read-model';

interface ModeControlProps {
  value:    ThemeMode;
  onChange: (v: ThemeMode) => void;
}

const MODE_OPTIONS = [
  { value: 'dark',  label: '다크'  },
  { value: 'light', label: '라이트' },
] as const;

export const ModeControl = ({ value, onChange }: ModeControlProps) => (
  <SettingsRadio
    label="Mode"
    value={value}
    options={[...MODE_OPTIONS]}
    onChange={v => onChange(v as ThemeMode)}
  />
);
