"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CopyButton, Field, Panel, Select } from "../ui-kit";
import {
  ANIMS,
  DEFAULTS,
  FONTS,
  FRAMES,
  MATERIALS,
  getFrame,
  type Settings,
} from "./presets";
import type { TextScene } from "./scene";

function Slider({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-[13px] font-medium text-[var(--mute)]">
        {label}
        <span className="font-mono tabular-nums text-[var(--fg)]">
          {value}
          {unit ?? ""}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--accent)]"
      />
    </label>
  );
}

export function Text3DTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<TextScene | null>(null);
  const rafRef = useRef<number>(0);
  const startRef = useRef<number>(0);

  const [s, setS] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) =>
    setS((prev) => ({ ...prev, [k]: v }));

  // Tao canh mot lan. three duoc nap dong de khong nam trong bundle chung.
  useEffect(() => {
    let scene: TextScene | null = null;
    let cancelled = false;

    (async () => {
      try {
        const { TextScene } = await import("./scene");
        if (cancelled || !canvasRef.current) return;
        scene = new TextScene(canvasRef.current);
        sceneRef.current = scene;
        setReady(true);
      } catch {
        setError("Trình duyệt này không chạy được WebGL, nên chưa dựng được chữ 3D.");
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
      scene?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Dung lai chu moi khi settings doi.
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !ready) return;
    let stale = false;

    (async () => {
      const w = boxRef.current?.clientWidth ?? 420;
      scene.setFrame(s.frame, w);
      await scene.build(s);
      if (stale) return;
      startRef.current = performance.now();
      loop();
    })();

    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, ready]);

  const loop = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    cancelAnimationFrame(rafRef.current);

    const tick = () => {
      const el = performance.now() - startRef.current;
      const p = s.anim === "none" ? 1 : Math.min(1, el / (s.duration * 1000));
      scene.render(p);
      if (p < 1) rafRef.current = requestAnimationFrame(tick);
    };
    tick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.anim, s.duration]);

  const replay = () => {
    startRef.current = performance.now();
    videoRef.current?.play().catch(() => {});
    loop();
  };

  function onVideo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (clipUrl) URL.revokeObjectURL(clipUrl);
    setClipUrl(URL.createObjectURL(file));
  }

  useEffect(() => {
    return () => {
      if (clipUrl) URL.revokeObjectURL(clipUrl);
    };
  }, [clipUrl]);

  function savePNG() {
    const scene = sceneRef.current;
    if (!scene) return;
    const url = scene.toPNG(s.frame, 1);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chu3d-${s.text.slice(0, 24).replace(/[^\w\s-]/g, "").trim() || "title"}.png`;
    a.click();
  }

  async function saveWebM() {
    const scene = sceneRef.current;
    if (!scene || recording) return;
    const type = ["video/webm;codecs=vp9", "video/webm"].find((t) =>
      MediaRecorder.isTypeSupported(t),
    );
    if (!type) {
      setError("Trình duyệt này không ghi được WebM. Dùng Chrome để xuất có nền trong suốt.");
      return;
    }
    setRecording(true);
    const stream = scene.canvas.captureStream(60);
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 20_000_000 });
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      const url = URL.createObjectURL(new Blob(chunks, { type }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "chu3d.webm";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setRecording(false);
    };
    rec.start();
    replay();
    setTimeout(() => rec.stop(), Math.max(900, s.duration * 1000 + 450));
  }

  const frame = getFrame(s.frame);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <Panel title="Xem trước">
        <div
          ref={boxRef}
          className="relative overflow-hidden rounded-xl bg-[var(--bg)]"
          style={{ aspectRatio: `${frame.w} / ${frame.h}` }}
        >
          {clipUrl ? (
            <video
              ref={videoRef}
              src={clipUrl}
              className="absolute inset-0 h-full w-full object-cover"
              autoPlay
              loop
              muted
              playsInline
            />
          ) : (
            <div
              aria-hidden
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(160deg,#243743 0%,#16242c 45%,#0e181d 100%)",
              }}
            />
          )}
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
          {!clipUrl ? (
            <p className="absolute bottom-3 left-3 rounded-md bg-black/45 px-2 py-1 text-[11px] text-white/80">
              Nền mẫu — tải footage lên để xem trên cảnh thật
            </p>
          ) : null}
        </div>

        {error ? (
          <p className="mt-4 rounded-lg border border-[var(--border)] px-3.5 py-3 text-sm text-[var(--mute)]">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap gap-2.5">
          <label className="cursor-pointer rounded-[10px] border border-[var(--border)] px-4 py-2.5 text-sm font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]">
            Tải footage
            <input type="file" accept="video/*" onChange={onVideo} className="hidden" />
          </label>
          <button
            type="button"
            onClick={replay}
            className="rounded-[10px] border border-[var(--border)] px-4 py-2.5 text-sm font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            Chạy lại
          </button>
          <button
            type="button"
            onClick={savePNG}
            className="rounded-[10px] border border-[var(--border)] px-4 py-2.5 text-sm font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            PNG trong suốt
          </button>
          <button
            type="button"
            onClick={saveWebM}
            disabled={recording}
            className="rounded-[10px] border border-[var(--border)] px-4 py-2.5 text-sm font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
          >
            {recording ? "Đang ghi…" : "WebM có alpha"}
          </button>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[var(--mute)]">
          PNG xuất ở {frame.w}×{frame.h}, nền trong suốt, kéo thẳng vào Final Cut hay Premiere
          được. WebM giữ alpha trên Chrome; Safari sẽ ra nền đen.
        </p>
      </Panel>

      <div className="flex flex-col gap-6">
        <Panel title="Nội dung">
          <div className="flex flex-col gap-5">
            <Field label="Chữ" hint="Xuống dòng để tách thành nhiều dòng. Chữ tự co cho vừa khung.">
              <textarea
                value={s.text}
                onChange={(e) => set("text", e.target.value)}
                rows={2}
                spellCheck={false}
                className="w-full resize-y rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 text-base text-[var(--fg)] outline-none transition-colors focus:border-[var(--accent)]"
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Font">
                <Select
                  value={s.font}
                  onChange={(e) => set("font", e.target.value as Settings["font"])}
                  options={FONTS.map((f) => ({ value: f.id, label: f.label }))}
                />
              </Field>
              <Field label="Khung">
                <Select
                  value={s.frame}
                  onChange={(e) => set("frame", e.target.value as Settings["frame"])}
                  options={FRAMES.map((f) => ({ value: f.id, label: f.label }))}
                />
              </Field>
            </div>
          </div>
        </Panel>

        <Panel title="Chất liệu & khối">
          <div className="flex flex-col gap-5">
            <Field label="Chất liệu">
              <Select
                value={s.material}
                onChange={(e) => set("material", e.target.value as Settings["material"])}
                options={MATERIALS.map((m) => ({ value: m.id, label: m.label }))}
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Slider label="Cỡ chữ" value={s.size} min={0.4} max={1.8} step={0.05} onChange={(v) => set("size", v)} />
              <Slider label="Độ dày khối" value={s.depth} min={0} max={0.6} step={0.01} onChange={(v) => set("depth", v)} />
              <Slider label="Bo cạnh" value={s.bevel} min={0} max={0.08} step={0.005} onChange={(v) => set("bevel", v)} />
              <Slider label="Sáng" value={s.lightPower} min={0.2} max={2} step={0.05} onChange={(v) => set("lightPower", v)} />
              <Slider label="Góc đèn" value={s.lightAngle} min={-90} max={90} step={1} unit="°" onChange={(v) => set("lightAngle", v)} />
            </div>
          </div>
        </Panel>

        <Panel title="Góc & vị trí">
          <div className="grid gap-5 sm:grid-cols-2">
            <Slider label="Ngả trước sau" value={s.rotX} min={-45} max={45} step={1} unit="°" onChange={(v) => set("rotX", v)} />
            <Slider label="Xoay ngang" value={s.rotY} min={-60} max={60} step={1} unit="°" onChange={(v) => set("rotY", v)} />
            <Slider label="Nghiêng" value={s.rotZ} min={-30} max={30} step={1} unit="°" onChange={(v) => set("rotZ", v)} />
            <Slider label="Dời ngang" value={s.posX} min={-1.5} max={1.5} step={0.05} onChange={(v) => set("posX", v)} />
            <Slider label="Dời dọc" value={s.posY} min={-1.5} max={1.5} step={0.05} onChange={(v) => set("posY", v)} />
          </div>
        </Panel>

        <Panel title="Chuyển động">
          <div className="flex flex-col gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Kiểu vào">
                <Select
                  value={s.anim}
                  onChange={(e) => set("anim", e.target.value as Settings["anim"])}
                  options={ANIMS.map((a) => ({ value: a.id, label: a.label }))}
                />
              </Field>
              <Slider label="Thời lượng" value={s.duration} min={0.4} max={3} step={0.1} unit="s" onChange={(v) => set("duration", v)} />
            </div>
            <div className="flex flex-wrap gap-2.5">
              <CopyButton text={JSON.stringify(s, null, 2)} label="Copy preset JSON" />
              <button
                type="button"
                onClick={() => setS(DEFAULTS)}
                className="rounded-[10px] border border-[var(--border)] px-4 py-2.5 text-sm font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                Về mặc định
              </button>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
