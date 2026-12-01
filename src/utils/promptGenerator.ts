import { SetupConfig } from '../types/sceneDna';

export function buildPromptA(config: SetupConfig): string {
  const topicText =
    config.rawInput.trim() ||
    'মাত্র সাত দিন ফোন কম ধরেছিল তিয়াশা—পড়াশোনায় ফোকাস ও চূড়ান্ত সাফল্যের গল্প';

  const inputModeLabel =
    config.inputMode === 'topic'
      ? 'Topic / Storyline Idea'
      : config.inputMode === 'script'
      ? 'Full Script (Break every 1.5–3.0 second spoken phrase into its own micro-beat)'
      : 'Raw Voice Idea / Conversational Braindump';

  const durationDirective =
    config.targetDuration === 'Auto'
      ? 'Auto (45–60 seconds split into 20 to 30 rapid micro-beats of 1.5 to 3.0 seconds each)'
      : `Strictly target ~${config.targetDuration} total runtime split into rapid 1.5–3.0 second micro-beats (never long slides)`;

  const languageDirective =
    config.languageMode === 'bn'
      ? 'Pure, natural conversational standard Bangla for narration, topBadge, and subtitleHighlightWords.'
      : 'Natural conversational Bangla paired with crisp, familiar English terms where helpful.';

  const voiceDirective = config.useCustomVoiceOrTts
    ? 'VOICE/TTS PACING: Write each beat `narration` as ONE tight spoken phrase (5–11 words) timed cleanly to 1.5–3.0 seconds so voiceover & visual action hit together.'
    : 'Write energetic 1-phrase Bangla beats timed cleanly to 1.5–3.0 seconds per beat.';

  return `You are a **2D Vector Explainer & Micro-Beat Storyboard Director** (inspired by modern layered vector explainer studios). Break ANY topic (life stories, village land/deed mysteries, student focus, office drama, business, OR science) into **rapid 1.5 to 3.0 second micro-beats** (20–30 beats for a 45–60s video) where EVERY beat shifts camera framing, character pose/expression, focused hero props, or highlighted subtitle words so the story is 100% clear even when muted!

INPUT MODE: ${inputModeLabel}
USER INPUT:
"""
${topicText}
"""

PRODUCTION PARAMETERS:
- Target Duration & Micro-Beat Pacing: ${durationDirective}
- Aspect Ratio: ${config.aspectRatio}
- Visual Style: ${config.visualStyle}
- Language Style: ${languageDirective}
- Voiceover Mode: ${voiceDirective}

5-LAYER VECTOR STAGE RULES:
1. **Layer 1 (Environment)**: Pick per beat from \`village_field_river\`, \`rural_road_shops\`, \`office_meeting\`, \`study_room_day\`, \`study_room_night\`, \`city_street\`, \`radial_sunburst\`, \`science_lab\`. Set \`"blurBackground": true\` on close-ups.
2. **Layer 2 (Camera Rig)**: Vary framing every beat! Use \`wide_shot\`, \`medium_shot\`, \`medium_shot_zoom_in\`, \`face_closeup\`, \`prop_closeup\`, \`pan_reveal\`, \`zoom_out_reveal\`.
3. **Layer 3 (Articulated Character)**:
   - \`role\`: \`female_student\` | \`village_boy\` | \`elder_villager\` | \`businessman\` | \`angry_friend\` | \`office_boss\`
   - \`expression\`: \`calm_smile\` | \`smile\` | \`curious\` | \`worried\` | \`sad\` | \`angry\` | \`surprised\` | \`laugh\` | \`thinking\` | \`confident\`
   - \`pose\`: \`idle\` | \`sitting_at_desk_studying\` | \`holding_phone_to_ear\` | \`holding_notebook\` | \`pointing_up\` | \`clapping\` | \`crossed_arms\` | \`hands_on_hips\` | \`whispering\` | \`interrupting_stop\` | \`walking_transfer\`
   - \`isTalking\`: boolean
   - For \`shotType: "two_characters"\`, include optional \`secondaryCharacter\`.
4. **Layer 4 (Hero Props & Close-Up Cards)**: Add 1–2 focused \`heroProps\` per beat with \`type\`, \`label\`/\`items\`, and \`position\` (\`left\` | \`right\` | \`center\` | \`top_center\` | \`top_left\` | \`top_right\`):
   - \`smartphone_notifications\`, \`flip_calendar\`, \`wall_clock\`, \`notebook_tally\`, \`land_deed\`, \`map_plot\`, \`milestone_badge\`, \`magnifying_glass\`, \`trust_meter\` (বিশ্বাস/সুনাম মিটার), \`shop_storefront\` (দোকান/ব্যবসা), \`handshake_deal\`, \`balance_scale\`, \`shield_guarantee\`, \`equipment_panels\` (ONLY for solar/tech/machinery), \`status_badge\` (e.g. "সমস্যা!", "রাজি না!", "ভাড়া ✓", "বিক্রি ✕", "সকাল", "বর্ষা"), \`speech_bubble\`, \`sfx_visual_cue\`.
5. **Layer 5 (Subtitles & SFX)**:
   - \`subtitleHighlightWords\`: 1–2 exact key words/phrases from \`narration\` to highlight in warm amber/coral.
   - \`topBadge\`: short 1–3 word time/context label (e.g. "সাত দিন পর", "সকাল", "২০৩৭").
   - \`sfx\`: \`{ "cue": "...", "label": "..." }\`

Present the beat-by-beat storyboard clearly so I can convert it into strict JSON next.`;
}

export function buildPromptB(config: SetupConfig): string {
  return `Convert the approved Micro-Beat Storyboard above into **STRICT, VALID JSON ONLY**.

CRITICAL OUTPUT RULES:
- Return ONLY raw valid JSON.
- Do NOT wrap output in markdown backticks (\`\`\`json or \`\`\`).
- Do NOT include any introductory or trailing text.
- Keep \`aspectRatio\` as "${config.aspectRatio}", \`visualStyle\` as "${config.visualStyle}", and \`languageMode\` as "${config.languageMode}".
- Each beat \`durationSec\` MUST be between 1.5 and 3.0 seconds (for 20–30 crisp beats in a 45–60s video).
- Every scene object MUST match this exact schema:

{
  "title": "সংক্ষিপ্ত প্রজেক্ট শিরোনাম",
  "aspectRatio": "${config.aspectRatio}",
  "visualStyle": "${config.visualStyle}",
  "languageMode": "${config.languageMode}",
  "scenes": [
    {
      "id": 1,
      "durationSec": 2.2,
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
