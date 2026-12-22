import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Familjen_Grotesk } from "next/font/google";
import "./globals.css";

const body = Atkinson_Hyperlegible_Next({ variable: "--font-body", subsets: ["latin"], adjustFontFallback: false });
const display = Familjen_Grotesk({ variable: "--font-display", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "GetHired", template: "%s | GetHired" },
  description: "Turn your 1337 projects into career opportunities.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
