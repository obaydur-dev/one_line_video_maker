import {
  AspectRatio,
  CameraAction,
  CharacterExpression,
  CharacterPose,
  CharacterRole,
  HeroPropItem,
  HeroPropPosition,
  HeroPropType,
  LanguageMode,
  SceneCharacterConfig,
  SceneDnaItem,
  SceneDnaProject,
  SceneSfxConfig,
  ShotType,
  SoundEffectTone,
  VectorEnvironment,
  VisualStyle,
} from '../types/sceneDna';

export interface JsonValidationResult {
  valid: boolean;
  project?: SceneDnaProject;
  errors: string[];
}

const VALID_ASPECT_RATIOS: AspectRatio[] = ['9:16', '1:1', '16:9'];
const VALID_VISUAL_STYLES: VisualStyle[] = [
  'Clean Explainer',
  'Bold Editorial',
  'Science & Data',
  'Mystery & Story',
];
const VALID_LANGUAGE_MODES: LanguageMode[] = ['bn', 'bn_en'];

const VALID_ENVIRONMENTS: VectorEnvironment[] = [
  'village_field_river',
  'rural_road_shops',
  'office_meeting',
  'study_room_day',
  'study_room_night',
  'city_street',
  'radial_sunburst',
  'science_lab',
];

const VALID_CAMERA_ACTIONS: CameraAction[] = [
  'wide_shot',
  'medium_shot',
  'medium_shot_zoom_in',
  'face_closeup',
  'prop_closeup',
  'pan_reveal',
  'zoom_out_reveal',
];

const VALID_SHOT_TYPES: ShotType[] = [
  'character_only',
  'character_with_props',
  'prop_closeup',
  'two_characters',
  'map_overview',
];

const VALID_ROLES: CharacterRole[] = [
  'village_boy',
  'elder_villager',
  'businessman',
  'female_student',
  'angry_friend',
  'office_boss',
];

const VALID_EXPRESSIONS: CharacterExpression[] = [
  'calm_smile',
  'smile',
  'curious',
  'worried',
  'sad',
  'angry',
  'surprised',
  'laugh',
  'thinking',
  'confident',
];

const VALID_POSES: CharacterPose[] = [
  'idle',
  'holding_phone_to_ear',
  'pointing_up',
  'clapping',
  'holding_notebook',
  'crossed_arms',
  'hands_on_hips',
  'whispering',
  'sitting_at_desk_studying',
  'interrupting_stop',
  'walking_transfer',
];

const VALID_PROP_TYPES: HeroPropType[] = [
  'smartphone_notifications',
  'flip_calendar',
  'wall_clock',
  'notebook_tally',
  'land_deed',
  'map_plot',
  'milestone_badge',
  'magnifying_glass',
  'equipment_panels',
  'trust_meter',
  'shop_storefront',
  'handshake_deal',
  'balance_scale',
  'shield_guarantee',
  'status_badge',
  'speech_bubble',
  'sfx_visual_cue',
];

const VALID_PROP_POSITIONS: HeroPropPosition[] = [
  'left',
  'right',
  'center',
  'top_center',
  'top_left',
  'top_right',
  'bottom_center',
];

const VALID_SFX_TONES: SoundEffectTone[] = [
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

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function normalizeEnvironment(raw: unknown, narration: string): VectorEnvironment {
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase();
    if (VALID_ENVIRONMENTS.includes(clean as VectorEnvironment)) {
      return clean as VectorEnvironment;
    }
    if (clean.includes('village_road') || clean.includes('rural')) return 'rural_road_shops';
    if (clean.includes('village') || clean.includes('river') || clean.includes('field'))
      return 'village_field_river';
    if (clean.includes('office')) return 'office_meeting';
    if (clean.includes('night')) return 'study_room_night';
    if (clean.includes('study') || clean.includes('desk')) return 'study_room_day';
    if (clean.includes('city') || clean.includes('street')) return 'city_street';
    if (clean.includes('sunburst')) return 'radial_sunburst';
    if (clean.includes('science') || clean.includes('lab')) return 'science_lab';
  }
  const low = narration.toLowerCase();
  if (low.includes('রাত') || low.includes('night')) return 'study_room_night';
  if (low.includes('পড়া') || low.includes('খাতা') || low.includes('বই')) return 'study_room_day';
  if (low.includes('দোকান') || low.includes('রাস্তা')) return 'rural_road_shops';
  if (low.includes('নদী') || low.includes('মাঠ') || low.includes('গ্রাম') || low.includes('জমি'))
    return 'village_field_river';
  if (low.includes('অফিস') || low.includes('মিটিং')) return 'office_meeting';
  if (low.includes('শহর')) return 'city_street';
  return 'radial_sunburst';
}

