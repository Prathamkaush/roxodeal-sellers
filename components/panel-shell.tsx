"use client";
import { appHref } from "@/lib/app-links";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  LogOut,
  ChevronRight,
  Menu,
  X,
  Globe,
  LifeBuoy,
} from "lucide-react";
import { useState } from "react";
import { SellerHeaderTools } from "./seller-header-tools";
import { TableShimmer } from "./list-tools";
import { RoxodealLoader } from "./roxodeal-loader";
import { useSellerCounters } from "./seller-counters";
import { Brand } from "./brand";
import { useMarketplace } from "@/lib/store";
import type { Role } from "@/lib/data";
import { sellerNavigation } from "@/components/navigation";
const navigation: ReadonlyArray<
  readonly [string, string, typeof LayoutDashboard]
> = sellerNavigation;
export function PanelShell({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state,
    setRole,
    ready,
    role: authenticatedRole,
    error,
    busy,
  } = useMarketplace();
  const [open, setOpen] = useState(false);
  const counters = useSellerCounters(pathname);
  const selected = [...navigation]
    .sort((a, b) => b[0].length - a[0].length)
    .find(([p]) => pathname.startsWith("/" + role + "/" + p));
  if (!ready)
    return /\/seller\/(products|leads|enquiries|claims|payments)(\/|$)/.test(
      pathname,
    ) ? (
      <div className="rx-workspace-loading">
        <RoxodealLoader compact label="Loading your supplier records..." />
        <div className="ms-card">
          <TableShimmer />
        </div>
      </div>
    ) : (
      <RoxodealLoader label="Opening your supplier workspace..." />
    );
  if (authenticatedRole !== role)
    return (
      <main className="rx-signin-gate">
        <section className="rx-gate-card">
          <Brand />
          <span className="rx-gate-eyebrow">YOUR SUPPLIER WORKSPACE</span>
          <h1>Ready for your next business connection?</h1>
          <p>
            Sign in to manage your catalogue, discover buyer leads, and keep
            conversations moving.
          </p>
          <div className="rx-gate-features">
            <span>Manage products</span>
            <span>Unlock buyer leads</span>
            <span>Respond to enquiries</span>
          </div>
          <Link
            className="ms-button ms-primary"
            href={"/login?next=" + encodeURIComponent(pathname)}
          >
            Sign in to your account
          </Link>
          <Link href="/login?register=1">
            New to Roxodeal? Create a supplier account
          </Link>
          <Link href={appHref("buyer", "/")}>Explore the marketplace</Link>
        </section>
      </main>
    );
  if (error)
    return (
      <div className="ms-card" role="alert">
        <h1>Unable to load your workspace</h1>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Try again</button>
      </div>
    );
  return (
    <div className="ms-panel">
      <aside className={"ms-sidebar " + (open ? "open" : "")}>
        <Brand />
        <button
          className="ms-close-sidebar"
          onClick={() => setOpen(false)}
          aria-label="Close navigation"
        >
          <X />
        </button>
        <div className="ms-workspace-label">
          {role === "admin"
            ? "MARKETPLACE ADMIN"
            : role === "seller"
              ? "SUPPLIER WORKSPACE"
              : "BUYER WORKSPACE"}
        </div>
        <nav>
          {navigation.map(([path, label, Icon]) => (
            <Link
              key={path}
              href={"/" + role + "/" + path}
              className={selected?.[0] === path ? "active" : ""}
              onClick={() => setOpen(false)}
            >
              <Icon size={18} />
              {label}
              {(counters[path] || 0) > 0 && (
                <span
                  className="ms-nav-count"
                  aria-label={`${counters[path]} new ${label}`}
                >
                  {counters[path]}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="ms-sidebar-bottom">
          <div className="ms-support">
            <LifeBuoy size={20} />
            <strong>Here to help your business</strong>
            <Link href={appHref("buyer", "/contact")}>
              Contact support <ChevronRight size={13} />
            </Link>
          </div>
          <Link href={appHref("buyer", "/")}>
            <Globe size={16} /> Back to marketplace
          </Link>
          <button
            onClick={() => {
              setRole(null);
              router.push("/login");
            }}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      {open && (
        <button
          className="ms-sidebar-overlay"
          onClick={() => setOpen(false)}
          aria-label="Close navigation"
        />
      )}
      <div className="ms-panel-body">
        <header className="ms-panel-header">
          <button
            className="ms-menu-button"
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </button>
          <div className="rx-header-title">Supplier workspace</div>
          <div className="ms-header-actions">
            <SellerHeaderTools />
            <div className="ms-header-divider" />
            <div className="ms-avatar small">
              {(state.sellers[0]?.name || "Supplier")
                .split(" ")
                .map((p) => p[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div className="ms-user-name">
              <strong>
                {role === "admin"
                  ? "Super Admin"
                  : role === "seller"
                    ? state.sellers[0]?.name
                    : state.profile.name}
              </strong>
              <small>
                {role === "admin"
                  ? "Marketplace administrator"
                  : role === "seller"
                    ? state.sellers[0]?.company
                    : state.profile.company}
              </small>
            </div>
          </div>
        </header>
        <main className="ms-panel-content" aria-busy={busy}>
          {children}
        </main>
        <footer className="ms-panel-footer">
          © 2026 Roxodeal <span>Built for serious trade.</span>
        </footer>
      </div>
    </div>
  );
}
