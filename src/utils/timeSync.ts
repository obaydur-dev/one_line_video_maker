import { SceneDnaItem } from '../types/sceneDna';

export function formatTimeMMSS(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? totalSeconds : 0;
  const whole = Math.floor(safe);
  const hours = Math.floor(whole / 3600);
  const mins = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatTimeDetailed(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? totalSeconds : 0;
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = (safe % 60).toFixed(1).padStart(4, '0');
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${secs}`;
  }
  return `${String(mins).padStart(2, '0')}:${secs}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getTotalDuration(scenes: SceneDnaItem[]): number {
  return Number(
    scenes
      .reduce((acc, s) => acc + (Number.isFinite(s.durationSec) ? Math.max(0.5, s.durationSec) : 5), 0)
      .toFixed(2)
  );
}

export interface ActiveSceneSnapshot {
  scene: SceneDnaItem;
  index: number;
  startTimeSec: number;
  endTimeSec: number;
  elapsedInSceneSec: number;
  progress: number;
}

export function findSceneAtTime(
  scenes: SceneDnaItem[],
  currentTimeSec: number
): ActiveSceneSnapshot | null {
  if (!scenes || scenes.length === 0) return null;

  const safeTime = Math.max(0, Number.isFinite(currentTimeSec) ? currentTimeSec : 0);
  let cursor = 0;

  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    const dur = Math.max(0.5, Number.isFinite(s.durationSec) ? s.durationSec : 5);
    const start = cursor;
    const end = cursor + dur;

    if (safeTime < end || i === scenes.length - 1) {
      const elapsed = Math.min(dur, Math.max(0, safeTime - start));
      return {
        scene: s,
        index: i,
        startTimeSec: start,
        endTimeSec: end,
        elapsedInSceneSec: elapsed,
        progress: dur > 0 ? Math.min(1, Math.max(0, elapsed / dur)) : 1,
      };
    }

    cursor = end;
  }

  return null;
}

export function getSceneStartTimes(scenes: SceneDnaItem[]): number[] {
  const starts: number[] = [];
  let cursor = 0;
  for (const s of scenes) {
    starts.push(Number(cursor.toFixed(2)));
    cursor += Math.max(0.5, Number.isFinite(s.durationSec) ? s.durationSec : 5);
  }
  return starts;
}

export interface SceneChapterMarker {
  chapterNumber: number;
  label: string;
  startSceneIndex: number;
  endSceneIndex: number;
  startTimeSec: number;
  endTimeSec: number;
}

/**
 * Groups large timelines into clean chapters (~60-120s blocks or ~15-30 beats each)
 * for instant jump-to-chapter navigation in long-form projects.
 */
export function buildSceneChapters(
  scenes: SceneDnaItem[],
  sceneStarts: number[]
): SceneChapterMarker[] {
  if (!scenes || scenes.length === 0) return [];
  const totalSec = getTotalDuration(scenes);
  const blockSec = totalSec >= 600 ? 120 : totalSec >= 180 ? 90 : 45;
  const chapters: SceneChapterMarker[] = [];

  let blockStartIdx = 0;
  let blockStartTime = sceneStarts[0] ?? 0;

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const dur = Math.max(0.5, Number.isFinite(sc.durationSec) ? sc.durationSec : 2.2);
    const nextEndTime = (sceneStarts[i] ?? 0) + dur;
    const elapsedInBlock = nextEndTime - blockStartTime;
    const beatCountInBlock = i - blockStartIdx + 1;
    const isLast = i === scenes.length - 1;

    if (isLast || (elapsedInBlock >= blockSec && beatCountInBlock >= 4) || beatCountInBlock >= 35) {
      const headScene = scenes[blockStartIdx];
      const rawHint = (headScene.topBadge || headScene.narration || '').trim();
      const shortHint = rawHint.length > 24 ? `${rawHint.slice(0, 22).trim()}...` : rawHint;
      chapters.push({
        chapterNumber: chapters.length + 1,
        label: shortHint || `অংশ ${chapters.length + 1}`,
        startSceneIndex: blockStartIdx,
        endSceneIndex: i,
        startTimeSec: blockStartTime,
        endTimeSec: Number(nextEndTime.toFixed(2)),
      });
      blockStartIdx = i + 1;
      blockStartTime = Number(nextEndTime.toFixed(2));
    }
  }

  return chapters;
}

export interface ExportSegmentOption {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
}

