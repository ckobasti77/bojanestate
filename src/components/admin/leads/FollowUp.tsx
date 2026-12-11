import { CLOSED_STATUSES, formatRelative, type Lead } from "@/lib/admin/labels";
import { cn } from "@/lib/utils";

/** Follow-up time; overdue (and lead not closed) is shown with the word "kasni". */
export function FollowUp({ lead, now, className }: { lead: Pick<Lead, "nextFollowUpAt" | "status">; now: number; className?: string }) {
  const at = lead.nextFollowUpAt;
  if (at === undefined) return <span className={cn("text-aura-ink-faint", className)}>—</span>;
  const overdue = at < now && !CLOSED_STATUSES.includes(lead.status);
  return (
    <span className={cn("num", overdue ? "font-semibold text-aura-danger" : "text-aura-ink-muted", className)}>
      {overdue ? "kasni · " : ""}
      {formatRelative(at, now)}
    </span>
  );
}

export function unitList(ids: string[], max = 2): { shown: string[]; more: number } {
  return { shown: ids.slice(0, max), more: Math.max(0, ids.length - max) };
}
