import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { RoxodealLoader } from "@/components/roxodeal-loader";
export default function Login() {
  return (
    <Suspense fallback={<RoxodealLoader />}>
      <AuthForm role="seller" />
    </Suspense>
  );
}
