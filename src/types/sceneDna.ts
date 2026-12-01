export type InputMode = 'topic' | 'script' | 'voice_idea';
export type TargetDuration =
  | 'Auto'
  | '30s'
  | '45s'
  | '60s'
  | '90s'
  | '2m'
  | '5m'
  | '10m'
  | '15m'
  | 'Custom';
export type AspectRatio = '9:16' | '1:1' | '16:9';
export type VisualStyle =
  | 'Clean Explainer'
  | 'Bold Editorial'
  | 'Science & Data'
  | 'Mystery & Story';
export type LanguageMode = 'bn' | 'bn_en';
export type StudioTab = 'setup' | 'editor' | 'sync' | 'stage' | 'seo';

export type VectorEnvironment =
  | 'village_field_river'
  | 'rural_road_shops'
  | 'office_meeting'
  | 'study_room_day'
  | 'study_room_night'
  | 'city_street'
  | 'radial_sunburst'
  | 'science_lab';

export type CameraAction =
  | 'wide_shot'
  | 'medium_shot'
  | 'medium_shot_zoom_in'
  | 'face_closeup'
  | 'prop_closeup'
  | 'pan_reveal'
  | 'zoom_out_reveal';

export type ShotType =
  | 'character_only'
  | 'character_with_props'
  | 'prop_closeup'
  | 'two_characters'
  | 'map_overview';

export type CharacterRole =
  | 'village_boy'
  | 'elder_villager'
  | 'businessman'
  | 'female_student'
  | 'angry_friend'
  | 'office_boss';

export type CharacterExpression =
  | 'calm_smile'
  | 'smile'
  | 'curious'
  | 'worried'
  | 'sad'
  | 'angry'
  | 'surprised'
  | 'laugh'
  | 'thinking'
  | 'confident';

export type CharacterPose =
  | 'idle'
  | 'holding_phone_to_ear'
  | 'pointing_up'
  | 'clapping'
  | 'holding_notebook'
  | 'crossed_arms'
  | 'hands_on_hips'
  | 'whispering'
  | 'sitting_at_desk_studying'
  | 'interrupting_stop'
  | 'walking_transfer';

export type HeroPropType =
  | 'smartphone_notifications'
  | 'flip_calendar'
  | 'wall_clock'
  | 'notebook_tally'
  | 'land_deed'
  | 'map_plot'
  | 'milestone_badge'
  | 'magnifying_glass'
  | 'equipment_panels'
  | 'trust_meter'
  | 'shop_storefront'
  | 'handshake_deal'
  | 'balance_scale'
  | 'shield_guarantee'
  | 'status_badge'
  | 'speech_bubble'
  | 'sfx_visual_cue';

export type ExportQualityPreset = 'standard_24' | 'standard_30' | 'high_30';

export type HeroPropPosition =
  | 'left'
  | 'right'
  | 'center'
  | 'top_center'
  | 'top_left'
  | 'top_right'
  | 'bottom_center';

export type SoundEffectTone =
  | 'pop'
  | 'whoosh'
  | 'alert'
  | 'clap'
  | 'dramatic'
  | 'sigh'
  | 'ambient'
  | 'chime'
  | 'tick';

export interface SceneCharacterConfig {
  role: CharacterRole;
  expression: CharacterExpression;
  pose: CharacterPose;
  isTalking: boolean;
}

export interface HeroPropItem {
  type: HeroPropType;
  label?: string;
  sublabel?: string;
  items?: string[];
  position: HeroPropPosition;
  variant?: 'default' | 'warning' | 'success' | 'danger' | 'silent';
  crossed?: boolean;
}

export interface SceneSfxConfig {
  cue: string;
  label: string;
  tone?: SoundEffectTone;
  timeOffsetSec?: number;
}

export interface SceneDnaItem {
  id: number | string;
  durationSec: number;
  narration: string;
  subtitleHighlightWords: string[];
  topBadge?: string;
  environment: VectorEnvironment;
  cameraAction: CameraAction;
  shotType: ShotType;
  blurBackground?: boolean;
  character: SceneCharacterConfig;
  secondaryCharacter?: SceneCharacterConfig | null;
  heroProps: HeroPropItem[];
  sfx: SceneSfxConfig;
}

export interface SceneDnaProject {
  title: string;
  aspectRatio: AspectRatio;
  visualStyle: VisualStyle;
  languageMode: LanguageMode;
  scenes: SceneDnaItem[];
}

