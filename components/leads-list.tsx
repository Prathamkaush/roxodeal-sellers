"use client";
import { useState } from "react";
import Link from "next/link";
import { PayButton } from "./live-workspace";
import { useMarketplace } from "@/lib/store";
import { api } from "@/lib/api";
import { money } from "@/lib/utils";
import { Button } from "./ui/button";
import { Badge } from "./marketplace";
import { RecordList } from "./list-tools";
import { DetailDialog } from "./detail-dialog";
export function SellerLeadList({
  purchased = false,
  limit,
}: {
  purchased?: boolean;
  limit?: number;
}) {
  const { state, ready, refresh, notify } = useMarketplace();
  const seller = state.sellers[0];
  const [selected, setSelected] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const leads = state.leads.filter((l) =>
    purchased
      ? l.purchases.includes(seller?.id)
      : ["Active", "Partially Sold", "Fully Sold"].includes(l.status) &&
        !l.purchases.includes(seller?.id),
  );
  const lead = state.leads.find((l) => l.id === selected);
  const unlocked = !!lead?.purchases.includes(seller?.id);
  const canUnlock =
    !!lead &&
    !!seller?.category &&
    lead.purchases.length < 5 &&
    ["Active", "Partially Sold"].includes(lead.status);
  const table = (rows: typeof leads) => (
    <table className="ms-table">
      <thead>
        <tr>
          <th>Requirement</th>
          <th>Location</th>
          <th>Quantity</th>
          <th>Budget</th>
          <th>Status</th>
          <th>Details</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((l) => (
          <tr key={l.id}>
            <td>
              <strong>{l.title}</strong>
              <small>{l.category}</small>
            </td>
            <td>{l.city}</td>
            <td>
              {l.quantity.toLocaleString("en-IN")} {l.unit}
            </td>
            <td>{money(l.budget)}</td>
            <td>
              <Badge>{l.status}</Badge>
            </td>
            <td>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelected(l.id)}
              >
                View details
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  return (
    <>
      {!purchased && !limit && (
        <div className="ms-inline-banner">
          <span>
            {seller?.category
              ? `Requirements matched to ${seller.category}.`
              : "Choose your business category to unlock relevant leads."}{" "}
            <Link href="/seller/profile">Business category</Link>
          </span>
          <Button size="sm" variant="outline" onClick={() => void refresh()}>
            Refresh leads
          </Button>
        </div>
      )}
      {limit ? (
        <div className="ms-table-wrap">
          {table(leads.slice(0, limit))}
          {!leads.length && <p>No new leads yet.</p>}
        </div>
      ) : (
        <RecordList
          key={purchased ? "purchased" : "market"}
          label={purchased ? "Unlocked leads" : "Lead marketplace"}
          items={leads}
          loading={!ready}
          searchText={(l) => [l.title, l.category, l.city, l.id].join(" ")}
          filters={[
            { label: "Category", value: (l) => l.category },
            { label: "Location", value: (l) => l.city },
            { label: "Status", value: (l) => l.status },
          ]}
        >
          {table}
        </RecordList>
      )}
      {lead && (
        <DetailDialog title={lead.title} onClose={() => setSelected("")}>
          <Badge>{lead.status}</Badge>
          <div className="rx-fact-grid">
            <div>
              <small>Category</small>
              <strong>{lead.category}</strong>
            </div>
            <div>
              <small>Location</small>
              <strong>{lead.city}</strong>
            </div>
            <div>
              <small>Quantity</small>
              <strong>
                {lead.quantity} {lead.unit}
              </strong>
            </div>
            <div>
              <small>Buyer budget</small>
              <strong>{money(lead.budget)}</strong>
            </div>
            <div>
              <small>Required by</small>
              <strong>
                {lead.date
                  ? new Date(
                      lead.date.slice(0, 10) + "T00:00:00",
                    ).toLocaleDateString("en-IN")
                  : "Not specified"}
              </strong>
            </div>
            <div>
              <small>Supplier slots</small>
              <strong>
                {Math.max(0, 5 - lead.purchases.length)} of 5 available
              </strong>
            </div>
          </div>
          <h3>Requirement details</h3>
          <p className="rx-preserve-text">{lead.description}</p>
          {unlocked ? (
            <section className="rx-contact-card">
              <h3>Buyer contact</h3>
              <strong>{lead.buyerName}</strong>
              <a href={"mailto:" + lead.email}>{lead.email}</a>
              <a href={"tel:" + lead.phone}>{lead.phone}</a>
            </section>
          ) : (
            <section className="rx-contact-card">
              <h3>Connect with this buyer</h3>
              <p>
                Buyer contact is available after unlocking. A maximum of five
                suppliers can unlock each lead.
              </p>
              <p>
                {lead.price === 0
                  ? "Free lead"
                  : `${money(lead.price)} or 1 lead credit`}
              </p>
              <div className="ms-table-actions">
                <Button
                  disabled={
                    !canUnlock ||
                    unlocking ||
                    (lead.price > 0 && seller?.credits === 0)
                  }
                  onClick={async () => {
                    setUnlocking(true);
                    try {
                      await api(
                        "/leads/" + encodeURIComponent(lead.id) + "/unlock",
                        { method: "POST" },
                      );
                      await refresh();
                      notify("Buyer contact unlocked.");
                    } catch (e) {
                      notify((e as Error).message);
                    } finally {
                      setUnlocking(false);
                    }
                  }}
                >
                  {unlocking
                    ? "Unlocking..."
                    : !seller?.category
                      ? "Set business category first"
                      : !canUnlock
                        ? "Unavailable"
                        : lead.price === 0
                          ? "Unlock free lead"
                          : "Unlock with 1 credit"}
                </Button>
                {canUnlock && lead.price > 0 && seller?.credits === 0 && (
                  <PayButton
                    type="LEAD"
                    targetId={lead.id}
                    label="Pay to unlock"
                  />
                )}
              </div>
            </section>
          )}
        </DetailDialog>
      )}
    </>
  );
}
