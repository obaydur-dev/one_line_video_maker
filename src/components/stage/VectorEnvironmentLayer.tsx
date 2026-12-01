import React from 'react';
import { VectorEnvironment } from '../../types/sceneDna';

interface VectorEnvironmentLayerProps {
  environment: VectorEnvironment;
  width: number;
  height: number;
  timeSec: number;
  blurBackground?: boolean;
  disableHeavyFilters?: boolean;
}

export const VectorEnvironmentLayer: React.FC<VectorEnvironmentLayerProps> = ({
  environment,
  width,
  height,
  timeSec,
  blurBackground = false,
  disableHeavyFilters = false,
}) => {
  const driftA = Math.sin(timeSec * 0.45) * 18;
  const driftB = Math.cos(timeSec * 0.35) * 24;
  const shimmer = Math.sin(timeSec * 2.1) * 10;
  const sunRotate = (timeSec * 12) % 360;
  const isVertical = height > width;
  const horizonY = isVertical ? height * 0.56 : height * 0.62;

  const useSvgBlur = blurBackground && !disableHeavyFilters;
  const useLightScrim = blurBackground && disableHeavyFilters;
  const filterAttr = useSvgBlur ? 'url(#stage-bg-soft-blur)' : undefined;
  const isDarkEnv = environment === 'study_room_night';

  return (
    <g filter={filterAttr}>
      {/* Background Gradients & Blur Filter */}
      <defs>
        <filter id="stage-bg-soft-blur" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
        <linearGradient id="sky-day-village" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="65%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#fef9c3" />
        </linearGradient>
        <linearGradient id="sky-city" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#93c5fd" />
          <stop offset="70%" stopColor="#dbeafe" />
          <stop offset="100%" stopColor="#fef3c7" />
        </linearGradient>
        <linearGradient id="river-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="50%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id="room-day-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
        <linearGradient id="room-night-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <radialGradient id="lamp-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.45" />
          <stop offset="60%" stopColor="#facc15" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sunburst-bg" cx="50%" cy="46%" r="70%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="48%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
        <linearGradient id="office-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="lab-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ecfeff" />
          <stop offset="100%" stopColor="#cffafe" />
        </linearGradient>
      </defs>

      {environment === 'village_field_river' && (
        <g>
          <rect x={-40} y={-40} width={width + 80} height={height + 80} fill="url(#sky-day-village)" />
          {/* Sun */}
          <circle cx={width * 0.8} cy={height * 0.16} r={74} fill="#fde047" opacity={0.92} />
          <circle cx={width * 0.8} cy={height * 0.16} r={104} fill="#fef08a" opacity={0.32} />

          {/* Drifting Clouds */}
          <g transform={`translate(${width * 0.2 + driftA}, ${height * 0.15})`} opacity={0.9}>
            <ellipse cx={0} cy={0} rx={72} ry={28} fill="#ffffff" />
            <circle cx={-28} cy={-14} r={26} fill="#ffffff" />
            <circle cx={18} cy={-18} r={32} fill="#ffffff" />
          </g>
          <g transform={`translate(${width * 0.56 + driftB}, ${height * 0.23})`} opacity={0.85}>
            <ellipse cx={0} cy={0} rx={58} ry={22} fill="#ffffff" />
            <circle cx={-16} cy={-12} r={22} fill="#ffffff" />
            <circle cx={18} cy={-10} r={20} fill="#ffffff" />
          </g>

          {/* Distant green hills */}
          <path
            d={`M -40 ${horizonY} Q ${width * 0.25} ${horizonY - 95} ${width * 0.52} ${horizonY} T ${width + 40} ${horizonY} L ${width + 40} ${height + 40} L -40 ${height + 40} Z`}
            fill="#4ade80"
          />
          {/* Lush green field */}
          <rect x={-40} y={horizonY} width={width + 80} height={height - horizonY + 40} fill="#22c55e" />

          {/* Winding river */}
          <path
            d={`M ${width * 0.58} ${horizonY} C ${width * 0.42} ${horizonY + 130}, ${width * 0.78} ${horizonY + 260}, ${width * 0.55} ${height + 40} L ${width + 40} ${height + 40} L ${width + 40} ${horizonY} Z`}
            fill="url(#river-grad)"
            stroke="#1e1b18"
            strokeWidth={3}
          />
          {/* Animated water shimmer lines */}
          <path
            d={`M ${width * 0.66 + shimmer} ${horizonY + 90} h 74 M ${width * 0.62 - shimmer} ${horizonY + 210} h 92 M ${width * 0.7 + shimmer * 0.6} ${horizonY + 340} h 80`}
            stroke="#e0f2fe"
            strokeWidth={4}
            strokeLinecap="round"
            opacity={0.75}
          />

          {/* Village hut & trees */}
          <g transform={`translate(${width * 0.14}, ${horizonY - 75})`}>
            <rect x={0} y={40} width={130} height={78} rx={4} fill="#fef3c7" stroke="#1e1b18" strokeWidth={3.5} />
            <polygon points="-14,44 65,-14 144,44" fill="#d97706" stroke="#1e1b18" strokeWidth={3.5} strokeLinejoin="round" />
            <rect x={48} y={66} width={34} height={52} fill="#78350f" stroke="#1e1b18" strokeWidth={3} />
          </g>
          <g transform={`translate(${width * 0.34}, ${horizonY - 62})`}>
            <rect x={-10} y={32} width={20} height={56} fill="#78350f" stroke="#1e1b18" strokeWidth={3} />
            <circle cx={0} cy={14} r={46} fill="#15803d" stroke="#1e1b18" strokeWidth={3.5} />
            <circle cx={-26} cy={22} r={30} fill="#16a34a" stroke="#1e1b18" strokeWidth={3} />
            <circle cx={26} cy={22} r={28} fill="#16a34a" stroke="#1e1b18" strokeWidth={3} />
          </g>
        </g>
      )}

      {environment === 'rural_road_shops' && (
        <g>
          <rect x={-40} y={-40} width={width + 80} height={height + 80} fill="url(#sky-day-village)" />
          <g transform={`translate(${width * 0.3 + driftA}, ${height * 0.14})`}>
            <ellipse cx={0} cy={0} rx={68} ry={24} fill="#ffffff" />
            <circle cx={-20} cy={-12} r={24} fill="#ffffff" />
            <circle cx={18} cy={-14} r={28} fill="#ffffff" />
          </g>

          {/* Green ground & earthen rural road */}
          <rect x={-40} y={horizonY - 20} width={width + 80} height={height - horizonY + 60} fill="#4ade80" />
          <path
            d={`M -40 ${horizonY + 110} Q ${width * 0.5} ${horizonY + 75} ${width + 40} ${horizonY + 130} L ${width + 40} ${height + 40} L -40 ${height + 40} Z`}
            fill="#d6b48a"
            stroke="#1e1b18"
            strokeWidth={3}
          />

          {/* Roadside Tea Stall (চায়ের দোকান) */}
          <g transform={`translate(${width * 0.08}, ${horizonY - 125})`}>
            <rect x={0} y={42} width={250} height={155} rx={6} fill="#fef3c7" stroke="#1e1b18" strokeWidth={3.5} />
            {/* Striped tin awning */}
            <polygon points="-18,46 125,-12 268,46" fill="#0284c7" stroke="#1e1b18" strokeWidth={3.5} strokeLinejoin="round" />
            <rect x={-12} y={46} width={274} height={24} fill="#f97316" stroke="#1e1b18" strokeWidth={3} />
            {/* Counter & Tea Kettle */}
            <rect x={24} y={136} width={202} height={60} fill="#b45309" stroke="#1e1b18" strokeWidth={3} />
            <rect x={44} y={84} width={162} height={52} fill="#334155" stroke="#1e1b18" strokeWidth={2.5} />
            <circle cx={96} cy={120} r={14} fill="#94a3b8" stroke="#1e1b18" strokeWidth={2.5} />
            <rect x={140} y={108} width={22} height={28} rx={3} fill="#f8fafc" stroke="#1e1b18" strokeWidth={2.5} />
            {/* Signboard */}
            <rect x={55} y={12} width={140} height={28} rx={4} fill="#fde047" stroke="#1e1b18" strokeWidth={2.5} />
            <text x={125} y={31} textAnchor="middle" fontSize="15" fontWeight="700" fill="#1e1b18" fontFamily="'Hind Siliguri', 'Noto Sans Bengali', sans-serif">
              মায়ের দোয়া চা স্টল
            </text>
          </g>

          {/* Second small shop & tree on right */}
          <g transform={`translate(${width * 0.72}, ${horizonY - 95})`}>
            <rect x={0} y={36} width={180} height={130} rx={5} fill="#e0f2fe" stroke="#1e1b18" strokeWidth={3.5} />
            <polygon points="-12,40 90,-8 192,40" fill="#16a34a" stroke="#1e1b18" strokeWidth={3.5} />
            <rect x={26} y={76} width={128} height={58} fill="#fde68a" stroke="#1e1b18" strokeWidth={2.5} />
          </g>
        </g>
      )}

      {environment === 'office_meeting' && (
        <g>
          <rect x={-40} y={-40} width={width + 80} height={height + 80} fill="url(#office-wall)" />
          {/* Floor */}
          <rect x={-40} y={height * 0.68} width={width + 80} height={height * 0.36} fill="#94a3b8" />
          <line x1={-40} y1={height * 0.68} x2={width + 40} y2={height * 0.68} stroke="#1e1b18" strokeWidth={3.5} />

          {/* Large Glass Office Window */}
          <g transform={`translate(${width * 0.08}, ${height * 0.14})`}>
            <rect x={0} y={0} width={width * 0.36} height={height * 0.32} rx={8} fill="#bae6fd" stroke="#1e1b18" strokeWidth={4} />
            <line x1={width * 0.18} y1={0} x2={width * 0.18} y2={height * 0.32} stroke="#1e1b18" strokeWidth={3} />
            <line x1={0} y1={height * 0.16} x2={width * 0.36} y2={height * 0.16} stroke="#1e1b18" strokeWidth={3} />
            {/* Distant skyline silhouettes */}
            <rect x={24} y={height * 0.18} width={44} height={height * 0.14} fill="#7dd3fc" opacity={0.7} />
            <rect x={84} y={height * 0.12} width={54} height={height * 0.2} fill="#38bdf8" opacity={0.5} />
          </g>

          {/* Presentation Chart Board */}
          <g transform={`translate(${width * 0.56}, ${height * 0.14})`}>
            <rect x={0} y={0} width={width * 0.34} height={height * 0.28} rx={10} fill="#ffffff" stroke="#1e1b18" strokeWidth={4} />
            <rect x={28} y={height * 0.17} width={34} height={height * 0.07} rx={3} fill="#38bdf8" stroke="#1e1b18" strokeWidth={2.5} />
            <rect x={78} y={height * 0.13} width={34} height={height * 0.11} rx={3} fill="#f59e0b" stroke="#1e1b18" strokeWidth={2.5} />
            <rect x={128} y={height * 0.08} width={34} height={height * 0.16} rx={3} fill="#22c55e" stroke="#1e1b18" strokeWidth={2.5} />
            <path d={`M 30 ${height * 0.13} L 90 ${height * 0.09} L 155 ${height * 0.04}`} fill="none" stroke="#ef4444" strokeWidth={4} strokeLinecap="round" />
          </g>

          {/* Conference Table */}
          <rect
            x={width * 0.12}
            y={height * 0.63}
            width={width * 0.76}
            height={52}
            rx={12}
            fill="#92400e"
            stroke="#1e1b18"
            strokeWidth={4}
          />
          <rect x={width * 0.22} y={height * 0.68} width={28} height={150} fill="#78350f" stroke="#1e1b18" strokeWidth={3.5} />
          <rect x={width * 0.75} y={height * 0.68} width={28} height={150} fill="#78350f" stroke="#1e1b18" strokeWidth={3.5} />
        </g>
      )}

      {environment === 'study_room_day' && (
        <g>
          <rect x={-40} y={-40} width={width + 80} height={height + 80} fill="url(#room-day-wall)" />
          {/* Wooden floor */}
          <rect x={-40} y={height * 0.72} width={width + 80} height={height * 0.34} fill="#d97706" opacity={0.35} />
          <line x1={-40} y1={height * 0.72} x2={width + 40} y2={height * 0.72} stroke="#1e1b18" strokeWidth={3.5} />

          {/* Bright Day Window */}
          <g transform={`translate(${width * 0.1}, ${height * 0.14})`}>
            <rect x={0} y={0} width={isVertical ? 260 : 340} height={isVertical ? 260 : 250} rx={10} fill="#bae6fd" stroke="#1e1b18" strokeWidth={4} />
            <circle cx={isVertical ? 190 : 255} cy={70} r={34} fill="#fde047" />
            <line x1={isVertical ? 130 : 170} y1={0} x2={isVertical ? 130 : 170} y2={isVertical ? 260 : 250} stroke="#1e1b18" strokeWidth={3.5} />
            <line x1={0} y1={isVertical ? 130 : 125} x2={isVertical ? 260 : 340} y2={isVertical ? 130 : 125} stroke="#1e1b18" strokeWidth={3.5} />
          </g>

          {/* Bookshelf */}
          <g transform={`translate(${width * 0.62}, ${height * 0.16})`}>
            <rect x={0} y={0} width={isVertical ? 260 : 320} height={24} rx={4} fill="#92400e" stroke="#1e1b18" strokeWidth={3} />
            <rect x={16} y={-72} width={26} height={72} rx={3} fill="#ef4444" stroke="#1e1b18" strokeWidth={2.5} />
            <rect x={44} y={-84} width={28} height={84} rx={3} fill="#3b82f6" stroke="#1e1b18" strokeWidth={2.5} />
            <rect x={74} y={-68} width={24} height={68} rx={3} fill="#10b981" stroke="#1e1b18" strokeWidth={2.5} />
            <rect x={102} y={-78} width={30} height={78} rx={3} fill="#f59e0b" stroke="#1e1b18" strokeWidth={2.5} />
            {/* Potted plant */}
            <polygon points="180,-34 224,-34 216,0 188,0" fill="#ea580c" stroke="#1e1b18" strokeWidth={2.5} />
            <ellipse cx={202} cy={-50} rx={24} ry={22} fill="#16a34a" stroke="#1e1b18" strokeWidth={2.5} />
          </g>
        </g>
      )}

      {environment === 'study_room_night' && (
        <g>
          <rect x={-40} y={-40} width={width + 80} height={height + 80} fill="url(#room-night-wall)" />
          <rect x={-40} y={height * 0.72} width={width + 80} height={height * 0.34} fill="#090d16" />

          {/* Night Window with Moon & Stars */}
          <g transform={`translate(${width * 0.1}, ${height * 0.14})`}>
            <rect x={0} y={0} width={isVertical ? 250 : 320} height={isVertical ? 240 : 230} rx={10} fill="#020617" stroke="#334155" strokeWidth={4} />
            <circle cx={175} cy={72} r={26} fill="#fef08a" />
            <circle cx={187} cy={66} r={22} fill="#020617" />
            <circle cx={58} cy={52} r={3.5} fill="#fde047" />
            <circle cx={96} cy={92} r={2.5} fill="#ffffff" />
            <circle cx={125} cy={44} r={3} fill="#fde047" />
            <line x1={isVertical ? 125 : 160} y1={0} x2={isVertical ? 125 : 160} y2={isVertical ? 240 : 230} stroke="#334155" strokeWidth={3.5} />
            <line x1={0} y1={isVertical ? 120 : 115} x2={isVertical ? 250 : 320} y2={isVertical ? 120 : 115} stroke="#334155" strokeWidth={3.5} />
          </g>

          {/* Warm Desk Lamp & Glow */}
          <circle cx={width * 0.56} cy={height * 0.48} r={340} fill="url(#lamp-glow)" />
          <g transform={`translate(${width * 0.72}, ${height * 0.38})`}>
            <path d="M 30 140 L 55 40 L -10 15" fill="none" stroke="#94a3b8" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
            <polygon points="-44,24 18,-6 28,30 -32,46" fill="#f59e0b" stroke="#1e1b18" strokeWidth={3} />
          </g>
        </g>
      )}

      {environment === 'city_street' && (
        <g>
          <rect x={-40} y={-40} width={width + 80} height={height + 80} fill="url(#sky-city)" />
          <g transform={`translate(${width * 0.28 + driftA}, ${height * 0.13})`}>
            <ellipse cx={0} cy={0} rx={72} ry={24} fill="#ffffff" opacity={0.9} />
            <circle cx={-20} cy={-12} r={24} fill="#ffffff" opacity={0.9} />
            <circle cx={20} cy={-14} r={28} fill="#ffffff" opacity={0.9} />
          </g>

          {/* City Buildings Silhouette */}
          <g transform={`translate(0, ${horizonY - 220})`}>
            <rect x={30} y={40} width={140} height={185} fill="#64748b" stroke="#1e1b18" strokeWidth={3} />
            <rect x={185} y={-20} width={160} height={245} fill="#475569" stroke="#1e1b18" strokeWidth={3} />
            <rect x={360} y={60} width={150} height={165} fill="#94a3b8" stroke="#1e1b18" strokeWidth={3} />
            <rect x={width - 420} y={10} width={170} height={215} fill="#475569" stroke="#1e1b18" strokeWidth={3} />
            <rect x={width - 230} y={50} width={190} height={175} fill="#64748b" stroke="#1e1b18" strokeWidth={3} />
            {/* Windows */}
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <rect
                  key={`w-${r}-${c}`}
                  x={210 + c * 42}
                  y={10 + r * 48}
                  width={24}
                  height={28}
                  rx={2}
                  fill="#fef08a"
                />
              ))
            )}
          </g>

          {/* Sidewalk & Asphalt Road */}
          <rect x={-40} y={horizonY} width={width + 80} height={85} fill="#cbd5e1" stroke="#1e1b18" strokeWidth={3} />
          <rect x={-40} y={horizonY + 85} width={width + 80} height={height - horizonY + 40} fill="#334155" stroke="#1e1b18" strokeWidth={3} />
          {/* Dashed road markings */}
          <line
            x1={-40}
            y1={horizonY + 195}
            x2={width + 40}
            y2={horizonY + 195}
            stroke="#facc15"
            strokeWidth={8}
            strokeDasharray="44 34"
          />
        </g>
      )}

      {environment === 'radial_sunburst' && (
        <g>
          <rect x={-40} y={-40} width={width + 80} height={height + 80} fill="url(#sunburst-bg)" />
          <g transform={`translate(${width / 2}, ${height * 0.45}) rotate(${sunRotate})`}>
            {Array.from({ length: 16 }).map((_, idx) => {
              const angle = idx * 22.5;
              return (
                <polygon
                  key={`ray-${idx}`}
                  points="0,0 -130,-1600 130,-1600"
                  fill="#ffffff"
                  opacity={idx % 2 === 0 ? 0.24 : 0.08}
                  transform={`rotate(${angle})`}
                />
              );
            })}
          </g>
          {/* Floating Celebration Confetti Dots */}
          <circle cx={width * 0.16} cy={height * 0.24 + shimmer} r={12} fill="#ef4444" stroke="#1e1b18" strokeWidth={2.5} />
          <circle cx={width * 0.84} cy={height * 0.28 - shimmer} r={14} fill="#3b82f6" stroke="#1e1b18" strokeWidth={2.5} />
          <rect x={width * 0.22} y={height * 0.62 - shimmer} width={22} height={22} rx={4} fill="#10b981" stroke="#1e1b18" strokeWidth={2.5} transform={`rotate(24 ${width * 0.22} ${height * 0.62})`} />
        </g>
      )}

      {environment === 'science_lab' && (
        <g>
          <rect x={-40} y={-40} width={width + 80} height={height + 80} fill="url(#lab-wall)" />
          {/* Subtle Lab Grid */}
          <g stroke="#0891b2" strokeOpacity={0.12} strokeWidth={2}>
            {Array.from({ length: 10 }).map((_, i) => (
              <line key={`gx-${i}`} x1={(width / 10) * i} y1={0} x2={(width / 10) * i} y2={height} />
            ))}
            {Array.from({ length: 12 }).map((_, i) => (
              <line key={`gy-${i}`} x1={0} y1={(height / 12) * i} x2={width} y2={(height / 12) * i} />
            ))}
          </g>
          {/* Lab Countertop */}
          <rect x={-40} y={height * 0.7} width={width + 80} height={height * 0.34} fill="#0e7490" opacity={0.16} />
          <rect x={-40} y={height * 0.68} width={width + 80} height={28} fill="#94a3b8" stroke="#1e1b18" strokeWidth={3.5} />
          {/* Decorative Beakers */}
          <g transform={`translate(${width * 0.12}, ${height * 0.56})`}>
            <polygon points="18,0 52,0 66,84 4,84" fill="#38bdf8" fillOpacity={0.55} stroke="#1e1b18" strokeWidth={3} />
            <circle cx={34} cy={52 + shimmer * 0.5} r={5} fill="#ffffff" />
            <circle cx={42} cy={34 - shimmer * 0.4} r={4} fill="#ffffff" />
          </g>
        </g>
      )}
      {useLightScrim && (
        <rect
          x={-40}
          y={-40}
          width={width + 80}
          height={height + 80}
          fill={isDarkEnv ? 'rgba(2, 6, 23, 0.28)' : 'rgba(248, 250, 252, 0.22)'}
        />
      )}
    </g>
  );
};
