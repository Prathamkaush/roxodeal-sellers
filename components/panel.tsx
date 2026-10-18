"use client";
import {
  SellerProducts,
  SellerEnquiries,
  SellerPayments,
  SellerClaimRecords,
} from "./seller-records";
import { SellerSearchPage, SellerNotifications } from "./seller-header-tools";

import { KycWorkspace } from "./live-workspace";
import { SellerAnalytics } from "./analytics";
import { useMarketplace } from "@/lib/store";
import { PageHeading } from "@/components/page-heading";
import { Empty } from "@/components/empty";
import { ProfileForm } from "@/components/profile-form";
import { ProductForm } from "@/components/product-form";
import { SellerDashboard } from "./dashboard";
import { SellerPlans } from "./plans";
import { SellerLeadList } from "./leads-list";
export function SellerPanel({ path }: { path: string[] }) {
  const { state } = useMarketplace();
  const section = path[0] || "dashboard";
  const seller = state.sellers[0];
  if (section === "analytics") return <SellerAnalytics />;
  if (section === "dashboard") return <SellerDashboard />;
  if (section === "profile")
    return (
      <>
        <PageHeading
          title="Business profile"
          description="Keep your business details up to date."
        />
        <ProfileForm seller={true} />
      </>
    );
  if (section === "leads")
    return (
      <>
        <PageHeading
          title={
            path[1] === "purchased" ? "Unlocked leads" : "Lead marketplace"
          }
          description={
            seller?.category
              ? `Matched to ${seller.category}. Each lead is available to a maximum of 5 suppliers.`
              : "Preview approved requirements and choose your business category to unlock leads."
          }
        />
        {
          <div className="ms-inline-banner">
            <strong>{seller?.credits} credits available</strong>
            <span>
              One credit unlocks one lead. Buyer contact stays locked until
              unlock.
            </span>
          </div>
        }
        <SellerLeadList purchased={path[1] === "purchased"} />
      </>
    );
  if (section === "products") {
    if (path[1] === "create" || path[2] === "edit")
      return (
        <>
          <PageHeading
            title={path[2] === "edit" ? "Edit product" : "Add a product"}
            description="Build your catalogue for business buyers."
          />
          <ProductForm id={path[2] === "edit" ? path[1] : undefined} />
        </>
      );
    return <SellerProducts />;
  }
  if (section === "kyc") return <KycWorkspace />;
  if (section === "subscription" || section === "subscriptions")
    return (
      <>
        <PageHeading
          title={"Grow your business"}
          description="Manage your current subscription and choose a plan for your business."
        />
        <SellerPlans />
      </>
    );
  if (section === "search") return <SellerSearchPage />;
  if (section === "notifications") return <SellerNotifications />;
  if (section === "claims") return <SellerClaimRecords />;
  if (section === "payments" || section === "enquiries")
    return section === "payments" ? <SellerPayments /> : <SellerEnquiries />;
  return <Empty title="Page not found" />;
}
