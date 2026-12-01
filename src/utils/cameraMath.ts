import { AspectRatio, CameraAction, ExportQualityPreset, ShotType } from '../types/sceneDna';

export interface StageDimensions {
  width: number;
  height: number;
}

export interface CameraRigTransform {
  scale: number;
  translateX: number;
  translateY: number;
}

export interface CameraFocusTarget {
  focusX?: number;
  focusY?: number;
}

export interface SceneTransitionState {
  isTransitioning: boolean;
  enterProgress: number; // 0 -> 1 over first ~0.3s
  enterOpacity: number;
  enterTranslateX: number;
  enterTranslateY: number;
  enterScale: number;
  outgoingOpacity: number;
}

export function getStageDimensions(aspectRatio: AspectRatio): StageDimensions {
  switch (aspectRatio) {
    case '9:16':
      return { width: 1080, height: 1920 };
    case '1:1':
      return { width: 1080, height: 1080 };
    case '16:9':
    default:
      return { width: 1920, height: 1080 };
  }
}

export interface ExportPresetConfig {
  id: ExportQualityPreset;
  label: string;
  width: number;
  height: number;
  fps: number;
  videoBitsPerSecond: number;
}

export function getExportPresetConfig(
  aspectRatio: AspectRatio,
  preset: ExportQualityPreset
): ExportPresetConfig {
  const is720p = preset === 'standard_24' || preset === 'standard_30';
  const fps = preset === 'standard_24' ? 24 : 30;
  const videoBitsPerSecond =
    preset === 'standard_24' ? 2_500_000 : preset === 'standard_30' ? 3_200_000 : 4_500_000;

  let width = 1920;
  let height = 1080;
  if (aspectRatio === '9:16') {
    width = is720p ? 720 : 1080;
    height = is720p ? 1280 : 1920;
  } else if (aspectRatio === '1:1') {
    width = is720p ? 720 : 1080;
    height = is720p ? 720 : 1080;
  } else {
    width = is720p ? 1280 : 1920;
    height = is720p ? 720 : 1080;
  }

  const label =
    preset === 'standard_24'
      ? 'স্ট্যান্ডার্ড 720p · 24 FPS (দ্রুত ও স্মুথ)'
      : preset === 'standard_30'
      ? 'স্ট্যান্ডার্ড+ 720p · 30 FPS (ব্যালেন্সড)'
      : 'হাই কোয়ালিটি 1080p · 30 FPS (Full HD)';

  return { id: preset, label, width, height, fps, videoBitsPerSecond };
}

export function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

export function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Smooth spring overshoot curve inspired by CSS cubic-bezier(0.34, 1.56, 0.64, 1)
 * so both live SVG and video export frames get identical bouncy pop-in timing.
 */
