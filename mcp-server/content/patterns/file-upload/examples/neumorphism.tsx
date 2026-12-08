import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";

type UploadStatus = "uploading" | "done" | "error";

interface UploadItem {
  id: string;
  name: string;
  size: number;
  status: UploadStatus;
  progress: number;
  attempts: number;
}

interface Candidate {
  name: string;
  size: number;
}

const ACCEPTED = [".png", ".jpg", ".jpeg", ".pdf"];
const MAX_BYTES = 5 * 1024 * 1024;

const INITIAL: UploadItem[] = [
  { id: "seed-1", name: "quarterly-report.pdf", size: 1_240_000, status: "done", progress: 100, attempts: 1 },
  { id: "seed-2", name: "corrupt-scan.pdf", size: 820_000, status: "error", progress: 60, attempts: 1 },
];

// Stand-ins for a real file picker so the demo works without touching the disk.
const SAMPLE_PICK: Candidate[] = [
  { name: "team-photo.png", size: 2_300_000 },
  { name: "raw-footage.mov", size: 3_100_000 },
  { name: "full-backup.pdf", size: 9_600_000 },
];

// Neumorphism re-skin: same logic as the standard variant. Every class string lives here; the markup below is identical across variants.
const s = {
  wrap: "space-y-4 rounded-3xl bg-slate-200 p-6",
  zone: "rounded-2xl bg-slate-200 p-8 text-center transition",
  zoneIdle: "shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff]",
  zoneActive: "shadow-[inset_6px_6px_12px_#b0b6c0,inset_-6px_-6px_12px_#ffffff]",
  zoneTitle: "text-sm font-semibold text-slate-700",
  hint: "mt-1 text-sm text-slate-600",
  primaryBtn: "inline-flex items-center gap-2 rounded-2xl bg-slate-200 px-4 py-2 text-sm font-semibold transition disabled:opacity-50 shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff] active:shadow-[inset_6px_6px_12px_#b0b6c0,inset_-6px_-6px_12px_#ffffff] text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500",
  secondaryBtn: "inline-flex items-center gap-2 rounded-2xl bg-slate-200 px-4 py-2 text-sm font-semibold transition disabled:opacity-50 shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff] active:shadow-[inset_6px_6px_12px_#b0b6c0,inset_-6px_-6px_12px_#ffffff] text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500",
  alert: "rounded-2xl bg-slate-200 p-4 shadow-[inset_6px_6px_12px_#b0b6c0,inset_-6px_-6px_12px_#ffffff]",
  alertTitle: "text-sm font-semibold text-red-700",
  alertBtn: "rounded text-sm font-semibold text-slate-700 underline focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500",
  alertList: "mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600",
  empty: "rounded-2xl bg-slate-200 p-6 text-center text-sm text-slate-600 shadow-[inset_6px_6px_12px_#b0b6c0,inset_-6px_-6px_12px_#ffffff]",
  list: "space-y-4",
  row: "space-y-2 rounded-2xl bg-slate-200 px-4 py-3 shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff]",
  name: "truncate text-sm font-semibold text-slate-700",
  meta: "text-sm text-slate-600",
  metaError: "text-sm font-semibold text-red-700",
  rowBtn: "rounded-xl bg-slate-200 px-3 py-1 text-sm font-semibold text-slate-700 shadow-[3px_3px_6px_#b0b6c0,-3px_-3px_6px_#ffffff] active:shadow-[inset_3px_3px_6px_#b0b6c0,inset_-3px_-3px_6px_#ffffff] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500",
  track: "h-2 overflow-hidden rounded-full bg-slate-200 shadow-[inset_2px_2px_4px_#b0b6c0,inset_-2px_-2px_4px_#ffffff]",
  bar: "h-full rounded-full bg-slate-500 transition-[width]",
  barError: "h-full rounded-full bg-red-400",
} as const;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Pure validation: returns a human-readable reason, or null when the file is acceptable.
function validate(file: Candidate): string | null {
  const dot = file.name.lastIndexOf(".");
  const ext = dot === -1 ? "" : file.name.slice(dot).toLowerCase();
  if (!ACCEPTED.includes(ext)) return `${file.name}: file type not supported. Use PNG, JPG or PDF.`;
  if (file.size > MAX_BYTES) {
    return `${file.name}: ${formatBytes(file.size)} is over the ${formatBytes(MAX_BYTES)} limit.`;
  }
  return null;
}

