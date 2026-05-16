# GIF Maker web

Онлайн-конвертер видео в **настоящий GIF** с предварительным расчётом размера итогового файла. Mobile-first, тёмная техническая тема с лаймовым акцентом.

Параметры, которые реально влияют на результат:

- **Разрешение** (240p / 360p / 480p / 720p / 1080p / custom W×H)
- **FPS** (10 / 15 / 20 / 24 / 30 / 50 + слайдер 5–50)
- **Цветовая палитра** (16 / 32 / 64 / 128 / 256) + дизеринг (None / Bayer / Floyd-Steinberg)
- **Качество сжатия** (0–100%) — управляет smartblur / pixelize-стратегией
- **Кадрирование** — пресеты `1:1 / 16:9 / 3:2 / 9:16` + `Свободно` с drag за углы и центр
- **Trim** по времени с playhead на видео-таймлайне
- **Эффекты** — реверс, boomerang, зацикливание

## Особенности

- **Точный расчёт размера** — кнопка кодирует первые 60 кадров «пробой» и пересчитывает оценку по реальному `bytes/frame`. Бейдж `ОЦЕНКА ~` → `ПРОБА…` → `ИЗМЕРЕНО · 60 FPS`.
- **Фоновое кодирование** — кнопка «Свернуть в фон» возвращает в каталог/конвертер. Прогресс продолжает идти на сервере, отображается в sidebar и sticky-pill.
- **Real-time прогресс** через UNIX-сокет — ffmpeg `-progress unix:///tmp/...` flush'ит line-by-line без libc-блочной буферизации. Этапы: «Извлечение кадров → Квантование палитры → LZW кодирование → Финализация GIF».
- **Палитра в реальном времени** — компонент сэмплит текущий кадр `<video>` через canvas + uniform-quantization, показывает реальные доминантные цветы текущей сцены.
- **Авто-лимит хранилища 5 GB** (настраивается через `STORAGE_LIMIT_GB`). При следующей конвертации самые старые GIF удаляются автоматически. Баннер с пресет-превью «к удалению» в каталоге.
- **Lazy 3-кадровые thumb'ы** для блока «Недавние» в sidebar — иначе 5 GIF по 100 MB грузили бы 500 MB на каждый рендер сайдбара. Эндпоинт `/api/jobs/[id]/thumb`.
- **Viewer-страница** `/library/[id]` — большой GIF на checker-фоне (transparency pattern), info-панель со всеми метаданными.
- **Адаптивная вёрстка** — один компонент `Converter`, который через `useIsDesktop` (breakpoint 900px) разворачивается в desktop-workspace или вертикальный mobile-скролл со sticky-футером.

## Стек

- **Next.js 14 App Router** + React 18 + TypeScript
- **FFmpeg** (системный) через `child_process.spawn` + single-pass `split → palettegen → paletteuse`
- **SSE** для прогресса (`/api/jobs/[id]/stream`)
- **In-memory job store** в `globalThis` (переживает HMR в dev), на диске только результаты в `.data/results`

## Запуск

```bash
npm install
npm run dev               # http://localhost:3030

# опционально — поменять лимит хранилища
STORAGE_LIMIT_GB=10 npm run dev
```

Требуется системный **ffmpeg** (`brew install ffmpeg` / `apt install ffmpeg`).

## Структура

```
src/
├── app/
│   ├── page.tsx                     — Converter
│   ├── library/page.tsx             — Каталог
│   ├── library/[id]/page.tsx        — Viewer
│   └── api/
│       ├── upload/                  — POST /api/upload
│       ├── probe/                   — POST /api/probe (60-frame size measurement)
│       ├── jobs/                    — POST /api/jobs + [id]/stream + [id]/file + [id]/thumb
│       └── storage/                 — GET/POST storage stats + manual cleanup
├── lib/
│   ├── ffmpeg.ts                    — encode pipeline + UNIX-socket progress
│   ├── jobs.ts                      — in-memory queue + auto-cleanup
│   ├── thumb.ts                     — lazy 3-frame thumbnail generator
│   ├── palette.ts                   — canvas-based colour sampling
│   ├── storage-policy.ts            — 5 GB soft limit
│   └── jobsContext.tsx              — JobsProvider (SSE + storage info)
└── components/
    ├── converter/                   — Mobile/Desktop converter + sidebar + preview + crop
    └── library/                     — Catalog grid + StorageBanner + Viewer
```

## Известные ограничения GIF-формата

- FPS жёстко ограничен 50 — формат хранит задержку в 1/100 s, а браузеры clamp'ят `<2` до ~10 сотых (что превращает 60-fps GIF в 10-fps).
- Палитра до 256 цветов на кадр. «Качество сжатия» поэтому имитируется через pre-quantization smartblur и downsample-upsample при низких значениях.

---

Дизайн взят из прототипа Claude Design, рендеринг переписан 1:1 на React/TS, фронт + бэкенд + ffmpeg-pipeline собирался вместе с Claude Code.
