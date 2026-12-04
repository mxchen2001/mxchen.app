import type { MetadataRoute } from "next";
import { SITE_URL } from "@/data/machine";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/llms.txt`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/llms-full.txt`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/compensair`, lastModified: now, priority: 0.5 },
    { url: `${SITE_URL}/cc-fyi`, lastModified: now, priority: 0.5 },
    { url: `${SITE_URL}/reresume`, lastModified: now, priority: 0.5 },
  ];
}
