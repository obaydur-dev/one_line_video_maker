import { SetupConfig } from '../types/sceneDna';
import { formatTimeMMSS } from './timeSync';

export interface PromptPartPlan {
  partNumber: number;
  totalParts: number;
  startSec: number;
  endSec: number;
  durationSec: number;
  timeRangeLabel: string;
  startSceneId: number;
  minScenes: number;
  maxScenes: number;
  minWords: number;
  maxWords: number;
  narrativeRole: string;
}

export interface ProjectScaleEstimate {
  totalSec: number;
  formattedDuration: string;
  minScenes: number;
  maxScenes: number;
  minWords: number;
  maxWords: number;
  isLongForm: boolean;
  parts: PromptPartPlan[];
}

export function resolveTargetDurationSec(config: SetupConfig): number {
  switch (config.targetDuration) {
    case '30s':
      return 30;
    case '45s':
      return 45;
    case '60s':
      return 60;
    case '90s':
      return 90;
    case '2m':
      return 120;
    case '5m':
      return 300;
    case '10m':
      return 600;
    case '15m':
      return 900;
    case 'Custom': {
      const rawMin = Number(config.customMinutes ?? 3);
      const clampedMin = Number.isFinite(rawMin) ? Math.max(1, Math.min(120, Math.round(rawMin))) : 3;
      return clampedMin * 60;
    }
    case 'Auto':
    default:
      return 50;
  }
}

export function estimateProjectScale(config: SetupConfig): ProjectScaleEstimate {
  const totalSec = resolveTargetDurationSec(config);
  const totalMinutes = totalSec / 60;
  const isLongForm = totalSec > 90;

  // Short-form uses ~2.2s rapid micro-beats; long-form uses ~3.3-3.6s beats so 5-15m stays crisp & LLM-safe
  const avgBeatSec = isLongForm ? 3.5 : 2.2;
  const minBeatSec = isLongForm ? 2.8 : 1.8;
  const maxBeatSec = isLongForm ? 4.2 : 2.7;

  const minScenes = Math.max(8, Math.round(totalSec / maxBeatSec));
  const maxScenes = Math.max(minScenes + 3, Math.round(totalSec / minBeatSec));

  // Natural Bangla voiceover pace: 110-130 words per minute
  const minWords = Math.max(30, Math.round(totalMinutes * 110));
  const maxWords = Math.max(minWords + 10, Math.round(totalMinutes * 130));

  const parts: PromptPartPlan[] = [];

  if (!isLongForm) {
    parts.push({
      partNumber: 1,
      totalParts: 1,
      startSec: 0,
      endSec: totalSec,
      durationSec: totalSec,
      timeRangeLabel: `${formatTimeMMSS(0)}–${formatTimeMMSS(totalSec)}`,
      startSceneId: 1,
      minScenes,
      maxScenes,
      minWords,
      maxWords,
      narrativeRole: 'Full Story Arc (Hook → Conflict/Explanation → Payoff)',
    });
  } else {
    const chunkSec =
      totalSec <= 120 ? 60 : totalSec <= 1440 ? 120 : totalSec <= 3600 ? 180 : 300;
    const windows: { start: number; end: number }[] = [];
    let cursor = 0;
    while (cursor < totalSec) {
      const next = Math.min(totalSec, cursor + chunkSec);
      const remaining = totalSec - next;
      const finalEnd = remaining > 0 && remaining < 30 ? totalSec : next;
      windows.push({ start: cursor, end: finalEnd });
      cursor = finalEnd;
    }

    let runningSceneId = 1;
    windows.forEach((win, idx) => {
      const dur = win.end - win.start;
      const partMinScenes = Math.max(10, Math.round(dur / maxBeatSec));
      const partMaxScenes = Math.max(partMinScenes + 4, Math.round(dur / minBeatSec));
      const midScenes = Math.round(dur / avgBeatSec);
      const partMinWords = Math.max(40, Math.round((dur / 60) * 110));
      const partMaxWords = Math.max(partMinWords + 15, Math.round((dur / 60) * 130));

      const totalParts = windows.length;
      const partNumber = idx + 1;
      let narrativeRole = 'Middle Chapter: Deep Dive, Examples & Escalation (DO NOT conclude early)';
      if (partNumber === 1) {
        narrativeRole = 'Opening Chapter: Strong Hook, Context Setup & Core Question';
      } else if (partNumber === totalParts) {
        narrativeRole = 'Final Chapter: Climax, Key Takeaway & Natural Closing CTA';
      }

      parts.push({
        partNumber,
        totalParts,
        startSec: win.start,
        endSec: win.end,
        durationSec: dur,
        timeRangeLabel: `${formatTimeMMSS(win.start)}–${formatTimeMMSS(win.end)}`,
        startSceneId: runningSceneId,
        minScenes: partMinScenes,
        maxScenes: partMaxScenes,
        minWords: partMinWords,
        maxWords: partMaxWords,
        narrativeRole,
      });

      runningSceneId += midScenes;
    });
  }

  return {
    totalSec,
    formattedDuration: formatTimeMMSS(totalSec),
    minScenes,
    maxScenes,
    minWords,
    maxWords,
    isLongForm,
    parts,
  };
}

