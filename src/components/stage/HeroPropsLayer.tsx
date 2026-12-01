import React from 'react';
import {
  AspectRatio,
  HeroPropItem,
  ShotType,
} from '../../types/sceneDna';
import { clamp01, springPop } from '../../utils/cameraMath';

interface HeroPropsLayerProps {
  heroProps: HeroPropItem[];
  shotType: ShotType;
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  progress: number;
  timeSec: number;
  sceneContext?: string;
}

function wrapPropText(text: string, maxChars: number): string[] {
  const clean = (text || '').trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const candidate = cur ? `${cur} ${w}` : w;
    if (candidate.length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = candidate;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 2);
}

export function resolvePropAnchor(
  prop: HeroPropItem,
  shotType: ShotType,
  aspectRatio: AspectRatio,
  width: number,
  height: number,
  slotIndex = 0
): { x: number; y: number; scale: number } {
  const isVertical = aspectRatio === '9:16';
  const isSquare = aspectRatio === '1:1';
  const isSmallBadge =
    prop.type === 'status_badge' ||
    prop.type === 'speech_bubble' ||
    prop.type === 'sfx_visual_cue';
  const closeupBoost =
    (shotType === 'prop_closeup' || shotType === 'map_overview') && !isSmallBadge
      ? isVertical
        ? 1.18
        : 1.24
      : 1.0;

  let baseX = width * 0.74;
  let baseY = isVertical ? height * 0.43 : height * 0.44;
  let scale = closeupBoost * (isSquare ? 0.9 : 0.96);

  switch (prop.position) {
    case 'center':
      baseX = width * 0.5;
      baseY = isVertical ? height * 0.43 : height * 0.43;
      scale = closeupBoost * (isVertical ? 1.04 : 1.06);
      break;
    case 'top_center':
      baseX = width * 0.5;
      baseY = isVertical ? height * 0.21 : height * 0.22;
      scale = closeupBoost * 0.92;
      break;
    case 'top_left':
      baseX = isVertical ? width * 0.25 : width * 0.21;
      baseY = isVertical ? height * 0.225 : height * 0.235;
      scale = closeupBoost * 0.9;
      break;
    case 'top_right':
      baseX = isVertical ? width * 0.75 : width * 0.79;
      baseY = isVertical ? height * 0.225 : height * 0.235;
      scale = closeupBoost * 0.9;
      break;
    case 'left':
      baseX = isVertical ? width * 0.27 : width * 0.24;
      baseY = isVertical ? height * 0.43 : height * 0.44;
      scale = closeupBoost * (isSquare ? 0.88 : 0.95);
      break;
    case 'bottom_center':
      baseX = width * 0.5;
      baseY = isVertical ? height * 0.59 : height * 0.57;
      scale = closeupBoost * 0.92;
      break;
    case 'right':
    default:
      baseX = isVertical ? width * 0.73 : width * 0.76;
      baseY = isVertical ? height * 0.43 : height * 0.44;
      scale = closeupBoost * (isSquare ? 0.88 : 0.95);
      break;
  }

  // Keep speech bubbles comfortably clear of character heads and top HUD badge
  if (prop.type === 'speech_bubble') {
    baseY = Math.min(baseY, isVertical ? height * 0.235 : height * 0.24);
  }

  // De-conflict multiple props assigned to the exact same position slot
  if (slotIndex > 0) {
    baseY += slotIndex * (isVertical ? 148 : 116);
  }

  return { x: baseX, y: baseY, scale };
}

