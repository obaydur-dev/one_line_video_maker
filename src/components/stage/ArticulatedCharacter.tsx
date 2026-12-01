import React from 'react';
import {
  CharacterExpression,
  CharacterPose,
  CharacterRole,
} from '../../types/sceneDna';
import { clamp01, easeOutCubic } from '../../utils/cameraMath';

interface ArticulatedCharacterProps {
  role: CharacterRole;
  expression: CharacterExpression;
  pose: CharacterPose;
  isTalking: boolean;
  timeSec: number;
  sceneProgress?: number;
  x: number;
  y: number;
  scale?: number;
  flipX?: boolean;
}

interface RolePalette {
  skin: string;
  hair: string;
  shirt: string;
  shirtAccent: string;
  pants: string;
  glasses?: boolean;
  beard?: boolean;
  tie?: boolean;
  longHair?: boolean;
}

function getRolePalette(role: CharacterRole): RolePalette {
  switch (role) {
    case 'female_student':
      return {
        skin: '#f6c7a6',
        hair: '#1e1b18',
        shirt: '#0284c7',
        shirtAccent: '#bae6fd',
        pants: '#1e293b',
        longHair: true,
      };
    case 'village_boy':
      return {
        skin: '#eab38f',
        hair: '#1e1b18',
        shirt: '#16a34a',
        shirtAccent: '#bbf7d0',
        pants: '#334155',
      };
    case 'elder_villager':
      return {
        skin: '#e7b18e',
        hair: '#e2e8f0',
        shirt: '#f8fafc',
        shirtAccent: '#d97706',
        pants: '#475569',
        beard: true,
        glasses: true,
      };
    case 'businessman':
      return {
        skin: '#f2c1a0',
        hair: '#292524',
        shirt: '#1e293b',
        shirtAccent: '#e11d48',
        pants: '#0f172a',
        tie: true,
      };
    case 'angry_friend':
      return {
        skin: '#f3bfa0',
        hair: '#3f2319',
        shirt: '#e11d48',
        shirtAccent: '#fecdd3',
        pants: '#1e293b',
        longHair: true,
      };
    case 'office_boss':
      return {
        skin: '#e9b796',
        hair: '#475569',
        shirt: '#312e81',
        shirtAccent: '#f59e0b',
        pants: '#0f172a',
        tie: true,
        glasses: true,
      };
  }
}

