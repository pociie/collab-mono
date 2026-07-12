import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/features/display/ui/Icon';
import type { DisplayPrefs } from '@collab/app-display-system/read-model';
import { PresetSettingsBoard } from '../preset-settings.client';

interface PresetSettingsModalProps {
  open:         boolean;
  onClose:      () => void;
  prefs:        DisplayPrefs;
  onPrefChange: <K extends keyof DisplayPrefs>(key: K, value: DisplayPrefs[K]) => void;
}

export function PresetSettingsModal({ open, onClose, prefs, onPrefChange }: PresetSettingsModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Escape 키로 닫기
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  // 열릴 때 body 스크롤 잠금
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="stm-backdrop"
      onMouseDown={e => {
        if (dialogRef.current && !dialogRef.current.contains(e.target as Node)) {
          onClose();
        }
      }}
    >
      <div
        className="stm-dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="preset-settings-title"
      >
        <button
          type="button"
          className="stm-close"
          aria-label="설정 닫기"
          onClick={onClose}
        >
          <Icon name="x" size={13} />
        </button>

        <PresetSettingsBoard
          prefs={prefs}
          onPrefChange={onPrefChange}
          titleId="preset-settings-title"
        />
      </div>
    </div>,
    document.body,
  );
}
