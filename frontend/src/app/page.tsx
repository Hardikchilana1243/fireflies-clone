import { redirect } from "next/navigation";

/** Default entry route opens the Fireflies Meetings workspace immediately without login walls. */
export default function RootPage() {
  redirect("/meetings");
}
