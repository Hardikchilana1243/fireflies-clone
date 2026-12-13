import type { Metadata } from "next";
import "@fontsource-variable/inter";
import { QueryProvider } from "@/components/providers/query-provider";
import {
  DEFAULT_THEME_PREFERENCE,
  THEME_STORAGE_KEY,
  ThemeProvider,
} from "@/components/providers/theme-provider";
import { AppToaster, TooltipProvider } from "@/components/ui";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import "./globals.css";

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_TAGLINE,
};

const THEME_INIT_SCRIPT = `
(() => {
  try {
    const stored = window.localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
    const pref = stored === "dark" || stored === "light" || stored === "system" ? stored : ${JSON.stringify(DEFAULT_THEME_PREFERENCE)};
    const resolved = pref === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : pref;
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
  } catch {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.style.colorScheme = "dark";
  }
})();
`.trim();

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-ff-surface text-ff-ink font-sans">
        <ThemeProvider>
          <QueryProvider>
            <TooltipProvider delayDuration={200}>
              {children}
              <AppToaster />
            </TooltipProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
