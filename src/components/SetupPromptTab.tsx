import React, { useMemo, useState } from 'react';
import { Check, Copy, ArrowRight, Sparkles } from 'lucide-react';
import {
  AspectRatio,
  InputMode,
  LanguageMode,
  SetupConfig,
  TargetDuration,
  VISUAL_STYLES,
  VisualStyle,
} from '../types/sceneDna';
import { buildPromptA, buildPromptB } from '../utils/promptGenerator';
import { copyTextSafely } from '../utils/timeSync';

interface SetupPromptTabProps {
  config: SetupConfig;
  onChange: (next: SetupConfig) => void;
  onApplySetupToProject: (aspectRatio: AspectRatio, visualStyle: VisualStyle, languageMode: LanguageMode) => void;
  onGoToEditor: () => void;
}

const INPUT_MODES: { value: InputMode; label: string }[] = [
  { value: 'topic', label: 'বিষয় / এক লাইন (Topic)' },
  { value: 'script', label: 'সম্পূর্ণ স্ক্রিপ্ট (Full Script)' },
  { value: 'voice_idea', label: 'ভয়েস আইডিয়া (Voice Idea)' },
];

const DURATIONS: TargetDuration[] = ['Auto', '30s', '45s', '60s', '90s'];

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
  const [copiedA, setCopiedA] = useState(false);
  const [copiedB, setCopiedB] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  const promptA = useMemo(() => buildPromptA(config), [config]);
  const promptB = useMemo(() => buildPromptB(config), [config]);

  const updateField = <K extends keyof SetupConfig>(key: K, value: SetupConfig[K]) => {
    const next = { ...config, [key]: value };
    onChange(next);
    if (key === 'aspectRatio' || key === 'visualStyle' || key === 'languageMode') {
      onApplySetupToProject(next.aspectRatio, next.visualStyle, next.languageMode);
    }
  };

  const handleCopy = async (text: string, which: 'A' | 'B') => {
    setCopyError(null);
    const ok = await copyTextSafely(text);
    if (!ok) {
      setCopyError('ক্লিপবোর্ডে কপি করা যায়নি। অনুগ্রহ করে ম্যানুয়ালি টেক্সট সিলেক্ট করে কপি করুন।');
      return;
    }
    if (which === 'A') {
      setCopiedA(true);
      window.setTimeout(() => setCopiedA(false), 2000);
    } else {
      setCopiedB(true);
      window.setTimeout(() => setCopiedB(false), 2000);
    }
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
            আপনার বিষয় বা স্ক্রিপ্টের ধরন এবং ফরম্যাট নির্বাচন করুন। নিচে স্বয়ংক্রিয়ভাবে দুইটি প্রম্পট তৈরি হবে।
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

        {/* Duration & Aspect Ratio */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              টার্গেট সময়সীমা (Target Duration)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DURATIONS.map((dur) => {
                const active = config.targetDuration === dur;
                return (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => updateField('targetDuration', dur)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors tabular-nums cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {dur}
                  </button>
                );
              })}
            </div>
          </div>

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
              আমি নিজের ভয়েস বা আলাদা TTS (যেমন Cartesia) ব্যবহার করব
            </span>
          </label>
        </div>

        {/* Quick next step CTA */}
        <div className="pt-2 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            অথবা সরাসরি স্যাম্পল ডেটা দিয়ে কাজ শুরু করুন
          </span>
          <button
            type="button"
            onClick={onGoToEditor}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>JSON এডিটরে যান</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Right Column: Prompt A & Prompt B */}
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
            <span>ব্যবহারের সহজ নির্দেশিকা</span>
          </div>
          <ol className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 space-y-1.5 list-decimal list-inside leading-relaxed">
            <li>
              প্রথমে <strong className="text-slate-800 dark:text-slate-200">Prompt A</strong> কপি করে Claude বা আপনার পছন্দের LLM-এ দিন — এটি বিষয়টিকে সিন-বাই-সিন DNA-তে ভাগ করবে।
            </li>
            <li>
              ব্রেকডাউন পছন্দ হলে একই চ্যাটে <strong className="text-slate-800 dark:text-slate-200">Prompt B</strong> দিন — এটি কোনো বাড়তি লেখা ছাড়া বিশুদ্ধ JSON তৈরি করবে।
            </li>
            <li>
              প্রাপ্ত JSON কপি করে <strong className="text-slate-800 dark:text-slate-200">২. সিন DNA ও JSON</strong> ট্যাবে পেস্ট করে অ্যাপ্লাই করুন।
            </li>
          </ol>
        </div>

        {/* Prompt A */}
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Prompt A · Scene DNA Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                সিন ভূমিকা, বাংলা ভয়েসওভার, শিরোনাম, ভিজ্যুয়াল আইডিয়া ও মোশন বিশ্লেষণের জন্য
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(promptA, 'A')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                copiedA
                  ? 'bg-emerald-600 text-white'
                  : 'bg-sky-600 hover:bg-sky-500 text-white'
              }`}
            >
              {copiedA ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedA ? 'কপি হয়েছে!' : 'কপি করুন'}</span>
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
                Prompt B · Strict JSON Converter
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ব্যাকটিক ও বাড়তি টেক্সট ছাড়া সঠিক স্কিমায় ভ্যালিড JSON রূপান্তরের জন্য
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(promptB, 'B')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                copiedB
                  ? 'bg-emerald-600 text-white'
                  : 'bg-sky-600 hover:bg-sky-500 text-white'
              }`}
            >
              {copiedB ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedB ? 'কপি হয়েছে!' : 'কপি করুন'}</span>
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
