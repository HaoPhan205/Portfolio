"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyze, fileKey, STEPS, type AnalyzeProgress, type StepId } from "./analyze";
import { ANIM_IN_LABEL } from "./anim";
import { agentAt, direct, itemFromWords, newId, restyle } from "./director";
import { ExportPanel } from "./export-panel";
import { Inspector, KIND_LABEL } from "./inspector";
import { findKeyPhrases, thinPhrases } from "./keywords";
import { Player, type PlayerApi } from "./player";
import type { PersonSegmenter } from "./segment";
import { loadProject, saveProject } from "./store";
import { Timeline } from "./timeline";
import { Transcript } from "./transcript";
import { detectGpu, MODELS, type GpuInfo, type ModelChoice } from "./transcribe";
import type { Project, StyleId, TextItem } from "./types";

const STYLES: { id: StyleId; label: string; hint: string; swatch: string }[] = [
  { id: "luxury", label: "Sang", hint: "Giá vàng, tên chrome, Montserrat", swatch: "linear-gradient(135deg,#f6c96b,#a9792a 55%,#e8edf3)" },
  { id: "clean", label: "Tối giản", hint: "Trắng bóng, Inter", swatch: "linear-gradient(135deg,#ffffff,#d8dde4)" },
  { id: "bold", label: "Nổi bật", hint: "Teal + chrome, Inter", swatch: "linear-gradient(135deg,#2fb8b0,#13605d 60%,#e8edf3)" },
];

type Stage =
  | { id: "start" }
  | { id: "resume"; saved: Project & { savedAt: number } }
  | { id: "analyzing" }
  | { id: "edit" };

type Tab = "items" | "words" | "export";

const card = "rounded-2xl border border-[var(--border)] bg-[var(--surface)]";
const ghost =
  "rounded-lg border border-[var(--border)] px-3 py-2 text-[13px] font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-40 disabled:hover:border-[var(--border)] disabled:hover:text-inherit";
const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;