export interface SetupConfig {
  inputMode: InputMode;
  rawInput: string;
  targetDuration: TargetDuration;
  customMinutes?: number;
  aspectRatio: AspectRatio;
  visualStyle: VisualStyle;
  languageMode: LanguageMode;
  useCustomVoiceOrTts: boolean;
}

export interface AudioAssetInfo {
  file: File;
  url: string;
  name: string;
  sizeBytes: number;
  durationSec: number;
}

export const ENVIRONMENT_OPTIONS: { value: VectorEnvironment; label: string }[] = [
  { value: 'study_room_day', label: 'study_room_day (দিনের পড়ার ঘর)' },
  { value: 'study_room_night', label: 'study_room_night (রাতের পড়ার ঘর)' },
  { value: 'village_field_river', label: 'village_field_river (গ্রামের মাঠ ও নদী)' },
  { value: 'rural_road_shops', label: 'rural_road_shops (গ্রামের রাস্তা ও দোকান)' },
  { value: 'office_meeting', label: 'office_meeting (অফিস মিটিং রুম)' },
  { value: 'city_street', label: 'city_street (শহরের রাস্তা)' },
  { value: 'radial_sunburst', label: 'radial_sunburst (ফোকাস সানবার্স্ট)' },
  { value: 'science_lab', label: 'science_lab (গবেষণাগার)' },
];

export const CAMERA_ACTION_OPTIONS: { value: CameraAction; label: string }[] = [
  { value: 'wide_shot', label: 'wide_shot (ওয়াইড শট)' },
  { value: 'medium_shot', label: 'medium_shot (মিডিয়াম শট)' },
  { value: 'medium_shot_zoom_in', label: 'medium_shot_zoom_in (ধীর জুম ইন)' },
  { value: 'face_closeup', label: 'face_closeup (মুখের ক্লোজআপ)' },
  { value: 'prop_closeup', label: 'prop_closeup (প্রপস ক্লোজআপ)' },
  { value: 'pan_reveal', label: 'pan_reveal (প্যান রিভিল)' },
  { value: 'zoom_out_reveal', label: 'zoom_out_reveal (জুম আউট রিভিল)' },
];

export const SHOT_TYPE_OPTIONS: { value: ShotType; label: string }[] = [
  { value: 'character_with_props', label: 'character_with_props (চরিত্র + প্রপস)' },
  { value: 'character_only', label: 'character_only (শুধু চরিত্র)' },
  { value: 'prop_closeup', label: 'prop_closeup (প্রপস ফোকাস)' },
  { value: 'two_characters', label: 'two_characters (দুই চরিত্র)' },
  { value: 'map_overview', label: 'map_overview (মানচিত্র / প্লট ভিউ)' },
];

export const CHARACTER_ROLE_OPTIONS: { value: CharacterRole; label: string }[] = [
  { value: 'female_student', label: 'female_student (ছাত্রী / তিয়াশা)' },
  { value: 'village_boy', label: 'village_boy (গ্রামের তরুণ)' },
  { value: 'elder_villager', label: 'elder_villager (প্রবীণ গ্রামবাসী)' },
  { value: 'businessman', label: 'businessman (ব্যবসায়ী)' },
  { value: 'angry_friend', label: 'angry_friend (ক্ষুব্ধ বন্ধু)' },
  { value: 'office_boss', label: 'office_boss (অফিস বস)' },
];

export const CHARACTER_EXPRESSION_OPTIONS: { value: CharacterExpression; label: string }[] = [
  { value: 'calm_smile', label: 'calm_smile (শান্ত হাসি)' },
  { value: 'smile', label: 'smile (খুশি / হাসি)' },
  { value: 'curious', label: 'curious (কৌতূহলী)' },
  { value: 'thinking', label: 'thinking (চিন্তাশীল)' },
  { value: 'worried', label: 'worried (উদ্বিগ্ন)' },
  { value: 'sad', label: 'sad (মন খারাপ)' },
  { value: 'angry', label: 'angry (রাগান্বিত)' },
  { value: 'surprised', label: 'surprised (বিস্মিত)' },
  { value: 'laugh', label: 'laugh (প্রাণখোলা হাসি)' },
  { value: 'confident', label: 'confident (আত্মবিশ্বাসী)' },
];

