import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Luminous DTF — Premium DTF printing in Algeria",
    template: "%s · Luminous DTF",
  },
  description:
    "Algeria's premier Direct-to-Film printing service. Custom apparel and transfer film rolls, printed fast and delivered nationwide.",
  applicationName: "Luminous DTF",
  openGraph: {
    title: "Luminous DTF — Premium DTF printing in Algeria",
    description:
      "Custom apparel and DTF transfer rolls, printed fast and delivered across all 58 wilayas.",
    siteName: "Luminous DTF",
    type: "website",
  },
};

// themeColor belongs on the viewport export, not metadata, since Next 14.
export const viewport: Viewport = {
  themeColor: "#ab3500",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="bg-background text-on-background flex min-h-full flex-col">{children}</body>
    </html>
  );
}
