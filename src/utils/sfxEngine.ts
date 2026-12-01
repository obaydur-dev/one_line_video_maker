import { SceneDnaItem, SceneSfxConfig, SoundEffectTone } from '../types/sceneDna';

const VALID_TONES: SoundEffectTone[] = [
  'pop',
  'whoosh',
  'alert',
  'clap',
  'dramatic',
  'sigh',
  'ambient',
  'chime',
  'tick',
];

export interface NormalizedSfxCue {
  timeOffsetSec: number;
  cue: string;
  label: string;
  tone: SoundEffectTone;
}

export function normalizeTone(raw: unknown, sfxName = ''): SoundEffectTone {
  if (typeof raw === 'string' && VALID_TONES.includes(raw as SoundEffectTone)) {
    return raw as SoundEffectTone;
  }
  const low = sfxName.toLowerCase();
  if (low.includes('tick') || low.includes('clock') || low.includes('pencil')) return 'tick';
  if (low.includes('clap') || low.includes('applause')) return 'clap';
  if (
    low.includes('scratch') ||
    low.includes('stop') ||
    low.includes('alert') ||
    low.includes('buzz') ||
    low.includes('notification')
  )
    return 'alert';
  if (low.includes('tension') || low.includes('sting') || low.includes('dramatic') || low.includes('angry'))
    return 'dramatic';
  if (low.includes('sad') || low.includes('sigh') || low.includes('cry')) return 'sigh';
  if (
    low.includes('bird') ||
    low.includes('village') ||
    low.includes('river') ||
    low.includes('ambien') ||
    low.includes('stall')
  )
    return 'ambient';
  if (
    low.includes('ding') ||
    low.includes('chime') ||
    low.includes('bell') ||
    low.includes('stamp')
  )
    return 'chime';
  if (low.includes('whoosh') || low.includes('flip') || low.includes('unfold')) return 'whoosh';
  return 'pop';
}

export function getSceneSfxCue(scene: SceneDnaItem): NormalizedSfxCue {
  const rawSfx: Partial<SceneSfxConfig> = scene.sfx || {};
  const cue = (rawSfx.cue || '').trim();
  const label = (rawSfx.label || '').trim();

  if (cue || label) {
    return {
      timeOffsetSec:
        typeof rawSfx.timeOffsetSec === 'number' && Number.isFinite(rawSfx.timeOffsetSec)
          ? Math.max(0, Math.min(scene.durationSec, Number(rawSfx.timeOffsetSec.toFixed(2))))
          : 0.2,
      cue: cue || 'soft_pop',
      label: label || cue || 'SFX',
      tone: normalizeTone(rawSfx.tone, `${cue} ${label}`),
    };
  }

  // Fallback inference from scene pose, expression, and props
  const propTypes = (scene.heroProps || []).map((p) => p.type).join(' ');
  const text = `${scene.narration} ${propTypes} ${scene.character?.pose || ''} ${
    scene.character?.expression || ''
  }`.toLowerCase();

  if (scene.character?.pose === 'clapping' || text.includes('হাততালি')) {
    return {
      timeOffsetSec: 0.2,
      cue: 'applause_chime',
      label: 'হাততালি ও সাফল্য',
      tone: 'clap',
    };
  }
  if (propTypes.includes('wall_clock') || propTypes.includes('notebook_tally')) {
    return {
      timeOffsetSec: 0.15,
      cue: 'clock_tick_write',
      label: 'ঘড়ির টিক / পেন্সিল',
      tone: 'tick',
    };
  }
  if (propTypes.includes('smartphone_notifications')) {
    return {
      timeOffsetSec: 0.2,
      cue: 'phone_notification_pop',
      label: 'ফোন নোটিফিকেশন পপ',
      tone: 'alert',
    };
  }
  if (scene.character?.expression === 'angry') {
    return {
      timeOffsetSec: 0.2,
      cue: 'dramatic_tension_pop',
      label: 'টেনশন স্টিং',
      tone: 'dramatic',
    };
  }
  if (scene.character?.expression === 'sad' || scene.character?.expression === 'worried') {
    return {
      timeOffsetSec: 0.25,
      cue: 'soft_sad_sigh',
      label: 'নরম দীর্ঘশ্বাস',
      tone: 'sigh',
    };
  }
  if (scene.environment === 'village_field_river' || scene.environment === 'rural_road_shops') {
    return {
      timeOffsetSec: 0.2,
      cue: 'village_ambience',
      label: 'গ্রামীণ পরিবেশ ও পাখি',
      tone: 'ambient',
    };
  }
  if (propTypes.includes('land_deed')) {
    return {
      timeOffsetSec: 0.35,
      cue: 'official_stamp_thud',
      label: 'দলিল স্ট্যাম্প সিল',
      tone: 'chime',
    };
  }
  return {
    timeOffsetSec: 0.18,
    cue: 'beat_pop',
    label: 'হালকা বিট পপ',
    tone: 'pop',
  };
}

