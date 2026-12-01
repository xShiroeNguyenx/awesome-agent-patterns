import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

interface Member {
  id: number;
  name: string;
  email: string;
  status: "Active" | "Archived";
}

const NAMES = [
  "Alex Doe",
  "Sam Lee",
  "Jo Park",
  "Robin Roe",
  "Casey Kim",
  "Drew Fox",
  "Jamie Ray",
  "Morgan Poe",
  "Riley Day",
  "Taylor May",
  "Quinn Ash",
  "Avery Lane",
];

const INITIAL: Member[] = NAMES.map((name, i) => ({
  id: i + 1,
  name,
  email: `${name.split(" ")[0].toLowerCase()}@example.com`,
  status: "Active",
}));

const PAGE_SIZE = 4;

const cls = {
  wrap: "space-y-3",
  panel:
    "overflow-hidden rounded-lg border border-slate-200 bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
  bar: "flex min-h-[3.5rem] flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2",
  barActive: "bg-sky-50",
  heading: "text-sm font-semibold text-slate-900",
  headingCount: "font-normal text-slate-500",
  selectedCount: "mr-2 text-sm font-semibold text-sky-900",
  actionBtn:
    "rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
  dangerBtn:
    "rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2",
  ghostBtn:
    "ml-auto rounded-md px-2 py-1.5 text-sm font-medium text-sky-700 transition hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
  banner: "border-b border-slate-200 bg-slate-50 px-4 py-2 text-center text-sm text-slate-700",
  bannerBtn:
    "ml-1 rounded font-semibold text-sky-700 underline underline-offset-2 hover:text-sky-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
  thead: "bg-slate-50 text-left text-slate-600",
  th: "px-4 py-3 font-medium",
  tbody: "divide-y divide-slate-100",
  row: "hover:bg-slate-50",
  rowSelected: "bg-sky-50",
  check:
    "h-4 w-4 rounded border-slate-300 accent-sky-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-1",
  name: "font-medium text-slate-900",
  email: "text-slate-500",
  badgeActive: "inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800",
  badgeArchived: "inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600",
  footer: "flex flex-wrap items-center gap-2 border-t border-slate-200 px-4 py-2 text-sm text-slate-600",
  message: "mr-auto min-h-[1.25rem] text-sm text-slate-700",
  pageText: "tabular-nums",
  pagerBtn:
    "rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50",
  empty: "px-4 py-10 text-center",
  emptyTitle: "font-medium text-slate-700",
  emptyText: "mt-1 text-sm text-slate-500",
  emptyBtn:
    "mt-4 rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2",
  overlay: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
  dialog:
    "w-full max-w-md rounded-xl bg-white p-6 shadow-xl outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
  dialogTitle: "text-lg font-semibold text-slate-900",
  dialogText: "mt-2 text-sm text-slate-600",
  cancelBtn:
    "rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
  confirmBtn:
    "rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2",
};

function plural(count: number) {
  return `${count} ${count === 1 ? "member" : "members"}`;
}

