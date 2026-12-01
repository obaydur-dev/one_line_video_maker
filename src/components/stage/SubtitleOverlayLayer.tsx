import React from 'react';
import { clamp01, easeOutCubic } from '../../utils/cameraMath';

interface SubtitleOverlayLayerProps {
  narration: string;
  highlightWords: string[];
  topBadge?: string;
  width: number;
  height: number;
  sceneProgress: number;
  totalProgress: number;
}

interface WordToken {
  text: string;
  highlighted: boolean;
  isCoral?: boolean;
}

export function buildHighlightedLines(
  narration: string,
  highlightWords: string[],
  maxCharsPerLine: number
): WordToken[][] {
  const cleanText = (narration || '').trim();
  if (!cleanText) return [];

  const normalizedHighlights = (highlightWords || [])
    .map((w) => w.trim())
    .filter(Boolean);

  const words = cleanText.split(/\s+/);
  const tokens: WordToken[] = words.map((word) => {
    const bare = word.replace(/[।,!?—\-:;."'()]/g, '');
    let matchedIdx = -1;
    for (let i = 0; i < normalizedHighlights.length; i++) {
      const hw = normalizedHighlights[i];
      if (!hw) continue;
      if (word.includes(hw) || hw.split(/\s+/).some((part) => part && bare.includes(part))) {
        matchedIdx = i;
        break;
      }
    }
    return {
      text: word,
      highlighted: matchedIdx >= 0,
      isCoral: matchedIdx > 0 && matchedIdx % 2 === 1,
    };
  });

  const lines: WordToken[][] = [];
  let currentLine: WordToken[] = [];
  let currentLen = 0;

  for (const tok of tokens) {
    const addedLen = (currentLine.length > 0 ? 1 : 0) + tok.text.length;
    if (currentLen + addedLen > maxCharsPerLine && currentLine.length > 0) {
      lines.push(currentLine);
      currentLine = [tok];
      currentLen = tok.text.length;
    } else {
      currentLine.push(tok);
      currentLen += addedLen;
    }
  }
  if (currentLine.length > 0) {
    lines.push(currentLine);
  }
  return lines.slice(0, 3);
}

export const SubtitleOverlayLayer: React.FC<SubtitleOverlayLayerProps> = ({
  narration,
  highlightWords,
  topBadge,
  width,
  height,
  sceneProgress,
  totalProgress,
}) => {
  const isVertical = height > width;
  const font = "'Hind Siliguri', 'Noto Sans Bengali', sans-serif";
  const maxChars = isVertical ? 26 : width === height ? 30 : 46;
  const lines = buildHighlightedLines(narration, highlightWords, maxChars);

  const baseFontSize = isVertical ? 41 : width === height ? 35 : 37;
  const fontSize = lines.length >= 3 ? Math.round(baseFontSize * 0.88) : baseFontSize;
  const lineHeight = fontSize * 1.4;
  const boxPaddingY = 22;
  const boxWidth = isVertical ? width * 0.9 : width === height ? width * 0.86 : width * 0.78;
  const boxHeight = Math.max(82, lines.length * lineHeight + boxPaddingY * 2);
  const boxX = (width - boxWidth) / 2;
  const boxY = isVertical ? height - boxHeight - 96 : height - boxHeight - 46;

  const badgeText = (topBadge || '').trim();
  const maxBadgeWidth = width * 0.82;
  const badgeFontSize = badgeText.length > 18 ? 24 : 27;
  const badgeWidth = Math.min(maxBadgeWidth, Math.max(185, badgeText.length * 18.5 + 64));
  const badgeY = isVertical ? 54 : 32;

  const enter = easeOutCubic(clamp01(sceneProgress * 8.0));
  const subSlideY = (1 - enter) * 8;

  return (
    <g data-export-layer="hud">
      {/* Top Floating Badge (safely anchored in top HUD zone) */}
      {badgeText && (
        <g
          transform={`translate(${width / 2}, ${badgeY + (1 - enter) * -5})`}
          opacity={Math.max(0.75, enter)}
        >
          <rect
            x={-badgeWidth / 2}
            y={0}
            width={badgeWidth}
            height={54}
            rx={27}
            fill="rgba(15, 23, 42, 0.9)"
            stroke="#fbbf24"
            strokeWidth={3}
          />
          <text
            x={0}
            y={35}
            textAnchor="middle"
            fontSize={badgeFontSize}
            fontWeight="700"
            fill="#f8fafc"
            fontFamily={font}
          >
            {badgeText}
          </text>
        </g>
      )}

      {/* Bottom-Third Dark Translucent Subtitle Pill */}
      {lines.length > 0 && (
        <g transform={`translate(0, ${subSlideY})`} opacity={Math.max(0.78, enter)}>
          <rect
            x={boxX}
            y={boxY}
            width={boxWidth}
            height={boxHeight}
            rx={24}
            fill="rgba(15, 23, 42, 0.9)"
            stroke="rgba(255, 255, 255, 0.16)"
            strokeWidth={2}
          />

          {lines.map((lineTokens, lIdx) => {
            const textY = boxY + boxPaddingY + fontSize * 0.9 + lIdx * lineHeight;
            return (
              <text
                key={`sub-line-${lIdx}`}
                x={width / 2}
                y={textY}
                textAnchor="middle"
                fontSize={fontSize}
                fontWeight="700"
                fontFamily={font}
              >
                {lineTokens.map((tok, tIdx) => (
                  <tspan
                    key={`tok-${lIdx}-${tIdx}`}
                    fill={
                      tok.highlighted
                        ? tok.isCoral
                          ? '#FB7185'
                          : '#FBBF24'
                        : '#F8FAFC'
                    }
                  >
                    {tIdx > 0 ? ' ' : ''}
                    {tok.text}
                  </tspan>
                ))}
              </text>
            );
          })}
        </g>
      )}

      {/* Subtle Bottom Hairline Progress */}
      <rect x={0} y={height - 8} width={width} height={8} fill="rgba(15, 23, 42, 0.35)" />
      <rect
        x={0}
        y={height - 8}
        width={Math.max(0, Math.min(width, width * totalProgress))}
        height={8}
        fill="#38bdf8"
      />
      <rect
        x={0}
        y={height - 12}
        width={Math.max(0, Math.min(width, width * sceneProgress))}
        height={4}
        fill="#fbbf24"
        opacity={0.75}
      />
    </g>
  );
};
