import { SceneDnaProject } from '../types/sceneDna';

export type SeoToneStyle = 'storytelling' | 'educational' | 'viral_hook';

export interface SeoPublishingPack {
  youtubeShortsTitle: string;
  youtubeLongTitle: string;
  facebookTitle: string;
  tagsCommaSeparated: string;
  hashtagsSpaceSeparated: string;
  description: string;
  youtubeCategory: string;
  youtubeCategoryReason: string;
  pinnedComment: string;
}

interface DetectedTheme {
  category: string;
  categoryReason: string;
  themeLabelBn: string;
  themeTags: string[];
  themeHashtags: string[];
  commentPrompt: string;
}

function cleanTitleText(raw: string): string {
  return raw
    .replace(/\s*\((?:9:16|16:9|1:1|৯:১৬|১৬:৯|১:১)\)\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toHashtagToken(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^[#@]+/, '')
    .replace(/[।,!?;:'"()[\]{}.,/\\|+=*&^%$<>~`\-—]+/g, '')
    .replace(/\s+/g, '');
  if (!cleaned || cleaned.length < 2) return null;
  return `#${cleaned}`;
}

function detectProjectTheme(project: SceneDnaProject): DetectedTheme {
  const combined = [
    project.title,
    ...project.scenes.map(
      (s) =>
        `${s.narration} ${s.topBadge || ''} ${s.environment} ${(s.heroProps || [])
          .map((p) => `${p.type} ${p.label || ''}`)
          .join(' ')}`
    ),
  ]
    .join(' ')
    .toLowerCase();

  if (
    combined.includes('দোকান') ||
    combined.includes('ব্যবসা') ||
    combined.includes('বিশ্বাস') ||
    combined.includes('সুনাম') ||
    combined.includes('trust_meter') ||
    combined.includes('shop_storefront') ||
    combined.includes('handshake_deal') ||
    combined.includes('অফিস') ||
    combined.includes('office_meeting')
  ) {
    return {
      category: 'Education',
      categoryReason:
        'এই গল্পে ব্যবসা, বিশ্বাস, সততা ও বাস্তব জীবনমুখী শিক্ষা থাকায় YouTube-এ Education ক্যাটাগরি দর্শকদের কাছে ভালো রিচ ও উচ্চ ওয়াচ-টাইম আনতে সাহায্য করে। (বিকল্প হিসেবে People & Blogs-ও ব্যবহার করতে পারেন।)',
      themeLabelBn: 'জীবনমুখী শিক্ষা ও বিশ্বাস',
      themeTags: [
        'বাংলা মোটিভেশনাল গল্প',
        'ব্যবসা ও বিশ্বাস',
        'জীবনের গল্প',
        'Bangla story animation',
        'moral story Bangla',
        'Bangla cartoon explainer',
        'শিক্ষামূলক ভিডিও',
        'সততার গল্প',
      ],
      themeHashtags: [
        '#বাংলাগল্প',
        '#শিক্ষামূলক',
        '#মোটিভেশন',
        '#বিশ্বাস',
        '#এনিমেশন',
        '#জীবনেরগল্প',
      ],
      commentPrompt:
        'আপনার মতে একটি সম্পর্ক বা ব্যবসায় সবচেয়ে বড় শক্তি কোনটি—বিশ্বাস নাকি লাভ? আপনার মতামত কমেন্টে লিখে জানান!',
    };
  }

  if (
    combined.includes('science_lab') ||
    combined.includes('বিজ্ঞান') ||
    combined.includes('সোলার') ||
    combined.includes('গবেষণা') ||
    combined.includes('পড়াশোনা') ||
    combined.includes('পরীক্ষা') ||
    combined.includes('ফোকাস') ||
    combined.includes('study_room')
  ) {
    return {
      category: 'Education',
      categoryReason:
        'শিক্ষার্থী, পড়াশোনা, ফোকাস বা বিজ্ঞানভিত্তিক বিষয়বস্তু হওয়ায় Education ক্যাটাগরি সঠিক দর্শক (শিক্ষার্থী ও শেখায় আগ্রহী অডিয়েন্স) টার্গেট করতে সবচেয়ে কার্যকর।',
      themeLabelBn: 'শিক্ষা, ফোকাস ও জ্ঞান',
      themeTags: [
        'পড়াশোনায় মনোযোগ',
        'শিক্ষামূলক এনিমেশন',
        'Bangla educational video',
        'study motivation Bangla',
        'Bangla explainer animation',
        'সফল হওয়ার উপায়',
        'ছাত্রজীবন টিপস',
      ],
      themeHashtags: [
        '#শিক্ষামূলক',
        '#পড়াশোনা',
        '#মোটিভেশন',
        '#বাংলাএনিমেশন',
        '#সফলতা',
        '#ফোকাস',
      ],
      commentPrompt:
        'পড়াশোনা বা কাজের সময় ফোকাস ধরে রাখতে আপনার সবচেয়ে বড় বাধা কোনটি? কমেন্টে শেয়ার করুন!',
    };
  }

  if (
    combined.includes('গ্রাম') ||
    combined.includes('নদী') ||
    combined.includes('জমি') ||
    combined.includes('দলিল') ||
    combined.includes('village_field_river') ||
    combined.includes('rural_road_shops')
  ) {
    return {
      category: 'Entertainment',
      categoryReason:
        'গ্রামীণ আবহ, চরিত্র ও নাটকীয় গল্পের টুইস্ট থাকায় Entertainment (অথবা গল্পভিত্তিক চ্যানেলের জন্য People & Blogs) ক্যাটাগরিতে সর্বাধিক দর্শক এনগেজমেন্ট পাওয়া যায়।',
      themeLabelBn: 'গ্রামীণ নাটকীয় গল্প',
      themeTags: [
        'গ্রামের গল্প',
        'বাংলা কার্টুন গল্প',
        'Bangla moral story',
        'Bangla 2D animation',
        'গ্রামের জীবন',
        'নাটকীয় গল্প',
        'Bangla story video',
      ],
      themeHashtags: [
        '#বাংলাগল্প',
        '#গ্রামেরগল্প',
        '#কার্টুনগল্প',
        '#এনিমেশন',
        '#গল্পেরসমাহার',
      ],
      commentPrompt:
        'গল্পের কোন মুহূর্তটি আপনার সবচেয়ে বেশি ভালো লেগেছে? ১ থেকে ১০-এর মধ্যে এই গল্পকে কত দেবেন কমেন্টে জানান!',
    };
  }

  return {
    category: 'People & Blogs',
    categoryReason:
      'বাস্তব জীবন ও অনুপ্রেরণামূলক গল্প বলার ভঙ্গি হওয়ায় People & Blogs অথবা Education ক্যাটাগরি YouTube ও Facebook উভয় প্ল্যাটফর্মেই অর্গানিক ডিসকভারিতে সাহায্য করে।',
    themeLabelBn: 'গল্প ও অনুপ্রেরণা',
    themeTags: [
      'বাংলা গল্প',
      'এনিমেশন ভিডিও',
      'Bangla explainer',
      'Bangla animated story',
      'অনুপ্রেরণার গল্প',
      'Bangla storytelling',
      'শিক্ষণীয় গল্প',
    ],
    themeHashtags: ['#বাংলাগল্প', '#এনিমেশন', '#অনুপ্রেরণা', '#শিক্ষামূলক', '#বাংলাভিডিও'],
    commentPrompt:
      'এই ভিডিও থেকে আপনার সবচেয়ে পছন্দের শিক্ষা কোনটি ছিল? আপনার সুন্দর মতামত কমেন্টে লিখুন!',
  };
}

export function generateSeoPublishingPack(
  project: SceneDnaProject,
  options?: {
    customKeyword?: string;
    toneStyle?: SeoToneStyle;
  }
): SeoPublishingPack {
  const baseTitle = cleanTitleText(project.title || 'অনুপ্রেরণামূলক বাংলা গল্প');
  const customKw = (options?.customKeyword || '').trim();
  const tone = options?.toneStyle || 'storytelling';
  const theme = detectProjectTheme(project);
  const scenes = project.scenes || [];

  const firstLine = scenes[0]?.narration?.trim() || baseTitle;
  const lastLine = scenes[scenes.length - 1]?.narration?.trim() || '';
  const highlightPool = Array.from(
    new Set(
      scenes
        .flatMap((s) => [...(s.subtitleHighlightWords || []), s.topBadge || ''])
        .map((x) => x.trim())
        .filter((x) => x.length >= 2 && x.length <= 28)
    )
  );

  const kwSuffix = customKw ? ` | ${customKw}` : '';

  // 1. Titles
  let youtubeShortsTitle = '';
  let youtubeLongTitle = '';
  let facebookTitle = '';

  if (tone === 'viral_hook') {
    youtubeShortsTitle = `${baseTitle} — শেষের টুইস্ট মিস করবেন না! #Shorts`;
    youtubeLongTitle = `${baseTitle} | যে শিক্ষা সবার জানা উচিত${kwSuffix}`;
    facebookTitle = `একটি ছোট ঘটনা, কিন্তু গভীর শিক্ষা! ${baseTitle}`;
  } else if (tone === 'educational') {
    youtubeShortsTitle = `${baseTitle} — আসল শিক্ষা কী? #Shorts`;
    youtubeLongTitle = `${baseTitle} | ${theme.themeLabelBn}${kwSuffix} (2D Animation)`;
    facebookTitle = `${baseTitle} — ভিডিওটি থেকে আপনি কী শিখলেন?`;
  } else {
    youtubeShortsTitle = `${baseTitle} ✨ #Shorts`;
    youtubeLongTitle = `${baseTitle} — একটি অনুপ্রেরণামূলক বাংলা এনিমেশন গল্প${kwSuffix}`;
    facebookTitle = `${baseTitle} — হৃদয় ছুঁয়ে যাওয়া একটি ছোট্ট গল্প`;
  }

  if (youtubeShortsTitle.length > 95) {
    youtubeShortsTitle = `${baseTitle.slice(0, 68).trim()}... #Shorts`;
  }

  // 2. Comma-separated tags (strictly comma + space separated)
  const rawTags = [
    baseTitle,
    ...(customKw ? [customKw] : []),
    ...highlightPool.slice(0, 5),
    ...theme.themeTags,
    project.aspectRatio === '9:16' ? 'Bangla Shorts' : 'Bangla Video',
    'বাংলা এনিমেশন',
    'Bangla story',
  ];
  const dedupedTags: string[] = [];
  const seenTag = new Set<string>();
  for (const t of rawTags) {
    const clean = t.replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seenTag.has(key)) {
      seenTag.add(key);
      dedupedTags.push(clean);
    }
    if (dedupedTags.length >= 16) break;
  }
  const tagsCommaSeparated = dedupedTags.join(', ');

  // 3. Space-separated hashtags (strictly NO commas)
  const customHashtag = customKw ? toHashtagToken(customKw) : null;
  const keywordHashtags = highlightPool
    .slice(0, 4)
    .map((h) => toHashtagToken(h))
    .filter((h): h is string => Boolean(h));

  const hashtagCandidates = [
    ...(project.aspectRatio === '9:16' ? ['#Shorts', '#BanglaShorts', '#Reels'] : ['#BanglaStory', '#2DAnimation']),
    ...(customHashtag ? [customHashtag] : []),
    ...theme.themeHashtags,
    ...keywordHashtags,
    '#FacebookReels',
    '#YouTubeBangla',
  ];
  const dedupedHashtags: string[] = [];
  const seenHash = new Set<string>();
  for (const h of hashtagCandidates) {
    const cleanHash = h.replace(/,/g, '').trim();
    if (!cleanHash || cleanHash.length < 3) continue;
    const key = cleanHash.toLowerCase();
    if (!seenHash.has(key)) {
      seenHash.add(key);
      dedupedHashtags.push(cleanHash);
    }
    if (dedupedHashtags.length >= 11) break;
  }
  const hashtagsSpaceSeparated = dedupedHashtags.join(' ');

  // 4. Engaging Bangla Description
  const keyHighlightsLine =
    highlightPool.length > 0
      ? `\nমূল বিষয়সমূহ: ${highlightPool.slice(0, 6).join(' · ')}\n`
      : '';

  const storySummary =
    lastLine && lastLine !== firstLine
      ? `${firstLine}\n${lastLine}`
      : firstLine;

  const description = `${baseTitle}${customKw ? ` (${customKw})` : ''}

${storySummary}
${keyHighlightsLine}
এই ২ডি ভেক্টর এনিমেশন গল্পটি আপনার ভালো লাগলে লাইক দিন, আপনার মতামত কমেন্টে জানান এবং প্রিয়জনদের সাথে শেয়ার করুন। প্রতিদিন নতুন শিক্ষামূলক ও জীবনমুখী বাংলা গল্প পেতে চ্যানেলটি সাবস্ক্রাইব ও পেজটি ফলো করে পাশে থাকুন!

${hashtagsSpaceSeparated}`;

  return {
    youtubeShortsTitle,
    youtubeLongTitle,
    facebookTitle,
    tagsCommaSeparated,
    hashtagsSpaceSeparated,
    description,
    youtubeCategory: theme.category,
    youtubeCategoryReason: theme.categoryReason,
    pinnedComment: theme.commentPrompt,
  };
}
