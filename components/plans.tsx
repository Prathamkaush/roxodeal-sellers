"use client";
import { useRef } from "react";
import { PayButton } from "./live-workspace";
import { useMarketplace } from "@/lib/store";
import { money } from "@/lib/utils";
import { Button } from "./ui/button";
import { Badge } from "./marketplace";
export function SellerPlans() {
  const { state } = useMarketplace();
  const seller = state.sellers[0];
  const current = state.plans.find((p) => p.id === seller?.plan);
  const choices = useRef<HTMLHeadingElement>(null);
  return (
    <>
      <section className="ms-card rx-current-plan">
        <div>
          <span className="rx-gate-eyebrow">YOUR CURRENT SUBSCRIPTION</span>
          <h2>
            {current?.name || "Free"} <Badge tone="green">Current plan</Badge>
          </h2>
          <p>
            {seller?.subscriptionExpiresAt
              ? `${new Date(seller.subscriptionExpiresAt).getTime() > Date.now() ? "Valid until" : "Previous subscription expired on"} ${new Date(seller.subscriptionExpiresAt).toLocaleDateString("en-IN")}`
              : "Included with your account"}
          </p>
          <div className="rx-plan-summary">
            <span>
              <strong>{seller?.credits || 0}</strong> credits remaining
            </span>
            <span>
              <strong>{current?.listings || 0}</strong> product listings
            </span>
          </div>
        </div>
        <Button
          onClick={() => {
            choices.current?.scrollIntoView({
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                .matches
                ? "instant"
                : "smooth",
              block: "start",
            });
            choices.current?.focus({ preventScroll: true });
          }}
        >
          Update plan
        </Button>
      </section>
      <h2 ref={choices} tabIndex={-1} className="rx-plan-choice-title">
        Choose your next plan
      </h2>
      <div className="ms-pricing-grid">
        {state.plans
          .filter((p) => p.active !== false)
          .map((p) => (
            <section
              key={p.id}
              className={
                "ms-pricing-card " + (p.id === current?.id ? "featured" : "")
              }
            >
              <h2>{p.name}</h2>
              {p.id === current?.id && <Badge tone="green">Current plan</Badge>}
              <div className="ms-pricing-price">
                {money(p.price)}
                <small>/ {p.durationDays || 30} days</small>
              </div>
              <ul>
                <li>{p.listings} product listings</li>
                <li>{p.credits} lead credits</li>
                <li>Business profile</li>
                <li>Relevant category leads</li>
              </ul>
              {p.id === current?.id ? (
                <Button disabled variant="outline">
                  Your current plan
                </Button>
              ) : p.price > 0 ? (
                <PayButton
                  type="SUBSCRIPTION"
                  targetId={p.id}
                  label={"Update to " + p.name}
                />
              ) : (
                <p>Free plan included with your account.</p>
              )}
            </section>
          ))}
      </div>
    </>
  );
}