function getSharedContextFields(config: SetupConfig) {
  const topicText =
    config.rawInput.trim() ||
    'মাত্র সাত দিন ফোন কম ধরেছিল তিয়াশা—পড়াশোনায় ফোকাস ও চূড়ান্ত সাফল্যের গল্প';

  const inputModeLabel =
    config.inputMode === 'topic'
      ? 'Topic / Storyline Idea'
      : config.inputMode === 'script'
      ? 'Full Script (Break every spoken beat cleanly without skipping details)'
      : 'Raw Voice Idea / Conversational Braindump';

  const languageDirective =
    config.languageMode === 'bn'
      ? 'Pure, natural conversational standard Bangla for narration, topBadge, and subtitleHighlightWords.'
      : 'Natural conversational Bangla paired with crisp, familiar English terms where helpful.';

  return { topicText, inputModeLabel, languageDirective };
}

const STAGE_RULES_BLOCK = `5-LAYER VECTOR STAGE RULES:
1. **Layer 1 (Environment)**: Pick per beat from \`village_field_river\`, \`rural_road_shops\`, \`office_meeting\`, \`study_room_day\`, \`study_room_night\`, \`city_street\`, \`radial_sunburst\`, \`science_lab\`. Set \`"blurBackground": true\` on close-ups.
2. **Layer 2 (Camera Rig)**: Vary framing every beat! Use \`wide_shot\`, \`medium_shot\`, \`medium_shot_zoom_in\`, \`face_closeup\`, \`prop_closeup\`, \`pan_reveal\`, \`zoom_out_reveal\`.
3. **Layer 3 (Articulated Character)**:
   - \`role\`: \`female_student\` | \`village_boy\` | \`elder_villager\` | \`businessman\` | \`angry_friend\` | \`office_boss\`
   - \`expression\`: \`calm_smile\` | \`smile\` | \`curious\` | \`worried\` | \`sad\` | \`angry\` | \`surprised\` | \`laugh\` | \`thinking\` | \`confident\`
   - \`pose\`: \`idle\` | \`sitting_at_desk_studying\` | \`holding_phone_to_ear\` | \`holding_notebook\` | \`pointing_up\` | \`clapping\` | \`crossed_arms\` | \`hands_on_hips\` | \`whispering\` | \`interrupting_stop\` | \`walking_transfer\`
   - \`isTalking\`: boolean
   - For \`shotType: "two_characters"\`, include optional \`secondaryCharacter\`.
4. **Layer 4 (Hero Props & Close-Up Cards)**: Add 1–2 focused \`heroProps\` per beat with \`type\`, \`label\`/\`items\`, and \`position\` (\`left\` | \`right\` | \`center\` | \`top_center\` | \`top_left\` | \`top_right\`):
   - \`smartphone_notifications\`, \`flip_calendar\`, \`wall_clock\`, \`notebook_tally\`, \`land_deed\`, \`map_plot\`, \`milestone_badge\`, \`magnifying_glass\`, \`trust_meter\` (বিশ্বাস/সুনাম মিটার), \`shop_storefront\` (দোকান/ব্যবসা), \`handshake_deal\`, \`balance_scale\`, \`shield_guarantee\`, \`equipment_panels\` (ONLY for solar/tech/machinery), \`status_badge\`, \`speech_bubble\`, \`sfx_visual_cue\`.
5. **Layer 5 (Subtitles & SFX)**:
   - \`subtitleHighlightWords\`: 1–2 exact key words/phrases from \`narration\` to highlight in warm amber/coral.
   - \`topBadge\`: short 1–3 word time/context/chapter label.
   - \`sfx\`: \`{ "cue": "...", "label": "..." }\``;

