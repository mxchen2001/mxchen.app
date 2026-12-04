import { loadTimelineData } from "@/data/loader";
import { buildLlmsFullTxt } from "@/data/machine";

export const dynamic = "force-static";

export function GET() {
  return new Response(buildLlmsFullTxt(loadTimelineData()), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
