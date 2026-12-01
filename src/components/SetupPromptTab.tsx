import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  AspectRatio,
  InputMode,
  LanguageMode,
  SetupConfig,
  TargetDuration,
  VISUAL_STYLES,
  VisualStyle,
} from '../types/sceneDna';
import {
  buildMasterOutlinePrompt,
  buildPartPromptA,
  buildPartPromptB,
  estimateProjectScale,
} from '../utils/promptGenerator';
import { copyTextSafely } from '../utils/timeSync';

interface SetupPromptTabProps {
  config: SetupConfig;
  onChange: (next: SetupConfig) => void;
  onApplySetupToProject: (
    aspectRatio: AspectRatio,
    visualStyle: VisualStyle,
    languageMode: LanguageMode
  ) => void;
  onGoToEditor: () => void;
}

const INPUT_MODES: { value: InputMode; label: string }[] = [
  { value: 'topic', label: 'বিষয় / এক লাইন (Topic)' },
  { value: 'script', label: 'সম্পূর্ণ স্ক্রিপ্ট (Full Script)' },
  { value: 'voice_idea', label: 'ভয়েস আইডিয়া (Voice Idea)' },
];

const DURATIONS: { value: TargetDuration; label: string }[] = [
  { value: 'Auto', label: 'Auto' },
  { value: '30s', label: '30s' },
  { value: '60s', label: '60s' },
  { value: '2m', label: '2m' },
  { value: '5m', label: '5m (300s)' },
  { value: '10m', label: '10m (600s)' },
  { value: '15m', label: '15m (900s)' },
  { value: 'Custom', label: 'Custom (Minutes)' },
];

const ASPECT_RATIOS: { value: AspectRatio; label: string }[] = [
  { value: '9:16', label: '9:16 (Vertical Shorts / Reels)' },
  { value: '1:1', label: '1:1 (Square)' },
  { value: '16:9', label: '16:9 (Horizontal YouTube)' },
];

const LANGUAGE_MODES: { value: LanguageMode; label: string }[] = [
  { value: 'bn', label: 'বাংলা (Bangla)' },
  { value: 'bn_en', label: 'বাংলা + সহজ ইংরেজি পরিভাষা' },
];

