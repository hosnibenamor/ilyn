/** Sample catalogue for development: invented titles, drawn artwork, one test video. */
import { pool } from "../lib/db";

const VIDEO = "/sample/episode.m3u8";
const EP_TITLES = ["البداية", "العودة", "سرّ الصندوق", "ليلة طويلة", "الرسالة", "على الطريق", "المواجهة", "الوعد", "الغياب", "بين نارين", "المفاجأة", "الحقيقة"];

const S: [string, string, "ly" | "ar", string, string, number, number, string, string[], string, { top?: number; n?: boolean; f?: boolean }][] = [
  ["qibli", "ريح القبلي", "ly", "ليبيا", "اجتماعي", 2026, 1, "desert", ["#ff9a4a", "#7a1e2c", "#2a0b12"], "عائلة من الجنوب الليبي تعود إلى بيتها القديم في واحة بعد عشرين عاماً، لتكتشف أن الرياح لم تدفن كل الأسرار.", { top: 1, n: true, f: true }],
  ["marsa", "مرسى طرابلس", "ly", "ليبيا", "دراما", 2025, 2, "sea", ["#ffc27a", "#d2565a", "#1b3550"], "صيّاد شاب في ميناء طرابلس يجد نفسه وسط صراع على مراكب العائلة وحب قديم يعود من مالطا.", { top: 2 }],
  ["hosh", "الحوش الكبير", "ly", "ليبيا", "كوميديا", 2025, 1, "city", ["#ffd27f", "#e0703f", "#4a1a24"], "ثلاثة أجيال تحت سقف حوش واحد في المدينة القديمة، ويوميات لا تهدأ بين الجدّة وأحفادها.", { top: 3 }],
  ["benghazi", "ليالي بنغازي", "ly", "ليبيا", "رومانسي", 2024, 1, "night", ["#6b4aa0", "#2a1640", "#0d0815"], "صحفية وطبيب يلتقيان في أصعب ليالي المدينة، ويبنيان معاً شيئاً يشبه الأمل.", { top: 5 }],
  ["ghadames", "حكايات غدامس", "ly", "ليبيا", "تاريخي", 2023, 1, "city", ["#f6d9a6", "#c9783c", "#5b2a1c"], "قوافل وتجار وأبواب بيضاء: ملحمة عن جوهرة الصحراء في زمن طرق التجارة الكبرى.", { top: 7 }],
  ["jabal", "على سفح الجبل", "ly", "ليبيا", "دراما", 2026, 1, "mountain", ["#9fd3a8", "#3d7a5a", "#13261d"], "معلّمة جديدة في قرية من الجبل الأخضر تغيّر حياة تلاميذها، وتتغيّر حياتها معهم.", { n: true }],
  ["derna", "عرس في درنة", "ly", "ليبيا", "اجتماعي", 2026, 1, "sea", ["#ffe0a3", "#3ba5a0", "#123a3c"], "أسبوع التحضير لعرس واحد يجمع عائلتين لا تتفقان على شيء، إلا حب العروسين.", { n: true }],
  ["nakhla", "ظل النخلة", "ly", "ليبيا", "تشويق", 2025, 1, "desert", ["#e8a35a", "#5a2c1a", "#1a0b08"], "محقق من سبها يتتبّع اختفاءً غامضاً بين مزارع النخيل والطرق الصحراوية.", { top: 9 }],
  ["yasmin", "بيت الياسمين", "ar", "سوريا", "دراما", 2025, 1, "city", ["#f3c6d3", "#a4436a", "#2b0f1e"], "بيت دمشقي بفسحة وياسمينة، وأخوات أربع تفرّقهن الحياة ويجمعهن البيت.", { top: 4 }],
  ["nil", "على ضفة النيل", "ar", "مصر", "اجتماعي", 2026, 1, "sea", ["#ffd08a", "#e07a3c", "#1d3a4a"], "صاحب مركب نيلي يصارع لإنقاذ رزقه ورزق جيرانه في حيّ شعبي يتغيّر بسرعة.", { top: 6, n: true }],
  ["qahwa", "قهوة مُرّة", "ar", "الأردن", "تشويق", 2024, 1, "night", ["#c79a6a", "#4a2a1a", "#120a06"], "مقهى في عمّان يصبح نقطة التقاء لقضية فساد كبرى، وصاحبه آخر من يعلم.", { top: 8 }],
  ["atlas", "ثلج الأطلس", "ar", "المغرب", "دراما", 2025, 1, "mountain", ["#e6eef5", "#7d8fb0", "#22283d"], "شقيقان يعودان إلى قريتهما في الأطلس لدفن والدهما، فيعلقان مع الثلج ومع الماضي.", { top: 10 }],
  ["khaleej", "موج الخليج", "ar", "الكويت", "اجتماعي", 2026, 1, "sea", ["#9fe0e0", "#2a8a9a", "#0e2c36"], "عائلة بحّارة قديمة بين ذاكرة الغوص على اللؤلؤ وحياة الأبراج الزجاجية.", { n: true }],
  ["beirut", "شرفة في بيروت", "ar", "لبنان", "رومانسي", 2024, 1, "night", ["#ff8fa3", "#8a2a4a", "#1e0a18"], "جاران يتبادلان الحديث كل مساء عبر شرفتين، ولا يعرف أحدهما وجه الآخر.", {}],
];

async function main() {
  if (process.argv.includes("--if-empty")) {
    const n = (await pool.query("SELECT count(*)::int AS n FROM series")).rows[0].n;
    if (n > 0) { console.log("library not empty: skipping sample data"); await pool.end(); return; }
  }
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    for (const [slug, title, origin, country, genre, year, seasons, scene, palette, desc, o] of S) {
      const r = await c.query<{ id: string }>(
        `INSERT INTO series (slug,title,origin,country,genre,year,scene,palette,description,rank,is_new,is_featured,published)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,true) ON CONFLICT (slug) DO NOTHING RETURNING id`,
        [slug, title, origin, country, genre, year, scene, palette, desc, o.top ?? null, !!o.n, !!o.f]);
      if (!r.rows[0]) continue;
      for (let sn = 1; sn <= seasons; sn++) {
        const se = await c.query<{ id: string }>("INSERT INTO seasons (series_id, number) VALUES ($1,$2) RETURNING id", [r.rows[0].id, sn]);
        for (let i = 0; i < 12; i++)
          await c.query("INSERT INTO episodes (season_id, number, title, video_url, duration_sec) VALUES ($1,$2,$3,$4,60)", [se.rows[0].id, i + 1, EP_TITLES[i], VIDEO]);
      }
    }
    await c.query("COMMIT");
    console.log("seeded", S.length, "series");
  } catch (e) { await c.query("ROLLBACK"); throw e; } finally { c.release(); await pool.end(); }
}
main().catch((e) => { console.error(e); process.exit(1); });
