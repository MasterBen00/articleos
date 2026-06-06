import { auth } from "@/auth";
import { listFeeds } from "@/lib/feeds/queries";
import { buildOpml } from "@/lib/feeds/opml";

export const dynamic = "force-dynamic";

/** Download the signed-in user's feeds as an OPML file. */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }
  const feeds = await listFeeds(session.user.id);
  const opml = buildOpml(feeds.map((f) => ({ url: f.url, title: f.title })));
  return new Response(opml, {
    headers: {
      "Content-Type": "text/x-opml; charset=utf-8",
      "Content-Disposition": 'attachment; filename="articleos-feeds.opml"',
    },
  });
}
