import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import { RootChrome } from "@/components/RootChrome";
import { WeglotScript } from "@/components/WeglotScript";

export const metadata: Metadata = {
  title: {
    default: "LeadRelay",
    template: "%s · LeadRelay",
  },
  description:
    "LeadRelay is a lead management and follow-up platform for home service businesses. Track enquiries, statuses and follow-ups on mobile and on the web.",
  metadataBase: new URL("https://leadrelay.app"),
  openGraph: {
    title: "LeadRelay — Every lead. Every follow-up. In one place.",
    description:
      "A lead management and follow-up platform for home service businesses.",
    type: "website",
  },
  icons: {
    icon: "/icon.svg",
  },
};

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body className="bg-white text-ink antialiased">
        <RootChrome>{children}</RootChrome>
        <WeglotScript />
      </body>
    </html>
  );
}
