import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Hash,
  MessageSquareHeart,
  RefreshCw,
  Share2,
  Sparkles,
  Tag,
  Tv,
  Youtube,
} from 'lucide-react';
import { SceneDnaProject } from '../types/sceneDna';
import {
  generateSeoPublishingPack,
  SeoPublishingPack,
  SeoToneStyle,
} from '../utils/seoPackGenerator';
import { copyTextSafely } from '../utils/timeSync';

interface SeoPackTabProps {
  project: SceneDnaProject;
}

type CopyFieldKey =
  | 'shortsTitle'
  | 'longTitle'
  | 'fbTitle'
  | 'tags'
  | 'hashtags'
  | 'description'
  | 'category'
  | 'pinnedComment'
  | 'all';

export const SeoPackTab: React.FC<SeoPackTabProps> = ({ project }) => {
  const [customKeyword, setCustomKeyword] = useState('');
  const [toneStyle, setToneStyle] = useState<SeoToneStyle>('storytelling');
  const [pack, setPack] = useState<SeoPublishingPack>(() =>
    generateSeoPublishingPack(project, { toneStyle: 'storytelling' })
  );
  const [copiedKey, setCopiedKey] = useState<CopyFieldKey | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const projectSignature = useMemo(
    () =>
      `${project.title}|${project.aspectRatio}|${project.scenes.length}|${project.scenes
        .map((s) => `${s.id}:${s.narration.slice(0, 18)}`)
        .join(',')}`,
    [project]
  );

  useEffect(() => {
    setPack(generateSeoPublishingPack(project, { customKeyword, toneStyle }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectSignature]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const triggerCopy = async (key: CopyFieldKey, text: string) => {
    const ok = await copyTextSafely(text);
    if (ok) {
      setCopiedKey(key);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey(null);
        copyTimerRef.current = null;
      }, 2200);
    }
  };

  const handleRegenerate = () => {
    setPack(generateSeoPublishingPack(project, { customKeyword, toneStyle }));
  };

  const handleCopyFullPack = () => {
    const fullText = [
      `=== YouTube Shorts Title ===\n${pack.youtubeShortsTitle}`,
      `=== YouTube Long Video Title ===\n${pack.youtubeLongTitle}`,
      `=== Facebook Video Title ===\n${pack.facebookTitle}`,
      `=== YouTube Tags (Comma-Separated) ===\n${pack.tagsCommaSeparated}`,
      `=== Hashtags (Space-Separated, No Commas) ===\n${pack.hashtagsSpaceSeparated}`,
      `=== Description ===\n${pack.description}`,
      `=== Recommended YouTube Category ===\n${pack.youtubeCategory} — ${pack.youtubeCategoryReason}`,
      `=== Pinned Comment ===\n${pack.pinnedComment}`,
    ].join('\n\n');
    void triggerCopy('all', fullText);
  };

  const CopyButton: React.FC<{ fieldKey: CopyFieldKey; text: string; label?: string }> = ({
    fieldKey,
    text,
    label = 'কপি করুন',
  }) => {
    const isCopied = copiedKey === fieldKey;
    return (
      <button
        type="button"
        onClick={() => void triggerCopy(fieldKey, text)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          isCopied
            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F17] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
      >
        {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
        <span>{isCopied ? 'কপি হয়েছে!' : label}</span>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls Card */}
      <section className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Share2 className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-50">
                ৫. YouTube ও Facebook SEO পাবলিশিং প্যাক
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                আপনার বর্তমান গল্প ও JSON সিন থেকে YouTube Shorts, Long Video এবং Facebook-এর জন্য রেডি-টু-পোস্ট টাইটেল, কমা-সেপারেটেড ট্যাগ, হ্যাশট্যাগ, ডেসক্রিপশন ও পিনড কমেন্ট তৈরি করুন।
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyFullPack}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedKey === 'all' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedKey === 'all' ? 'সম্পূর্ণ প্যাক কপি হয়েছে!' : 'সম্পূর্ণ SEO প্যাক কপি করুন'}</span>
          </button>
        </div>

        {/* Customization Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="md:col-span-5 space-y-1.5">
            <label
              htmlFor="seo-custom-keyword"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              কাস্টম ফোকাস কিওয়ার্ড (ঐচ্ছিক)
            </label>
            <input
              id="seo-custom-keyword"
              type="text"
              value={customKeyword}
              onChange={(e) => setCustomKeyword(e.target.value)}
              placeholder="যেমন: বাংলা মোটিভেশনাল গল্প, গ্রামের দোকান..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label
              htmlFor="seo-tone-select"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              টাইটেল ও লেখার ধরন (Tone)
            </label>
            <select
              id="seo-tone-select"
              value={toneStyle}
              onChange={(e) => {
                const nextTone = e.target.value as SeoToneStyle;
                setToneStyle(nextTone);
                setPack(
                  generateSeoPublishingPack(project, {
                    customKeyword,
                    toneStyle: nextTone,
                  })
                );
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="storytelling">আবেগঘন গল্প (Storytelling)</option>
              <option value="educational">শিক্ষামূলক ও স্পষ্ট (Educational)</option>
              <option value="viral_hook">আকর্ষণীয় হুক (Shorts / Reels Hook)</option>
            </select>
          </div>

          <div className="md:col-span-3 flex items-end">
            <button
              type="button"
              onClick={handleRegenerate}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-[#0B0F17] hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-sky-500" />
              <span>আবার জেনারেট করুন</span>
            </button>
          </div>
        </div>
      </section>

      {/* Titles Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Youtube className="w-4 h-4 text-rose-500 shrink-0" />
              <span>YouTube Shorts Title</span>
            </div>
            <CopyButton fieldKey="shortsTitle" text={pack.youtubeShortsTitle} />
          </div>
          <textarea
            rows={2}
            aria-label="YouTube Shorts Title"
            value={pack.youtubeShortsTitle}
            onChange={(e) =>
              setPack((prev) => ({ ...prev, youtubeShortsTitle: e.target.value }))
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] p-3 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            দৈর্ঘ্য: {pack.youtubeShortsTitle.length} অক্ষর (Shorts-এ ৮০-১০০ অক্ষরের মধ্যে রাখাই সেরা)
          </p>
        </div>

        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Tv className="w-4 h-4 text-sky-500 shrink-0" />
              <span>YouTube Long Video Title</span>
            </div>
            <CopyButton fieldKey="longTitle" text={pack.youtubeLongTitle} />
          </div>
          <textarea
            rows={2}
            aria-label="YouTube Long Video Title"
            value={pack.youtubeLongTitle}
            onChange={(e) =>
              setPack((prev) => ({ ...prev, youtubeLongTitle: e.target.value }))
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] p-3 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            সার্চ ও ক্লিক-থ্রু রেটের (CTR) জন্য বাংলা + ইংরেজি কিওয়ার্ডযুক্ত টাইটেল।
          </p>
        </div>

        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Share2 className="w-4 h-4 text-blue-500 shrink-0" />
              <span>Facebook Video Title</span>
            </div>
            <CopyButton fieldKey="fbTitle" text={pack.facebookTitle} />
          </div>
          <textarea
            rows={2}
            aria-label="Facebook Video Title"
            value={pack.facebookTitle}
            onChange={(e) =>
              setPack((prev) => ({ ...prev, facebookTitle: e.target.value }))
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] p-3 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Facebook Watch ও Reels ফিডে দর্শকের মনোযোগ ধরে রাখার মতো শিরোনাম।
          </p>
        </div>
      </div>

      {/* Tags & Hashtags Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Tag className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Tags (কমা ব্যবহার করে একটার পর একটা)</span>
            </div>
            <CopyButton fieldKey="tags" text={pack.tagsCommaSeparated} />
          </div>
          <textarea
            rows={4}
            aria-label="YouTube Tags"
            value={pack.tagsCommaSeparated}
            onChange={(e) =>
              setPack((prev) => ({ ...prev, tagsCommaSeparated: e.target.value }))
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] p-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            YouTube Studio-এর Tags বক্সে সরাসরি পেস্ট করলে প্রতিটি ট্যাগ আলাদাভাবে যুক্ত হয়ে যাবে।
          </p>
        </div>

        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Hash className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Hashtags (কমা ব্যতীত)</span>
            </div>
            <CopyButton fieldKey="hashtags" text={pack.hashtagsSpaceSeparated} />
          </div>
          <textarea
            rows={4}
            aria-label="Hashtags"
            value={pack.hashtagsSpaceSeparated}
            onChange={(e) =>
              setPack((prev) => ({
                ...prev,
                hashtagsSpaceSeparated: e.target.value.replace(/,/g, ' '),
              }))
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] p-3 text-xs sm:text-sm font-medium text-sky-700 dark:text-sky-300 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            কোনো কমা ছাড়া শুধুমাত্র স্পেস দিয়ে আলাদা করা হ্যাশট্যাগ — YouTube ও Facebook ডেসক্রিপশনের জন্য উপযোগী।
          </p>
        </div>
      </div>

      {/* Description + Category & Pinned Comment */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Sparkles className="w-4 h-4 text-sky-500 shrink-0" />
              <span>Description (বাংলা ভিডিও ডেসক্রিপশন)</span>
            </div>
            <CopyButton fieldKey="description" text={pack.description} />
          </div>
          <textarea
            rows={9}
            aria-label="Video Description"
            value={pack.description}
            onChange={(e) =>
              setPack((prev) => ({ ...prev, description: e.target.value }))
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] p-3.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div className="lg:col-span-5 space-y-5">
          {/* YouTube Video Category */}
          <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                YouTube Video Category
              </span>
              <CopyButton fieldKey="category" text={pack.youtubeCategory} label="ক্যাটাগরি কপি" />
            </div>
            <div className="inline-flex items-center px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-700 dark:text-sky-300 text-sm font-bold">
              {pack.youtubeCategory}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {pack.youtubeCategoryReason}
            </p>
          </div>

          {/* Pinned Comment */}
          <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <MessageSquareHeart className="w-4 h-4 text-rose-500 shrink-0" />
                <span>Pinned Comment (দর্শক এনগেজমেন্ট)</span>
              </div>
              <CopyButton fieldKey="pinnedComment" text={pack.pinnedComment} />
            </div>
            <textarea
              rows={3}
              aria-label="Pinned Comment"
              value={pack.pinnedComment}
              onChange={(e) =>
                setPack((prev) => ({ ...prev, pinnedComment: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] p-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              ভিডিও আপলোডের পর প্রথম কমেন্ট হিসেবে পিন করে দিলে কমেন্ট ও রিচ বাড়ে।
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
