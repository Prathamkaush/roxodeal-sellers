"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useMarketplace } from "@/lib/store";
import { PageHeading } from "./page-heading";
import { Button } from "./ui/button";
export type ChartItem = { label: string; value: number };
export function MetricChart({
  title,
  description,
  items,
}: {
  title: string;
  description: string;
  items: ChartItem[];
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  const total = items.reduce((sum, i) => sum + i.value, 0);
  return (
    <section className="ms-card rx-chart">
      <h2>{title}</h2>
      <p>{description}</p>
      <div className="rx-chart-bars" role="list" aria-label={title}>
        {items.map((i, index) => (
          <div className="rx-chart-row" role="listitem" key={i.label}>
            <span>{i.label}</span>
            <div className="rx-chart-track" aria-hidden="true">
              <i
                className={"tone-" + (index % 4)}
                style={{ width: `${(i.value / max) * 100}%` }}
              />
            </div>
            <strong>{i.value.toLocaleString("en-IN")}</strong>
          </div>
        ))}
      </div>
      {!total && <small>No activity recorded yet.</small>}
    </section>
  );
}
export function BusinessCharts() {
  const { state } = useMarketplace();
  const seller = state.sellers[0];
  const products = state.products.filter((p) => p.sellerId === seller?.id);
  return (
    <div className="rx-chart-grid">
      <MetricChart
        title="Catalogue health"
        description="Current product visibility in your catalogue."
        items={[
          {
            label: "Active",
            value: products.filter((p) => p.status === "Active").length,
          },
          {
            label: "Inactive",
            value: products.filter((p) => p.status !== "Active").length,
          },
        ]}
      />
      <MetricChart
        title="Buyer conversations"
        description="Response progress across enquiries and quote requests."
        items={[
          {
            label: "Awaiting response",
            value: state.enquiries.filter((e) => !e.response).length,
          },
          {
            label: "Responded",
            value: state.enquiries.filter((e) => !!e.response).length,
          },
        ]}
      />
    </div>
  );
}
const labels: Record<string, string> = {
  productViews: "Product views",
  profileViews: "Profile views",
  enquiries: "Buyer enquiries",
  leadsPurchased: "Leads purchased",
  creditsConsumed: "Credits consumed",
  activeListings: "Active listings",
};
export function SellerAnalytics() {
  const { state } = useMarketplace();
  const sellerId = state.sellers[0]?.id;
  const q = useQuery<Record<string, number>>({
    queryKey: ["seller-analytics", sellerId],
    enabled: !!sellerId,
    queryFn: () => api("/seller/analytics"),
    refetchInterval: 30000,
  });
  const metrics = Object.entries(q.data || {})
    .filter(([, v]) => typeof v === "number")
    .map(([key, value]) => ({
      label: labels[key] || key.replace(/([A-Z])/g, " $1"),
      value,
    }));
  return (
    <>
      <PageHeading
        title="Business analytics"
        description="Recorded visibility, conversations, and purchases for your business."
        action={
          <Button
            variant="outline"
            disabled={!q.data}
            onClick={() => {
              const escape = (v: unknown) =>
                '"' + String(v).replaceAll('"', '""') + '"';
              const csv =
                "\uFEFF" +
                [["Metric", "Value"], ...metrics.map((m) => [m.label, m.value])]
                  .map((row) => row.map(escape).join(","))
                  .join("\r\n");
              const url = URL.createObjectURL(
                new Blob([csv], { type: "text/csv;charset=utf-8" }),
              );
              const a = document.createElement("a");
              a.href = url;
              a.download = "roxodeal-business-analytics.csv";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            Export CSV
          </Button>
        }
      />
      {q.error ? (
        <div className="ms-card" role="alert">
          <p>{q.error.message}</p>
          <Button onClick={() => void q.refetch()}>Retry analytics</Button>
        </div>
      ) : q.isPending ? (
        <div className="ms-card" role="status" aria-label="Loading analytics">
          {Array.from({ length: 6 }, (_, i) => (
            <div className="ms-shimmer rx-chart-skeleton" key={i} />
          ))}
        </div>
      ) : (
        <>
          <div className="ms-stat-grid rx-analytics-stats">
            {metrics.map((m) => (
              <div className="ms-stat" key={m.label}>
                <span>{m.label}</span>
                <strong>{m.value.toLocaleString("en-IN")}</strong>
              </div>
            ))}
          </div>
          <div className="rx-chart-grid">
            <MetricChart
              title="Business visibility"
              description="All recorded views of your products and business profile."
              items={metrics.filter((m) =>
                ["Product views", "Profile views"].includes(m.label),
              )}
            />
            <MetricChart
              title="Marketplace engagement"
              description="Recorded enquiry, purchase, and credit totals."
              items={metrics.filter(
                (m) =>
                  ![
                    "Product views",
                    "Profile views",
                    "Active listings",
                  ].includes(m.label),
              )}
            />
          </div>
        </>
      )}
      <BusinessCharts />
    </>
  );
}
