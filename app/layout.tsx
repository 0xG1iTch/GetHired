import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./studio.css";
import "./theme.css";
const geist = localFont({src:"../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2", variable:"--geist", weight:"100 900"});
export const metadata: Metadata = {
  title: { default: "GetHired — Your career agent", template: "%s | GetHired" },
  description: "Find roles that fit your GitHub and 42cursus projects and prepare with your career agent.",
};
// The page shrinks when a phone keyboard opens, so the chat input stays above it (UX-110). iPhones ignore this: see use-keyboard.ts.
export const viewport: Viewport = { interactiveWidget: "resizes-content" };
export default function RootLayout({children}: LayoutProps<"/">) {
  return <html lang="en" suppressHydrationWarning className={geist.className+" "+geist.variable}><body className="flex min-h-dvh flex-col antialiased">
    <script dangerouslySetInnerHTML={{__html:'try { if (localStorage.getItem("gh-theme") === "dark") document.documentElement.dataset.theme = "night" } catch {}'}}/>
    {children}</body></html>;
}
