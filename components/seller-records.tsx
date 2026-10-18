"use client";
import { useState } from "react";
import Link from "next/link";
import { useMarketplace } from "@/lib/store";
import { api, action } from "@/lib/api";
import { appHref } from "@/lib/app-links";
import { money } from "@/lib/utils";
import { RecordList } from "./list-tools";
import { LoadingImage } from "./loading-image";
import { DetailDialog } from "./detail-dialog";
import { PageHeading } from "./page-heading";
import { Button } from "./ui/button";
import { Badge } from "./marketplace";
import { Documents } from "./live-workspace";

export function SellerProducts() {
  const { state, update, ready, busy } = useMarketplace();
  const seller = state.sellers[0];
  return (
    <>
      <PageHeading
        title="My products"
        description="Manage your catalogue and product visibility."
        action={
          <Button asChild>
            <Link href="/seller/products/create">Add product</Link>
          </Button>
        }
      />
      <RecordList
        label="Products"
        loading={!ready}
        items={state.products.filter((p) => p.sellerId === seller?.id)}
        searchText={(p) => [p.name, p.category, p.id].join(" ")}
        filters={[
          { label: "Category", value: (p) => p.category },
          { label: "Status", value: (p) => p.status },
        ]}
      >
        {(rows) => (
          <table className="ms-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link
                      href={appHref("buyer", "/products/" + p.id)}
                      className="rx-table-product"
                    >
                      <span className="rx-table-thumbnail">
                        <LoadingImage src={p.image} alt={p.name} />
                      </span>
                      <strong>{p.name}</strong>
                    </Link>
                  </td>
                  <td>{p.category}</td>
                  <td>
                    {money(p.price)} / {p.unit}
                  </td>
                  <td>
                    <Badge>{p.status}</Badge>
                  </td>
                  <td>
                    <div className="ms-table-actions">
                      <Link href={"/seller/products/" + p.id + "/edit"}>
                        Edit
                      </Link>
                      <button
                        disabled={busy}
                        onClick={() =>
                          void update((s) => ({
                            ...s,
                            products: s.products.map((x) =>
                              x.id === p.id
                                ? {
                                    ...x,
                                    status:
                                      x.status === "Active"
                                        ? "Inactive"
                                        : "Active",
                                  }
                                : x,
                            ),
                          }))
                        }
                      >
                        {p.status === "Active" ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </RecordList>
    </>
  );
}

export function SellerEnquiries() {
  const { state, ready, refresh, notify } = useMarketplace();
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const enquiry = state.enquiries.find((e) => e.id === selected);
  return (
    <>
      <PageHeading
        title="Business enquiries"
        description="Manage buyer questions and product quote requests."
      />
      <RecordList
        label="Enquiries"
        items={state.enquiries}
        loading={!ready}
        searchText={(e) =>
          [
            e.buyer.name,
            e.message,
            e.response,
            e.id,
            state.products.find((p) => p.id === e.productId)?.name,
          ].join(" ")
        }
        filters={[
          {
            label: "Type",
            value: (e) =>
              e.kind === "QUOTE" ? "Quote request" : "Business enquiry",
          },
          {
            label: "Response",
            value: (e) => (e.response ? "Responded" : "Awaiting response"),
          },
        ]}
      >
        {(rows) => (
          <table className="ms-table">
            <thead>
              <tr>
                <th>Buyer</th>
                <th>Type / product</th>
                <th>Message</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td>
                    <strong>{e.buyer.name}</strong>
                  </td>
                  <td>
                    {e.kind === "QUOTE" ? "Quote request" : "Business enquiry"}
                    <small>
                      {state.products.find((p) => p.id === e.productId)?.name}
                    </small>
                  </td>
                  <td className="rx-message-preview">{e.message}</td>
                  <td>
                    <Badge tone={e.response ? "green" : "amber"}>
                      {e.response ? "Responded" : "Awaiting response"}
                    </Badge>
                  </td>
                  <td>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelected(e.id);
                        setError("");
                      }}
                    >
                      View details
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </RecordList>
      {enquiry && (
        <DetailDialog
          title={
            enquiry.kind === "QUOTE"
              ? "Product quote request"
              : "Business enquiry"
          }
          onClose={() => setSelected("")}
        >
          <div className="rx-contact-card">
            <strong>{enquiry.buyer.name}</strong>
            <a href={"mailto:" + enquiry.buyer.email}>{enquiry.buyer.email}</a>
            <a href={"tel:" + enquiry.buyer.phone}>{enquiry.buyer.phone}</a>
          </div>
          {enquiry.productId && (
            <p>
              Product:{" "}
              {state.products.find((p) => p.id === enquiry.productId)?.name ||
                "Selected product"}
            </p>
          )}
          {enquiry.quantity && <p>Quantity: {enquiry.quantity}</p>}
          <h3>Buyer message</h3>
          <p className="rx-preserve-text">{enquiry.message}</p>
          {enquiry.response && (
            <>
              <h3>Your latest response</h3>
              <p className="rx-preserve-text">{enquiry.response}</p>
            </>
          )}
          <form
            className="ms-form"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setError("");
              try {
                await action("ENQUIRY_RESPONSE", enquiry.id, {
                  response: String(
                    new FormData(event.currentTarget).get("response"),
                  ),
                });
                await refresh();
                notify("Response sent.");
                setSelected("");
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="ms-field">
              Your response
              <textarea
                name="response"
                required
                minLength={2}
                maxLength={5000}
                defaultValue={enquiry.response || ""}
              />
            </label>
            {error && (
              <p className="ms-error" role="alert">
                {error}
              </p>
            )}
            <Button disabled={busy}>
              {busy ? "Sending..." : "Send response"}
            </Button>
          </form>
        </DetailDialog>
      )}
    </>
  );
}

export function SellerPayments() {
  const { state, ready, refresh, notify } = useMarketplace();
  const [checking, setChecking] = useState("");
  return (
    <>
      <PageHeading
        title="Payment history"
        description="Track subscription purchases, lead payments, and gateway confirmations."
      />
      <RecordList
        label="Payments"
        items={state.payments}
        loading={!ready}
        dateValue={(p) => p.createdAt}
        searchText={(p) =>
          [p.id, p.gatewayPaymentId, p.gatewayOrderId, p.planName, p.type].join(
            " ",
          )
        }
        filters={[
          { label: "Status", value: (p) => p.status },
          { label: "Type", value: (p) => p.type },
        ]}
      >
        {(rows) => (
          <table className="ms-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Type / plan</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>{p.gatewayPaymentId || p.id}</td>
                  <td>
                    {p.type}
                    <small>{p.planName}</small>
                  </td>
                  <td>{money(p.amount / 100)}</td>
                  <td>
                    <Badge>{p.status}</Badge>
                    {p.refundRequired && <small>Refund review required</small>}
                  </td>
                  <td>{new Date(p.createdAt).toLocaleDateString("en-IN")}</td>
                  <td>
                    {p.status === "PENDING" && p.gatewayOrderId && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!!checking}
                        onClick={async () => {
                          setChecking(p.id);
                          try {
                            const result = await api(
                              "/payments/orders/" +
                                encodeURIComponent(p.gatewayOrderId!) +
                                "/status",
                            );
                            notify(
                              result.status === "CAPTURED"
                                ? result.refundRequired
                                  ? "Payment received; refund review required."
                                  : "Payment verified and purchase activated."
                                : "The gateway has not confirmed this payment yet. Please do not pay again if your payment was successful.",
                            );
                            await refresh();
                          } catch (e) {
                            notify((e as Error).message);
                          } finally {
                            setChecking("");
                          }
                        }}
                      >
                        {checking === p.id
                          ? "Checking..."
                          : "Check payment status"}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </RecordList>
    </>
  );
}

export function SellerClaimRecords() {
  const { state, ready, refresh, notify } = useMarketplace();
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const claim = state.claims.find((c) => c.id === selected);
  return (
    <>
      <PageHeading
        title="Claim responses"
        description="Review protection claims and submit your response and private evidence."
      />
      <RecordList
        label="Claims"
        items={state.claims}
        loading={!ready}
        searchText={(c) => [c.title, c.reference, c.reason, c.id].join(" ")}
        filters={[
          { label: "Status", value: (c) => c.status },
          {
            label: "Response",
            value: (c) => (c.response ? "Submitted" : "Awaiting response"),
          },
        ]}
      >
        {(rows) => (
          <table className="ms-table">
            <thead>
              <tr>
                <th>Claim</th>
                <th>Reference</th>
                <th>Requested amount</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.title}</strong>
                  </td>
                  <td>{c.reference}</td>
                  <td>{money(c.amount)}</td>
                  <td>
                    <Badge>{c.status}</Badge>
                  </td>
                  <td>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelected(c.id);
                        setError("");
                      }}
                    >
                      View details
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </RecordList>
      {claim && (
        <DetailDialog title={claim.title} onClose={() => setSelected("")}>
          <p>
            {claim.reference} · {money(claim.amount)} · {claim.status}
          </p>
          <h3>Buyer explanation</h3>
          <p className="rx-preserve-text">{claim.reason}</p>
          {claim.adminNote && (
            <>
              <h3>Review notes</h3>
              <p>{claim.adminNote}</p>
            </>
          )}
          {claim.approvedAmount != null && (
            <p>Approved compensation: {money(claim.approvedAmount)}</p>
          )}
          {claim.refundReference && (
            <p>Refund reference: {claim.refundReference}</p>
          )}
          <form
            className="ms-form"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setError("");
              try {
                await action("CLAIM_UPDATE", claim.id, {
                  response: String(
                    new FormData(event.currentTarget).get("response"),
                  ),
                });
                await refresh();
                notify("Claim response submitted.");
                setSelected("");
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="ms-field">
              Your response
              <textarea
                name="response"
                minLength={10}
                maxLength={5000}
                required
                defaultValue={claim.response || ""}
              />
            </label>
            {error && (
              <p role="alert" className="ms-error">
                {error}
              </p>
            )}
            <Button disabled={busy}>
              {busy ? "Submitting..." : "Submit response"}
            </Button>
          </form>
          <Documents
            attachment={{
              type: "CLAIM",
              id: claim.id,
              documentIds: claim.documentIds,
            }}
          />
        </DetailDialog>
      )}
    </>
  );
}