export const HeroPropsLayer: React.FC<HeroPropsLayerProps> = ({
  heroProps,
  shotType,
  aspectRatio,
  width,
  height,
  progress,
  timeSec,
  sceneContext = '',
}) => {
  if (!heroProps || heroProps.length === 0) return null;

  const stroke = '#1e1b18';
  const font = "'Hind Siliguri', 'Noto Sans Bengali', sans-serif";
  const slotCounts: Record<string, number> = {};

  return (
    <g>
      {heroProps.map((prop, idx) => {
        const posKey = prop.position || 'right';
        const slotIdx = slotCounts[posKey] || 0;
        slotCounts[posKey] = slotIdx + 1;

        const anchor = resolvePropAnchor(prop, shotType, aspectRatio, width, height, slotIdx);
        const staggerStart = Math.min(0.08, idx * 0.04);
        const localT = clamp01((progress - staggerStart) / 0.16);
        const popScale = 0.72 + 0.28 * Math.max(0.01, springPop(localT));
        const floatY = Math.sin(timeSec * 2.2 + idx * 1.35) * 3.5;

        const renderTrustMeter = () => {
          const isDanger = prop.variant === 'danger';
          const isWarning = prop.variant === 'warning';
          const targetAngle = isDanger ? -58 : isWarning ? 6 : 64;
          const needleDeg = -75 + (targetAngle + 75) * clamp01(progress * 3.2);
          const meterLabel = (prop.label || (isDanger ? 'বিশ্বাস কমছে' : 'বিশ্বাস ও সুনাম')).slice(0, 18);
          const meterSub = (prop.sublabel || (isDanger ? 'সতর্কতা' : '১০০% আস্থা')).slice(0, 18);
          return (
            <g>
              <rect x={-142} y={-106} width={284} height={212} rx={20} fill="#ffffff" stroke={stroke} strokeWidth={4} />
              {/* Semicircular gauge track */}
              <path d="M -92 18 A 92 92 0 0 1 -36 -66" fill="none" stroke="#ef4444" strokeWidth={20} strokeLinecap="round" />
              <path d="M -28 -70 A 92 92 0 0 1 28 -70" fill="none" stroke="#f59e0b" strokeWidth={20} />
              <path d="M 36 -66 A 92 92 0 0 1 92 18" fill="none" stroke="#16a34a" strokeWidth={20} strokeLinecap="round" />
              {/* Inner dial */}
              <path d="M -68 18 A 68 68 0 0 1 68 18 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth={2.5} />
              {/* Needle */}
              <g transform={`translate(0, 18) rotate(${needleDeg})`}>
                <polygon points="-6,0 6,0 0,-74" fill="#0f172a" stroke={stroke} strokeWidth={1.5} />
              </g>
              <circle cx={0} cy={18} r={12} fill="#0284c7" stroke={stroke} strokeWidth={3} />
              {/* Label pill */}
              <rect x={-114} y={40} width={228} height={50} rx={12} fill={isDanger ? '#fee2e2' : '#dcfce7'} stroke={stroke} strokeWidth={2.5} />
              <text x={0} y={64} textAnchor="middle" fontSize="20" fontWeight="800" fill={isDanger ? '#b91c1c' : '#166534'} fontFamily={font}>
                {meterLabel}
              </text>
              <text x={0} y={83} textAnchor="middle" fontSize="13" fontWeight="700" fill="#475569" fontFamily={font}>
                {meterSub}
              </text>
            </g>
          );
        };

        const renderShopStorefront = () => {
          const shopTitle = (prop.label || 'বিশ্বস্ত দোকান').slice(0, 18);
          return (
            <g>
              {/* Building base */}
              <rect x={-136} y={-68} width={272} height={176} rx={12} fill="#fef3c7" stroke={stroke} strokeWidth={4} />
              {/* Striped Awning */}
              <polygon points="-150,-64 150,-64 134,-104 -134,-104" fill="#ea580c" stroke={stroke} strokeWidth={4} strokeLinejoin="round" />
              {[-90, -30, 30, 90].map((ax, aIdx) => (
                <rect key={aIdx} x={ax - 15} y={-100} width={30} height={34} fill="#fef08a" opacity={0.9} />
              ))}
              {/* Signboard */}
              <rect x={-106} y={-138} width={212} height={36} rx={8} fill="#0f172a" stroke={stroke} strokeWidth={3} />
              <text x={0} y={-114} textAnchor="middle" fontSize="19" fontWeight="800" fill="#fde047" fontFamily={font}>
                {shopTitle}
              </text>
              {/* Display Window & Shelves */}
              <rect x={-112} y={-44} width={142} height={92} rx={8} fill="#e0f2fe" stroke={stroke} strokeWidth={3.5} />
              <line x1={-108} y1={-4} x2={26} y2={-4} stroke="#94a3b8" strokeWidth={3} />
              {/* Goods Jars/Boxes */}
              <rect x={-96} y={-32} width={24} height={26} rx={4} fill="#ef4444" stroke={stroke} strokeWidth={2} />
              <rect x={-64} y={-34} width={26} height={28} rx={4} fill="#22c55e" stroke={stroke} strokeWidth={2} />
              <rect x={-28} y={-30} width={28} height={24} rx={4} fill="#f59e0b" stroke={stroke} strokeWidth={2} />
              <rect x={-94} y={8} width={30} height={32} rx={5} fill="#0284c7" stroke={stroke} strokeWidth={2} />
              <rect x={-52} y={12} width={34} height={28} rx={5} fill="#fb7185" stroke={stroke} strokeWidth={2} />
              {/* Shop Door & Open Badge */}
              <rect x={46} y={-44} width={66} height={146} rx={6} fill="#92400e" stroke={stroke} strokeWidth={3.5} />
              <rect x={54} y={-32} width={50} height={54} rx={4} fill="#bae6fd" stroke={stroke} strokeWidth={2.5} />
              <rect x={58} y={-14} width={42} height={22} rx={6} fill="#16a34a" stroke={stroke} strokeWidth={2} />
              <text x={79} y={1} textAnchor="middle" fontSize="13" fontWeight="800" fill="#ffffff" fontFamily={font}>
                খোলা
              </text>
              {/* Counter / Step */}
              <rect x={-144} y={98} width={288} height={20} rx={6} fill="#78350f" stroke={stroke} strokeWidth={3.5} />
            </g>
          );
        };

        const renderHandshakeDeal = () => {
          const dealLabel = (prop.label || 'বিশ্বাস ও চুক্তি').slice(0, 18);
          return (
            <g>
              <circle cx={0} cy={-10} r={104} fill="#fef9c3" stroke={stroke} strokeWidth={4.5} />
              <circle cx={0} cy={-10} r={86} fill="#ffffff" stroke="#f59e0b" strokeWidth={3} strokeDasharray="8 6" />
              {/* Stylized Two-Tone Handshake */}
              <g transform="translate(0, -14)">
                <rect x={-74} y={-18} width={44} height={34} rx={6} fill="#0284c7" stroke={stroke} strokeWidth={3} transform="rotate(-14 -52 0)" />
                <rect x={30} y={-18} width={44} height={34} rx={6} fill="#16a34a" stroke={stroke} strokeWidth={3} transform="rotate(14 52 0)" />
                <path d="M -38 -12 C -16 -28, 12 -26, 34 -8 L 22 20 C 4 30, -16 28, -34 14 Z" fill="#fdba74" stroke={stroke} strokeWidth={3.5} strokeLinejoin="round" />
                <path d="M -14 2 L 6 18 M -4 -6 L 16 10 M 6 -12 L 22 2" stroke={stroke} strokeWidth={3} strokeLinecap="round" />
              </g>
              <rect x={-112} y={66} width={224} height={44} rx={12} fill="#0f172a" stroke="#fbbf24" strokeWidth={3} />
              <text x={0} y={94} textAnchor="middle" fontSize="19" fontWeight="800" fill="#f8fafc" fontFamily={font}>
                {dealLabel}
              </text>
            </g>
          );
        };

        const renderBalanceScale = () => {
          const tilt = prop.variant === 'warning' ? -7 : prop.variant === 'danger' ? 8 : Math.sin(timeSec * 2) * 3;
          const label = (prop.label || 'সততা ও ন্যায্যতা').slice(0, 18);
          return (
            <g>
              <rect x={-130} y={-106} width={260} height={212} rx={20} fill="#ffffff" stroke={stroke} strokeWidth={4} />
              {/* Pillar & Base */}
              <rect x={-54} y={46} width={108} height={16} rx={6} fill="#334155" stroke={stroke} strokeWidth={3} />
              <rect x={-7} y={-64} width={14} height={110} fill="#475569" stroke={stroke} strokeWidth={3} />
              <circle cx={0} cy={-64} r={10} fill="#f59e0b" stroke={stroke} strokeWidth={3} />
              {/* Tilting Beam */}
              <g transform={`translate(0, -64) rotate(${tilt})`}>
                <line x1={-76} y1={0} x2={76} y2={0} stroke={stroke} strokeWidth={6} strokeLinecap="round" />
                <line x1={-76} y1={0} x2={-92} y2={54} stroke="#64748b" strokeWidth={2.5} />
                <line x1={-76} y1={0} x2={-60} y2={54} stroke="#64748b" strokeWidth={2.5} />
                <path d="M -98 54 Q -76 74 -54 54 Z" fill="#38bdf8" stroke={stroke} strokeWidth={3} />
                <line x1={76} y1={0} x2={60} y2={54} stroke="#64748b" strokeWidth={2.5} />
                <line x1={76} y1={0} x2={92} y2={54} stroke="#64748b" strokeWidth={2.5} />
                <path d="M 54 54 Q 76 74 98 54 Z" fill="#22c55e" stroke={stroke} strokeWidth={3} />
              </g>
              <text x={0} y={90} textAnchor="middle" fontSize="19" fontWeight="800" fill="#0f172a" fontFamily={font}>
                {label}
              </text>
            </g>
          );
        };

        const renderShieldGuarantee = () => {
          const label = (prop.label || 'বিশ্বস্ত গ্যারান্টি').slice(0, 18);
          return (
            <g>
              <path
                d="M 0 -106 L 94 -68 L 84 18 C 76 72, 34 104, 0 118 C -34 104, -76 72, -84 18 L -94 -68 Z"
                fill="#16a34a"
                stroke={stroke}
                strokeWidth={4.5}
                strokeLinejoin="round"
              />
              <path
                d="M 0 -84 L 72 -54 L 64 14 C 58 56, 26 82, 0 94 C -26 82, -58 56, -64 14 L -72 -54 Z"
                fill="#dcfce7"
                stroke="#15803d"
                strokeWidth={2.5}
              />
              <path d="M -28 2 L -6 24 L 34 -22" fill="none" stroke="#15803d" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
              <rect x={-106} y={76} width={212} height={42} rx={12} fill="#0f172a" stroke="#fbbf24" strokeWidth={3} />
              <text x={0} y={103} textAnchor="middle" fontSize="18" fontWeight="800" fill="#fde047" fontFamily={font}>
                {label}
              </text>
            </g>
          );
        };

        const renderPropGraphic = () => {
          switch (prop.type) {
            case 'smartphone_notifications': {
              const isSilent = prop.variant === 'silent';
              const items = prop.items && prop.items.length > 0 ? prop.items : ['নতুন নোটিফিকেশন'];
              const shake = !isSilent && progress < 0.6 ? Math.sin(timeSec * 28) * 3 : 0;
              return (
                <g transform={`rotate(${shake})`}>
                  <rect x={-96} y={-160} width={192} height={320} rx={26} fill="#0f172a" stroke={stroke} strokeWidth={4} />
                  <rect x={-82} y={-142} width={164} height={284} rx={18} fill={isSilent ? '#1e293b' : '#f8fafc'} />
                  <rect x={-26} y={-132} width={52} height={8} rx={4} fill="#334155" />

                  {isSilent ? (
                    <g>
                      <circle cx={0} cy={-38} r={34} fill="#0284c7" stroke={stroke} strokeWidth={3} />
                      <path d="M -12 -46 L 12 -46 L 16 -24 L -16 -24 Z" fill="#ffffff" />
                      <line x1={-20} y1={-16} x2={20} y2={-58} stroke="#fb7185" strokeWidth={5} strokeLinecap="round" />
                      <text x={0} y={24} textAnchor="middle" fontSize="20" fontWeight="700" fill="#e2e8f0" fontFamily={font}>
                        Silent Mode
                      </text>
                      <rect x={-68} y={44} width={136} height={54} rx={10} fill="#334155" />
                      <text x={0} y={76} textAnchor="middle" fontSize="16" fontWeight="600" fill="#94a3b8" fontFamily={font}>
                        {items[0].slice(0, 18)}
                      </text>
                    </g>
                  ) : (
                    <g>
                      <circle cx={68} cy={-134} r={22} fill="#ef4444" stroke={stroke} strokeWidth={3} />
                      <text x={68} y={-127} textAnchor="middle" fontSize="20" fontWeight="800" fill="#ffffff" fontFamily={font}>
                        9+
                      </text>
                      {items.slice(0, 3).map((txt, nIdx) => (
                        <g key={nIdx} transform={`translate(0, ${-84 + nIdx * 76})`}>
                          <rect x={-70} y={-24} width={140} height={60} rx={12} fill={nIdx === 0 ? '#fee2e2' : '#e0f2fe'} stroke={stroke} strokeWidth={2.5} />
                          <circle cx={-48} cy={6} r={11} fill={nIdx === 0 ? '#ef4444' : '#0284c7'} />
                          <text x={-28} y={12} fontSize="15" fontWeight="700" fill="#0f172a" fontFamily={font}>
                            {txt.slice(0, 14)}
                          </text>
                        </g>
                      ))}
                    </g>
                  )}
                </g>
              );
            }

            case 'flip_calendar': {
              const title = prop.label || 'দিন ৭';
              const flipBend = progress < 0.45 ? Math.sin(progress * Math.PI * 2.2) * 8 : 0;
              return (
                <g>
                  <rect x={-94} y={-88} width={188} height={184} rx={16} fill="#ffffff" stroke={stroke} strokeWidth={4} />
                  <path d="M -94 -46 Q 0 -46 94 -46 L 94 -72 Q 94 -88 78 -88 L -78 -88 Q -94 -88 -94 -72 Z" fill="#e11d48" stroke={stroke} strokeWidth={4} />
                  {[-54, 0, 54].map((rx) => (
                    <rect key={rx} x={rx - 7} y={-102} width={14} height={28} rx={7} fill="#cbd5e1" stroke={stroke} strokeWidth={3} />
                  ))}
                  <g transform={`skewX(${flipBend})`}>
                    <text x={0} y={24} textAnchor="middle" fontSize={title.length > 8 ? '32' : '42'} fontWeight="800" fill="#0f172a" fontFamily={font}>
                      {title.slice(0, 12)}
                    </text>
                    {prop.sublabel && (
                      <text x={0} y={64} textAnchor="middle" fontSize="18" fontWeight="600" fill="#475569" fontFamily={font}>
                        {prop.sublabel.slice(0, 16)}
                      </text>
                    )}
                  </g>
                </g>
              );
            }

            case 'wall_clock': {
              const secAngle = (timeSec * 48) % 360;
              const minAngle = (timeSec * 12 + 45) % 360;
              return (
                <g>
                  <circle cx={0} cy={0} r={96} fill="#1e293b" stroke={stroke} strokeWidth={4.5} />
                  <circle cx={0} cy={0} r={80} fill="#ffffff" stroke={stroke} strokeWidth={3} />
                  {[0, 90, 180, 270].map((deg) => (
                    <line
                      key={deg}
                      x1={0}
                      y1={-72}
                      x2={0}
                      y2={-58}
                      stroke="#1e1b18"
                      strokeWidth={4}
                      strokeLinecap="round"
                      transform={`rotate(${deg})`}
                    />
                  ))}
                  <line x1={0} y1={6} x2={0} y2={-48} stroke="#0f172a" strokeWidth={5.5} strokeLinecap="round" transform={`rotate(${minAngle})`} />
                  <line x1={0} y1={10} x2={0} y2={-62} stroke="#e11d48" strokeWidth={3} strokeLinecap="round" transform={`rotate(${secAngle})`} />
                  <circle cx={0} cy={0} r={7} fill="#e11d48" stroke={stroke} strokeWidth={2} />
                  {prop.label && (
                    <g transform="translate(0, 118)">
                      <rect x={-78} y={-18} width={156} height={36} rx={10} fill="#0f172a" stroke={stroke} strokeWidth={2.5} />
                      <text x={0} y={6} textAnchor="middle" fontSize="18" fontWeight="700" fill="#fde047" fontFamily={font}>
                        {prop.label.slice(0, 16)}
                      </text>
                    </g>
                  )}
                </g>
              );
            }

            case 'notebook_tally': {
              const items = prop.items && prop.items.length > 0 ? prop.items : ['লক্ষ্য ১', 'লক্ষ্য ২'];
              const crossFrac = clamp01((progress - 0.22) / 0.55);
              return (
                <g>
                  <rect x={-126} y={-124} width={252} height={248} rx={14} fill="#fefce8" stroke={stroke} strokeWidth={4} />
                  {[-88, -44, 0, 44, 88].map((ry) => (
                    <circle key={ry} cx={-110} cy={ry} r={7} fill="#94a3b8" stroke={stroke} strokeWidth={2} />
                  ))}
                  <text x={8} y={-82} textAnchor="middle" fontSize="22" fontWeight="800" fill="#0f172a" fontFamily={font}>
                    {(prop.label || 'ট্যালি তালিকা').slice(0, 16)}
                  </text>
                  <line x1={-88} y1={-66} x2={106} y2={-66} stroke="#cbd5e1" strokeWidth={3} />

                  <g transform="translate(-76, -34)" stroke="#0284c7" strokeWidth={4} strokeLinecap="round">
                    {[0, 14, 28, 42].map((tx) => (
                      <line key={tx} x1={tx} y1={-16} x2={tx} y2={12} />
                    ))}
                    <line x1={-6} y1={8} x2={48} y2={-12} stroke="#16a34a" strokeWidth={4.5} />
                  </g>

                  {items.slice(0, 3).map((item, iIdx) => {
                    const rowY = 12 + iIdx * 42;
                    return (
                      <g key={iIdx} transform={`translate(0, ${rowY})`}>
                        <rect x={-86} y={-14} width={22} height={22} rx={4} fill="#dcfce7" stroke="#16a34a" strokeWidth={2.5} />
                        {crossFrac > 0.25 && (
                          <path d="M -82 -3 L -76 4 L -68 -10" fill="none" stroke="#16a34a" strokeWidth={3.5} strokeLinecap="round" />
                        )}
                        <text x={-54} y={4} fontSize="17" fontWeight="600" fill="#1e293b" fontFamily={font}>
                          {item.slice(0, 16)}
                        </text>
                        <line
                          x1={-54}
                          y1={-2}
                          x2={-54 + 148 * crossFrac}
                          y2={-2}
                          stroke="#16a34a"
                          strokeWidth={3}
                          strokeLinecap="round"
                        />
                      </g>
                    );
                  })}

                  <g transform={`translate(${40 + Math.sin(timeSec * 8) * 18}, ${34 + crossFrac * 36}) rotate(-28)`}>
                    <rect x={-8} y={-48} width={16} height={54} rx={2} fill="#facc15" stroke={stroke} strokeWidth={2.5} />
                    <polygon points="-8,6 8,6 0,22" fill="#fed7aa" stroke={stroke} strokeWidth={2.5} />
                  </g>
                </g>
              );
            }

            case 'land_deed': {
              const stampDrop = clamp01((progress - 0.2) / 0.35);
              const stampScale = 1.65 - 0.65 * springPop(stampDrop);
              return (
                <g>
                  <rect x={-136} y={-152} width={272} height={304} rx={10} fill="#fef3c7" stroke={stroke} strokeWidth={4} />
                  <rect x={-118} y={-134} width={236} height={268} rx={6} fill="none" stroke="#b45309" strokeWidth={2.5} strokeDasharray="8 5" />
                  <text x={0} y={-92} textAnchor="middle" fontSize="25" fontWeight="800" fill="#78350f" fontFamily={font}>
                    {(prop.label || 'জমির দলিল').slice(0, 16)}
                  </text>
                  {[-46, -18, 10, 38].map((ly) => (
                    <line key={ly} x1={-96} y1={ly} x2={96} y2={ly} stroke="#92400e" strokeOpacity={0.45} strokeWidth={4} strokeLinecap="round" />
                  ))}
                  <g
                    transform={`translate(18, 86) rotate(-10) scale(${stampDrop > 0.05 ? stampScale : 0.01})`}
                    opacity={stampDrop > 0.05 ? 1 : 0}
                  >
                    <rect x={-96} y={-28} width={192} height={56} rx={8} fill="#fee2e2" fillOpacity={0.94} stroke="#dc2626" strokeWidth={4.5} />
                    <text x={0} y={8} textAnchor="middle" fontSize="20" fontWeight="800" fill="#b91c1c" fontFamily={font}>
                      {(prop.sublabel || 'সজীবের নামেই').slice(0, 16)}
                    </text>
                  </g>
                </g>
              );
            }

            case 'map_plot': {
              return (
                <g>
                  <rect x={-195} y={-135} width={390} height={270} rx={18} fill="#4ade80" stroke={stroke} strokeWidth={4.5} />
                  <path
                    d="M -20 -135 C 20 -35, 95 25, 195 45 L 195 -135 Z"
                    fill="#0ea5e9"
                    stroke={stroke}
                    strokeWidth={3.5}
                  />
                  <polygon
                    points="-135,-55 15,-65 45,75 -115,85"
                    fill="#fde68a"
                    stroke="#d97706"
                    strokeWidth={4}
                    strokeDasharray="10 6"
                  />
                  <g transform={`translate(-44, ${-10 + Math.sin(timeSec * 4) * 5})`}>
                    <path d="M 0 32 C -22 6, -24 -28, 0 -28 C 24 -28, 22 6, 0 32 Z" fill="#ef4444" stroke={stroke} strokeWidth={3} />
                    <circle cx={0} cy={-8} r={8} fill="#ffffff" />
                  </g>
                  <rect x={-172} y={82} width={344} height={42} rx={10} fill="#0f172a" opacity={0.92} />
                  <text x={0} y={109} textAnchor="middle" fontSize="18" fontWeight="700" fill="#fde047" fontFamily={font}>
                    {(prop.label || 'নদীর চর ও জমি').slice(0, 26)}
                  </text>
                </g>
              );
            }

            case 'milestone_badge': {
              const title = (prop.label || '২০৩৭').slice(0, 10);
              return (
                <g>
                  <rect x={-118} y={-76} width={236} height={152} rx={24} fill="#0f172a" stroke="#facc15" strokeWidth={5} />
                  <text x={0} y={8} textAnchor="middle" fontSize={title.length > 6 ? '44' : '56'} fontWeight="900" fill="#fde047" fontFamily={font}>
                    {title}
                  </text>
                  {prop.sublabel && (
                    <text x={0} y={48} textAnchor="middle" fontSize="20" fontWeight="700" fill="#e2e8f0" fontFamily={font}>
                      {prop.sublabel.slice(0, 18)}
                    </text>
                  )}
                </g>
              );
            }

            case 'magnifying_glass': {
              const orbitX = Math.cos(timeSec * 2.5) * 14;
              const orbitY = Math.sin(timeSec * 2.5) * 10;
              return (
                <g transform={`translate(${orbitX}, ${orbitY})`}>
                  <line x1={38} y1={38} x2={106} y2={106} stroke="#78350f" strokeWidth={18} strokeLinecap="round" />
                  <line x1={38} y1={38} x2={106} y2={106} stroke={stroke} strokeWidth={4} strokeLinecap="round" />
                  <circle cx={0} cy={0} r={62} fill="#bae6fd" fillOpacity={0.55} stroke={stroke} strokeWidth={8} />
                  <path d="M -28 -26 Q -10 -40 16 -30" fill="none" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" />
                  {prop.label && (
                    <g transform="translate(0, 130)">
                      <rect x={-78} y={-18} width={156} height={34} rx={8} fill="#ffffff" fillOpacity={0.92} stroke={stroke} strokeWidth={2.5} />
                      <text x={0} y={5} textAnchor="middle" fontSize="18" fontWeight="700" fill="#0f172a" fontFamily={font}>
                        {prop.label.slice(0, 16)}
                      </text>
                    </g>
                  )}
                </g>
              );
            }

            case 'trust_meter':
              return renderTrustMeter();

            case 'shop_storefront':
              return renderShopStorefront();

            case 'handshake_deal':
              return renderHandshakeDeal();

            case 'balance_scale':
              return renderBalanceScale();

            case 'shield_guarantee':
              return renderShieldGuarantee();

            case 'equipment_panels': {
              const ctxText = `${prop.label || ''} ${prop.sublabel || ''} ${(prop.items || []).join(' ')} ${sceneContext}`.toLowerCase();
              const isSolarTech =
                ctxText.includes('সোলার') ||
                ctxText.includes('solar') ||
                ctxText.includes('প্যানেল') ||
                ctxText.includes('বিদ্যুৎ') ||
                ctxText.includes('যন্ত্র') ||
                ctxText.includes('energy') ||
                ctxText.includes('হাব');
              const isTrust =
                ctxText.includes('বিশ্বাস') ||
                ctxText.includes('সুনাম') ||
                ctxText.includes('সততা') ||
                ctxText.includes('আস্থা') ||
                ctxText.includes('trust') ||
                ctxText.includes('goodwill');
              const isShop =
                ctxText.includes('দোকান') ||
                ctxText.includes('স্টোর') ||
                ctxText.includes('ব্যবসা') ||
                ctxText.includes('পণ্য') ||
                ctxText.includes('shop') ||
                ctxText.includes('store') ||
                ctxText.includes('বিক্রি');

              if (isTrust) return renderTrustMeter();
              if (isShop) return renderShopStorefront();
              if (!isSolarTech) {
                return renderHandshakeDeal();
              }

              return (
                <g>
                  <rect x={-140} y={-90} width={280} height={180} rx={16} fill="#ffffff" stroke={stroke} strokeWidth={4} />
                  <polygon points="-104,-40 104,-40 120,42 -120,42" fill="#0284c7" stroke={stroke} strokeWidth={3.5} />
                  <line x1={-52} y1={-40} x2={-60} y2={42} stroke="#bae6fd" strokeWidth={3} />
                  <line x1={0} y1={-40} x2={0} y2={42} stroke="#bae6fd" strokeWidth={3} />
                  <line x1={52} y1={-40} x2={60} y2={42} stroke="#bae6fd" strokeWidth={3} />
                  <line x1={-112} y1={0} x2={112} y2={0} stroke="#bae6fd" strokeWidth={3} />
                  <rect x={-14} y={42} width={28} height={24} fill="#334155" stroke={stroke} strokeWidth={3} />
                  <text x={0} y={-56} textAnchor="middle" fontSize="20" fontWeight="800" fill="#0f172a" fontFamily={font}>
                    {(prop.label || 'সোলার হাব').slice(0, 18)}
                  </text>
                </g>
              );
            }

            case 'speech_bubble': {
              const bubbleLines = wrapPropText(prop.label || 'কথা!', 19);
              const maxLen = bubbleLines.reduce((m, l) => Math.max(m, l.length), 6);
              const bubbleW = Math.min(360, Math.max(210, maxLen * 15.5 + 56));
              const bubbleH = bubbleLines.length > 1 ? 104 : 84;
              const isDanger = prop.variant === 'danger';
              const tailFlip = prop.position === 'top_right' || prop.position === 'right';
              return (
                <g>
                  <rect
                    x={-bubbleW / 2}
                    y={-bubbleH / 2}
                    width={bubbleW}
                    height={bubbleH}
                    rx={24}
                    fill={isDanger ? '#fee2e2' : '#ffffff'}
                    stroke={stroke}
                    strokeWidth={4}
                  />
                  <polygon
                    points={tailFlip ? `12,${bubbleH / 2} 44,${bubbleH / 2} 18,${bubbleH / 2 + 28}` : `-28,${bubbleH / 2} 6,${bubbleH / 2} -18,${bubbleH / 2 + 28}`}
                    fill={isDanger ? '#fee2e2' : '#ffffff'}
                    stroke={stroke}
                    strokeWidth={4}
                    strokeLinejoin="round"
                  />
                  {bubbleLines.map((ln, lIdx) => (
                    <text
                      key={lIdx}
                      x={0}
                      y={bubbleLines.length > 1 ? -8 + lIdx * 30 : 8}
                      textAnchor="middle"
                      fontSize={bubbleLines.length > 1 ? '21' : '24'}
                      fontWeight="800"
                      fill={isDanger ? '#b91c1c' : '#0f172a'}
                      fontFamily={font}
                    >
                      {ln}
                    </text>
                  ))}
                </g>
              );
            }

            case 'sfx_visual_cue': {
              return (
                <g>
                  <polygon
                    points="-110,0 -82,-38 -20,-42 18,-62 56,-34 114,-18 92,28 52,52 -16,44 -76,48"
                    fill="#fde047"
                    stroke={stroke}
                    strokeWidth={4}
                    strokeLinejoin="round"
                  />
                  <text x={0} y={8} textAnchor="middle" fontSize="25" fontWeight="900" fill="#1e1b18" fontFamily={font}>
                    {(prop.label || 'POP!').slice(0, 14)}
                  </text>
                </g>
              );
            }

            case 'status_badge':
            default: {
              const bg =
                prop.variant === 'danger'
                  ? '#e11d48'
                  : prop.variant === 'success'
                  ? '#16a34a'
                  : prop.variant === 'warning'
                  ? '#f59e0b'
                  : '#0284c7';
              const textColor = prop.variant === 'warning' ? '#1e1b18' : '#ffffff';
              const text = (prop.label || 'তথ্য').slice(0, 16);
              const badgeW = Math.min(280, Math.max(164, text.length * 17 + 52));
              return (
                <g transform="rotate(-3)">
                  <rect
                    x={-badgeW / 2}
                    y={-34}
                    width={badgeW}
                    height={68}
                    rx={18}
                    fill={bg}
                    stroke={stroke}
                    strokeWidth={4}
                  />
                  <text
                    x={0}
                    y={9}
                    textAnchor="middle"
                    fontSize={text.length > 11 ? '24' : '28'}
                    fontWeight="800"
                    fill={textColor}
                    fontFamily={font}
                  >
                    {text}
                  </text>
                  {prop.crossed && (
                    <line
                      x1={-badgeW / 2 + 18}
                      y1={0}
                      x2={badgeW / 2 - 18}
                      y2={0}
                      stroke="#ffffff"
                      strokeWidth={5}
                      strokeLinecap="round"
                    />
                  )}
                </g>
              );
            }
          }
        };

        return (
          <g
            key={`${prop.type}-${idx}`}
            transform={`translate(${anchor.x}, ${anchor.y + floatY}) scale(${anchor.scale * popScale})`}
          >
            {renderPropGraphic()}
          </g>
        );
      })}
    </g>
  );
};
