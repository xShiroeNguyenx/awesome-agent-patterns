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
  wrap: "space-y-3 rounded-3xl bg-slate-200 p-6",
  panel: "rounded-2xl bg-slate-200 shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
  bar: "flex min-h-[4.5rem] flex-wrap items-center gap-4 px-5 py-4",
  barActive: "",
  heading: "text-sm font-semibold text-slate-700",
  headingCount: "font-normal text-slate-600",
  selectedCount: "mr-1 text-sm font-semibold text-slate-700",
  actionBtn: "rounded-2xl bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff] transition active:shadow-[inset_6px_6px_12px_#b0b6c0,inset_-6px_-6px_12px_#ffffff] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
  dangerBtn: "rounded-2xl bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff] transition active:shadow-[inset_6px_6px_12px_#b0b6c0,inset_-6px_-6px_12px_#ffffff] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
  ghostBtn: "ml-auto rounded-2xl bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff] transition active:shadow-[inset_6px_6px_12px_#b0b6c0,inset_-6px_-6px_12px_#ffffff] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
  banner: "mx-5 mb-3 rounded-2xl bg-slate-200 px-4 py-2 text-center text-sm text-slate-600 shadow-[inset_3px_3px_6px_#b0b6c0,inset_-3px_-3px_6px_#ffffff]",
  bannerBtn: "ml-1 rounded font-semibold text-slate-700 underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
  thead: "text-left text-slate-600",
  th: "px-4 py-3 font-semibold",
  tbody: "divide-y divide-slate-300",
  row: "hover:bg-slate-300/40",
  rowSelected: "bg-slate-300/60 shadow-[inset_4px_4px_8px_#b0b6c0,inset_-4px_-4px_8px_#ffffff]",
  check: "h-4 w-4 rounded accent-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
  name: "font-semibold text-slate-700",
  email: "text-slate-600",
  badgeActive: "inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700 shadow-[3px_3px_6px_#b0b6c0,-3px_-3px_6px_#ffffff]",
  badgeArchived: "inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-600 shadow-[inset_3px_3px_6px_#b0b6c0,inset_-3px_-3px_6px_#ffffff]",
  footer: "flex flex-wrap items-center gap-3 px-5 py-4 text-sm text-slate-600",
  message: "mr-auto min-h-[1.25rem] text-sm text-slate-700",
  pageText: "tabular-nums",
  pagerBtn: "rounded-xl bg-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 shadow-[3px_3px_6px_#b0b6c0,-3px_-3px_6px_#ffffff] transition active:shadow-[inset_3px_3px_6px_#b0b6c0,inset_-3px_-3px_6px_#ffffff] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-50",
  empty: "px-4 py-10 text-center",
  emptyTitle: "font-semibold text-slate-700",
  emptyText: "mt-1 text-sm text-slate-600",
  emptyBtn: "mt-5 rounded-2xl bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff] transition active:shadow-[inset_6px_6px_12px_#b0b6c0,inset_-6px_-6px_12px_#ffffff] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
  overlay: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-400/40",
  dialog: "w-full max-w-md rounded-2xl bg-slate-200 p-6 shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff] outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
  dialogTitle: "text-lg font-semibold text-slate-700",
  dialogText: "mt-2 text-sm text-slate-600",
  cancelBtn: "rounded-2xl bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff] transition active:shadow-[inset_6px_6px_12px_#b0b6c0,inset_-6px_-6px_12px_#ffffff] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
  confirmBtn: "rounded-2xl bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 shadow-[6px_6px_12px_#b0b6c0,-6px_-6px_12px_#ffffff] transition active:shadow-[inset_6px_6px_12px_#b0b6c0,inset_-6px_-6px_12px_#ffffff] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
};

function plural(count: number) {
  return `${count} ${count === 1 ? "member" : "members"}`;
}

export default function BulkActionsNeumorphism() {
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