export const SetupPromptTab: React.FC<SetupPromptTabProps> = ({
  config,
  onChange,
  onApplySetupToProject,
  onGoToEditor,
}) => {
  const [selectedPartIdx, setSelectedPartIdx] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copiedPartPrompts, setCopiedPartPrompts] = useState<Record<number, boolean>>({});
  const [copyError, setCopyError] = useState<string | null>(null);
  const [showOutlinePrompt, setShowOutlinePrompt] = useState(true);

  const scale = useMemo(() => estimateProjectScale(config), [config]);

  useEffect(() => {
    if (selectedPartIdx >= scale.parts.length) {
      setSelectedPartIdx(0);
    }
  }, [scale.parts.length, selectedPartIdx]);

  useEffect(() => {
    setCopiedPartPrompts({});
    setSelectedPartIdx(0);
  }, [config.targetDuration, config.customMinutes]);

  const activePart = scale.parts[Math.min(selectedPartIdx, scale.parts.length - 1)] || scale.parts[0];

  const masterOutlinePrompt = useMemo(
    () => (scale.isLongForm ? buildMasterOutlinePrompt(config) : ''),
    [config, scale.isLongForm]
  );
  const promptA = useMemo(
    () => buildPartPromptA(config, selectedPartIdx),
    [config, selectedPartIdx]
  );
  const promptB = useMemo(
    () => buildPartPromptB(config, selectedPartIdx),
    [config, selectedPartIdx]
  );

  const updateField = <K extends keyof SetupConfig>(key: K, value: SetupConfig[K]) => {
    const next = { ...config, [key]: value };
    onChange(next);
    if (key === 'aspectRatio' || key === 'visualStyle' || key === 'languageMode') {
      onApplySetupToProject(next.aspectRatio, next.visualStyle, next.languageMode);
    }
  };

  const handleCopy = async (text: string, key: string, markPartIdx?: number) => {
    setCopyError(null);
    const ok = await copyTextSafely(text);
    if (!ok) {
      setCopyError('ক্লিপবোর্ডে কপি করা যায়নি। অনুগ্রহ করে ম্যানুয়ালি টেক্সট সিলেক্ট করে কপি করুন।');
      return;
    }
    setCopiedKey(key);
    if (markPartIdx !== undefined) {
      setCopiedPartPrompts((prev) => ({ ...prev, [markPartIdx]: true }));
    }
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const placeholderText =
    config.inputMode === 'topic'
      ? 'উদাহরণ: ডিম আগে নাকি মুরগি আগে? — বিজ্ঞানের দৃষ্টিতে সহজ ব্যাখ্যা'
      : config.inputMode === 'script'
      ? 'আপনার সম্পূর্ণ বাংলা স্ক্রিপ্টটি এখানে পেস্ট করুন...'
      : 'আপনার মাথায় থাকা ভয়েস নোট বা অগোছালো আইডিয়াটি এখানে লিখুন...';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Column: Setup Controls */}
      <section className="xl:col-span-5 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-6">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            ১. প্রজেক্ট DNA সেটআপ
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            শর্টস থেকে শুরু করে ৫, ১০ বা ১৫+ মিনিটের লং-ফর্ম এক্সপ্লেইনার ভিডিওর জন্য পার্ট-বাই-পার্ট প্রম্পট তৈরি করুন।
          </p>
        </div>

        {/* Input Mode Selector */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            ইনপুটের ধরন (Input Mode)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 rounded-lg">
            {INPUT_MODES.map((mode) => {
              const active = config.inputMode === mode.value;
              return (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => updateField('inputMode', mode.value)}
                  className={`px-3 py-2 text-xs font-medium rounded-md transition-colors text-center cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#1E293B] text-sky-700 dark:text-sky-300 shadow-sm border border-slate-200/80 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Topic / Script Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="raw-input-textarea"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              মূল বিষয় বা স্ক্রিপ্ট
            </label>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {config.rawInput.trim().length} অক্ষর
            </span>
          </div>
          <textarea
            id="raw-input-textarea"
            rows={4}
            value={config.rawInput}
            onChange={(e) => updateField('rawInput', e.target.value)}
            placeholder={placeholderText}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-colors"
          />
        </div>

        {/* Duration & Custom Minutes */}
        <div className="space-y-3">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              টার্গেট সময়সীমা (Target Duration)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DURATIONS.map((dur) => {
                const active = config.targetDuration === dur.value;
                return (
                  <button
                    key={dur.value}
                    type="button"
                    onClick={() => updateField('targetDuration', dur.value)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors tabular-nums cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {dur.label}
                  </button>
                );
              })}
            </div>
          </div>

          {config.targetDuration === 'Custom' && (
            <div className="rounded-lg border border-sky-500/40 bg-sky-500/5 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <label
                  htmlFor="custom-minutes-input"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  কাস্টম সময়সীমা (মিনিট)
                </label>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  ১ থেকে ১২০ মিনিট পর্যন্ত যেকোনো দৈর্ঘ্য দিন (যেমন ৩, ৭, ১২, ১৫)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="custom-minutes-input"
                  type="number"
                  min={1}
                  max={120}
                  step={1}
                  value={config.customMinutes ?? 3}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    const safeMin = Number.isFinite(parsed)
                      ? Math.max(1, Math.min(120, parsed))
                      : 1;
                    updateField('customMinutes', safeMin);
                  }}
                  className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-1.5 text-sm font-mono-code font-semibold text-right tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                />
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  মিনিট
                </span>
              </div>
            </div>
          )}

          {/* Live Scale & Word Count Estimator */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Clock className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span>ভিডিও স্কেল ও ভয়েসওভার অনুমান</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="rounded-lg bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800 p-2">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">মোট সময়</div>
                <div className="text-xs sm:text-sm font-mono-code font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {scale.totalSec}s ({scale.formattedDuration})
                </div>
              </div>
              <div className="rounded-lg bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800 p-2">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">আনুমানিক সিন</div>
                <div className="text-xs sm:text-sm font-mono-code font-bold text-sky-600 dark:text-sky-400 tabular-nums mt-0.5">
                  ~{scale.minScenes}–{scale.maxScenes}টি
                </div>
              </div>
              <div className="rounded-lg bg-white dark:bg-[#121826] border border-slate-200/80 dark:border-slate-800 p-2">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">বাংলা শব্দ</div>
                <div className="text-xs sm:text-sm font-mono-code font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                  ~{scale.minWords}–{scale.maxWords}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              স্বাভাবিক বাংলা ন্যারেশন গতি (মিনিটে ১১০–১৩০ শব্দ) ধরে হিসাব করা হয়েছে।
              {scale.isLongForm &&
                ` টোকেন লিমিটে লেখা কেটে যাওয়া এড়াতে ডানপাশে ${scale.parts.length}টি আলাদা পার্টে প্রম্পট তৈরি হয়েছে।`}
            </p>
          </div>
        </div>

        {/* Aspect Ratio */}
        <div className="space-y-2">
          <label
            htmlFor="aspect-ratio-select"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            ভিডিও রেশিও (Aspect Ratio)
          </label>
          <select
            id="aspect-ratio-select"
            value={config.aspectRatio}
            onChange={(e) => updateField('aspectRatio', e.target.value as AspectRatio)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
          >
            {ASPECT_RATIOS.map((ar) => (
              <option key={ar.value} value={ar.value}>
                {ar.label}
              </option>
            ))}
          </select>
        </div>

        {/* DNA Visual Style */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            DNA ভিজ্যুয়াল স্টাইল (Visual Style)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {VISUAL_STYLES.map((style) => {
              const active = config.visualStyle === style.value;
              return (
                <button
                  key={style.value}
                  type="button"
                  onClick={() => updateField('visualStyle', style.value)}
                  className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'border-sky-500 bg-sky-500/10 dark:bg-sky-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {style.label}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {style.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Language Mode */}
        <div className="space-y-2">
          <label
            htmlFor="language-mode-select"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            ভাষা ও পরিভাষা (Language Mode)
          </label>
          <select
            id="language-mode-select"
            value={config.languageMode}
            onChange={(e) => updateField('languageMode', e.target.value as LanguageMode)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
          >
            {LANGUAGE_MODES.map((lm) => (
              <option key={lm.value} value={lm.value}>
                {lm.label}
              </option>
            ))}
          </select>
        </div>

        {/* Custom Voice / TTS Toggle */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={config.useCustomVoiceOrTts}
              onChange={(e) => updateField('useCustomVoiceOrTts', e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-sky-600 focus:ring-sky-500"
            />
            <span className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              আমি নিজের ভয়েস বা আলাদা TTS (যেমন Cartesia / ElevenLabs) ব্যবহার করব
            </span>
          </label>
        </div>

        {/* Quick next step CTA */}
        <div className="pt-2 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            অথবা সরাসরি স্যাম্পল বা মার্জার টুলে যান
          </span>
          <button
            type="button"
            onClick={onGoToEditor}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>JSON এডিটর / মার্জারে যান</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Right Column: Prompt Generator (Single or Multi-Part Long-Form) */}
      <section className="xl:col-span-7 space-y-5">
        {copyError && (
          <div
            role="alert"
            className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200"
          >
            {copyError}
          </div>
        )}

        {/* Usage Guide */}
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
            <Sparkles className="w-4 h-4 text-sky-500 shrink-0" />
            <span>
              {scale.isLongForm
                ? `লং-ফর্ম পার্ট-বাই-পার্ট ওয়ার্কফ্লো (${scale.parts.length}টি অংশ · ${scale.formattedDuration})`
                : 'ব্যবহারের সহজ নির্দেশিকা'}
            </span>
          </div>
          {scale.isLongForm ? (
            <ol className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                প্রথমে <strong className="text-slate-800 dark:text-slate-200">Master Outline Prompt</strong> দিয়ে পুরো ভিডিওর অধ্যায় ও চরিত্রের ধারাবাহিকতা ঠিক করে নিন।
              </li>
              <li>
                এরপর নিচের পার্ট ট্যাব থেকে <strong className="text-slate-800 dark:text-slate-200">Part 1 → Part {scale.parts.length}</strong> একে একে Prompt A ও Prompt B কপি করে একই LLM চ্যাটে দিন (এতে JSON কখনো মাঝপথে কাটবে না)।
              </li>
              <li>
                শেষে <strong className="text-slate-800 dark:text-slate-200">২. সিন ও JSON</strong> ট্যাবের <strong className="text-slate-800 dark:text-slate-200">JSON পার্ট মার্জ করুন (Merge Parts)</strong> টুলে সব পার্ট একসাথে জোড়া দিন।
              </li>
            </ol>
          ) : (
            <ol className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                প্রথমে <strong className="text-slate-800 dark:text-slate-200">Prompt A</strong> কপি করে আপনার পছন্দের LLM-এ দিন — এটি বিষয়টিকে সিন-বাই-সিন DNA-তে ভাগ করবে।
              </li>
              <li>
                ব্রেকডাউন পছন্দ হলে একই চ্যাটে <strong className="text-slate-800 dark:text-slate-200">Prompt B</strong> দিন — এটি কোনো বাড়তি লেখা ছাড়া বিশুদ্ধ JSON তৈরি করবে।
              </li>
              <li>
                প্রাপ্ত JSON কপি করে <strong className="text-slate-800 dark:text-slate-200">২. সিন ও JSON</strong> ট্যাবে পেস্ট করে অ্যাপ্লাই করুন।
              </li>
            </ol>
          )}
        </div>

        {/* Long-Form Master Outline Prompt */}
        {scale.isLongForm && (
          <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  ধাপ ০ · Master Chapter Outline (পুরো {scale.formattedDuration} গল্পের নীলনকশা)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  সব পার্টে চরিত্র ও গল্পের ধারাবাহিকতা ঠিক রাখতে প্রথমে এটি LLM চ্যাটে দিন
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowOutlinePrompt((v) => !v)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {showOutlinePrompt ? 'সংকুচিত করুন' : 'প্রম্পট দেখুন'}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(masterOutlinePrompt, 'OUTLINE')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    copiedKey === 'OUTLINE'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 text-white'
                  }`}
                >
                  {copiedKey === 'OUTLINE' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'OUTLINE' ? 'কপি হয়েছে!' : 'আউটলাইন কপি'}</span>
                </button>
              </div>
            </div>
            {showOutlinePrompt && (
              <pre className="p-4 text-xs font-mono-code text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#0B0F17] overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto">
                {masterOutlinePrompt}
              </pre>
            )}
          </div>
        )}

        {/* Long-Form Part Selector Bar */}
        {scale.isLongForm && (
          <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Layers className="w-4 h-4 text-sky-500 shrink-0" />
                <span>অধ্যায় / পার্ট নির্বাচন করুন ({scale.parts.length}টি পার্ট)</span>
              </div>
              <span className="text-xs font-mono-code text-slate-500 dark:text-slate-400 tabular-nums">
                সক্রিয়: Part {activePart.partNumber}/{activePart.totalParts} ({activePart.timeRangeLabel})
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {scale.parts.map((part, idx) => {
                const isSelected = idx === selectedPartIdx;
                const isDone = Boolean(copiedPartPrompts[idx]);
                return (
                  <button
                    key={part.partNumber}
                    type="button"
                    onClick={() => setSelectedPartIdx(idx)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors tabular-nums cursor-pointer ${
                      isSelected
                        ? 'bg-sky-600 text-white border-sky-600'
                        : isDone
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {isDone && !isSelected && <Check className="w-3 h-3 text-emerald-500" />}
                    <span>
                      Part {part.partNumber}/{part.totalParts} ({part.timeRangeLabel})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg bg-slate-50 dark:bg-[#0B0F17] border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span>
                <strong className="text-slate-900 dark:text-slate-100">
                  Part {activePart.partNumber} লক্ষ্য:
                </strong>{' '}
                {activePart.timeRangeLabel} ({activePart.durationSec}s · ~{activePart.minScenes}–
                {activePart.maxScenes}টি সিন · ~{activePart.minWords}–{activePart.maxWords} শব্দ)
              </span>
              {selectedPartIdx < scale.parts.length - 1 && (
                <button
                  type="button"
                  onClick={() => setSelectedPartIdx((i) => Math.min(scale.parts.length - 1, i + 1))}
                  className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold hover:underline cursor-pointer"
                >
                  <span>পরবর্তী পার্ট (Part {activePart.partNumber + 1})</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Prompt A */}
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {scale.isLongForm
                  ? `Prompt A · Part ${activePart.partNumber}/${activePart.totalParts} (${activePart.timeRangeLabel}) Storyboard`
                  : 'Prompt A · Scene DNA Breakdown'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                সিন ভূমিকা, বাংলা ভয়েসওভার, ভিজ্যুয়াল আইডিয়া ও মোশন বিশ্লেষণের জন্য
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(promptA, `A-${selectedPartIdx}`)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                copiedKey === `A-${selectedPartIdx}`
                  ? 'bg-emerald-600 text-white'
                  : 'bg-sky-600 hover:bg-sky-500 text-white'
              }`}
            >
              {copiedKey === `A-${selectedPartIdx}` ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === `A-${selectedPartIdx}` ? 'কপি হয়েছে!' : 'কপি করুন'}</span>
            </button>
          </div>
          <pre className="p-4 sm:p-5 text-xs font-mono-code text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#0B0F17] overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
            {promptA}
          </pre>
        </div>

        {/* Prompt B */}
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {scale.isLongForm
                  ? `Prompt B · Part ${activePart.partNumber}/${activePart.totalParts} (${activePart.timeRangeLabel}) Strict JSON`
                  : 'Prompt B · Strict JSON Converter'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ব্যাকটিক ও কাট-অফ ছাড়া সম্পূর্ণ স্কিমায় ভ্যালিড JSON রূপান্তরের জন্য
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(promptB, `B-${selectedPartIdx}`, selectedPartIdx)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                copiedKey === `B-${selectedPartIdx}`
                  ? 'bg-emerald-600 text-white'
                  : 'bg-sky-600 hover:bg-sky-500 text-white'
              }`}
            >
              {copiedKey === `B-${selectedPartIdx}` ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === `B-${selectedPartIdx}` ? 'কপি হয়েছে!' : 'কপি করুন'}</span>
            </button>
          </div>
          <pre className="p-4 sm:p-5 text-xs font-mono-code text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#0B0F17] overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
            {promptB}
          </pre>
        </div>
      </section>
    </div>
  );
};