function normalizeCameraAction(raw: unknown, idx: number): CameraAction {
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase();
    if (VALID_CAMERA_ACTIONS.includes(clean as CameraAction)) {
      return clean as CameraAction;
    }
    if (clean.includes('zoom-in')) return 'medium_shot_zoom_in';
    if (clean.includes('pan')) return 'pan_reveal';
    if (clean.includes('focus')) return 'prop_closeup';
  }
  return VALID_CAMERA_ACTIONS[idx % VALID_CAMERA_ACTIONS.length];
}

function normalizeShotType(raw: unknown, hasSecondary: boolean, propCount: number): ShotType {
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase();
    if (VALID_SHOT_TYPES.includes(clean as ShotType)) {
      return clean as ShotType;
    }
  }
  if (hasSecondary) return 'two_characters';
  if (propCount > 0) return 'character_with_props';
  return 'character_only';
}

function normalizeRole(raw: unknown, fallbackText = ''): CharacterRole {
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase();
    if (VALID_ROLES.includes(clean as CharacterRole)) {
      return clean as CharacterRole;
    }
  }
  const low = fallbackText.toLowerCase();
  if (low.includes('তিয়াশা') || low.includes('তিয়াশা') || low.includes('ছাত্রী') || low.includes('রিয়া'))
    return 'female_student';
  if (low.includes('চাচা') || low.includes('প্রবীণ') || low.includes('দাদা')) return 'elder_villager';
  if (low.includes('বস') || low.includes('ম্যানেজার')) return 'office_boss';
  if (low.includes('ব্যবসায়ী') || low.includes('ব্যবসায়ী') || low.includes('কোম্পানি'))
    return 'businessman';
  if (low.includes('রাগী') || low.includes('বন্ধু')) return 'angry_friend';
  return 'village_boy';
}

function normalizeExpression(raw: unknown, fallbackText = ''): CharacterExpression {
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase();
    if (VALID_EXPRESSIONS.includes(clean as CharacterExpression)) {
      return clean as CharacterExpression;
    }
    if (clean === 'excited' || clean === 'proud') return 'laugh';
    if (clean === 'amazed' || clean === 'shocked') return 'surprised';
    if (clean === 'confused') return 'worried';
  }
  const low = fallbackText.toLowerCase();
  if (low.includes('রাগ') || low.includes('ক্ষোভ')) return 'angry';
  if (low.includes('মন খারাপ') || low.includes('দুঃখ')) return 'sad';
  if (low.includes('চিন্তা') || low.includes('সমস্যা')) return 'worried';
  if (low.includes('অবাক') || low.includes('বিস্মিত')) return 'surprised';
  if (low.includes('হাসি') || low.includes('সাফল্য')) return 'laugh';
  return 'calm_smile';
}

function normalizePose(raw: unknown, fallbackText = ''): CharacterPose {
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase();
    if (VALID_POSES.includes(clean as CharacterPose)) {
      return clean as CharacterPose;
    }
    if (clean === 'waving_explain') return 'pointing_up';
    if (clean === 'scratching_head') return 'hands_on_hips';
    if (clean === 'interrupting') return 'interrupting_stop';
    if (clean === 'working_desk') return 'sitting_at_desk_studying';
  }
  const low = fallbackText.toLowerCase();
  if (low.includes('ফোন')) return 'holding_phone_to_ear';
  if (low.includes('হাততালি')) return 'clapping';
  if (low.includes('খাতা') || low.includes('পড়া')) return 'sitting_at_desk_studying';
  if (low.includes('ফিসফিস')) return 'whispering';
  return 'idle';
}

function normalizeCharacter(
  raw: unknown,
  narration: string,
  legacyMood?: unknown,
  legacyAction?: unknown
): SceneCharacterConfig {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return {
    role: normalizeRole(obj.role, narration),
    expression: normalizeExpression(obj.expression ?? legacyMood, narration),
    pose: normalizePose(obj.pose ?? legacyAction, narration),
    isTalking: typeof obj.isTalking === 'boolean' ? obj.isTalking : false,
  };
}

