import { notFound } from "next/navigation";
import { ComponentShowcaseClient } from "./_components/ComponentShowcaseClient";

/** Internal development-only showcase for Phase 10D shared Fireflies UI primitives. */
export default function ComponentsShowcasePage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <ComponentShowcaseClient />;
}
