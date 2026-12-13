"use client";

import * as React from "react";
import { DemoAuthShell } from "./demo-auth-shell";

export function LoginPage() {
  return (
    <DemoAuthShell
      mode="login"
      heading="Welcome back"
      subtitle="Continue into the shared Fireflies-style demo workspace as Alex Morgan. Real authentication is intentionally mocked for frictionless evaluation."
      primaryCtaLabel="Continue with Demo Account"
      switchPrompt="New to this evaluation demo?"
      switchLinkLabel="Create Demo Workspace"
      switchHref="/signup"
    />
  );
}