export const CHARACTER_POSE_OPTIONS: { value: CharacterPose; label: string }[] = [
  { value: 'idle', label: 'idle (সাধারণ অবস্থান)' },
  { value: 'sitting_at_desk_studying', label: 'sitting_at_desk_studying (ডেস্কে পড়াশোনা)' },
  { value: 'holding_phone_to_ear', label: 'holding_phone_to_ear (কানে ফোন ধরা)' },
  { value: 'holding_notebook', label: 'holding_notebook (হাতে নোটবুক)' },
  { value: 'pointing_up', label: 'pointing_up (উপরে নির্দেশ)' },
  { value: 'clapping', label: 'clapping (হাততালি)' },
  { value: 'crossed_arms', label: 'crossed_arms (হাত ভাঁজ করা)' },
  { value: 'hands_on_hips', label: 'hands_on_hips (কোমরে হাত)' },
  { value: 'whispering', label: 'whispering (চাপা স্বরে বলা)' },
  { value: 'interrupting_stop', label: 'interrupting_stop (হাত তুলে থামানো)' },
  { value: 'walking_transfer', label: 'walking_transfer (যাত্রা / হাঁটা)' },
];

export const HERO_PROP_TYPE_OPTIONS: { value: HeroPropType; label: string }[] = [
  { value: 'smartphone_notifications', label: 'smartphone_notifications (স্মার্টফোন নোটিফিকেশন)' },
  { value: 'flip_calendar', label: 'flip_calendar (ফ্লিপ ক্যালেন্ডার)' },
  { value: 'wall_clock', label: 'wall_clock (দেয়াল ঘড়ি)' },
  { value: 'notebook_tally', label: 'notebook_tally (ট্যালি নোটবুক ও পেন্সিল)' },
  { value: 'land_deed', label: 'land_deed (জমির দলিল ও সিল)' },
  { value: 'map_plot', label: 'map_plot (নদী ও জমির ম্যাপ)' },
  { value: 'milestone_badge', label: 'milestone_badge (মাইলস্টোন ব্যাজ যেমন ২০৩৭)' },
  { value: 'magnifying_glass', label: 'magnifying_glass (ম্যাগনিফাইং গ্লাস)' },
  { value: 'equipment_panels', label: 'equipment_panels (সরঞ্জাম / সোলার প্যানেল)' },
  { value: 'trust_meter', label: 'trust_meter (বিশ্বাস / সুনাম মিটার)' },
  { value: 'shop_storefront', label: 'shop_storefront (দোকান / ব্যবসা)' },
  { value: 'handshake_deal', label: 'handshake_deal (বিশ্বস্ত চুক্তি / হ্যান্ডশেক)' },
  { value: 'balance_scale', label: 'balance_scale (সততা ও ন্যায্যতার দাঁড়িপাল্লা)' },
  { value: 'shield_guarantee', label: 'shield_guarantee (সুরক্ষা ও গ্যারান্টি শিল্ড)' },
  { value: 'status_badge', label: 'status_badge (স্ট্যাটাস ব্যাজ যেমন সমস্যা!)' },
  { value: 'speech_bubble', label: 'speech_bubble (স্পিচ বাবল)' },
  { value: 'sfx_visual_cue', label: 'sfx_visual_cue (ভিজ্যুয়াল সাউন্ড কিউ)' },
];

export const HERO_PROP_POSITION_OPTIONS: { value: HeroPropPosition; label: string }[] = [
  { value: 'left', label: 'left (বামে)' },
  { value: 'right', label: 'right (ডানে)' },
  { value: 'center', label: 'center (মাঝখানে)' },
  { value: 'top_center', label: 'top_center (উপরে মাঝখানে)' },
  { value: 'top_left', label: 'top_left (উপরে বামে)' },
  { value: 'top_right', label: 'top_right (উপরে ডানে)' },
  { value: 'bottom_center', label: 'bottom_center (নিচে মাঝখানে)' },
];

export const SFX_TONE_OPTIONS: { value: SoundEffectTone; label: string }[] = [
  { value: 'pop', label: 'pop (হালকা পপ)' },
  { value: 'whoosh', label: 'whoosh (ট্রানজিশন উশ)' },
  { value: 'alert', label: 'alert (কল / নোটিফিকেশন অ্যালার্ট)' },
  { value: 'clap', label: 'clap (হাততালি)' },
  { value: 'dramatic', label: 'dramatic (নাটকীয় টেনশন)' },
  { value: 'sigh', label: 'sigh (দীর্ঘশ্বাস / মন খারাপ)' },
  { value: 'ambient', label: 'ambient (পরিবেশ / প্রকৃতি)' },
  { value: 'chime', label: 'chime (সাফল্য ডিং)' },
  { value: 'tick', label: 'tick (ঘড়ির টিক / পেন্সিল)' },
];

