import { loadTimelineData } from "@/data/loader";
import { loadAccomplishments } from "@/data/accomplishments";
import { buildLlmsFullTxt } from "@/data/machine";

export const dynamic = "force-static";
export const revalidate = 86400; // pick up sheet edits daily

export async function GET() {
  const data = loadTimelineData();
  const accomplishments = await loadAccomplishments(data.profile.accomplishments_csv);
  return new Response(buildLlmsFullTxt(data, accomplishments), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
