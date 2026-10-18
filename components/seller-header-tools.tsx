"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, Bell, Trash2, X } from "lucide-react";
import { useMarketplace } from "@/lib/store";
import { action } from "@/lib/api";
import { Button } from "./ui/button";
import { PageHeading } from "./page-heading";

export function SellerNotifications({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { state, refresh } = useMarketplace();
  const [deleting, setDeleting] = useState("");
  const [error, setError] = useState("");
  const notifications = state.notifications || [];
  return (
    <section
      className={compact ? "rx-notification-list" : "ms-card"}
      aria-label="Seller notifications"
    >
      <h2>Notifications</h2>
      {error && (
        <p role="alert" className="ms-error">
          {error}
        </p>
      )}
      {(compact ? notifications.slice(0, 8) : notifications).map((item) => (
        <article key={item.id} className="rx-notification-row">
          <div>
            <p>{item.message}</p>
            <small>
              {new Date(item.createdAt).toLocaleDateString("en-IN")}
            </small>
          </div>
          <button
            className="rx-icon-button"
            disabled={!!deleting}
            aria-label={`Delete notification: ${item.message}`}
            onClick={async () => {
              setDeleting(item.id);
              setError("");
              try {
                await action("NOTIFICATION_DELETE", item.id, {});
                await refresh();
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setDeleting("");
              }
            }}
          >
            <Trash2 size={17} />
          </button>
        </article>
      ))}
      {!notifications.length && (
        <p className="rx-muted" role="status">
          No notifications. You're all caught up.
        </p>
      )}
      {compact && notifications.length > 8 && (
        <Link href="/seller/notifications">View all notifications</Link>
      )}
    </section>
  );
}
export function SellerHeaderTools() {
  const { state } = useMarketplace();
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState(false),
    [notifications, setNotifications] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setSearch(false);
    setNotifications(false);
  }, [pathname]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setNotifications(false);
        setSearch(false);
      }
    };
    const outside = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node))
        setNotifications(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, []);
  const unread = (state.notifications || []).filter(
    (item) => !item.read,
  ).length;
  return (
    <div className="rx-seller-header-tools" ref={wrapper}>
      <button
        className="rx-icon-button"
        aria-label="Search seller workspace"
        aria-expanded={search}
        onClick={() => {
          setSearch(!search);
          setNotifications(false);
        }}
      >
        <Search size={20} />
      </button>
      <button
        className="rx-icon-button ms-notification-button"
        aria-label="View notifications"
        aria-expanded={notifications}
        onClick={() => {
          setNotifications(!notifications);
          setSearch(false);
        }}
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="rx-notification-count">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {search && (
        <form
          className="rx-workspace-search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            router.push(
              "/seller/search?q=" +
                encodeURIComponent(
                  String(new FormData(event.currentTarget).get("q") || ""),
                ),
            );
            setSearch(false);
          }}
        >
          <label className="rx-sr-only" htmlFor="seller-workspace-search">
            Search your workspace
          </label>
          <input
            id="seller-workspace-search"
            name="q"
            type="search"
            placeholder="Products, leads, enquiries..."
            autoFocus
            required
          />
          <Button size="sm">Search</Button>
          <button
            type="button"
            className="rx-icon-button"
            aria-label="Close search"
            onClick={() => setSearch(false)}
          >
            <X size={18} />
          </button>
        </form>
      )}
      {notifications && (
        <div className="ms-notification-popover rx-seller-notification-popover">
          <button
            className="rx-icon-button rx-popover-close"
            aria-label="Close notifications"
            onClick={() => setNotifications(false)}
          >
            <X size={18} />
          </button>
          <SellerNotifications compact />
        </div>
      )}
    </div>
  );
}
export function SellerSearchPage() {
  const { state } = useMarketplace();
  const params = useSearchParams();
  const term = (params.get("q") || "").trim();
  const seller = state.sellers[0];
  const results = [
    ...state.products
      .filter((p) => p.sellerId === seller?.id)
      .map((p) => ({
        id: "p" + p.id,
        title: p.name,
        kind: "Product",
        text: [p.name, p.category, p.id].join(" "),
        href: "/seller/products?q=" + encodeURIComponent(p.name),
      })),
    ...state.leads.map((l) => ({
      id: "l" + l.id,
      title: l.title,
      kind: l.purchases.includes(seller?.id)
        ? "Unlocked lead"
        : "Marketplace lead",
      text: [l.title, l.category, l.city, l.id].join(" "),
      href:
        "/seller/leads" +
        (l.purchases.includes(seller?.id) ? "/purchased" : "") +
        "?q=" +
        encodeURIComponent(l.title),
    })),
    ...state.enquiries.map((e) => ({
      id: "e" + e.id,
      title: e.buyer.name,
      kind: e.kind === "QUOTE" ? "Quote request" : "Enquiry",
      text: [e.buyer.name, e.message, e.response].join(" "),
      href: "/seller/enquiries?q=" + encodeURIComponent(e.buyer.name),
    })),
    ...state.claims.map((c) => ({
      id: "c" + c.id,
      title: c.title,
      kind: "Claim",
      text: [c.title, c.reference, c.id].join(" "),
      href: "/seller/claims?q=" + encodeURIComponent(c.title),
    })),
    ...state.payments.map((p) => ({
      id: "pay" + p.id,
      title: p.gatewayPaymentId || p.id,
      kind: "Payment",
      text: [p.id, p.gatewayPaymentId, p.planName, p.type].join(" "),
      href: "/seller/payments?q=" + encodeURIComponent(p.id),
    })),
    ...[
      "dashboard",
      "products",
      "leads",
      "enquiries",
      "claims",
      "subscription",
      "kyc",
      "payments",
      "analytics",
      "profile",
    ].map((name) => ({
      id: "nav" + name,
      title:
        name === "kyc"
          ? "Business verification"
          : name.charAt(0).toUpperCase() + name.slice(1),
      kind: "Workspace page",
      text: name === "kyc" ? "kyc business verification" : name,
      href: "/seller/" + name,
    })),
  ].filter((r) => term && r.text.toLowerCase().includes(term.toLowerCase()));
  return (
    <>
      <PageHeading
        title="Search your workspace"
        description="Find your products, leads, enquiries, claims, payments, and workspace pages."
      />
      <form className="ms-card rx-search-page" action="/seller/search">
        <label className="ms-field">
          Search supplier workspace
          <input type="search" name="q" defaultValue={term} required />
        </label>
        <Button>Search</Button>
      </form>
      <section className="ms-card" aria-label="Search results">
        <h2>
          {term
            ? `${results.length} results for “${term}”`
            : "Enter a search to get started"}
        </h2>
        {results.map((r) => (
          <Link className="rx-search-result" key={r.id} href={r.href}>
            <strong>{r.title}</strong>
            <small>{r.kind}</small>
          </Link>
        ))}
        {term && !results.length && <p>No matching records found.</p>}
      </section>
    </>
  );
}
