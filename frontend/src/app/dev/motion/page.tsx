import { notFound } from "next/navigation";
import { MotionPreviewClient } from "./_components/MotionPreviewClient";

export default function MotionPreviewPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <MotionPreviewClient />;
}