export function Text3DTool() {
  const [stage, setStage] = useState<Stage>({ id: "start" });
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [gpu, setGpu] = useState<GpuInfo | null>(null);
  const [model, setModel] = useState<ModelChoice>("turbo");
  const [style, setStyle] = useState<StyleId>("luxury");
  const [progress, setProgress] = useState<Record<StepId, AnalyzeProgress | undefined>>({} as never);
  const [error, setError] = useState<string | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [segmenter, setSegmenter] = useState<PersonSegmenter | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const [tab, setTab] = useState<Tab>("items");
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const player = useRef<PlayerApi>(null);
  const abort = useRef<AbortController | null>(null);
  const past = useRef<TextItem[][]>([]);
  const future = useRef<TextItem[][]>([]);
  const lastCommitted = useRef<TextItem[] | null>(null);

  useEffect(() => {
    detectGpu().then((g) => {
      setGpu(g);
      if (!g.webgpu) setModel("small");
    });
  }, []);

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  // tu luu du an (khong luu video)
  useEffect(() => {
    if (!project || stage.id !== "edit") return;
    const h = setTimeout(() => saveProject(project), 700);
    return () => clearTimeout(h);
  }, [project, stage.id]);

  /* ---------- tai file & phan tich ---------- */

  const chooseFile = async (f: File) => {
    if (!f.type.startsWith("video/") && !/\.(mp4|mov|m4v|webm|mkv)$/i.test(f.name)) {
      setError("Chọn một file video (MP4, MOV…).");
      return;
    }
    setError(null);
    setFile(f);
    if (url) URL.revokeObjectURL(url);
    setUrl(URL.createObjectURL(f));
    const saved = await loadProject(fileKey(f));
    if (saved) setStage({ id: "resume", saved });
    else void run(f);
  };

  const run = async (f: File) => {
    const ac = new AbortController();
    abort.current = ac;
    setStage({ id: "analyzing" });
    setProgress({} as never);
    setError(null);
    try {
      const res = await analyze(
        f,
        { model, gpu: gpu ?? { webgpu: false, f16: false }, style },
        (p) => setProgress((prev) => ({ ...prev, [p.step]: p })),
        ac.signal,
      );
      openProject(res.project);
      setSegmenter(res.segmenter);
    } catch (e) {
      const err = e as Error;
      if (err.name === "AbortError") setStage({ id: "start" });
      else {
        setError(err.message || String(e));
        setStage({ id: "start" });
      }
    } finally {
      abort.current = null;
    }
  };

  const openProject = (p: Project) => {
    past.current = [];
    future.current = [];
    lastCommitted.current = p.items;
    setProject(p);
    setStyle(p.style);
    setSelected(p.items[0]?.id ?? null);
    setTab("items");
    setStage({ id: "edit" });
  };

  /* ---------- sua chu + undo ---------- */

  const commit = useCallback((next: TextItem[]) => {
    if (lastCommitted.current && lastCommitted.current !== next) {
      past.current.push(lastCommitted.current);
      if (past.current.length > 80) past.current.shift();
      future.current = [];
    }
    lastCommitted.current = next;
  }, []);

  const setItems = useCallback(
    (fn: (items: TextItem[]) => TextItem[], record = true) => {
      setProject((p) => {
        if (!p) return p;
        const items = fn(p.items);
        if (record) commit(items);
        return { ...p, items };
      });
    },
    [commit],
  );

  const patchItem = useCallback(
    (id: string, patch: Partial<TextItem>, record = true) =>
      setItems((items) => items.map((i) => (i.id === id ? { ...i, ...patch } : i)), record),
    [setItems],
  );

  const commitCurrent = useCallback(() => {
    setProject((p) => {
      if (p) commit(p.items);
      return p;
    });
  }, [commit]);

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    setProject((p) => {
      if (!p) return p;
      future.current.push(p.items);
      lastCommitted.current = prev;
      return { ...p, items: prev };
    });
  }, []);

  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    setProject((p) => {
      if (!p) return p;
      past.current.push(p.items);
      lastCommitted.current = next;
      return { ...p, items: next };
    });
  }, []);

  const directorInput = (p: Project, st: StyleId = p.style) => ({
    duration: p.duration,
    words: p.words,
    agent: p.agent,
    energy: p.energy,
    style: st,
  });

  const addAt = (t: number) => {
    if (!project) return;
    const box = agentAt(project.agent, t);
    const base = itemFromWords(
      [{ text: "CHỮ MỚI", start: t + 0.1, end: t + 0.5 }],
      0,
      0,
      directorInput(project),
      project.items,
    );
    const it: TextItem = { ...base, words: null, y: box.found ? Math.min(0.8, box.top + box.h * 0.6) : 0.5 };
    setItems((items) => [...items, it].sort((a, b) => a.start - b.start));
    setSelected(it.id);
  };

  // phim tat
  useEffect(() => {
    if (stage.id !== "edit") return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        if (typing) return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (typing) return;
      if (e.code === "Space") {
        e.preventDefault();
        player.current?.toggle();
      } else if ((e.key === "Delete" || e.key === "Backspace") && selected) {
        e.preventDefault();
        setItems((items) => items.filter((i) => i.id !== selected));
        setSelected(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage.id, selected, undo, redo, setItems]);

  const sel = project?.items.find((i) => i.id === selected) ?? null;
  const sortedItems = useMemo(() => (project ? [...project.items].sort((a, b) => a.start - b.start) : []), [project]);

  /* ---------- man hinh ---------- */

  if (stage.id === "start" || stage.id === "resume") {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div
          className={`${card} relative flex min-h-[360px] flex-col items-center justify-center gap-4 border-dashed p-8 text-center transition-colors ${
            dragOver ? "border-[var(--accent)] bg-[var(--bg)]" : ""
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void chooseFile(f);
          }}
        >
          {stage.id === "resume" ? (
            <>
              <p className="text-lg font-semibold">Video này đã làm trước đó</p>
              <p className="max-w-md text-sm leading-relaxed text-[var(--mute)]">
                {stage.saved.items.length} chữ 3D, lưu lúc {new Date(stage.saved.savedAt).toLocaleString("vi-VN")}. Mở lại để sửa tiếp,
                hoặc phân tích lại từ đầu (mất các chỉnh sửa cũ).
              </p>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openProject(stage.saved)}
                  className="rounded-[10px] bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[var(--bg)]"
                >
                  Mở bản đã sửa
                </button>
                <button type="button" onClick={() => file && run(file)} className={ghost}>
                  Phân tích lại
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--accent)]/15 text-[var(--accent)]">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                  <path d="M4 7h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" />
                  <path d="m16 11 5-3v8l-5-3" />
                </svg>
              </div>
              <div>
                <p className="text-lg font-semibold">Thả video agent vào đây</p>
                <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--mute)]">
                  Môi giới đứng nói hoặc vừa đi vừa nói. App nghe lời thoại, bắt giá, diện tích, tên dự án… rồi tự dựng chữ 3D đúng lúc nói,
                  tách nền để chữ nằm sau lưng. Video không rời khỏi máy bạn.
                </p>
              </div>
              <label className="cursor-pointer rounded-[10px] bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[var(--bg)]">
                Chọn video
                <input
                  type="file"
                  accept="video/*,.mov,.mp4,.m4v"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) void chooseFile(f);
                  }}
                />
              </label>
              <p className="text-xs text-[var(--mute)]">MP4 / MOV · dọc 9:16 · tới 4K · nên dùng Chrome trên máy tính</p>
            </>
          )}
          {error ? (
            <p role="alert" className="max-w-md rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-500">
              {error}
            </p>
          ) : null}
        </div>

        <div className={`${card} flex flex-col gap-5 p-5`}>
          <div>
            <p className="mb-2 text-[12px] font-medium uppercase tracking-[0.1em] text-[var(--mute)]">Nghe lời thoại</p>
            <div className="flex flex-col gap-2">
              {(Object.keys(MODELS) as ModelChoice[]).map((m) => {
                const disabled = MODELS[m].needsGpu && gpu !== null && !gpu.webgpu;
                return (
                  <label
                    key={m}
                    className={`flex cursor-pointer gap-3 rounded-xl border p-3 ${
                      model === m ? "border-[var(--accent)]" : "border-[var(--border)]"
                    } ${disabled ? "cursor-not-allowed opacity-45" : ""}`}
                  >
                    <input type="radio" name="model" checked={model === m} disabled={disabled} onChange={() => setModel(m)} className="mt-1 accent-[var(--accent)]" />
                    <span>
                      <span className="block text-sm font-medium">{MODELS[m].label}</span>
                      <span className="block text-xs text-[var(--mute)]">
                        Tải ~{MODELS[m].sizeMb} MB lần đầu{MODELS[m].needsGpu ? " · cần WebGPU" : ""}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            {gpu && !gpu.webgpu ? (
              <p className="mt-2 text-xs text-amber-500">Trình duyệt này chưa bật WebGPU nên chỉ chạy bản nhanh, chậm hơn khi nghe.</p>
            ) : null}
          </div>
          <div>
            <p className="mb-2 text-[12px] font-medium uppercase tracking-[0.1em] text-[var(--mute)]">Phong cách chữ</p>
            <div className="grid grid-cols-3 gap-2">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStyle(s.id)}
                  className={`rounded-xl border p-2 text-left ${style === s.id ? "border-[var(--accent)]" : "border-[var(--border)]"}`}
                >
                  <span className="block h-9 rounded-lg" style={{ background: s.swatch }} />
                  <span className="mt-1.5 block text-[13px] font-medium">{s.label}</span>
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-[var(--mute)]">{STYLES.find((s) => s.id === style)?.hint}. Đổi được sau.</p>
          </div>
        </div>
      </div>
    );
  }

  if (stage.id === "analyzing") {
    return (
      <div className={`${card} mx-auto max-w-xl p-6`}>
        <p className="text-lg font-semibold">Đang phân tích {file?.name}</p>
        <p className="mt-1 text-sm text-[var(--mute)]">Mọi thứ chạy trên máy bạn. Lần đầu cần tải model nghe lời.</p>
        <ol className="mt-5 flex flex-col gap-4">
          {STEPS.map((s) => {
            const p = progress[s.id];
            const done = p?.p === 1;
            return (
              <li key={s.id}>
                <div className="flex items-center gap-3 text-sm">
                  <span
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] ${
                      done ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--bg)]" : p ? "border-[var(--accent)]" : "border-[var(--border)]"
                    }`}
                  >
                    {done ? "✓" : ""}
                  </span>
                  <span className={p ? "" : "text-[var(--mute)]"}>{s.label}</span>
                  {p?.note ? <span className="ml-auto truncate text-xs text-[var(--mute)]">{p.note}</span> : null}
                </div>
                {p && !done ? (
                  <div className="ml-8 mt-2 h-1 overflow-hidden rounded-full bg-[var(--border)]">
                    <div className="h-full bg-[var(--accent)] transition-[width]" style={{ width: `${Math.max(4, p.p * 100)}%` }} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
        <button type="button" onClick={() => abort.current?.abort()} className={`${ghost} mt-6`}>
          Huỷ
        </button>
      </div>
    );
  }

  if (!project || !url || !file) return null;
  const hasAgentAt = (t: number) => agentAt(project.agent, t).found;

  return (
    <div className="flex flex-col gap-5">
      {/* thanh cong cu */}
      <div className={`${card} flex flex-wrap items-center gap-2 px-4 py-3`}>
        <div className="mr-auto min-w-0">
          <p className="truncate text-sm font-semibold">{project.fileName}</p>
          <p className="text-xs text-[var(--mute)]">
            {project.width}×{project.height} · {project.fps} fps · {fmt(project.duration)} · {project.items.length} chữ
          </p>
        </div>
        <select
          value={project.style}
          disabled={busy}
          onChange={(e) => {
            const st = e.target.value as StyleId;
            setStyle(st);
            setProject((p) => {
              if (!p) return p;
              // chi doi chat lieu + font theo phong cach, giu hieu ung va vi tri
              const items = restyle(p.items, directorInput(p, st), { look: true, motion: false });
              commit(items);
              return { ...p, style: st, items };
            });
          }}
          className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-[13px]"
          title="Đổi phong cách: chất liệu và font"
        >
          {STYLES.map((s) => (
            <option key={s.id} value={s.id}>
              Phong cách: {s.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={ghost}
          disabled={busy || !project.items.length}
          title="Chọn lại hiệu ứng vào/ra, nhịp và cú đẩy camera theo giọng nói. Giữ nguyên chữ, thời gian, vị trí."
          onClick={() => setItems((items) => restyle(items, directorInput(project)))}
        >
          ✨ Làm lại hiệu ứng
        </button>
        <button
          type="button"
          className={ghost}
          disabled={busy}
          title="Bắt lại từ khoá từ lời thoại và dựng lại toàn bộ chữ"
          onClick={() => {
            if (project.items.length && !window.confirm("Dựng lại toàn bộ chữ từ lời thoại? Các chỉnh sửa hiện tại sẽ mất (vẫn Hoàn tác được).")) return;
            setItems(() => direct(thinPhrases(findKeyPhrases(project.words)), directorInput(project)));
            setSelected(null);
          }}
        >
          Dựng lại từ lời thoại
        </button>
        <button type="button" className={ghost} onClick={undo} disabled={!past.current.length} title="Hoàn tác (⌘Z)">
          ↶
        </button>
        <button type="button" className={ghost} onClick={redo} disabled={!future.current.length} title="Làm lại (⇧⌘Z)">
          ↷
        </button>
        <label className={`${ghost} cursor-pointer`}>
          Đổi video
          <input
            type="file"
            accept="video/*,.mov,.mp4,.m4v"
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void chooseFile(f);
            }}
          />
        </label>
      </div>

      <div className="grid gap-5 xl:grid-cols-[auto_minmax(0,1fr)]">
        <div className={`${card} p-4`}>
          <Player
            ref={player}
            src={url}
            project={project}
            selectedId={selected}
            onSelect={setSelected}
            segmenter={segmenter}
            onTime={setTime}
            onMove={(id, x, y, done) => {
              patchItem(id, { x, y }, false);
              if (done) commitCurrent();
            }}
          />
        </div>

        <div className={`${card} flex min-h-0 flex-col p-4`}>
          <div className="mb-4 grid grid-cols-3 rounded-xl border border-[var(--border)] p-1" role="tablist">
            {(
              [
                ["items", `Chữ 3D (${project.items.length})`],
                ["words", "Lời thoại"],
                ["export", "Xuất"],
              ] as [Tab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`rounded-lg px-2 py-2 text-[13px] font-medium ${
                  tab === id ? "bg-[var(--accent)] text-[var(--bg)]" : "text-[var(--mute)] hover:text-[var(--fg)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "items" ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <button type="button" className={ghost} onClick={() => addAt(time)}>
                  + Thêm chữ tại {fmt(time)}
                </button>
              </div>
              <ul className="max-h-[200px] overflow-y-auto rounded-xl border border-[var(--border)]">
                {sortedItems.map((it) => (
                  <li key={it.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(it.id);
                        player.current?.seek(it.start + Math.min(it.inDur + 0.1, (it.end - it.start) / 2));
                      }}
                      className={`flex w-full items-center gap-3 border-b border-[var(--border)] px-3 py-2 text-left last:border-b-0 ${
                        it.id === selected ? "bg-[var(--accent)]/12" : "hover:bg-[var(--bg)]"
                      }`}
                    >
                      <span className="w-11 shrink-0 font-mono text-[11px] text-[var(--mute)]">{fmt(it.start)}</span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{it.text.replace(/\n/g, " · ")}</span>
                      <span className="shrink-0 text-[11px] text-[var(--mute)]">{ANIM_IN_LABEL[it.animIn]}</span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          it.layer === "behind" ? "bg-amber-400/25" : "bg-sky-400/25"
                        }`}
                      >
                        {it.layer === "behind" ? "Sau" : "Trước"}
                      </span>
                      <span className="hidden shrink-0 text-[10px] text-[var(--mute)] 2xl:inline">{KIND_LABEL[it.kind]}</span>
                    </button>
                  </li>
                ))}
                {!project.items.length ? (
                  <li className="px-3 py-4 text-sm text-[var(--mute)]">Chưa có chữ. Thêm từ tab Lời thoại hoặc nút phía trên.</li>
                ) : null}
              </ul>

              {sel ? (
                <Inspector
                  key={sel.id}
                  item={sel}
                  hasAgent={hasAgentAt((sel.start + sel.end) / 2)}
                  onChange={(patch, record) => patchItem(sel.id, patch, record)}
                  onCommit={commitCurrent}
                  onDelete={() => {
                    setItems((items) => items.filter((i) => i.id !== sel.id));
                    setSelected(null);
                  }}
                  onDuplicate={() => {
                    const len = sel.end - sel.start;
                    const copy = { ...sel, id: newId(), start: Math.min(project.duration - len, sel.end + 0.1), words: null };
                    copy.end = copy.start + len;
                    setItems((items) => [...items, copy]);
                    setSelected(copy.id);
                  }}
                  onPreview={() => player.current?.playRange(Math.max(0, sel.start - 0.4), sel.end + 0.3)}
                />
              ) : (
                <div className="rounded-xl border border-[var(--border)] p-4">
                  <p className="text-[13px] font-semibold">Toàn bộ video</p>
                  <div className="mt-3 grid grid-cols-2 gap-4">
                    <label className="block">
                      <span className="mb-1 flex justify-between text-[12px] text-[var(--mute)]">
                        Viền tách người mềm <span className="font-mono text-[var(--fg)]">{project.feather.toFixed(1)}</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={12}
                        step={0.5}
                        value={project.feather}
                        onChange={(e) => setProject({ ...project, feather: Number(e.target.value) })}
                        className="w-full accent-[var(--accent)]"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 flex justify-between text-[12px] text-[var(--mute)]">
                        Bóng đổ chữ <span className="font-mono text-[var(--fg)]">{project.shadow.toFixed(2)}</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1.5}
                        step={0.05}
                        value={project.shadow}
                        onChange={(e) => setProject({ ...project, shadow: Number(e.target.value) })}
                        className="w-full accent-[var(--accent)]"
                      />
                    </label>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[var(--mute)]">
                    Chọn một chữ trong danh sách, trên timeline hoặc bấm thẳng vào chữ trong khung hình để sửa. Phím tắt: Space phát/dừng,
                    Delete xoá chữ đang chọn, ⌘Z hoàn tác.
                  </p>
                </div>
              )}
            </div>
          ) : null}

          {tab === "words" ? (
            <Transcript
              words={project.words}
              items={project.items}
              time={time}
              onSeek={(t) => player.current?.seek(t)}
              onEditWord={(i, text) =>
                setProject((p) => (p ? { ...p, words: p.words.map((w, k) => (k === i ? { ...w, text: ` ${text}` } : w)) } : p))
              }
              onAdd={(from, to) => {
                const it = itemFromWords(project.words, from, to, directorInput(project), project.items);
                setItems((items) => [...items, it].sort((a, b) => a.start - b.start));
                setSelected(it.id);
                setTab("items");
                player.current?.seek(it.start + 0.6);
              }}
            />
          ) : null}

          {tab === "export" ? <ExportPanel file={file} project={project} onBusy={setBusy} /> : null}
        </div>
      </div>

      <div className={`${card} p-4`}>
        <Timeline
          duration={project.duration}
          energy={project.energy}
          items={project.items}
          time={time}
          selectedId={selected}
          onSeek={(t) => {
            player.current?.seek(t);
            setTime(t);
          }}
          onSelect={setSelected}
          onChange={(id, patch, done) => {
            if (Object.keys(patch).length) patchItem(id, patch, false);
            if (done) commitCurrent();
          }}
        />
      </div>
    </div>
  );
}