export default function BulkActionsExample() {
  const [members, setMembers] = useState<Member[]>(INITIAL);
  const [selected, setSelected] = useState<Set<number>>(() => new Set([1, 2]));
  const [page, setPage] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  const headerCheckRef = useRef<HTMLInputElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);

  const pageCount = Math.max(1, Math.ceil(members.length / PAGE_SIZE));
  const current = Math.min(page, pageCount - 1);
  const rows = members.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);
  const selectedOnPage = rows.filter((row) => selected.has(row.id)).length;
  const allOnPage = rows.length > 0 && selectedOnPage === rows.length;
  const someOnPage = selectedOnPage > 0 && !allOnPage;
  const allSelected = members.length > 0 && selected.size === members.length;

  // `indeterminate` is a DOM property, not an HTML attribute: set it through a ref in an effect.
  useEffect(() => {
    if (headerCheckRef.current) headerCheckRef.current.indeterminate = someOnPage;
  }, [someOnPage]);

  function toggleOne(id: number) {
    setMessage("");
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function togglePage() {
    setMessage("");
    setSelected((prev) => {
      const next = new Set(prev);
      for (const row of rows) {
        if (allOnPage) next.delete(row.id);
        else next.add(row.id);
      }
      return next;
    });
  }

  // With server-side paging you would send an "all matching this filter" flag, not a list of ids.
  function selectEverything() {
    setSelected(new Set(members.map((member) => member.id)));
  }

  // The toolbar unmounts when the selection empties, so park focus on the always-mounted region.
  function finish(nextMessage: string) {
    setSelected(new Set());
    setMessage(nextMessage);
    regionRef.current?.focus();
  }

  function archiveSelected() {
    const count = selected.size;
    setMembers((prev) =>
      prev.map((member) => (selected.has(member.id) ? { ...member, status: "Archived" } : member)),
    );
    finish(`${plural(count)} archived.`);
  }

  function deleteSelected() {
    const count = selected.size;
    setMembers((prev) => prev.filter((member) => !selected.has(member.id)));
    setConfirming(false);
    setPage(0);
    finish(`${plural(count)} deleted.`);
  }

  function cancelDelete() {
    setConfirming(false);
    deleteRef.current?.focus();
  }

  function restore() {
    setMembers(INITIAL);
    setPage(0);
    finish("Sample data restored.");
  }

  return (
    <div className={cls.wrap}>
      <div ref={regionRef} role="region" aria-label="Team members" tabIndex={-1} className={cls.panel}>
        <div className={`${cls.bar} ${selected.size > 0 ? cls.barActive : ""}`}>
          {selected.size === 0 ? (
            <h2 className={cls.heading}>
              Team members <span className={cls.headingCount}>({members.length})</span>
            </h2>
          ) : (
            <div role="group" aria-label="Bulk actions" className="flex flex-1 flex-wrap items-center gap-2">
              <span className={cls.selectedCount}>{selected.size} selected</span>
              <button type="button" onClick={archiveSelected} className={cls.actionBtn}>
                Archive
              </button>
              <button ref={deleteRef} type="button" onClick={() => setConfirming(true)} className={cls.dangerBtn}>
                Delete
              </button>
              <button type="button" onClick={() => finish("Selection cleared.")} className={cls.ghostBtn}>
                Clear selection
              </button>
            </div>
          )}
        </div>

        {allOnPage && members.length > rows.length && (
          <div className={cls.banner}>
            {allSelected
              ? `All ${plural(members.length)} are selected.`
              : `All ${rows.length} on this page are selected.`}
            {/* One button for both branches so focus survives the label change. */}
            <button
              type="button"
              onClick={allSelected ? () => finish("Selection cleared.") : selectEverything}
              className={cls.bannerBtn}
            >
              {allSelected ? "Clear selection" : `Select all ${plural(members.length)}`}
            </button>
          </div>
        )}

        {members.length === 0 ? (
          <div className={cls.empty}>
            <p className={cls.emptyTitle}>No members left</p>
            <p className={cls.emptyText}>Everything was deleted in this demo.</p>
            <button type="button" onClick={restore} className={cls.emptyBtn}>
              Restore sample data
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">
                Team members, page {current + 1} of {pageCount}
              </caption>
              <thead className={cls.thead}>
                <tr>
                  <th scope="col" className="w-10 px-4 py-3">
                    <input
                      ref={headerCheckRef}
                      type="checkbox"
                      checked={allOnPage}
                      onChange={togglePage}
                      aria-label="Select all members on this page"
                      className={cls.check}
                    />
                  </th>
                  <th scope="col" className={cls.th}>
                    Member
                  </th>
                  <th scope="col" className={cls.th}>
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className={cls.tbody}>
                {rows.map((member) => (
                  <tr key={member.id} className={selected.has(member.id) ? cls.rowSelected : cls.row}>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected.has(member.id)}
                        onChange={() => toggleOne(member.id)}
                        aria-label={`Select ${member.name}`}
                        className={cls.check}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className={cls.name}>{member.name}</div>
                      <div className={cls.email}>{member.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={member.status === "Active" ? cls.badgeActive : cls.badgeArchived}>
                        {member.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className={cls.footer}>
          <p role="status" className={cls.message}>
            {message}
          </p>
          <span className={cls.pageText}>
            Page {current + 1} of {pageCount}
          </span>
          <button
            type="button"
            onClick={() => setPage(current - 1)}
            disabled={current === 0}
            className={cls.pagerBtn}
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => setPage(current + 1)}
            disabled={current >= pageCount - 1}
            className={cls.pagerBtn}
          >
            Next
          </button>
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {selected.size > 0 ? `${selected.size} of ${members.length} selected` : ""}
      </p>

      {confirming && <ConfirmDelete count={selected.size} onCancel={cancelDelete} onConfirm={deleteSelected} />}
    </div>
  );
}

function ConfirmDelete({
  count,
  onCancel,
  onConfirm,
}: {
  count: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  // Start on the safe choice so Enter can't delete by accident.
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      onCancel();
      return;
    }
    if (e.key !== "Tab") return;
    // Two-button focus trap.
    const active = document.activeElement;
    if (e.shiftKey && active !== confirmRef.current) {
      e.preventDefault();
      confirmRef.current?.focus();
    } else if (!e.shiftKey && active !== cancelRef.current) {
      e.preventDefault();
      cancelRef.current?.focus();
    }
  }

  return (
    <div className={cls.overlay} onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="bulk-delete-title"
        aria-describedby="bulk-delete-text"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
        className={cls.dialog}
      >
        <h2 id="bulk-delete-title" className={cls.dialogTitle}>
          Delete {plural(count)}?
        </h2>
        <p id="bulk-delete-text" className={cls.dialogText}>
          This permanently removes {count === 1 ? "this member" : `all ${count} selected members`}, including any on
          other pages. This action can&apos;t be undone.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button ref={cancelRef} type="button" onClick={onCancel} className={cls.cancelBtn}>
            Cancel
          </button>
          <button ref={confirmRef} type="button" onClick={onConfirm} className={cls.confirmBtn}>
            Delete {plural(count)}
          </button>
        </div>
      </div>
    </div>
  );
}
