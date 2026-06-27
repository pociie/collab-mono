import type { IconName } from '@/features/display/ui/Icon';
import type { AdapterKind } from './types';

interface AdapterMeta {
  label: string;
  desc:  string;
  icon:  IconName;
}

export const ADAPTER_META: Record<AdapterKind, AdapterMeta> = {
  obsidian: {
    label: 'Obsidian Vault',
    desc:  'Obsidian 데이터베이스를 읽습니다.',
    icon:  'folder',
  },
  notion: {
    label: 'Notion',
    desc:  'Notion 데이터베이스를 읽습니다.',
    icon:  'folder',
  },
};
