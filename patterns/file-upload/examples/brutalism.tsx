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

// Neo-brutalism re-skin: same logic as the standard variant. Every class string lives here; the markup below is identical across variants.
const s = {
  wrap: "space-y-4 bg-yellow-50 p-5",
  zone: "rounded-none border-2 border-black p-8 text-center shadow-[6px_6px_0_0_#000] transition",
  zoneIdle: "bg-white",
  zoneActive: "bg-lime-300",
  zoneTitle: "text-sm font-extrabold uppercase tracking-tight text-black",
  hint: "mt-1 text-sm font-medium text-black",
  primaryBtn: "inline-flex items-center gap-2 rounded-none border-2 border-black px-3 py-1.5 text-sm font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] disabled:pointer-events-none disabled:opacity-50 bg-yellow-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  secondaryBtn: "inline-flex items-center gap-2 rounded-none border-2 border-black px-3 py-1.5 text-sm font-bold text-black shadow-[4px_4px_0_0_#000] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#000] active:translate-x-0 active:translate-y-0 active:shadow-[2px_2px_0_0_#000] disabled:pointer-events-none disabled:opacity-50 bg-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  alert: "rounded-none border-2 border-black bg-pink-400 p-4 shadow-[6px_6px_0_0_#000]",
  alertTitle: "text-sm font-extrabold uppercase text-black",
  alertBtn: "text-sm font-bold text-black underline focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  alertList: "mt-2 list-disc space-y-1 pl-5 text-sm font-medium text-black",
  empty: "rounded-none border-2 border-black bg-white p-6 text-center text-sm font-bold text-black",
  list: "divide-y-2 divide-black rounded-none border-2 border-black bg-white shadow-[6px_6px_0_0_#000]",
  row: "space-y-2 px-4 py-3",
  name: "truncate text-sm font-bold text-black",
  meta: "text-sm font-medium text-black",
  metaError: "text-sm font-bold text-red-700",
  rowBtn: "rounded-none border-2 border-black bg-cyan-300 px-2 py-0.5 text-sm font-bold text-black hover:bg-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2",
  track: "h-3 overflow-hidden border-2 border-black bg-white",
  bar: "h-full bg-lime-400 transition-[width]",
  barError: "h-full bg-red-500",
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

export default function FileUploadBrutalism() {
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
