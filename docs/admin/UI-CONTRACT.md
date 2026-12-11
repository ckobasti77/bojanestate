# Admin CRM: UI contract for implementers

This is the brief for anyone building `/admin` screens: the rules, the backend API, and the shared pieces. The backend lives in `convex/`; read it to learn exact types.

## Rules
- **Next.js 16 (App Router, React 19)**. This version has breaking changes. Read the matching guide in `node_modules/next/dist/docs/` before using an API you're unsure of.
  - In pages, `params` and `searchParams` are Promises. In client components, use `useParams()` / `useSearchParams()` from `next/navigation`.
  - `useSearchParams` needs a `<Suspense>` boundary around the component that calls it.
- **TypeScript strict**. No `any`. Named exports, 2-space indent, mobile-first Tailwind v4.
- **Every screen is a client component** (`"use client"`). It uses `useQuery` / `useMutation` / `usePaginatedQuery` from `convex/react`, and they are live: a new website lead appears without a refresh.
- **Import the API** with `import { api } from "@convex/_generated/api"`. Import types with `import type { Doc, Id } from "@convex/_generated/dataModel"`.
- **Language**: UI text is Serbian, Latin script. Labels and formatters are in `src/lib/admin/labels.ts`; don't redefine them. Server errors go through `errorMessage(e)`.
- **Design**: `docs/design/DESIGN.md` tokens, app scope. This is a calm, dense, readable work tool, not a marketing page.
  - Use the primitives in `src/components/admin/ui.tsx`: `adminBtn.*`, `adminInput`, `adminSelect`, `adminTextarea`, `adminCard`, `adminLabel`, `PageHeader`, `Field`, `Chip`, `StatusBadge`, `TemperatureBadge`, `SourceBadge`, `EmptyState`, `Skeleton`.
  - Classes: `bg-aura-surface`, `bg-aura-surface-2`, `bg-aura-raised`, `border-aura-line`, `text-aura-ink`, `text-aura-ink-muted`, `text-aura-ink-faint`, `text-aura-accent` (copper: the primary action, the selection, sparingly), `text-aura-danger`. Text sizes are `text-aura-xs|sm|md|lg|xl|2xl|3xl`. Radii are `rounded-aura-control` (10px) and `rounded-aura-panel` (16px).
  - Manrope everywhere. Cormorant (`font-aura-display`) only for the page title, which `PageHeader` already does.
  - Figures use the `num` class (tabular). Sentence case, no tracked capitals, no eyebrows.
  - Status is never shown by colour alone; the badges carry words.
  - Focus is visible (`focus-visible:outline-aura-focus`). Hit targets are 40px, 44px on touch.
- **Desktop-first, but usable on a 375px phone**. Tables collapse to stacked rows or scroll inside their own container, never the page.
- **Icons** come from `lucide-react`.
- **Don't edit files outside your ownership list.** If you need a change in a shared file (ui.tsx, labels.ts, convex/*), say so in your final report instead.
- **Don't start a dev server or use a browser.** The integrator verifies in the browser. Check your work with:
  - `npx tsc --noEmit`
  - `npx eslint <your files>`
- **Don't commit.**

## Layout
- `src/app/admin/layout.tsx` provides the Convex auth provider and noindex.
- `src/app/admin/(app)/layout.tsx` wraps pages in `AdminShell` (sidebar, mobile top bar, auth gate). Your page renders only its content, starting with `<PageHeader …/>`.

## Backend API (all admin-only; an unauthenticated call throws ConvexError `{code:"UNAUTHORIZED"}`)

### Leads (`convex/leads.ts`)
- **`api.leads.list`** returns `PaginationResult<Doc<"leads">>`. Use it with `usePaginatedQuery(api.leads.list, filters, { initialNumItems: 25 })`.
  - Args: `{ status?, source?, temperature?, unitId?, from?, to?, search?, sort?: "updated"|"created"|"followUp", order?: "asc"|"desc", paginationOpts }`.
  - `from` and `to` are ms timestamps on the created date: `from` is inclusive, `to` is exclusive.
  - With `search`, there is one relevance-ordered page (≤100) and `isDone: true`.
  - `sort: "followUp"` lists only leads that have a follow-up date (default order is asc).
