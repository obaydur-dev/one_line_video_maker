import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileAudio,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  UploadCloud,
  Volume2,
  Wand2,
} from 'lucide-react';
import { AudioAssetInfo, SceneDnaItem, SceneDnaProject } from '../types/sceneDna';
import { getSceneSfxCue } from '../utils/sfxEngine';
import {
  autoSyncSceneDurations,
  formatFileSize,
  formatTimeDetailed,
  getTotalDuration,
  splitDurationsEqually,
} from '../utils/timeSync';

interface VoiceoverSyncTabProps {
  project: SceneDnaProject;
  audioAsset: AudioAssetInfo | null;
  speechFallbackEnabled: boolean;
  onToggleSpeechFallback: (enabled: boolean) => void;
  onSetAudioAsset: (asset: AudioAssetInfo | null) => void;
  onUpdateScenes: (nextScenes: SceneDnaItem[]) => void;
}

const ACCEPTED_EXTENSIONS = ['.mp3', '.wav', '.m4a', '.ogg', '.webm'];
const SYNC_SCENES_PER_PAGE = 25;

export const VoiceoverSyncTab: React.FC<VoiceoverSyncTabProps> = ({
  project,
  audioAsset,
  speechFallbackEnabled,
  onToggleSpeechFallback,
  onSetAudioAsset,
  onUpdateScenes,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProbingAudio, setIsProbingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncPage, setSyncPage] = useState(0);

  const totalSyncPages = Math.max(1, Math.ceil(project.scenes.length / SYNC_SCENES_PER_PAGE));

  useEffect(() => {
    if (syncPage >= totalSyncPages) {
      setSyncPage(Math.max(0, totalSyncPages - 1));
    }
  }, [syncPage, totalSyncPages]);

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const probeAndLoadAudio = (file: File) => {
    setAudioError(null);
    setSyncMessage(null);

    const lowerName = file.name.toLowerCase();
    const hasValidExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const hasAudioMime = file.type.startsWith('audio/') || file.type === 'video/webm';

    if (!hasValidExt && !hasAudioMime) {
      setAudioError(
        'অসমর্থিত ফাইল ফরম্যাট। অনুগ্রহ করে .mp3, .wav, .m4a, .ogg অথবা .webm অডিও ফাইল নির্বাচন করুন।'
      );
      return;
    }

    if (file.size <= 0) {
      setAudioError('নির্বাচিত অডিও ফাইলটি খালি (0 bytes)। অন্য একটি বৈধ ফাইল দিন।');
      return;
    }

    let objectUrl = '';
    try {
      objectUrl = URL.createObjectURL(file);
    } catch {
      setAudioError('ফাইলটি ব্রাউজারে লোড করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।');
      return;
    }

    setIsProbingAudio(true);
    const probe = new Audio();
    probe.preload = 'metadata';

    let settled = false;
    const cleanupProbe = () => {
      probe.onloadedmetadata = null;
      probe.onerror = null;
      probe.src = '';
    };

    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanupProbe();
      URL.revokeObjectURL(objectUrl);
      setIsProbingAudio(false);
      setAudioError('অডিও ফাইলের সময়সীমা পড়া যায়নি (টাইমআউট)। ফাইলটি নষ্ট হতে পারে।');
    }, 20000);

    probe.onloadedmetadata = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      const dur = probe.duration;
      cleanupProbe();
      setIsProbingAudio(false);

      if (!Number.isFinite(dur) || dur <= 0) {
        URL.revokeObjectURL(objectUrl);
        setAudioError('এই অডিও ফাইলটির বৈধ সময়সীমা (Duration) পাওয়া যায়নি।');
        return;
      }

      onSetAudioAsset({
        file,
        url: objectUrl,
        name: file.name,
        sizeBytes: file.size,
        durationSec: Number(dur.toFixed(2)),
      });
      setSyncMessage('অডিও ফাইল সফলভাবে লোড হয়েছে! এবার "অটো-সিঙ্ক" বাটনে ক্লিক করুন।');
    };

    probe.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      cleanupProbe();
      URL.revokeObjectURL(objectUrl);
      setIsProbingAudio(false);
      setAudioError(
        'অডিও ফাইলটি ডিকোড করা যায়নি। ফাইলটি করাপ্ট বা আপনার ব্রাউজারে অসমর্থিত হতে পারে।'
      );
    };

    probe.src = objectUrl;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      probeAndLoadAudio(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      probeAndLoadAudio(file);
    }
  };

  const handleAutoSync = () => {
    setAudioError(null);
    if (!audioAsset || audioAsset.durationSec <= 0) {
      setAudioError('অটো-সিঙ্ক করার আগে অনুগ্রহ করে একটি ভয়েসওভার অডিও ফাইল আপলোড করুন।');
      return;
    }
    const synced = autoSyncSceneDurations(project.scenes, audioAsset.durationSec);
    onUpdateScenes(synced);
    setSyncMessage(
      `সকল বিট (${project.scenes.length}টি) ন্যারেশনের দৈর্ঘ্য অনুযায়ী ${formatTimeDetailed(
        audioAsset.durationSec
      )} সময়ের সাথে অটো-সিঙ্ক হয়েছে!`
    );
  };

  const handleEqualSplit = () => {
    setAudioError(null);
    const targetTotal = audioAsset?.durationSec || getTotalDuration(project.scenes);
    const updated = splitDurationsEqually(project.scenes, targetTotal);
    onUpdateScenes(updated);
    setSyncMessage(
      `মোট ${formatTimeDetailed(targetTotal)} সময় সকল বিটে সমান ভাগে ভাগ করা হয়েছে।`
    );
  };

  const handleResetDurations = () => {
    setAudioError(null);
    const resetScenes = project.scenes.map((s) => ({
      ...s,
      durationSec: 2.2,
    }));
    onUpdateScenes(resetScenes);
    setSyncMessage('প্রতিটি মাইক্রো-বিটের সময়সীমা ডিফল্ট ২.২ সেকেন্ডে রিসেট করা হয়েছে।');
  };

  const handleSceneDurationChange = (index: number, rawVal: number) => {
    const safeVal = Number.isFinite(rawVal)
      ? Math.min(60, Math.max(0.5, Number(rawVal.toFixed(2))))
      : 2.2;
    const next = project.scenes.map((s, idx) =>
      idx === index ? { ...s, durationSec: safeVal } : s
    );
    onUpdateScenes(next);
  };

  const totalSceneDuration = getTotalDuration(project.scenes);
  const diffSec = audioAsset
    ? Number((totalSceneDuration - audioAsset.durationSec).toFixed(2))
    : 0;
  const useSyncPagination = project.scenes.length > 35;
  const syncPageStart = useSyncPagination ? syncPage * SYNC_SCENES_PER_PAGE : 0;
  const syncPageEnd = useSyncPagination
    ? Math.min(project.scenes.length, syncPageStart + SYNC_SCENES_PER_PAGE)
    : project.scenes.length;
  const visibleSyncScenes = project.scenes.slice(syncPageStart, syncPageEnd);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <section className="xl:col-span-5 space-y-5">
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
              ৩. ভয়েসওভার ও স্মার্ট সিঙ্ক
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              আপনার রেকর্ড করা ভয়েস বা TTS অডিও আপলোড করে প্রতিটি মাইক্রো-বিটের সময় অটো-সিঙ্ক করুন।
            </p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-sky-500 bg-sky-500/10'
                : 'border-slate-300 dark:border-slate-700 hover:border-sky-500/70 bg-slate-50 dark:bg-[#0B0F17]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".mp3,.wav,.m4a,.ogg,.webm,audio/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <UploadCloud className="w-9 h-9 mx-auto text-sky-500 mb-3" />
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isProbingAudio
                ? 'অডিও ফাইল যাচাই করা হচ্ছে...'
                : 'অডিও ফাইল এখানে ড্রপ করুন অথবা ক্লিক করে বাছাই করুন'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              সমর্থিত ফরম্যাট: .mp3 · .wav · .m4a · .ogg · .webm
            </div>
          </div>

          {audioError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs sm:text-sm text-rose-800 dark:text-rose-200 flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{audioError}</span>
            </div>
          )}

          {syncMessage && (
            <div
              role="status"
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>{syncMessage}</span>
            </div>
          )}

          {audioAsset ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-4 space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <FileAudio className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {audioAsset.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5 tabular-nums">
                      <span>{formatFileSize(audioAsset.sizeBytes)}</span>
                      <span aria-hidden="true">·</span>
                      <span>দৈর্ঘ্য: {formatTimeDetailed(audioAsset.durationSec)}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSetAudioAsset(null);
                    setSyncMessage(null);
                  }}
                  title="অডিও সরান"
                  aria-label="অডিও সরান"
                  className="p-2 rounded-lg text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <audio
                controls
                src={audioAsset.url}
                onError={() =>
                  setAudioError('অডিও প্লেব্যাক শুরু করতে সমস্যা হয়েছে। ফাইলটি পুনরায় আপলোড করুন।')
                }
                className="w-full h-10"
              />
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Volume2 className="w-4 h-4 text-slate-500" />
                <span>অডিও ছাড়া প্রিভিউ মোড (Fallback Timeline)</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                অডিও ফাইল না দিলেও লাইভ স্টেজে ভার্চুয়াল টাইমলাইন টাইমার দিয়ে সব অ্যানিমেশন দেখতে পারবেন।
              </p>
              {speechSupported && (
                <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={speechFallbackEnabled}
                    onChange={(e) => onToggleSpeechFallback(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-sky-600 focus:ring-sky-500"
                  />
                  <span className="text-xs text-slate-700 dark:text-slate-300">
                    ব্রাউজার SpeechSynthesis দিয়ে ন্যারেশন প্রিভিউ (যদি ডিভাইসে সাপোর্ট থাকে)
                  </span>
                </label>
              )}
            </div>
          )}

          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={handleAutoSync}
              disabled={!audioAsset}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Wand2 className="w-4 h-4" />
              <span>অটো-সিঙ্ক (Audio-এর সাথে বিট মিলান)</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleEqualSplit}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>সমান ভাগে ভাগ করুন</span>
              </button>

              <button
                type="button"
                onClick={handleResetDurations}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>রিসেট ২.২s</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="xl:col-span-7 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              বিট অনুযায়ী সূক্ষ্ম সময় সমন্বয়
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              স্লাইডার বা ইনপুট দিয়ে প্রতিটি বিটের দৈর্ঘ্য পরিবর্তন করুন
            </p>
          </div>

          <div className="text-right tabular-nums">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              মোট বিট সময়: {formatTimeDetailed(totalSceneDuration)}
            </div>
            {audioAsset && (
              <div
                className={`text-xs mt-0.5 ${
                  Math.abs(diffSec) <= 0.15
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {Math.abs(diffSec) <= 0.15
                  ? 'অডিওর সাথে সিঙ্ক মিলেছে'
                  : diffSec > 0
                  ? `অডিওর চেয়ে +${diffSec.toFixed(2)}s বেশি`
                  : `অডিওর চেয়ে ${diffSec.toFixed(2)}s কম`}
              </div>
            )}
          </div>
        </div>

        {useSyncPagination && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              বিট <strong className="text-slate-900 dark:text-slate-100">{syncPageStart + 1}–{syncPageEnd}</strong> / {project.scenes.length}
            </span>
            <div className="flex items-center gap-2">
              <select
                aria-label="সিঙ্ক পেজে যান"
                value={syncPage}
                onChange={(e) => setSyncPage(parseInt(e.target.value, 10) || 0)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121826] px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100"
              >
                {Array.from({ length: totalSyncPages }).map((_, pg) => {
                  const sFrom = pg * SYNC_SCENES_PER_PAGE + 1;
                  const sTo = Math.min(project.scenes.length, (pg + 1) * SYNC_SCENES_PER_PAGE);
                  return (
                    <option key={pg} value={pg}>
                      বিট #{sFrom}–#{sTo}
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                disabled={syncPage === 0}
                onClick={() => setSyncPage((p) => Math.max(0, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                aria-label="আগের পেজ"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={syncPage >= totalSyncPages - 1}
                onClick={() => setSyncPage((p) => Math.min(totalSyncPages - 1, p + 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                aria-label="পরের পেজ"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {visibleSyncScenes.map((scene, localIdx) => {
            const idx = syncPageStart + localIdx;
            const sharePct =
              totalSceneDuration > 0
                ? Math.round((scene.durationSec / totalSceneDuration) * 100)
                : 0;
            const wordCount = scene.narration.trim()
              ? scene.narration.trim().split(/\s+/).length
              : 0;
            const sceneSfx = getSceneSfxCue(scene);

            return (
              <div
                key={`${scene.id}-${idx}`}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="font-mono-code font-semibold text-sky-600 dark:text-sky-400">
                        বিট #{idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{scene.topBadge || scene.environment}</span>
                      <span aria-hidden="true">·</span>
                      <span>{wordCount} শব্দ</span>
                      <span aria-hidden="true">·</span>
                      <span>{sharePct}%</span>
                    </div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate mt-1">
                      {scene.narration}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      SFX: +{sceneSfx.timeOffsetSec}s ({sceneSfx.label})
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min={0.5}
                      max={60}
                      step={0.1}
                      aria-label={`বিট ${idx + 1} সময় সেকেন্ড`}
                      value={scene.durationSec}
                      onChange={(e) =>
                        handleSceneDurationChange(idx, parseFloat(e.target.value))
                      }
                      className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#121826] px-2.5 py-1.5 text-xs font-mono-code tabular-nums text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    />
                    <span className="text-xs text-slate-500 dark:text-slate-400">সে.</span>
                  </div>
                </div>

                <input
                  type="range"
                  min={0.5}
                  max={15}
                  step={0.1}
                  aria-label={`বিট ${idx + 1} ডিউরেশন স্লাইডার`}
                  value={Math.min(15, scene.durationSec)}
                  onChange={(e) =>
                    handleSceneDurationChange(idx, parseFloat(e.target.value))
                  }
                  className="w-full accent-sky-600 cursor-pointer"
                />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
