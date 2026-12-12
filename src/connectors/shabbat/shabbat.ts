/**
 * זמני שבת וחגים מ-Hebcal (חינם, בלי מפתח) – למזכרת בתיה.
 * הדלקת נרות 20 דקות לפני השקיעה, הבדלה לפי צאת הכוכבים.
 */
interface HebcalItem {
  category: string;
  date: string;
  title: string;
  hebrew?: string;
}

export async function shabbatTimes(): Promise<string> {
  const url =
    "https://www.hebcal.com/shabbat?cfg=json&latitude=31.853&longitude=34.846&tzid=Asia/Jerusalem&M=on&b=20&lg=he";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Hebcal החזיר ${res.status}`);
  const { items } = (await res.json()) as { items: HebcalItem[] };
  const fmt = (iso: string) =>
    iso.length > 10
      ? new Date(iso).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })
      : iso;
  return items.map((i) => `${i.category}: ${i.hebrew ?? i.title} – ${fmt(i.date)}`).join("\n");
}