export function springPop(t: number): number {
  const x = clamp01(t);
  if (x === 0) return 0;
  if (x === 1) return 1;
  const c1 = 1.70158 * 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/**
 * Computes snappy 150ms–220ms entrance transition values with zero ghosting or lag.
 */
export function computeSceneTransition(
  elapsedInSceneSec: number,
  durationSec: number,
  sceneIndex: number,
  cameraAction: CameraAction
): SceneTransitionState {
  const transitionWindow = Math.min(0.22, Math.max(0.15, durationSec * 0.14));
  const rawT = clamp01(elapsedInSceneSec / transitionWindow);
  const eased = easeOutCubic(rawT);
  const isTransitioning = sceneIndex > 0 && rawT < 1;

  if (sceneIndex <= 0) {
    return {
      isTransitioning: false,
      enterProgress: eased,
      enterOpacity: Number((0.88 + 0.12 * eased).toFixed(3)),
      enterTranslateX: 0,
      enterTranslateY: Number(((1 - eased) * 8).toFixed(2)),
      enterScale: Number((0.988 + 0.012 * eased).toFixed(4)),
      outgoingOpacity: 0,
    };
  }

  let slideX = 0;
  let slideY = 0;
  let startScale = 0.985;

  if (cameraAction === 'pan_reveal') {
    slideX = (1 - eased) * 24;
    startScale = 1.0;
  } else if (cameraAction === 'prop_closeup' || cameraAction === 'face_closeup') {
    slideY = (1 - eased) * 10;
    startScale = 0.97 + 0.03 * eased;
  } else if (cameraAction === 'zoom_out_reveal') {
    startScale = 1.028 - 0.028 * eased;
  } else {
    slideY = (1 - eased) * 8;
    startScale = 0.984 + 0.016 * eased;
  }

  return {
    isTransitioning,
    enterProgress: eased,
    enterOpacity: Number((0.82 + 0.18 * eased).toFixed(3)),
    enterTranslateX: Number(slideX.toFixed(2)),
    enterTranslateY: Number(slideY.toFixed(2)),
    enterScale: Number(startScale.toFixed(4)),
    outgoingOpacity: isTransitioning ? Number((1 - eased).toFixed(3)) : 0,
  };
}

/**
 * Dynamic Camera Rig with focal-target tracking and safe viewport clamping.
 */
export function computeCameraRig(
  cameraAction: CameraAction,
  shotType: ShotType,
  progress: number,
  width: number,
  height: number,
  target?: CameraFocusTarget
): CameraRigTransform {
  try {
    const p = easeInOutCubic(progress);
    const enter = easeOutCubic(clamp01(progress * 1.85));
    const settleDrift = easeInOutCubic(clamp01((progress - 0.35) / 0.65));
    const isVertical = height > width;

    const cx = width / 2;
    const cy = height / 2;
    const fx = Number.isFinite(target?.focusX) ? (target!.focusX as number) : cx;
    const fy = Number.isFinite(target?.focusY) ? (target!.focusY as number) : cy;

    let scale = 1.0;
    let targetX = cx;
    let targetY = cy;
    let driftX = 0;
    let driftY = 0;

    switch (cameraAction) {
      case 'wide_shot': {
        scale = 0.97 + 0.06 * p;
        driftX = (p - 0.5) * (width * 0.025);
        driftY = Math.sin(p * Math.PI) * -8;
        break;
      }
      case 'medium_shot': {
        scale = 1.06 + 0.07 * p;
        targetX = cx + (fx - cx) * 0.35;
        targetY = cy + (fy - cy) * 0.35;
        driftY = isVertical ? -14 * p : 8 * p;
        break;
      }
      case 'medium_shot_zoom_in': {
        scale = 1.04 + 0.2 * p; // 1.04 -> 1.24
        targetX = cx + (fx - cx) * (0.35 + 0.45 * p);
        targetY = cy + (fy - cy) * (0.35 + 0.45 * p);
        break;
      }
      case 'face_closeup': {
        const peakScale = isVertical ? 1.38 : 1.44;
        scale = 1.14 + (peakScale - 1.14) * enter + 0.04 * settleDrift;
        targetX = cx + (fx - cx) * (0.55 + 0.4 * enter);
        targetY = cy + (fy - cy) * (0.55 + 0.4 * enter);
        break;
      }
      case 'prop_closeup': {
        const peakScale = isVertical ? 1.26 : 1.3;
        scale = 1.08 + (peakScale - 1.08) * enter + 0.03 * settleDrift;
        targetX = cx + (fx - cx) * (0.5 + 0.42 * enter);
        targetY = cy + (fy - cy) * (0.5 + 0.42 * enter);
        break;
      }
      case 'pan_reveal': {
        scale = 1.13 + 0.04 * Math.sin(p * Math.PI);
        targetX = cx;
        targetY = cy + (isVertical ? -10 : 4);
        driftX = (0.5 - p) * (width * 0.09);
        driftY = (p - 0.5) * (height * 0.02);
        break;
      }
      case 'zoom_out_reveal': {
        scale = 1.28 - 0.26 * enter; // 1.28 -> 1.02
        targetX = cx + (fx - cx) * (1 - enter) * 0.65;
        targetY = cy + (fy - cy) * (1 - enter) * 0.65;
        break;
      }
      default: {
        scale = 1.0 + 0.08 * p;
      }
    }

    if (shotType === 'map_overview' && cameraAction !== 'face_closeup') {
      scale = Math.min(scale, 1.15);
      driftX *= 0.4;
    }

    // Compute camera translation so (targetX, targetY) maps to screen center + drift
    let translateX = cx - targetX * scale + driftX;
    let translateY = cy - targetY * scale + driftY;

    // Clamp excessive pan so edges stay well-composed inside viewport
    const maxPanX = Math.max(width * 0.14, (scale - 1) * width * 0.55);
    const maxPanY = Math.max(height * 0.12, (scale - 1) * height * 0.55);
    const baseCenterTx = cx - cx * scale;
    const baseCenterTy = cy - cy * scale;

    translateX = clamp(translateX, baseCenterTx - maxPanX, baseCenterTx + maxPanX);
    translateY = clamp(translateY, baseCenterTy - maxPanY, baseCenterTy + maxPanY);

    return {
      scale: Number(scale.toFixed(4)),
      translateX: Number(translateX.toFixed(2)),
      translateY: Number(translateY.toFixed(2)),
    };
  } catch {
    return { scale: 1, translateX: 0, translateY: 0 };
  }
}
