import { useState, useCallback, useEffect } from 'react';
import { DISPLAY_DEFAULTS } from '@shared/display/prefs';
import type { DisplayPrefs } from '@shared/display/prefs';
import { LIGHT_COLOR_THEMES, DARK_COLOR_THEMES, DEFAULT_COLOR_THEME } from '@shared/display/themes';
import {
  DEFAULT_FONT_FAMILY,
  DEFAULT_FONT_SCALE,
  FONT_FAMILIES,
  FONT_SCALES,
} from '@shared/display/fonts';

const STORAGE_KEY = 'collab:prefs';
const VALID_LIGHT_THEMES = new Set(LIGHT_COLOR_THEMES.map(t => t.name));
const VALID_DARK_THEMES  = new Set(DARK_COLOR_THEMES.map(t => t.name));
const VALID_FONT_FAMILIES = new Set(FONT_FAMILIES.map(font => font.name));
const VALID_FONT_SCALES = new Set(FONT_SCALES.map(scale => scale.name));

function sanitizeColorTheme(
  colorTheme: string | undefined,
  theme: DisplayPrefs['theme'],
): DisplayPrefs['colorTheme'] {
  const valid = theme === 'dark' ? VALID_DARK_THEMES : VALID_LIGHT_THEMES;
  if (colorTheme && valid.has(colorTheme as DisplayPrefs['colorTheme'])) {
    return colorTheme as DisplayPrefs['colorTheme'];
  }
  return DEFAULT_COLOR_THEME;
}

function loadPrefs(): DisplayPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const stored = JSON.parse(raw) as Partial<DisplayPrefs>;
      const theme = stored.theme ?? DISPLAY_DEFAULTS.theme;
      const colorTheme = sanitizeColorTheme(stored.colorTheme, theme);
      const fontFamily = stored.fontFamily &&
        VALID_FONT_FAMILIES.has(stored.fontFamily)
        ? stored.fontFamily
        : DEFAULT_FONT_FAMILY;
      const fontScale = stored.fontScale &&
        VALID_FONT_SCALES.has(stored.fontScale)
        ? stored.fontScale
        : DEFAULT_FONT_SCALE;
      return {
        ...DISPLAY_DEFAULTS,
        ...stored,
        colorTheme,
        fontFamily,
        fontScale,
      };
    }
  } catch (error) {
    void error;
  }
  return { ...DISPLAY_DEFAULTS };
}

export function useDisplayPrefs() {
  const [prefs, setPrefs] = useState<DisplayPrefs>(() => ({ ...DISPLAY_DEFAULTS }));
  const [storageRestored, setStorageRestored] = useState(false);

  useEffect(() => {
    setPrefs(loadPrefs());
    setStorageRestored(true);
  }, []);

  const setPref = useCallback(<K extends keyof DisplayPrefs>(key: K, value: DisplayPrefs[K]) => {
    setPrefs(prev => {
      let next = { ...prev, [key]: value };
      // When switching modes, fall back to midnight if the active color theme
      // is not available in the new mode.
      if (key === 'theme') {
        next = {
          ...next,
          colorTheme: sanitizeColorTheme(prev.colorTheme, value as DisplayPrefs['theme']),
        };
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (error) {
        void error;
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!storageRestored) return;
    document.documentElement.dataset.theme = prefs.theme;
  }, [prefs.theme, storageRestored]);

  useEffect(() => {
    if (!storageRestored) return;
    document.documentElement.dataset.colorTheme = prefs.colorTheme;
  }, [prefs.colorTheme, storageRestored]);

  useEffect(() => {
    if (!storageRestored) return;
    document.documentElement.dataset.fontFamily = prefs.fontFamily;
  }, [prefs.fontFamily, storageRestored]);

  useEffect(() => {
    if (!storageRestored) return;
    document.documentElement.dataset.fontScale = prefs.fontScale;
  }, [prefs.fontScale, storageRestored]);

  return { prefs, setPref };
}