export function buildMasterOutlinePrompt(config: SetupConfig): string {
  const scale = estimateProjectScale(config);
  const { topicText, inputModeLabel, languageDirective } = getSharedContextFields(config);

  const partSummaryLines = scale.parts
    .map(
      (p) =>
        `- Part ${p.partNumber} of ${p.totalParts} (${p.timeRangeLabel} · ~${p.durationSec}s · ~${p.minWords}–${p.maxWords} Bangla words): ${p.narrativeRole}`
    )
    .join('\n');

  return `You are a **Long-Form 2D Vector Explainer Series Director**. Before generating individual scene JSON parts, build a **consistent Master Chapter Outline** for a ${scale.formattedDuration} (${scale.totalSec}s) explainer video (~${scale.minWords}–${scale.maxWords} total Bangla words at 110–130 WPM).

INPUT MODE: ${inputModeLabel}
USER TOPIC / SCRIPT:
"""
${topicText}
"""

VIDEO SPECIFICATIONS:
- Total Runtime: ${scale.formattedDuration} (${scale.totalSec} seconds)
- Aspect Ratio: ${config.aspectRatio}
- Visual Style: ${config.visualStyle}
- Language Style: ${languageDirective}

REQUIRED MULTI-PART STRUCTURE (DO NOT SKIP OR RUSH ANY PART):
${partSummaryLines}

OUTPUT NEEDED NOW:
1. Lock the recurring character roles (from \`female_student\`, \`village_boy\`, \`elder_villager\`, \`businessman\`, \`angry_friend\`, \`office_boss\`) and primary environments so continuity stays 100% consistent across Parts 1 to ${scale.parts.length}.
2. Provide a concise chapter-by-chapter outline covering every time window above (with key story beats and transitions from each part to the next).
3. Wait for my next prompt to generate each part in detail without hitting token limits.`;
}

export function buildPartPromptA(config: SetupConfig, partIndex = 0): string {
  const scale = estimateProjectScale(config);
  const part = scale.parts[Math.max(0, Math.min(scale.parts.length - 1, partIndex))];
  const { topicText, inputModeLabel, languageDirective } = getSharedContextFields(config);

  const isMulti = scale.parts.length > 1;
  const beatRangeText = isMulti ? '2.5 to 4.2 seconds' : '1.5 to 3.0 seconds';

  const voiceDirective = config.useCustomVoiceOrTts
    ? `VOICE/TTS PACING: Write each beat \`narration\` as ONE natural Bangla spoken sentence/phrase (~8–15 words for long-form, 5–11 words for short-form) paced at ~110–130 Bangla words/minute (~${part.minWords}–${part.maxWords} words total for this ${isMulti ? 'part' : 'video'}).`
    : `Write crisp, natural Bangla narration lines paced cleanly at ~110–130 words/minute (~${part.minWords}–${part.maxWords} words total).`;

  const segmentInstruction = isMulti
    ? `MULTI-PART SEGMENTATION (CRITICAL — NO TRUNCATION):
- You are generating **ONLY Part ${part.partNumber} of ${part.totalParts}** covering the time window **${part.timeRangeLabel}** (${part.durationSec} seconds).
- Narrative Goal for this Part: ${part.narrativeRole}.
- Target **${part.minScenes} to ${part.maxScenes} distinct visual micro-beats** (${beatRangeText} each) whose durations sum closely to **~${part.durationSec} seconds**.
- ${
        part.partNumber === 1
          ? 'Open with a captivating hook and establish the premise clearly.'
          : `Continue seamlessly from the exact end of Part ${part.partNumber - 1} with zero repetition.`
      }
- ${
        part.partNumber < part.totalParts
          ? `Leave an engaging forward bridge into Part ${part.partNumber + 1}—do NOT wrap up the whole story here.`
          : 'Deliver a satisfying resolution and memorable closing takeaway.'
      }`
    : `DURATION & MICRO-BEAT PACING:
- Target **${scale.formattedDuration}** (~${scale.totalSec} seconds) split into **${part.minScenes} to ${part.maxScenes} rapid micro-beats** (${beatRangeText} each — never long static slides).`;

  return `You are a **2D Vector Explainer & Micro-Beat Storyboard Director**. Break this ${
    isMulti ? `segment (**Part ${part.partNumber} of ${part.totalParts} · ${part.timeRangeLabel}**)` : 'topic'
  } into rich, beat-driven 2D vector scenes where EVERY beat changes camera framing, character pose/expression, focused prop, or highlighted subtitle words so the story stays crystal-clear even on mute!

INPUT MODE: ${inputModeLabel}
USER INPUT:
"""
${topicText}
"""

PRODUCTION PARAMETERS:
- ${segmentInstruction}
- Aspect Ratio: ${config.aspectRatio}
- Visual Style: ${config.visualStyle}
- Language Style: ${languageDirective}
- ${voiceDirective}

${STAGE_RULES_BLOCK}

Present the beat-by-beat storyboard for ${
    isMulti ? `**Part ${part.partNumber} of ${part.totalParts} (${part.timeRangeLabel})**` : 'the full video'
  } clearly so I can convert it into strict JSON next.`;
}

