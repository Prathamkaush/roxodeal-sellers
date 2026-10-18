import { RoxodealLoader } from "@/components/roxodeal-loader";
import { TableShimmer } from "@/components/list-tools";
import { Suspense } from "react";
import { SellerPanel } from "@/components/panel";
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  return (
    <Suspense
      fallback={
        <>
          <RoxodealLoader compact />
          <TableShimmer />
        </>
      }
    >
      <SellerPanel path={path} />
    </Suspense>
  );
}
