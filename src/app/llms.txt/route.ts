import { loadTimelineData } from "@/data/loader";
import { buildLlmsTxt } from "@/data/machine";

export const dynamic = "force-static";

export function GET() {
  return new Response(buildLlmsTxt(loadTimelineData()), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
