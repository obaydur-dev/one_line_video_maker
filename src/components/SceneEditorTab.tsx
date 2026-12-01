import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileCode2,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  CAMERA_ACTION_OPTIONS,
  CHARACTER_EXPRESSION_OPTIONS,
  CHARACTER_POSE_OPTIONS,
  CHARACTER_ROLE_OPTIONS,
  CameraAction,
  CharacterExpression,
  CharacterPose,
  CharacterRole,
  ENVIRONMENT_OPTIONS,
  HERO_PROP_POSITION_OPTIONS,
  HERO_PROP_TYPE_OPTIONS,
  HeroPropItem,
  HeroPropPosition,
  HeroPropType,
  SAMPLE_BANGLA_PROJECT,
  SFX_TONE_OPTIONS,
  SHOT_TYPE_OPTIONS,
  SceneCharacterConfig,
  SceneDnaItem,
  SceneDnaProject,
  ShotType,
  SoundEffectTone,
  VILLAGE_STORY_SAMPLE_PROJECT,
  VectorEnvironment,
} from '../types/sceneDna';
import {
  formatProjectJson,
  mergeAndRenumberScenes,
  validateSceneDnaJson,
  validateScenePartJson,
} from '../utils/jsonValidator';
import { getSceneSfxCue, playSynthesizedSfxCue } from '../utils/sfxEngine';
import {
  copyTextSafely,
  formatTimeDetailed,
  formatTimeMMSS,
  getTotalDuration,
} from '../utils/timeSync';

interface SceneEditorTabProps {
  project: SceneDnaProject;
  onUpdateProject: (next: SceneDnaProject) => void;
}

interface PartDraftSlot {
  uid: string;
  text: string;
}

const SCENES_PER_PAGE = 20;

function cloneSceneItem(s: SceneDnaItem, nextId?: number | string): SceneDnaItem {
  return {
    ...s,
    id: nextId !== undefined ? nextId : s.id,
    subtitleHighlightWords: [...(s.subtitleHighlightWords || [])],
    character: { ...s.character },
    secondaryCharacter: s.secondaryCharacter ? { ...s.secondaryCharacter } : null,
    heroProps: (s.heroProps || []).map((p) => ({
      ...p,
      items: p.items ? [...p.items] : undefined,
    })),
    sfx: { ...s.sfx },
  };
}

