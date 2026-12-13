import type { Metadata } from "next";
import "@fontsource-variable/inter";
import { QueryProvider } from "@/components/providers/query-provider";
import { AppToaster, TooltipProvider } from "@/components/ui";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import "./globals.css";

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_TAGLINE,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-ff-surface text-ff-ink font-sans">
        <QueryProvider>
          <TooltipProvider delayDuration={200}>
            {children}
            <AppToaster />
          </TooltipProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
