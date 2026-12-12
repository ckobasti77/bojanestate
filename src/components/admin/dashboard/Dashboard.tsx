"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { cn } from "@/lib/utils";
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  SOURCE_LABEL,
  STATUS_LABEL,
  formatRelative,
  type LeadStatus,
} from "@/lib/admin/labels";
import { EmptyState, PageHeader, Skeleton, SourceBadge, StatusBadge, adminCard } from "@/components/admin/ui";
import { Panel as MotionPanel, useLiveFade } from "@/components/admin/motion";
import { unitSummary } from "@/components/admin/UnitPicker";
import { UnitSummary } from "@/components/sites/auravozdovac/viewer/UnitSummary";
import { unitsById } from "@/lib/aura/units";

type Summary = FunctionReturnType<typeof api.dashboard.summary>;
type LeadSummary = Summary["overdue"][number];

const MINUTE = 60_000;
const rowLink =
  "flex min-h-11 items-center gap-3 rounded-aura-control px-2 py-1.5 transition-colors duration-150 hover:bg-aura-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus sm:min-h-10";

function minuteNow() {
  return Math.floor(Date.now() / MINUTE) * MINUTE;
}

function mondayStart(now: number) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

const lostStatus: LeadStatus = "izgubljen";
const funnelStatuses = LEAD_STATUSES.filter((s) => s !== lostStatus);

export function Dashboard() {
  const [now, setNow] = useState(minuteNow);
  useEffect(() => {
    const t = setInterval(() => setNow(minuteNow()), MINUTE);
    return () => clearInterval(t);
  }, []);
  const weekStart = mondayStart(now);
  const data = useQuery(api.dashboard.summary, { now, weekStart });

  return (
    <>
      <PageHeader title="Pregled" description="Stanje lidova na jednom mestu." />
      {data === undefined ? <DashboardSkeleton /> : data.total === 0 ? <Empty /> : <Content data={data} now={now} />}
    </>
  );
}

function Empty() {
  return (
    <MotionPanel className={adminCard}>
      <EmptyState title="Još nema lidova">
        Upiti sa sajta (kontakt forma i upit za stan) stižu ovde automatski. Lid možete dodati i ručno.
        <div className="mt-4">
          <Link
            href="/admin/lidovi/novi"
            className="font-semibold text-aura-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus"
          >
            Novi lid
          </Link>
        </div>
      </EmptyState>
    </MotionPanel>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12" aria-busy="true" aria-label="Učitavanje">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-24 lg:col-span-3" />
      ))}
      <Skeleton className="h-80 lg:col-span-8" />
      <Skeleton className="h-80 lg:col-span-4" />
      <Skeleton className="h-64 lg:col-span-6" />
      <Skeleton className="h-64 lg:col-span-6" />
    </div>
  );
}

function Panel({ title, className, children, aside }: { title: string; className?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <MotionPanel className={cn(adminCard, "min-w-0 p-4", className)}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-aura-md font-semibold text-aura-ink">{title}</h2>
        {aside}
      </div>
      {children}
    </MotionPanel>
  );
}

function Stat({ label, value, note, href, tone }: { label: string; value: number; note?: string; href?: string; tone?: "alert" }) {
  const body = (
    <>
      <p className="text-aura-xs font-medium text-aura-ink-muted">{label}</p>
      <p data-reveal="off" className={cn("num mt-1 text-aura-3xl font-semibold leading-none text-aura-ink", tone === "alert" && "text-aura-danger")}>{value}</p>
      <p data-reveal="off" className="mt-2 min-h-4 text-aura-xs text-aura-ink-faint">{note ?? " "}</p>
    </>
  );
  const cls = cn(adminCard, "block p-4");
  return href ? (
    <Link
      href={href}
      className={cn(cls, "transition-colors duration-150 hover:border-aura-line-strong hover:bg-aura-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus")}
    >
      {body}
    </Link>
  ) : (
    <MotionPanel as="div" className={cls}>
      {body}
    </MotionPanel>
  );
}

