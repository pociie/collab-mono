import { SettingsRadio } from '@/features/layout/frame/SettingsPanelPrimitives';

interface SidebarControlProps {
  collapsed: boolean;
  onChange:  (collapsed: boolean) => void;
}

const SIDEBAR_OPTIONS = [
  { value: 'expanded',  label: '펼침' },
  { value: 'collapsed', label: '접힘' },
] as const;

export const SidebarControl = ({ collapsed, onChange }: SidebarControlProps) => (
  <SettingsRadio
    label="Sidebar"
    value={collapsed ? 'collapsed' : 'expanded'}
    options={[...SIDEBAR_OPTIONS]}
    onChange={v => onChange(v === 'collapsed')}
  />
);
