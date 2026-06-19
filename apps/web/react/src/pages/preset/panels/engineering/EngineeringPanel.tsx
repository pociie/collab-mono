import type { ReactNode } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import type { IconName } from '@/features/display/ui/Icon';
import { usePresetStore } from '../../store/preset-store';
import { TeamEngineeringSettings } from './team';
import { HarnessEngineeringSettings } from './harness';
import { PersonalEngineeringSettings } from './personal';
import type { PresetTier } from './types';

const TIERS: {
  id: PresetTier;
  label: string;
  eyebrow: string;
  desc: string;
  icon: IconName;
}[] = [
  {
    id: 'team',
    label: '팀 환경',
    eyebrow: 'Team',
    desc: '작업 범주와 팀 에이전트의 공통 규칙을 관리합니다.',
    icon: 'users',
  },
  {
    id: 'harness',
    label: '실행 하네스',
    eyebrow: 'Harness',
    desc: '에이전트 협업 흐름, 실행 제한과 평가 지표를 구성합니다.',
    icon: 'activity',
  },
  {
    id: 'personal',
    label: '개인 환경',
    eyebrow: 'Personal',
    desc: '팀 설정을 상속한 역할, 개인 에이전트와 모델 인증을 관리합니다.',
    icon: 'settings',
  },
];

const TIER_CONTENT: Record<PresetTier, ReactNode> = {
  team: <TeamEngineeringSettings />,
  harness: <HarnessEngineeringSettings />,
  personal: <PersonalEngineeringSettings />,
};

export function EngineeringPanel() {
  const { engineeringTier: tier, setEngineeringTier: setTier } = usePresetStore();

  return (
    <div className="eng-shell">
      <div className="eng-tier-nav" role="tablist" aria-label="엔지니어링 설정 범위">
        {TIERS.map(t => (
          <button
            key={t.id}
            type="button"
            role="tab"
            className="eng-tier-tab"
            aria-selected={tier === t.id}
            onClick={() => setTier(t.id)}
          >
            <Icon name={t.icon} size={14} />
            {t.label}
          </button>
        ))}
      </div>

      <div className="eng-workspace">
        <div className="eng-single-column" key={tier}>
          {TIER_CONTENT[tier]}
        </div>
      </div>
    </div>
  );
}
