import { useEffect, useState } from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { CanvasStageTab } from './components/CanvasStageTab';
import { SceneEditorTab } from './components/SceneEditorTab';
import { SeoPackTab } from './components/SeoPackTab';
import { SetupPromptTab } from './components/SetupPromptTab';
import { VoiceoverSyncTab } from './components/VoiceoverSyncTab';
import {
  AspectRatio,
  AudioAssetInfo,
  DEFAULT_SETUP_CONFIG,
  LanguageMode,
  SAMPLE_BANGLA_PROJECT,
  SceneDnaItem,
  SceneDnaProject,
  SetupConfig,
  StudioTab,
  VisualStyle,
} from './types/sceneDna';
import {
  safeClearAllStorage,
  safeLoadActiveTab,
  safeLoadProject,
  safeLoadSetup,
  safeLoadTheme,
  safeSaveActiveTab,
  safeSaveProject,
  safeSaveSetup,
  safeSaveTheme,
} from './utils/storage';
import { formatTimeDetailed, getTotalDuration } from './utils/timeSync';

const TABS: { id: StudioTab; label: string }[] = [
  { id: 'setup', label: '১. DNA সেটআপ' },
  { id: 'editor', label: '২. সিন ও JSON' },
  { id: 'sync', label: '৩. ভয়েস ও সিঙ্ক' },
  { id: 'stage', label: '৪. লাইভ স্টেজ' },
  { id: 'seo', label: '৫. YouTube ও Facebook SEO' },
];

export default function App() {
  const [setupConfig, setSetupConfig] = useState<SetupConfig>(() => safeLoadSetup());
  const [project, setProject] = useState<SceneDnaProject>(() => safeLoadProject());
  const [activeTab, setActiveTab] = useState<StudioTab>(() => safeLoadActiveTab());
  const [theme, setTheme] = useState<'dark' | 'light'>(() => safeLoadTheme());

  const [audioAsset, setAudioAsset] = useState<AudioAssetInfo | null>(null);
  const [speechFallbackEnabled, setSpeechFallbackEnabled] = useState<boolean>(false);
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    safeSaveTheme(theme);
  }, [theme]);

  // Persist setup, project, and active tab safely
  useEffect(() => {
    safeSaveSetup(setupConfig);
  }, [setupConfig]);

  useEffect(() => {
    safeSaveProject(project);
  }, [project]);

  useEffect(() => {
    safeSaveActiveTab(activeTab);
  }, [activeTab]);

  // Cleanup old audio blob URL when replaced or unmounted
  const handleSetAudioAsset = (nextAsset: AudioAssetInfo | null) => {
    setAudioAsset((prev) => {
      if (prev?.url && prev.url !== nextAsset?.url) {
        try {
          URL.revokeObjectURL(prev.url);
        } catch {
          // Ignore revoke errors
        }
      }
      return nextAsset;
    });
  };

  useEffect(() => {
    return () => {
      if (audioAsset?.url) {
        try {
          URL.revokeObjectURL(audioAsset.url);
        } catch {
          // Ignore
        }
      }
    };
  }, [audioAsset]);

  const handleApplySetupToProject = (
    aspectRatio: AspectRatio,
    visualStyle: VisualStyle,
    languageMode: LanguageMode
  ) => {
    setProject((prev) => ({
      ...prev,
      aspectRatio,
      visualStyle,
      languageMode,
    }));
  };

  const handleUpdateScenes = (nextScenes: SceneDnaItem[]) => {
    setProject((prev) => ({
      ...prev,
      scenes: nextScenes,
    }));
  };

  const handleConfirmResetAll = () => {
    safeClearAllStorage();
    handleSetAudioAsset(null);
    setSpeechFallbackEnabled(false);
    setSetupConfig(DEFAULT_SETUP_CONFIG);
    setProject({
      ...SAMPLE_BANGLA_PROJECT,
      scenes: SAMPLE_BANGLA_PROJECT.scenes.map((s) => ({
        ...s,
        subtitleHighlightWords: [...(s.subtitleHighlightWords || [])],
        character: { ...s.character },
        secondaryCharacter: s.secondaryCharacter ? { ...s.secondaryCharacter } : null,
        heroProps: (s.heroProps || []).map((p) => ({
          ...p,
          items: p.items ? [...p.items] : undefined,
        })),
        sfx: { ...s.sfx },
      })),
    });
    setActiveTab('setup');
    setShowResetConfirm(false);
  };

  const totalSec = getTotalDuration(project.scenes);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100 flex flex-col">
      {/* Top Bar: Clean 3-Zone Navigation Contract */}
      <header className="border-b border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-[#0E1420]/90 backdrop-blur-sm">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('setup');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            SceneDNA Studio
          </a>

          {/* Zone 2: 4 Single-line Navigation Tabs */}
          <nav
            aria-label="প্রধান ওয়ার্কফ্লো ট্যাব"
            className="flex items-center gap-1 sm:gap-2 overflow-x-auto max-w-full py-0.5"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action (Reset All) */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#121826] hover:border-rose-500/60 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>সব রিসেট করুন</span>
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Summary Strip & Theme Switch */}
      <div className="border-b border-slate-200/80 dark:border-slate-800/60 bg-slate-100/70 dark:bg-[#0E131D]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums min-w-0">
            <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[260px] sm:max-w-md">
              {project.title}
            </span>
            <span aria-hidden="true">·</span>
            <span>{project.scenes.length}টি সিন</span>
            <span aria-hidden="true">·</span>
            <span>{formatTimeDetailed(totalSec)}</span>
            <span aria-hidden="true">·</span>
            <span>{project.aspectRatio}</span>
            <span aria-hidden="true">·</span>
            <span>{project.visualStyle}</span>
          </div>

          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={theme === 'dark' ? 'লাইট থিম চালু করুন' : 'ডার্ক থিম চালু করুন'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
            <span>{theme === 'dark' ? 'লাইট মোড' : 'ডার্ক মোড'}</span>
          </button>
        </div>
      </div>

      {/* Inline Reset Confirmation Modal (avoids window.confirm) */}
      {showResetConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl">
            <h2
              id="reset-dialog-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50"
            >
              সব ডেটা রিসেট করবেন?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              এটি করলে আপনার বর্তমান ইনপুট, এডিট করা সিন JSON এবং আপলোড করা অডিও মুছে গিয়ে প্রাথমিক অবস্থায় ফিরে আসবে।
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                বাতিল করুন
              </button>
              <button
                type="button"
                onClick={handleConfirmResetAll}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
              >
                হ্যাঁ, সব রিসেট করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'setup' && (
          <SetupPromptTab
            config={setupConfig}
            onChange={setSetupConfig}
            onApplySetupToProject={handleApplySetupToProject}
            onGoToEditor={() => setActiveTab('editor')}
          />
        )}

        {activeTab === 'editor' && (
          <SceneEditorTab project={project} onUpdateProject={setProject} />
        )}

        {activeTab === 'sync' && (
          <VoiceoverSyncTab
            project={project}
            audioAsset={audioAsset}
            speechFallbackEnabled={speechFallbackEnabled}
            onToggleSpeechFallback={setSpeechFallbackEnabled}
            onSetAudioAsset={handleSetAudioAsset}
            onUpdateScenes={handleUpdateScenes}
          />
        )}

        {activeTab === 'stage' && (
          <CanvasStageTab
            project={project}
            audioAsset={audioAsset}
            speechFallbackEnabled={speechFallbackEnabled}
          />
        )}

        {activeTab === 'seo' && <SeoPackTab project={project} />}
      </main>
    </div>
  );
}
