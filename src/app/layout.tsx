import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import Footer from "@/components/Footer";
import { loadTimelineData } from "@/data/loader";
import { SITE_URL, OG_IMAGE, displayName, shortDescription } from "@/data/machine";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const { profile } = loadTimelineData();
const TITLE = `hi im xige · ${displayName(profile)}, ${profile.job_title}`;
const DESCRIPTION = shortDescription(profile);

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "xige",
    "xigechen",
    "xige chen",
    "xige chen roblox",
    "xige chen software engineer",
    "michael chen",
    "michael chen roblox",
    "michael chen software engineer",
    "mxchen",
    "mxchen2001",
  ],
  authors: [{ name: displayName(profile), url: SITE_URL }],
  creator: displayName(profile),
  alternates: {
    canonical: "/",
    types: { "text/markdown": "/llms-full.txt" },
  },
  robots: { index: true, follow: true },
  openGraph: {
    type: "profile",
    firstName: profile.given_name,
    lastName: profile.family_name,
    username: "mxchen2001",
    locale: "en_US",
    url: SITE_URL,
    siteName: "mxchen.app",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: OG_IMAGE, width: 1458, height: 712, alt: "hi im xige" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistMono.variable} antialiased`}>
        {children}
        <Footer />
      </body>
    </html>
  );
}
