import React from 'react';
import { SceneDnaItem, SceneDnaProject } from '../../types/sceneDna';
import {
  computeCameraRig,
  computeSceneTransition,
  getStageDimensions,
} from '../../utils/cameraMath';
import { ActiveSceneSnapshot } from '../../utils/timeSync';
import { ArticulatedCharacter } from './ArticulatedCharacter';
import { HeroPropsLayer, resolvePropAnchor } from './HeroPropsLayer';
import { SubtitleOverlayLayer } from './SubtitleOverlayLayer';
import { VectorEnvironmentLayer } from './VectorEnvironmentLayer';

interface VectorStageProps {
  project: SceneDnaProject;
  snapshot: ActiveSceneSnapshot | null;
  previousScene?: SceneDnaItem | null;
  currentTimeSec: number;
  ambientTimeSec: number;
  totalDurationSec: number;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  hideOverlayForExport?: boolean;
  disableHeavyFilters?: boolean;
}

export const VectorStage: React.FC<VectorStageProps> = ({
  project,
  snapshot,
  previousScene = null,
  currentTimeSec,
  ambientTimeSec,
  totalDurationSec,
  svgRef,
  hideOverlayForExport = false,
  disableHeavyFilters = false,
}) => {
  const { width, height } = getStageDimensions(project.aspectRatio);
  const isVertical = project.aspectRatio === '9:16';
  const isSquare = project.aspectRatio === '1:1';

  if (!snapshot) {
    return (
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full block select-none"
      >
        <rect x={0} y={0} width={width} height={height} fill="#0f172a" />
        <text
          x={width / 2}
          y={height / 2}
          textAnchor="middle"
          fontSize="42"
          fill="#94a3b8"
          fontFamily="'Hind Siliguri', 'Noto Sans Bengali', sans-serif"
        >
          কোনো সিন পাওয়া যায়নি
        </text>
      </svg>
    );
  }

  const { scene, progress, elapsedInSceneSec, index } = snapshot;

  const transition = computeSceneTransition(
    elapsedInSceneSec,
    scene.durationSec,
    index,
    scene.cameraAction
  );

  const shouldBlurBg =
    Boolean(scene.blurBackground) ||
    scene.shotType === 'prop_closeup' ||
    scene.cameraAction === 'face_closeup';

  const charScaleBase = isVertical ? 1.52 : isSquare ? 1.24 : 1.28;
  const charBaseY = isVertical ? height * 0.52 : height * 0.52;

  const hasPropsOnRight = scene.heroProps?.some(
    (p) => p.position === 'right' || p.position === 'center'
  );
  const hasPropsOnLeft = scene.heroProps?.some((p) => p.position === 'left');

  let primaryX = width * 0.5;
  if (scene.shotType === 'two_characters') {
    primaryX = isVertical ? width * 0.33 : width * 0.35;
  } else if (scene.shotType === 'character_with_props') {
    if (hasPropsOnRight && !hasPropsOnLeft) {
      primaryX = isVertical ? width * 0.34 : width * 0.32;
    } else if (hasPropsOnLeft && !hasPropsOnRight) {
      primaryX = isVertical ? width * 0.66 : width * 0.68;
    }
  }

  const secondaryX = isVertical ? width * 0.68 : width * 0.65;
  const showPrimaryCharacter =
    scene.shotType !== 'prop_closeup' && scene.shotType !== 'map_overview';

  let focusX = showPrimaryCharacter ? primaryX : width / 2;
  let focusY = charBaseY - 24 * charScaleBase;

  if (scene.cameraAction === 'face_closeup' && showPrimaryCharacter) {
    focusX = primaryX;
    focusY = charBaseY - 96 * charScaleBase;
  } else if (
    scene.cameraAction === 'prop_closeup' ||
    scene.shotType === 'prop_closeup' ||
    scene.shotType === 'map_overview'
  ) {
    const props = scene.heroProps || [];
    const focalProp =
      props.find(
        (p) =>
          p.type !== 'status_badge' &&
          p.type !== 'speech_bubble' &&
          p.type !== 'sfx_visual_cue'
      ) || props[0];
    if (focalProp) {
      const anchor = resolvePropAnchor(
        focalProp,
        scene.shotType,
        project.aspectRatio,
        width,
        height,
        0
      );
      focusX = anchor.x;
      focusY = anchor.y;
    }
  }

  const rig = computeCameraRig(
    scene.cameraAction,
    scene.shotType,
    progress,
    width,
    height,
    { focusX, focusY }
  );

  const envChanged =
    transition.isTransitioning &&
    Boolean(previousScene) &&
    previousScene?.environment !== scene.environment;

  const hasEnterTransform =
    transition.enterTranslateX !== 0 ||
    transition.enterTranslateY !== 0 ||
    transition.enterScale !== 1;

  const enterTransformAttr = hasEnterTransform
    ? `translate(${width / 2 + transition.enterTranslateX}, ${
        height / 2 + transition.enterTranslateY
      }) scale(${transition.enterScale}) translate(${-width / 2}, ${-height / 2})`
    : undefined;

  const totalProgress =
    totalDurationSec > 0 ? Math.min(1, Math.max(0, currentTimeSec / totalDurationSec)) : 0;

  const sceneContext = `${scene.topBadge || ''} ${scene.narration || ''}`;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${width} ${height}`}
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full block select-none"
    >
      {/* Layer 1: Environment & Depth (snappy background cross-dissolve only if environment changed; zero foreground ghosting) */}
      {envChanged && previousScene && (
        <VectorEnvironmentLayer
          environment={previousScene.environment}
          width={width}
          height={height}
          timeSec={ambientTimeSec}
          blurBackground={false}
          disableHeavyFilters={true}
        />
      )}
      <g opacity={envChanged ? transition.enterProgress : undefined}>
        <VectorEnvironmentLayer
          environment={scene.environment}
          width={width}
          height={height}
          timeSec={ambientTimeSec}
          blurBackground={shouldBlurBg}
          disableHeavyFilters={disableHeavyFilters}
        />
      </g>

      {/* Active beat foreground (Layers 2–4): outgoing characters/props exit immediately on cut */}
      <g
        opacity={transition.enterOpacity < 1 ? transition.enterOpacity : undefined}
        transform={enterTransformAttr}
      >
        {/* Layer 2: Camera Rig wrapping Layer 3 (Characters) & Layer 4 (Hero Props) */}
        <g transform={`translate(${rig.translateX}, ${rig.translateY}) scale(${rig.scale})`}>
          {/* Layer 3: Articulated Vector Characters */}
          {showPrimaryCharacter && scene.character && (
            <ArticulatedCharacter
              role={scene.character.role}
              expression={scene.character.expression}
              pose={scene.character.pose}
              isTalking={scene.character.isTalking}
              timeSec={ambientTimeSec}
              sceneProgress={progress}
              x={primaryX}
              y={charBaseY}
              scale={charScaleBase}
            />
          )}

          {scene.shotType === 'two_characters' && scene.secondaryCharacter && (
            <ArticulatedCharacter
              role={scene.secondaryCharacter.role}
              expression={scene.secondaryCharacter.expression}
              pose={scene.secondaryCharacter.pose}
              isTalking={scene.secondaryCharacter.isTalking}
              timeSec={ambientTimeSec + 0.6}
              sceneProgress={progress}
              x={secondaryX}
              y={charBaseY}
              scale={charScaleBase * 0.96}
              flipX={true}
            />
          )}

          {/* Layer 4: Hero Props & Close-Up Cards */}
          <HeroPropsLayer
            heroProps={scene.heroProps || []}
            shotType={scene.shotType}
            aspectRatio={project.aspectRatio}
            width={width}
            height={height}
            progress={progress}
            timeSec={ambientTimeSec}
            sceneContext={sceneContext}
          />
        </g>
      </g>

      {/* Layer 5: Top Badge & Highlighted Bangla Subtitles */}
      {!hideOverlayForExport && (
        <SubtitleOverlayLayer
          narration={scene.narration}
          highlightWords={scene.subtitleHighlightWords || []}
          topBadge={scene.topBadge}
          width={width}
          height={height}
          sceneProgress={progress}
          totalProgress={totalProgress}
        />
      )}
    </svg>
  );
};
