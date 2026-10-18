"use client";
import { useIsFetching } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useMarketplace } from "@/lib/store";
import { Button } from "./ui/button";
export function RecentActivity() {
  const { state, ready } = useMarketplace();
  const refreshing = useIsFetching({ queryKey: ["workspace"] }) > 0;
  const [count, setCount] = useState(5);
  const more = count < state.activity.length;
  return (
    <section className="ms-card ms-activity-card">
      <div className="ms-card-heading">
        <h2>Recent activity</h2>
        <small>Latest marketplace updates</small>
      </div>
      {refreshing && ready && (
        <div
          className="ms-shimmer rx-refresh-shimmer"
          role="status"
          aria-label="Refreshing recent activity"
        />
      )}
      <div
        className="rx-activity-scroll"
        tabIndex={0}
        aria-label="Recent activity"
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.scrollTop + el.clientHeight >= el.scrollHeight - 32)
            setCount((n) => Math.min(n + 5, state.activity.length));
        }}
      >
        {!ready ? (
          <div role="status" aria-label="Loading recent activity">
            {Array.from({ length: 5 }, (_, i) => (
              <div className="ms-shimmer rx-chart-skeleton" key={i} />
            ))}
          </div>
        ) : (
          state.activity.slice(0, count).map((a, i) => (
            <div className="ms-activity" key={i}>
              <span>
                <CheckCircle2 size={17} />
              </span>
              <div>
                <p>{a}</p>
                <small>Marketplace update</small>
              </div>
            </div>
          ))
        )}
        {ready && !state.activity.length && (
          <p>No activity yet. Your marketplace updates will appear here.</p>
        )}
        {more && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setCount((n) => n + 5)}
          >
            Load 5 more activities
          </Button>
        )}
      </div>
    </section>
  );
}