export default function FileUploadNeumorphism() {
  const [items, setItems] = useState<UploadItem[]>(INITIAL);
  const [rejected, setRejected] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);
  const timers = useRef(new Map<string, ReturnType<typeof setInterval>>());
  const progress = useRef(new Map<string, number>());

  // Stop every simulated upload when the component unmounts.
  useEffect(() => {
    const active = timers.current;
    return () => {
      active.forEach((timer) => clearInterval(timer));
      active.clear();
    };
  }, []);

  function stopTimer(id: string) {
    const timer = timers.current.get(id);
    if (timer !== undefined) clearInterval(timer);
    timers.current.delete(id);
  }

  function patch(id: string, change: Partial<UploadItem>) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }

  // Simulated transfer. Only ever called from event handlers, never during render.
  // "corrupt-*" files fail on their first attempt so the error + retry path is visible.
  function startUpload(id: string, name: string, attempt: number) {
    stopTimer(id);
    progress.current.set(id, 0);
    const willFail = name.startsWith("corrupt") && attempt === 1;
    const timer = setInterval(() => {
      const value = Math.min(100, (progress.current.get(id) ?? 0) + 10);
      progress.current.set(id, value);
      if (willFail && value >= 60) {
        stopTimer(id);
        patch(id, { status: "error", progress: value });
        setAnnouncement(`${name} failed to upload.`);
      } else if (value >= 100) {
        stopTimer(id);
        patch(id, { status: "done", progress: 100 });
        setAnnouncement(`${name} uploaded.`);
      } else {
        patch(id, { progress: value });
      }
    }, 250);
    timers.current.set(id, timer);
  }

  function addFiles(files: Candidate[]) {
    const errors: string[] = [];
    const accepted: UploadItem[] = [];
    for (const file of files) {
      const reason = validate(file);
      if (reason) {
        errors.push(reason);
      } else {
        nextId.current += 1;
        accepted.push({
          id: `file-${nextId.current}`,
          name: file.name,
          size: file.size,
          status: "uploading",
          progress: 0,
          attempts: 1,
        });
      }
    }
    setRejected(errors);
    if (accepted.length > 0) {
      setItems((prev) => [...prev, ...accepted]);
      accepted.forEach((item) => startUpload(item.id, item.name, 1));
    }
    setAnnouncement(
      `${accepted.length} file${accepted.length === 1 ? "" : "s"} added` +
        (errors.length > 0 ? `, ${errors.length} rejected.` : "."),
    );
  }

  function onInputChange(e: ChangeEvent<HTMLInputElement>) {
    const list = e.target.files;
    if (list) addFiles(Array.from(list).map((f) => ({ name: f.name, size: f.size })));
    e.target.value = ""; // allow picking the same file again
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    addFiles(Array.from(e.dataTransfer.files).map((f) => ({ name: f.name, size: f.size })));
  }

  function onDragLeave(e: DragEvent<HTMLDivElement>) {
    const next = e.relatedTarget;
    if (next instanceof Node && e.currentTarget.contains(next)) return; // still inside the zone
    setDragging(false);
  }

  function remove(item: UploadItem) {
    stopTimer(item.id);
    progress.current.delete(item.id);
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    setAnnouncement(`${item.name} removed.`);
    inputRef.current?.parentElement?.querySelector<HTMLButtonElement>("button")?.focus();
  }

  function retry(item: UploadItem) {
    const attempt = item.attempts + 1;
    patch(item.id, { status: "uploading", progress: 0, attempts: attempt });
    startUpload(item.id, item.name, attempt);
  }

  return (
    <div className={s.wrap}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`${s.zone} ${dragging ? s.zoneActive : s.zoneIdle}`}
      >
        <p className={s.zoneTitle}>{dragging ? "Drop files to upload" : "Drag and drop files here"}</p>
        <p id="file-upload-hint" className={s.hint}>
          PNG, JPG or PDF, up to {formatBytes(MAX_BYTES)} each.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            aria-describedby="file-upload-hint"
            onClick={() => inputRef.current?.click()}
            className={s.primaryBtn}
          >
            Browse files
          </button>
          <button type="button" onClick={() => addFiles(SAMPLE_PICK)} className={s.secondaryBtn}>
            Add sample files
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            hidden
            accept={ACCEPTED.join(",")}
            onChange={onInputChange}
          />
        </div>
      </div>

      {rejected.length > 0 && (
        <div role="alert" className={s.alert}>
          <div className="flex items-start justify-between gap-3">
            <p className={s.alertTitle}>
              {rejected.length === 1 ? "1 file was not added" : `${rejected.length} files were not added`}
            </p>
            <button type="button" onClick={() => setRejected([])} className={s.alertBtn}>
              Dismiss
            </button>
          </div>
          <ul className={s.alertList}>
            {rejected.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      {items.length === 0 ? (
        <p className={s.empty}>No files added yet.</p>
      ) : (
        <ul aria-label="Files" className={s.list}>
          {items.map((item) => (
            <li key={item.id} className={s.row}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className={s.name}>{item.name}</p>
                  <p className={item.status === "error" ? s.metaError : s.meta}>
                    {formatBytes(item.size)}
                    {" · "}
                    {item.status === "uploading" && `Uploading ${item.progress}%`}
                    {item.status === "done" && "Uploaded"}
                    {item.status === "error" && "Upload failed. Check your connection and retry."}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {item.status === "error" && (
                    <button
                      type="button"
                      onClick={() => retry(item)}
                      aria-label={`Retry ${item.name}`}
                      className={s.rowBtn}
                    >
                      Retry
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(item)}
                    aria-label={`${item.status === "uploading" ? "Cancel" : "Remove"} ${item.name}`}
                    className={s.rowBtn}
                  >
                    {item.status === "uploading" ? "Cancel" : "Remove"}
                  </button>
                </div>
              </div>
              {item.status !== "done" && (
                <div
                  role="progressbar"
                  aria-label={`Upload progress for ${item.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={item.progress}
                  className={s.track}
                >
                  <div
                    className={item.status === "error" ? s.barError : s.bar}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Completion/failure is announced once; per-tick progress is not, to avoid spamming screen readers. */}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
