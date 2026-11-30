/**
 * זמני הגעה בזמן אמת של אוטובוסים לתחנה (curlbus – מבוסס על נתוני משרד התחבורה, חינם, בלי מפתח).
 * מוביט עצמה לא מאפשרת חיבור, אבל הנתונים הם אותם נתונים.
 */
interface Visit {
  line_name: string;
  eta: string;
  static_info?: {
    route?: {
      destination?: { name?: { HE?: string }; address?: { city_multilingual?: { HE?: string } } };
      agency?: { name?: { HE?: string } };
    };
  };
}

export interface Arrival {
  line: string;
  eta: Date;
  minutes: number;
  destination: string;
  city: string;
  operator: string;
}

export async function arrivals(stopCode: string): Promise<Arrival[]> {
  const res = await fetch(`https://curlbus.app/${encodeURIComponent(stopCode)}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`שירות האוטובוסים החזיר ${res.status}`);
  const body = (await res.json()) as { errors: string[] | null; visits?: Record<string, Visit[]> };
  if (body.errors?.length) throw new Error(body.errors.join(" ").trim());
  const visits = body.visits?.[stopCode] ?? [];
  const now = Date.now();
  return visits
    .map((v) => {
      const eta = new Date(v.eta.replace(" ", "T"));
      const dest = v.static_info?.route?.destination;
      return {
        line: v.line_name,
        eta,
        minutes: Math.round((eta.getTime() - now) / 60_000),
        destination: dest?.name?.HE ?? "",
        city: dest?.address?.city_multilingual?.HE ?? "",
        operator: v.static_info?.route?.agency?.name?.HE ?? "",
      };
    })
    .filter((a) => a.minutes >= -1)
    .sort((a, b) => a.eta.getTime() - b.eta.getTime());
}

/** טקסט קצר לבוט: הקווים הקרובים, עם סינון לפי עיר יעד או מספרי קווים. */
export async function arrivalsText(stopCode: string, opts: { toCity?: string; lines?: string[] } = {}): Promise<string> {
  let list = await arrivals(stopCode);
  if (opts.lines?.length) list = list.filter((a) => opts.lines!.includes(a.line));
  else if (opts.toCity) list = list.filter((a) => a.city.includes(opts.toCity!) || a.destination.includes(opts.toCity!));
  if (!list.length) return "אין אוטובוסים מתאימים בזמן הקרוב (הנתונים מראים בערך שעה קדימה).";
  return list
    .slice(0, 8)
    .map((a) => {
      const t = a.eta.toLocaleTimeString("he-IL", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit" });
      return `קו ${a.line} → ${a.destination}${a.city ? ` (${a.city})` : ""} | ${t} | בעוד ${a.minutes} דק' | ${a.operator}`;
    })
    .join("\n");
}
