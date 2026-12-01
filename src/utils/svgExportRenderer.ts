import { SceneDnaProject } from '../types/sceneDna';
import { buildHighlightedLines } from '../components/stage/SubtitleOverlayLayer';
import { clamp01, easeOutCubic, getStageDimensions } from './cameraMath';
import { ActiveSceneSnapshot } from './timeSync';

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawExportHudOverlay(
  ctx: CanvasRenderingContext2D,
  project: SceneDnaProject,
  snapshot: ActiveSceneSnapshot | null,
  currentTimeSec: number,
  totalDurationSec: number,
  width: number,
  height: number
) {
  if (!snapshot) return;
  const { scene, progress } = snapshot;
  const isVertical = height > width;
  const fontFamily = "'Hind Siliguri', 'Noto Sans Bengali', sans-serif";
  const enter = easeOutCubic(clamp01(progress * 8.0));
  const subSlideY = (1 - enter) * 8;

  // Top floating badge
  const badgeText = (scene.topBadge || '').trim();
  if (badgeText) {
    ctx.save();
    const badgeFontSize = badgeText.length > 18 ? 24 : 27;
    ctx.font = `700 ${badgeFontSize}px ${fontFamily}`;
    const measuredW = ctx.measureText(badgeText).width;
    const badgeW = Math.min(width * 0.82, Math.max(185, measuredW + 64));
    const badgeH = 54;
    const bx = width / 2 - badgeW / 2;
    const by = (isVertical ? 54 : 32) + (1 - enter) * -5;

    ctx.globalAlpha = Math.max(0.75, enter);
    drawRoundedRectPath(ctx, bx, by, badgeW, badgeH, 27);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, width / 2, by + badgeH / 2 + 1, badgeW - 32);
    ctx.restore();
  }

  // Bottom-third keyword-highlighted subtitle pill
  const maxChars = isVertical ? 26 : width === height ? 30 : 46;
  const lines = buildHighlightedLines(
    scene.narration,
    scene.subtitleHighlightWords || [],
    maxChars
  );

  if (lines.length > 0) {
    ctx.save();
    const baseFontSize = isVertical ? 41 : width === height ? 35 : 37;
    const fontSize = lines.length >= 3 ? Math.round(baseFontSize * 0.88) : baseFontSize;
    const lineHeight = fontSize * 1.4;
    const boxPaddingY = 22;
    const boxWidth = isVertical ? width * 0.9 : width === height ? width * 0.86 : width * 0.78;
    const boxHeight = Math.max(82, lines.length * lineHeight + boxPaddingY * 2);
    const boxX = (width - boxWidth) / 2;
    const boxY = (isVertical ? height - boxHeight - 96 : height - boxHeight - 46) + subSlideY;

    ctx.globalAlpha = Math.max(0.78, enter);
    drawRoundedRectPath(ctx, boxX, boxY, boxWidth, boxHeight, 24);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.stroke();

    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    lines.forEach((tokens, lIdx) => {
      const spaceW = ctx.measureText(' ').width;
      const totalLineW = tokens.reduce((acc, tok, tIdx) => {
        return acc + ctx.measureText(tok.text).width + (tIdx > 0 ? spaceW : 0);
      }, 0);

      const scaleFactor = totalLineW > boxWidth - 48 ? (boxWidth - 48) / totalLineW : 1;
      const effectiveSpaceW = spaceW * scaleFactor;
      let cursorX = width / 2 - (totalLineW * scaleFactor) / 2;
      const textY = boxY + boxPaddingY + fontSize * 0.9 + lIdx * lineHeight;

      tokens.forEach((tok, tIdx) => {
        if (tIdx > 0) cursorX += effectiveSpaceW;
        ctx.fillStyle = tok.highlighted
          ? tok.isCoral
            ? '#FB7185'
            : '#FBBF24'
          : '#F8FAFC';
        const w = ctx.measureText(tok.text).width * scaleFactor;
        ctx.fillText(tok.text, cursorX, textY, w);
        cursorX += w;
      });
    });

    ctx.restore();
  }

  // Bottom progress bar
  const totalProgress =
    totalDurationSec > 0 ? Math.min(1, Math.max(0, currentTimeSec / totalDurationSec)) : 0;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fillRect(0, height - 8, width, 8);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, height - 8, width * totalProgress, 8);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.75)';
  ctx.fillRect(0, height - 12, width * progress, 4);
}

export async function rasterizeVectorStageToCanvas(
  svgEl: SVGSVGElement | null,
  canvas: HTMLCanvasElement | null,
  project: SceneDnaProject,
  snapshot: ActiveSceneSnapshot | null,
  currentTimeSec: number,
  totalDurationSec: number,
  targetWidth?: number,
  targetHeight?: number
): Promise<void> {
  if (!svgEl || !canvas) return;
  const stageDims = getStageDimensions(project.aspectRatio);
  const stageW = stageDims.width;
  const stageH = stageDims.height;
  const outW = targetWidth && targetWidth > 0 ? targetWidth : stageW;
  const outH = targetHeight && targetHeight > 0 ? targetHeight : stageH;

  if (canvas.width !== outW || canvas.height !== outH) {
    canvas.width = outW;
    canvas.height = outH;
  }

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const paintHudScaled = () => {
    ctx.save();
    ctx.scale(outW / stageW, outH / stageH);
    drawExportHudOverlay(
      ctx,
      project,
      snapshot,
      currentTimeSec,
      totalDurationSec,
      stageW,
      stageH
    );
    ctx.restore();
  };

  try {
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('width', String(outW));
    clone.setAttribute('height', String(outH));
    const hudNodes = clone.querySelectorAll('[data-export-layer="hud"]');
    hudNodes.forEach((n) => n.remove());

    const serialized = new XMLSerializer().serializeToString(clone);
    const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, outW, outH);
          ctx.drawImage(img, 0, 0, outW, outH);
          paintHudScaled();
        } finally {
          img.onload = null;
          img.onerror = null;
          img.src = '';
          URL.revokeObjectURL(url);
          resolve();
        }
      };
      img.onerror = () => {
        img.onload = null;
        img.onerror = null;
        img.src = '';
        URL.revokeObjectURL(url);
        resolve();
      };
      img.src = url;
    });
  } catch {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, outW, outH);
    paintHudScaled();
  }
}
