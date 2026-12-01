import {
  DEFAULT_SETUP_CONFIG,
  SAMPLE_BANGLA_PROJECT,
  SceneDnaProject,
  SetupConfig,
  StudioTab,
  TargetDuration,
} from '../types/sceneDna';
import { validateSceneDnaJson } from './jsonValidator';

const STORAGE_KEYS = {
  SETUP: 'scenedna_studio_setup_v2',
  PROJECT: 'scenedna_studio_project_v2',
  ACTIVE_TAB: 'scenedna_studio_tab_v1',
  THEME: 'scenedna_studio_theme_v1',
} as const;

const LEGACY_SAMPLE_TITLES = [
  'ডিম আগে নাকি মুরগি আগে? — বিবর্তনের বিজ্ঞানসম্মত উত্তর',
  'ডিম আগে নাকি মুরগি আগে? — কার্টুন সায়েন্স গল্প',
  'ডিম আগে নাকি মুরগি আগে? — বিট-ড্রিভেন অ্যানিমেটেড ব্যাখ্যা',
  'এক টুকরো লোহা ডুবে যায়, অথচ বিশাল জাহাজ ভাসে কেন?',
  'অফিসের মিটিং থেকে গ্রামের নতুন জীবন',
];

const VALID_DURATIONS: readonly TargetDuration[] = [
  'Auto',
  '30s',
  '45s',
  '60s',
  '90s',
  '2m',
  '5m',
  '10m',
  '15m',
  'Custom',
];

function isTargetDuration(val: unknown): val is TargetDuration {
  return typeof val === 'string' && VALID_DURATIONS.includes(val as TargetDuration);
}

export function safeLoadSetup(): SetupConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SETUP);
    if (!raw) return DEFAULT_SETUP_CONFIG;
    const parsed = JSON.parse(raw) as Partial<SetupConfig>;
    const rawCustomMin =
      typeof parsed.customMinutes === 'number'
        ? parsed.customMinutes
        : Number(parsed.customMinutes);
    const customMinutes = Number.isFinite(rawCustomMin)
      ? Math.max(1, Math.min(120, Math.round(rawCustomMin)))
      : DEFAULT_SETUP_CONFIG.customMinutes;

    return {
      inputMode:
        parsed.inputMode === 'topic' ||
        parsed.inputMode === 'script' ||
        parsed.inputMode === 'voice_idea'
          ? parsed.inputMode
          : DEFAULT_SETUP_CONFIG.inputMode,
      rawInput: typeof parsed.rawInput === 'string' ? parsed.rawInput : '',
      targetDuration: isTargetDuration(parsed.targetDuration)
        ? parsed.targetDuration
        : DEFAULT_SETUP_CONFIG.targetDuration,
      customMinutes,
      aspectRatio:
        parsed.aspectRatio === '9:16' ||
        parsed.aspectRatio === '1:1' ||
        parsed.aspectRatio === '16:9'
          ? parsed.aspectRatio
          : DEFAULT_SETUP_CONFIG.aspectRatio,
      visualStyle:
        parsed.visualStyle === 'Clean Explainer' ||
        parsed.visualStyle === 'Bold Editorial' ||
        parsed.visualStyle === 'Science & Data' ||
        parsed.visualStyle === 'Mystery & Story'
          ? parsed.visualStyle
          : DEFAULT_SETUP_CONFIG.visualStyle,
      languageMode:
        parsed.languageMode === 'bn' || parsed.languageMode === 'bn_en'
          ? parsed.languageMode
          : DEFAULT_SETUP_CONFIG.languageMode,
      useCustomVoiceOrTts:
        typeof parsed.useCustomVoiceOrTts === 'boolean'
          ? parsed.useCustomVoiceOrTts
          : DEFAULT_SETUP_CONFIG.useCustomVoiceOrTts,
    };
  } catch {
    return DEFAULT_SETUP_CONFIG;
  }
}

export function safeSaveSetup(config: SetupConfig): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.SETUP, JSON.stringify(config));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function safeLoadProject(): SceneDnaProject {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.PROJECT);
    if (!raw) return SAMPLE_BANGLA_PROJECT;
    const result = validateSceneDnaJson(raw);
    if (result.valid && result.project) {
      if (LEGACY_SAMPLE_TITLES.includes(result.project.title)) {
        return SAMPLE_BANGLA_PROJECT;
      }
      return result.project;
    }
    return SAMPLE_BANGLA_PROJECT;
  } catch {
    return SAMPLE_BANGLA_PROJECT;
  }
}

export function safeSaveProject(project: SceneDnaProject): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.PROJECT, JSON.stringify(project));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function safeLoadActiveTab(): StudioTab {
  try {
    const val = window.localStorage.getItem(STORAGE_KEYS.ACTIVE_TAB);
    if (val === 'setup' || val === 'editor' || val === 'sync' || val === 'stage' || val === 'seo') {
      return val;
    }
    return 'setup';
  } catch {
    return 'setup';
  }
}

export function safeSaveActiveTab(tab: StudioTab): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.ACTIVE_TAB, tab);
  } catch {
    // Ignore storage errors
  }
}

export function safeLoadTheme(): 'dark' | 'light' {
  try {
    const val = window.localStorage.getItem(STORAGE_KEYS.THEME);
    return val === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function safeSaveTheme(theme: 'dark' | 'light'): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch {
    // Ignore storage errors
  }
}

export function safeClearAllStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.SETUP);
    window.localStorage.removeItem(STORAGE_KEYS.PROJECT);
    window.localStorage.removeItem(STORAGE_KEYS.ACTIVE_TAB);
  } catch {
    // Ignore storage errors
  }
}
