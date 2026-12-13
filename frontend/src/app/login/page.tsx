import type { Metadata } from "next";
import { LoginPage } from "@/features/auth/login-page";

export const metadata: Metadata = {
  title: "Sign In (Demo) | Fireflies.ai Clone",
  description:
    "Unofficial assignment demo sign-in preview with instant access to the Fireflies-style workspace.",
};

export default function LoginRoute() {
  return <LoginPage />;
}
