import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Film,
  Music,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AudioAssetInfo, ExportQualityPreset, SceneDnaProject } from '../types/sceneDna';
import { getExportPresetConfig, getStageDimensions } from '../utils/cameraMath';
import {
  disposeSfxAudioContext,
  getSceneSfxCue,
  playSynthesizedSfxCue,
  unlockSfxAudio,
} from '../utils/sfxEngine';
import { rasterizeVectorStageToCanvas } from '../utils/svgExportRenderer';
import {
  buildExportSegments,
  buildSceneChapters,
  copyTextSafely,
  findSceneAtTime,
  formatFileSize,
  formatTimeMMSS,
  getSceneStartTimes,
  getTotalDuration,
} from '../utils/timeSync';
import { VectorStage } from './stage/VectorStage';

interface CanvasStageTabProps {
  project: SceneDnaProject;
  audioAsset: AudioAssetInfo | null;
  speechFallbackEnabled: boolean;
}

type ExportState = 'idle' | 'recording' | 'ready' | 'error';

interface ExportedVideoInfo {
  url: string;
  mimeType: string;
  extension: 'mp4' | 'webm';
  sizeBytes: number;
  segmentLabel?: string;
}

interface ExportMimeCandidate {
  mimeType: string;
  extension: 'mp4' | 'webm';
}

