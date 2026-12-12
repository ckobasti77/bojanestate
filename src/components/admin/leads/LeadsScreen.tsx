"use client";

import { api } from "@convex/_generated/api";
import { useConvex } from "convex/react";
import { Download } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { adminBtn, PageHeader } from "@/components/admin/ui";
import { errorMessage } from "@/lib/admin/labels";
import { downloadCsv, leadsToCsv } from "@/lib/admin/csv";
import { cn } from "@/lib/utils";
import { LeadFilterBar } from "./LeadFilterBar";
import { LeadsBoard } from "./LeadsBoard";
import { LeadsTable } from "./LeadsTable";
import { toQueryArgs, useLeadFilters, type View } from "./useLeadFilters";

const VIEWS: { id: View; label: string }[] = [
  { id: "tabela", label: "Tabela" },
  { id: "kanban", label: "Kanban" },
];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function LeadsScreen() {
  const { filters, update, reset } = useLeadFilters();
  const convex = useConvex();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  async function exportCsv() {
    setExporting(true);
    setExportError(null);
    try {
      const rows = await convex.query(api.leads.exportRows, toQueryArgs(filters));
      const d = new Date();
      downloadCsv(`aura-lidovi-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.csv`, leadsToCsv(rows));
    } catch (e) {
      setExportError(errorMessage(e));
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Lidovi"
        actions={
          <>
            <div role="group" aria-label="Prikaz" className="inline-flex h-10 rounded-aura-control border border-aura-line-strong p-0.5">
              {VIEWS.map((v) => {
                const on = filters.view === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => update({ view: v.id === "tabela" ? undefined : v.id })}
                    className={cn(
                      "rounded-[8px] px-3 text-aura-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus",
                      on ? "bg-aura-accent text-aura-on-accent" : "text-aura-ink-muted hover:bg-aura-surface-2 hover:text-aura-ink",
                    )}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
            <button type="button" className={adminBtn.secondary} onClick={exportCsv} disabled={exporting}>
              <Download aria-hidden="true" className="size-4" />
              {exporting ? "Izvozim…" : "Izvezi CSV"}
            </button>
            <Link href="/admin/lidovi/novi" className={adminBtn.primary}>
              Novi lid
            </Link>
          </>
        }
      />
      {exportError ? (
        <p role="alert" aria-live="assertive" className="mb-3 rounded-aura-control border border-aura-danger/60 bg-aura-danger/10 px-3 py-2 text-aura-sm">
          {exportError}
        </p>
      ) : null}
      <LeadFilterBar filters={filters} update={update} reset={reset} />
      {filters.view === "kanban" ? <LeadsBoard filters={filters} /> : <LeadsTable filters={filters} update={update} />}
    </>
  );
}
