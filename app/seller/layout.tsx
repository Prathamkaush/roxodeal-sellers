import { PanelShell } from "@/components/panel-shell";
import { Suspense } from "react";
import { RoxodealLoader } from "@/components/roxodeal-loader";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<RoxodealLoader />}>
      <PanelShell role="seller">{children}</PanelShell>
    </Suspense>
  );
}