function getExportMimeCandidates(hasAudioTrack: boolean): ExportMimeCandidate[] {
  if (typeof MediaRecorder === 'undefined') return [];

  const rawCandidates: ExportMimeCandidate[] = [
    // Prioritize MP4 (H.264 / AAC) first
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1.4d001f,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4;codecs=h264,aac', extension: 'mp4' },
    ...(hasAudioTrack
      ? []
      : [
          { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4' as const },
          { mimeType: 'video/mp4;codecs=h264', extension: 'mp4' as const },
        ]),
    { mimeType: 'video/mp4', extension: 'mp4' },
    // Clean WebM fallback
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=h264,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
  ];

  const supported: ExportMimeCandidate[] = [];
  for (const item of rawCandidates) {
    try {
      if (MediaRecorder.isTypeSupported(item.mimeType)) {
        supported.push(item);
      }
    } catch {
      // Ignore probe error
    }
  }
  return supported;
}

function probePrimaryBrowserFormat(hasAudioTrack: boolean): 'mp4' | 'webm' | 'unsupported' {
  if (typeof MediaRecorder === 'undefined') return 'unsupported';
  const list = getExportMimeCandidates(hasAudioTrack);
  if (list.length > 0) {
    return list[0].extension;
  }
  return 'webm';
}

export const CanvasStageTab: React.FC<CanvasStageTabProps> = ({
  project,
  audioAsset,
  speechFallbackEnabled,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const exportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageAudioRef = useRef<HTMLAudioElement | null>(null);

  const rafIdRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);
  const currentTimeRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(false);
  const lastSpokenSceneIdRef = useRef<string | null>(null);
  const triggeredSfxKeysRef = useRef<Set<string>>(new Set());
  const rasterizingRef = useRef<boolean>(false);
  const recordingStartPerfRef = useRef<number>(0);
  const lastExportPaintPerfRef = useRef<number>(0);
  const copiedTimerRef = useRef<number | null>(null);

  // MediaRecorder export refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const exportChunksRef = useRef<BlobPart[]>([]);
  const exportAudioCtxRef = useRef<AudioContext | null>(null);
  const exportAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const exportStreamRef = useRef<MediaStream | null>(null);
  const isRecordingRef = useRef<boolean>(false);
  const recordingRangeRef = useRef<{ startSec: number; endSec: number; segmentId: string }>({
    startSec: 0,
    endSec: 0,
    segmentId: 'full',
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [sfxVolume, setSfxVolume] = useState(0.32);
  const [copiedCueSheet, setCopiedCueSheet] = useState(false);
  const [showAllSfxCues, setShowAllSfxCues] = useState(false);

  const [exportPreset, setExportPreset] = useState<ExportQualityPreset>('standard_30');
  const [selectedSegmentId, setSelectedSegmentId] = useState<string>('full');
  const [exportState, setExportState] = useState<ExportState>('idle');
  const [exportStatus, setExportStatus] = useState<string>('');
  const [exportWarning, setExportWarning] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportedVideo, setExportedVideo] = useState<ExportedVideoInfo | null>(null);

  const totalDuration = useMemo(() => getTotalDuration(project.scenes), [project.scenes]);
  const sceneStarts = useMemo(() => getSceneStartTimes(project.scenes), [project.scenes]);
  const chapters = useMemo(
    () => buildSceneChapters(project.scenes, sceneStarts),
    [project.scenes, sceneStarts]
  );
  const exportSegments = useMemo(() => buildExportSegments(totalDuration), [totalDuration]);

  useEffect(() => {
    if (!exportSegments.some((seg) => seg.id === selectedSegmentId)) {
      setSelectedSegmentId('full');
    }
  }, [exportSegments, selectedSegmentId]);

  const activeExportSegment = useMemo(
    () => exportSegments.find((seg) => seg.id === selectedSegmentId) || exportSegments[0],
    [exportSegments, selectedSegmentId]
  );

  const stageDims = useMemo(
    () => getStageDimensions(project.aspectRatio),
    [project.aspectRatio]
  );
  const exportPresetConfig = useMemo(
    () => getExportPresetConfig(project.aspectRatio, exportPreset),
    [project.aspectRatio, exportPreset]
  );
  const exportPresetRef = useRef(exportPresetConfig);
  exportPresetRef.current = exportPresetConfig;

  const browserPreferredFormat = useMemo(
    () => probePrimaryBrowserFormat(Boolean(audioAsset)),
    [audioAsset]
  );

  const activeSnapshot = useMemo(
    () => findSceneAtTime(project.scenes, currentTimeSec),
    [project.scenes, currentTimeSec]
  );

  const cancelSpeechSafely = useCallback(() => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore
    }
    lastSpokenSceneIdRef.current = null;
  }, []);

  const speakSceneSafely = useCallback(
    (sceneId: string, text: string) => {
      if (audioAsset || !speechFallbackEnabled || isMuted || isRecordingRef.current) return;
      if (lastSpokenSceneIdRef.current === sceneId) return;
      lastSpokenSceneIdRef.current = sceneId;

      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = 'bn-BD';
          utterance.rate = 1.0;
          window.speechSynthesis.speak(utterance);
        }
      } catch {
        // Ignore
      }
    },
    [audioAsset, speechFallbackEnabled, isMuted]
  );

  const handleSceneTriggersAtTime = useCallback(
    (timeSec: number) => {
      const snap = findSceneAtTime(project.scenes, timeSec);
      if (!snap || !isPlayingRef.current) return;

      speakSceneSafely(String(snap.scene.id), snap.scene.narration);

      if (sfxEnabled && !isMuted && !isRecordingRef.current) {
        const cue = getSceneSfxCue(snap.scene);
        const key = `${snap.scene.id}-${snap.index}`;
        if (
          !triggeredSfxKeysRef.current.has(key) &&
          snap.elapsedInSceneSec >= cue.timeOffsetSec &&
          snap.elapsedInSceneSec - cue.timeOffsetSec < 0.45
        ) {
          triggeredSfxKeysRef.current.add(key);
          playSynthesizedSfxCue(cue, sfxVolume);
        }
      }
    },
    [isMuted, project.scenes, sfxEnabled, sfxVolume, speakSceneSafely]
  );

  const stopPlaybackLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    lastFrameTimeRef.current = null;
    isPlayingRef.current = false;
    setIsPlaying(false);

    const audioEl = stageAudioRef.current;
    if (audioEl && !audioEl.paused) {
      try {
        audioEl.pause();
      } catch {
        // Ignore
      }
    }
    cancelSpeechSafely();
  }, [cancelSpeechSafely]);

  const cleanupExportResources = useCallback(() => {
    isRecordingRef.current = false;
    if (exportAudioSourceRef.current) {
      try {
        exportAudioSourceRef.current.stop();
        exportAudioSourceRef.current.disconnect();
      } catch {
        // Ignore
      }
      exportAudioSourceRef.current = null;
    }
    if (exportAudioCtxRef.current) {
      try {
        void exportAudioCtxRef.current.close();
      } catch {
        // Ignore
      }
      exportAudioCtxRef.current = null;
    }
    if (exportStreamRef.current) {
      exportStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore
        }
      });
      exportStreamRef.current = null;
    }
  }, []);

  const paintExportFrame = useCallback(
    (timeSec: number) => {
      if (!isRecordingRef.current || rasterizingRef.current) return;
      const preset = exportPresetRef.current;
      rasterizingRef.current = true;
      const snap = findSceneAtTime(project.scenes, timeSec);
      void rasterizeVectorStageToCanvas(
        svgRef.current,
        exportCanvasRef.current,
        project,
        snap,
        timeSec,
        totalDuration,
        preset.width,
        preset.height
      )
        .catch(() => {
          // Ignore transient frame rasterize error
        })
        .finally(() => {
          rasterizingRef.current = false;
        });
    },
    [project, totalDuration]
  );

  // Clamp timeline if scenes change
  useEffect(() => {
    if (currentTimeRef.current > totalDuration) {
      currentTimeRef.current = 0;
      setCurrentTimeSec(0);
    }
  }, [totalDuration]);

  useEffect(() => {
    if (stageAudioRef.current) {
      stageAudioRef.current.muted = isMuted;
    }
    if (isMuted) {
      cancelSpeechSafely();
    }
  }, [isMuted, cancelSpeechSafely]);

  useEffect(() => {
    return () => {
      stopPlaybackLoop();
      disposeSfxAudioContext();
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      cleanupExportResources();
    };
  }, [stopPlaybackLoop, cleanupExportResources]);

  useEffect(() => {
    return () => {
      if (exportedVideo?.url) {
        URL.revokeObjectURL(exportedVideo.url);
      }
    };
  }, [exportedVideo]);

  const finishRecordingIfActive = useCallback(() => {
    if (
      isRecordingRef.current &&
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === 'recording'
    ) {
      setExportStatus('ভিডিও ফাইল তৈরি হচ্ছে...');
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
  }, []);

  const runLoop = useCallback(
    (now: number) => {
      if (!isPlayingRef.current) return;

      const audioEl = stageAudioRef.current;
      let nextTime = currentTimeRef.current;
      const activeEndTime = isRecordingRef.current
        ? recordingRangeRef.current.endSec
        : totalDuration;

      if (isRecordingRef.current) {
        // Lock export clock strictly to wall-clock starting at segment startSec so recorded video & audio never drift
        nextTime =
          recordingRangeRef.current.startSec +
          Math.max(0, (performance.now() - recordingStartPerfRef.current) / 1000);
        const minFrameGapMs = (1000 / exportPresetRef.current.fps) * 0.85;
        if (now - lastExportPaintPerfRef.current >= minFrameGapMs) {
          lastExportPaintPerfRef.current = now;
          paintExportFrame(Math.min(nextTime, activeEndTime));
        }
      } else if (audioAsset && audioEl && !audioEl.paused) {
        nextTime = Number.isFinite(audioEl.currentTime) ? audioEl.currentTime : nextTime;
      } else {
        if (lastFrameTimeRef.current === null) {
          lastFrameTimeRef.current = now;
        }
        const dt = Math.min(0.05, Math.max(0, (now - lastFrameTimeRef.current) / 1000));
        lastFrameTimeRef.current = now;
        nextTime += dt;
      }

      if (nextTime >= activeEndTime) {
        currentTimeRef.current = activeEndTime;
        setCurrentTimeSec(activeEndTime);
        if (isRecordingRef.current) {
          paintExportFrame(activeEndTime);
        }
        stopPlaybackLoop();
        finishRecordingIfActive();
        return;
      }

      currentTimeRef.current = nextTime;
      setCurrentTimeSec(nextTime);
      handleSceneTriggersAtTime(nextTime);

      rafIdRef.current = requestAnimationFrame(runLoop);
    },
    [
      audioAsset,
      finishRecordingIfActive,
      handleSceneTriggersAtTime,
      paintExportFrame,
      stopPlaybackLoop,
      totalDuration,
    ]
  );

  const startPlayback = useCallback(
    async (fromTimeSec?: number) => {
      if (totalDuration <= 0 || project.scenes.length === 0) return;

      const startAt =
        fromTimeSec !== undefined
          ? fromTimeSec
          : currentTimeRef.current >= totalDuration - 0.05
          ? 0
          : currentTimeRef.current;

      currentTimeRef.current = startAt;
      setCurrentTimeSec(startAt);
      lastSpokenSceneIdRef.current = null;
      triggeredSfxKeysRef.current.clear();

      if (audioAsset && stageAudioRef.current && !isRecordingRef.current) {
        try {
          stageAudioRef.current.currentTime = Math.min(
            startAt,
            Math.max(0, audioAsset.durationSec - 0.05)
          );
          stageAudioRef.current.muted = isMuted;
          await stageAudioRef.current.play();
        } catch {
          // Continue visual playback if audio autoplay blocked
        }
      }

      isPlayingRef.current = true;
      setIsPlaying(true);
      lastFrameTimeRef.current = null;
      if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = requestAnimationFrame(runLoop);
    },
    [audioAsset, isMuted, project.scenes.length, runLoop, totalDuration]
  );

  const handleTogglePlay = () => {
    unlockSfxAudio();
    if (isPlaying) {
      stopPlaybackLoop();
    } else {
      void startPlayback();
    }
  };

  const handleRestart = () => {
    unlockSfxAudio();
    stopPlaybackLoop();
    currentTimeRef.current = 0;
    setCurrentTimeSec(0);
    triggeredSfxKeysRef.current.clear();
    if (stageAudioRef.current) {
      try {
        stageAudioRef.current.currentTime = 0;
      } catch {
        // Ignore
      }
    }
  };

  const handleSeek = (timeSec: number) => {
    unlockSfxAudio();
    const clamped = Math.max(0, Math.min(totalDuration, timeSec));
    currentTimeRef.current = clamped;
    setCurrentTimeSec(clamped);
    lastSpokenSceneIdRef.current = null;
    triggeredSfxKeysRef.current.clear();
    if (stageAudioRef.current && audioAsset) {
      try {
        stageAudioRef.current.currentTime = Math.min(clamped, audioAsset.durationSec);
      } catch {
        // Ignore
      }
    }
  };

  const handleJumpScene = (delta: -1 | 1) => {
    if (!activeSnapshot) return;
    unlockSfxAudio();
    const targetIdx = Math.max(
      0,
      Math.min(project.scenes.length - 1, activeSnapshot.index + delta)
    );
    const targetTime = sceneStarts[targetIdx] ?? 0;
    handleSeek(targetTime);
    if (sfxEnabled && !isMuted && !isPlayingRef.current) {
      const targetScene = project.scenes[targetIdx];
      if (targetScene) {
        playSynthesizedSfxCue(getSceneSfxCue(targetScene), sfxVolume);
      }
    }
  };

  const handleStartExport = async () => {
    setExportError(null);
    setExportWarning(null);
    setExportStatus('ভিডিও এনকোডার ও ক্যানভাস প্রস্তুত হচ্ছে...');

    const canvas = exportCanvasRef.current;
    if (!canvas) {
      setExportError('এক্সপোর্ট ক্যানভাস প্রস্তুত নয়।');
      return;
    }

    if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
      setExportError(
        'আপনার বর্তমান ব্রাউজারটি সরাসরি ভিডিও রেকর্ডিং (MediaRecorder / captureStream) সমর্থন করে না। অনুগ্রহ করে ডেস্কটপ Chrome বা Edge ব্যবহার করুন।'
      );
      setExportState('error');
      return;
    }

    stopPlaybackLoop();
    cleanupExportResources();

    if (exportedVideo?.url) {
      URL.revokeObjectURL(exportedVideo.url);
      setExportedVideo(null);
    }

    const preset = exportPresetConfig;
    const segStart = activeExportSegment?.startSec ?? 0;
    const segEnd = activeExportSegment?.endSec ?? totalDuration;
    const segDuration = Math.max(0.5, segEnd - segStart);
    recordingRangeRef.current = {
      startSec: segStart,
      endSec: segEnd,
      segmentId: activeExportSegment?.id || 'full',
    };

    try {
      canvas.width = preset.width;
      canvas.height = preset.height;

      // Paint initial frame at segment start before starting stream
      const firstSnap = findSceneAtTime(project.scenes, segStart);
      await rasterizeVectorStageToCanvas(
        svgRef.current,
        canvas,
        project,
        firstSnap,
        segStart,
        totalDuration,
        preset.width,
        preset.height
      );

      const canvasStream = canvas.captureStream(preset.fps);
      const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

      if (audioAsset) {
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            if (ctx.state === 'suspended') {
              await ctx.resume();
            }
            exportAudioCtxRef.current = ctx;
            const arrayBuf = await audioAsset.file.arrayBuffer();
            const decoded = await ctx.decodeAudioData(arrayBuf);
            const dest = ctx.createMediaStreamDestination();
            const srcNode = ctx.createBufferSource();
            srcNode.buffer = decoded;
            srcNode.connect(dest);
            if (!isMuted) {
              srcNode.connect(ctx.destination);
            }
            exportAudioSourceRef.current = srcNode;
            dest.stream.getAudioTracks().forEach((t) => combinedTracks.push(t));
            const audioOffset = Math.min(segStart, Math.max(0, decoded.duration - 0.05));
            const audioPlayDur = Math.max(0.1, Math.min(segDuration, decoded.duration - audioOffset));
            srcNode.start(0, audioOffset, audioPlayDur);
          } else {
            setExportWarning(
              'আপনার ব্রাউজারে AudioContext সমর্থিত নয়; অডিও ছাড়াই ভিডিও রেকর্ড করা হচ্ছে।'
            );
          }
        } catch {
          setExportWarning(
            'অডিও স্ট্রিম সংযুক্ত করা যায়নি; ব্রাউজার মেমোরি বা ফরম্যাট সীমাবদ্ধতার কারণে অডিও ছাড়াই ভিডিও রেকর্ড করা হচ্ছে।'
          );
          if (exportAudioCtxRef.current) {
            try {
              void exportAudioCtxRef.current.close();
            } catch {
              // Ignore
            }
            exportAudioCtxRef.current = null;
          }
        }
      }

      const finalStream = new MediaStream(combinedTracks);
      exportStreamRef.current = finalStream;

      const hasAudioTrack = combinedTracks.some((t) => t.kind === 'audio');
      const candidates = getExportMimeCandidates(hasAudioTrack);

      let recorder: MediaRecorder | null = null;
      let chosenCandidate: ExportMimeCandidate | null = null;

      for (const candidate of candidates) {
        try {
          recorder = new MediaRecorder(finalStream, {
            mimeType: candidate.mimeType,
            videoBitsPerSecond: preset.videoBitsPerSecond,
          });
          chosenCandidate = candidate;
          break;
        } catch {
          try {
            recorder = new MediaRecorder(finalStream, { mimeType: candidate.mimeType });
            chosenCandidate = candidate;
            break;
          } catch {
            // Try next candidate
          }
        }
      }

      if (!recorder) {
        try {
          recorder = new MediaRecorder(finalStream, {
            videoBitsPerSecond: preset.videoBitsPerSecond,
          });
        } catch {
          recorder = new MediaRecorder(finalStream);
        }
      }

      const detectedMime = (recorder.mimeType || chosenCandidate?.mimeType || 'video/webm').toLowerCase();
      const detectedExt: 'mp4' | 'webm' = detectedMime.includes('mp4') ? 'mp4' : 'webm';

      if (detectedExt === 'webm') {
        setExportWarning((prev) =>
          prev
            ? `${prev} (নোট: ব্রাউজারে সরাসরি MP4 না থাকায় WebM ফরম্যাটে রেকর্ড হচ্ছে।)`
            : 'এই ব্রাউজারে সরাসরি MP4 (H.264/AAC) এনকোডিং পাওয়া যায়নি; তাই WebM ফরম্যাটে রেকর্ড করা হচ্ছে।'
        );
      }

      mediaRecorderRef.current = recorder;
      exportChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          exportChunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = () => {
        exportChunksRef.current = [];
        stopPlaybackLoop();
        cleanupExportResources();
        setExportState('error');
        setExportStatus('');
        setExportError(
          'ভিডিও রেকর্ডিংয়ের সময় ব্রাউজার থেকে একটি ত্রুটি এসেছে। দীর্ঘ ভিডিও হলে ৭২০p প্রিসেট ও সেগমেন্ট-ভিত্তিক এক্সপোর্ট চেষ্টা করুন।'
        );
      };

      recorder.onstop = () => {
        const chunks = exportChunksRef.current;
        exportChunksRef.current = [];
        cleanupExportResources();

        if (!chunks || chunks.length === 0) {
          setExportState('error');
          setExportStatus('');
          setExportError('কোনো ভিডিও ডেটা রেকর্ড হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
          return;
        }

        try {
          const finalMime = recorder?.mimeType || chosenCandidate?.mimeType || 'video/webm';
          const ext: 'mp4' | 'webm' = finalMime.toLowerCase().includes('mp4') ? 'mp4' : 'webm';
          const blob = new Blob(chunks, { type: finalMime });
          const url = URL.createObjectURL(blob);

          setExportedVideo({
            url,
            mimeType: finalMime,
            extension: ext,
            sizeBytes: blob.size,
            segmentLabel:
              recordingRangeRef.current.segmentId !== 'full'
                ? recordingRangeRef.current.segmentId
                : undefined,
          });
          setExportStatus(`${ext.toUpperCase()} ভিডিও সফলভাবে প্রস্তুত হয়েছে!`);
          setExportState('ready');
        } catch {
          setExportState('error');
          setExportStatus('');
          setExportError(
            'ব্রাউজারের মেমোরি সীমাবদ্ধতার কারণে ফাইল তৈরি করা যায়নি। অনুগ্রহ করে সেগমেন্ট-ভিত্তিক এক্সপোর্ট (৩–৪ মিনিট অংশ) ব্যবহার করুন।'
          );
        }
      };

      isRecordingRef.current = true;
      recordingStartPerfRef.current = performance.now();
      lastExportPaintPerfRef.current = 0;
      setExportStatus(
        `${detectedExt.toUpperCase()} · ${preset.width}×${preset.height} · ${preset.fps} FPS-এ রেকর্ড চলছে...`
      );
      setExportState('recording');
      // Use 1000ms chunk interval to reduce array overhead on long 5-15 minute recordings
      recorder.start(1000);

      await startPlayback(segStart);
    } catch {
      exportChunksRef.current = [];
      stopPlaybackLoop();
      cleanupExportResources();
      setExportState('error');
      setExportStatus('');
      setExportError(
        'ভিডিও এক্সপোর্ট শুরু করা যায়নি। অনুগ্রহ করে স্ট্যান্ডার্ড (720p) কোয়ালিটি অথবা সেগমেন্ট এক্সপোর্ট বেছে নিয়ে আবার চেষ্টা করুন।'
      );
    }
  };

  const handleStopExportEarly = () => {
    stopPlaybackLoop();
    finishRecordingIfActive();
  };

  const recordingSegLen = Math.max(
    0.5,
    recordingRangeRef.current.endSec - recordingRangeRef.current.startSec
  );
  const progressPercent =
    exportState === 'recording'
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(((currentTimeSec - recordingRangeRef.current.startSec) / recordingSegLen) * 100)
          )
        )
      : totalDuration > 0
      ? Math.min(100, Math.round((currentTimeSec / totalDuration) * 100))
      : 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {audioAsset && (
        <audio
          ref={stageAudioRef}
          src={audioAsset.url}
          preload="auto"
          onEnded={() => {
            if (!isRecordingRef.current) {
              stopPlaybackLoop();
            }
          }}
          className="hidden"
        />
      )}

      {/* Hidden offscreen canvas used strictly for video export */}
      <canvas
        ref={exportCanvasRef}
        width={exportPresetConfig.width}
        height={exportPresetConfig.height}
        className="hidden"
      />

      {/* Left/Center Column: Responsive 5-Layer Vector Stage */}
      <section className="xl:col-span-7 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-50">
              ৪. লাইভ ৫-লেয়ার ভেক্টর স্টেজ
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {project.aspectRatio} · {project.visualStyle} · {stageDims.width}×{stageDims.height}px
            </p>
          </div>

          {activeSnapshot && (
            <div className="text-xs font-mono-code text-sky-600 dark:text-sky-400 tabular-nums">
              বিট {activeSnapshot.index + 1}/{project.scenes.length} ·{' '}
              {activeSnapshot.scene.environment}
            </div>
          )}
        </div>

        {/* Aspect-Ratio Preserving SVG Stage Frame */}
        <div className="w-full bg-slate-950 rounded-xl border border-slate-800 p-3 sm:p-4 flex items-center justify-center">
          <div
            style={{
              aspectRatio: `${stageDims.width} / ${stageDims.height}`,
            }}
            className={`relative w-full overflow-hidden rounded-lg shadow-lg bg-slate-900 ${
              project.aspectRatio === '9:16'
                ? 'max-w-[330px] sm:max-w-[360px]'
                : project.aspectRatio === '1:1'
                ? 'max-w-[460px]'
                : 'max-w-full'
            }`}
          >
            <VectorStage
              svgRef={svgRef}
              project={project}
              snapshot={activeSnapshot}
              previousScene={
                activeSnapshot && activeSnapshot.index > 0
                  ? project.scenes[activeSnapshot.index - 1]
                  : null
              }
              currentTimeSec={currentTimeSec}
              ambientTimeSec={currentTimeSec}
              totalDurationSec={totalDuration}
              disableHeavyFilters={exportState === 'recording'}
            />
          </div>
        </div>

        {/* Timeline Scrubber & Scalable Chapter/Scene Jump */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono-code text-slate-600 dark:text-slate-400 tabular-nums">
            <span>{formatTimeMMSS(currentTimeSec)}</span>
            <span>{formatTimeMMSS(totalDuration)}</span>
          </div>

          <input
            type="range"
            min={0}
            max={Math.max(0.5, totalDuration)}
            step={0.05}
            aria-label="ভিডিও টাইমলাইন স্ক্রাবার"
            disabled={exportState === 'recording'}
            value={Math.min(currentTimeSec, totalDuration)}
            onChange={(e) => handleSeek(parseFloat(e.target.value))}
            className="w-full accent-sky-600 cursor-pointer disabled:opacity-50"
          />

          {project.scenes.length <= 45 ? (
            <div className="flex items-center gap-0.5 pt-1">
              {project.scenes.map((scene, idx) => {
                const widthPct =
                  totalDuration > 0
                    ? (scene.durationSec / totalDuration) * 100
                    : 100 / project.scenes.length;
                const isCurrent = activeSnapshot?.index === idx;
                return (
                  <button
                    key={`${scene.id}-${idx}`}
                    type="button"
                    disabled={exportState === 'recording'}
                    onClick={() => handleSeek(sceneStarts[idx] ?? 0)}
                    title={`বিট ${idx + 1}: ${scene.topBadge || scene.narration.slice(0, 28)}`}
                    style={{ width: `${widthPct}%` }}
                    className={`h-2.5 rounded-sm transition-colors cursor-pointer disabled:cursor-not-allowed ${
                      isCurrent
                        ? 'bg-sky-500'
                        : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700'
                    }`}
                  />
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-0.5 pt-1">
              {chapters.map((ch) => {
                const chDur = Math.max(0.5, ch.endTimeSec - ch.startTimeSec);
                const widthPct = totalDuration > 0 ? (chDur / totalDuration) * 100 : 100 / chapters.length;
                const isCurrent =
                  activeSnapshot !== null &&
                  activeSnapshot.index >= ch.startSceneIndex &&
                  activeSnapshot.index <= ch.endSceneIndex;
                return (
                  <button
                    key={`ch-bar-${ch.chapterNumber}`}
                    type="button"
                    disabled={exportState === 'recording'}
                    onClick={() => handleSeek(ch.startTimeSec)}
                    title={`অধ্যায় ${ch.chapterNumber} (${formatTimeMMSS(ch.startTimeSec)}): ${ch.label}`}
                    style={{ width: `${widthPct}%` }}
                    className={`h-2.5 rounded-sm transition-colors cursor-pointer disabled:cursor-not-allowed ${
                      isCurrent
                        ? 'bg-sky-500'
                        : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700'
                    }`}
                  />
                );
              })}
            </div>
          )}

          {/* Jump-to-Chapter & Jump-to-Scene Controls */}
          {project.scenes.length > 8 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="jump-chapter-select"
                  className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
                >
                  অধ্যায়:
                </label>
                <select
                  id="jump-chapter-select"
                  disabled={exportState === 'recording'}
                  value={
                    chapters.find(
                      (c) =>
                        activeSnapshot !== null &&
                        activeSnapshot.index >= c.startSceneIndex &&
                        activeSnapshot.index <= c.endSceneIndex
                    )?.chapterNumber ?? 1
                  }
                  onChange={(e) => {
                    const chNum = parseInt(e.target.value, 10);
                    const target = chapters.find((c) => c.chapterNumber === chNum);
                    if (target) handleSeek(target.startTimeSec);
                  }}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 disabled:opacity-50"
                >
                  {chapters.map((ch) => (
                    <option key={ch.chapterNumber} value={ch.chapterNumber}>
                      অধ্যায় {ch.chapterNumber} ({formatTimeMMSS(ch.startTimeSec)}) · {ch.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="jump-scene-select"
                  className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
                >
                  সরাসরি সিন:
                </label>
                <select
                  id="jump-scene-select"
                  disabled={exportState === 'recording'}
                  value={activeSnapshot?.index ?? 0}
                  onChange={(e) => {
                    const targetIdx = parseInt(e.target.value, 10) || 0;
                    handleSeek(sceneStarts[targetIdx] ?? 0);
                  }}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 disabled:opacity-50"
                >
                  {project.scenes.map((sc, sIdx) => (
                    <option key={`jump-${sc.id}-${sIdx}`} value={sIdx}>
                      #{sIdx + 1} ({formatTimeMMSS(sceneStarts[sIdx] ?? 0)}) ·{' '}
                      {(sc.topBadge || sc.narration).slice(0, 26)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Playback Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={exportState === 'recording'}
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'পজ করুন' : 'চালান (Play)'}</span>
            </button>

            <button
              type="button"
              disabled={exportState === 'recording'}
              onClick={handleRestart}
              title="শুরুতে যান (00:00)"
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>রিস্টার্ট</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                unlockSfxAudio();
                triggeredSfxKeysRef.current.clear();
                setSfxEnabled((prev) => {
                  const next = !prev;
                  if (next && !isMuted && activeSnapshot) {
                    playSynthesizedSfxCue(getSceneSfxCue(activeSnapshot.scene), sfxVolume);
                  }
                  return next;
                });
              }}
              title="ভয়েসওভার ও প্রিভিউয়ের পাশাপাশি Web Audio SFX চালু বা বন্ধ করুন"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                sfxEnabled
                  ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>{sfxEnabled ? 'SFX চালু' : 'SFX বন্ধ'}</span>
            </button>

            {sfxEnabled && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17]">
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  ভলিউম
                </span>
                <input
                  type="range"
                  min={0.05}
                  max={0.65}
                  step={0.05}
                  aria-label="SFX ভলিউম"
                  value={sfxVolume}
                  onChange={(e) => setSfxVolume(parseFloat(e.target.value))}
                  className="w-16 accent-sky-600 cursor-pointer"
                />
                <span className="text-[11px] font-mono-code text-slate-500 dark:text-slate-400 tabular-nums w-8 text-right">
                  {Math.round((sfxVolume / 0.65) * 100)}%
                </span>
              </div>
            )}

            <button
              type="button"
              disabled={exportState === 'recording' || !activeSnapshot || activeSnapshot.index === 0}
              onClick={() => handleJumpScene(-1)}
              title="আগের বিট"
              aria-label="আগের বিট"
              className="p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={
                exportState === 'recording' ||
                !activeSnapshot ||
                activeSnapshot.index >= project.scenes.length - 1
              }
              onClick={() => handleJumpScene(1)}
              title="পরের বিট"
              aria-label="পরের বিট"
              className="p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsMuted((prev) => !prev)}
              title={isMuted ? 'আনমিউট করুন' : 'মিউট করুন'}
              aria-label={isMuted ? 'আনমিউট করুন' : 'মিউট করুন'}
              className="p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </section>

      {/* Right Column: Video Export & 5-Layer Beat DNA Inspector */}
      <section className="xl:col-span-5 space-y-5">
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Film className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                ভিডিও রেকর্ড ও এক্সপোর্ট
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                সরাসরি ব্রাউজারে ৫-লেয়ার SVG ভেক্টর স্টেজ {audioAsset ? '+ আপনার আপলোড করা অডিওসহ ' : ''}ভিডিও হিসেবে রেকর্ড ও ডাউনলোড করুন।
              </p>
            </div>
          </div>

          {exportState === 'recording' ? (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
              <div className="flex items-center justify-between text-sm font-semibold text-amber-800 dark:text-amber-200 tabular-nums">
                <span>{exportStatus || 'রেকর্ড হচ্ছে...'}</span>
                <span>
                  {formatTimeMMSS(currentTimeSec)} / {formatTimeMMSS(recordingRangeRef.current.endSec)} ({progressPercent}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-amber-950/20 dark:bg-amber-950/50 overflow-hidden">
                <div
                  style={{ width: `${progressPercent}%` }}
                  className="h-full bg-amber-500 transition-all duration-150"
                />
              </div>
              <p className="text-xs text-amber-800/90 dark:text-amber-200/90">
                অনুগ্রহ করে রেকর্ডিং চলাকালীন এই ট্যাবটি বন্ধ বা মিনিমাইজ করবেন না।
              </p>
              <button
                type="button"
                onClick={handleStopExportEarly}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                <Square className="w-3.5 h-3.5" />
                <span>রেকর্ড থামান ও সেভ করুন</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="export-quality-select"
                    className="font-medium text-slate-700 dark:text-slate-300"
                  >
                    এক্সপোর্ট কোয়ালিটি ও FPS
                  </label>
                  <span className="font-mono-code text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {exportPresetConfig.width}×{exportPresetConfig.height} · {exportPresetConfig.fps} FPS
                  </span>
                </div>
                <select
                  id="export-quality-select"
                  value={exportPreset}
                  onChange={(e) => setExportPreset(e.target.value as ExportQualityPreset)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="standard_30">স্ট্যান্ডার্ড+ (720p · 30 FPS — স্মুথ ও ব্যালেন্সড)</option>
                  <option value="standard_24">স্ট্যান্ডার্ড (720p · 24 FPS — দ্রুত ও হালকা)</option>
                  <option value="high_30">হাই কোয়ালিটি (1080p · 30 FPS — ফুল HD)</option>
                </select>
              </div>

              {exportSegments.length > 1 && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="export-segment-select"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    এক্সপোর্ট রেঞ্জ (দীর্ঘ ভিডিওর জন্য সেগমেন্ট-ভিত্তিক)
                  </label>
                  <select
                    id="export-segment-select"
                    value={selectedSegmentId}
                    onChange={(e) => setSelectedSegmentId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    {exportSegments.map((seg) => (
                      <option key={seg.id} value={seg.id}>
                        {seg.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={handleStartExport}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-slate-900 dark:bg-sky-600 hover:opacity-95 dark:hover:bg-sky-500 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Film className="w-4 h-4" />
                <span>
                  {activeExportSegment && activeExportSegment.id !== 'full'
                    ? `নির্বাচিত অংশ এক্সপোর্ট করুন (${formatTimeMMSS(activeExportSegment.startSec)}–${formatTimeMMSS(activeExportSegment.endSec)})`
                    : 'ভিডিও রেকর্ড ও এক্সপোর্ট শুরু করুন'}
                </span>
              </button>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {browserPreferredFormat === 'mp4'
                  ? 'ব্রাউজার ফরম্যাট: MP4 (H.264/AAC) সরাসরি সমর্থিত — MP4 ফাইল হিসেবে সেভ হবে।'
                  : browserPreferredFormat === 'webm'
                  ? 'ব্রাউজার ফরম্যাট: আপনার ব্রাউজার সরাসরি MP4 এনকোডিং সমর্থন না করলে স্বয়ংক্রিয়ভাবে WebM ফরম্যাটে সেভ হবে।'
                  : 'এই ব্রাউজারে সরাসরি ভিডিও রেকর্ডিং সমর্থিত নয়।'}
              </p>

              {totalDuration >= 300 && (
                <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 text-[11px] text-sky-800 dark:text-sky-200 leading-relaxed">
                  <strong>লং-ফর্ম এক্সপোর্ট পরামর্শ (৫–১৫+ মিনিট):</strong> ব্রাউজার রেকর্ডিং মেমোরি (RAM)-তে ডেটা জমা রাখে। ১০–১৫ মিনিটের ভিডিও এক্সপোর্টে ব্রাউজার স্লো বা মেমোরি চাপ মনে হলে উপরে <strong>স্ট্যান্ডার্ড (720p)</strong> নির্বাচন করে <strong>সেগমেন্ট-ভিত্তিক (অংশ ১, অংশ ২...)</strong> এক্সপোর্ট করুন অথবা স্টেজ প্লে করে OBS/স্ক্রিন রেকর্ডার ব্যবহার করুন।
                </div>
              )}
            </div>
          )}

          {exportWarning && (
            <div
              role="status"
              className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2 leading-relaxed"
            >
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>{exportWarning}</span>
            </div>
          )}

          {exportError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2.5 leading-relaxed"
            >
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{exportError}</span>
            </div>
          )}

          {exportState === 'ready' && exportedVideo && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                <span>ফাইল প্রস্তুত</span>
                <span className="font-mono-code tabular-nums">
                  {exportedVideo.extension.toUpperCase()} · {formatFileSize(exportedVideo.sizeBytes)}
                </span>
              </div>

              <video
                controls
                src={exportedVideo.url}
                className="w-full max-h-56 rounded-lg bg-black border border-slate-800"
              />

              <a
                href={exportedVideo.url}
                download={`scenedna-${project.aspectRatio.replace(':', 'x')}${
                  exportedVideo.segmentLabel ? `-${exportedVideo.segmentLabel}` : ''
                }.${exportedVideo.extension}`}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>ভিডিও ডাউনলোড করুন (.{exportedVideo.extension})</span>
              </a>

              <p className="text-[11px] text-emerald-800/90 dark:text-emerald-200/90 leading-relaxed">
                {exportedVideo.extension === 'mp4'
                  ? 'MP4 (H.264/AAC) ফরম্যাটে প্রস্তুত — সরাসরি YouTube, Facebook, CapCut ও মোবাইল এডিটরে আপলোড করা যাবে।'
                  : 'WebM ফরম্যাটে সেভ হয়েছে (YouTube ও ডেস্কটপ ব্রাউজারে সরাসরি চলে)। CapCut, Premiere বা iPhone-এর মতো এডিটরের জন্য MP4 দরকার হলে CloudConvert বা HandBrake দিয়ে দ্রুত MP4-এ রূপান্তর করে নিতে পারেন।'}
              </p>
            </div>
          )}
        </div>

        {/* Active 5-Layer Beat DNA Inspector */}
        {activeSnapshot && (
          <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                বর্তমান মাইক্রো-বিট DNA
              </span>
              <span>
                {activeSnapshot.scene.topBadge || activeSnapshot.scene.shotType} ·{' '}
                {activeSnapshot.scene.durationSec}s
              </span>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-sm">
              <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                {activeSnapshot.scene.narration}
              </p>

              <div className="text-xs font-mono-code text-slate-500 dark:text-slate-400 pt-1">
                {activeSnapshot.scene.environment} · {activeSnapshot.scene.cameraAction} ·{' '}
                {activeSnapshot.scene.shotType}
              </div>

              <div className="text-xs text-sky-700 dark:text-sky-300">
                চরিত্র: {activeSnapshot.scene.character.role} ({activeSnapshot.scene.character.expression},{' '}
                {activeSnapshot.scene.character.pose}
                {activeSnapshot.scene.character.isTalking ? ', talking' : ''})
              </div>

              {activeSnapshot.scene.heroProps?.length > 0 && (
                <div className="text-xs font-mono-code text-slate-500 dark:text-slate-400">
                  প্রপস:{' '}
                  {activeSnapshot.scene.heroProps
                    .map((p) => `${p.type}${p.label ? `(${p.label})` : ''}`)
                    .join(' · ')}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SFX Ideas & Timeline Cue Sheet */}
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Music className="w-4 h-4 text-sky-500 shrink-0" />
              <span>SFX আইডিয়া ও কিউ শিট</span>
            </div>

            <button
              type="button"
              onClick={async () => {
                const lines = project.scenes.map((sc, sIdx) => {
                  const start = sceneStarts[sIdx] ?? 0;
                  const cue = getSceneSfxCue(sc);
                  const absSec = start + cue.timeOffsetSec;
                  return `${formatTimeMMSS(absSec)} (বিট #${sIdx + 1} +${cue.timeOffsetSec}s) · ${cue.cue} — ${cue.label}`;
                });
                const ok = await copyTextSafely(lines.join('\n'));
                if (ok) {
                  setCopiedCueSheet(true);
                  if (copiedTimerRef.current !== null) {
                    window.clearTimeout(copiedTimerRef.current);
                  }
                  copiedTimerRef.current = window.setTimeout(() => {
                    setCopiedCueSheet(false);
                    copiedTimerRef.current = null;
                  }, 2200);
                }
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              {copiedCueSheet ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedCueSheet ? 'কপি হয়েছে!' : 'সব SFX কিউ কপি'}</span>
            </button>
          </div>

          {activeSnapshot && (
            <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
              {(() => {
                const cue = getSceneSfxCue(activeSnapshot.scene);
                return (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {cue.label}
                      </div>
                      <div className="font-mono-code text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        @{formatTimeMMSS((sceneStarts[activeSnapshot.index] ?? 0) + cue.timeOffsetSec)} ·{' '}
                        {cue.cue} ({cue.tone})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        unlockSfxAudio();
                        playSynthesizedSfxCue(cue, sfxVolume);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold cursor-pointer shrink-0 transition-colors"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>SFX টেস্ট করুন</span>
                    </button>
                  </div>
                );
              })()}
            </div>
          )}

          {project.scenes.length > 50 && (
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
              <span>
                {showAllSfxCues
                  ? `সব ${project.scenes.length}টি কিউ দেখানো হচ্ছে`
                  : 'পারফরম্যান্সের জন্য বর্তমান সিনের আশেপাশের ৩০টি কিউ দেখানো হচ্ছে'}
              </span>
              <button
                type="button"
                onClick={() => setShowAllSfxCues((v) => !v)}
                className="text-sky-600 dark:text-sky-400 font-semibold hover:underline cursor-pointer"
              >
                {showAllSfxCues ? 'সক্রিয় অংশ দেখুন' : 'সব দেখুন'}
              </button>
            </div>
          )}

          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 max-h-48 overflow-y-auto pr-1">
            {(() => {
              const activeIdx = activeSnapshot?.index ?? 0;
              const startWin =
                project.scenes.length > 50 && !showAllSfxCues
                  ? Math.max(0, activeIdx - 12)
                  : 0;
              const endWin =
                project.scenes.length > 50 && !showAllSfxCues
                  ? Math.min(project.scenes.length, startWin + 30)
                  : project.scenes.length;

              return project.scenes.slice(startWin, endWin).map((sc, localIdx) => {
                const sIdx = startWin + localIdx;
                const cue = getSceneSfxCue(sc);
                const start = sceneStarts[sIdx] ?? 0;
                return (
                  <div
                    key={`${sc.id}-sheet-${sIdx}`}
                    className="flex items-center justify-between gap-2 text-xs py-1 text-slate-600 dark:text-slate-400"
                  >
                    <button
                      type="button"
                      onClick={() => handleSeek(start + cue.timeOffsetSec)}
                      className="text-left truncate hover:text-sky-600 dark:hover:text-sky-400 cursor-pointer"
                    >
                      <span className="font-mono-code text-sky-600 dark:text-sky-400 tabular-nums">
                        {formatTimeMMSS(start + cue.timeOffsetSec)}
                      </span>{' '}
                      · <span className="font-mono-code">{cue.cue}</span> — {cue.label}
                    </button>
                    <button
                      type="button"
                      aria-label={`${cue.label} টেস্ট`}
                      onClick={() => {
                        unlockSfxAudio();
                        playSynthesizedSfxCue(cue, sfxVolume);
                      }}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-sky-500 cursor-pointer shrink-0"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      </section>
    </div>
  );
};
