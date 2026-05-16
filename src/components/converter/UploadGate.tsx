'use client';
import React, { useCallback, useState } from 'react';
import { T } from '@/lib/tokens';
import { I } from '@/components/Icon';
import { fmtSize } from '@/lib/format';
import type { VideoInfo } from './Converter';

export function UploadGate({ onUploaded, desktop }: { onUploaded: (info: VideoInfo) => void; desktop: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);

  const upload = useCallback(
    async (file: File) => {
      setError(null);
      setBusy(true);
      setProgress(0);
      try {
        const form = new FormData();
        form.append('file', file);
        const xhr = new XMLHttpRequest();
        const ok = await new Promise<{ ok: boolean; body: any }>((resolve) => {
          xhr.open('POST', '/api/upload');
          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
          };
          xhr.onload = () => {
            try {
              const body = JSON.parse(xhr.responseText);
              resolve({ ok: xhr.status >= 200 && xhr.status < 300, body });
            } catch {
              resolve({ ok: false, body: { error: 'parse' } });
            }
          };
          xhr.onerror = () => resolve({ ok: false, body: { error: 'network' } });
          xhr.send(form);
        });
        if (!ok.ok) throw new Error(ok.body.error || 'upload failed');
        const data = ok.body;
        const blobUrl = URL.createObjectURL(file);
        onUploaded({
          file: data.file,
          displayName: data.displayName || file.name,
          durationSec: data.info.durationSec,
          width: data.info.width,
          height: data.info.height,
          fps: data.info.fps,
          codec: data.info.codec,
          sizeBytes: data.sizeBytes,
          blobUrl,
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Не удалось загрузить');
      } finally {
        setBusy(false);
        setProgress(0);
      }
    },
    [onUploaded],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files?.[0];
      if (f) upload(f);
    },
    [upload],
  );

  return (
    <div
      style={{
        minHeight: '100vh',
        background: T.bg,
        color: T.text,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: desktop ? 40 : 20,
        fontFamily: T.font,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: T.accent,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: T.accentInk,
            fontWeight: 800,
            fontSize: 18,
            fontFamily: T.mono,
          }}
        >
          G
        </div>
        <div>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: -0.4 }}>GIF Maker</div>
          <div style={{ fontSize: 12, color: T.muted, fontFamily: T.mono }}>конвертер видео → GIF · ffmpeg</div>
        </div>
      </div>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        style={{
          width: '100%',
          maxWidth: 540,
          background: dragOver ? `${T.accent}08` : T.surface,
          border: `2px dashed ${dragOver ? T.accent : T.border}`,
          borderRadius: 16,
          padding: desktop ? 48 : 28,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
          cursor: 'pointer',
          transition: 'border-color .15s, background .15s',
        }}
      >
        <input
          type="file"
          accept="video/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
          }}
        />
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 16,
            background: `${T.accent}15`,
            border: `1px solid ${T.accent}40`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: T.accent,
          }}
        >
          {busy ? (
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                border: `3px solid ${T.accent}40`,
                borderTopColor: T.accent,
                animation: 'spin 0.9s linear infinite',
              }}
            />
          ) : (
            <I.upload s={28} />
          )}
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>
            {busy ? `Загрузка ${progress}%` : 'Загрузить видео'}
          </div>
          <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.5 }}>
            {desktop ? 'Перетащите файл сюда или нажмите для выбора' : 'Нажмите, чтобы выбрать файл'}
            <br />
            <span style={{ fontFamily: T.mono, fontSize: 11 }}>MP4 · MOV · WebM · MKV · AVI</span>
          </div>
        </div>
        {busy && (
          <div style={{ width: '100%', height: 4, background: T.surface3, borderRadius: 2, overflow: 'hidden' }}>
            <div
              style={{
                width: `${progress}%`,
                height: '100%',
                background: `linear-gradient(90deg, ${T.accentDim}, ${T.accent})`,
                transition: 'width .15s',
              }}
            />
          </div>
        )}
        {error && (
          <div style={{ fontSize: 12, color: T.danger, fontFamily: T.mono }}>{error}</div>
        )}
      </label>

      <div style={{ marginTop: 28, display: 'flex', gap: 16, fontSize: 11, color: T.muted, fontFamily: T.mono }}>
        <a href="/library" style={{ color: T.accent, textDecoration: 'none' }}>
          Каталог моих GIF →
        </a>
      </div>
    </div>
  );
}
