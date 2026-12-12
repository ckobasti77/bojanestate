"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { ArrowLeft } from "lucide-react";
import { formatDateTime } from "@/lib/admin/labels";
import { adminBtn, adminCard, Chip, EmptyState, PageHeader, Skeleton, SourceBadge, StatusBadge, TemperatureBadge } from "../ui";
import { DataCard } from "./DataCard";
import { NotesCard } from "./NotesCard";
import { QuickActions } from "./QuickActions";
import { StatusControl } from "./StatusControl";
import { Timeline } from "./Timeline";

const ID_RE = /^[a-z0-9]{32}$/;

function NotFound() {
  return (
    <div className={adminCard}>
      <EmptyState title="Lid ne postoji">
        <Link href="/admin/lidovi" className={adminBtn.secondary}>
          Nazad na lidove
        </Link>
      </EmptyState>
    </div>
  );
}

export function LeadDetail() {
  const params = useParams<{ id: string }>();
  const raw = Array.isArray(params.id) ? params.id[0] : params.id;
  if (!raw || !ID_RE.test(raw)) return <NotFound />;
  return <LeadDetailInner id={raw as Id<"leads">} />;
}

function LeadDetailInner({ id }: { id: Id<"leads"> }) {
  const lead = useQuery(api.leads.get, { id });
  const notes = useQuery(api.notes.forLead, { leadId: id });
  const activities = useQuery(api.activities.forLead, { leadId: id });
  const admins = useQuery(api.admins.listActive);

  if (lead === undefined) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-14 w-full" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-96 lg:col-span-2" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }
  if (lead === null) return <NotFound />;

  const adminList = admins ?? [];

  return (
    <div>
      <Link
        href="/admin/lidovi"
        className="-ml-2 mb-2 inline-flex h-10 items-center gap-1.5 rounded-aura-control px-2 text-aura-sm text-aura-ink-muted transition-colors hover:text-aura-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Lidovi
      </Link>
      <PageHeader
        title={lead.name}
        liveDescription
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <StatusBadge status={lead.status} />
            <TemperatureBadge temperature={lead.temperature} />
            <SourceBadge source={lead.source} />
            {lead.sourceDetail ? <span className="text-aura-xs text-aura-ink-muted">{lead.sourceDetail}</span> : null}
            <span className="num text-aura-xs text-aura-ink-faint">Kreiran {formatDateTime(lead._creationTime)}</span>
            {lead.submissionCount > 1 ? <Chip>Poslato {lead.submissionCount} puta</Chip> : null}
          </span>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          <QuickActions lead={lead} />
          <StatusControl lead={lead} />
          <DataCard lead={lead} admins={adminList} />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <NotesCard leadId={id} notes={notes} />
          <Timeline activities={activities} admins={adminList} />
        </div>
      </div>
    </div>
  );
}