export const SceneEditorTab: React.FC<SceneEditorTabProps> = ({
  project,
  onUpdateProject,
}) => {
  const [jsonText, setJsonText] = useState<string>(() => formatProjectJson(project));
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedVoiceover, setCopiedVoiceover] = useState(false);

  // Part-by-Part JSON Merger state
  const [showMergePanel, setShowMergePanel] = useState(false);
  const [partDrafts, setPartDrafts] = useState<PartDraftSlot[]>([
    { uid: 'part-slot-1', text: '' },
    { uid: 'part-slot-2', text: '' },
    { uid: 'part-slot-3', text: '' },
  ]);
  const [mergeErrors, setMergeErrors] = useState<string[]>([]);

  // Pagination for long-form projects (200+ beats)
  const [scenePage, setScenePage] = useState(0);

  useEffect(() => {
    setJsonText(formatProjectJson(project));
    setValidationErrors([]);
  }, [project]);

  const totalPages = Math.max(1, Math.ceil(project.scenes.length / SCENES_PER_PAGE));

  useEffect(() => {
    if (scenePage >= totalPages) {
      setScenePage(Math.max(0, totalPages - 1));
    }
  }, [scenePage, totalPages]);

  const parsedParts = useMemo(
    () =>
      partDrafts.map((slot) => {
        if (!slot.text.trim()) {
          return { isEmpty: true as const, result: null };
        }
        return { isEmpty: false as const, result: validateScenePartJson(slot.text) };
      }),
    [partDrafts]
  );

  const handleJsonDraftChange = (value: string) => {
    setJsonText(value);
    setStatusMessage(null);
    const check = validateSceneDnaJson(value);
    setValidationErrors(check.errors);
  };

  const handleValidateAndApply = () => {
    const result = validateSceneDnaJson(jsonText);
    if (!result.valid || !result.project) {
      setValidationErrors(result.errors);
      setStatusMessage(null);
      return;
    }
    setValidationErrors([]);
    onUpdateProject(result.project);
    setJsonText(formatProjectJson(result.project));
    setStatusMessage('JSON সফলভাবে যাচাই ও প্রজেক্টে অ্যাপ্লাই হয়েছে!');
    window.setTimeout(() => setStatusMessage(null), 3000);
  };

  const handlePrettyPrint = () => {
    const result = validateSceneDnaJson(jsonText);
    if (!result.valid || !result.project) {
      setValidationErrors(result.errors);
      return;
    }
    setValidationErrors([]);
    setJsonText(formatProjectJson(result.project));
    setStatusMessage('JSON সুন্দরভাবে ফরম্যাট করা হয়েছে।');
    window.setTimeout(() => setStatusMessage(null), 2500);
  };

  const handleLoadPreset = (preset: SceneDnaProject, label: string) => {
    const freshSample: SceneDnaProject = {
      ...preset,
      scenes: preset.scenes.map((s) => cloneSceneItem(s)),
    };
    onUpdateProject(freshSample);
    setJsonText(formatProjectJson(freshSample));
    setValidationErrors([]);
    setStatusMessage(`${label} প্রিসেট লোড হয়েছে!`);
    window.setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleCopyFullVoiceover = async () => {
    const merged = project.scenes
      .map((s) => s.narration.trim())
      .filter(Boolean)
      .join('\n\n');
    const ok = await copyTextSafely(merged);
    if (ok) {
      setCopiedVoiceover(true);
      window.setTimeout(() => setCopiedVoiceover(false), 2200);
    }
  };

  const updateScenes = (nextScenes: SceneDnaItem[]) => {
    onUpdateProject({
      ...project,
      scenes: nextScenes,
    });
  };

  const updateSceneField = <K extends keyof SceneDnaItem>(
    index: number,
    field: K,
    value: SceneDnaItem[K]
  ) => {
    const next = project.scenes.map((scene, idx) =>
      idx === index ? { ...scene, [field]: value } : scene
    );
    updateScenes(next);
  };

  const updatePrimaryCharacter = (
    index: number,
    patch: Partial<SceneCharacterConfig>
  ) => {
    const target = project.scenes[index];
    if (!target) return;
    updateSceneField(index, 'character', { ...target.character, ...patch });
  };

  const updateSecondaryCharacter = (
    index: number,
    patch: Partial<SceneCharacterConfig>
  ) => {
    const target = project.scenes[index];
    if (!target) return;
    const base: SceneCharacterConfig = target.secondaryCharacter || {
      role: 'village_boy',
      expression: 'curious',
      pose: 'idle',
      isTalking: false,
    };
    updateSceneField(index, 'secondaryCharacter', { ...base, ...patch });
  };

  const handleAddScene = () => {
    const nextNum = project.scenes.length + 1;
    const newScene: SceneDnaItem = {
      id: nextNum,
      durationSec: 2.2,
      narration: 'নতুন মাইক্রো-বিটের বাংলা ভয়েসওভার এখানে লিখুন।',
      subtitleHighlightWords: ['মাইক্রো-বিটের'],
      topBadge: `বিট ${nextNum}`,
      environment: 'study_room_day',
      cameraAction: 'medium_shot_zoom_in',
      shotType: 'character_with_props',
      character: {
        role: 'female_student',
        expression: 'curious',
        pose: 'pointing_up',
        isTalking: true,
      },
      heroProps: [
        {
          type: 'status_badge',
          label: 'নতুন তথ্য',
          position: 'top_right',
          variant: 'default',
        },
      ],
      sfx: {
        cue: 'beat_pop',
        label: 'হালকা বিট পপ',
        tone: 'pop',
        timeOffsetSec: 0.2,
      },
    };
    updateScenes([...project.scenes, newScene]);
  };

  const handleDuplicateScene = (index: number) => {
    const src = project.scenes[index];
    if (!src) return;
    const clone = cloneSceneItem(src, `beat-${Date.now()}`);
    const next = [...project.scenes];
    next.splice(index + 1, 0, clone);
    updateScenes(next);
  };

  const handleMoveScene = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= project.scenes.length) return;
    const next = [...project.scenes];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    updateScenes(next);
  };

  const handleDeleteScene = (index: number) => {
    if (project.scenes.length <= 1) {
      setValidationErrors(['প্রজেক্টে অন্তত ১টি বিট থাকা আবশ্যক।']);
      return;
    }
    const next = project.scenes.filter((_, idx) => idx !== index);
    updateScenes(next);
  };

  const handleExecuteMerge = (mode: 'replace' | 'append') => {
    setMergeErrors([]);
    const nonEmptyEntries = parsedParts
      .map((entry, idx) => ({ entry, partNo: idx + 1 }))
      .filter((item) => !item.entry.isEmpty);

    if (nonEmptyEntries.length === 0) {
      setMergeErrors(['অনুগ্রহ করে অন্তত একটি পার্টের JSON পেস্ট করুন।']);
      return;
    }

    const brokenParts = nonEmptyEntries.filter(
      (item) => !item.entry.result?.valid || !item.entry.result.scenes
    );
    if (brokenParts.length > 0) {
      const errorList = brokenParts.map(
        (b) =>
          `পার্ট #${b.partNo}: ${b.entry.result?.errors[0] || 'অবৈধ JSON ফরম্যাট।'}`
      );
      setMergeErrors([
        ...errorList,
        'নিরাপত্তার স্বার্থে বিদ্যমান সিন অপরিবর্তিত রাখা হয়েছে। ত্রুটি ঠিক করে আবার চেষ্টা করুন।',
      ]);
      return;
    }

    const validSceneArrays = nonEmptyEntries.map((item) => item.entry.result!.scenes!);
    const firstValidMeta = nonEmptyEntries[0].entry.result!;

    if (mode === 'replace') {
      const mergedScenes = mergeAndRenumberScenes(validSceneArrays);
      const rawTitle = firstValidMeta.detectedTitle || project.title;
      const cleanTitle = rawTitle.replace(/\s*\(Part\s*\d+\s*\/\s*\d+\)\s*/gi, '').trim() || project.title;
      onUpdateProject({
        ...project,
        title: cleanTitle,
        aspectRatio: firstValidMeta.aspectRatio || project.aspectRatio,
        visualStyle: firstValidMeta.visualStyle || project.visualStyle,
        languageMode: firstValidMeta.languageMode || project.languageMode,
        scenes: mergedScenes,
      });
      setScenePage(0);
      setStatusMessage(
        `${nonEmptyEntries.length}টি পার্ট সফলভাবে মার্জ হয়ে মোট ${mergedScenes.length}টি সিন তৈরি হয়েছে!`
      );
      setShowMergePanel(false);
    } else {
      const mergedScenes = mergeAndRenumberScenes([project.scenes, ...validSceneArrays]);
      onUpdateProject({
        ...project,
        scenes: mergedScenes,
      });
      setStatusMessage(
        `${nonEmptyEntries.length}টি নতুন পার্ট বর্তমান সিনের শেষে যুক্ত হয়েছে (মোট ${mergedScenes.length}টি সিন)!`
      );
      setShowMergePanel(false);
    }

    window.setTimeout(() => setStatusMessage(null), 4000);
  };

  const totalSec = getTotalDuration(project.scenes);
  const usePagination = project.scenes.length > 24;
  const pageStartIdx = usePagination ? scenePage * SCENES_PER_PAGE : 0;
  const pageEndIdx = usePagination
    ? Math.min(project.scenes.length, pageStartIdx + SCENES_PER_PAGE)
    : project.scenes.length;
  const visibleScenes = project.scenes.slice(pageStartIdx, pageEndIdx);

  return (
    <div className="space-y-5">
      {/* Action Toolbar */}
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowMergePanel((v) => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              showMergePanel
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>JSON পার্ট মার্জ করুন (Merge Parts)</span>
          </button>

          <button
            type="button"
            onClick={() => handleLoadPreset(SAMPLE_BANGLA_PROJECT, 'তিয়াশার চ্যালেঞ্জ (৯:১৬)')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>তিয়াশা শর্টস প্রিসেট (9:16)</span>
          </button>

          <button
            type="button"
            onClick={() =>
              handleLoadPreset(VILLAGE_STORY_SAMPLE_PROJECT, 'নদীর পাড়ের জমি ও ২০৩৭ (১৬:৯)')
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] text-slate-800 dark:text-slate-200 hover:border-sky-500/60 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-500" />
            <span>গ্রামের গল্প প্রিসেট (16:9)</span>
          </button>

          <button
            type="button"
            onClick={handleCopyFullVoiceover}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              copiedVoiceover
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-slate-50 dark:bg-[#0B0F17] border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600'
            }`}
          >
            {copiedVoiceover ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>
              {copiedVoiceover
                ? 'সম্পূর্ণ ভয়েসওভার কপি হয়েছে!'
                : 'সম্পূর্ণ ভয়েসওভার কপি করুন (TTS)'}
            </span>
          </button>
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2 tabular-nums">
          <span>মোট বিট: {project.scenes.length}টি</span>
          <span aria-hidden="true">·</span>
          <span>মোট সময়: {formatTimeDetailed(totalSec)}</span>
          <span aria-hidden="true">·</span>
          <span>{project.aspectRatio}</span>
        </div>
      </div>

      {/* Multi-Part JSON Merger Tool */}
      {showMergePanel && (
        <section className="bg-white dark:bg-[#121826] border border-emerald-500/40 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>লং-ফর্ম JSON পার্ট মার্জ করুন (Merge Parts)</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                ৫–১৫ মিনিটের ভিডিওর প্রতিটি পার্টের (Part 1, Part 2, Part 3...) JSON আলাদা বক্সে পেস্ট করুন। প্রতিটি পার্ট যাচাই হয়ে ক্রমানুসারে স্বয়ংক্রিয়ভাবে সিন নম্বর (`id: 1, 2, 3...`) পুনর্বিন্যাস হবে।
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setPartDrafts((prev) => [
                  ...prev,
                  { uid: `part-slot-${Date.now()}-${prev.length + 1}`, text: '' },
                ])
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>নতুন পার্ট বক্স যোগ করুন</span>
            </button>
          </div>

          {mergeErrors.length > 0 && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-800 dark:text-rose-200 space-y-1"
            >
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>মার্জ ত্রুটি — আপনার বর্তমান প্রজেক্টের কোনো সিন হারায়নি:</span>
              </div>
              <ul className="list-disc list-inside space-y-0.5 pl-1">
                {mergeErrors.map((err, eIdx) => (
                  <li key={eIdx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {partDrafts.map((slot, pIdx) => {
              const info = parsedParts[pIdx];
              const isValid = Boolean(info && !info.isEmpty && info.result?.valid);
              const isInvalid = Boolean(info && !info.isEmpty && !info.result?.valid);
              return (
                <div
                  key={slot.uid}
                  className={`rounded-xl border p-3.5 space-y-2.5 bg-slate-50 dark:bg-[#0B0F17] ${
                    isValid
                      ? 'border-emerald-500/50'
                      : isInvalid
                      ? 'border-rose-500/50'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      পার্ট #{pIdx + 1}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {isValid && info?.result?.scenes && (
                        <span className="text-[11px] font-mono-code font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          ✓ {info.result.scenes.length}টি সিন ({formatTimeMMSS(info.result.totalDurationSec || 0)})
                        </span>
                      )}
                      {isInvalid && (
                        <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          ✕ ত্রুটি
                        </span>
                      )}
                      {partDrafts.length > 1 && (
                        <button
                          type="button"
                          title="পার্ট বক্স মুছুন"
                          aria-label={`পার্ট ${pIdx + 1} বক্স মুছুন`}
                          onClick={() =>
                            setPartDrafts((prev) => prev.filter((_, i) => i !== pIdx))
                          }
                          className="p-1 rounded text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <textarea
                    rows={6}
                    spellCheck={false}
                    value={slot.text}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMergeErrors([]);
                      setPartDrafts((prev) =>
                        prev.map((item, i) => (i === pIdx ? { ...item, text: val } : item))
                      );
                    }}
                    placeholder={`Part ${pIdx + 1}-এর JSON এখানে পেস্ট করুন...`}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#121826] p-2.5 text-[11px] font-mono-code text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/40 resize-y"
                  />

                  {isInvalid && info?.result?.errors[0] && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400 leading-snug">
                      {info.result.errors[0]}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setPartDrafts([
                  { uid: 'part-slot-1', text: '' },
                  { uid: 'part-slot-2', text: '' },
                  { uid: 'part-slot-3', text: '' },
                ]);
                setMergeErrors([]);
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
            >
              সব পার্ট বক্স পরিষ্কার করুন
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleExecuteMerge('append')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-sky-500/50 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>বর্তমান সিনের শেষে যুক্ত করুন (Append)</span>
              </button>

              <button
                type="button"
                onClick={() => handleExecuteMerge('replace')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>সব পার্ট মার্জ করে প্রজেক্ট সেট করুন</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Feedback Banners */}
      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-800 dark:text-rose-200 space-y-1.5"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>JSON ভ্যালিডেশনে ত্রুটি পাওয়া গেছে (পূর্বের বৈধ ডেটা নিরাপদ আছে)</span>
          </div>
          <ul className="list-disc list-inside text-xs space-y-1 pl-1">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Split Workspace: Left JSON Editor, Right 5-Layer Micro-Beat Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-5 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden xl:sticky xl:top-4">
          <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-sky-500 shrink-0" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                SceneDNA JSON এডিটর
              </h3>
            </div>
            <button
              type="button"
              onClick={handlePrettyPrint}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>ফরম্যাট JSON</span>
            </button>
          </div>

          <div className="p-4 space-y-3">
            <textarea
              aria-label="SceneDNA JSON Editor"
              value={jsonText}
              onChange={(e) => handleJsonDraftChange(e.target.value)}
              spellCheck={false}
              rows={22}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] p-3.5 text-xs font-mono-code text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/50 leading-relaxed resize-y"
            />

            <button
              type="button"
              onClick={handleValidateAndApply}
              className="w-full py-2.5 px-4 rounded-lg bg-slate-900 dark:bg-sky-600 hover:opacity-95 dark:hover:bg-sky-500 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              JSON যাচাই ও অ্যাপ্লাই করুন
            </button>
          </div>
        </section>

        {/* Visual Micro-Beat Cards */}
        <section className="xl:col-span-7 space-y-4">
          <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 space-y-1">
              <label
                htmlFor="project-title-input"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                প্রজেক্ট শিরোনাম
              </label>
              <input
                id="project-title-input"
                type="text"
                value={project.title}
                onChange={(e) => onUpdateProject({ ...project, title: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
              />
            </div>

            <button
              type="button"
              onClick={handleAddScene}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer self-end sm:self-center"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>নতুন বিট যোগ করুন</span>
            </button>
          </div>

          {usePagination && (
            <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                দেখানো হচ্ছে বিট <strong className="text-slate-900 dark:text-slate-100">{pageStartIdx + 1}–{pageEndIdx}</strong> (মোট {project.scenes.length}টি · পেজ {scenePage + 1}/{totalPages})
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="পেজে যান"
                  value={scenePage}
                  onChange={(e) => setScenePage(parseInt(e.target.value, 10) || 0)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  {Array.from({ length: totalPages }).map((_, pg) => {
                    const sFrom = pg * SCENES_PER_PAGE + 1;
                    const sTo = Math.min(project.scenes.length, (pg + 1) * SCENES_PER_PAGE);
                    return (
                      <option key={pg} value={pg}>
                        বিট #{sFrom}–#{sTo}
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  disabled={scenePage === 0}
                  onClick={() => setScenePage((p) => Math.max(0, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  aria-label="আগের পেজ"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={scenePage >= totalPages - 1}
                  onClick={() => setScenePage((p) => Math.min(totalPages - 1, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  aria-label="পরের পেজ"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3.5">
            {visibleScenes.map((scene, localIdx) => {
              const idx = pageStartIdx + localIdx;
              const normalizedSfx = getSceneSfxCue(scene);

              return (
                <article
                  key={`${scene.id}-${idx}`}
                  className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4"
                >
                  {/* Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                      <span className="font-mono-code font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                        বিট #{idx + 1}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-code text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {scene.durationSec}s
                      </span>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-slate-600 dark:text-slate-300">
                        {scene.environment}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title="উপরে নিন"
                        aria-label="উপরে নিন"
                        disabled={idx === 0}
                        onClick={() => handleMoveScene(idx, -1)}
                        className="p-2 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="নিচে নিন"
                        aria-label="নিচে নিন"
                        disabled={idx === project.scenes.length - 1}
                        onClick={() => handleMoveScene(idx, 1)}
                        className="p-2 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="ডুপ্লিকেট করুন"
                        aria-label="ডুপ্লিকেট করুন"
                        onClick={() => handleDuplicateScene(idx)}
                        className="p-2 rounded-md text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="বিট মুছুন"
                        aria-label="বিট মুছুন"
                        onClick={() => handleDeleteScene(idx)}
                        className="p-2 rounded-md text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Layer 5: Narration + Highlight Words + Top Badge */}
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                        বাংলা ভয়েসওভার ও সাবটাইটেল (Narration)
                      </label>
                      <textarea
                        rows={2}
                        value={scene.narration}
                        onChange={(e) => updateSceneField(idx, 'narration', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5 space-y-1.5">
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                          হাইলাইট শব্দ (কমা দিয়ে লিখুন)
                        </label>
                        <input
                          type="text"
                          value={(scene.subtitleHighlightWords || []).join(', ')}
                          onChange={(e) =>
                            updateSceneField(
                              idx,
                              'subtitleHighlightWords',
                              e.target.value
                                .split(',')
                                .map((w) => w.trim())
                                .filter(Boolean)
                            )
                          }
                          placeholder="সাত দিন, তিয়াশা"
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                        />
                      </div>

                      <div className="sm:col-span-4 space-y-1.5">
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                          উপরের ব্যাজ (topBadge — ঐচ্ছিক)
                        </label>
                        <input
                          type="text"
                          value={scene.topBadge || ''}
                          onChange={(e) =>
                            updateSceneField(idx, 'topBadge', e.target.value || undefined)
                          }
                          placeholder="সাত দিন পর"
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                        />
                      </div>

                      <div className="sm:col-span-3 space-y-1.5">
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                          সময় (সেকেন্ড)
                        </label>
                        <input
                          type="number"
                          min={0.5}
                          max={60}
                          step={0.1}
                          value={scene.durationSec}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            updateSceneField(
                              idx,
                              'durationSec',
                              Number.isFinite(val) && val >= 0.5 ? Number(val.toFixed(2)) : 0.5
                            );
                          }}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs font-mono-code tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Layers 1 & 2: Environment, Camera Action, Shot Type, Blur */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="sm:col-span-4 space-y-1.5">
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                        পরিবেশ (Layer 1)
                      </label>
                      <select
                        value={scene.environment}
                        onChange={(e) =>
                          updateSceneField(idx, 'environment', e.target.value as VectorEnvironment)
                        }
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                      >
                        {ENVIRONMENT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-4 space-y-1.5">
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                        ক্যামেরা রিগ (Layer 2)
                      </label>
                      <select
                        value={scene.cameraAction}
                        onChange={(e) =>
                          updateSceneField(idx, 'cameraAction', e.target.value as CameraAction)
                        }
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                      >
                        {CAMERA_ACTION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-4 space-y-1.5">
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                        শট টাইপ (Shot Framing)
                      </label>
                      <select
                        value={scene.shotType}
                        onChange={(e) =>
                          updateSceneField(idx, 'shotType', e.target.value as ShotType)
                        }
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                      >
                        {SHOT_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Layer 3: Primary Character + Optional Secondary Character */}
                  <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        প্রধান চরিত্র (Layer 3)
                      </span>
                      <div className="flex items-center gap-4 text-xs">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={Boolean(scene.character?.isTalking)}
                            onChange={(e) =>
                              updatePrimaryCharacter(idx, { isTalking: e.target.checked })
                            }
                            className="rounded border-slate-300 dark:border-slate-700 text-sky-600"
                          />
                          <span>কথা বলছে (Mouth Anim)</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={Boolean(scene.blurBackground)}
                            onChange={(e) =>
                              updateSceneField(idx, 'blurBackground', e.target.checked)
                            }
                            className="rounded border-slate-300 dark:border-slate-700 text-sky-600"
                          />
                          <span>ব্যাকগ্রাউন্ড ব্লার</span>
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        aria-label="প্রধান চরিত্রের রোল"
                        value={scene.character.role}
                        onChange={(e) =>
                          updatePrimaryCharacter(idx, { role: e.target.value as CharacterRole })
                        }
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                      >
                        {CHARACTER_ROLE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="প্রধান চরিত্রের এক্সপ্রেশন"
                        value={scene.character.expression}
                        onChange={(e) =>
                          updatePrimaryCharacter(idx, {
                            expression: e.target.value as CharacterExpression,
                          })
                        }
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                      >
                        {CHARACTER_EXPRESSION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="প্রধান চরিত্রের পোজ"
                        value={scene.character.pose}
                        onChange={(e) =>
                          updatePrimaryCharacter(idx, { pose: e.target.value as CharacterPose })
                        }
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                      >
                        {CHARACTER_POSE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {scene.shotType === 'two_characters' && (
                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-3 space-y-2">
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          দ্বিতীয় চরিত্র (Two-Character Shot)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <select
                            aria-label="দ্বিতীয় চরিত্রের রোল"
                            value={scene.secondaryCharacter?.role || 'village_boy'}
                            onChange={(e) =>
                              updateSecondaryCharacter(idx, {
                                role: e.target.value as CharacterRole,
                              })
                            }
                            className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                          >
                            {CHARACTER_ROLE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label="দ্বিতীয় চরিত্রের এক্সপ্রেশন"
                            value={scene.secondaryCharacter?.expression || 'curious'}
                            onChange={(e) =>
                              updateSecondaryCharacter(idx, {
                                expression: e.target.value as CharacterExpression,
                              })
                            }
                            className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                          >
                            {CHARACTER_EXPRESSION_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label="দ্বিতীয় চরিত্রের পোজ"
                            value={scene.secondaryCharacter?.pose || 'idle'}
                            onChange={(e) =>
                              updateSecondaryCharacter(idx, {
                                pose: e.target.value as CharacterPose,
                              })
                            }
                            className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                          >
                            {CHARACTER_POSE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Layer 4: Hero Props */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        হিরো প্রপস ও ক্লোজআপ কার্ড (Layer 4)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextProps: HeroPropItem[] = [
                            ...(scene.heroProps || []),
                            {
                              type: 'status_badge',
                              label: 'নতুন ব্যাজ',
                              position: 'top_right',
                              variant: 'default',
                            },
                          ];
                          updateSceneField(idx, 'heroProps', nextProps);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>প্রপ যোগ করুন</span>
                      </button>
                    </div>

                    {(scene.heroProps || []).length === 0 ? (
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        এই বিটে কোনো হিরো প্রপ নেই (শুধু চরিত্র ও পরিবেশ)।
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {scene.heroProps.map((prop, pIdx) => (
                          <div
                            key={`${scene.id}-prop-${pIdx}`}
                            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-2"
                          >
                            <select
                              aria-label="প্রপ টাইপ"
                              value={prop.type}
                              onChange={(e) => {
                                const nextProps = scene.heroProps.map((item, i) =>
                                  i === pIdx
                                    ? { ...item, type: e.target.value as HeroPropType }
                                    : item
                                );
                                updateSceneField(idx, 'heroProps', nextProps);
                              }}
                              className="sm:col-span-4 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                            >
                              {HERO_PROP_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>

                            <select
                              aria-label="প্রপ অবস্থান"
                              value={prop.position}
                              onChange={(e) => {
                                const nextProps = scene.heroProps.map((item, i) =>
                                  i === pIdx
                                    ? { ...item, position: e.target.value as HeroPropPosition }
                                    : item
                                );
                                updateSceneField(idx, 'heroProps', nextProps);
                              }}
                              className="sm:col-span-3 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                            >
                              {HERO_PROP_POSITION_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>

                            <input
                              type="text"
                              value={prop.label || (prop.items ? prop.items.join(', ') : '')}
                              placeholder="লেবেল বা আইটেম..."
                              onChange={(e) => {
                                const val = e.target.value;
                                const nextProps = scene.heroProps.map((item, i) => {
                                  if (i !== pIdx) return item;
                                  if (
                                    item.type === 'smartphone_notifications' ||
                                    item.type === 'notebook_tally'
                                  ) {
                                    return {
                                      ...item,
                                      items: val
                                        .split(',')
                                        .map((x) => x.trim())
                                        .filter(Boolean),
                                    };
                                  }
                                  return { ...item, label: val };
                                });
                                updateSceneField(idx, 'heroProps', nextProps);
                              }}
                              className="sm:col-span-4 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                            />

                            <div className="sm:col-span-1 flex justify-end">
                              <button
                                type="button"
                                title="প্রপ মুছুন"
                                aria-label="প্রপ মুছুন"
                                onClick={() => {
                                  const nextProps = scene.heroProps.filter((_, i) => i !== pIdx);
                                  updateSceneField(idx, 'heroProps', nextProps);
                                }}
                                className="p-1.5 rounded text-slate-400 hover:text-rose-500 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* SFX Cue Editor */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                      <span>SFX সাউন্ড কিউ</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-2">
                      <div className="sm:col-span-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          title="টেস্ট SFX শুনুন"
                          aria-label="টেস্ট SFX শুনুন"
                          onClick={() => playSynthesizedSfxCue(normalizedSfx, 0.25)}
                          className="p-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-white cursor-pointer shrink-0 transition-colors"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={scene.durationSec}
                          step={0.05}
                          aria-label="SFX অফসেট সেকেন্ড"
                          value={normalizedSfx.timeOffsetSec}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            updateSceneField(idx, 'sfx', {
                              ...scene.sfx,
                              timeOffsetSec: Number.isFinite(val)
                                ? Math.max(0, Number(val.toFixed(2)))
                                : 0.2,
                            });
                          }}
                          className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-2 py-1 text-xs font-mono-code tabular-nums text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      <input
                        type="text"
                        value={scene.sfx.cue}
                        aria-label="SFX কী"
                        onChange={(e) =>
                          updateSceneField(idx, 'sfx', { ...scene.sfx, cue: e.target.value })
                        }
                        className="sm:col-span-3 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-2 py-1 text-xs font-mono-code text-slate-900 dark:text-slate-100"
                      />

                      <input
                        type="text"
                        value={scene.sfx.label}
                        aria-label="SFX বিবরণ"
                        onChange={(e) =>
                          updateSceneField(idx, 'sfx', { ...scene.sfx, label: e.target.value })
                        }
                        className="sm:col-span-4 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                      />

                      <select
                        aria-label="SFX টোন"
                        value={normalizedSfx.tone}
                        onChange={(e) =>
                          updateSceneField(idx, 'sfx', {
                            ...scene.sfx,
                            tone: e.target.value as SoundEffectTone,
                          })
                        }
                        className="sm:col-span-3 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                      >
                        {SFX_TONE_OPTIONS.map((tOpt) => (
                          <option key={tOpt.value} value={tOpt.value}>
                            {tOpt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {usePagination && (
            <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={scenePage === 0}
                onClick={() => setScenePage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>আগের পেজ</span>
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                পেজ {scenePage + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={scenePage >= totalPages - 1}
                onClick={() => setScenePage((p) => Math.min(totalPages - 1, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>পরের পেজ</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