function normalizePropType(rawType: string, labelText: string): HeroPropType {
  if (VALID_PROP_TYPES.includes(rawType as HeroPropType)) {
    return rawType as HeroPropType;
  }
  const combined = `${rawType} ${labelText}`.toLowerCase();
  if (
    combined.includes('trust') ||
    combined.includes('goodwill') ||
    combined.includes('reputation') ||
    combined.includes('rating') ||
    combined.includes('meter') ||
    combined.includes('বিশ্বাস') ||
    combined.includes('সুনাম') ||
    combined.includes('আস্থা')
  ) {
    return 'trust_meter';
  }
  if (
    combined.includes('shop') ||
    combined.includes('store') ||
    combined.includes('market') ||
    combined.includes('stall') ||
    combined.includes('grocery') ||
    combined.includes('দোকান') ||
    combined.includes('স্টোর') ||
    combined.includes('ব্যবসা')
  ) {
    return 'shop_storefront';
  }
  if (
    combined.includes('handshake') ||
    combined.includes('deal') ||
    combined.includes('agreement') ||
    combined.includes('partner') ||
    combined.includes('চুক্তি')
  ) {
    return 'handshake_deal';
  }
  if (
    combined.includes('scale') ||
    combined.includes('balance') ||
    combined.includes('justice') ||
    combined.includes('দাঁড়িপাল্লা') ||
    combined.includes('ওজন')
  ) {
    return 'balance_scale';
  }
  if (
    combined.includes('shield') ||
    combined.includes('guarantee') ||
    combined.includes('safety') ||
    combined.includes('সুরক্ষা') ||
    combined.includes('গ্যারান্টি')
  ) {
    return 'shield_guarantee';
  }
  return 'status_badge';
}

function normalizeHeroProps(raw: unknown): HeroPropItem[] {
  if (!Array.isArray(raw)) return [];
  const out: HeroPropItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const obj = item as Record<string, unknown>;
    const rawType = typeof obj.type === 'string' ? obj.type.trim().toLowerCase() : '';
    const labelStr = `${typeof obj.label === 'string' ? obj.label : ''} ${
      typeof obj.sublabel === 'string' ? obj.sublabel : ''
    }`;
    const type: HeroPropType = normalizePropType(rawType, labelStr);
    const rawPos = typeof obj.position === 'string' ? obj.position.trim().toLowerCase() : 'right';
    const position: HeroPropPosition = VALID_PROP_POSITIONS.includes(rawPos as HeroPropPosition)
      ? (rawPos as HeroPropPosition)
      : 'right';

    const items = Array.isArray(obj.items)
      ? obj.items.map((x) => (typeof x === 'string' ? x.trim() : '')).filter(Boolean)
      : undefined;

    const variant =
      obj.variant === 'warning' ||
      obj.variant === 'success' ||
      obj.variant === 'danger' ||
      obj.variant === 'silent' ||
      obj.variant === 'default'
        ? obj.variant
        : undefined;

    out.push({
      type,
      ...(typeof obj.label === 'string' && obj.label.trim() ? { label: obj.label.trim() } : {}),
      ...(typeof obj.sublabel === 'string' && obj.sublabel.trim()
        ? { sublabel: obj.sublabel.trim() }
        : {}),
      ...(items && items.length > 0 ? { items } : {}),
      position,
      ...(variant ? { variant } : {}),
      ...(typeof obj.crossed === 'boolean' ? { crossed: obj.crossed } : {}),
    });
  }
  return out;
}

function normalizeSfx(raw: unknown, legacySoundEffects: unknown, maxDur: number): SceneSfxConfig {
  let obj: Record<string, unknown> | null = null;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    obj = raw as Record<string, unknown>;
  } else if (Array.isArray(legacySoundEffects) && legacySoundEffects.length > 0) {
    const first = legacySoundEffects[0];
    if (first && typeof first === 'object' && !Array.isArray(first)) {
      obj = first as Record<string, unknown>;
    }
  }

  if (!obj) {
    return { cue: 'beat_pop', label: 'হালকা বিট পপ', tone: 'pop', timeOffsetSec: 0.2 };
  }

  const cue =
    typeof obj.cue === 'string' && obj.cue.trim()
      ? obj.cue.trim()
      : typeof obj.sfx === 'string' && obj.sfx.trim()
      ? obj.sfx.trim()
      : 'beat_pop';
  const label =
    typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim() : cue;
  const rawTone = typeof obj.tone === 'string' ? obj.tone.trim().toLowerCase() : '';
  const tone = VALID_SFX_TONES.includes(rawTone as SoundEffectTone)
    ? (rawTone as SoundEffectTone)
    : undefined;
  const rawOffset =
    typeof obj.timeOffsetSec === 'number' ? obj.timeOffsetSec : Number(obj.timeOffsetSec);
  const timeOffsetSec = Number.isFinite(rawOffset)
    ? Math.max(0, Math.min(maxDur, Number(rawOffset.toFixed(2))))
    : 0.2;

  return {
    cue,
    label,
    ...(tone ? { tone } : {}),
    timeOffsetSec,
  };
}

