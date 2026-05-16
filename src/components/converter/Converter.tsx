'use client';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { T } from '@/lib/tokens';
import { estimateGifSize } from '@/lib/format';
import { computeDims, RESOLUTION_PRESETS, FPS_PRESETS, COLOR_PRESETS, ASPECT_PRESETS, aspectCropRect, type AspectId } from './Shared';
import type { GifParams } from '@/lib/ffmpeg';
import { useJobs } from '@/lib/jobsContext';
import { MobileConverter } from './MobileConverter';
import { DesktopConverter } from './DesktopConverter';
import { MobileProcessing } from './MobileProcessing';
import { DesktopProcessing } from './DesktopProcessing';
import { UploadGate } from './UploadGate';
import { useIsDesktop } from '@/components/Primitives';
import type { Job } from '@/lib/jobs';

export type VideoInfo = {
  file: string;
  displayName: string;
  durationSec: number;
  width: number;
  height: number;
  fps: number;
  codec: string;
  sizeBytes: number;
  blobUrl: string;
};

export type ConverterState = {
  video: VideoInfo | null;
  resolutionH: number;
  customResolution: boolean;
  customW: number;
  customH: number;
  aspect: AspectId;
  fps: number;
  colors: number;
  quality: number;
  dither: 'none' | 'bayer' | 'fs';
  reverse: boolean;
  boomerang: boolean;
  loop: boolean;
  trimStart: number;
  trimEnd: number;
  crop: { x: number; y: number; w: number; h: number } | null;
  probe: 'idle' | 'running' | 'measured';
  probePct: number;
  measuredSize: number | null;
  estimatedSize: number;
};

export type ProcessingView = { jobId: string } | null;

const DEFAULT_STATE = (info: VideoInfo): ConverterState => {
  const aspect: AspectId = 'free';
  // Pick the largest preset that fits in the source — never upscale by default.
  const valid = RESOLUTION_PRESETS.filter((p) => p.h <= (info.height || 0));
  const customResolution = valid.length === 0;
  const resolutionH = customResolution
    ? info.height || 240
    : (valid.find((p) => p.h === 360) ?? valid[valid.length - 1]).h;
  const dims = computeDims({ sourceW: info.width, sourceH: info.height, resolutionH, aspect });
  const trimEnd = info.durationSec;
  return {
    video: info,
    resolutionH,
    customResolution,
    customW: dims.w,
    customH: dims.h,
    aspect,
    fps: 15,
    colors: 128,
    quality: 0.72,
    dither: 'bayer',
    reverse: false,
    boomerang: false,
    loop: true,
    trimStart: 0,
    trimEnd,
    crop: null,
    probe: 'idle',
    probePct: 0,
    measuredSize: null,
    estimatedSize: 0,
  };
};

