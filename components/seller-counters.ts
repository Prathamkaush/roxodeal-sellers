"use client";
import { useEffect, useState } from "react";
import { useMarketplace } from "@/lib/store";
import { session } from "@/lib/api";
export function useSellerCounters(pathname: string) {
  const { state, ready, role } = useMarketplace();
  const [counts, setCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!ready || role !== "seller") return;
    const seller = state.sellers[0];
    const groups: Record<string, string[]> = {
      leads: state.leads
        .filter(
          (l) =>
            ["Active", "Partially Sold"].includes(l.status) &&
            l.purchases.length < 5 &&
            !l.purchases.includes(seller?.id),
        )
        .map((l) => l.id),
      enquiries: state.enquiries.map((e) => e.id),
    };
    const next: Record<string, number> = {};
    for (const [section, ids] of Object.entries(groups)) {
      const key = `roxodeal-seller-seen:${session()?.user.id}:${section}`;
      try {
        const seen: string[] = JSON.parse(localStorage.getItem(key) || "[]");
        const visiting =
          section === "leads"
            ? pathname === "/seller/leads"
            : pathname === "/seller/enquiries";
        next[section] = visiting
          ? 0
          : ids.filter((id) => !seen.includes(id)).length;
        if (visiting)
          localStorage.setItem(
            key,
            JSON.stringify([...new Set([...seen, ...ids])]),
          );
      } catch {
        next[section] = ids.length;
      }
    }
    setCounts(next);
  }, [state.leads, state.enquiries, state.sellers, ready, role, pathname]);
  return counts;
}