export function validateSceneDnaJson(rawInput: string): JsonValidationResult {
  const errors: string[] = [];

  if (!rawInput || !rawInput.trim()) {
    return {
      valid: false,
      errors: ['JSON বক্সটি খালি রয়েছে। অনুগ্রহ করে একটি বৈধ JSON পেস্ট করুন অথবা স্যাম্পল লোড করুন।'],
    };
  }

  const cleaned = stripCodeFences(rawInput);

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'অজানা সিনট্যাক্স ত্রুটি';
    return {
      valid: false,
      errors: [
        `JSON সিনট্যাক্স ত্রুটি: আপনার JSON ফরম্যাটে ভুল রয়েছে (${msg})। কমা, কোটেশন বা ব্র্যাকেট ঠিক আছে কিনা যাচাই করুন।`,
      ],
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      valid: false,
      errors: ['মূল JSON অবশ্যই একটি অবজেক্ট `{ ... }` অথবা বিট অ্যারে হতে হবে।'],
    };
  }

  const obj = parsed as Record<string, unknown>;

  const title =
    typeof obj.title === 'string' && obj.title.trim().length > 0
      ? obj.title.trim()
      : 'শিরোনামহীন SceneDNA প্রজেক্ট';

  const aspectRatio: AspectRatio = VALID_ASPECT_RATIOS.includes(obj.aspectRatio as AspectRatio)
    ? (obj.aspectRatio as AspectRatio)
    : '9:16';

  if (obj.aspectRatio !== undefined && !VALID_ASPECT_RATIOS.includes(obj.aspectRatio as AspectRatio)) {
    errors.push(
      `অবৈধ 'aspectRatio' মান ("${String(obj.aspectRatio)}")। অনুমোদিত মান: 9:16, 1:1, অথবা 16:9।`
    );
  }

  const visualStyle: VisualStyle = VALID_VISUAL_STYLES.includes(obj.visualStyle as VisualStyle)
    ? (obj.visualStyle as VisualStyle)
    : 'Clean Explainer';

  if (obj.visualStyle !== undefined && !VALID_VISUAL_STYLES.includes(obj.visualStyle as VisualStyle)) {
    errors.push(
      `অবৈধ 'visualStyle' মান ("${String(obj.visualStyle)}")। অনুমোদিত মান: ${VALID_VISUAL_STYLES.join(', ')}।`
    );
  }

  const languageMode: LanguageMode = VALID_LANGUAGE_MODES.includes(obj.languageMode as LanguageMode)
    ? (obj.languageMode as LanguageMode)
    : 'bn_en';

  const rawList = Array.isArray(obj.scenes)
    ? obj.scenes
    : Array.isArray(obj.beats)
    ? obj.beats
    : null;

  if (!rawList) {
    errors.push(`'scenes' (অথবা 'beats') অ্যারেটি অনুপস্থিত বা সঠিক ফরম্যাটে নেই।`);
    return { valid: false, errors };
  }

  if (rawList.length === 0) {
    errors.push(`'scenes' অ্যারেতে অন্তত ১টি বিট থাকতে হবে।`);
    return { valid: false, errors };
  }

  const normalizedScenes: SceneDnaItem[] = [];

  rawList.forEach((item, idx) => {
    const label = `বিট #${idx + 1}`;
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push(`${label}: প্রতিটি বিট একটি JSON অবজেক্ট হতে হবে।`);
      return;
    }

    const s = item as Record<string, unknown>;
    const narration = typeof s.narration === 'string' ? s.narration.trim() : '';

    if (!narration) {
      errors.push(`${label}: 'narration' (বাংলা ভয়েসওভার) ফিল্ডটি অনুপস্থিত বা খালি।`);
    }

    const rawDuration = typeof s.durationSec === 'number' ? s.durationSec : Number(s.durationSec);
    if (!Number.isFinite(rawDuration) || rawDuration < 0.5 || rawDuration > 300) {
      errors.push(
        `${label}: 'durationSec' অবশ্যই ০.৫ থেকে ৩০০ সেকেন্ডের মধ্যে একটি বৈধ সংখ্যা হতে হবে।`
      );
    }

    const safeDur = Number.isFinite(rawDuration) ? Number(rawDuration.toFixed(2)) : 2.2;

    const id =
      typeof s.id === 'number' && Number.isFinite(s.id)
        ? s.id
        : typeof s.id === 'string' && s.id.trim().length > 0
        ? s.id.trim()
        : idx + 1;

    const subtitleHighlightWords = Array.isArray(s.subtitleHighlightWords)
      ? s.subtitleHighlightWords
          .map((w) => (typeof w === 'string' ? w.trim() : ''))
          .filter(Boolean)
      : [];

    const topBadge =
      typeof s.topBadge === 'string' && s.topBadge.trim()
        ? s.topBadge.trim()
        : typeof s.headline === 'string' && s.headline.trim()
        ? s.headline.trim()
        : undefined;

    const environment = normalizeEnvironment(s.environment, narration);
    const cameraAction = normalizeCameraAction(s.cameraAction ?? s.cameraMotion, idx);
    const heroProps = normalizeHeroProps(s.heroProps);

    const secondaryCharacter =
      s.secondaryCharacter && typeof s.secondaryCharacter === 'object'
        ? normalizeCharacter(s.secondaryCharacter, narration)
        : null;

    const shotType = normalizeShotType(s.shotType, Boolean(secondaryCharacter), heroProps.length);
    const character = normalizeCharacter(s.character, narration, s.characterMood, s.action);
    const sfx = normalizeSfx(s.sfx, s.soundEffects, safeDur);

    normalizedScenes.push({
      id,
      durationSec: safeDur,
      narration,
      subtitleHighlightWords,
      ...(topBadge ? { topBadge } : {}),
      environment,
      cameraAction,
      shotType,
      ...(typeof s.blurBackground === 'boolean' ? { blurBackground: s.blurBackground } : {}),
      character,
      ...(secondaryCharacter ? { secondaryCharacter } : {}),
      heroProps,
      sfx,
    });
  });

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    project: {
      title,
      aspectRatio,
      visualStyle,
      languageMode,
      scenes: normalizedScenes,
    },
    errors: [],
  };
}