function deltaText(diff: number) {
  if (diff === 0) return "isto kao prošle nedelje";
  return `${diff > 0 ? "+" : "−"}${Math.abs(diff)} u odnosu na prošlu`;
}

function Content({ data, now }: { data: Summary; now: number }) {
  const active = LEAD_STATUSES.filter((s) => s !== "novo" && s !== "prodato" && s !== "izgubljen").reduce(
    (sum, s) => sum + data.byStatus[s],
    0,
  );
  const maxStatus = Math.max(1, ...LEAD_STATUSES.map((s) => data.byStatus[s]));
  const sourceTotal = Math.max(1, LEAD_SOURCES.reduce((sum, s) => sum + data.bySource[s], 0));

  const rootRef = useRef<HTMLDivElement>(null);
  const signature = [data.overdue, data.upcoming, data.latest].map((l) => l.map((x) => x._id).join(",")).join("|") + data.topUnits.map((u) => u.unitId).join(",");
  useLiveFade(rootRef, signature);

  return (
    <div ref={rootRef} className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-12 lg:grid-cols-4">
        <Stat label="Novi lidovi ove nedelje" value={data.newThisWeek} note={deltaText(data.newThisWeek - data.newPrevWeek)} />
        <Stat label="Ukupno lidova" value={data.total} note={data.truncated ? "Prikazano prvih 5000" : undefined} />
        <Stat
          label="Zakasneli follow-up"
          value={data.overdueCount}
          note={data.overdueCount > 0 ? "Pogledaj po datumu" : "Sve je na vreme"}
          href="/admin/lidovi?sort=followUp"
          tone={data.overdueCount > 0 ? "alert" : undefined}
        />
        <Stat label="Aktivni u prodaji" value={active} note="Od kontakta do rezervacije" />
      </div>

      <Panel title="Levak po statusu" className="lg:col-span-8">
        <ul data-reveal="off" className="flex flex-col gap-0.5">
          {funnelStatuses.map((s) => (
            <FunnelRow key={s} status={s} count={data.byStatus[s]} max={maxStatus} />
          ))}
        </ul>
        <div className="my-2 border-t border-dashed border-aura-line-strong" role="separator" />
        <ul data-reveal="off">
          <FunnelRow status={lostStatus} count={data.byStatus[lostStatus]} max={maxStatus} muted />
        </ul>
      </Panel>

      <Panel title="Po izvoru" className="lg:col-span-4">
        <ul data-reveal="off" className="flex flex-col gap-0.5">
          {LEAD_SOURCES.map((s) => {
            const n = data.bySource[s];
            return (
              <li key={s} data-live-row="">
                <Link href={`/admin/lidovi?source=${s}`} className={cn(rowLink, "justify-between")}>
                  <span className="min-w-0 truncate text-aura-sm text-aura-ink">{SOURCE_LABEL[s]}</span>
                  <span data-reveal="off" className="num shrink-0 text-aura-sm text-aura-ink">
                    <span className="font-semibold">{n}</span>
                    <span className="ml-2 text-aura-xs text-aura-ink-muted">{Math.round((n / sourceTotal) * 100)}%</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title="Zakasneli follow-up" className="lg:col-span-7">
        {data.overdue.length === 0 ? (
          <p className="py-4 text-aura-sm text-aura-ink-muted">Nema zakasnelih follow-up-a.</p>
        ) : (
          <ul data-reveal="off" className="flex flex-col gap-0.5">
            {data.overdue.map((l) => (
              <LeadRow key={l._id} lead={l} when={l.nextFollowUpAt === null ? "" : formatRelative(l.nextFollowUpAt, now)} danger />
            ))}
          </ul>
        )}
        <h3 className="mb-1 mt-5 text-aura-sm font-semibold text-aura-ink">Uskoro</h3>
        <p className="mb-2 text-aura-xs text-aura-ink-faint">Narednih 7 dana</p>
        {data.upcoming.length === 0 ? (
          <p className="text-aura-sm text-aura-ink-muted">Ništa zakazano.</p>
        ) : (
          <ul data-reveal="off" className="flex flex-col gap-0.5">
            {data.upcoming.map((l) => (
              <LeadRow key={l._id} lead={l} when={l.nextFollowUpAt === null ? "" : formatRelative(l.nextFollowUpAt, now)} />
            ))}
          </ul>
        )}
      </Panel>

      <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
        <Panel title="Najnoviji lidovi">
          <ul data-reveal="off" className="flex flex-col gap-0.5">
            {data.latest.map((l) => (
              <li key={l._id} data-live-row="">
                <Link href={`/admin/lidovi/${l._id}`} className={cn(rowLink, "flex-wrap justify-between gap-y-1")}>
                  <span className="min-w-0 flex-1 basis-40">
                    <span className="block truncate text-aura-sm font-medium text-aura-ink">{l.name}</span>
                    <span className="flex items-center gap-2">
                      <SourceBadge source={l.source} />
                      <span className="text-aura-xs text-aura-ink-faint">{formatRelative(l._creationTime, now)}</span>
                    </span>
                  </span>
                  <StatusBadge status={l.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Najtraženiji stanovi">
          {data.topUnits.length === 0 ? (
            <p className="py-2 text-aura-sm text-aura-ink-muted">Još nijedan lid nije vezan za stan.</p>
          ) : (
            <ul data-reveal="off" className="flex flex-col gap-0.5">
              {data.topUnits.map((u) => {
                const unit = unitsById.get(u.unitId);
                return (
                  <li key={u.unitId} data-live-row="">
                    <Link href={`/admin/lidovi?unitId=${encodeURIComponent(u.unitId)}`} className={cn(rowLink, "justify-between")}>
                      {unit ? (
                        <UnitSummary unit={unit} locale="sr" variant="admin" className="min-w-0 flex-1" />
                      ) : (
                        <span className="min-w-0 truncate text-aura-sm text-aura-ink">{unitSummary(u.unitId)}</span>
                      )}
                      <span className="num shrink-0 text-aura-sm font-semibold text-aura-ink">{u.count}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      {data.truncated ? (
        <p className="text-aura-xs text-aura-ink-faint lg:col-span-12">
          Brojke se računaju na najnovijih 5000 lidova; stariji nisu uključeni.
        </p>
      ) : null}
    </div>
  );
}

function FunnelRow({ status, count, max, muted }: { status: LeadStatus; count: number; max: number; muted?: boolean }) {
  return (
    <li data-live-row="">
      <Link href={`/admin/lidovi?status=${status}`} className={cn(rowLink, "gap-3")}>
        <span className="w-32 shrink-0 truncate text-aura-sm text-aura-ink sm:w-40">{STATUS_LABEL[status]}</span>
        <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-aura-surface-2" aria-hidden="true">
          <span
            className={cn("block h-full rounded-full transition-[width] duration-300", muted ? "bg-aura-ink-faint" : "bg-aura-accent")}
            style={{ width: `${(count / max) * 100}%` }}
          />
        </span>
        <span className="num w-10 shrink-0 text-right text-aura-sm font-semibold text-aura-ink">{count}</span>
      </Link>
    </li>
  );
}

function LeadRow({ lead, when, danger }: { lead: LeadSummary; when: string; danger?: boolean }) {
  return (
    <li data-live-row="">
      <Link href={`/admin/lidovi/${lead._id}`} className={cn(rowLink, "flex-wrap justify-between gap-y-1")}>
        <span className="min-w-0 flex-1 basis-40 truncate text-aura-sm font-medium text-aura-ink">{lead.name}</span>
        <span className="flex shrink-0 items-center gap-3">
          <span className={cn("text-aura-xs", danger ? "font-medium text-aura-danger" : "text-aura-ink-muted")}>{when}</span>
          <StatusBadge status={lead.status} />
        </span>
      </Link>
    </li>
  );
}
