/**
 * מחירי מניות ותעודות סל ממקור ציבורי (Yahoo Finance), בלי מפתח.
 * עובד למניות ותעודות אמריקאיות ולמניות בבורסת ת"א (סיומת .TA). קרנות ישראליות לפי מספר נייר – לא.
 */
export interface Quote {
  price: number; // במטבע הבסיס (ILS או USD) – אגורות מומרות לשקלים
  previousClose: number;
  currency: "ILS" | "USD" | string;
  name?: string;
}

export async function quote(ticker: string): Promise<Quote | undefined> {
  const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=5d&interval=1d`, {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  if (!res.ok) return undefined;
  const body = (await res.json()) as {
    chart?: { result?: { meta: { regularMarketPrice?: number; chartPreviousClose?: number; currency?: string; longName?: string; shortName?: string } }[] };
  };
  const m = body.chart?.result?.[0]?.meta;
  if (!m?.regularMarketPrice) return undefined;
  const agorot = m.currency === "ILA";
  const div = agorot ? 100 : 1;
  return {
    price: m.regularMarketPrice / div,
    previousClose: (m.chartPreviousClose ?? m.regularMarketPrice) / div,
    currency: agorot ? "ILS" : (m.currency ?? "USD"),
    name: m.longName ?? m.shortName,
  };
}

/** שער הדולר בשקלים. */
export async function usdIls(): Promise<number | undefined> {
  return (await quote("ILS=X"))?.price;
}
