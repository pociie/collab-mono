import type { PageProps } from '@/pages/types';
import { PresetSettingsBoard } from './preset-settings.client';
import styles from './preset.module.css';

export type { CategoryId } from './preset-view-model';
export { PresetSettingsBoard } from './preset-settings.client';

export default function PresetPage({ prefs, setPref }: PageProps) {
  return (
    <main className={styles.page}>
      <PresetSettingsBoard prefs={prefs} onPrefChange={setPref} />
    </main>
  );
}