export const ArticulatedCharacter: React.FC<ArticulatedCharacterProps> = ({
  role,
  expression,
  pose,
  isTalking,
  timeSec,
  sceneProgress = 1,
  x,
  y,
  scale = 1,
  flipX = false,
}) => {
  const palette = getRolePalette(role);
  const stroke = '#1e1b18';
  const strokeWidth = 3.5;

  const enterT = easeOutCubic(clamp01(sceneProgress * 3.5));
  const gestureRamp = easeOutCubic(clamp01(sceneProgress * 2.4));

  // Smooth natural blink curve (slightly staggered for secondary character)
  const blinkCycle = flipX ? 3.25 : 3.0;
  const blinkPhase = (timeSec + (flipX ? 1.15 : 0)) % blinkCycle;
  let eyeScaleY = 1;
  if (blinkPhase > blinkCycle - 0.18) {
    const blinkU = (blinkPhase - (blinkCycle - 0.18)) / 0.18;
    eyeScaleY = Math.max(0.08, Math.abs(Math.cos(blinkU * Math.PI)));
  }

  // Subtle breathing, idle sway, and walking stride bob
  const walkPhase = timeSec * 6.5;
  const walkBob = pose === 'walking_transfer' ? Math.abs(Math.sin(walkPhase)) * -15 : 0;
  const breathWave = Math.sin(timeSec * 2.4);
  const breatheY = breathWave * 3.5 + walkBob;
  const chestScaleY = 1 + breathWave * 0.012;
  const torsoSway =
    pose === 'walking_transfer'
      ? Math.sin(walkPhase) * 2.2
      : pose === 'sitting_at_desk_studying'
      ? 2 + Math.sin(timeSec * 1.8) * 1.1
      : Math.sin(timeSec * 1.7) * 1.3;

  // Responsive head tilt & speech nod
  const speechNod = isTalking
    ? Math.sin(timeSec * 7.2) * 2.8 + Math.sin(timeSec * 3.1) * 1.4
    : 0;
  const headBaseTilt =
    expression === 'curious' || expression === 'thinking'
      ? -6 + Math.sin(timeSec * 1.9) * 3.2
      : expression === 'sad' || expression === 'worried'
      ? 4 + Math.sin(timeSec * 1.5) * 1.5
      : Math.sin(timeSec * 1.6) * 1.6;
  const headTilt = headBaseTilt + speechNod;
  const headBounceY = isTalking ? Math.abs(Math.sin(timeSec * 9.5)) * -2.2 : 0;

  // Multi-harmonic talking mouth cadence (vowel open / narrow / close)
  const talkWave =
    0.5 * Math.abs(Math.sin(timeSec * 11.2)) +
    0.32 * Math.abs(Math.sin(timeSec * 17.6 + 0.7)) +
    0.18 * Math.sin(timeSec * 5.4);
  const talkOpen = isTalking ? clamp01(talkWave) : 0;

  // Gaze offsets
  const gazeX =
    expression === 'curious'
      ? 3
      : expression === 'thinking'
      ? 2.2
      : expression === 'sad'
      ? -1.5
      : Math.sin(timeSec * 0.9) * 1.2;
  const gazeY =
    expression === 'thinking' ? -2.8 : expression === 'sad' ? 2.5 : 0;

  // Two-segment articulated arm angles (shoulderDeg, elbowDeg)
  let leftShoulder = 12;
  let leftElbow = -8;
  let rightShoulder = -12;
  let rightElbow = 8;
  let clapPulse = 0;

  switch (pose) {
    case 'pointing_up': {
      leftShoulder = 16 + Math.sin(timeSec * 2) * 3;
      leftElbow = -14;
      rightShoulder = -112 * gestureRamp + Math.sin(timeSec * 4.2) * 6;
      rightElbow = -42 * gestureRamp;
      break;
    }
    case 'holding_phone_to_ear': {
      leftShoulder = 18 + Math.sin(timeSec * 2.1) * 3;
      leftElbow = -18;
      rightShoulder = -72 * gestureRamp;
      rightElbow = -102 * gestureRamp + Math.sin(timeSec * 2.5) * 3;
      break;
    }
    case 'clapping': {
      clapPulse = Math.sin(timeSec * 15) * 18;
      leftShoulder = -44 + clapPulse * 0.6;
      leftElbow = -62 + clapPulse * 0.5;
      rightShoulder = 44 - clapPulse * 0.6;
      rightElbow = 62 - clapPulse * 0.5;
      break;
    }
    case 'holding_notebook': {
      const readTilt = Math.sin(timeSec * 2.2) * 4;
      leftShoulder = -28 + readTilt;
      leftElbow = -58;
      rightShoulder = 28 - readTilt;
      rightElbow = 58;
      break;
    }
    case 'crossed_arms': {
      leftShoulder = -32 * gestureRamp;
      leftElbow = -86 * gestureRamp;
      rightShoulder = 32 * gestureRamp;
      rightElbow = 86 * gestureRamp;
      break;
    }
    case 'hands_on_hips': {
      leftShoulder = 44 + Math.sin(timeSec * 2.5) * 2.5;
      leftElbow = -76;
      rightShoulder = -44 - Math.sin(timeSec * 2.5) * 2.5;
      rightElbow = 76;
      break;
    }
    case 'whispering': {
      leftShoulder = 22;
      leftElbow = -20;
      rightShoulder = -66 * gestureRamp;
      rightElbow = -96 * gestureRamp + Math.sin(timeSec * 4) * 4;
      break;
    }
    case 'interrupting_stop': {
      leftShoulder = 20;
      leftElbow = -16;
      rightShoulder = -96 * gestureRamp + Math.sin(timeSec * 3.5) * 4;
      rightElbow = -24 * gestureRamp;
      break;
    }
    case 'sitting_at_desk_studying': {
      const writeSwing = Math.sin(timeSec * 5.2) * 7;
      leftShoulder = -22;
      leftElbow = -56;
      rightShoulder = 20 + writeSwing * 0.5;
      rightElbow = 58 + writeSwing;
      break;
    }
    case 'walking_transfer': {
      const swing = Math.sin(walkPhase) * 28;
      leftShoulder = swing;
      leftElbow = -16 - Math.max(0, swing * 0.4);
      rightShoulder = -swing;
      rightElbow = 16 + Math.max(0, -swing * 0.4);
      break;
    }
    case 'idle':
    default: {
      const sway = Math.sin(timeSec * 2.1) * 4;
      const talkGesture = isTalking ? Math.sin(timeSec * 6.2) * 10 : 0;
      leftShoulder = 14 + sway;
      leftElbow = -12 - talkGesture * 0.4;
      rightShoulder = -14 - sway - talkGesture * 0.8;
      rightElbow = 12 - talkGesture * 1.1;
      break;
    }
  }

  const renderEyebrows = () => {
    const browLift = isTalking ? Math.sin(timeSec * 5.5) * -1.8 : 0;
    if (expression === 'angry') {
      return (
        <g stroke={stroke} strokeWidth={4.4} strokeLinecap="round" transform={`translate(0, ${browLift * 0.4})`}>
          <line x1={-34} y1={-32} x2={-11} y2={-21} />
          <line x1={34} y1={-32} x2={11} y2={-21} />
        </g>
      );
    }
    if (expression === 'worried' || expression === 'sad') {
      return (
        <g stroke={stroke} strokeWidth={3.6} strokeLinecap="round" transform={`translate(0, ${browLift * 0.5})`}>
          <path d="M -34 -22 Q -22 -28 -12 -31" fill="none" />
          <path d="M 12 -31 Q 22 -28 34 -22" fill="none" />
        </g>
      );
    }
    if (expression === 'surprised' || expression === 'curious') {
      return (
        <g stroke={stroke} strokeWidth={3.6} strokeLinecap="round" transform={`translate(0, ${-3 + browLift})`}>
          <path d="M -34 -32 Q -22 -44 -10 -34" fill="none" />
          <path d="M 10 -34 Q 22 -44 34 -32" fill="none" />
        </g>
      );
    }
    return (
      <g stroke={stroke} strokeWidth={3.6} strokeLinecap="round" transform={`translate(0, ${browLift})`}>
        <path d="M -33 -28 Q -22 -34 -11 -28" fill="none" />
        <path d="M 11 -28 Q 22 -34 33 -28" fill="none" />
      </g>
    );
  };

  const renderMouth = () => {
    if (isTalking) {
      const openH = 5 + talkOpen * 16;
      const openW = 12 + (1 - talkOpen * 0.35) * 6;
      return (
        <g>
          <ellipse
            cx={0}
            cy={24 + talkOpen * 2}
            rx={openW}
            ry={openH / 2 + 2.5}
            fill="#991b1b"
            stroke={stroke}
            strokeWidth={3}
          />
          {openH > 7 && (
            <path
              d={`M ${-openW * 0.58} 21 Q 0 ${21 - openH * 0.12} ${openW * 0.58} 21`}
              stroke="#ffffff"
              strokeWidth={3.2}
              strokeLinecap="round"
            />
          )}
          {openH > 12 && (
            <ellipse cx={0} cy={28} rx={openW * 0.45} ry={3.5} fill="#fb7185" />
          )}
        </g>
      );
    }

    switch (expression) {
      case 'laugh':
        return (
          <g>
            <path
              d="M -21 17 Q 0 43 21 17 Z"
              fill="#991b1b"
              stroke={stroke}
              strokeWidth={3}
              strokeLinejoin="round"
            />
            <path d="M -14 19 L 14 19" stroke="#ffffff" strokeWidth={3.5} strokeLinecap="round" />
          </g>
        );
      case 'smile':
      case 'calm_smile':
      case 'confident':
        return (
          <path
            d="M -18 20 Q 0 34 18 20"
            fill="none"
            stroke={stroke}
            strokeWidth={3.6}
            strokeLinecap="round"
          />
        );
      case 'surprised':
        return (
          <ellipse
            cx={0}
            cy={26}
            rx={10}
            ry={13}
            fill="#991b1b"
            stroke={stroke}
            strokeWidth={3}
          />
        );
      case 'sad':
      case 'worried':
        return (
          <path
            d="M -16 29 Q 0 17 16 29"
            fill="none"
            stroke={stroke}
            strokeWidth={3.6}
            strokeLinecap="round"
          />
        );
      case 'angry':
        return (
          <path
            d="M -17 28 Q 0 18 17 28"
            fill="none"
            stroke={stroke}
            strokeWidth={4}
            strokeLinecap="round"
          />
        );
      case 'thinking':
      case 'curious':
      default:
        return (
          <path
            d="M -12 24 Q 2 22 14 21"
            fill="none"
            stroke={stroke}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
        );
    }
  };

  const legSwing = pose === 'walking_transfer' ? Math.sin(walkPhase) * 20 : 0;
  const enterOffsetY = (1 - enterT) * 18;

  return (
    <g
      transform={`translate(${x}, ${y + breatheY + enterOffsetY}) scale(${flipX ? -scale : scale}, ${scale}) rotate(${torsoSway})`}
    >
      {/* Ground Contact Shadow */}
      {pose !== 'sitting_at_desk_studying' && (
        <ellipse
          cx={0}
          cy={225}
          rx={78 + breathWave * 2.5}
          ry={16}
          fill="#0f172a"
          opacity={0.22}
        />
      )}

      {/* Legs (hidden behind desk if sitting_at_desk_studying) */}
      {pose !== 'sitting_at_desk_studying' && (
        <g>
          <g transform={`translate(-22, 118) rotate(${legSwing})`}>
            <rect x={-14} y={0} width={28} height={95} rx={12} fill={palette.pants} stroke={stroke} strokeWidth={strokeWidth} />
            <ellipse cx={-4} cy={98} rx={20} ry={10} fill="#1e1b18" />
          </g>
          <g transform={`translate(22, 118) rotate(${-legSwing})`}>
            <rect x={-14} y={0} width={28} height={95} rx={12} fill={palette.pants} stroke={stroke} strokeWidth={strokeWidth} />
            <ellipse cx={4} cy={98} rx={20} ry={10} fill="#1e1b18" />
          </g>
        </g>
      )}

      {/* Back Hair Layer for long hair characters */}
      {palette.longHair && (
        <path
          d="M -62 -118 C -78 -40, -76 28, -52 55 L 52 55 C 76 28, 78 -40, 62 -118 Z"
          fill={palette.hair}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      )}

      {/* Torso with subtle chest breathing scale */}
      <g transform={`scale(1, ${chestScaleY.toFixed(4)})`}>
        <path
          d="M -52 -8 C -56 -26, -34 -38, 0 -38 C 34 -38, 56 -26, 52 -8 L 58 120 Q 0 130 -58 120 Z"
          fill={palette.shirt}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
        <path
          d="M -20 -36 L 0 -14 L 20 -36"
          fill={palette.shirtAccent}
          stroke={stroke}
          strokeWidth={2.8}
          strokeLinejoin="round"
        />
        {palette.tie && (
          <polygon
            points="-7,-14 7,-14 11,48 0,66 -11,48"
            fill={palette.shirtAccent}
            stroke={stroke}
            strokeWidth={2.5}
          />
        )}
      </g>

      {/* Left Articulated Arm (Shoulder + Forearm/Hand) */}
      <g transform={`translate(-52, -16) rotate(${leftShoulder})`}>
        <rect x={-11} y={0} width={22} height={50} rx={11} fill={palette.shirt} stroke={stroke} strokeWidth={strokeWidth} />
        <g transform={`translate(0, 44) rotate(${leftElbow})`}>
          <rect x={-10} y={0} width={20} height={46} rx={10} fill={palette.shirt} stroke={stroke} strokeWidth={strokeWidth} />
          <circle cx={0} cy={48} r={12.5} fill={palette.skin} stroke={stroke} strokeWidth={strokeWidth} />
        </g>
      </g>

      {/* Right Articulated Arm (Shoulder + Forearm/Hand + Pose Props) */}
      <g transform={`translate(52, -16) rotate(${rightShoulder})`}>
        <rect x={-11} y={0} width={22} height={50} rx={11} fill={palette.shirt} stroke={stroke} strokeWidth={strokeWidth} />
        <g transform={`translate(0, 44) rotate(${rightElbow})`}>
          <rect x={-10} y={0} width={20} height={46} rx={10} fill={palette.shirt} stroke={stroke} strokeWidth={strokeWidth} />
          <circle cx={0} cy={48} r={12.5} fill={palette.skin} stroke={stroke} strokeWidth={strokeWidth} />

          {/* Pointing index finger highlight */}
          {pose === 'pointing_up' && (
            <rect
              x={-4}
              y={52}
              width={8}
              height={22}
              rx={4}
              fill={palette.skin}
              stroke={stroke}
              strokeWidth={2.5}
            />
          )}

          {/* Smartphone in hand when holding_phone_to_ear */}
          {pose === 'holding_phone_to_ear' && (
            <g transform="translate(8, 36)">
              <rect x={-11} y={-10} width={22} height={42} rx={5} fill="#0f172a" stroke={stroke} strokeWidth={2.5} />
              <rect x={-7} y={-4} width={14} height={28} rx={2} fill="#38bdf8" opacity={0.85} />
            </g>
          )}

          {/* Stop palm ring when interrupting_stop */}
          {pose === 'interrupting_stop' && (
            <circle cx={0} cy={48} r={22} fill="#fbbf24" opacity={0.32} stroke="#f59e0b" strokeWidth={2.5} />
          )}
        </g>
      </g>

      {/* Clapping Spark Lines */}
      {pose === 'clapping' && Math.abs(clapPulse) < 6 && (
        <g stroke="#f59e0b" strokeWidth={4.5} strokeLinecap="round">
          <line x1={-34} y1={22} x2={-52} y2={6} />
          <line x1={34} y1={22} x2={52} y2={6} />
          <line x1={0} y1={6} x2={0} y2={-12} />
        </g>
      )}

      {/* Open Notebook prop when holding_notebook */}
      {pose === 'holding_notebook' && (
        <g transform={`translate(0, ${44 + Math.sin(timeSec * 2.2) * 2})`}>
          <rect x={-52} y={-22} width={52} height={64} rx={4} fill="#ffffff" stroke={stroke} strokeWidth={3} transform="skewY(8)" />
          <rect x={0} y={-22} width={52} height={64} rx={4} fill="#f8fafc" stroke={stroke} strokeWidth={3} transform="skewY(-8)" />
          <line x1={-40} y1={-4} x2={-12} y2={-1} stroke="#0284c7" strokeWidth={3} />
          <line x1={-40} y1={12} x2={-12} y2={15} stroke="#94a3b8" strokeWidth={3} />
          <line x1={12} y1={-1} x2={40} y2={-4} stroke="#0284c7" strokeWidth={3} />
        </g>
      )}

      {/* Head & Face Subgroup */}
      <g transform={`translate(0, ${-96 + headBounceY}) rotate(${headTilt})`}>
        {/* Neck */}
        <rect x={-14} y={36} width={28} height={26} fill={palette.skin} stroke={stroke} strokeWidth={strokeWidth} />

        {/* Ears */}
        <circle cx={-54} cy={4} r={12} fill={palette.skin} stroke={stroke} strokeWidth={strokeWidth} />
        <circle cx={54} cy={4} r={12} fill={palette.skin} stroke={stroke} strokeWidth={strokeWidth} />

        {/* Face Base */}
        <ellipse cx={0} cy={0} rx={54} ry={58} fill={palette.skin} stroke={stroke} strokeWidth={strokeWidth} />

        {/* Warm Cheeks */}
        {(expression === 'smile' || expression === 'calm_smile' || expression === 'laugh') && (
          <g fill="#fb7185" opacity={0.28}>
            <ellipse cx={-32} cy={14} rx={10} ry={6} />
            <ellipse cx={32} cy={14} rx={10} ry={6} />
          </g>
        )}

        {/* Hair Crown */}
        <path
          d="M -56 -12 C -58 -68, 58 -68, 56 -12 C 36 -38, -28 -38, -56 -12 Z"
          fill={palette.hair}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />

        {/* Eyebrows */}
        {renderEyebrows()}

        {/* Eyes with smooth vertical blink scale & gaze tracking */}
        <g transform={`translate(0, -8) scale(1, ${eyeScaleY})`}>
          <ellipse cx={-22} cy={0} rx={10.5} ry={expression === 'surprised' ? 14 : 12} fill="#ffffff" stroke={stroke} strokeWidth={2.5} />
          <ellipse cx={22} cy={0} rx={10.5} ry={expression === 'surprised' ? 14 : 12} fill="#ffffff" stroke={stroke} strokeWidth={2.5} />
          <circle cx={-22 + gazeX} cy={gazeY} r={expression === 'surprised' ? 4.4 : 5.2} fill="#1e1b18" />
          <circle cx={22 + gazeX} cy={gazeY} r={expression === 'surprised' ? 4.4 : 5.2} fill="#1e1b18" />
          <circle cx={-20 + gazeX * 0.5} cy={-2.5 + gazeY * 0.5} r={2} fill="#ffffff" />
          <circle cx={24 + gazeX * 0.5} cy={-2.5 + gazeY * 0.5} r={2} fill="#ffffff" />
        </g>

        {/* Glasses for elder / boss */}
        {palette.glasses && (
          <g fill="none" stroke="#1e1b18" strokeWidth={3}>
            <rect x={-37} y={-21} width={29} height={24} rx={5} />
            <rect x={8} y={-21} width={29} height={24} rx={5} />
            <line x1={-8} y1={-10} x2={8} y2={-10} />
          </g>
        )}

        {/* Nose */}
        <path d="M 0 -2 L -4 10 L 4 12" fill="none" stroke={stroke} strokeWidth={2.8} strokeLinecap="round" />

        {/* Beard for elder villager */}
        {palette.beard && (
          <path
            d="M -38 18 C -36 62, 36 62, 38 18 C 20 28, -20 28, -38 18 Z"
            fill="#f1f5f9"
            stroke={stroke}
            strokeWidth={3}
          />
        )}

        {/* Mouth */}
        {renderMouth()}

        {/* Subtle Emotion Accent Cues */}
        {expression === 'angry' && (
          <g stroke="#e11d48" strokeWidth={3.5} strokeLinecap="round" transform="translate(46, -42)">
            <path d="M -6 -6 L 0 0 L -6 6" fill="none" />
            <path d="M 6 -6 L 0 0 L 6 6" fill="none" />
          </g>
        )}
        {expression === 'surprised' && (
          <g stroke="#f59e0b" strokeWidth={4} strokeLinecap="round" transform="translate(50, -48)">
            <line x1={0} y1={-10} x2={0} y2={6} />
            <circle cx={0} cy={14} r={2.5} fill="#f59e0b" stroke="none" />
          </g>
        )}
        {expression === 'thinking' && (
          <g transform={`translate(56, ${-44 + Math.sin(timeSec * 3.1) * 3})`}>
            <circle cx={-10} cy={8} r={3.5} fill="#0284c7" stroke="#ffffff" strokeWidth={1.5} />
            <circle cx={0} cy={-2} r={5} fill="#0284c7" stroke="#ffffff" strokeWidth={1.5} />
            <circle cx={12} cy={-14} r={6.5} fill="#0284c7" stroke="#ffffff" strokeWidth={1.5} />
          </g>
        )}
      </g>

      {/* Foreground Study Desk when sitting_at_desk_studying */}
      {pose === 'sitting_at_desk_studying' && (
        <g transform="translate(0, 62)">
          <rect x={-140} y={0} width={280} height={24} rx={6} fill="#92400e" stroke={stroke} strokeWidth={strokeWidth} />
          <rect x={-124} y={24} width={248} height={120} fill="#78350f" stroke={stroke} strokeWidth={strokeWidth} />
          <polygon points="-58,-16 0,-12 0,10 -64,4" fill="#ffffff" stroke={stroke} strokeWidth={2.5} />
          <polygon points="58,-16 0,-12 0,10 64,4" fill="#f8fafc" stroke={stroke} strokeWidth={2.5} />
        </g>
      )}
    </g>
  );
};
