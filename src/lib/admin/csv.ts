/**
 * CSV export for the admin CRM leads list. Builds an RFC 4180 document (CRLF
 * line endings, quoted fields, UTF-8 BOM so Excel reads č ć š ž đ) with Serbian
 * headers, labels from `@/lib/admin/labels` and dates in Europe/Belgrade time.
 * Text cells starting with = + - @ tab or CR get a leading single quote to block
 * spreadsheet formula injection. `downloadCsv` runs in the browser only.
 */
import type { FunctionReturnType } from "convex/server";
import type { api } from "@convex/_generated/api";
import { LOCALE_LABEL, SOURCE_LABEL, STATUS_LABEL, TEMPERATURE_LABEL } from "@/lib/admin/labels";

export type LeadExportRow = FunctionReturnType<typeof api.leads.exportRows>[number];

type Cell = string;

const BOM = "\uFEFF";
const EOL = "\r\n";
const SEPARATOR = ",";
const TZ = "Europe/Belgrade";

const stampFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** "YYYY-MM-DD HH:mm" in Europe/Belgrade; empty when missing. */
function formatStamp(ms: number | undefined): Cell {
  if (ms === undefined) return "";
  const parts: Record<string, string> = {};
  for (const part of stampFmt.formatToParts(ms)) parts[part.type] = part.value;
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
}

const FORMULA_START = /^[=+\-@\t\r]/;

/** Text from user data: neutralises spreadsheet formulas. */
function text(value: string | null | undefined): Cell {
  if (!value) return "";
  return FORMULA_START.test(value) ? `'${value}` : value;
}

/**
 * Phone numbers: a leading "+" is legitimate here, so instead of a visible
 * apostrophe the cell is written as a text formula (="+381..."), which Excel
 * and Sheets show as the plain number. Only digits, spaces and + - ( ) / . pass;
 * anything else falls back to the generic escaping.
 */
function phone(value: string | null | undefined): Cell {
  if (!value) return "";
  return /^\+?[\d\s\-().\/]+$/.test(value) ? `="${value}"` : text(value);
}

/** Generated (non-user) values: passed through untouched. */
const num = (n: number | undefined): Cell => (n === undefined ? "" : String(n));
const yesNo = (b: boolean): Cell => (b ? "Da" : "Ne");
const joinList = (items: readonly string[]): Cell => text(items.join("; "));

/** RFC 4180 field quoting. */
function quoteField(value: Cell): Cell {
  const needsQuotes = /[,"\r\n]/.test(value) || value.startsWith(" ") || value.endsWith(" ");
  return needsQuotes ? `"${value.replace(/"/g, '""')}"` : value;
}

const COLUMNS: ReadonlyArray<{ header: string; cell: (row: LeadExportRow) => Cell }> = [
  { header: "ID", cell: (r) => text(r._id) },
  { header: "Kreiran", cell: (r) => formatStamp(r._creationTime) },
  { header: "Ažurirano", cell: (r) => formatStamp(r.updatedAt) },
  { header: "Ime", cell: (r) => text(r.name) },
  { header: "Email", cell: (r) => text(r.email) },
  { header: "Telefon", cell: (r) => phone(r.phone) },
  { header: "Status", cell: (r) => text(STATUS_LABEL[r.status]) },
  { header: "Razlog gubitka", cell: (r) => text(r.lostReason) },
  { header: "Temperatura", cell: (r) => text(r.temperature ? TEMPERATURE_LABEL[r.temperature] : undefined) },
  { header: "Izvor", cell: (r) => text(SOURCE_LABEL[r.source]) },
  { header: "Detalj izvora", cell: (r) => text(r.sourceDetail) },
  { header: "Stanovi", cell: (r) => joinList(r.unitIds) },
  { header: "Budžet od (EUR)", cell: (r) => num(r.budgetMinEur) },
  { header: "Budžet do (EUR)", cell: (r) => num(r.budgetMaxEur) },
  { header: "Tagovi", cell: (r) => joinList(r.tags) },
  { header: "Dodeljen", cell: (r) => text(r.assignedName) },
  { header: "Sledeći follow-up", cell: (r) => formatStamp(r.nextFollowUpAt) },
  { header: "Jezik", cell: (r) => text(LOCALE_LABEL[r.locale]) },
  { header: "Saglasnost kontakt", cell: (r) => yesNo(r.consentContact) },
  { header: "Saglasnost marketing", cell: (r) => yesNo(r.consentMarketing) },
  { header: "Broj prijava", cell: (r) => num(r.submissionCount) },
  { header: "Strana", cell: (r) => text(r.page) },
  { header: "Poruka", cell: (r) => text(r.message) },
];

function csvLine(cells: readonly Cell[]): string {
  return cells.map(quoteField).join(SEPARATOR) + EOL;
}

/** Full CSV document (BOM, header row, one line per lead). */
export function leadsToCsv(rows: LeadExportRow[]): string {
  const lines = [csvLine(COLUMNS.map((c) => c.header))];
  for (const row of rows) lines.push(csvLine(COLUMNS.map((c) => c.cell(row))));
  return BOM + lines.join("");
}

/** Saves a CSV string as a file via a temporary object URL. Browser only. */
export function downloadCsv(filename: string, csv: string): void {
  if (typeof document === "undefined") return;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