export function buildExportSegments(totalDurationSec: number): ExportSegmentOption[] {
  const safeTotal = Math.max(0, Number(totalDurationSec.toFixed(2)));
  const allOption: ExportSegmentOption = {
    id: 'full',
    label: `সম্পূর্ণ ভিডিও (${formatTimeMMSS(0)} – ${formatTimeMMSS(safeTotal)})`,
    startSec: 0,
    endSec: safeTotal,
  };

  if (safeTotal <= 180) {
    return [allOption];
  }

  const segmentLength = safeTotal >= 600 ? 240 : 180; // 4 min chunks for 10m+, 3 min for 3-9m
  const segments: ExportSegmentOption[] = [allOption];
  let cursor = 0;
  let idx = 1;

  while (cursor < safeTotal - 0.5) {
    const nextEnd = Math.min(safeTotal, cursor + segmentLength);
    // Avoid creating a tiny <30s leftover segment by folding it into the previous segment
    const remainingAfter = safeTotal - nextEnd;
    const finalEnd = remainingAfter > 0 && remainingAfter < 30 ? safeTotal : nextEnd;
    segments.push({
      id: `part-${idx}`,
      label: `অংশ ${idx} (${formatTimeMMSS(cursor)} – ${formatTimeMMSS(finalEnd)})`,
      startSec: Number(cursor.toFixed(2)),
      endSec: Number(finalEnd.toFixed(2)),
    });
    cursor = finalEnd;
    idx += 1;
  }

  return segments;
}

function distributeRoundingDrift(rounded: number[], targetTotalSec: number, minVal: number): number[] {
  const out = [...rounded];
  const currentSum = out.reduce((a, b) => a + b, 0);
  let remainingCents = Math.round((targetTotalSec - currentSum) * 100);
  if (out.length === 0 || remainingCents === 0) return out;

  // Spread 0.01s adjustments across longest scenes first so no single scene drops below minVal
  const order = out
    .map((val, idx) => ({ val, idx }))
    .sort((a, b) => b.val - a.val);

  let guard = 0;
  while (remainingCents !== 0 && guard < out.length * 400) {
    let changed = false;
    for (const entry of order) {
      if (remainingCents === 0) break;
      if (remainingCents > 0) {
        out[entry.idx] = Number((out[entry.idx] + 0.01).toFixed(2));
        remainingCents -= 1;
        changed = true;
      } else if (out[entry.idx] - 0.01 >= minVal) {
        out[entry.idx] = Number((out[entry.idx] - 0.01).toFixed(2));
        remainingCents += 1;
        changed = true;
      }
    }
    if (!changed) break;
    guard += 1;
  }

  return out;
}

/**
 * Proportionally distributes targetTotalSec across scenes based on Bangla narration length & word count,
 * enforcing a sensible minimum duration per scene and normalizing the final total cleanly (even for 300+ scenes).
 */
export function autoSyncSceneDurations(
  scenes: SceneDnaItem[],
  targetTotalSec: number
): SceneDnaItem[] {
  if (!scenes || scenes.length === 0) return scenes;
  if (!Number.isFinite(targetTotalSec) || targetTotalSec <= 0) return scenes;

  const minPerScene = Math.min(1.5, Math.max(0.5, (targetTotalSec / scenes.length) * 0.6));
  const reservedTotal = minPerScene * scenes.length;
  const distributable = Math.max(0, targetTotalSec - reservedTotal);

  const weights = scenes.map((s) => {
    const cleanText = (s.narration || '').trim();
    const charWeight = cleanText.length;
    const wordWeight = cleanText ? cleanText.split(/\s+/).length * 4 : 0;
    return Math.max(10, charWeight + wordWeight);
  });

  const weightSum = weights.reduce((a, b) => a + b, 0) || scenes.length;
  const rawDurations = weights.map((w) => minPerScene + (distributable * w) / weightSum);
  const rounded = distributeRoundingDrift(
    rawDurations.map((d) => Math.max(0.5, Number(d.toFixed(2)))),
    targetTotalSec,
    0.5
  );

  return scenes.map((scene, idx) => ({
    ...scene,
    durationSec: rounded[idx],
  }));
}

export function splitDurationsEqually(
  scenes: SceneDnaItem[],
  targetTotalSec: number
): SceneDnaItem[] {
  if (!scenes || scenes.length === 0) return scenes;
  const safeTotal = Math.max(scenes.length * 0.5, targetTotalSec);
  const each = Math.max(0.5, Number((safeTotal / scenes.length).toFixed(2)));
  const rounded = distributeRoundingDrift(
    scenes.map(() => each),
    safeTotal,
    0.5
  );
  return scenes.map((s, idx) => ({ ...s, durationSec: rounded[idx] }));
}

export function copyTextSafely(text: string): Promise<boolean> {
  return (async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  })();
}