export const VISUAL_STYLES: { value: VisualStyle; label: string; desc: string }[] = [
  {
    value: 'Clean Explainer',
    label: 'Clean Explainer',
    desc: 'আধুনিক ২ডি ভেক্টর ও স্পষ্ট মাইক্রো-বিট গল্প',
  },
  {
    value: 'Bold Editorial',
    label: 'Bold Editorial',
    desc: 'উচ্চ-কনট্রাস্ট নাটকীয় ফ্রেমিং ও বোল্ড ব্যাজ',
  },
  {
    value: 'Science & Data',
    label: 'Science & Data',
    desc: 'বিশ্লেষণধর্মী ডায়াগ্রাম, ম্যাপ ও ডেটা কার্ড',
  },
  {
    value: 'Mystery & Story',
    label: 'Mystery & Story',
    desc: 'আবেগঘন ক্লোজআপ ও স্টোরিটেলিং লাইটিং',
  },
];

export const DEFAULT_SETUP_CONFIG: SetupConfig = {
  inputMode: 'topic',
  rawInput: '',
  targetDuration: '45s',
  customMinutes: 3,
  aspectRatio: '9:16',
  visualStyle: 'Clean Explainer',
  languageMode: 'bn_en',
  useCustomVoiceOrTts: true,
};