export function Converter() {
  const isDesktop = useIsDesktop();
  const [state, setState] = useState<ConverterState | null>(null);
  const [view, setView] = useState<ProcessingView>(null);
  const { jobs, watchJob } = useJobs();

  const onUpload = useCallback((info: VideoInfo) => {
    setState(DEFAULT_STATE(info));
  }, []);

  const update = useCallback(<K extends keyof ConverterState>(k: K, v: ConverterState[K]) => {
    setState((s) => (s ? { ...s, [k]: v } : s));
  }, []);

  const setMany = useCallback((patch: Partial<ConverterState>) => {
    setState((s) => {
      if (!s) return s;
      const next = { ...s, ...patch };
      // When aspect changes (and the caller didn't provide its own crop),
      // recompute the centred crop rect so the green frame visualises it.
      if (
        patch.aspect !== undefined &&
        patch.aspect !== s.aspect &&
        patch.crop === undefined
      ) {
        if (patch.aspect === 'free') {
          // keep current crop — user can fine-tune it now.
        } else {
          next.crop = aspectCropRect(s.video!.width, s.video!.height, patch.aspect);
        }
      }
      return next;
    });
  }, []);

  // Derived dims
  const dims = useMemo(() => {
    if (!state) return { w: 480, h: 360 };
    if (state.customResolution) return { w: state.customW, h: state.customH };
    return computeDims({
      sourceW: state.video!.width,
      sourceH: state.video!.height,
      resolutionH: state.resolutionH,
      aspect: state.aspect,
    });
  }, [state]);

  // Estimated size in real time
  useEffect(() => {
    if (!state) return;
    const dur = Math.max(0.05, state.trimEnd - state.trimStart) * (state.boomerang ? 2 : 1);
    const est = estimateGifSize({
      w: dims.w,
      h: dims.h,
      fps: state.fps,
      duration: dur,
      colors: state.colors,
      quality: state.quality,
    });
    setState((s) => (s ? { ...s, estimatedSize: est } : s));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    state?.fps,
    state?.colors,
    state?.quality,
    state?.trimStart,
    state?.trimEnd,
    state?.boomerang,
    dims.w,
    dims.h,
  ]);

  // Probe handler
  const probeCancel = useRef<AbortController | null>(null);
  const runProbe = useCallback(async () => {
    if (!state) return;
    probeCancel.current?.abort();
    const ctrl = new AbortController();
    probeCancel.current = ctrl;
    update('probe', 'running');
    update('probePct', 5);
    let timer = window.setInterval(() => {
      setState((s) => (s && s.probe === 'running' ? { ...s, probePct: Math.min(95, s.probePct + 6) } : s));
    }, 250);
    try {
      const totalFrames = Math.max(1, Math.round(state.fps * (state.trimEnd - state.trimStart)));
      const body = {
        file: state.video!.file,
        width: dims.w,
        height: dims.h,
        fps: state.fps,
        colors: state.colors,
        startSec: state.trimStart,
        endSec: state.trimEnd,
        quality: state.quality,
        dither: state.dither,
        reverse: state.reverse,
        boomerang: state.boomerang,
        loop: state.loop,
        aspect: state.aspect,
        cropPct: state.crop ?? undefined,
        totalFrames,
      };
      const r = await fetch('/api/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      const data = await r.json();
      window.clearInterval(timer);
      if (!r.ok) {
        update('probe', 'idle');
        update('probePct', 0);
        console.error('probe failed', data);
        return;
      }
      setMany({ probe: 'measured', probePct: 100, measuredSize: data.estimatedFullSize });
    } catch (err) {
      window.clearInterval(timer);
      if ((err as { name?: string }).name !== 'AbortError') {
        update('probe', 'idle');
      }
    }
  }, [state, dims, update, setMany]);

  // Submit encode
  const submit = useCallback(async () => {
    if (!state) return;
    const body = {
      file: state.video!.file,
      name: state.video!.displayName.replace(/\.[^/.]+$/, '').slice(0, 40) || 'gif',
      sourceVideo: state.video!.displayName,
      duration: state.trimEnd - state.trimStart,
      estimatedSize: state.measuredSize ?? state.estimatedSize,
      params: {
        width: dims.w,
        height: dims.h,
        fps: state.fps,
        colors: state.colors,
        startSec: state.trimStart,
        endSec: state.trimEnd,
        quality: state.quality,
        dither: state.dither,
        reverse: state.reverse,
        boomerang: state.boomerang,
        loop: state.loop,
        aspect: state.aspect,
        cropPct: state.crop ?? undefined,
      } satisfies Omit<GifParams, 'inputPath' | 'outputPath'>,
    };
    const r = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      const err = await r.json().catch(() => ({}));
      alert('Не удалось запустить кодирование: ' + (err.error || r.statusText));
      return;
    }
    const data = await r.json();
    watchJob(data.job.id);
    setView({ jobId: data.job.id });
  }, [state, dims, watchJob]);

  const currentJob: Job | undefined = view ? jobs.find((j) => j.id === view.jobId) : undefined;

  // If we're processing, show processing view
  if (view && currentJob) {
    const onSendToBackground = () => setView(null);
    const onCancel = async () => {
      await fetch(`/api/jobs/${view.jobId}`, { method: 'DELETE' });
      setView(null);
    };
    return isDesktop ? (
      <DesktopProcessing job={currentJob} onBackground={onSendToBackground} onCancel={onCancel} />
    ) : (
      <MobileProcessing job={currentJob} onBackground={onSendToBackground} onCancel={onCancel} />
    );
  }

  // If no video uploaded yet
  if (!state) {
    return <UploadGate onUploaded={onUpload} desktop={isDesktop} />;
  }

  return isDesktop ? (
    <DesktopConverter state={state} dims={dims} update={update} setMany={setMany} runProbe={runProbe} submit={submit} />
  ) : (
    <MobileConverter state={state} dims={dims} update={update} setMany={setMany} runProbe={runProbe} submit={submit} />
  );
}
