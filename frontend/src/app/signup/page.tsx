import type { Metadata } from "next";
import { SignupPage } from "@/features/auth/signup-page";

export const metadata: Metadata = {
  title: "Demo Onboarding | Fireflies.ai Clone",
  description:
    "Interactive demo onboarding preview for launching directly into the SQLite-backed Fireflies.ai Clone workspace.",
};

export default function SignupRoute() {
  return <SignupPage />;
}