- **`api.leads.board`** `{ source?, temperature?, unitId?, search?, perColumn? }` returns `{ columns: Record<LeadStatus, Doc<"leads">[]>, counts: Record<LeadStatus, number> }`. This is the Kanban data.
- **`api.leads.exportRows`**: same args as `list` without `paginationOpts`. Returns `(Doc<"leads"> & { assignedName: string|null })[]`, at most 5000 rows.
- **`api.leads.get`** `{ id }` returns `Doc<"leads"> | null`.
- **`api.leads.create`** takes `{ name, email?, phone?, message?, sourceDetail?, locale?, consentMarketing?, status?, temperature?, unitIds?, budgetMinEur?, budgetMaxEur?, tags?, assignedTo?, nextFollowUpAt? }` and returns `{ leadId, merged }`.
  - It needs an email or a phone.
  - When the email or phone is already on a lead, the submission is merged into that lead (`merged: true`) instead of creating a new one.
- **`api.leads.update`** `{ id, name?, email?|null, phone?|null, message?|null, sourceDetail?|null, temperature?|null, assignedTo?|null, budgetMinEur?|null, budgetMaxEur?|null, unitIds?, tags?, consentMarketing? }`. `null` clears a field. Every change is written to the timeline.
- **`api.leads.setStatus`** `{ id, status, lostReason? }`. `lostReason` is required when `status === "izgubljen"`.
- **`api.leads.setFollowUp`** `{ id, at: number | null }`
- **`api.leads.logInteraction`** `{ id, kind: "call"|"email"|"meeting", summary }`. The first logged contact also moves a `novo` lead to `kontaktiran`.

### Notes (`convex/notes.ts`)
- **`api.notes.forLead`** `{ leadId }` returns `(Doc<"notes"> & { authorName: string, mine: boolean })[]`, pinned first.
- **`api.notes.add`** `{ leadId, body, pinned? }`
- **`api.notes.edit`** `{ id, body }` and **`api.notes.remove`** `{ id }`: author only (`mine`).
- **`api.notes.setPinned`** `{ id, pinned }`

### Timeline and dashboard
- **`api.activities.forLead`** `{ leadId, limit? }` returns `{ _id, _creationTime, data, actorName: string|null }[]`, newest first. `data` is a union on `data.type`; see `vActivityData` in `convex/schema.ts`:
  - `created`
  - `status_changed`
  - `field_changed`
  - `note_added`
  - `interaction_logged`
  - `follow_up_set`
  - `duplicate_merged`

  `actorName: null` means "Sajt / sistem".
- **`api.dashboard.summary`** `{ now, weekStart? }`. Pass `now` rounded to the minute, so the query is cacheable. Returns:
  - `{ total, truncated, newThisWeek, newPrevWeek }`
  - `byStatus: Record<LeadStatus, number>`
  - `bySource: Record<LeadSource, number>`
  - `overdueCount`
  - `overdue`, `upcoming`, `latest`: `LeadSummary[]`
  - `topUnits: { unitId, count }[]`

  Here `LeadSummary = { _id, _creationTime, name, status, source, temperature|null, unitIds, nextFollowUpAt|null, assignedTo|null }`.

### Admins (`convex/admins.ts`)
- **`api.admins.listActive`** returns `{ userId, name, email }[]`. Use it for "Dodeljen" pickers and to map `assignedTo` to a name.
- **`api.admins.me`** returns `{ userId, name, email, mustChangePassword } | null`.

## Shared helpers
- **`src/lib/admin/labels.ts`** has:
  - labels: `STATUS_LABEL`, `SOURCE_LABEL`, `TEMPERATURE_LABEL`, `INTERACTION_LABEL`, `FIELD_LABEL`, `LOCALE_LABEL`;
  - lists: `LEAD_STATUSES` (funnel order), `LEAD_SOURCES`, `LEAD_TEMPERATURES`, `CLOSED_STATUSES`;
  - formatters: `formatDate`, `formatDateTime`, `formatRelative`, `formatEur`, `formatBudget`;
  - contact links: `telHref`, `mailHref`, `whatsAppHref`;
  - `errorMessage(e)`.
- **`src/components/admin/UnitPicker.tsx`**: `<UnitPicker value onChange />` and `unitSummary(id)`.
- **Unit data** is in `src/lib/aura/units.ts` (`unitsById`, `building.units`).
- **`src/lib/admin/csv.ts`** (built in parallel) exports:
  - `leadsToCsv(rows: LeadExportRow[]): string`
  - `downloadCsv(filename: string, csv: string): void`
  - `type LeadExportRow = FunctionReturnType<typeof api.leads.exportRows>[number]`

## Routes
| Route | Screen |
| --- | --- |
| `/admin` | Pregled (dashboard) |
| `/admin/lidovi` | Lidovi: table + Kanban, filters in the URL |
| `/admin/lidovi/[id]` | Lead detail |
| `/admin/lidovi/novi` | Novi lid |
| `/admin/nalog` | Account (done) |
