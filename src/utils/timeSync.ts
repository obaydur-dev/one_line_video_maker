import { SceneDnaItem } from '../types/sceneDna';

export function formatTimeMMSS(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? totalSeconds : 0;
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatTimeDetailed(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? totalSeconds : 0;
  const mins = Math.floor(safe / 60);
  const secs = (safe % 60).toFixed(1).padStart(4, '0');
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

/**
 * Proportionally distributes targetTotalSec across scenes based on Bangla narration length & word count,
 * enforcing a sensible minimum duration per scene and normalizing the final total cleanly.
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

  // Round to 2 decimals and absorb rounding drift in the longest/last scene
  const rounded = rawDurations.map((d) => Number(d.toFixed(2)));
  const currentSum = rounded.reduce((a, b) => a + b, 0);
  const diff = Number((targetTotalSec - currentSum).toFixed(2));

  if (rounded.length > 0 && Math.abs(diff) > 0) {
    const lastIdx = rounded.length - 1;
    rounded[lastIdx] = Math.max(0.5, Number((rounded[lastIdx] + diff).toFixed(2)));
  }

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
  const each = Number((safeTotal / scenes.length).toFixed(2));
  const list = scenes.map((s) => ({ ...s, durationSec: Math.max(0.5, each) }));
  const sum = list.reduce((acc, s) => acc + s.durationSec, 0);
  const diff = Number((safeTotal - sum).toFixed(2));
  if (list.length > 0 && Math.abs(diff) > 0) {
    list[list.length - 1].durationSec = Math.max(
      0.5,
      Number((list[list.length - 1].durationSec + diff).toFixed(2))
    );
  }
  return list;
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
