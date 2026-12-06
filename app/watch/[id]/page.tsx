import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getEpisode, nextEpisode } from "@/lib/catalog";
import { hasActiveSubscription } from "@/lib/subscriptions";
import Player from "./Player";

export const metadata = { title: "مشاهدة" };

export default async function Watch({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const u = await requireUser(`/watch/${id}`);
  const ep = await getEpisode(id);
  if (!ep) notFound();
  if (!(await hasActiveSubscription(u.id))) redirect(`/plans?from=${ep.slug}`);
  const nx = await nextEpisode(ep.series_id, ep.season_number, ep.number);
  return (
    <Player
      episodeId={ep.id}
      title={ep.series_title}
      subtitle={`الموسم ${ep.season_number} · الحلقة ${ep.number}: ${ep.title}`}
      backHref={`/series/${ep.slug}`}
      nextHref={nx ? `/watch/${nx.id}` : null}
    />
  );
}
