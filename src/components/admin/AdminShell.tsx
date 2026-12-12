"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "@convex/_generated/api";
import { useQuery } from "convex/react";
import { LayoutDashboard, LogOut, Menu, Plug, Plus, UserRound, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { Popin } from "./motion";
import { adminBtn, EmptyState, Skeleton } from "./ui";

const NAV = [
  { href: "/admin", label: "Pregled", icon: LayoutDashboard, exact: true },
  { href: "/admin/lidovi", label: "Lidovi", icon: Users, exact: false },
  { href: "/admin/lidovi/novi", label: "Novi lid", icon: Plus, exact: true },
  { href: "/admin/nalog", label: "Nalog", icon: UserRound, exact: true },
] as const;

function isActive(pathname: string, href: string, exact: boolean) {
  if (exact) return pathname === href;
  // "Lidovi" is active on the list and on a lead, not on "Novi lid".
  return pathname === href || (pathname.startsWith(`${href}/`) && !pathname.startsWith(`${href}/novi`));
}

/**
 * Admin chrome: sidebar (desktop) / top bar + drawer (phone). Gates the pages
 * on `admins.me` for UX; the Convex functions enforce access on their own.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const me = useQuery(api.admins.me);
  const { signOut } = useAuthActions();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close the phone drawer on navigation
    setMenuOpen(false);
  }, [pathname]);

  async function handleSignOut() {
    await signOut();
    router.replace("/admin/prijava");
    router.refresh();
  }

  const nav = (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon, exact }) => {
        const active = isActive(pathname, href, exact);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-3 rounded-aura-control px-3 text-aura-sm font-medium transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus",
              active ? "bg-aura-raised text-aura-ink" : "text-aura-ink-muted hover:bg-aura-surface-2 hover:text-aura-ink",
            )}
          >
            <Icon className={cn("size-4", active && "text-aura-accent")} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
      <span
        aria-disabled="true"
        title="Instagram, Facebook, TikTok i portali — uskoro"
        className="flex h-10 cursor-not-allowed items-center gap-3 rounded-aura-control px-3 text-aura-sm font-medium text-aura-ink-faint"
      >
        <Plug className="size-4" aria-hidden="true" />
        Integracije
        <span className="ml-auto rounded-full border border-aura-line px-2 text-aura-xs">uskoro</span>
      </span>
    </nav>
  );

  const account = me ? (
    <div className="flex items-center gap-2 border-t border-aura-line pt-4" data-reveal="off">
      <div className="min-w-0 flex-1">
        <p className="truncate text-aura-sm font-medium text-aura-ink">{me.name}</p>
        <p className="truncate text-aura-xs text-aura-ink-faint">{me.email}</p>
      </div>
      <button type="button" onClick={handleSignOut} className={adminBtn.icon} aria-label="Odjavi se" title="Odjavi se">
        <LogOut className="size-4" aria-hidden="true" />
      </button>
    </div>
  ) : null;

  let content: ReactNode;
  if (me === undefined) {
    content = (
      <div className="flex flex-col gap-3" aria-busy="true">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  } else if (me === null) {
    content = (
      <EmptyState title="Nemate pristup">
        <p>Ovaj nalog nije aktivan admin. Odjavite se i prijavite nalogom koji je dobio pristup.</p>
        <button type="button" onClick={handleSignOut} className={`${adminBtn.secondary} mt-4`}>
          Odjavi se
        </button>
      </EmptyState>
    );
  } else if (me.mustChangePassword) {
    content = <ChangePasswordForm forced />;
  } else {
    content = children;
  }

  return (
    <div className="flex min-h-dvh flex-1">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-r border-aura-line bg-aura-surface px-4 py-5 lg:flex">
        <Link href="/admin" className="px-3 font-aura-display text-aura-2xl font-semibold text-aura-ink">
          Aura <span className="text-aura-accent">CRM</span>
        </Link>
        <div className="flex-1">{nav}</div>
        {account}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Phone / tablet top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-aura-line bg-aura-surface px-4 lg:hidden">
          <Link href="/admin" className="font-aura-display text-aura-xl font-semibold text-aura-ink">
            Aura <span className="text-aura-accent">CRM</span>
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className={cn(adminBtn.icon, "size-11")}
            aria-expanded={menuOpen}
            aria-controls="admin-mobile-nav"
            aria-label={menuOpen ? "Zatvori meni" : "Otvori meni"}
          >
            {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </header>
        {menuOpen ? (
          <Popin id="admin-mobile-nav" className="border-b border-aura-line bg-aura-surface px-4 pb-4 pt-2 lg:hidden">
            {nav}
            <div className="mt-4">{account}</div>
          </Popin>
        ) : null}

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{content}</main>
      </div>
    </div>
  );
}
