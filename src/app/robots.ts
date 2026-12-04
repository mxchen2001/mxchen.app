import type { MetadataRoute } from "next";
import { SITE_URL } from "@/data/machine";

// Open to every crawler, including AI ones (GPTBot, ClaudeBot, PerplexityBot,
// Google-Extended, CCBot, ...). If they still can't reach the site, check the
// host's bot-blocking settings (Vercel Firewall / Cloudflare "Block AI bots").
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
