import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./studio.css";
const geist = localFont({src:"../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2", variable:"--geist", weight:"100 900"});
export const metadata: Metadata = {
  title: { default: "GetHired — Your career agent", template: "%s | GetHired" },
  description: "Find roles that fit your GitHub and 42cursus projects and prepare with your career agent.",
};
export default function RootLayout({children}: LayoutProps<"/">) {
  return <html lang="en" className={geist.className+" "+geist.variable}><body className="flex min-h-dvh flex-col antialiased">{children}</body></html>;
}
