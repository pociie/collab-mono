import {
  FONT_FAMILIES,
  FONT_SCALES,
} from '@collab/app-display-system/read-model';
import type {
  FontFamilyName,
  FontScaleName,
} from '@collab/app-display-system/read-model';
import { SettingsRadio } from '@/features/layout/frame/SettingsPanelPrimitives';

interface FontControlProps {
  family: FontFamilyName;
  scale: FontScaleName;
  onFamilyChange: (value: FontFamilyName) => void;
  onScaleChange: (value: FontScaleName) => void;
}

export function FontControl({
  family,
  scale,
  onFamilyChange,
  onScaleChange,
}: FontControlProps) {
  return (
    <>
      <div className="font-option-grid" role="radiogroup" aria-label="글꼴">
        {FONT_FAMILIES.map(option => (
          <button
            key={option.name}
            type="button"
            className="font-option"
            data-font-preview={option.name}
            data-active={family === option.name ? 'true' : 'false'}
            role="radio"
            aria-checked={family === option.name}
            onClick={() => onFamilyChange(option.name)}
          >
            <span className="font-option__name">{option.label}</span>
            <strong>{option.sample}</strong>
            <small>{option.description}</small>
          </button>
        ))}
      </div>

      <SettingsRadio
        label="텍스트 크기"
        value={scale}
        options={FONT_SCALES.map(option => ({
          value: option.name,
          label: option.label,
        }))}
        onChange={value => onScaleChange(value as FontScaleName)}
      />
    </>
  );
}