export function formatProjectJson(project: SceneDnaProject): string {
  return JSON.stringify(project, null, 2);
}

export interface PartValidationResult {
  valid: boolean;
  scenes?: SceneDnaItem[];
  detectedTitle?: string;
  aspectRatio?: AspectRatio;
  visualStyle?: VisualStyle;
  languageMode?: LanguageMode;
  totalDurationSec?: number;
  errors: string[];
}

/**
 * Validates a single JSON segment/part (either a full SceneDNA object `{ scenes: [...] }`
 * or a bare array `[ ... ]`) without mutating any existing project state.
 */
export function validateScenePartJson(rawInput: string): PartValidationResult {
  if (!rawInput || !rawInput.trim()) {
    return {
      valid: false,
      errors: ['পার্টের JSON বক্সটি খালি রয়েছে।'],
    };
  }

  const cleaned = stripCodeFences(rawInput);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'অজানা সিনট্যাক্স ত্রুটি';
    return {
      valid: false,
      errors: [
        `JSON সিনট্যাক্স ত্রুটি (${msg})। আউটপুট মাঝপথে কেটে গেলে শেষের অসম্পূর্ণ অংশ বা ব্র্যাকেট ঠিক করুন।`,
      ],
    };
  }

  // Allow bare scene arrays by wrapping into a temporary project shell
  const wrappedInput = Array.isArray(parsed)
    ? JSON.stringify({ title: 'Merged Part', scenes: parsed })
    : cleaned;

  const check = validateSceneDnaJson(wrappedInput);
  if (!check.valid || !check.project) {
    return {
      valid: false,
      errors: check.errors,
    };
  }

  const totalDurationSec = Number(
    check.project.scenes.reduce((acc, s) => acc + s.durationSec, 0).toFixed(2)
  );

  return {
    valid: true,
    scenes: check.project.scenes,
    detectedTitle:
      typeof (parsed as Record<string, unknown>)?.title === 'string'
        ? ((parsed as Record<string, unknown>).title as string).trim()
        : undefined,
    aspectRatio: check.project.aspectRatio,
    visualStyle: check.project.visualStyle,
    languageMode: check.project.languageMode,
    totalDurationSec,
    errors: [],
  };
}

/**
 * Concatenates multiple scene lists in order and cleanly re-numbers `id` sequentially (1..N).
 */
export function mergeAndRenumberScenes(parts: SceneDnaItem[][]): SceneDnaItem[] {
  const merged: SceneDnaItem[] = [];
  let seqId = 1;
  for (const part of parts) {
    for (const s of part) {
      merged.push({
        ...s,
        id: seqId,
        subtitleHighlightWords: [...(s.subtitleHighlightWords || [])],
        character: { ...s.character },
        secondaryCharacter: s.secondaryCharacter ? { ...s.secondaryCharacter } : null,
        heroProps: (s.heroProps || []).map((p) => ({
          ...p,
          items: p.items ? [...p.items] : undefined,
        })),
        sfx: { ...s.sfx },
      });
      seqId += 1;
    }
  }
  return merged;
}