let sharedSfxAudioCtx: AudioContext | null = null;
let sharedSfxCompressor: DynamicsCompressorNode | null = null;

function ensureSfxContextAndLimiter(): {
  ctx: AudioContext;
  outputNode: AudioNode;
} | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedSfxAudioCtx || sharedSfxAudioCtx.state === 'closed') {
      sharedSfxAudioCtx = new AudioCtx();
      sharedSfxCompressor = null;
    }
    if (!sharedSfxCompressor) {
      const comp = sharedSfxAudioCtx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, sharedSfxAudioCtx.currentTime);
      comp.knee.setValueAtTime(18, sharedSfxAudioCtx.currentTime);
      comp.ratio.setValueAtTime(6, sharedSfxAudioCtx.currentTime);
      comp.attack.setValueAtTime(0.005, sharedSfxAudioCtx.currentTime);
      comp.release.setValueAtTime(0.15, sharedSfxAudioCtx.currentTime);
      comp.connect(sharedSfxAudioCtx.destination);
      sharedSfxCompressor = comp;
    }
    return { ctx: sharedSfxAudioCtx, outputNode: sharedSfxCompressor };
  } catch {
    return null;
  }
}

/**
 * Call synchronously inside user interactions (Play, Test SFX, Next/Prev Scene)
 * so browser autoplay policies keep Web Audio unlocked.
 */
export function unlockSfxAudio(): void {
  try {
    const bundle = ensureSfxContextAndLimiter();
    if (!bundle) return;
    if (bundle.ctx.state === 'suspended') {
      void bundle.ctx.resume().catch(() => {
        // Ignore resume failure
      });
    }
  } catch {
    // Ignore unlock error
  }
}

export function disposeSfxAudioContext(): void {
  if (sharedSfxCompressor) {
    try {
      sharedSfxCompressor.disconnect();
    } catch {
      // Ignore disconnect error
    }
    sharedSfxCompressor = null;
  }
  if (sharedSfxAudioCtx) {
    try {
      void sharedSfxAudioCtx.close();
    } catch {
      // Ignore close error
    }
    sharedSfxAudioCtx = null;
  }
}

function createWhiteNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function scheduleSynthesizedNodes(
  ctx: AudioContext,
  outputNode: AudioNode,
  cueInput: Pick<NormalizedSfxCue, 'cue' | 'label' | 'tone'>,
  volume: number
): void {
  const now = ctx.currentTime + 0.005;
  const tone = normalizeTone(cueInput.tone, `${cueInput.cue} ${cueInput.label}`);
  const safeVol = Math.max(0.03, Math.min(0.65, volume));

  const gainMaster = ctx.createGain();
  gainMaster.gain.setValueAtTime(safeVol, now);
  gainMaster.connect(outputNode);

  if (tone === 'tick') {
    [0, 0.22].forEach((offset) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1120, now + offset);
      osc.frequency.exponentialRampToValueAtTime(420, now + offset + 0.032);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.38, now + offset + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.045);
      osc.connect(g);
      g.connect(gainMaster);
      osc.start(now + offset);
      osc.stop(now + offset + 0.05);
    });
    return;
  }

  if (tone === 'clap') {
    [0, 0.085, 0.175, 0.265].forEach((offset, idx) => {
      const noise = ctx.createBufferSource();
      noise.buffer = createWhiteNoiseBuffer(ctx, 0.09);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1350 + idx * 160, now + offset);
      filter.Q.setValueAtTime(1.3, now + offset);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.68, now + offset + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.085);

      noise.connect(filter);
      filter.connect(g);
      g.connect(gainMaster);
      noise.start(now + offset);
    });
    return;
  }

  if (tone === 'alert') {
    [
      { t: 0, f: 880, dur: 0.09 },
      { t: 0.085, f: 1174.66, dur: 0.14 },
    ].forEach((note) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.f, now + note.t);
      g.gain.setValueAtTime(0.001, now + note.t);
      g.gain.linearRampToValueAtTime(0.36, now + note.t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + note.t + note.dur);
      osc.connect(g);
      g.connect(gainMaster);
      osc.start(now + note.t);
      osc.stop(now + note.t + note.dur + 0.01);
    });
    return;
  }

  if (tone === 'dramatic') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.34);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.62, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(g);
    g.connect(gainMaster);
    osc.start(now);
    osc.stop(now + 0.38);
    return;
  }

  if (tone === 'sigh') {
    [440, 349.23].forEach((freq, idx) => {
      const start = now + idx * 0.14;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, start + 0.22);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.28, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
      osc.connect(g);
      g.connect(gainMaster);
      osc.start(start);
      osc.stop(start + 0.26);
    });
    return;
  }

  if (tone === 'ambient') {
    [0, 0.16].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const base = idx === 0 ? 1520 : 1820;
      osc.frequency.setValueAtTime(base, now + offset);
      osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + offset + 0.05);
      osc.frequency.exponentialRampToValueAtTime(base * 0.96, now + offset + 0.11);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.22, now + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
      osc.connect(g);
      g.connect(gainMaster);
      osc.start(now + offset);
      osc.stop(now + offset + 0.13);
    });
    return;
  }

  if (tone === 'chime') {
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.32, start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
      osc.connect(g);
      g.connect(gainMaster);
      osc.start(start);
      osc.stop(start + 0.32);
    });
    return;
  }

  if (tone === 'whoosh') {
    const noise = ctx.createBufferSource();
    noise.buffer = createWhiteNoiseBuffer(ctx, 0.24);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(1350, now + 0.11);
    filter.frequency.exponentialRampToValueAtTime(360, now + 0.22);
    filter.Q.setValueAtTime(1.4, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.42, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    noise.connect(filter);
    filter.connect(g);
    g.connect(gainMaster);
    noise.start(now);
    return;
  }

  // Pleasant warm 'pop' (badge appear / subtle beat pop)
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(380, now);
  osc.frequency.exponentialRampToValueAtTime(760, now + 0.075);
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.36, now + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.105);
  osc.connect(g);
  g.connect(gainMaster);
  osc.start(now);
  osc.stop(now + 0.115);
}

export function playSynthesizedSfxCue(
  cueInput: Pick<NormalizedSfxCue, 'cue' | 'label' | 'tone'>,
  volume = 0.3
): void {
  try {
    const bundle = ensureSfxContextAndLimiter();
    if (!bundle) return;

    const { ctx, outputNode } = bundle;
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          scheduleSynthesizedNodes(ctx, outputNode, cueInput, volume);
        })
        .catch(() => {
          // Ignore resume failure
        });
      return;
    }

    scheduleSynthesizedNodes(ctx, outputNode, cueInput, volume);
  } catch {
    // Ignore audio synthesis errors silently
  }
}