export const SAMPLE_BANGLA_PROJECT: SceneDnaProject = {
  title: 'তিয়াশার ৭ দিনের ফোকাস চ্যালেঞ্জ (৯:১৬)',
  aspectRatio: '9:16',
  visualStyle: 'Clean Explainer',
  languageMode: 'bn_en',
  scenes: [
    {
      id: 1,
      durationSec: 2.0,
      narration: 'প্রতিদিন ঘণ্টার পর ঘণ্টা ফোনে ডুবে থাকত তিয়াশা।',
      subtitleHighlightWords: ['ফোনে', 'তিয়াশা'],
      topBadge: 'দিন ১ · শুরু',
      environment: 'study_room_day',
      cameraAction: 'wide_shot',
      shotType: 'character_with_props',
      character: {
        role: 'female_student',
        expression: 'worried',
        pose: 'sitting_at_desk_studying',
        isTalking: false,
      },
      heroProps: [
        {
          type: 'smartphone_notifications',
          items: ['৯+ মিসড কল', 'নতুন মেসেজ (১৪)'],
          position: 'right',
          variant: 'warning',
        },
      ],
      sfx: { cue: 'notification_buzz', label: 'ফোন ভাইব্রেশন ও পপ', tone: 'alert' },
    },
    {
      id: 2,
      durationSec: 2.1,
      narration: 'দেয়াল ঘড়ির কাঁটা ঘুরছে, কিন্তু পড়াশোনা একদম এগোচ্ছে না!',
      subtitleHighlightWords: ['দেয়াল ঘড়ির', 'পড়াশোনা'],
      topBadge: 'সমস্যা!',
      environment: 'study_room_day',
      cameraAction: 'prop_closeup',
      shotType: 'prop_closeup',
      blurBackground: true,
      character: {
        role: 'female_student',
        expression: 'worried',
        pose: 'sitting_at_desk_studying',
        isTalking: false,
      },
      heroProps: [
        { type: 'wall_clock', label: 'বিকাল ৫:৩০', position: 'top_left' },
        { type: 'status_badge', label: 'সমস্যা!', position: 'top_right', variant: 'danger' },
      ],
      sfx: { cue: 'clock_tick_fast', label: 'ঘড়ির দ্রুত টিক-টিক', tone: 'tick' },
    },
    {
      id: 3,
      durationSec: 2.2,
      narration: 'সেদিনই সে খাতায় লিখল—টানা সাত দিন ফোন দূরে রাখবে।',
      subtitleHighlightWords: ['সাত দিন', 'ফোন দূরে'],
      topBadge: 'দিন ২',
      environment: 'study_room_day',
      cameraAction: 'medium_shot_zoom_in',
      shotType: 'character_with_props',
      character: {
        role: 'female_student',
        expression: 'confident',
        pose: 'holding_notebook',
        isTalking: true,
      },
      heroProps: [
        { type: 'flip_calendar', label: 'দিন ২', position: 'top_left' },
        {
          type: 'notebook_tally',
          label: 'ফোকাস গোল',
          items: ['ফোন সাইলেন্ট', '২ ঘণ্টা রিভিশন'],
          position: 'right',
        },
      ],
      sfx: { cue: 'pencil_scratch_write', label: 'খাতায় পেন্সিলের দাগ', tone: 'tick' },
    },
    {
      id: 4,
      durationSec: 2.0,
      narration: 'ফোন গেল সাইলেন্ট মোডে, মনোযোগ ফিরল বইয়ের পাতায়।',
      subtitleHighlightWords: ['সাইলেন্ট মোডে', 'বইয়ের পাতায়'],
      topBadge: 'সাইলেন্ট মোড',
      environment: 'study_room_night',
      cameraAction: 'prop_closeup',
      shotType: 'prop_closeup',
      blurBackground: true,
      character: {
        role: 'female_student',
        expression: 'calm_smile',
        pose: 'sitting_at_desk_studying',
        isTalking: false,
      },
      heroProps: [
        {
          type: 'smartphone_notifications',
          items: ['Silent Mode চালু'],
          position: 'center',
          variant: 'silent',
        },
      ],
      sfx: { cue: 'soft_whoosh_click', label: 'সাইলেন্ট টগল ক্লিক', tone: 'pop' },
    },
    {
      id: 5,
      durationSec: 2.3,
      narration: 'হঠাৎ রাগী বন্ধু রিয়া রাস্তায় দেখা করে অভিযোগ তুলল!',
      subtitleHighlightWords: ['রাগী বন্ধু রিয়া', 'অভিযোগ'],
      topBadge: 'শহরের রাস্তা',
      environment: 'city_street',
      cameraAction: 'pan_reveal',
      shotType: 'two_characters',
      character: {
        role: 'angry_friend',
        expression: 'angry',
        pose: 'hands_on_hips',
        isTalking: true,
      },
      secondaryCharacter: {
        role: 'female_student',
        expression: 'surprised',
        pose: 'idle',
        isTalking: false,
      },
      heroProps: [
        {
          type: 'speech_bubble',
          label: 'ফোন ধরো না কেন?!',
          position: 'top_left',
          variant: 'danger',
        },
      ],
      sfx: { cue: 'dramatic_tension_pop', label: 'নাটকীয় টেনশন পপ', tone: 'dramatic' },
    },
    {
      id: 6,
      durationSec: 2.1,
      narration: 'কিন্তু তিয়াশা শান্তভাবে বলল—আগে পরীক্ষা, তারপর আড্ডা।',
      subtitleHighlightWords: ['শান্তভাবে', 'পরীক্ষা'],
      topBadge: 'দৃঢ় সিদ্ধান্ত',
      environment: 'city_street',
      cameraAction: 'face_closeup',
      shotType: 'character_with_props',
      blurBackground: true,
      character: {
        role: 'female_student',
        expression: 'calm_smile',
        pose: 'pointing_up',
        isTalking: true,
      },
      heroProps: [{ type: 'status_badge', label: 'রাজি না!', position: 'top_right', variant: 'warning' }],
      sfx: { cue: 'firm_chime', label: 'দৃঢ় সিদ্ধান্ত ডিং', tone: 'chime' },
    },
    {
      id: 7,
      durationSec: 2.4,
      narration: 'মাত্র সাত দিন ফোন কম ধরেছিল তিয়াশা—রাতের পর রাত পরিশ্রম করে।',
      subtitleHighlightWords: ['সাত দিন', 'তিয়াশা'],
      topBadge: 'সাত দিন পর',
      environment: 'study_room_night',
      cameraAction: 'medium_shot_zoom_in',
      shotType: 'character_with_props',
      character: {
        role: 'female_student',
        expression: 'calm_smile',
        pose: 'sitting_at_desk_studying',
        isTalking: false,
      },
      heroProps: [
        { type: 'flip_calendar', label: 'দিন ৭', position: 'top_left' },
        {
          type: 'smartphone_notifications',
          items: ['রিয়া: একটু কথা ছিল...'],
          position: 'right',
          variant: 'silent',
        },
      ],
      sfx: { cue: 'calendar_flip_and_pop', label: 'পেজ ফ্লিপ + পপ', tone: 'pop' },
    },
    {
      id: 8,
      durationSec: 2.2,
      narration: 'ফলাফল? নোটবুকের সব লক্ষ্য পূরণ—আর দুর্দান্ত সাফল্য!',
      subtitleHighlightWords: ['সব লক্ষ্য পূরণ', 'সাফল্য'],
      topBadge: 'সাফল্য ✓',
      environment: 'radial_sunburst',
      cameraAction: 'zoom_out_reveal',
      shotType: 'character_with_props',
      character: {
        role: 'female_student',
        expression: 'laugh',
        pose: 'clapping',
        isTalking: true,
      },
      heroProps: [
        { type: 'milestone_badge', label: '১০০%', sublabel: 'গোল সম্পন্ন', position: 'top_left' },
        { type: 'status_badge', label: 'সফল ✓', position: 'top_right', variant: 'success' },
      ],
      sfx: { cue: 'applause_chime', label: 'হাততালি ও সাফল্য ডিং', tone: 'clap' },
    },
  ],
};

