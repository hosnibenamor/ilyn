"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { one, q } from "@/lib/db";

export async function toggleList(fd: FormData) {
  const u = await requireUser();
  const id = String(fd.get("series") ?? ""), slug = String(fd.get("slug") ?? "");
  const removed = await one("DELETE FROM my_list WHERE user_id=$1 AND series_id=$2 RETURNING 1", [u.id, id]);
  if (!removed) await q("INSERT INTO my_list (user_id, series_id) SELECT $1, id FROM series WHERE id::text=$2 ON CONFLICT DO NOTHING", [u.id, id]);
  revalidatePath(`/series/${slug}`);
  revalidatePath("/my-list");
}
