import { loadTimelineData } from "@/data/loader";
import { loadAccomplishments } from "@/data/accomplishments";
import { buildLlmsFullTxt } from "@/data/machine";

export const dynamic = "force-static";

export function GET() {
  return new Response(buildLlmsFullTxt(loadTimelineData(), loadAccomplishments()), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