export const VILLAGE_STORY_SAMPLE_PROJECT: SceneDnaProject = {
  title: 'নদীর পাড়ের জমি, দলিল ও ২০৩৭-এর স্বপ্ন (১৬:৯)',
  aspectRatio: '16:9',
  visualStyle: 'Mystery & Story',
  languageMode: 'bn_en',
  scenes: [
    {
      id: 1,
      durationSec: 2.2,
      narration: 'সকালবেলা নদীর পাড়ের সবুজ মাঠ ধরে হাঁটছিল সজীব।',
      subtitleHighlightWords: ['সকালবেলা', 'নদীর পাড়ের'],
      topBadge: 'সকাল',
      environment: 'village_field_river',
      cameraAction: 'wide_shot',
      shotType: 'character_with_props',
      character: {
        role: 'village_boy',
        expression: 'curious',
        pose: 'walking_transfer',
        isTalking: false,
      },
      heroProps: [{ type: 'status_badge', label: 'সকাল', position: 'top_right', variant: 'default' }],
      sfx: { cue: 'river_birds_morning', label: 'সকালের পাখি ও নদীর শব্দ', tone: 'ambient' },
    },
    {
      id: 2,
      durationSec: 2.3,
      narration: 'গ্রামের চায়ের দোকানের সামনে প্রবীণ চাচা ফিসফিস করে একটা খবর দিলেন।',
      subtitleHighlightWords: ['চায়ের দোকানের', 'প্রবীণ চাচা'],
      topBadge: 'গ্রামের দোকান',
      environment: 'rural_road_shops',
      cameraAction: 'medium_shot',
      shotType: 'two_characters',
      character: {
        role: 'elder_villager',
        expression: 'thinking',
        pose: 'whispering',
        isTalking: true,
      },
      secondaryCharacter: {
        role: 'village_boy',
        expression: 'surprised',
        pose: 'idle',
        isTalking: false,
      },
      heroProps: [
        {
          type: 'speech_bubble',
          label: 'বড় কোম্পানি জমি খুঁজছে!',
          position: 'top_left',
          variant: 'warning',
        },
      ],
      sfx: { cue: 'village_tea_stall', label: 'চায়ের দোকান ও ফিসফিসানি', tone: 'ambient' },
    },
    {
      id: 3,
      durationSec: 2.4,
      narration: 'উপর থেকে দেখলে নদীর বাঁকে বালুচর আর সবুজ জমির সীমানা স্পষ্ট।',
      subtitleHighlightWords: ['নদীর বাঁকে', 'সীমানা'],
      topBadge: 'জমির ম্যাপ',
      environment: 'village_field_river',
      cameraAction: 'prop_closeup',
      shotType: 'map_overview',
      blurBackground: true,
      character: {
        role: 'village_boy',
        expression: 'thinking',
        pose: 'idle',
        isTalking: false,
      },
      heroProps: [
        {
          type: 'map_plot',
          label: 'প্লট #৪২ · নদীর চর',
          sublabel: 'বর্ষায় ডুবে যায় না',
          position: 'center',
        },
        { type: 'status_badge', label: 'বর্ষা', position: 'top_right', variant: 'default' },
      ],
      sfx: { cue: 'map_unfold_whoosh', label: 'ম্যাপ ওপেন উশ', tone: 'whoosh' },
    },
    {
      id: 4,
      durationSec: 2.3,
      narration: 'ম্যাগনিফাইং গ্লাস নিয়ে সজীব খুঁজল—জমির আসল মালিকানা কার?',
      subtitleHighlightWords: ['ম্যাগনিফাইং গ্লাস', 'আসল মালিকানা'],
      topBadge: 'যাচাই',
      environment: 'study_room_day',
      cameraAction: 'prop_closeup',
      shotType: 'prop_closeup',
      blurBackground: true,
      character: {
        role: 'village_boy',
        expression: 'curious',
        pose: 'idle',
        isTalking: false,
      },
      heroProps: [
        {
          type: 'land_deed',
          label: 'জমির দলিল',
          sublabel: 'সজীবের নামেই',
          position: 'center',
          variant: 'success',
        },
        { type: 'magnifying_glass', label: 'দলিল যাচাই', position: 'right' },
      ],
      sfx: { cue: 'paper_stamp_thud', label: 'দলিল স্ট্যাম্প ও সিল', tone: 'chime' },
    },
    {
      id: 5,
      durationSec: 2.3,
      narration: 'অফিস মিটিংয়ে ব্যবসায়ী জমিটা একদম সস্তায় কিনে নিতে চাইলেন!',
      subtitleHighlightWords: ['ব্যবসায়ী', 'সস্তায়'],
      topBadge: 'অফিস মিটিং',
      environment: 'office_meeting',
      cameraAction: 'medium_shot_zoom_in',
      shotType: 'two_characters',
      character: {
        role: 'businessman',
        expression: 'confident',
        pose: 'pointing_up',
        isTalking: true,
      },
      secondaryCharacter: {
        role: 'office_boss',
        expression: 'thinking',
        pose: 'crossed_arms',
        isTalking: false,
      },
      heroProps: [
        { type: 'status_badge', label: 'বিক্রি ✕', position: 'top_right', variant: 'danger', crossed: true },
      ],
      sfx: { cue: 'office_buzz', label: 'অফিস মিটিং অ্যালার্ট', tone: 'alert' },
    },
    {
      id: 6,
      durationSec: 2.2,
      narration: 'কিন্তু সজীব হাত ভাঁজ করে দৃঢ়ভাবে বলল—বিক্রি না, শুধু ভাড়া!',
      subtitleHighlightWords: ['বিক্রি না', 'ভাড়া'],
      topBadge: 'স্মার্ট ডিল',
      environment: 'office_meeting',
      cameraAction: 'face_closeup',
      shotType: 'character_with_props',
      blurBackground: true,
      character: {
        role: 'village_boy',
        expression: 'confident',
        pose: 'crossed_arms',
        isTalking: true,
      },
      heroProps: [
        { type: 'status_badge', label: 'রাজি না!', position: 'top_left', variant: 'warning' },
        { type: 'status_badge', label: 'ভাড়া ✓', position: 'top_right', variant: 'success' },
      ],
      sfx: { cue: 'firm_stamp_ding', label: 'চূড়ান্ত সিদ্ধান্ত ডিং', tone: 'chime' },
    },
    {
      id: 7,
      durationSec: 2.5,
      narration: '২০৩৭ সালে সেই বালুচরেই গড়ে উঠল আধুনিক সোলার ও যন্ত্রপাতি হাব!',
      subtitleHighlightWords: ['২০৩৭ সালে', 'সোলার ও যন্ত্রপাতি'],
      topBadge: '২০৩৭ · ভবিষ্যৎ',
      environment: 'radial_sunburst',
      cameraAction: 'zoom_out_reveal',
      shotType: 'character_with_props',
      character: {
        role: 'village_boy',
        expression: 'laugh',
        pose: 'clapping',
        isTalking: true,
      },
      heroProps: [
        { type: 'milestone_badge', label: '২০৩৭', sublabel: 'নতুন প্রজেক্ট', position: 'top_left' },
        { type: 'equipment_panels', label: 'সোলার হাব', position: 'right' },
      ],
      sfx: { cue: 'eureka_clap_fanfare', label: 'সাফল্যের করতালি ও ডিং', tone: 'clap' },
    },
  ],
};
