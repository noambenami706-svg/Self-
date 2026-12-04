import { eq } from "drizzle-orm";
import { db, schema } from "../../db/index.js";
import { quote, usdIls } from "./prices.js";

export interface HoldingView {
  portfolio: string;
  name: string;
  ticker: string | null;
  quantity: number;
  price: number | null;
  currency: string;
  valueIls: number;
  dayIls: number;
  dayPct: number | null;
  plPct: number | null;
  priceSource: string;
}
export interface PortfolioView {
  name: string;
  valueIls: number;
  dayIls: number;
  costIls: number;
  holdings: HoldingView[];
}

/** מחשב את שווי התיקים עכשיו (מחירים מהבורסה לניירות עם סימול, אחרת מצילום אחרון). */
export async function computePortfolios(only?: string): Promise<{ fx: number; portfolios: PortfolioView[] }> {
  const rows = await db.select().from(schema.holdings).where(only ? eq(schema.holdings.portfolio, only) : undefined);
  const fx = (await usdIls().catch(() => undefined)) ?? 3.7;
  const now = new Date().toISOString();
  const map = new Map<string, PortfolioView>();
  for (const h of rows) {
    let price = h.lastPrice;
    let prev: number | null = null;
    let src = h.lastPriceSource === "screenshot" && h.lastPriceAt ? `מצילום ${h.lastPriceAt.slice(0, 10)}` : "אין מחיר";
    if (h.ticker) {
      const q = await quote(h.ticker).catch(() => undefined);
      if (q) {
        price = q.price;
        prev = q.previousClose;
        src = "בורסה";
        await db.update(schema.holdings).set({ lastPrice: q.price, lastPriceAt: now, lastPriceSource: "market" }).where(eq(schema.holdings.id, h.id));
      }
    }
    const rate = h.currency === "USD" ? fx : 1;
    const valueIls = price != null ? price * h.quantity * rate : 0;
    const dayIls = prev != null && price != null ? (price - prev) * h.quantity * rate : 0;
    const p = map.get(h.portfolio) ?? { name: h.portfolio, valueIls: 0, dayIls: 0, costIls: 0, holdings: [] };
    p.valueIls += valueIls;
    p.dayIls += dayIls;
    p.costIls += h.avgCost != null ? h.avgCost * h.quantity * rate : valueIls;
    p.holdings.push({
      portfolio: h.portfolio,
      name: h.name,
      ticker: h.ticker,
      quantity: h.quantity,
      price,
      currency: h.currency,
      valueIls,
      dayIls,
      dayPct: prev && price != null ? ((price - prev) / prev) * 100 : null,
      plPct: h.avgCost && price != null ? ((price - h.avgCost) / h.avgCost) * 100 : null,
      priceSource: src,
    });
    map.set(h.portfolio, p);
  }
  return { fx, portfolios: [...map.values()] };
}

const ils = (n: number) => `₪${Math.round(Math.abs(n)).toLocaleString("he-IL")}`;
const signed = (n: number) => `${n >= 0 ? "+" : "-"}${ils(n)}`;

/** הודעת ערב: כמה הרווחת/הפסדת היום, בכרטיס. מחזיר undefined אם אין תיק או שלא היה מסחר. */
export async function eveningPortfolioMessage(): Promise<string | undefined> {
  const { portfolios } = await computePortfolios();
  if (!portfolios.length) return undefined;
  const moved = portfolios.some((p) => p.holdings.some((h) => h.dayPct != null && h.dayPct !== 0));
  if (!moved) return undefined; // חג/סופ"ש – אין מסחר
  const totalDay = portfolios.reduce((s, p) => s + p.dayIls, 0);
  const totalValue = portfolios.reduce((s, p) => s + p.valueIls, 0);
  const pct = totalValue - totalDay ? (totalDay / (totalValue - totalDay)) * 100 : 0;
  const lines = [`${totalDay >= 0 ? "📈" : "📉"} *התיק היום: ${signed(totalDay)}* (${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%)`, "━━━━━━━━━━"];
  for (const p of portfolios) {
    lines.push(`💼 *${p.name}:* ${ils(p.valueIls)} · היום ${signed(p.dayIls)}`);
    const movers = p.holdings.filter((h) => h.dayPct != null).sort((a, b) => Math.abs(b.dayIls) - Math.abs(a.dayIls)).slice(0, 3);
    for (const h of movers) lines.push(`   ${h.dayIls >= 0 ? "🟢" : "🔴"} ${h.name}: ${h.dayPct! >= 0 ? "+" : ""}${h.dayPct!.toFixed(1)}% (${signed(h.dayIls)})`);
  }
  return lines.join("\n");
}