export function buildPartPromptB(config: SetupConfig, partIndex = 0): string {
  const scale = estimateProjectScale(config);
  const part = scale.parts[Math.max(0, Math.min(scale.parts.length - 1, partIndex))];
  const isMulti = scale.parts.length > 1;
  const durationRule = isMulti
    ? `Each beat \`durationSec\` MUST be between 2.2 and 4.8 seconds, with ~${part.minScenes}–${part.maxScenes} beats summing to ~${part.durationSec} seconds for **Part ${part.partNumber} of ${part.totalParts} (${part.timeRangeLabel})**.`
    : `Each beat \`durationSec\` MUST be between 1.5 and 3.0 seconds (summing cleanly to ~${part.durationSec} seconds).`;

  return `Convert ONLY ${
    isMulti
      ? `**Part ${part.partNumber} of ${part.totalParts} (${part.timeRangeLabel})**`
      : 'the approved Micro-Beat Storyboard above'
  } into **STRICT, VALID JSON ONLY**.

CRITICAL OUTPUT RULES (NO CUT-OFFS):
- Return ONLY raw valid JSON.
- Do NOT wrap output in markdown backticks (\`\`\`json or \`\`\`).
- Do NOT include any introductory text, trailing notes, or \`// ...\` omission comments—output EVERY single scene object completely!
- Start scene \`id\` numbering at \`${part.startSceneId}\` and increment by 1.
- Keep \`aspectRatio\` as "${config.aspectRatio}", \`visualStyle\` as "${config.visualStyle}", and \`languageMode\` as "${config.languageMode}".
- ${durationRule}
- Every scene object MUST match this exact schema:

{
  "title": "${isMulti ? `প্রজেক্ট শিরোনাম (Part ${part.partNumber}/${part.totalParts})` : 'সংক্ষিপ্ত প্রজেক্ট শিরোনাম'}",
  "aspectRatio": "${config.aspectRatio}",
  "visualStyle": "${config.visualStyle}",
  "languageMode": "${config.languageMode}",
  "scenes": [
    {
      "id": ${part.startSceneId},
      "durationSec": ${isMulti ? '3.4' : '2.2'},
      "narration": "মাত্র সাত দিন ফোন কম ধরেছিল তিয়াশা।",
      "subtitleHighlightWords": ["সাত দিন", "তিয়াশা"],
      "topBadge": "সাত দিন পর",
      "environment": "study_room_day",
      "cameraAction": "medium_shot_zoom_in",
      "shotType": "character_with_props",
      "character": {
        "role": "female_student",
        "expression": "calm_smile",
        "pose": "sitting_at_desk_studying",
        "isTalking": false
      },
      "heroProps": [
        { "type": "flip_calendar", "label": "দিন ৭", "position": "top_center" },
        { "type": "smartphone_notifications", "items": ["রিয়া: একটু কথা ছিল..."], "position": "right" }
      ],
      "sfx": { "cue": "calendar_flip_and_pop", "label": "পেজ ফ্লিপ + পপ" }
    }
  ]
}`;
}

export function buildPromptA(config: SetupConfig): string {
  return buildPartPromptA(config, 0);
}

export function buildPromptB(config: SetupConfig): string {
  return buildPartPromptB(config, 0);
}
