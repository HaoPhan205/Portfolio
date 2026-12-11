"use client";

import { useMemo, useState } from "react";
import {
  CopyButton,
  Field,
  Panel,
  Readout,
  Select,
  TextInput,
} from "../ui-kit";
import {
  FPS_LIST,
  convertFrames,
  formatSeconds,
  framesToSeconds,
  framesToTimecode,
  getFps,
  parseTimecode,
} from "./tc";

const fpsOptions = FPS_LIST.map((f) => ({ value: f.id, label: f.label }));

export function TimecodeTool() {
  const [input, setInput] = useState("01:00:00:00");
  const [fpsId, setFpsId] = useState("25");
  const [targetId, setTargetId] = useState("23.976");

  const fps = getFps(fpsId);
  const target = getFps(targetId);

  const frames = useMemo(() => parseTimecode(input, fps), [input, fps]);
  const valid = frames !== null;

  const converted = valid ? convertFrames(frames, fps, target) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Nhập">
        <div className="flex flex-col gap-5">
          <Field
            label="Timecode hoặc số frame"
            hint="HH:MM:SS:FF, hoặc gõ thẳng một số frame"
          >
            <TextInput
              value={input}
              onChange={(e) => setInput(e.target.value)}
              spellCheck={false}
              inputMode="numeric"
              aria-invalid={!valid}
            />
          </Field>
          <Field label="Frame rate nguồn">
            <Select
              value={fpsId}
              onChange={(e) => setFpsId(e.target.value)}
              options={fpsOptions}
            />
          </Field>
          {!valid ? (
            <p className="text-sm text-[#e8705a]">
              Chưa đọc được. Frame phải nhỏ hơn {fps.nominal}, phút và giây nhỏ hơn 60.
            </p>
          ) : null}
          {fps.dropFrame ? (
            <p className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 text-sm leading-relaxed text-[var(--mute)]">
              Drop-frame bỏ {fps.nominal / 15} <em>số đếm</em> mỗi phút, trừ phút chia hết
              cho 10 — không hề mất hình. Dấu phân cách là <code>;</code> thay vì{" "}
              <code>:</code>.
            </p>
          ) : null}
        </div>
      </Panel>

      <Panel title="Kết quả">
        <div className="flex flex-col gap-3">
          <Readout
            label="Timecode"
            value={valid ? framesToTimecode(frames, fps) : "—"}
            big
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Readout label="Số frame" value={valid ? String(frames) : "—"} />
            <Readout
              label="Thời gian thực"
              value={valid ? formatSeconds(framesToSeconds(frames, fps)) : "—"}
            />
          </div>

          <div className="mt-4 border-t border-[var(--border)] pt-5">
            <Field label="Quy sang frame rate khác">
              <Select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                options={fpsOptions}
              />
            </Field>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Readout
                label={`Timecode ở ${target.label.split(" —")[0]}`}
                value={converted !== null ? framesToTimecode(converted, target) : "—"}
              />
              <Readout
                label="Số frame"
                value={converted !== null ? String(converted) : "—"}
              />
            </div>
            {valid && fps.ntsc !== target.ntsc ? (
              <p className="mt-3 text-sm leading-relaxed text-[var(--mute)]">
                Một bên là NTSC (chạy chậm hơn 0,1%), bên kia không — nên cùng một
                thời lượng thật sẽ cho số frame khác nhau. Đây là nguồn lệch tiếng
                hình kinh điển khi nhận footage trộn nguồn.
              </p>
            ) : null}
          </div>

          {valid ? (
            <div className="mt-2">
              <CopyButton
                text={`${framesToTimecode(frames, fps)} · ${frames} frame · ${formatSeconds(
                  framesToSeconds(frames, fps),
                )}`}
                label="Copy kết quả"
              />
            </div>
          ) : null}
        </div>
      </Panel>
    </div>
  );
}
